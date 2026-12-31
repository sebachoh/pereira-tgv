/* La Julita (Pereira) y la avenida por donde se entra: el tramo sur de la Juan B. Gutiérrez, de la glorieta de la calle 9 a la portería de la
   UTP (la universidad la llama «calle 9, vía La Julita»), pasando frente a la estación UTP del MegaCable. La parte norte es juanb.js.

   · Avenida (375 m): losas de concreto, dos sentidos y sin separador. Al occidente, sardinel bajo y un muro de guadua que se echa sobre la vía;
     al oriente, prado con palmas, andén y seto, y más al sur parqueaderos y malla. Perfil: cotas del IGAC (sube de 1.416 a 1.439 m).
   · Conexión vial Álamos–Pinares (360 m): sale de la glorieta en trinchera, pasa por debajo de la avenida y cruza la quebrada por un puente
     de dos arcos de acero café, inclinados y unidos arriba, con tirantes amarillos y rojos (103 m entre juntas, medidos en la foto aérea).
     Asfalto, doble línea amarilla, cicloruta tras un bordillo y andenes de adoquín con franja táctil (Street View de febrero de 2026).
   · Barrio: 74 construcciones con planta y cota de cubierta del IGAC, sus muros, cercas, zonas duras y piscinas. El mapa solo traía dos cajas.

   Estimado: la rasante de la conexión y la altura de los arcos (son posteriores a la cartografía), los estribos, las fachadas (por estilo, según las fotos de las
   carreras 18 y 20), los dos edificios blancos del nororiente y la nave de bóvedas, calcados de la foto aérea, los árboles y los carros.
   La valla de la Universidad Cooperativa y la caseta pintada son de 2019 y 2013: pueden haber cambiado. La estación es de megacable.js y los
   edificios de la universidad, de utp.js. Los datos (lajulitadata.js) los escribe tools/lajulita.py. */
import * as THREE from 'three';
import { lerp, clamp, smooth } from '../util.js';
import { W, M as META, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { Obra, Mascara, areaP, dentro, dlinea, centro, caja, hash, rnd, cancha, SH } from './bloques.js';
import { cyl, beam, box } from './victoria.js';
import { tex, ring } from './landmarks.js';
import { poner } from './carros.js';
import { arbol } from './arboles.js';
import { tinte as C } from './plazasol.js';
import { materiales } from './circunvalar.js';
import { TRK } from './trackgfx.js';
import { LJ as D } from './lajulitadata.js';

export const LJU = { ready: false, listo: false, group: null, tri: 0, casas: 0, arboles: 0, carros: 0, ocultos: 0 };
const X0 = 3500, Y0 = 1730, X1 = 4240, Y1 = 2240, enCaja = (x, y) => x > X0 && x < X1 && y > Y0 && y < Y1;
const tabla = T => s => { let k = 1; while (k < T.length - 1 && T[k][0] < s) k++; const a = T[k - 1], b = T[k]; return lerp(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0]), 0, 1)); };
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y));

/* ───────── un eje: puntos cada 2 m, suavizados. o > 0 queda a la izquierda del avance ───────── */
class Eje {
  constructor(E) {
    let P = [E[0]]; for (let k = 1; k < E.length; k++) { const a = E[k - 1], b = E[k], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let i = 1; i <= n; i++) P.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); }
    for (let v = 0; v < 10; v++) P = P.map((p, i) => (i === 0 || i === P.length - 1 ? p : [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4]));
    this.P = P; this.S = [0]; for (let k = 1; k < P.length; k++) this.S.push(this.S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); this.L = this.S[P.length - 1];
  }
  at(s) { const { P, S } = this; let a = 1, b = P.length - 1; while (a < b) { const m = (a + b) >> 1; if (S[m] < s) a = m + 1; else b = m; } const p = P[Math.max(0, a - 2)], q = P[Math.min(P.length - 1, a + 1)], u = P[a - 1], v = P[a], t = (s - S[a - 1]) / (S[a] - S[a - 1]), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [lerp(u[0], v[0], t), lerp(u[1], v[1], t), (q[0] - p[0]) / l, (q[1] - p[1]) / l]; }
  pt(s, o) { const q = this.at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; }
  st(x, y, lim) {
    const { P, S } = this; let bk = 0, bd = 1e9; for (let k = 0; k < P.length; k += 8) { const d = (P[k][0] - x) ** 2 + (P[k][1] - y) ** 2; if (d < bd) { bd = d; bk = k; } } if (bd > (lim + 18) ** 2) return null;
    bd = lim * lim; let bs = -1, bo = 0; for (let k = Math.max(1, bk - 9); k <= Math.min(P.length - 1, bk + 10); k++) { const a = P[k - 1], b = P[k], sx = b[0] - a[0], sy = b[1] - a[1], l2 = sx * sx + sy * sy, t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / l2, 0, 1), dx = x - a[0] - sx * t, dy = y - a[1] - sy * t, d = dx * dx + dy * dy; if (d < bd) { const l = Math.sqrt(l2); bd = d; bs = S[k - 1] + l * t; bo = (sx * dy - sy * dx) / l; } }
    return bs < 0 ? null : [bs, bo];
  }
}
const AV = new Eje(D.av), CX = new Eje(D.cx);
/* rasantes. El puente de la avenida va recto entre sus estribos; la conexión sube de la glorieta al paso inferior y de ahí a Álamos */
const GLO = [3799.8, 2109.4], ZG = 1415.2, RI = 7.2, RE = 15.4;
const sPB = AV.st(3731.7, 2027.1, 9)[0], sPE = AV.st(3733.4, 1984.4, 9)[0] + 6, sX = CX.st(...AV.pt((sPB + sPE) / 2, 0), 40)[0], sV0 = CX.st(3694, 2000.8, 9)[0], sV1 = CX.st(3563, 1944, 9)[0], sJ0 = CX.st(3679, 1997, 9)[0], sJ1 = CX.st(3586.4, 1951.8, 9)[0];
const zp = tabla([[0, 1415.7], ...D.perfil.slice(1)]), zAV = s => (s > sPB && s < sPE ? lerp(zp(sPB), zp(sPE), (s - sPB) / (sPE - sPB)) : (zp(s - 7) + 2 * zp(s) + zp(s + 7)) / 4);
const ZX = zAV((sPB + sPE) / 2) - 6.6, zcx = tabla([[0, 1416], [30, 1417], [sX - 14, ZX], [sX + 14, ZX + .4], [sJ1, 1430.2], [CX.L, 1436.8]]), zCX = s => (zcx(s - 9) + 2 * zcx(s) + zcx(s + 9)) / 4;
/* secciones: medio ancho de la avenida; bordes de la conexión (izquierda: andén; derecha: bordillo, cicloruta y andén) */
const HA = 3.6, HC = 3.6, CIZ = 5.4, CDE = -8.5, ZC = .15, ZA = .32;
/* las tres placas de asfalto que atan la glorieta con la avenida norte, la conexión y la vía La Julita */
const PLACAS = [[[3848.9, 2164.2], [3826, 2148], [3806, 2134.5], [3792, 2126], [3785.5, 2118], [3800, 2109], [3814, 2111], [3817.5, 2121], [3826, 2134.5], [3840, 2146], [3855.4, 2155.3]],
  [[3767, 2099.6], [3774.4, 2093.4], [3785, 2095.6], [3792, 2097], [3800, 2109], [3785.5, 2114], [3776, 2107.4]], [[3802.6, 2077], [3799, 2085], [3791, 2096], [3800, 2109], [3813.6, 2106], [3815.6, 2096], [3812, 2084], [3810.4, 2077.6]]];
const enGlo = (x, y, m) => Math.hypot(x - GLO[0], y - GLO[1]) < RE + m || (x > 3760 && x < 3862 && y > 2070 && y < 2172 && PLACAS.some(P => dentro(x, y, P) || (m > 0 && dlinea(x, y, P, true) < m)));
const enAV = (x, y, m) => { const q = AV.st(x, y, 14); return !!q && Math.abs(q[1]) < HA + m; };
const enCX = (x, y, m) => { const q = CX.st(x, y, 16); return !!q && q[1] < CIZ + m && q[1] > CDE - m; };
const enMia = (x, y, m) => enCaja(x, y) && (enGlo(x, y, m) || enAV(x, y, m) || enCX(x, y, m));

/* ───────── el suelo: cada vía lleva el relieve a su rasante y los taludes salen de ella ───────── */
const talud = (z, zv, d, sub, baja) => (d <= 0 ? zv : clamp(z, zv - d * baja, zv + d * sub));
export function padLaJulita() {
  const top = (x, y, z) => {
    { const d = Math.hypot(x - GLO[0], y - GLO[1]) - RE - 2; if (d < 26) z = talud(z, ZG, d, .3, .3); }
    const a = AV.st(x, y, 34); if (a && a[0] > 6 && a[0] < AV.L - 1 && (a[0] < sPB || a[0] > sPE)) { const f = a[0] < 40 ? smooth(4, 34, a[0]) : 1 - smooth(AV.L - 24, AV.L - 2, a[0]); z = lerp(z, talud(z, zAV(a[0]), Math.abs(a[1]) - (a[1] > 0 ? 7 : 5.5), .5, .5), f); }
    else if (a && a[0] >= sPB && a[0] <= sPE) z = Math.min(z, zAV(a[0]) - .35 + Math.max(0, Math.abs(a[1]) - 7.5) * .5);   /* bajo el tablero, que el terreno no asome */
    const c = CX.st(x, y, 40); if (c && c[0] > 1 && c[0] < sV0 + 10) { const e = c[1] > 0 ? c[1] - CIZ - .8 : CDE - .8 - c[1], zv = zCX(c[0]), f = smooth(0, 16, c[0]) * (1 - smooth(sV0 - 2, sV0 + 10, c[0])); z = lerp(z, talud(z, zv, e, .72, .55), f); }
    else if (c && c[0] >= sV1 - 10 && c[0] < CX.L - .1) { const e = c[1] > 0 ? c[1] - CIZ - .8 : CDE - .8 - c[1]; z = lerp(z, talud(z, zCX(c[0]), e, .7, .75), smooth(sV1 - 10, sV1 + 2, c[0]) * (e > 0 ? 1 - smooth(CX.L - 10, CX.L, c[0]) : 1)); }
    return z;
  };
  (W.pads = W.pads || []).push({ x0: X0, y0: Y0, x1: X1, y1: Y1, calles: true, top, cut: top }); LJU.pad = true;
}

/* ───────── las construcciones que no están en el IGAC (foto aérea; plantas y pisos estimados) ───────── */
const NAVES = [[[3905.8, 2060.8], [3931.9, 2040], [3921.5, 2023.3], [3894.4, 2045.2]], [[3903.8, 2039], [3921.5, 2023.3], [3909, 2005.6], [3889.2, 2017]]];
const BLANCOS = [[[4149, 1978], [4171, 1993.6], [4179, 1972.7], [4158.4, 1960.2]], [[4180.3, 1958.1], [4201, 1970.6], [4208, 1954], [4190.7, 1940.4]]];
const CASETA = [[3787, 1752.6], [3795, 1753.6], [3794.2, 1759.8], [3786.2, 1758.8]], GARITA = [3762.5, 1866.6];
/* pisos y estilo de las que se reconocen en la foto; las demás salen de su cota y del color de su cubierta */
const FICHA = { 7300: { e: 'tor', col: [.86, .87, .88] }, 7256: { e: 'tor', col: [.84, .86, .88] }, 7222: { e: 'apt', r: 'met' }, 8412: { e: 'apt', r: 'met' }, 7201: { e: 'apt', r: 'met' }, 7218: { e: 'res', col: [.93, .93, .92] },
  7148: { e: 'con' }, 7134: { e: 'bla' }, 8419: { e: 'bla' }, 8421: { e: 'con' }, 8422: { e: 'con' }, 8411: { e: 'bla' }, 8414: { e: 'blq' } };
/* la torre de consultorios de la glorieta (planta del mapa) y, de la foto aérea, los lotes de tierra y los pedazos de bosque */
const ARTM = [[3790, 2136], [3793, 2132.5], [3801, 2138], [3802, 2136.5], [3826.5, 2156], [3826, 2161], [3796.5, 2165], [3794, 2162.5]];
const AE = P => P.map(p => [3560 + p[0] / 2, 2260 - p[1] / 2]);
const LOTES = [AE([[374, 478], [388, 436], [412, 396], [444, 368], [468, 382], [470, 430], [456, 474], [430, 500], [388, 502]]), AE([[704, 384], [748, 330], [796, 354], [776, 420], [738, 432]])];
const BOSQUES = [[AE([[0, 290], [60, 390], [130, 415], [200, 410], [240, 380], [345, 380], [345, 440], [326, 500], [240, 498], [130, 545], [50, 580], [0, 590]]), 'guadua', 5.2], [AE([[380, 560], [480, 548], [530, 512], [640, 530], [655, 570], [600, 610], [540, 610], [480, 588], [420, 606]]), 'guadua', 5.4],
  [AE([[376, 366], [402, 316], [436, 322], [432, 346], [462, 346], [440, 366], [404, 392], [386, 424]]), 'ficus', 6.5], [AE([[640, 170], [660, 120], [720, 92], [790, 96], [826, 118], [800, 150], [762, 190], [690, 196]]), 'saman', 10], [AE([[874, 440], [900, 398], [936, 420], [950, 470], [900, 470]]), 'mango', 6.5],
  [AE([[1140, 740], [1160, 640], [1200, 650], [1256, 740], [1240, 800], [1160, 810]]), 'guadua', 6]];
const antih = P => (areaP(P) < 0 ? P.slice().reverse() : P), horar = P => (areaP(P) > 0 ? P.slice().reverse() : P);

/* ───────── antes de levantar la ciudad ───────── */
/* la calzada de este módulo empieza en x = 3 524: el cruce de la punta occidental lo sigue poniendo la ciudad */
const oeste = (x, y) => x < 3525 && x > 3480 && y > 1905 && y < 1970;
export function prepLaJulita() {
  if (!LJU.pad || !W.roads || !W.cellPT) return; const gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || f(x, y); };
  { const pv = W.pisa; W.pisa = (x, y) => (pv && pv(x, y)) || (x > 3524 && x < 3545 && enMia(x, y, .5)); }
  const mia = m => (x, y) => !oeste(x, y) && enMia(x, y, m);
  W.roads.forEach(r => { const Q = r.P; if (Q.rio || Q.lju || r.cls === 3 || r.cls === 4) return; let n = 0, t = 0; const N = Q.length / 2; for (let k = 0; k < N; k++) { const x = Q[k * 2], y = Q[k * 2 + 1], u = k ? Q[k * 2 - 2] : x, v = k ? Q[k * 2 - 1] : y, L = Math.hypot(x - u, y - v); if (L > 900 || (!enCaja(x, y) && !enCaja(u, v))) { t++; continue; } const m = Math.max(1, Math.ceil(L / 4)); for (let i = 1; i <= m; i++) { t++; if (enMia(lerp(u, x, i / m), lerp(v, y, i / m), .5)) n++; } } if (!n) return; Q.lju = true;
    if (n === t) { Q.covered = true; for (const h of ['sinCalzada', 'sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, h, () => true); return; }   /* las que van enteras por aquí las pone este módulo, con sus tableros y rampas */
    if (r.cls === 5) return; gancho(Q, 'sinCalzada', mia(.8)); gancho(Q, 'sinAnden', mia(3.4)); gancho(Q, 'sinPoste', mia(7)); gancho(Q, 'sinFarola', mia(7)); });
  /* dos callecitas del mapa que atraviesan casas del conjunto del oriente */
  { const C3 = D.edif.filter(e => e[0] === 8416 || e[0] === 7169 || e[0] === 7187), en = (x, y) => C3.some(e => dentro(x, y, e[3]) || dlinea(x, y, e[3], true) < 1.5); W.roads.forEach(r => { const Q = r.P; let ok = false; for (let k = 0; k < Q.length; k += 2) if (Q[k] > 4070 && Q[k] < 4190 && Q[k + 1] > 1860 && Q[k + 1] < 2000) ok = true; if (ok) for (const h of ['sinCalzada', 'sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, h, en); }); }
  if (W.junc) for (const J of W.junc) if (!oeste(J.x, J.y) && enMia(J.x, J.y, 2)) { J.sinAnden = true; J.lift = -3; }   /* el disco del cruce se entierra: la placa va encima */
  { const pv = W.sinSenal; W.sinSenal = (x, y) => (pv && pv(x, y)) || enMia(x, y, 2); }
  /* las dos cajas que el mapa traía en el barrio: la torre de 27 pisos, de tres, y un bloque macizo donde hay torre y zócalo */
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x < 3790 || x > 4230 || y < 1870 || y > 2200 || W.bHide[b]) continue; if (dentro(x, y, ARTM)) { W.bHide[b] = 1; LJU.ocultos++; continue; } if (x < 3840 || y > 2180) continue; if (D.edif.some(e => dentro(x, y, e[3])) || ring(b).some(p => D.edif.some(e => dentro(p[0], p[1], e[3])))) { W.bHide[b] = 1; LJU.ocultos++; } }
  const m = new Mascara(X0, Y0, X1, Y1, 2); m.linea(AV.P, HA + 2.6); m.linea(CX.P.filter((p, i) => CX.S[i] < sV0), 13); for (const P of LOTES) m.poli(P, 0); m.poli(ARTM, 3); m.linea(CX.P, 8); for (const P of PLACAS) m.poli(P, 3); m._caja([GLO[0] - 20, GLO[1] - 20, GLO[0] + 20, GLO[1] + 20], (x, y) => Math.hypot(x - GLO[0], y - GLO[1]) < 19);
  for (const e of D.edif) m.poli(e[3], 2); for (const P of [...NAVES, ...BLANCOS, CASETA]) m.poli(P, 2); for (const z of D.duras) m.poli(z[1], .5); for (const P of D.piscinas) m.poli(P, 1.5);
  { const ln = []; for (let s = 6; s < AV.L; s += 5) if (s < sPB - 2 || s > sPE + 2) ln.push(AV.pt(s, 5.5)); m.linea(ln, 3); } m.aplica();
  if (META.labels && !META.labels.some(l => l[0] === 'La Julita')) META.labels.push(['La Julita', 4040, 2010, 2]);
  LJU.listo = true;
}

/* ───────── construcción ───────── */
const BLA = C('#ecece6'), AMA = C('#e3b21c'), GRIS = C('#cfcdc5'), LOSA = C('#c9c5ba'), PAVI = C('#b5b2a8'), ADO = C('#8f918f');
export function buildLaJulita() {
  if (!LJU.listo || LJU.ready) return;
  const O = new Obra('la-julita'), M = materiales(), R = rnd(9127), Ba = O.buf(M.asf, false, 2), Bn = O.buf(M.con, false, 2), Bv = O.buf(M.pas, false, 2), Bp = O.buf(M.pint, false, 3), amarillo = new THREE.MeshStandardMaterial({ color: 0xe0a31b, roughness: .6 }), Bc = O.buf(M.negro, false), LUCES = [];
  const pon = (p, h, e, dz) => { arbol(p[0], p[1], h, e, { z: suelo(p[0], p[1]) + (dz || 0) }); LJU.arboles++; };
  const carro = (p, d, z) => { poner(p, d, z, { taxi: R() < .18 }); LJU.carros++; };
  /* una franja entre los desvíos o0 < o1 del eje E; z(s, x, y): cota de su plano */
  const franja = (E, B, s0, s1, o0, o1, z, t, col, paso) => { const n = Math.max(1, Math.ceil((s1 - s0) / (paso || 3))); for (let i = 0; i < n; i++) { const a = lerp(s0, s1, i / n), b = lerp(s0, s1, (i + 1) / n), q = (s, o) => { const p = E.pt(s, o); return [p[0], p[1], z(s, p[0], p[1])]; }; B.quad(q(a, o1), q(a, o0), q(b, o0), q(b, o1), [o1 / t, a / t, o0 / t, a / t, o0 / t, b / t, o1 / t, b / t], col); } };
  const canto = (E, B, s0, s1, o, za, zb, izq, col) => { const n = Math.max(1, Math.ceil((s1 - s0) / 3)); for (let i = 0; i < n; i++) { const a = lerp(s0, s1, i / n), b = lerp(s0, s1, (i + 1) / n), q = (s, f) => { const p = E.pt(s, o); return [p[0], p[1], f(s, p[0], p[1])]; }; if (izq) B.quad(q(b, za), q(a, za), q(a, zb), q(b, zb), null, col); else B.quad(q(a, za), q(b, za), q(b, zb), q(a, zb), null, col); } };
  /* la cota de cada vía: la del tablero sobre los puentes; en tierra, la más alta del suelo dibujado a lo ancho, para que ni el terreno asome ni
     la pintura se hunda; hacia los extremos se funde con el suelo tal cual, que es donde empalma con lo de al lado */
  const tramos = (E, Z, sa, sb, os) => { const memo = new Map(), alto = s => { const k = Math.round(s * 4); let v = memo.get(k); if (v === undefined) { v = -1e9; for (const o of os) { const p = E.pt(s, o); v = Math.max(v, suelo(p[0], p[1])); } memo.set(k, v); } return v; };
    return { f: dz => (s, x, y) => { if (s > sa && s < sb) return Z(s) + dz; const k = smooth(7, 12, s) * (1 - smooth(E.L - 10, E.L - 3, s)); return (k <= 0 ? suelo(x, y) : k >= 1 ? alto(s) : lerp(suelo(x, y), alto(s), k)) + dz; } }; };

  /* 1. la avenida: losas de concreto, sardinel, y al oriente prado, andén y seto */
  const TA = tramos(AV, zAV, sPB, sPE, [-HA, -1.8, 0, 1.8, HA, HA + 3]), SA0 = 5, SA1 = AV.L - 2, sEnt = AV.st(3756, 1873, 9)[0], sUcc = sEnt + 9, cortes = [SA0, sPB, sPE, sEnt - 22, sEnt - 4, sUcc, SA1];
  for (let j = 0; j < cortes.length - 1; j++) { const a = cortes[j], b = cortes[j + 1], pte = a === sPB, boca = a === sEnt - 4, estac = a === sEnt - 22, sur = a === sUcc;
    for (const f of [-1, -.5, 0, .5]) franja(AV, Bn, a, b, HA * f, HA * (f + .5), TA.f(ZC), 3.6, PAVI);
    canto(AV, Bn, a, b, -HA, TA.f(ZC - .03), TA.f(ZA), true, GRIS); franja(AV, Bn, a, b, -HA - .18, -HA, TA.f(ZA), 3, GRIS); canto(AV, Bn, a, b, -HA - .18, TA.f(-.3), TA.f(ZA), false, GRIS);
    if (boca) { franja(AV, Bn, a, b, HA, HA + 5, TA.f(ZC), 3.6, PAVI); continue; }
    canto(AV, Bn, a, b, HA, TA.f(ZC - .03), TA.f(ZA), false, GRIS); franja(AV, Bn, a, b, HA, HA + .18, TA.f(ZA), 3, GRIS);
    const g = pte || sur ? .18 : 1.5; if (!pte && !sur) franja(AV, Bv, a, b, HA + .18, HA + g, TA.f(ZA - .03), 4);
    franja(AV, Bn, a, b, HA + g, HA + g + 1.7, TA.f(ZA), 3, LOSA); canto(AV, Bn, a, b, HA + g + 1.7, TA.f(-.4), TA.f(ZA), true, GRIS);
    if (!pte && !sur) { franja(AV, Bp, a, b, HA + g + 1.5, HA + g + 1.58, TA.f(ZA + .012), 2, BLA);
      if (!estac) for (let s = a + 1.5; s < b - 1; s += 1.05) pon(AV.pt(s, HA + g + 2.5), .95 + R() * .25, 'arbusto', ZA - .15); }
  }
  /* 2. sus dos bordes: guadual al occidente, arecas y arbolitos al oriente */
  const sG = AV.st(3767, 1800, 9)[0], fuera = (p, m) => enCX(p[0], p[1], m) || enGlo(p[0], p[1], m);
  for (let s = 26; s < sG; s += 2.7) { if (s > sPB - 9 && s < sPE + 8) continue; const q = AV.pt(s + R(), -HA - 1.5 - R() * .7), p = AV.pt(s + R() * 2, -HA - 3 - R() * 1.6), u = AV.pt(s + R() * 2, -HA - 6.4 - R() * 2.5); if (!fuera(q, 3)) pon(q, .8 + R() * .5, 'mata'); if (!fuera(p, 3)) pon(p, 8 + R() * 5, 'guadua'); if (!fuera(u, 3)) pon(u, 10 + R() * 5, R() < .62 ? 'guadua' : R() < .5 ? 'yarumo' : 'ficus'); }
  for (let s = 14, k = 0; s < sEnt - 24; s += 8.5, k++) { if (s > sPB - 3 && s < sPE + 3) continue; pon(AV.pt(s, HA + .85), k % 3 ? 3 + R() * 1.4 : 4.6 + R(), k % 3 === 1 ? 'guayacan' : 'plumosa', ZA - .1); }
  for (const [s, o] of [[30, -9], [46, 13], [70, 14]]) { const p = AV.pt(s, o); if (!fuera(p, 5)) pon(p, 12 + R() * 2, 'saman'); }
  /* postes de la red con sus cables y luminaria de brazo (alternan madera y concreto) */
  { const F = []; for (let s = 16, k = 0; s < SA1; s += 31, k++) { if (s > sPB - 1 && s < sPE + 1) s = sPE + 3; const o = s > sEnt - 24 ? HA + 2.3 : HA + .5, p = AV.pt(s, o), q = AV.at(s), n = [-q[3], q[2]], z = suelo(p[0], p[1]) + ZA; cyl(O.parts, p, z - .4, .16, .11, 9.6, k % 2 ? M.mad : O.M.hormigon, 8);
      beam(O.parts, [p[0] - n[0] * .9, p[1] - n[1] * .9, z + 8.7], [p[0] + n[0] * .9, p[1] + n[1] * .9, z + 8.7], .1, .1, M.mad); beam(O.parts, [p[0], p[1], z + 7], [p[0] - n[0] * 1.9, p[1] - n[1] * 1.9, z + 7.5], .06, .06, M.galv); box(O.parts, [p[0] - n[0] * 2.1, p[1] - n[1] * 2.1], z + 7.42, .3, .62, .12, [-q[3], q[2]], O.M.luz); LUCES.push([p[0] - n[0] * 3.4, p[1] - n[1] * 3.4, 10, AV, TA]); F.push([p, z + 8.8, n]); if (k === 6) cyl(O.parts, [p[0] + n[0] * .4, p[1] + n[1] * .4], z + 6.6, .3, .3, .95, M.galv, 10); }
    for (let i = 1; i < F.length; i++) for (const o of [-.8, -.3, .3, .8]) { const a = F[i - 1], b = F[i], v = (t, dz) => [lerp(a[0][0] + a[2][0] * o, b[0][0] + b[2][0] * o, t), lerp(a[0][1] + a[2][1] * o, b[0][1] + b[2][1] * o, t), lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * .6 + dz]; for (let k = 0; k < 5; k++) Bc.quad(v(k / 5, 0), v((k + 1) / 5, 0), v((k + 1) / 5, .03), v(k / 5, .03)); } }

  /* 3. tableros: losa, vigas, baranda amarilla sobre bordillo y pilas donde el suelo queda lejos */
  const tablero = (E, Z, a, b, oi, od, pilas, canal) => {
    const v = dz => s => Z(s) + dz; canto(E, Bn, a, b, oi, v(-canal), v(.55), true, GRIS); canto(E, Bn, a, b, od, v(-canal), v(.55), false, GRIS); franja(E, O.buf(O.M.hormigon), a, b, od, oi, v(-.02), 3); { const B = O.buf(O.M.hormigon), n = Math.ceil((b - a) / 3); for (let i = 0; i < n; i++) { const s0 = lerp(a, b, i / n), s1 = lerp(a, b, (i + 1) / n), q = (s, o) => { const p = E.pt(s, o); return [p[0], p[1], Z(s) - canal]; }; B.quad(q(s0, od), q(s0, oi), q(s1, oi), q(s1, od)); } }
    for (const o of [oi, od]) { const g = o > 0 ? -.3 : .3; franja(E, Bn, a, b, Math.min(o, o + g), Math.max(o, o + g), v(.55), 3, GRIS); canto(E, Bn, a, b, o + g, v(.1), v(.55), o < 0, GRIS);
      const n = Math.round((b - a) / 2.2); let pv = null; for (let i = 0; i <= n; i++) { const s = lerp(a, b, i / n), p = E.pt(s, o + g / 2), z = Z(s) + .55; cyl(O.parts, p, z, .05, .05, .72, amarillo, 6); if (pv) for (const h of [.34, .7]) beam(O.parts, [pv[0], pv[1], pv[2] + h], [p[0], p[1], z + h], .075, .075, amarillo); pv = [p[0], p[1], z]; } }
    for (const s of pilas) { const q = E.at(s), c = E.pt(s, (oi + od) / 2), g = suelo(c[0], c[1]), z = Z(s) - canal; if (z - g < 1.5) continue; box(O.parts, c, z - 1.1, 1.6, (oi - od) * .8, 1.1, [q[2], q[3]], O.M.hormigon); for (const f of z - g > 9 ? [-.24, .24] : [-.3, 0, .3]) { const p = E.pt(s, (oi + od) / 2 + (oi - od) * f), gp = suelo(p[0], p[1]); cyl(O.parts, p, gp - 1, z - g > 9 ? .8 : .4, z - g > 9 ? .7 : .4, z - 1.1 - gp + 1, O.M.hormigon, 14); } }
  };
  tablero(AV, zAV, sPB, sPE, HA + 2.3, -HA - .5, [sPB + (sPE - sPB) * .26, sPB + (sPE - sPB) * .74], 1.15);
  tablero(CX, zCX, sV0, sV1, CIZ + .4, CDE - .4, [], 1.7);
  /* el puente: dos arcos de acero café inclinados hacia adentro, travesaños arriba y tirantes que alternan amarillo y rojo */
  { const cafe = new THREE.MeshStandardMaterial({ color: 0x5a3a2c, roughness: .55, metalness: .25 }), rojo = new THREE.MeshStandardMaterial({ color: 0xa3262b, roughness: .55 }), N = 26, ALT = 14.5, om = (CIZ + CDE) / 2, oe = (CIZ - CDE) / 2 + .55;
    const arco = (t, g) => { const f = 4 * t * (1 - t), s = lerp(sJ0, sJ1, t), p = CX.pt(s, om + g * lerp(oe, 3.5, f)); return [p[0], p[1], zCX(s) - .6 + (ALT + .6) * f]; };
    for (const g of [1, -1]) { for (let k = 0; k < N; k++) beam(O.parts, arco(k / N, g), arco((k + 1.04) / N, g), .75, .95, cafe);
      for (let k = 3, i = 0; k < N - 2; k += 2, i++) { const t = k / N, d = t < .5 ? -2.6 : 2.6, sb = lerp(sJ0, sJ1, t) + (i % 2 ? d : -d) * .8, b = CX.pt(sb, om + g * (oe - .1)); beam(O.parts, [b[0], b[1], zCX(sb) - .3], arco(t, g), .24, .24, i % 2 ? rojo : amarillo); } }
    for (let k = 6; k <= N - 6; k += 2) beam(O.parts, arco(k / N, 1), arco(k / N, -1), .4, .45, cafe);
    for (const [a, b] of [[6, 8], [N - 6, N - 8]]) { const u = arco(b / N, 1), v = arco(b / N, -1), m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2]; for (const g of [1, -1]) beam(O.parts, arco(a / N, g), m, .3, .35, cafe); }
    for (const s of [sJ0, sJ1]) { const p = CX.pt(s, om), q = CX.at(s), g = suelo(p[0], p[1]); box(O.parts, p, g - 1, 2.4, 2 * oe + 1.2, Math.max(1, zCX(s) - 1.7 - g + 1), [q[2], q[3]], O.M.hormigon); } }

  /* 4. la conexión Álamos–Pinares */
  const TX = tramos(CX, zCX, sV0, sV1, [CDE, -6.5, -4, -1.5, 1, 3.6, CIZ]), SX0 = 2, SX1 = CX.L - .5, zf = TX.f;
  for (const [a, b] of [[SX0, sV0], [sV0, SX1]]) {
    for (const f of [-1, -.5, 0, .5]) franja(CX, Ba, a, b, HC * f, HC * (f + .5), zf(ZC), 12, BLA);
    canto(CX, Bn, a, b, HC, zf(ZC - .03), zf(ZA), false, GRIS); franja(CX, Bn, a, b, HC, HC + .18, zf(ZA), 3, GRIS); franja(CX, Bn, a, b, HC + .18, CIZ, zf(ZA), 1.2, ADO); canto(CX, Bn, a, b, CIZ, zf(-.4), zf(ZA), true, GRIS);
    canto(CX, Bn, a, b, -HC, zf(ZC - .03), zf(ZA + .06), true, GRIS); franja(CX, Bn, a, b, -HC - .4, -HC, zf(ZA + .06), 3, GRIS); canto(CX, Bn, a, b, -HC - .4, zf(ZC - .03), zf(ZA + .06), false, GRIS);
    franja(CX, Ba, a, b, -6.5, -HC - .4, zf(ZC), 12, C('#d5d8dc')); canto(CX, Bn, a, b, -6.5, zf(ZC - .03), zf(ZA), true, GRIS); franja(CX, Bn, a, b, CDE, -6.5, zf(ZA), 1.2, ADO); canto(CX, Bn, a, b, CDE, zf(-.4), zf(ZA), false, GRIS);
    for (const [o0, o1, c, z] of [[.07, .19, AMA, ZC], [-.19, -.07, AMA, ZC], [3.3, 3.42, BLA, ZC], [-3.42, -3.3, BLA, ZC], [-4.28, -4.18, BLA, ZC], [-6.4, -6.3, BLA, ZC], [4.45, 4.8, AMA, ZA], [-7.75, -7.4, AMA, ZA]]) franja(CX, Bp, a, b, o0, o1, zf(z + .016), 2, c);
  }
  /* flechas de la cicloruta y luminarias altas con su banda naranja al pie */
  for (let s = 18; s < SX1 - 6; s += 42) { const z = (u, o) => { const p = CX.pt(u, o); return [p[0], p[1], zf(ZC + .02)(u, p[0], p[1])]; }; Bp.quad(z(s, -5.25), z(s, -5.35), z(s + 1.2, -5.35), z(s + 1.2, -5.25), null, BLA); Bp.tri(z(s + 1.2, -4.95), z(s + 1.2, -5.65), z(s + 2.1, -5.3), null, BLA); }
  for (let s = 12; s < SX1; s += 29) { const o = CIZ + (s > sV0 ? -.1 : .5), p = CX.pt(s, o), q = CX.at(s), n = [q[3], -q[2]], z = zf(s > sV0 ? .5 : 0)(s, p[0], p[1]); cyl(O.parts, p, z, .1, .06, 9.2, M.galv, 8); cyl(O.parts, p, z + .5, .108, .108, .5, amarillo, 8); beam(O.parts, [p[0], p[1], z + 9.1], [p[0] + n[0] * 2.2, p[1] + n[1] * 2.2, z + 9.7], .06, .06, M.galv); box(O.parts, [p[0] + n[0] * 2.4, p[1] + n[1] * 2.4], z + 9.62, .7, .3, .1, n, O.M.luz); }

  for (let s = 12; s < SX1; s += 29) { const p = CX.pt(s, 1); LUCES.push([p[0], p[1], 11, CX, TX]); }

  /* 5. la glorieta de la calle 9 */
  { const c = GLO, anillo = (B, r0, r1, z0, z1, col, t) => { for (let i = 0; i < 48; i++) { const a = i / 48 * 6.28319, b = (i + 1) / 48 * 6.28319, q = (r, f, z) => { const x = c[0] + Math.cos(f) * r, y = c[1] + Math.sin(f) * r; return [x, y, suelo(x, y) + z]; }, A = q(r0, a, z0), D1 = q(r1, a, z1), C1 = q(r1, b, z1), B1 = q(r0, b, z0); B.quad(A, D1, C1, B1, [A[0] / t, A[1] / t, D1[0] / t, D1[1] / t, C1[0] / t, C1[1] / t, B1[0] / t, B1[1] / t], col); } };
    for (const P of PLACAS) O.losa(P, null, ZC - .012, O.S.asf, 6, null, 3); anillo(Ba, RI, RI + 4, ZC, ZC, BLA, 12); anillo(Ba, RI + 4, RE, ZC, ZC - .02, BLA, 12);
    { const B = Bn; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.28319, b = (i + 1) / 48 * 6.28319, q = (f, z) => { const x = c[0] + Math.cos(f) * RI, y = c[1] + Math.sin(f) * RI; return [x, y, suelo(x, y) + z]; }; B.quad(q(a, ZC - .03), q(b, ZC - .03), q(b, ZA), q(a, ZA), null, GRIS); } } anillo(Bn, RI - .25, RI, ZA, ZA, GRIS, 3); anillo(Bv, 0, RI - .25, ZA + .25, ZA - .02, null, 4);
    anillo(Bp, RI + .25, RI + .37, ZC + .018, ZC + .018, AMA, 2);
    for (let k = 0; k < 9; k++) { const a = k * .7, r = 3 + (k % 3) * 1.2; pon([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], .6 + R() * .3, k % 2 ? 'flor' : 'duranta', ZA); }
    /* triángulo achurado y topes amarillos entre las dos calzadas del norte */
    const T0 = [3834, 2148], TA1 = [3809.5, 2128.5], TB = [3815.5, 2123.5], Q = (p, z) => [p[0], p[1], suelo(p[0], p[1]) + z], mz = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    for (let k = 0; k < 5; k++) { const t = .1 + k * .19, a = mz(T0, TA1, t), b = mz(T0, TB, t), a1 = mz(T0, TA1, t + .08), b1 = mz(T0, TB, t + .08); Bp.quad(Q(a, ZC + .02), Q(b, ZC + .02), Q(b1, ZC + .02), Q(a1, ZC + .02), null, AMA); }
    for (const e of [TA1, TB]) { const n = 16, d = [e[0] - T0[0], e[1] - T0[1]], l = Math.hypot(...d); for (let k = 0; k <= n; k++) { const p = mz(T0, e, k / n); box(O.parts, p, suelo(p[0], p[1]) + ZC, .8, .16, .08, [d[0] / l, d[1] / l], M.tach, false); } }
    /* cebras de los tres brazos */
    const cebra = (p, d, w) => { for (let o = -w / 2; o < w / 2 - .3; o += 1) { const q = (u, v) => { const x = p[0] + d[0] * u - d[1] * v, y = p[1] + d[1] * u + d[0] * v; return [x, y, suelo(x, y) + ZC + .02]; }; Bp.quad(q(-1.6, o), q(-1.6, o + .5) && q(1.6, o), q(1.6, o + .5), q(-1.6, o + .5), null, BLA); } };
    { const q = AV.at(5); cebra([q[0], q[1]], [q[2], q[3]], 7); const u = CX.at(5); cebra([u[0], u[1]], [u[2], u[3]], 7); cebra([3843, 2154.4], [.8, .6], 10); }
    for (const [x, y] of [[3787, 2129.5], [3781, 2133], [3798.5, 2134.6], [3807, 2139.6], [3816, 2146.4], [3825, 2152.8]]) pon([x, y], 6.4 + R() * 1.2, 'real');
    for (const [x, y] of [[3782.5, 2121.5], [3818.5, 2117.5], [3818.2, 2098.5], [3787.5, 2091.8]]) { const d = Math.hypot(GLO[0] - x, GLO[1] - y), n = [(GLO[0] - x) / d, (GLO[1] - y) / d], z = suelo(x, y); cyl(O.parts, [x, y], z - .3, .1, .06, 9.3, M.galv, 8); beam(O.parts, [x, y, z + 8.9], [x + n[0] * 2.2, y + n[1] * 2.2, z + 9.5], .06, .06, M.galv); box(O.parts, [x + n[0] * 2.4, y + n[1] * 2.4], z + 9.42, .7, .3, .1, n, O.M.luz); LUCES.push([x + n[0] * 4, y + n[1] * 4, 12]); }
    carro([3789.5, 2106], [-.25, 1], suelo(3789.5, 2106) + ZC); carro([3811, 2101], [.35, -1], suelo(3811, 2101) + ZC); carro([3823, 2138.4], [-.75, -.66], suelo(3823, 2138.4) + ZC); }

  /* 6. frente a la estación: parqueadero destapado tras cerca de listones, garita de ladrillo con su valla y carros en diagonal */
  const PARQ = [[3764.5, 1893.6], [3797, 1893.8], [3826, 1891.8], [3834, 1884], [3831, 1877.4], [3795, 1877.6], [3764, 1879.2]];
  O.losa(PARQ, null, .06, O.S.tie, 6, null, 4); for (let x = 3770; x < 3828; x += 2.9) for (const y of [1890.2, 1880.4]) if (R() < .72) { const p = [x, y]; if (dentro(p[0] - 2, p[1], PARQ) && dentro(p[0] + 2, p[1], PARQ)) carro(p, [.12, y > 1885 ? -1 : 1], suelo(x, y) + .1); }
  const listones = (P, h, mat, paso) => { for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / paso)); let pv = null; for (let i = 0; i <= n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], z = suelo(p[0], p[1]); cyl(O.parts, p, z - .2, .06, .05, h + .2, mat, 5); if (pv) for (const f of [.3, .62, .94]) beam(O.parts, [pv[0], pv[1], pv[2] + h * f], [p[0], p[1], z + h * f], .035, .12, mat, false); pv = [p[0], p[1], z]; } } };
  listones([[3764.5, 1893.6], [3797, 1893.8], [3826, 1891.8]], 1.5, M.mad, 2.4); listones([[3764, 1879.2], [3764.5, 1893.6]], 1.5, M.mad, 2.4);
  { const s = AV.st(GARITA[0], GARITA[1], 12)[0], p = AV.pt(s, HA + 3.6), q = AV.at(s), d = [q[2], q[3]], n = [-q[3], q[2]], z = suelo(p[0], p[1]); box(O.parts, p, z - .3, 2.2, 1.9, 1.35, d, new THREE.MeshStandardMaterial({ color: 0xa85a3c, roughness: .9 })); for (const u of [-1, 1]) for (const v of [-.85, .85]) box(O.parts, [p[0] + d[0] * u + n[0] * v, p[1] + d[1] * u + n[1] * v], z + 1, .12, .12, 1.4, d, M.negro); box(O.parts, p, z + 1.1, 1.9, 1.6, 1.15, d, M.cris, false); box(O.parts, p, z + 2.4, 2.7, 2.4, .14, d, O.M.oscuro);
    const mt = new THREE.MeshStandardMaterial({ roughness: .7, map: tex(1024, 512, (c, w, h) => { c.fillStyle = '#23262b'; c.fillRect(0, 0, w, h); c.fillStyle = '#8fd0c6'; c.font = '800 190px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('UCC', w * .3, h * .5); c.fillStyle = '#e9ecec'; c.font = '600 40px Arial, sans-serif'; c.fillText('Universidad Cooperativa', w * .3, h * .66); c.fillText('de Colombia', w * .3, h * .76); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(w * .59, h * .16, 3, h * .62); c.fillStyle = '#e9ecec'; c.textAlign = 'left'; c.font = '700 48px Arial, sans-serif'; ['LO MEJOR', 'DE TI', 'HACIENDO', 'LO MEJOR', 'POR LOS', 'DEMÁS'].forEach((t, i) => c.fillText(t, w * .63, h * (.25 + i * .105))); }) }), B = O.buf(mt), e = 2.5, zb = z + 2.75, f = -1.25, V = (u, zz) => [p[0] + d[0] * u + n[0] * f, p[1] + d[1] * u + n[1] * f, zz];
    /* de cara a la vía: visto desde ella, el avance (sur) queda a la derecha */
    B.quad(V(-e, zb), V(e, zb), V(e, zb + 2.5), V(-e, zb + 2.5), [0, 0, 1, 0, 1, 1, 0, 1]); box(O.parts, [p[0] + n[0] * (f + .1), p[1] + n[1] * (f + .1)], zb, 5, .1, 2.5, d, M.negro);
    for (let k = 0, u = s + 7; u < SA1 - 60; u += 3.1, k++) { if (R() > .8) continue; const c = AV.pt(u, HA + 4.6), a = AV.at(u); if (O_libre(c)) carro(c, [-a[3] + a[2] * .55, a[2] + a[3] * .55], suelo(c[0], c[1]) + .04); } }
  /* 7. el final: malla en los dos costados, caseta pintada por niños y talanquera de la portería */
  listones([0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => AV.pt(SA1 - 56 + k * 5.6, HA + 2.3)), 1.9, M.galv, 2.8); listones([0, 1, 2, 3, 4, 5].map(k => AV.pt(SA1 - 44 + k * 6, -HA - 1.6)), 1.9, M.galv, 3);
  { const z = suelo(3790.6, 1756) + .1, mt = new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, map: tex(1024, 384, (c, w, h) => { const r = rnd(77); c.fillStyle = '#a9dcc4'; c.fillRect(0, 0, w, h); const K = ['#d7452f', '#2f62b8', '#f0b92b', '#2c8a4b', '#7a3f97', '#1f2b33', '#e9e4d4']; for (let k = 0; k < 95; k++) { c.fillStyle = c.strokeStyle = K[(r() * 7) | 0]; c.lineWidth = 4; const x = r() * w, y = h * .28 + r() * h * .68, a = 7 + r() * 20, t = (r() * 4) | 0; c.beginPath(); if (t === 0) { c.arc(x, y, a, 0, 6.3); c.fill(); } else if (t === 1) { c.moveTo(x - a, y + a); c.lineTo(x, y - a); c.lineTo(x + a, y + a); c.closePath(); c.fill(); } else if (t === 2) { c.moveTo(x, y); c.lineTo(x, y - a * 2); c.stroke(); c.beginPath(); c.arc(x, y - a * 2, a * .7, 0, 6.3); c.fill(); } else { c.arc(x, y, a, 3.3, 6.1); c.stroke(); } } }) }), B = O.buf(mt), P = antih(CASETA);
    for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]); B.quad([a[0], a[1], z - .4], [b[0], b[1], z - .4], [b[0], b[1], z + 2.5], [a[0], a[1], z + 2.5], [k * .23, 0, k * .23 + L / 9, 0, k * .23 + L / 9, 1, k * .23, 1]); } O.dosAguas(caja(P), z + 2.5, O.T.fib, 3, 1, null, { vuelo: .8, pend: .3 }); }
  { const s = SA1 - 7, q = AV.at(s), a = AV.pt(s, -HA - .7), b = AV.pt(s, HA - .3), z = suelo(q[0], q[1]) + ZC; box(O.parts, a, z, .4, .4, 1.1, [q[2], q[3]], M.tach); for (let k = 0; k < 7; k++) { const u = k / 7, v = (k + 1) / 7; beam(O.parts, [lerp(a[0], b[0], u), lerp(a[1], b[1], u), z + 1], [lerp(a[0], b[0], v), lerp(a[1], b[1], v), z + 1], .1, .1, k % 2 ? O.M.blanco : O.M.rojo); } }
  /* 8. los que pasan por la avenida y la conexión */
  for (const [E, Z, H, s0, s1] of [[AV, TA, HA, 20, sEnt - 10], [CX, TX, HC, 14, SX1 - 8]]) for (const g of [1, -1]) for (let s = s0 + R() * 30; s < s1; s += 34 + R() * 60) { const q = E.at(s), p = E.pt(s, g * H * -.5); carro(p, [q[2] * g, q[3] * g], Z.f(ZC)(s, p[0], p[1])); }

  /* lotes de tierra y bosque */
  for (const P of LOTES) O.losa(antih(P), null, .05, O.S.tie, 6, null, 4);
  for (const [P, e, d] of BOSQUES) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let x = x0; x < x1; x += d) for (let y = y0; y < y1; y += d) { const p = [x + R() * d * .8, y + R() * d * .8]; if (!dentro(p[0], p[1], P) || enMia(p[0], p[1], 3) || LOTES.some(L => dentro(p[0], p[1], L)) || W.roads.some(r => !r.P.covered && Math.abs(r.P[0] - p[0]) < 200 && cerca(r, p, 2)) || !O_libre(p)) continue; const k = R(); pon(p, (e === 'guadua' ? 9 : 7) + R() * 5, k < .68 ? e : k < .84 ? 'ficus' : k < .93 ? 'yarumo' : 'mango'); } }
  consultorios(O, M);
  barrio(O, M, R, pon, carro, listones); charcos(O, LUCES);
  const g = O.fin(); G.scene.add(g); LJU.group = g; LJU.tri = O.tri; LJU.AV = AV; LJU.CX = CX; LJU.zCX = zCX; LJU.zAV = zAV; LJU.ready = true;
}
/* de noche: el charco de luz de cada farola, tendido sobre la vía (que va en pendiente) o sobre el tablero */
function charcos(O, L) {
  const mt = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffe2b0, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, emissiveMap: tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#8a8a8a'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) }), P = [], U = [], I = [], N = 8; mt.userData.night = .34;
  for (const [x0, y0, r, E, T] of L) { const o = P.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + (i / N * 2 - 1) * r, y = y0 + (j / N * 2 - 1) * r, q = E && E.st(x, y, 16); P.push(x, (q ? T.f(0)(q[0], x, y) : suelo(x, y)) + .42, -y); U.push(i / N, j / N); if (i < N && j < N) { const a = o + j * (N + 1) + i; I.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mt); m.renderOrder = 9; m.castShadow = m.receiveShadow = false; O.extra.push(m); TRK.nightMats = (TRK.nightMats || []).concat([mt]);
}
const cerca = (r, p, m) => { const Q = r.P; for (let k = 1; k < Q.length / 2; k++) if (dlinea(p[0], p[1], [[Q[k * 2 - 2], Q[k * 2 - 1]], [Q[k * 2], Q[k * 2 + 1]]]) < r.hw + m) return true; return false; };
/* la torre de consultorios de la glorieta: franjas blancas y amarillo pálido entre ventanas corridas (Street View de 2026) */
function consultorios(O, M) {
  const P = antih(ARTM), n = 9, h = 3.6, z = Math.max(...P.map(p => suelo(p[0], p[1]))) - .3, H = n * h, per = []; let u = 0; for (let k = 0; k < P.length; k++) { per.push(u); u += Math.hypot(P[(k + 1) % P.length][0] - P[k][0], P[(k + 1) % P.length][1] - P[k][1]); }
  const mt = new THREE.MeshStandardMaterial({ roughness: .75, map: tex(256, 1024, (c, w, hh) => { const f = hh / n; for (let i = 0; i < n; i++) { const y = hh - (i + 1) * f; c.fillStyle = i < 3 ? '#e4e3de' : i < 5 ? '#efecd6' : '#eee08a'; c.fillRect(0, y, w, f + 1); c.fillStyle = '#2d3338'; c.fillRect(0, y + f * .3, w, i ? f * .36 : f * .6); c.fillStyle = 'rgba(160,185,200,.35)'; for (let k = 0; k < 6; k++) if (k % 3) c.fillRect(k * w / 6, y + f * .3, w / 6 - 3, f * .36); c.fillStyle = '#d6d5cf'; for (let k = 0; k < 6; k++) c.fillRect(k * w / 6, y + f * .3, 2, f * .36); } }) }); mt.map.wrapS = THREE.RepeatWrapping;
  const B = O.buf(mt); P.forEach((a, k) => { const b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = 9; B.quad([a[0], a[1], z - 2], [b[0], b[1], z - 2], [b[0], b[1], z], [a[0], a[1], z], [per[k] / t, 0, (per[k] + L) / t, 0, (per[k] + L) / t, .02, per[k] / t, .02]); B.quad([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z + H], [a[0], a[1], z + H], [per[k] / t, 0, (per[k] + L) / t, 0, (per[k] + L) / t, 1, per[k] / t, 1]); });
  O.tapa(P, null, z + H, O.T.losa, 4, caja(P)); const a = ARTM[3], b = ARTM[4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f = [d[1], -d[0]], pt = (s, o) => [a[0] + d[0] * s + f[0] * o, a[1] + d[1] * s + f[1] * o]; box(O.parts, pt(L / 2, 1.3), z + 3.5, L, 2.8, .8, d, O.M.blanco);
  const letrero = (txt, col, s, zz, w, hh) => { const m = new THREE.MeshStandardMaterial({ transparent: true, alphaTest: .4, roughness: .6, map: tex(1024, 192, (c, W1, H1) => { c.clearRect(0, 0, W1, H1); c.fillStyle = col; c.font = '700 150px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W1 / 2, H1 / 2, W1 - 20); }) }), g = O.buf(m, false), p = pt(s, .12), q = pt(s + w, .12); g.quad([p[0], p[1], zz], [q[0], q[1], zz], [q[0], q[1], zz + hh], [p[0], p[1], zz + hh], [0, 0, 1, 0, 1, 1, 0, 1]); };
  letrero('ARTMEDICA', '#3a3a3c', 12, z + h * 5 - 1.15, 15, 2.5); letrero('VER BIEN', '#3a3a3c', 2, z + h * 4 - 1.1, 11, 2.2); letrero('ON OFF', '#3f9a58', 17, z + h * 3 - 1.1, 8, 2.2); LJU.casas++;
}
/* ¿queda libre de edificios del mapa? (los de la universidad los levanta utp.js sobre las mismas plantas) */
function O_libre(p) { for (let b = 0; b < W.nb; b++) if (Math.abs(W.bCx[b] - p[0]) < 90 && Math.abs(W.bCy[b] - p[1]) < 90 && dentro(p[0], p[1], ring(b))) return false; return true; }

/* ───────── el barrio ───────── */
function barrio(O, M, R, pon, carro, listones) {
  const TIN = [[1, 1, 1], [1, .97, .91], [.95, .97, 1], [1, .94, .88]], ladrillo = (x, y) => x > 4050 && y > 2028;   /* las casas de la carrera 18 son de ladrillo; las demás, blancas */
  D.edif.forEach(([id, z, t, P0, H0], i) => { if (id === 8411 || id === 8420) return;   /* la placa de la piscina de la torre: su borde pisa la carrera 18; el Pinamar (8420) va aparte, en pinamar.js */
    const P = antih(P0), H = H0.map(horar), f = FICHA[id] || {}, c = centro(P), A = Math.abs(areaP(P)); let zs = 0, zx = -1e9; for (const p of P) { const q = suelo(p[0], p[1]); zs += q; zx = Math.max(zx, q); } zs = lerp(zs / P.length, zx, .5) + .12;
    const inc = t === 't', h = z > zs + 2.2 ? z - zs - (inc ? 1.4 : .9) : 3.6, n = Math.max(1, Math.round(h / (h > 25 ? 3.1 : 3.3))), e = f.e || (h > 24 ? 'tor' : inc && ladrillo(c[0], c[1]) ? 'apt' : t === 'b' || (!inc && A > 150) ? 'bla' : 'cas');
    /* los lienzos llevan pisos de 3,5 m: la planta baja se acomoda para que la cubierta quede en su cota */
    const niv = Math.max(1, Math.round(h / SH)); O.edificio(P, H, { n: niv, e, r: f.r || (inc ? 'cua' : t === 'b' ? 'met' : 'losa'), m: inc ? 'teja' : undefined, z0: clamp(zs + h - niv * SH, zs - .6, zs + 1), col: f.col || TIN[i % 4] }, i * 1.7); LJU.casas++; void n;
    if (h > 24) { const q = caja(P); box(O.parts, [q.cx, q.cy], zs + h, Math.min(9, q.L * .3), Math.min(6, q.W * .4), 3, [q.ux, q.uy], O.M.blanco); }
  });
  NAVES.forEach(P0 => { const P = antih(P0), cj = caja(P), z = Math.max(...P.map(p => suelo(p[0], p[1]))) + .1; O.muros(P, 'nav', z + 5.2, 1, z + 1.7, { pp: .2 }); const B = O.buf(O.T.gris), n = 10, p = (u, a) => { const q = cj.pt(u * (cj.L / 2 + .5), Math.sin(a) * (cj.W / 2 + .4)); return [q[0], q[1], z + 5.2 + (Math.cos(a) - Math.cos(1.5708)) * 3.4]; };   /* cubierta en bóveda */
    for (let k = 0; k < n; k++) { const a = -1.5708 + k / n * 3.14159, b = a + 3.14159 / n, v = cj.W / 6; B.quad(p(-1, a), p(1, a), p(1, b), p(-1, b), [0, k / n * v, cj.L / 3, k / n * v, cj.L / 3, (k + 1) / n * v, 0, (k + 1) / n * v]); }
    for (const s of [-1, 1]) { const Bt = O.buf(O.T.met); for (let k = 0; k < n; k++) { const a = -1.5708 + k / n * 3.14159, b = a + 3.14159 / n, q = cj.pt(s * cj.L / 2, 0), u = p(s * (cj.L / (cj.L + 1)), a), v = p(s * (cj.L / (cj.L + 1)), b); Bt.tri([q[0], q[1], z + 5], u, v, [0, 0, .4, .4, .8, .4]); } } LJU.casas++; });
  BLANCOS.forEach((P, i) => { O.edificio(antih(P), [], { n: 12, e: 'res', r: 'met', col: [1, .99, .96] }, 40 + i); LJU.casas++; });
  /* zonas duras, piscinas y cancha */
  const pinamar = P => P.every(p => p[0] > 3954 && p[0] < 4001 && p[1] > 1864 && p[1] < 1922);   /* el parqueadero, la terraza, la piscina y los muros del Pinamar los pone pinamar.js */
  for (const [t, P] of D.duras) if (!pinamar(P)) O.losa(P, null, t === 1 ? .07 : .05, t === 1 ? O.S.con : O.S.asf, t === 1 ? 2 : 6, null, 4);
  for (const P of D.piscinas) { if (Math.abs(areaP(P)) < 10 || pinamar(P)) continue; const c = centro(P), z = suelo(c[0], c[1]), Q = antih(P); O.tapa(Q, null, z + .16, O.S.agua, 4, caja(P)); const B = O.buf(M.con, false, 2); for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length], u = p => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] + (p[0] - c[0]) / d * 1.1, p[1] + (p[1] - c[1]) / d * 1.1]; }, a1 = u(a), b1 = u(b); B.quad([a[0], a[1], z + .2], [a1[0], a1[1], z + .2], [b1[0], b1[1], z + .2], [b[0], b[1], z + .2], null, C('#d9cbb2')); } }
  { const Q = [[3956.7, 1995.7], [3970.7, 1990], [3956, 1959.3], [3941.7, 1966]]; O.losa(antih(Q), null, .14, cancha('tenis'), 0, caja(Q), 4); listones([...Q, Q[0]], 2.6, M.galv, 3.4); }
  /* muros: blanco con reja negra entre machones de ladrillo en la carrera 18; de bloque gris en lo demás. Cercas: setos */
  const bloque = O.M.piedra, lad = new THREE.MeshStandardMaterial({ color: 0xa85a3c, roughness: .9 }), estorba = (x, y) => D.edif.some(e => Math.abs(e[3][0][0] - x) < 70 && dentro(x, y, e[3]));
  for (const L of D.muros) if (!pinamar(L)) for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .6) continue; const m = Math.max(1, Math.round(l / 3)), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (let i = 0; i < m; i++) { const p = [lerp(a[0], b[0], (i + .5) / m), lerp(a[1], b[1], (i + .5) / m)]; if (estorba(p[0], p[1])) continue; const w = l / m, z = Math.min(suelo(p[0] - d[0] * w / 2, p[1] - d[1] * w / 2), suelo(p[0] + d[0] * w / 2, p[1] + d[1] * w / 2)), rj = ladrillo(p[0], p[1]); box(O.parts, p, z - .4, w + .02, .18, rj ? 1.5 : 2.4, d, rj ? O.M.blanco : bloque);
      if (rj) { const q = [lerp(a[0], b[0], i / m), lerp(a[1], b[1], i / m)]; box(O.parts, q, z - .3, .36, .36, 2.7, d, lad); for (let u = -w / 2 + .3; u < w / 2; u += .3) box(O.parts, [p[0] + d[0] * u, p[1] + d[1] * u], z + 1.1, .03, .03, 1.05, d, M.negro, false); for (const h of [1.2, 2.05]) box(O.parts, p, z + h, w, .04, .05, d, M.negro, false); } } }
  for (const L of D.cercas) for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = .5; s < l; s += 1.3) { const p = [lerp(a[0], b[0], s / l), lerp(a[1], b[1], s / l)]; if (!estorba(p[0], p[1]) && !enMia(p[0], p[1], 1)) pon(p, 1.1 + R() * .3, 'arbusto'); } }
  /* la carrera 18: listones grises inclinados frente a la torre, palmas altas y carros a la orilla */
  const K18 = new Eje([[4056.4, 2172.2], [4043.1, 2121.7], [4039.7, 2089.7], [4038.6, 2041.9], [4041.7, 2017.8], [4050.2, 1968.3], [4060.3, 1912.9]]), ocupa = p => estorba(p[0], p[1]) || W.roads.some(r => r.cls < 3 && !r.P.covered && Math.abs(r.P[0] - p[0]) < 160 && Math.abs(r.P[1] - p[1]) < 160 && (() => { for (let k = 1; k < r.P.length / 2; k++) if (dlinea(p[0], p[1], [[r.P[k * 2 - 2], r.P[k * 2 - 1]], [r.P[k * 2], r.P[k * 2 + 1]]]) < r.hw + .3) return true; return false; })());
  for (let s = 34; s < 92; s += .42) { const p = K18.pt(s, -7.3), q = K18.at(s), z = suelo(p[0], p[1]); if (estorba(p[0], p[1])) continue; const v = (hash(s * 7) - .5) * .5; beam(O.parts, [p[0], p[1], z + .3], [p[0] + q[2] * v, p[1] + q[3] * v, z + 2.3], .06, .1, M.galv, false); }
  for (let s = 6, k = 0; s < K18.L - 4; s += 9.5, k++) for (const g of [1, -1]) { const p = K18.pt(s + (g > 0 ? 0 : 4), g * 5.6); if (ocupa(p) || R() < .25) continue; const e = g > 0 ? 'real' : ['plumosa', 'guayacan', 'almendro'][k % 3]; pon(p, e === 'real' ? 9 + R() * 3 : 5 + R() * 2.5, e); }
  for (let s = 12; s < K18.L - 8; s += 17 + R() * 22) { const g = R() < .5 ? 1 : -1, q = K18.at(s), p = K18.pt(s, g * 2.1); carro(p, [q[2] * -g, q[3] * -g], suelo(p[0], p[1]) + .1); }
  /* la carrera 20: cicas y arbustos del edificio blanco y árboles de sombra */
  const K20 = new Eje([[4041.7, 2017.8], [4021.2, 2028.6], [4012.4, 2035.7], [3988.6, 2080.3], [3975.1, 2094.6], [3939.9, 2124.1], [3874.5, 2164.2]]);
  for (let s = 24, k = 0; s < K20.L - 6; s += 8, k++) for (const g of [1, -1]) { const p = K20.pt(s + (g > 0 ? 0 : 4), g * 5.8); if (ocupa(p) || Math.hypot(p[0] - 4018, p[1] - 2026) < 5) continue;   /* ahí entra la calle del Pinamar */ const e = g < 0 ? ['plumosa', 'mango', 'rosado'][k % 3] : k % 2 ? 'mata' : 'ficus'; pon(p, e === 'mata' ? 1.3 : 4.5 + R() * 3, e); }
}
