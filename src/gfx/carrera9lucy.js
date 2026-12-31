/* Carrera 9 de Pereira detrás del Centro Cultural Lucy Tejada, de la calle 18 a la calle 15, casa por casa, como se ve en Street View (marzo de 2024).
   Un solo sentido, hacia el occidente (de la 15 a la 18), en asfalto. Frente al museo la calle se abre: tres carriles y una fila de parqueo junto a
   las casas del norte y, al sur, una plazoleta de adoquín a ras del andén, con palmas reales y farolas negras de brazos curvos en el sardinel; las
   gradas y el museo son de lucytejada.js. En las otras dos cuadras es una calle comercial apretada, de 11 m entre fachadas.
   El motor (lotes, fachadas pintadas, calzada, andenes, postes, carros) es el de calle.js; las casas están en carrera9lucycasas.js. Aquí van el relieve,
   los tres tramos (cada uno con su ancho), los edificios que el mapa no trae y lo suelto: cebras azules, mallas amarillas, semáforos, ventas y farolas.
   Las medidas a lo ancho salen de la foto aérea de Esri y de los paramentos del mapa. Todo se mide en el marco del museo: s = u + 240, y v al norte. */
import { caraSem } from './semaforos.js';
import * as THREE from 'three';
import { lerp, clamp } from '../util.js';
import { W, CELL } from '../world.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { Buf } from './victoria.js';
import { calle, CAL, N, S, gt, rgb, enF, caja, barra, tubo, disco } from './calle.js';
import { rnd, ringOf } from './pintadas.js';
import { LUCY, xyLucy as xy, uvLucy } from './lucytejada.js';
import { CASAS9L, ESP9L } from './carrera9lucycasas.js';

export const C9L = { ready: false, tramos: [], tri: 0, palmas: 0, farolas: 0, ventas: 0 };
const U0 = -240, C18 = 98.4, C17 = 191.6, C16 = 284.6, C15 = 378.3;
const VA = 57, VM = 51.7, VB = 56.3, HA = 3.8, HM = 6.2;      /* centro de la calzada (v) y media calzada: cuadras de los lados y cuadra del museo */

/* ───────── el relieve ─────────
   La malla de 30 m ponía en estas tres cuadras una hondonada en la calle 17 y un lomo de 5 m en la 16. En las fotos la carrera va casi a nivel, y a la
   altura de la plazoleta (1 414 m en el IGAC). PERFIL es la cota por esquina; a los lados se funde con lo que había. */
const PERFIL = [[C18 - 30, 1412.4], [C18, 1412.7], [C17, 1413.5], [C16, 1414.1], [C15, 1413.6], [C15 + 30, 1414.4]];
const enPerfil = s => { const T = PERFIL; if (s <= T[0][0]) return T[0][1]; for (let k = 1; k < T.length; k++) if (s < T[k][0]) return lerp(T[k - 1][1], T[k][1], (s - T[k - 1][0]) / (T[k][0] - T[k - 1][0])); return T[T.length - 1][1]; };
const suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export function padCarrera9L() {
  const peso = (s, v) => suave((s - C18 + 40) / 34) * suave((C15 + 44 - s) / 36) * (v > 55 ? suave((106 - v) / 42) : suave((v - 2) / 36));
  /* el peso y la cota se calculan en los nudos de la malla de 6 m y se reparten en sus dos triángulos: lo que se pisa es lo que se dibuja */
  const M = new Map(), nudo = (i, j) => { const k = i * 16384 + j; let n = M.get(k); if (!n) { const [u, v] = uvLucy(i * 6, j * 6), w = peso(u - U0, v); M.set(k, n = [w, w * enPerfil(u - U0)]); } return n; };
  const top = (x, y, z) => { const i = Math.floor(x / 6), j = Math.floor(y / 6), u = x / 6 - i, v = y / 6 - j, a = nudo(i, j), d = nudo(i + 1, j + 1), m = u >= v ? nudo(i + 1, j) : nudo(i, j + 1), f = u >= v ? k => a[k] + (m[k] - a[k]) * u + (d[k] - m[k]) * v : k => a[k] + (d[k] - m[k]) * u + (m[k] - a[k]) * v; return z * (1 - f(0)) + f(1); };
  (W.pads = W.pads || []).push({ x0: 2934, y0: 3270, x1: 3342, y1: 3480, top, cut: top, calles: true });
}

/* ───────── el eje de cada tramo: una recta paralela al museo ───────── */
const eje = v0 => () => { const P = [];
  for (const r of W.roads) { if (r.cls > 2 || !r.P || P.includes(r.P)) continue; const Q = r.P; for (let k = r.a; k < r.b; k++) { const a = uvLucy(Q[k * 2], Q[k * 2 + 1]), b = uvLucy(Q[k * 2 + 2], Q[k * 2 + 3]); if (Math.abs(a[1] - 56) < 3.5 && Math.abs(b[1] - 56) < 3.5 && Math.abs(a[0] - b[0]) > 8 && Math.max(a[0], b[0]) - U0 > C18 - 4 && Math.min(a[0], b[0]) - U0 < C15 + 4) { P.push(Q); break; } } }
  return { AX: [xy(U0, v0), xy(210, v0)], P }; };

/* ───────── piezas sueltas ───────── */
const NE = [.022, .022, .025], AZU = rgb('#2f66b4'), BLA = rgb('#e4e4de'), AMA = rgb('#d9a326');
const planta = (x, y, o) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / CELL) | 0) * W.lx + Math.min(W.lx - 1, (x / CELL) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), o); C9L.palmas++; };

function piezas(o) { return T => {
  const { C, pt, p3, at, QN, QS, BL, grp, marcoEje, HW, ZA, ZC, calco } = T, BT = new Buf(), BF = new Buf(), LUZ = [], zC = ZC + .035;
  /* rectángulo pintado en (s, o), tendido sobre la calle, y raya entre dos puntos */
  const tira = (s0, s1, o0, o1, col, z) => { const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 1.2)), m = Math.max(1, Math.ceil(Math.abs(o1 - o0) / 1.5)); for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n), c = lerp(o0, o1, j / m), e = lerp(o0, o1, (j + 1) / m), h = z || zC; BT.quad(p3(a, c, h), p3(b, c, h), p3(b, e, h), p3(a, e, h), null, col); } };
  const raya = (a, b, w, col, z) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2, n = Math.max(1, Math.ceil(l / 1.2)), h = z || zC + .012; for (let k = 0; k < n; k++) { const p = [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)], q = [lerp(a[0], b[0], (k + 1) / n), lerp(a[1], b[1], (k + 1) / n)]; BT.quad(p3(p[0] - nx, p[1] - ny, h), p3(q[0] - nx, q[1] - ny, h), p3(q[0] + nx, q[1] + ny, h), p3(p[0] + nx, p[1] + ny, h), null, col); } };
  const R = rnd(990 + (o.sem || 0));
  /* cebras azules de barras blancas: [s0, s1, o0, o1, 1 si las barras van a lo largo de la carrera] */
  const cebra = (s0, s1, o0, o1, largo) => { tira(s0, s1, o0, o1, AZU); const L = largo ? Math.abs(o1 - o0) : Math.abs(s1 - s0), m = Math.round(L / 1.15); for (let k = 0; k < m; k++) { const a = (k + .22) / m, b = (k + .72) / m, f = .9 + R() * .1, c = BLA.map(q => q * f); if (largo) tira(s0 + .12, s1 - .12, lerp(o0, o1, a), lerp(o0, o1, b), c, zC + .008); else tira(lerp(s0, s1, a), lerp(s0, s1, b), o0 + .12, o1 - .12, c, zC + .008); } };
  for (const c of o.cebras || []) cebra(...c);
  for (const [s0, s1, o0, o1] of o.mallas || []) { const e = .26; raya([s0, o0], [s1, o0], e, AMA); raya([s0, o1], [s1, o1], e, AMA); raya([s0, o0], [s0, o1], e, AMA); raya([s1, o0], [s1, o1], e, AMA); raya([s0, o0], [s1, o1], e, AMA); raya([s0, o1], [s1, o0], e, AMA); }
  for (const [a, b, off] of o.rayas || []) for (let s = a; s < b - 3; s += 7.6) tira(s, s + 3.2, off - .07, off + .07, BLA);
  for (const [s, o0, o1] of o.pare || []) tira(s, s + .45, o0, o1, BLA);
  for (const [s, off] of o.bicis || []) { const aro = (cs, co, r) => { for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832, b = (k + 1) / 14 * 6.2832; raya([cs + Math.cos(a) * r, co + Math.sin(a) * r], [cs + Math.cos(b) * r, co + Math.sin(b) * r], .09, BLA); } }; aro(s, off - .5, .34); aro(s, off + .5, .34); raya([s, off - .5], [s - .5, off - .1], .08, BLA); raya([s - .5, off - .1], [s, off + .05], .08, BLA); raya([s, off + .05], [s - .55, off + .35], .08, BLA); raya([s - .55, off + .35], [s, off + .5], .08, BLA); raya([s - .5, off - .1], [s - .55, off + .35], .08, BLA); }
  /* tapas de alcantarilla en su marco de concreto claro */
  for (const [s, off] of o.tapas || []) { tira(s - .75, s + .75, off - .75, off + .75, rgb('#aaa79c'), zC + .02); const q = at(s), p = pt(s, off); calco(p[0], p[1], q[2], q[3], .9, .9, CAL.tapa, ZC + .07); }

  /* edificios que el mapa no trae: [costado, s0, s1, fachada, alto, color, fondo, distancia al eje] */
  for (const [sd, s0, s1, esp, h, w, fondo, of, lado] of o.edif || []) { const pm = pt((s0 + s1) / 2, sd * of), zb = gt(pm[0], pm[1]) + ZA - .02, a = pt(sd > 0 ? s0 : s1, sd * of), b = pt(sd > 0 ? s1 : s0, sd * of), F = marcoEje(s0, sd * of);
    (sd > 0 ? QN : QS).push({ p0: [a[0], a[1], 0], p1: [b[0], b[1], 0], z0: zb, z1: zb + h, paint: ESP9L[esp], below: 1.1, w: s1 - s0, h, k: 1 }); caja(BL, F, 0, s1 - s0, sd > 0 ? .06 : -fondo, sd > 0 ? fondo : -.06, zb - 2, zb + h, rgb(w)); C.n++;
    if (lado) { const c = pt(s0 - .12, of + fondo), e = pt(s0 - .12, of); QN.push({ p0: [c[0], c[1], 0], p1: [e[0], e[1], 0], z0: zb, z1: zb + h, paint: ESP9L[lado], below: 1.1, w: fondo, h, k: .7 }); } }

  /* costados sobre las bocacalles: [x0, y0, x1, y1, fachada], de izquierda a derecha vistos desde la calle */
  for (const [x0, y0, x1, y1, esp] of o.lados || []) { let l0 = null, bd = 9, a, b; for (const l of T.L) { const P = ringOf(l.b).P, c = (x, y) => P.reduce((m, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(m[0] - x, m[1] - y) ? p : m)), p = c(x0, y0), q = c(x1, y1), d = Math.hypot(p[0] - x0, p[1] - y0) + Math.hypot(q[0] - x1, q[1] - y1); if (d < bd && p !== q) { bd = d; l0 = l; a = p; b = q; } }
    if (!l0) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l * .2, ny = -(b[0] - a[0]) / l * .2, z1 = W.bZ1[l0.b]; (l0.sd > 0 ? QN : QS).push({ p0: [a[0] + nx, a[1] + ny, 0], p1: [b[0] + nx, b[1] + ny, 0], z0: l0.zb, z1, paint: ESP9L[esp], below: 2.2, w: l, h: z1 - l0.zb, k: .8 }); C9L.lados = (C9L.lados || 0) + 1; }

  /* semáforos: poste a rayas negras y blancas y brazo sobre la calzada, de cara a los carros que vienen del oriente: [s, costado, largo del brazo] */
  for (const [s, sd, br] of o.semaforos || []) { const F = marcoEje(s, sd * (HW + .5)), z = gt(F.a[0], F.a[1]) + ZA, g = rgb('#8d908f'); for (let k = 0; k < 7; k++) tubo(BL, F.a[0], F.a[1], z + k * .35 - (k ? 0 : .2), z + (k + 1) * .35, .09, .09, k % 2 ? [.78, .78, .75] : [.015, .015, .018], 8); tubo(BL, F.a[0], F.a[1], z + 2.45, z + 5.2, .08, .065, g, 8);
    let p = [F.a[0], F.a[1], z + 5.1]; for (let j = 1; j <= 5; j++) { const t = j / 5, q = enF(F, 0, -sd * br * t, z + 5.1 + Math.sin(t * 1.5708) * .8); barra(BL, p, q, .05, g); p = q; }
    for (const [ob, zb] of [[-sd * br, 5.35], [-sd * .02, 2.9]]) { const c = enF(F, 0, ob, 0), H = { ...F, a: [c[0], c[1]] }; caja(BL, H, -.13, .15, -.17, .17, z + zb - .5, z + zb + .5, NE); const f = enF(H, .155, 0, 0); caraSem(f[0], f[1], [z + zb + .295, z + zb - .005, z + zb - .305], F.tx, F.ty); } }

  /* ventas de la calle: sombrilla, mesa con fruta y cajones: [s, o, color] */
  for (const [s, off, c1, c2] of o.ventas || []) { const F = marcoEje(s, off), z = gt(F.a[0], F.a[1]) + ZA, A = rgb(c1), B = rgb(c2 || c1), n = 8, r = 1.3, zc = z + 2.55, P = (a, rr, zz) => enF(F, Math.cos(a) * rr, Math.sin(a) * rr, zz); tubo(BL, F.a[0], F.a[1], z, zc, .025, .025, [.7, .7, .7], 5); C9L.ventas++;
    for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, c = k % 2 ? A : B, m = k % 2 ? 1 : .9, q = [c[0] * m, c[1] * m, c[2] * m]; BL.tri([F.a[0], F.a[1], zc], P(a, r, zc - .5), P(b, r, zc - .5), null, q); BL.quad(P(a, r, zc - .5), P(b, r, zc - .5), P(b, r, zc - .66), P(a, r, zc - .66), null, q.map(v => v * .75)); }
    const FR = ['#d8782a', '#c8302a', '#6a9a34', '#e0b83a', '#b8c44a', '#8a4a2a'].map(rgb); caja(BL, F, -1, .9, -.55, .35, z + .62, z + .7, rgb('#6a4a30')); for (const [u, v] of [[-.95, -.5], [.85, -.5], [-.95, .3], [.85, .3]]) caja(BL, F, u - .03, u + .03, v - .03, v + .03, z, z + .62, rgb('#4a3424'));
    for (let k = 0; k < 6; k++) { const u = -.95 + (k % 3) * .62, v = k < 3 ? -.52 : -.1; caja(BL, F, u, u + .55, v, v + .38, z + .7, z + .86 + R() * .1, FR[(R() * 6) | 0]); } for (let k = 0; k < 3; k++) { const u = 1 + R() * .5, v = -.6 + k * .5; caja(BL, F, u, u + .5, v, v + .4, z, z + .28 + (k % 2) * .28, rgb(k % 2 ? '#c8302a' : '#2f6ab0')); } }

  /* farolas negras de dos brazos curvos: [s, o] */
  for (const [s, off] of o.farolas || []) { const F = marcoEje(s, off), z = gt(F.a[0], F.a[1]) + ZA; tubo(BL, F.a[0], F.a[1], z - .2, z + 7.6, .12, .08, NE, 8); tubo(BL, F.a[0], F.a[1], z - .05, z + .45, .2, .17, NE, 8); C9L.farolas++;
    for (const [sg, r, h0, h1] of [[1, 2.1, 5.2, 8.5], [-1, 1.5, 4.7, 7.3]]) { let p = enF(F, 0, 0, z + h0); for (let j = 1; j <= 6; j++) { const t = j / 6, q = enF(F, 0, sg * r * (1 - Math.cos(t * 1.5708)), z + lerp(h0, h1, Math.sin(t * 1.5708))); barra(BL, p, q, .035, NE); p = q; } barra(BL, enF(F, 0, 0, z + 7.5), enF(F, 0, sg * r, z + h1), .02, NE);
      const G = { ...F, a: (q => [q[0], q[1]])(enF(F, 0, sg * (r + .3), 0)) }; caja(BL, G, -.15, .15, -.38, .38, z + h1 - .04, z + h1 + .1, NE); caja(BF, G, -.11, .11, -.32, .3, z + h1 - .07, z + h1 - .04, [1, .95, .84]); LUZ.push([s, off + sg * (r + .6)]); } }
  if (o.mas) o.mas(T, { tira, raya, BT, BF, LUZ, R });

  /* mallas propias */
  const DS = THREE.DoubleSide, dec = m => new THREE.MeshStandardMaterial(Object.assign({ roughness: .92, side: DS, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }, m)), pon = (B, m, ord, nom) => { const me = B.mesh(m, false, ord); if (me) { me.name = nom; me.castShadow = false; grp.add(me); C.tri += B.i.length / 3; } };
  pon(BT, dec({ vertexColors: true }), 3, 'pintura'); if (!LUZ.length) return;
  const mL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: 0xfff0d2, emissiveIntensity: 0, side: DS }); mL.userData.night = 2.4; pon(BF, mL, 0, 'luminarias');
  const mC = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -20 }); mC.userData.night = .5;
  { const B = new Buf(); for (const [s, off] of LUZ) { const r = 6, n = 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const f = k => -r + 2 * r * k / n, z = ZA + .06; B.quad(p3(s + f(i), off + f(j), z), p3(s + f(i + 1), off + f(j), z), p3(s + f(i + 1), off + f(j + 1), z), p3(s + f(i), off + f(j + 1), z), [i / n, j / n, (i + 1) / n, j / n, (i + 1) / n, (j + 1) / n, i / n, (j + 1) / n]); } } pon(B, mC, 9, 'charcos'); }
  TRK.nightMats = (TRK.nightMats || []).concat([mL, mC]); }; }

/* ───────── lo propio de la cuadra del museo ───────── */
function museo(T, H) {
  const { QN, QS, BL, pt, marcoEje, HW, ZA } = T, zb = (x, y) => gt(x, y) + ZA - .02;
  /* el chaflán y el costado de La Gran Esquina, y el chaflán y el costado de la casa amarilla de la calle 16 */
  const alza = (cx, cy) => { let m = 1e9, r = 1424; for (let b = 0; b < W.nb; b++) { const d = Math.hypot(W.bCx[b] - cx, W.bCy[b] - cy); if (d < m && !W.bHide[b]) { m = d; r = W.bZ1[b]; } } return r; };
  const cuelga = (a, b, esp, z1, k) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l * .2, ny = -(b[0] - a[0]) / l * .2, z0 = zb((a[0] + b[0]) / 2 + nx * 5, (a[1] + b[1]) / 2 + ny * 5); QN.push({ p0: [a[0] + nx, a[1] + ny, 0], p1: [b[0] + nx, b[1] + ny, 0], z0, z1, paint: ESP9L[esp], below: 1.2, w: l, h: z1 - z0, k: k || 1 }); };
  const lote = (x, y) => { for (const l of T.L) { const P = ringOf(l.b).P; if (P.some(p => Math.hypot(p[0] - x, p[1] - y) < 2.2)) return P; } return null; }, cerca = (P, x, y) => P.reduce((a, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? p : a));
  { const P = lote(3099, 3363); if (P) { const z1 = alza(3117, 3363), a = cerca(P, 3101, 3376), b = cerca(P, 3099, 3363), c = cerca(P, 3106, 3354); cuelga(b, c, 'granEsq', z1 + .9, 1.3); cuelga(a, b, 'granLado', z1); C9L.esquina17 = 1;
    /* remate del chaflán */
    const l = Math.hypot(c[0] - b[0], c[1] - b[1]), F = { a: b, tx: (c[0] - b[0]) / l, ty: (c[1] - b[1]) / l }; F.nx = F.ty; F.ny = -F.tx; caja(BL, F, 0, l, -.4, .18, z1 - .05, z1 + .9, rgb('#d9583a')); for (const zz of [3.5, 6.4]) caja(BL, F, l * .2, l * .8, .18, .85, zb(b[0], b[1]) + zz, zb(b[0], b[1]) + zz + .95, rgb('#eceae6')); } }
  { const P = lote(3184, 3348); if (P) { const z1 = alza(3178, 3358), a = cerca(P, 3180, 3346), b = cerca(P, 3184, 3348), c = cerca(P, 3186, 3368); if (a !== b) cuelga(a, b, 'surtidoraC', z1); cuelga(b, c, 'surtidoraL', z1); C9L.esquina16 = 1; } }
  /* los volúmenes grises que salen de la fachada de La Gran Esquina */
  { const g = rgb('#a3a4aa'); for (const [s0, s1] of [[219, 222.8], [224.6, 229.2]]) { const o0 = T.Fd(1, (s0 + s1) / 2), F = marcoEje(s0, o0), z = zb(F.a[0], F.a[1]), l = s1 - s0, sal = .75; caja(BL, F, 0, l, -sal, .1, z + 4.3, z + 11.3, g); for (const zz of [5, 8.3]) { caja(BL, F, .45, l - .45, -sal - .1, -sal, z + zz - .2, z + zz + 1.75, rgb('#e9e8e4')); caja(BL, F, .7, l - .7, -sal - .13, -sal, z + zz, z + zz + 1.5, rgb('#2f3a42')); } } }

  /* sardineles amarillos de la plazoleta donde dobla por las calles 17 y 16 */
  for (const [ue, sg, pe] of [[-43.1, 1, -.055], [41, -1, 0]]) for (let v = 26; v < 45.4; v += 1.3) { const u = ue + (v - 26) * pe; const p = (a, b, dz) => { const q = xy(a, b); return [q[0], q[1], gt(q[0], q[1]) + dz]; }, c = v > 38 ? rgb('#d9a326') : [.62, .61, .58], w = Math.min(45.5, v + 1.3); BL.quad(p(u, v, -.1), p(u, w, -.1), p(u, w, .37), p(u, v, .37), null, c); BL.quad(p(u, v, .37), p(u, w, .37), p(u + sg * .16, w, .37), p(u + sg * .16, v, .37), null, c); }

  /* andenes de la calle 17 en las dos esquinas donde el mapa dejaba pasto: [vértices en (u, v), en orden] */
  { const gris = rgb('#b9b6ad'), lado = rgb('#8f8d86'), q3 = (u, v, dz) => { const q = xy(u, v); return [q[0], q[1], gt(q[0], q[1]) + dz]; }, franja = (v0, v1, f0, f1, borde) => { const n = Math.ceil((v1 - v0) / 1.2); for (let k = 0; k < n; k++) { const a = lerp(v0, v1, k / n), b = lerp(v0, v1, (k + 1) / n), m = Math.max(1, Math.ceil(Math.abs(f1(a) - f0(a)) / 1.2)); for (let j = 0; j < m; j++) { const t = .93 + ((k * 7 + j * 5) % 4) * .035, x = (v, i) => lerp(f0(v), f1(v), i / m); BL.quad(q3(x(a, j), a, ZA - .012), q3(x(a, j + 1), a, ZA - .012), q3(x(b, j + 1), b, ZA - .012), q3(x(b, j), b, ZA - .012), null, gris.map(c => c * t)); } const c = borde(a); BL.quad(q3(c, a, -.1), q3(c, b, -.1), q3(c, b, ZA - .01), q3(c, a, ZA - .01), null, Math.min(Math.abs(a - 53), Math.abs(a - 58)) < 7 ? AMA : lado); } };
    franja(24, 53, () => -55, () => -51.2, () => -51.2); franja(58, 74, () => -45.8, v => Math.max(-42, lerp(-30, -42, (v - 58) / 14)), () => -45.8); franja(74, 96, () => -45.8, () => -41.5, () => -45.8); }

  /* mobiliario de la plazoleta: tres contenedores negros en su placa de concreto, dos cabinas de teléfono y el carro de frutas de la esquina */
  { const F = marcoEje(238.5, -(HW + 3.1)), z = gt(F.a[0], F.a[1]) + ZA; caja(BL, F, -4.4, 4.4, -1.25, 1.35, z - .3, z + .14, rgb('#b4b1a8')); for (const u of [-2.9, 0, 2.9]) { caja(BL, F, u - .95, u + .95, -.75, .75, z + .14, z + .34, rgb('#c9c9c6')); caja(BL, F, u - .92, u + .92, -.72, .72, z + .34, z + 1.6, [.035, .036, .04]); caja(BL, F, u - .8, u + .8, -.6, .6, z + 1.6, z + 1.78, [.05, .052, .056]); } }
  for (const s of [277.2, 278.4]) { const F = marcoEje(s, -(HW + 7.6)), z = gt(F.a[0], F.a[1]) + ZA; caja(BL, F, -.45, .45, -.4, .4, z, z + 2.3, rgb('#3a4650')); caja(BL, F, -.5, .5, -.45, .45, z + 2.05, z + 2.35, rgb('#8a3a34')); }
  { const F = marcoEje(271.5, -(HW + 3)), z = gt(F.a[0], F.a[1]) + ZA; caja(BL, F, -1.1, 1.1, -.55, .55, z + .4, z + 1, rgb('#d9d9d2')); caja(BL, F, -1.1, 1.1, -.5, .5, z + 1, z + 1.25, rgb('#4f8a34')); for (const [u, v] of [[-1.05, -.5], [1.05, -.5], [-1.05, .5], [1.05, .5]]) caja(BL, F, u - .025, u + .025, v - .025, v + .025, z + .1, z + 2.3, [.6, .6, .6]); caja(BL, F, -1.3, 1.3, -.8, .8, z + 2.3, z + 2.4, rgb('#3a6a4a')); for (const u of [-.8, .8]) disco(BL, F, u, -.6, -.5, z + .3, .3, NE, 9); }
  /* la señal verde elevada de la cuadra: mira a los carros que vienen de la calle 16 */
  { const s = 232.5, F = marcoEje(s, HW + .5), z = gt(F.a[0], F.a[1]) + ZA; tubo(BL, F.a[0], F.a[1], z - .2, z + 6.1, .08, .07, rgb('#8d908f'), 8); barra(BL, enF(F, 0, 0, z + 5.7), enF(F, 0, -3.6, z + 5.7), .05, rgb('#8d908f')); const a = pt(s + .14, HW - 3), b = pt(s + .14, HW + .1); caja(BL, F, .02, .1, -3.5, -.4, z + 4.5, z + 6.4, rgb('#9a9d9c'));
    QN.push({ p0: [a[0], a[1], 0], p1: [b[0], b[1], 0], z0: z + 4.5, z1: z + 6.4, below: 0, w: 3.1, h: 1.9, k: 1.6, paint: (d, w, h) => { d.f(0, 0, w, h, '#eceeea'); d.f(.05, .5, w - .1, h - .55, '#1f6a44'); d.lit(0, 0, w, h, 'rgba(200,255,220,.35)'); d.t('↑  Calle 19', w / 2, 1.5, .3, '#fff', { mw: 2.6, lit: '#fff' }); d.t('Carrera 8ª  →', w / 2, .85, .3, '#fff', { mw: 2.7, lit: '#fff' }); d.t('SANANDRESITO', w / 2, .25, .22, '#1f4f8a', { mw: 2.5 }); } }); }
}

/* ───────── los tres tramos ───────── */
const tabla = (a, b) => CASAS9L.filter(t => t[1] >= a && t[1] < b);
/* en estas cuadras no van la calzada, los nudos ni las farolas de siempre */
const antes = T => { const bajo = (x, y) => { const q = T.st(x, y); return q[0] > T.S0 + .3 && q[0] < T.S1 - .3 && Math.abs(q[1]) < T.HW - .1; }, une = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || f(x, y); };
  for (const Q of [...T.vias, ...T.C.otros]) une(Q, 'sinCalzada', bajo); for (const Q of T.vias) { une(Q, 'sinFarola', (x, y) => { const [u, v] = uvLucy(x, y); return Math.abs(v - 55) < 9 && u - U0 > C18 - 4 && u - U0 < C15 + 4; });
    /* la vía del mapa va corrida unos metros del centro real frente al museo: se la quita en todo el tramo, entre los sardineles de verdad */
    une(Q, 'sinCalzada', (x, y) => { const [u, v] = uvLucy(x, y); return u - U0 > C18 - 3 && u - U0 < C15 + 3 && v > 45 && v < 62; }); }
  if (W.junc) for (const J of W.junc) { const [u, v] = uvLucy(J.x, J.y); if (Math.abs(v - 55.5) < 4 && u - U0 > C18 - 6 && u - U0 < C15 + 6) { J.plano = true; J.lift = -10; J.sinAnden = true; } } };
const salta = (T, soloN) => l => { if (soloN && l.sd < 0) return true; const c = (l.s0 + l.s1) / 2; if (!T.some(t => t[0] === l.sd && c >= t[1] && c < t[2])) (C9L.sinTabla = C9L.sinTabla || []).push([l.b, l.sd, Math.round(l.s0), Math.round(l.s1), Math.round(l.off * 10) / 10]); return false; };
const comun = { largo: 450, sentido: -1, esp: ESP9L, BOCA: 3.7, tono: .52, rotulo: 'Cra. 9', posteCol: [.3, .29, .27], tapa: 1.6, escalones: 1, lienzo: [4096, 2048], antes };
const TA = tabla(90, 190), TM = tabla(190, 284), TB = tabla(284, 380);
const A = calle({ ...comun, id: 'carrera-9-lucy-occidente', calles: ['Cl. 18', 'Cl. 17'], eje: eje(VA), HW: HA, anden: 3.2, S0: C18 - 4, S1: C17 - 3.7, cruces: [C18, C17], sinRemate: i => i === 1, /* el andén de la calle 17 es de calle17.js */ tabla: TA, semilla: 91, salta: salta(TA), lot0: C18, lot1: C17, dens: (b, sd) => (sd > 0 ? .62 : 0), taxi: () => .2, camion: () => .12, motos: [4], paramento: [[N, C18 + 4, 119.5, 5.5], [N, 134.5, 145, 5.5]],
  piezas: piezas({ sem: 1, lados: [[3090, 3360, 3092, 3372, 'balconado'], [3088, 3336, 3088, 3347, 'travel']], cebras: [[C18 + 4.4, C18 + 7.6, -HA + .3, HA - .3, 1], [C17 - 8.4, C17 - 5, -HA + .3, HA - .3, 1]], mallas: [[C18 - 3.2, C18 + 3.4, -HA + .3, HA - .3]], rayas: [[C18 + 12, C17 - 11, -1.15]], tapas: [[C18 + 30, .4], [C17 - 22, .6], [C18 + 1, 1.2]], bicis: [[C18 + 14.6, -2.5]],
    edif: [[N, C18 + 3.8, 119.2, 'davivienda', 25, '#e4e0d4', 20, 5.5, 'daviLado'], [N, 134.3, 144.9, 'jarra', 13.6, '#b4b8bc', 12, 5.5]], ventas: [[151, HA + .9, '#d8503a', '#e8e0d0'], [177, HA + .95, '#2a5fc0']] }) });
const M = calle({ ...comun, id: 'carrera-9-lucy-museo', calles: ['Cl. 17', 'Cl. 16'], eje: eje(VM), HW: HM, anden: 5.5, S0: C17 - 3.7, S1: C16 + 3.7, cruces: [C17, C16], sinEsquina: [0, 1], tabla: TM, semilla: 92, salta: salta(TM, 1), lot0: C17, lot1: C16, dens: (b, sd) => (sd > 0 ? .5 : 0), taxi: () => .25, camion: () => .15, motos: [0], paramento: [[S, C17, C16, 11.6]],
  prep: T => { for (const [s, h] of [[219.5, 13], [222.6, 14.2], [257.5, 12.5], [261, 13.6]]) { const p = T.pt(s, -(HM + 1.25)); planta(p[0], p[1], { sp: 2, esp: 'real', h }); } },
  piezas: piezas({ sem: 2, cebras: [[C17 + 5, C17 + 8.8, -HM + .3, HM - .3, 1], [C16 - 8.4, C16 - 4.8, -HM + .3, HM - .3, 1], [C17 - 3, C17 + 3, -HM - 4.6, -HM - 1, 0], [C17 - 3, C17 + 3, 10, 13.2, 0], [C16 - 3, C16 + 3, -HM - 4.4, -HM - .8, 0], [C16 - 3, C16 + 3, 10, 13.2, 0]],
    mallas: [[C17 - 3.4, C17 + 3.8, -HM + .4, 8.6], [C16 - 3.6, C16 + 3.4, -HM + .4, 8.4]], rayas: [[C17 + 13, C16 - 11, .7], [C17 + 13, C16 - 11, -2.75]], pare: [[C17 + 9.6, -HM + .3, 3.8]], bicis: [[C17 + 25, -4.5], [C16 - 22, -4.5]], tapas: [[C17 + .5, 1.6], [C17 + 1.8, 4.4], [C16 - .6, 1], [C17 + 34, 2]],
    semaforos: [[C17 + 5.6, 1, 4.6], [C17 + 6.2, -1, 3.4]], farolas: [[208.5, -(HM + .7)], [236, -(HM + .7)], [265.5, -(HM + .7)]],
    ventas: [[207.5, HM + 1.4, '#c86a4a', '#e8dcc8'], [211.6, HM + 1, '#3aa04a', '#cfe8c8'], [216, HM + 1.1, '#d8c8a8'], [221, HM + 1.05, '#d8583a', '#f0e4d4'], [226.4, HM + 1, '#3f8a4a', '#e8b03a'], [240, HM + 1.05, '#d8302a', '#2f8a5a'], [246, HM + 1.1, '#e0763a', '#ece4d4'], [251, HM + 1, '#c4a4d0'], [262, HM + 1.1, '#e4f0e4', '#a8d0b8'], [265.6, HM + 1, '#e0a030', '#3a4a9a'], [280, HM + 1.1, '#d83a44'], [268, -(HM + 1.7), '#d02a34'], [212, -(HM + 2.6), '#8a8c90', '#a4a6a8']], mas: museo }),
  carros: (T, L, TAXI) => { for (const [s, off, c] of [[214, 2.3, TAXI], [226, -1, 0xd6d6d1], [240, 2.4, 0x2a2c30], [250, -1.1, TAXI], [263, 2.3, 0xb4b7bc]]) L.push(s, off, Math.PI, c, 1); } });
const B = calle({ ...comun, id: 'carrera-9-lucy-oriente', calles: ['Cl. 16', 'Cl. 15'], eje: eje(VB), HW: HA, anden: 3.2, S0: C16 + 3.7, S1: C15 + 4, cruces: [C16, C15], pasa: true, sinRemate: (i, sd, f) => i === 0 && f < 0, tabla: TB, semilla: 93, salta: salta(TB), lot0: C16, lot1: C15 - 2, dens: (b, sd) => (sd > 0 ? .62 : 0), taxi: () => .15, camion: () => .15, motos: [4],
  piezas: piezas({ sem: 3, lados: [[3191, 3333, 3186, 3295, 'economiaL']], cebras: [[C16 + 5, C16 + 8.4, -HA + .3, HA - .3, 1], [C15 - 7.6, C15 - 4.4, -HA + .3, HA - .3, 1]], mallas: [[C15 - 3.4, C15 + 3.2, -HA + .3, HA - .3]], rayas: [[C16 + 12, C15 - 11, -1.15]], tapas: [[C16 + 26, .5], [C15 - 24, .4]], bicis: [[C16 + 21, -2.5]],
    edif: [[S, 366.2, 373.6, 'parq15', 4.2, '#c9a42a', .3, 5.4]], ventas: [[291.5, HA + .95, '#8a7a9a', '#d8d0dc'], [303.5, HA + 1, '#d8d0d8'], [309, -(HA + .95), '#c8a02a', '#e8e0c8']] }) });

const TR = [A, M, B];
export function prepCarrera9L() { if (!W.nb || !W.bHide || !LUCY.ready) return; for (const t of TR) t.prep(); }
export function buildCarrera9L() { for (const t of TR) t.build(); C9L.tramos = TR.map(t => t.C); C9L.tri = C9L.tramos.reduce((a, c) => a + c.tri, 0); C9L.ready = C9L.tramos.every(c => c.ready); }
