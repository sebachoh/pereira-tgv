/* Calle 14 de Pereira, de la avenida Circunvalar a la carrera 27 (por donde se entra a la UTP), con la glorieta de Pinares.

   Son 1,36 km. La calle baja de la Circunvalar (1.410 m) a la hondonada de la avenida Belalcázar, la salva en puente, vuelve a bajar
   hasta la quebrada (1.396 m) y desde ahí trepa sin descanso hasta La Julita (1.447 m en la carrera 27): la «loma de la 14».
   La glorieta de Pinares es un intercambiador de dos pisos: abajo, a nivel, el anillo donde se juntan la avenida Belalcázar (occidente)
   y la carrera 17 (oriente); arriba, la calle 14 lo cruza en un puente de 51 m entre dos rampas de muros; cuatro ramales pegados a los
   muros suben y bajan de la calle al anillo.

   De dónde sale cada cosa (calle14data.js, que escribe tools/calle14.py):
   · el trazado (las dos calzadas, los ramales, el anillo, las llegadas) y los árboles, cebras y bolardos: OpenStreetMap;
   · la rasante de la calle, la del tablero, la del suelo de la glorieta, los bordes de la calzada y el ancho del tablero: cotas y
     líneas de la cartografía 1:1.000 del IGAC;
   · la sección (cuatro carriles en una calzada de 12,4 m con doble línea amarilla, andenes de 3 m), la isla, las pilas, las barreras,
     el alumbrado del puente, las isletas y la pintura: foto aérea de Esri y lo usual en estas vías. Es lo estimado del módulo.
   · la bahía pavimentada del costado norte de Belalcázar, junto a la rampa (de donde sale la senda que trepa al norte): se ve, con un
     bus parado, en la foto aérea de Esri; su contorno va a ojo.

   Sin vistas de calle. Se intentó contrastar el módulo con Street View (diciembre de 2026) y no se pudo: desde el entorno de trabajo
   las imágenes del coche de Google no cargan en este corredor y no hay fotoesferas de usuarios. Todo lo que arriba figura como
   estimado (pilas, canto, barreras, isla, sección, mobiliario, la isleta de la torre del Megacable) sigue estimado.
   Después, con capturas de Street View de la glorieta (abril de 2024, enero y febrero de 2026) se corrigió lo que se ve desde la calle: baranda
   amarilla de tubos en vez de barrera de concreto, vigas con mural turquesa de guacamayas, pilas redondas forradas en ladrillo rojizo, muros de
   bloque gris con franja amarilla, sardinel de la isla gris con tramos amarillos, palmas pequeñas y matas de hoja larga. Las medidas de todo eso son a ojo.

   El relieve del juego mezclaba aquí los dos pisos (la malla es de 30 m y sus correcciones llevaban cotas del tablero): padCalle14 pone
   el suelo de verdad con una explanada a lo largo del eje —la rasante medida y, en el intercambiador, el piso de abajo— que vuelve al
   relieve de alrededor con un talud. Las rampas y el puente no son suelo: son obra (muros, tablero, pilas) y las levanta buildCalle14.
   Las vías del mapa que caen en el tramo dejan de dibujarse (calzada, andenes, postes); las farolas del juego se llevan al andén. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, gz, gzRaw, gzDraw } from '../world.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, hash } from './bloques.js';
import { arbol } from './arboles.js';
import { auto } from './coomnes.js';
import { MEGA } from './megadata.js';
import { EJE, BORDES, PERFIL, BAJO, PUENTE, GLORIETA, RAMALES, ARBOLES, CEBRAS, BOLARDOS } from './calle14data.js';

export const C14 = { ready: false, listo: false, L: 0, tri: 0, bocas: [], vias: 0, ocultos: 0, arboles: 0, carros: 0, pad: null };

/* ───────── medidas ───────── */
const S0 = 2, ZC = .15, ZA = .33, BORD = .16, ANDEN = 3, MARGEN = 12.5, TALUD = 10, RADIO = 2.2;
const { sN, sEN, sES, sS } = PUENTE;                 /* junta norte, estribos y junta sur del puente */
const Z0 = sN - 42, Z1 = sS + 52;                     /* la zona del intercambiador: sin andenes pegados a la calzada */
const BARR = .42, HBARR = .26, CANTO = 1.55;          /* bordillo del puente (encima va la baranda amarilla de tubos) y canto del tablero */
const RI = GLORIETA.r - 4.4, RO = GLORIETA.r + 4.6;   /* el anillo: borde de la isla y borde exterior */
const HWR = { no: 3.2, nb: 3, ne: 3.5, ne2: 3, se: 3.5, so: 3.2 }, PISO = ['no', 'nb', 'ne', 'ne2', 'se', 'so'];
const LLEG = [['bs', 'be', 5], ['cs', 'ce', 3.5]];     /* llegadas: sale, entra y medio ancho de cada calzada en el mapa del juego */
/* la bahía pavimentada del costado norte de Belalcázar, pegada a la rampa (donde paran buses): contorno a ojo sobre la foto aérea */
const BAHIA = [[3245, 2603], [3252.3, 2602.6], [3258.6, 2603.9], [3264.2, 2606.8], [3269, 2611.4], [3272, 2617.5], [3272, 2623], [3264, 2623.5], [3257, 2622.5], [3251.5, 2618.5], [3247.5, 2611.5]];
const enBahia = (x, y) => { let c = false; for (let i = 0, j = BAHIA.length - 1; i < BAHIA.length; j = i++) { const a = BAHIA[i], b = BAHIA[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y)), sst = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const tabla = (T, c) => s => { if (s <= T[0][0]) return T[0][c]; const n = T.length - 1; if (s >= T[n][0]) return T[n][c]; let i = 1; while (T[i][0] < s) i++; const a = T[i - 1], b = T[i]; return lerp(a[c], b[c], (s - a[0]) / (b[0] - a[0])); };
const zP = tabla(PERFIL, 1), zB = tabla(BAJO, 1), oW = tabla(BORDES, 1), oE = tabla(BORDES, 2);
/* el suelo de diseño bajo el eje: la rasante y, en el intercambiador, el piso de abajo */
const zG = s => { if (s <= sN - 8 || s >= sS + 8) return zP(s); const k = Math.min(sst((s - sN + 8) / 16), sst((sS + 8 - s) / 16)), p = zP(s); return lerp(p, Math.min(p, zB(clamp(s, BAJO[0][0], BAJO[BAJO.length - 1][0]))), k); };
let AX = null, AD = null, TG = null, CH = null, L = 0, S1 = 0;

/* ───────── el eje ───────── */
function eje() {
  if (AX) return; const P = EJE; AX = P; AD = [0]; for (let k = 1; k < P.length; k++) AD.push(AD[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  TG = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  CH = []; for (let k = 1; k < P.length; k += 10) { const e = Math.min(P.length - 1, k + 9); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = k - 1; i <= e; i++) { x0 = Math.min(x0, P[i][0]); y0 = Math.min(y0, P[i][1]); x1 = Math.max(x1, P[i][0]); y1 = Math.max(y1, P[i][1]); } CH.push([k, e, x0, y0, x1, y1]); }
  L = C14.L = AD[AD.length - 1]; S1 = L - 2;
}
/* punto y tangente en la abscisa s */
function at(s) {
  let a = 1, b = AX.length - 1; while (a < b) { const m = (a + b) >> 1; if (AD[m] < s) a = m + 1; else b = m; }
  const t = clamp((s - AD[a - 1]) / (AD[a] - AD[a - 1] || 1), 0, 1), p = AX[a - 1], q = AX[a], u = TG[a - 1], v = TG[a], tx = lerp(u[0], v[0], t), ty = lerp(u[1], v[1], t), l = Math.hypot(tx, ty) || 1;
  return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), tx / l, ty / l];
}
const pt = (s, o) => { const q = at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; };
/* abscisa y desvío de un punto (null si queda a más de lim metros del eje) */
function st(x, y, lim) {
  const m = lim || 40; let bd = m * m, bs = -1, bo = 0;
  for (const c of CH) { if (x < c[2] - m || x > c[4] + m || y < c[3] - m || y > c[5] + m) continue;
    for (let k = c[0]; k <= c[1]; k++) { const a = AX[k - 1], b = AX[k], sx = b[0] - a[0], sy = b[1] - a[1], l2 = sx * sx + sy * sy || 1, t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / l2, 0, 1), dx = x - a[0] - sx * t, dy = y - a[1] - sy * t, d = dx * dx + dy * dy;
      if (d < bd) { const l = Math.sqrt(l2); bd = d; bs = AD[k - 1] + l * t; bo = (sx * dy - sy * dx) / l; } } }
  return bs < 0 ? null : [bs, bo];
}
const dGlo = (x, y) => Math.hypot(x - GLORIETA.x, y - GLORIETA.y);
const enZona = s => s > Z0 && s < Z1, enPuente = s => s >= sN && s <= sS;
/* la rasante que se dibuja: la medida y, en los 25 m de cada punta, la del relieve con que empalma */
const fundido = s => sst(s / 25) * sst((L - s) / 25);
const zR = s => { if (s > 25 && s < L - 25) return zP(s); const p = pt(s, (oW(s) + oE(s)) / 2); return gz(p[0], p[1]); };
/* distancia de un punto a una polilínea */
const dpoli = (x, y, P) => { let d = 1e9; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], sx = b[0] - a[0], sy = b[1] - a[1], t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / (sx * sx + sy * sy || 1), 0, 1); d = Math.min(d, Math.hypot(a[0] + sx * t - x, a[1] + sy * t - y)); } return d; };

/* ───────── el suelo: una explanada a lo largo del eje ───────── */
export function padCalle14() {
  if (!W.H || !EJE.length) return; eje();
  /* medio ancho de la explanada a cada lado de la calzada: el andén y un margen, y en el intercambiador lo que ocupan los ramales */
  const ext = s => MARGEN + 17 * Math.min(sst((s - Z0 + 30) / 30), sst((Z1 + 30 - s) / 30));
  const obra = (x, y, z) => { const q = st(x, y, 62); if (!q) return z; const s = q[0], o = q[1], f = fundido(s); if (f <= 0) return z;
    let e = Math.max(0, o - oE(s) - ext(s), oW(s) - ext(s) - o); if (e > 0) e = Math.max(0, Math.min(e, dGlo(x, y) - RO - 12)); if (e >= TALUD) return z;
    return lerp(z, zG(s), (1 - sst(e / TALUD)) * f); };
  /* lo que la explanada sube o baja el relieve se calcula en los nudos de la malla fina del terreno (6 m) y se reparte dentro de cada
     celda con sus mismos dos triángulos: así el suelo que pisan calles y casas es, punto por punto, el que se dibuja */
  const DN = new Map(), nudo = (i, j) => { const k = i * 16384 + j; let v = DN.get(k); if (v === undefined) { const x = i * 6, y = j * 6, z = gzRaw(x, y); v = obra(x, y, z) - z; DN.set(k, v); } return v; };
  const top = (x, y, z) => { const i = Math.floor(x / 6), j = Math.floor(y / 6), u = x / 6 - i, v = y / 6 - j, a = nudo(i, j), d = nudo(i + 1, j + 1); if (u >= v) { const b = nudo(i + 1, j); return z + a + (b - a) * u + (d - b) * v; } const e = nudo(i, j + 1); return z + a + (d - e) * u + (e - a) * v; };
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of AX) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const pad = { x0: x0 - 68, y0: y0 - 26, x1: x1 + 68, y1: y1 + 26, top, cut: top, calles: true }; (W.pads = W.pads || []).push(pad); C14.pad = pad;
}

/* ───────── antes de levantar la ciudad: sus vías fuera, las bocacalles y lo genérico que estorba ───────── */
const enCalz = (x, y, m) => { const q = st(x, y, 22); return !!q && q[0] > S0 - .5 && q[0] < S1 + .5 && q[1] > oW(q[0]) - m && q[1] < oE(q[0]) + m; };
/* lo mismo sin recortar las puntas, para saber qué vías del mapa son la propia calle */
const enBanda = (x, y, m) => { const q = st(x, y, 22); if (!q || q[1] <= oW(q[0]) - m || q[1] >= oE(q[0]) + m) return false; if (q[0] <= .01) return Math.hypot(x - AX[0][0], y - AX[0][1]) < 9; if (q[0] >= L - .01) return Math.hypot(x - AX[AX.length - 1][0], y - AX[AX.length - 1][1]) < 4; return true; };
const enRamal = (x, y, m) => { if (dGlo(x, y) > 190) return false; if (Math.abs(dGlo(x, y) - GLORIETA.r) < 4.6 + m) return true; for (const k of PISO) if (dpoli(x, y, RAMALES[k]) < HWR[k] + m) return true; return false; };
const enObra = (x, y) => enCalz(x, y, ANDEN + .4) || enRamal(x, y, 1.2) || dGlo(x, y) < RO + 1;
export function prepCalle14() {
  if (!C14.pad || !W.roads || !W.cellPT || !W.ways) return;
  const gancho = (Q, k, f) => { const prev = Q[k]; Q[k] = (x, y) => !!(prev && prev(x, y)) || f(x, y); };
  const mias = new Set(), otras = new Set(), M = [];
  for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || Q.cls === 3 || Q.cls === 4) continue; let den = 0, toca = 0;
    for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (Math.abs(x - 3250) > 260 || y < 1500 || y > 2960) continue; if (enBanda(x, y, 1.6) || enRamal(x, y, 1.5)) den++; if (enObra(x, y)) toca++; }
    if (!toca) continue;
    if (den === n && Q.cls <= 2) { Q.park = 1; mias.add(Q); if (Q.lift) Q.lift.fill(0); for (const k of ['sinAnden', 'sinPoste']) gancho(Q, k, () => true); continue; }
    otras.add(Q); gancho(Q, 'sinAnden', enObra); gancho(Q, 'sinPoste', enObra); gancho(Q, 'sinFarola', enObra); gancho(Q, 'sinCalzada', (x, y) => enCalz(x, y, .2) || dGlo(x, y) < RO - .5);
    { const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || enObra(a, b) || enObra(c, d); }
    if (Q.lift) for (let k = 0; k < n; k++) if (enObra(Q[k * 2], Q[k * 2 + 1])) Q.lift[k] = 0;
    /* la bocacalle: dónde llega, por qué costado y con qué ancho (las sendas no abren el andén) */
    if (Q.cls > 2) continue;
    for (const [k, dk] of [[0, 1], [n - 1, -1]]) { const q = st(Q[k * 2], Q[k * 2 + 1], 20); if (!q || q[0] < 14 || q[0] > S1 - 6 || enZona(q[0]) || q[1] < oW(q[0]) - ANDEN - 1 || q[1] > oE(q[0]) + ANDEN + 1) continue;
      let j = k, len = 0, f = q; while (j + dk >= 0 && j + dk < n && len < 22) { len += Math.hypot(Q[(j + dk) * 2] - Q[j * 2], Q[(j + dk) * 2 + 1] - Q[j * 2 + 1]); j += dk; f = st(Q[j * 2], Q[j * 2 + 1], 400) || f; }
      const mid = (oW(q[0]) + oE(q[0])) / 2; if (f[1] > oW(q[0]) - 2 && f[1] < oE(q[0]) + 2) continue; const sd = f[1] > mid ? 1 : -1, borde = sd > 0 ? oE(q[0]) : oW(q[0]), pend = clamp((f[0] - q[0]) / Math.max(4, Math.abs(f[1] - q[1])), -1, 1);
      M.push({ s: q[0] + pend * Math.abs(borde - q[1]), sd, hb: Q.hw + .6 + Math.abs(pend) * 1.2 }); } }
  /* la senda que arranca en la bahía de Belalcázar no pinta su cinta dentro de ella, y los árboles del mapa tampoco caen allí */
  for (const Q of W.ways) { if (Q.cls < 5 || Q.rio || mias.has(Q) || otras.has(Q)) continue; const n = Q.length / 2; let t = 0; for (let k = 0; k < n && !t; k++) if (enBahia(Q[k * 2], Q[k * 2 + 1])) t = 1; if (t) gancho(Q, 'sinCalzada', enBahia); }
  if (mias.size < 8) return;
  M.sort((a, b) => a.sd - b.sd || a.s - b.s); const B = [];
  for (const m of M) { const u = B[B.length - 1]; if (u && u.sd === m.sd && m.s - m.hb < u.s + u.hb + 2 * RADIO + .5) { const a = Math.min(u.s - u.hb, m.s - m.hb), b = Math.max(u.s + u.hb, m.s + m.hb); u.s = (a + b) / 2; u.hb = (b - a) / 2; } else B.push(m); }
  C14.bocas = B; C14.vias = mias.size;
  /* las farolas del juego, al borde del andén de su costado; en el intercambiador alumbran los báculos del puente */
  for (const Q of mias) { Q.ponFarola = (x, y) => { const q = st(x, y, 30); if (!q) return null; const sd = q[1] > (oW(q[0]) + oE(q[0])) / 2 ? 1 : -1; let s = q[0]; const m = B.find(v => v.sd === sd && Math.abs(s - v.s) < v.hb + RADIO + .6); if (m) s = m.s + (s < m.s ? -1 : 1) * (m.hb + RADIO + .8); return pt(s, sd > 0 ? oE(s) + .75 : oW(s) - .75); };
    Q.sinFarola = (x, y) => { const q = st(x, y, 30); return !q || q[0] < 16 || q[0] > S1 - 3 || enZona(q[0]); }; }
  if (W.junc) for (const J of W.junc) { if (Math.abs(J.x - 3250) > 260) continue; const q = st(J.x, J.y, 20); if ((q && q[0] > 12 && q[0] < S1 && q[1] > oW(q[0]) - 2 && q[1] < oE(q[0]) + 2) || enRamal(J.x, J.y, 1.5)) { J.sinAnden = true; J.plano = true; J.lift = -10; } }
  { const prev = W.sinSenal; W.sinSenal = (x, y) => (prev && prev(x, y)) || (Math.abs(x - 3250) < 260 && y > 1500 && y < 2960 && ((enCalz(x, y, ANDEN + 3) && st(x, y, 22)[0] > 14) || dGlo(x, y) < RO + 6 || enRamal(x, y, 3))); }
  /* los árboles del mapa que caen en la calzada, el anillo, la isla o un ramal */
  { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of AX) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const m = new Mascara(x0 - 50, y0 - 6, x1 + 50, y1 + 6, 2); m._caja([x0 - 50, y0 - 6, x1 + 50, y1 + 6], (x, y) => enCalz(x, y, .9) || enRamal(x, y, 1) || dGlo(x, y) < RO + .5 || (enZona((st(x, y, 22) || [0])[0]) && enCalz(x, y, 2.5)) || enBahia(x, y)); m.aplica(); }
  /* y las casas del mapa que pisan la obra (su centro o la mitad de sus esquinas) */
  if (W.bHide) for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (Math.abs(x - 3250) > 260 || y < 1500 || y > 2960 || W.bHide[b]) continue; const pisa = (px, py) => enCalz(px, py, 0) || enRamal(px, py, -.6) || dGlo(px, py) < RO;
    let k = pisa(x, y) ? 99 : 0; if (!k) { const n = W.bN[b], o = W.bOff[b] * 2; for (let i = 0; i < n; i++) if (pisa(W.V[o + i * 2], W.V[o + i * 2 + 1])) k++; k = k * 2 >= n ? 99 : 0; } if (k) { W.bHide[b] = 1; C14.ocultos++; } }
  C14.listo = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(1414), M = {}, DS = THREE.DoubleSide;
  const std = (o, f) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .93, metalness: 0, side: DS }, f ? { polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f } : {}, o));
  const ruido = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4)); } };
  /* asfalto (una vuelta son 12 m), concreto en losas de 3 m, prado y pintura algo gastada */
  M.asf = std({ vertexColors: true, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#48484a'; c.fillRect(0, 0, w, h); ruido(c, w, h, 22000, ['rgba(20,20,22,.2)', 'rgba(165,165,165,.09)'], 3);
    for (let k = 0; k < 7; k++) { c.fillStyle = 'rgba(' + (R() < .6 ? '22,22,24' : '120,120,120') + ',' + (.07 + R() * .1) + ')'; c.fillRect(R() * w, R() * h, 30 + R() * 110, 50 + R() * 170); }
    c.strokeStyle = 'rgba(14,14,15,.4)'; c.lineWidth = 1.6; for (let k = 0; k < 5; k++) { c.beginPath(); let x = R() * w, y = R() * h; c.moveTo(x, y); for (let i = 0; i < 7; i++) { x += (R() - .5) * 46; y += 16 + R() * 44; c.lineTo(x, y); } c.stroke(); } })) }, 1.4);
  M.con = std({ vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#c4c1b8'; c.fillRect(0, 0, w, h); ruido(c, w, h, 5000, ['rgba(60,60,55,.1)', 'rgba(250,250,240,.1)']); c.fillStyle = 'rgba(0,0,0,.2)'; for (const v of [0, .5]) { c.fillRect(0, v * h, w, 2); c.fillRect(v * w, 0, 2, h); } })) }, 1.4);
  /* concreto de obra: muros, tablero, pilas; con las juntas del encofrado y los chorreones de la lluvia */
  M.muro = std({ vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b3b0a6'; c.fillRect(0, 0, w, h); ruido(c, w, h, 6000, ['rgba(60,60,55,.1)', 'rgba(240,240,230,.08)']);
    for (let k = 0; k < 26; k++) { const x = R() * w, g = c.createLinearGradient(0, 0, 0, h * (.4 + R() * .6)); g.addColorStop(0, 'rgba(40,42,38,.22)'); g.addColorStop(1, 'rgba(40,42,38,0)'); c.fillStyle = g; c.fillRect(x, 0, 2 + R() * 7, h); }
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, 0, w, 2); c.fillRect(0, h / 2, w, 2); c.fillRect(0, 0, 2, h); })) });
  M.pas = std({ vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5d8f45'; c.fillRect(0, 0, w, h); ruido(c, w, h, 7000, ['rgba(30,70,25,.22)', 'rgba(165,195,95,.16)', 'rgba(110,90,50,.1)']); })) }, 1.4);
  M.pint = std({ vertexColors: true, roughness: .78, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h); ruido(c, w, h, 900, ['rgba(60,60,60,.16)', 'rgba(255,255,255,.2)'], 5); })) }, 3.2);
  M.galv = std({ color: 0x8e9396, roughness: .5, metalness: .55 }); M.negro = std({ color: 0x1d1f21, roughness: .55, metalness: .2 }); M.amar = std({ color: 0xe0b526, roughness: .7 });
  M.pintura = std({ vertexColors: true, roughness: .42, metalness: .3 });
  /* el mural de las vigas del puente (Street View, abril de 2024 y enero de 2026): formas geométricas turquesa, azul, blanco y amarillo, con guacamayas */
  M.mural = std({ roughness: .8, map: rep(tex(512, 128, (c, w, h) => { const R = rnd(77); c.fillStyle = '#2f9fb0'; c.fillRect(0, 0, w, h); const P = ['#1f6f9c', '#57c2c8', '#e8eef0', '#17557f', '#8fd6d2', '#f0c63a', '#2a86a8'];
    for (let k = 0; k < 70; k++) { c.fillStyle = P[(R() * P.length) | 0]; c.beginPath(); const x = R() * w, y = R() * h; c.moveTo(x, y); for (let i = 0; i < 3 + ((R() * 3) | 0); i++) c.lineTo(x + (R() - .5) * 90, y + (R() - .5) * 70); c.closePath(); c.fill(); }
    for (let k = 0; k < 5; k++) { const x = 40 + k * 100 + R() * 30, y = 40 + R() * 50; c.fillStyle = '#d8312a'; c.beginPath(); c.ellipse(x, y, 16, 7, -.3, 0, 6.3); c.fill(); c.fillStyle = '#f0c63a'; c.beginPath(); c.ellipse(x + 6, y + 3, 10, 4, .5, 0, 6.3); c.fill(); c.fillStyle = '#1f4fa8'; c.beginPath(); c.ellipse(x + 15, y + 7, 12, 3, .6, 0, 6.3); c.fill(); }
    ruido(c, w, h, 2500, ['rgba(30,40,45,.12)', 'rgba(255,255,255,.07)']); })) });
  /* las pilas: columnas redondas forradas en ladrillo rojizo; y el muro de las rampas, de bloque gris texturado */
  M.ladr = std({ roughness: .92, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#a2604a'; c.fillRect(0, 0, w, h); ruido(c, w, h, 2200, ['rgba(60,30,20,.2)', 'rgba(220,160,130,.14)']); c.fillStyle = 'rgba(70,60,52,.55)'; for (let y = 0; y < h; y += 16) { c.fillRect(0, y, w, 2); for (let x = (y / 16 & 1) * 16; x < w; x += 32) c.fillRect(x, y, 2, 16); } })) });
  return M;
}

/* ───────── la calle y la glorieta ───────── */
export function buildCalle14() {
  if (!C14.listo || C14.ready) return;
  const O = new Obra('calle14'), R = rnd(1492), M = materiales(), B = C14.bocas;
  const Ba = O.buf(M.asf, false, 2), Bc = O.buf(M.con, false, 2), Bm = O.buf(M.muro, true, 0), Bv = O.buf(M.pas, false, 2), Bp = O.buf(M.pint, false, 3), Bmu = O.buf(M.mural, true, 0);
  const BLA = C('#ecece6'), AMA = C('#e3b21c'), GRIS = C('#cfcdc5'), SARD = C('#e0b526'), LOSA = C('#d6d3c9'), MURO = C('#d9d6cc'), BLOQ = C('#a9a9a6'), OSC = C('#8d8a82'), JUNTA = C('#2a2a2c'), FONDO = C('#8f8f92');
  const P3 = (s, o, z) => { const p = pt(s, o); return [p[0], p[1], z]; }, med = s => (oW(s) + oE(s)) / 2;
  /* banda horizontal entre los desvíos a y b (a < b), a la cota de la rasante más dz */
  const banda = (Bf, s0, s1, a0, a1, b0, b1, dz, t, col) => { if (b0 - a0 < .01 && b1 - a1 < .01) return; const z0 = zR(s0) + dz, z1 = zR(s1) + dz; Bf.quad(P3(s0, a0, z0), P3(s1, a1, z1), P3(s1, b1, z1), P3(s0, b0, z0), [a0 / t, s0 / t, a1 / t, s1 / t, b1 / t, s1 / t, b0 / t, s0 / t], col); };
  /* cara vertical a lo largo, entre dos cotas; sd > 0: mira hacia los desvíos crecientes */
  const cara = (Bf, sd, s0, s1, o0, o1, zb0, zb1, zt0, zt1, col, t) => { const k = t || 3, A0 = P3(s0, o0, zb0), A1 = P3(s1, o1, zb1), T1 = P3(s1, o1, zt1), T0 = P3(s0, o0, zt0), uv = [s0 / k, zb0 / k, s1 / k, zb1 / k, s1 / k, zt1 / k, s0 / k, zt0 / k];
    if (sd > 0) Bf.quad(A1, A0, T0, T1, [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]], col); else Bf.quad(A0, A1, T1, T0, uv, col); };
  /* cara vertical de través */
  const testa = (Bf, s, a, b, zb, zt, col) => { if (b - a < .05) return; Bf.quad(P3(s, a, zb), P3(s, b, zb), P3(s, b, zt), P3(s, a, zt), [a / 3, zb / 3, b / 3, zb / 3, b / 3, zt / 3, a / 3, zt / 3], col); };
  const boca = (s, sd) => { for (const b of B) if (b.sd === sd && Math.abs(s - b.s) < b.hb) return b; return null; };
  const dBoca = (s, sd) => { let d = 1e9; for (const b of B) if (b.sd === sd) d = Math.min(d, Math.abs(s - b.s) - b.hb); return d; };
  const retiro = (s, sd) => { const d = dBoca(s, sd); if (d >= RADIO) return 0; const q = Math.max(0, d) - RADIO; return RADIO - Math.sqrt(Math.max(0, RADIO * RADIO - q * q)); };

  /* 1. los cortes: cada 3 m y, además, en las juntas del puente, los bordes de la zona y las curvas de cada bocacalle */
  const esp = [sN, sEN, sES, sS, Z0, Z1]; for (const b of B) for (const g of [-1, 1]) for (const f of [0, .1, .3, .6, 1]) esp.push(b.s + g * (b.hb + RADIO * f));
  let SS = esp.filter(s => s > S0 + .3 && s < S1 - .3); { const n0 = Math.round((S1 - S0) / 3); for (let i = 0; i <= n0; i++) { const s = S0 + (S1 - S0) * i / n0; if (i === 0 || i === n0 || !esp.some(e => Math.abs(e - s) < .7)) SS.push(s); } }
  SS.sort((a, b) => a - b); { const T = [SS[0]]; for (const s of SS) if (s - T[T.length - 1] > .06) T.push(s); SS = T; }

  /* 2. la calle: calzada, sardineles y andenes; en el puente y sus rampas, tablero, barreras y muros */
  const alto = s => zP(s) - zG(s);
  for (let j = 0; j < SS.length - 1; j++) {
    const s0 = SS[j], s1 = SS[j + 1], sm = (s0 + s1) / 2, w0 = oW(s0), w1 = oW(s1), e0 = oE(s0), e1 = oE(s1), m0 = med(s0), m1 = med(s1);
    if (enPuente(sm)) {
      /* tablero entre barreras */
      banda(Ba, s0, s1, w0 + BARR, w1 + BARR, m0, m1, ZC, 12); banda(Ba, s0, s1, m0, m1, e0 - BARR, e1 - BARR, ZC, 12);
      const vano = sm > sEN && sm < sES, z0 = zR(s0), z1 = zR(s1);
      for (const sd of [-1, 1]) { const k0 = sd > 0 ? e0 : w0, k1 = sd > 0 ? e1 : w1, i0 = k0 - sd * BARR, i1 = k1 - sd * BARR;
        /* la barrera: cara de dentro, coronación y cara de fuera */
        cara(Bm, -sd, s0, s1, i0, i1, z0 + ZC - .02, z1 + ZC - .02, z0 + HBARR, z1 + HBARR, MURO); cara(Bm, sd, s0, s1, k0, k1, z0, z1, z0 + HBARR, z1 + HBARR, MURO);
        banda(Bm, s0, s1, Math.min(i0, k0), Math.min(i1, k1), Math.max(i0, k0), Math.max(i1, k1), HBARR, 3, MURO);
        /* debajo: el canto del tablero en el vano; en las rampas, el muro hasta el suelo */
        if (vano) cara(Bmu, sd, s0, s1, k0, k1, z0 - CANTO, z1 - CANTO, z0, z1, null, CANTO);
        else if (alto(s0) > .05 || alto(s1) > .05) { const f0 = Math.min(z0, zG(s0) + .45), f1 = Math.min(z1, zG(s1) + .45); cara(Bm, sd, s0, s1, k0, k1, zG(s0) - .6, zG(s1) - .6, f0, f1, AMA); cara(Bm, sd, s0, s1, k0, k1, f0, f1, z0, z1, BLOQ); }   /* bloque gris con franja amarilla abajo */
        /* la baranda amarilla: tres tubos corridos y un poste en cuña cada tramo */
        { const o0 = (i0 + k0) / 2, o1 = (i1 + k1) / 2, a = pt(s0, o0), b = pt(s1, o1); for (const hh of [.5, .82, 1.14]) beam(O.parts, [a[0], a[1], z0 + HBARR + hh - .26], [b[0], b[1], z1 + HBARR + hh - .26], .07, .07, M.amar, false);
          const n = Math.max(1, Math.round((s1 - s0) / 2.6)); for (let i = 0; i < n; i++) { const f = i / n, q = pt(lerp(s0, s1, f), lerp(o0, o1, f)); box(O.parts, q, lerp(z0, z1, f) + HBARR - .02, .14, .2, .95, [0, 1], M.amar, false); } } }
      if (vano) { const zz0 = z0 - CANTO, zz1 = z1 - CANTO; Bm.quad(P3(s0, w0, zz0), P3(s0, e0, zz0), P3(s1, e1, zz1), P3(s1, w1, zz1), [w0 / 3, s0 / 3, e0 / 3, s0 / 3, e1 / 3, s1 / 3, w1 / 3, s1 / 3], OSC); }
      continue;
    }
    banda(Ba, s0, s1, w0, w1, m0, m1, ZC, 12); banda(Ba, s0, s1, m0, m1, e0, e1, ZC, 12);
    if (enZona(sm)) continue;   /* en el intercambiador la calzada va sin andén: a los lados salen y entran los ramales */
    for (const sd of [-1, 1]) {
      const k0 = sd > 0 ? e0 : w0, k1 = sd > 0 ? e1 : w1, f = (a, b) => (sd > 0 ? [k0 + a, k1 + b] : [k0 - a, k1 - b]), tira = (Bf, a0, a1, b0, b1, dz, t, col) => { const p = f(a0, a1), q = f(b0, b1); if (sd > 0) banda(Bf, s0, s1, p[0], p[1], q[0], q[1], dz, t, col); else banda(Bf, s0, s1, q[0], q[1], p[0], p[1], dz, t, col); };
      if (boca(sm, sd)) { tira(Ba, 0, 0, ANDEN + 1.2, ANDEN + 1.2, ZC, 12); continue; }
      const r0 = retiro(s0, sd), r1 = retiro(s1, sd), esq = dBoca(sm, sd) < 6, col = esq ? SARD : GRIS;
      if (r0 > .01 || r1 > .01) tira(Ba, 0, 0, r0, r1, ZC, 12);
      cara(Bc, -sd, s0, s1, k0 + sd * r0, k1 + sd * r1, zR(s0) + ZC - .03, zR(s1) + ZC - .03, zR(s0) + ZA, zR(s1) + ZA, col); tira(Bc, r0, r1, r0 + BORD, r1 + BORD, ZA, 3, col);
      tira(Bc, Math.min(r0 + BORD, ANDEN - .1), Math.min(r1 + BORD, ANDEN - .1), ANDEN, ANDEN, ZA, 3, LOSA);
      cara(Bc, sd, s0, s1, k0 + sd * ANDEN, k1 + sd * ANDEN, zR(s0) - .3, zR(s1) - .3, zR(s0) + ZA, zR(s1) + ZA, GRIS);
    }
  }
  /* los andenes se cierran donde empiezan y acaban */
  for (const s of [S0, Z0, Z1, S1]) { testa(Bc, s, oW(s) - ANDEN, oW(s), zR(s) - .3, zR(s) + ZA, GRIS); testa(Bc, s, oE(s), oE(s) + ANDEN, zR(s) - .3, zR(s) + ZA, GRIS); }
  /* los estribos (muro de través bajo el tablero) y las cuatro juntas */
  for (const s of [sEN, sES]) testa(Bm, s, oW(s), oE(s), zG(s) - .6, zR(s) - .02, MURO);
  for (const s of [sN, sEN, sES, sS]) banda(Bp, s - .12, s + .12, oW(s) + BARR, oW(s) + BARR, oE(s) - BARR, oE(s) - BARR, ZC + .012, 2, JUNTA);

  /* las torres del Megacable que caen en la calzada (la de la estación Terminal, según el trazado de megadata.js) van en una isleta
     de sardinel amarillo que las recoge junto con la doble línea */
  const ISL = []; for (const p of MEGA.line) { const q = st(p[0], p[1], 20); if (!q || q[0] < 20 || q[0] > S1 - 20 || enPuente(q[0]) || q[1] < oW(q[0]) + 1 || q[1] > oE(q[0]) - 1) continue; const m = med(q[0]), a = Math.min(m, q[1]) - 1.3, b = Math.max(m, q[1]) + 1.3; ISL.push({ s: q[0], o: (a + b) / 2, hw: (b - a) / 2, hl: 9 }); }
  for (const I of ISL) { const n = 18, F = []; for (let k = 0; k <= n; k++) { const t = -1 + 2 * k / n, w = I.hw * Math.sqrt(Math.max(0, 1 - t * t * t * t)), s = I.s + t * I.hl; F.push([s, I.o - w, I.o + w]); }
    for (let k = 1; k <= n; k++) { const a = F[k - 1], b = F[k]; banda(Bc, a[0], b[0], a[1], b[1], a[2], b[2], ZA, 3, LOSA); cara(Bc, -1, a[0], b[0], a[1], b[1], zR(a[0]) + ZC - .03, zR(b[0]) + ZC - .03, zR(a[0]) + ZA, zR(b[0]) + ZA, SARD); cara(Bc, 1, a[0], b[0], a[2], b[2], zR(a[0]) + ZC - .03, zR(b[0]) + ZC - .03, zR(a[0]) + ZA, zR(b[0]) + ZA, SARD); } }
  C14.isletas = ISL.length; const enIsleta = (s, m) => ISL.some(I => Math.abs(s - I.s) < I.hl + m);

  /* 3. la pintura: doble línea amarilla al centro, trazos de carril, líneas de borde y cebras */
  const ZPI = ZC + .014, linea = (s0, s1, o0, o1, w, col) => banda(Bp, s0, s1, o0 - w / 2, o1 - w / 2, o0 + w / 2, o1 + w / 2, ZPI, 2, col);
  const ceb = []; for (const c of CEBRAS) { const q = st(c[0], c[1], 16); if (q && q[0] > 16 && q[0] < S1 - 6 && q[1] > oW(q[0]) - 1 && q[1] < oE(q[0]) + 1 && !ceb.some(v => Math.abs(v - q[0]) < 8)) ceb.push(q[0]); }
  C14.cebras = ceb; const enCebra = (s, m) => ceb.some(z => Math.abs(s - z) < m);
  for (let j = 0; j < SS.length - 1; j++) { const s0 = SS[j], s1 = SS[j + 1], sm = (s0 + s1) / 2; if (enCebra(sm, 2.6)) continue; const b = enPuente(sm) ? BARR : 0, g = fundido(sm) < .98 ? 0 : 1; if (!g) continue;
    for (const d of [-.16, .16]) linea(s0, s1, med(s0) + d, med(s1) + d, .12, AMA);
    linea(s0, s1, oW(s0) + b + .3, oW(s1) + b + .3, .12, BLA); linea(s0, s1, oE(s0) - b - .3, oE(s1) - b - .3, .12, BLA);
    if (Math.floor(sm / 4.5) % 2 === 0) for (const f of [.5]) { linea(s0, s1, lerp(oW(s0) + b, med(s0), f), lerp(oW(s1) + b, med(s1), f), .12, BLA); linea(s0, s1, lerp(med(s0), oE(s0) - b, f), lerp(med(s1), oE(s1) - b, f), .12, BLA); } }
  for (const z of ceb) { const a = oW(z) + .5, b = oE(z) - .5, n = Math.floor((b - a) / 1); for (let i = 0; i < n; i++) { const o = a + (b - a) * (i + .25) / n; banda(Bp, z - 1.8, z + 1.8, o, o, o + .5, o + .5, ZPI, 2, BLA); }
    banda(Bp, z - 3.4, z - 3, oW(z) + .4, oW(z) + .4, med(z) - .3, med(z) - .3, ZPI, 2, BLA); banda(Bp, z + 3, z + 3.4, med(z) + .3, med(z) + .3, oE(z) - .4, oE(z) - .4, ZPI, 2, BLA); }

  /* 4. la glorieta: anillo de dos carriles, isla con su sardinel y su prado */
  const GX = GLORIETA.x, GY = GLORIETA.y, NA = 96, pol = (r, a, dz) => { const x = GX + Math.cos(a) * r, y = GY + Math.sin(a) * r; return [x, y, gt(x, y) + dz]; };
  const corona = (Bf, r0, r1, dz, t, col, salta) => { for (let k = 0; k < NA; k++) { if (salta && salta(k)) continue; const a0 = k / NA * 6.2832, a1 = (k + 1) / NA * 6.2832; Bf.quad(pol(r0, a0, dz), pol(r1, a0, dz), pol(r1, a1, dz), pol(r0, a1, dz), [r0 / t, a0 * r1 / t, r1 / t, a0 * r1 / t, r1 / t, a1 * r1 / t, r0 / t, a1 * r1 / t], col); } };
  corona(Ba, RI, GLORIETA.r, ZC, 12); corona(Ba, GLORIETA.r, RO + .6, ZC, 12);
  corona(Bp, RI + .3, RI + .42, ZPI, 2, BLA); corona(Bp, GLORIETA.r - .06, GLORIETA.r + .06, ZPI, 2, BLA, k => k % 3 === 2);
  for (let k = 0; k < NA; k++) { const a0 = k / NA * 6.2832, a1 = (k + 1) / NA * 6.2832, A0 = pol(RI, a0, 0), A1 = pol(RI, a1, 0); Bc.quad([A0[0], A0[1], A0[2] + ZC - .03], [A1[0], A1[1], A1[2] + ZC - .03], [A1[0], A1[1], A1[2] + ZA + .05], [A0[0], A0[1], A0[2] + ZA + .05], null, k % 4 === 0 ? SARD : GRIS); }
  corona(Bc, RI - .3, RI, ZA + .05, 3, GRIS); corona(Bc, RI - .3, RI, ZA + .055, 3, SARD, k => k % 4 !== 0); for (const [r0, r1] of [[RI - 5, RI - .3], [RI - 10.5, RI - 5], [.01, RI - 10.5]]) corona(Bv, r0, r1, ZA + .02, 4);

  /* 5. los ramales: cintas de asfalto sobre el piso de abajo, que no se meten bajo los muros de las rampas */
  const fuera = p => { const q = st(p[0], p[1], 30); if (!q || q[0] <= sN - 3 || q[0] >= sS + 3) return p; const w = oW(q[0]) - .12, e = oE(q[0]) + .12; if (q[1] <= w || q[1] >= e) return p; return pt(q[0], q[1] < (w + e) / 2 ? w : e); };
  const denso = P => { const out = [P[0]]; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let i = 1; i <= n; i++) out.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); } let Q = out; for (let v = 0; v < 6; v++) Q = Q.map((p, i) => (i === 0 || i === Q.length - 1 ? p : [(Q[i - 1][0] + 2 * p[0] + Q[i + 1][0]) / 4, (Q[i - 1][1] + 2 * p[1] + Q[i + 1][1]) / 4])); return Q; };
  const RAM = {}; for (const k of PISO) RAM[k] = denso(RAMALES[k]);
  const lados = (Q, hw) => Q.map((p, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; return [fuera([p[0] + nx * hw, p[1] + ny * hw]), fuera([p[0] - nx * hw, p[1] - ny * hw])]; });
  const cinta = (Bf, Q, hw, dz, t, col, salta) => { const E = lados(Q, hw), z = p => [p[0], p[1], gt(p[0], p[1]) + dz]; let d = 0; for (let i = 1; i < Q.length; i++) { const d1 = d + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); if (!(salta && salta(i, d))) Bf.quad(z(E[i - 1][1]), z(E[i][1]), z(E[i][0]), z(E[i - 1][0]), [0, d / t, 0, d1 / t, 2 * hw / t, d1 / t, 2 * hw / t, d / t], col); d = d1; } };
  for (const k of PISO) { cinta(Ba, RAM[k], HWR[k], ZC + .02, 12);
    /* líneas de borde, salvo donde el ramal se funde con la calle o con el anillo */
    const libre = i => { const p = RAM[k][i]; return !enCalz(p[0], p[1], HWR[k] + .6) && Math.abs(dGlo(p[0], p[1]) - GLORIETA.r) > 4.6 + HWR[k] + .4; };
    for (const sd of [-1, 1]) { const Q = RAM[k].map((p, i) => { const a = RAM[k][Math.max(0, i - 1)], b = RAM[k][Math.min(RAM[k].length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return fuera([p[0] - (b[1] - a[1]) / l * (HWR[k] - .3) * sd, p[1] + (b[0] - a[0]) / l * (HWR[k] - .3) * sd]); }); cinta(Bp, Q, .06, ZPI + .02, 2, BLA, i => !libre(i) || !libre(i - 1)); } }

  /* 6. las isletas de las dos llegadas: el triángulo que queda entre la calzada que sale y la que entra */
  for (const [ks, ke, hw] of LLEG) { const A = denso(RAMALES[ks]), E = denso(RAMALES[ke]).reverse(), n = Math.min(A.length, E.length), F = [];
    for (let i = 0; i < n; i++) { const a = A[i], e = E.reduce((m, p) => (Math.hypot(p[0] - a[0], p[1] - a[1]) < Math.hypot(m[0] - a[0], m[1] - a[1]) ? p : m), E[0]), d = Math.hypot(e[0] - a[0], e[1] - a[1]), r = dGlo((a[0] + e[0]) / 2, (a[1] + e[1]) / 2); if (r < RO + 1.2 || r > RO + 30) continue;
      const g = d - 2 * hw - .5; if (g < .5) { if (F.length) break; continue; } const ux = (e[0] - a[0]) / d, uy = (e[1] - a[1]) / d; F.push([[a[0] + ux * (hw + .25), a[1] + uy * (hw + .25)], [e[0] - ux * (hw + .25), e[1] - uy * (hw + .25)]]); }
    const z = (p, dz) => [p[0], p[1], gt(p[0], p[1]) + dz];
    for (let i = 1; i < F.length; i++) { const a = F[i - 1], b = F[i]; Bc.quad(z(a[0], ZA), z(a[1], ZA), z(b[1], ZA), z(b[0], ZA), null, LOSA); for (const q of [0, 1]) Bc.quad(z(a[q], ZC - .05), z(b[q], ZC - .05), z(b[q], ZA), z(a[q], ZA), null, SARD); }
    for (const f of [F[0], F[F.length - 1]]) if (f) Bc.quad(z(f[0], ZC - .05), z(f[1], ZC - .05), z(f[1], ZA), z(f[0], ZA), null, SARD); }

  /* 6 bis. un fondo de asfalto entre las dos calzadas de cada llegada, de la glorieta hasta 10 m más allá de donde el mapa las
     separa y 2,5 m por fuera de cada eje: la calzada genérica dejaba ver ahí un triángulo de prado. Va por debajo de la calzada del mapa. */
  for (const [ks, ke] of LLEG) { const A = denso(RAMALES[ks]), E = denso(RAMALES[ke]).reverse(), U = [], z = p => [p[0], p[1], gt(p[0], p[1]) + .07];
    for (const a of A) { if (dGlo(a[0], a[1]) < RO + 1) continue; const e = E.reduce((m, p) => (Math.hypot(p[0] - a[0], p[1] - a[1]) < Math.hypot(m[0] - a[0], m[1] - a[1]) ? p : m), E[0]); const d = Math.hypot(a[0] - e[0], a[1] - e[1]) || 1, ux = (a[0] - e[0]) / d * 2.5, uy = (a[1] - e[1]) / d * 2.5; U.push([[a[0] + ux, a[1] + uy], [e[0] - ux, e[1] - uy]]); }
    if (U.length > 3) { const u = U[U.length - 1], v = U[U.length - 4], dx = u[0][0] - v[0][0], dy = u[0][1] - v[0][1], l = Math.hypot(dx, dy) || 1; for (const f of [5, 10]) U.push([[u[0][0] + dx / l * f, u[0][1] + dy / l * f], [u[1][0] + dx / l * f, u[1][1] + dy / l * f]]); }
    for (let i = 1; i < U.length; i++) { const a = U[i - 1], b = U[i], zz = (b[0][0] - a[0][0]) * (a[1][1] - a[0][1]) - (b[0][1] - a[0][1]) * (a[1][0] - a[0][0]) > 0; const mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; for (let k = 0; k < 5; k++) { const p0 = mix(a[0], a[1], k / 5), p1 = mix(b[0], b[1], k / 5), p2 = mix(b[0], b[1], (k + 1) / 5), p3 = mix(a[0], a[1], (k + 1) / 5), Qd = zz ? [p0, p1, p2, p3] : [p3, p2, p1, p0]; Ba.quad(z(Qd[0]), z(Qd[1]), z(Qd[2]), z(Qd[3]), Qd.flatMap(p => [p[0] / 12, p[1] / 12]), FONDO); } } }
  /* la bahía de Belalcázar: una losa de concreto tendida sobre el suelo en abanico desde su centro */
  { const n = BAHIA.length, cx = BAHIA.reduce((v, p) => v + p[0], 0) / n, cy = BAHIA.reduce((v, p) => v + p[1], 0) / n, PB = [], COLB = C('#b5b2a8');
    for (let i = 0; i < n; i++) { const a = BAHIA[i], b = BAHIA[(i + 1) % n], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.2)); for (let k = 0; k < m; k++) PB.push([lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)]); }
    const v = (p, f) => { const x = cx + (p[0] - cx) * f, y = cy + (p[1] - cy) * f; return [x, y, gt(x, y) + .1]; }, uv = (...P) => P.flatMap(p => [p[0] / 3, p[1] / 3]), NR = 5;
    for (let i = 0; i < PB.length; i++) { const a = PB[i], b = PB[(i + 1) % PB.length]; { const A = v(a, 1 / NR), B2 = v(b, 1 / NR), O0 = v(a, 0); Bc.tri(O0, A, B2, uv(O0, A, B2), COLB); }
      for (let r = 1; r < NR; r++) { const A = v(a, r / NR), B2 = v(b, r / NR), C2 = v(b, (r + 1) / NR), D = v(a, (r + 1) / NR); Bc.quad(A, D, C2, B2, uv(A, D, C2, B2), COLB); } }
    C14.bahia = PB.length; }

  /* 7. el puente por debajo: dos filas de pilas en la isla, con su dintel */
  for (const s of [(sEN + sES) / 2 - 9, (sEN + sES) / 2 + 9]) { const q = at(s), zt = zR(s) - CANTO, w = oW(s), e = oE(s);
    for (const f of [.14, .5, .86]) { const p = pt(s, lerp(w, e, f)), g = gt(p[0], p[1]); cyl(O.parts, p, g - .4, .6, .6, zt - .9 - g + .4, M.ladr, 16); }
    const a = pt(s, w + .5), b = pt(s, e - .5); beam(O.parts, [a[0], a[1], zt - .45], [b[0], b[1], zt - .45], 1.5, .9, O.M.hormigon); }

  /* 8. el alumbrado del puente y sus rampas: báculos al tresbolillo sobre las barreras; y cuatro en torno al anillo */
  const baculo = (p, z, dir, h) => { cyl(O.parts, p, z, .09, .06, h, M.galv, 8, false); const b = [p[0] + dir[0] * 1.7, p[1] + dir[1] * 1.7]; beam(O.parts, [p[0], p[1], z + h - .05], [b[0], b[1], z + h + .25], .07, .07, M.galv, false); box(O.parts, b, z + h + .14, .62, .26, .12, dir, O.M.luz, false); };
  { let k = 0; for (let s = Z0 + 6; s < Z1 - 4; s += 26, k++) { const sd = k & 1 ? 1 : -1, q = at(s), o = sd > 0 ? oE(s) - BARR / 2 : oW(s) + BARR / 2, p = pt(s, enPuente(s) ? o : o + sd * (BARR / 2 + .5)), n = [q[3] * sd, -q[2] * sd]; baculo(p, zR(s) + (enPuente(s) ? HBARR : 0), n, 8.5); } }
  for (let k = 0; k < 4; k++) { const a = .9 + k * 1.5708, x = GX + Math.cos(a) * (RO + 2.2), y = GY + Math.sin(a) * (RO + 2.2); if (enRamal(x, y, 1.2) || enCalz(x, y, 1)) continue; baculo([x, y], gt(x, y), [-Math.cos(a), -Math.sin(a)], 9); }

  /* 9. bolardos del mapa, árboles y arbustos */
  for (const b of BOLARDOS) { const q = st(b[0], b[1], 16); if (!q || q[0] < 14) continue; const sd = q[1] > med(q[0]) ? 1 : -1, p = pt(q[0], sd > 0 ? Math.max(q[1], oE(q[0]) + .45) : Math.min(q[1], oW(q[0]) - .45)); cyl(O.parts, p, zR(q[0]) + ZA - .02, .09, .09, .85, M.amar, 8, false); }
  const ALT = { saman: [11, 15], guayacan: [7, 10], mango: [8, 11], rosado: [8, 11], ficus: [8, 11] }, especie = h => (h < .34 ? 'saman' : h < .56 ? 'guayacan' : h < .74 ? 'mango' : h < .9 ? 'ficus' : 'rosado');
  const planta = (x, y, z) => { const e = especie(hash(x * 7.1 + y * 3.3)), r = ALT[e]; arbol(x, y, lerp(r[0], r[1], hash(x * 1.3 + y * 9.7)), e, z === undefined ? undefined : { z }); C14.arboles++; };
  for (const a of ARBOLES) { const q = st(a[0], a[1], 30); if (!q || q[0] < 14) continue; let s = q[0], o = q[1]; if (enZona(s) && Math.abs(o - med(s)) < 12) continue; const sd = o > med(s) ? 1 : -1;
    if (o > oW(s) - .7 && o < oE(s) + .7) o = sd > 0 ? oE(s) + .7 : oW(s) - .7; const m = B.find(v => v.sd === sd && Math.abs(s - v.s) < v.hb + RADIO + 1); if (m && Math.abs(o - med(s)) < 12) s = m.s + (s < m.s ? -1 : 1) * (m.hb + RADIO + 1.6);
    const p = pt(s, o), enAnden = o > oW(s) - ANDEN && o < oE(s) + ANDEN; planta(p[0], p[1], enAnden ? zR(s) + ZA - .05 : undefined); }
  /* la hilera del costado oriental entre la quebrada y la calle 17 bis, que se ve en la foto aérea (posiciones estimadas) */
  for (let s = 500; s < 905; s += 11 + R() * 5) { if (dBoca(s, 1) < RADIO + 2) continue; const p = pt(s, oE(s) + ANDEN + 1.6 + R() * 1.2); planta(p[0], p[1]); }
  for (let k = 0; k < 9; k++) { const a = k * 2.4 + .5, r = 4 + hash(k * 3.7) * (RI - 7), x = GX + Math.cos(a) * r, y = GY + Math.sin(a) * r, q = st(x, y, 30); if (q && q[1] > oW(q[0]) - 1.5 && q[1] < oE(q[0]) + 1.5) continue; arbol(x, y, 1.6 + hash(k) * 1.2, 'arbusto', { z: gt(x, y) + ZA }); }
  /* la isla según Street View (abril de 2024, enero de 2026): palmas pequeñas en grupos y un borde de matas de hoja larga junto al sardinel */
  const libre = (x, y) => { const q = st(x, y, 30); return !(q && q[1] > oW(q[0]) - 2 && q[1] < oE(q[0]) + 2); };
  for (let k = 0; k < 7; k++) { const a = k * .9 + .25, r = RI - 3.2 - hash(k * 5.1) * 3, x = GX + Math.cos(a) * r, y = GY + Math.sin(a) * r; if (libre(x, y)) arbol(x, y, 3.6 + hash(k * 2.3) * 1.8, 'plumosa', { z: gt(x, y) + ZA }); }
  for (let k = 0; k < 40; k++) { const a = k / 40 * 6.2832, r = RI - 1.1 - hash(k * 1.7) * .5, x = GX + Math.cos(a) * r, y = GY + Math.sin(a) * r; if (libre(x, y)) arbol(x, y, .8 + hash(k * 3.1) * .4, 'mata', { z: gt(x, y) + ZA }); }

  /* 10. los carros, quietos: dos carriles bajan hacia la UTP (occidente) y dos suben hacia el centro; y unos cuantos en el anillo */
  M.pintura.vertexColors = true; const color = () => (R() < .2 ? 7 : (R() * 7) | 0);
  for (let li = 0; li < 4; li++) for (let s = 30 + R() * 60; s < S1 - 20; s += 34 + R() * 90) { if (enCebra(s, 6) || ((li === 1 || li === 2) && enIsleta(s, 14))) continue; const b = enPuente(s) ? BARR : 0, w = oW(s) + b, e = oE(s) - b, m = med(s), o = li === 0 ? lerp(w, m, .25) : li === 1 ? lerp(w, m, .75) : li === 2 ? lerp(m, e, .25) : lerp(m, e, .75), q = at(s), p = pt(s, o + (R() - .5) * .3), d = li < 2 ? 1 : -1;
    auto(O, M, p, [q[2] * d, q[3] * d], color(), zR(s) + ZC); C14.carros++; }
  for (const [x, y, dx, dy] of [[3262, 2616.5, .95, .3], [3254.5, 2613.5, .8, .6]]) { auto(O, M, [x, y], [dx, dy], color(), gt(x, y) + .1); C14.carros++; }
  for (let k = 0; k < 5; k++) { const a = .4 + k * 1.31 + R() * .3, r = GLORIETA.r + (k & 1 ? 2.2 : -2.2), x = GX + Math.cos(a) * r, y = GY + Math.sin(a) * r; auto(O, M, [x, y], [-Math.sin(a), Math.cos(a)], color(), gt(x, y) + ZC); C14.carros++; }

  const g = O.fin(); G.scene.add(g); C14.group = g; C14.tri = O.tri; C14.at = at; C14.pt = pt; C14.st = st; C14.zR = zR; C14.zG = zG; C14.ready = true;
}
