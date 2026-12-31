/* Calle 17 de Pereira, del Terminal de Transportes al Centro, casa por casa, como se ve en Street View (marzo de 2026).
   · Avenida: del retorno del Terminal al puente de la glorieta va en dos calzadas con separador (tres carriles que suben al Centro, dos que
     bajan al Terminal). Al oriente, la casa verde de las frutas, los almacenes de repuestos, el de motos, Kia, Armetales y Renault; al
     occidente, el talud arbolado, la fonda de teja, la estación de servicio y la tienda roja.
   · Terminal: el andén arbolado y el patio de buses al oriente, el triángulo de prado donde se abren las calzadas y la valla.
   · Carrera 12: la esquina de los grafitis y la estación de servicio de enfrente.
   · Centro: de la carrera 10 a la 7, un solo carril entre almacenes: El Gran Tesoro, la casa republicana amarilla, La Roca, el Bulevar de la
     Moda, La Gran Vía, la torre de vidrio pardo y las casas que el mapa no trae entre las carreras 8 y 7.
   El motor (lotes, fachadas pintadas, calzada, andenes, postes) es el de calle.js; los pintores y las tablas, calle17casas.js. Lo que ya estaba
   hecho no se toca: el puente y la trinchera (glorieta.js), Victoria y Egoyá, el Lucy Tejada y los cruces de las carreras 10, 9, 8 y 7. */
import * as THREE from 'three';
import { clamp, lerp, hash2 } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { Buf } from './victoria.js';
import { calle, N, S, CAL, gt, rgb, enF, marco, hex3, casa, relieve, caja, barra, tubo, disco, moto } from './calle.js';
import { ringOf, atlas } from './pintadas.js';
import { poner } from './carros.js';
import { arbol } from './arboles.js';
import { bus } from './terminal.js';
import { P17, AVENIDA, CENTRO } from './calle17casas.js';

export const C17 = { ready: false, tramos: [], tri: 0, arboles: 0, fachadas: 0, libres: 0, sinTabla: [] };
const ZA = .32, ZC = .15, NE = [.055, .058, .065], BLA = [.9, .9, .88], AMA = [.93, .7, .08], AZU = [.12, .3, .62], GRI = [.6, .61, .61];
const g3 = (x, y, dz) => [x, y, gt(x, y) + (dz || 0)];
const mLis = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide });
const mPin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 });
const mLuz = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: 0xfff0d2, emissiveIntensity: 0, side: THREE.DoubleSide }); mLuz.userData.night = 2.2;

/* ───────── un juego de mallas: lo modelado, lo pintado en el piso, las luces y las fachadas sueltas ───────── */
function juego() { return { BL: new Buf(), BT: new Buf(), BF: new Buf(), Q: [] }; }
function cierra(J, grp, lienzo) {
  for (const [B, m, cast, ord, n] of [[J.BL, mLis, true, 0, 'relieve'], [J.BT, mPin, false, 3, 'pintura'], [J.BF, mLuz, false, 0, 'luminarias']]) { const me = B.i.length ? B.mesh(m, cast, ord) : null; if (me) { me.name = n; me.castShadow = cast; grp.add(me); C17.tri += B.i.length / 3; } }
  if (J.Q.length) { const a = atlas(J.Q, ...lienzo); grp.add(a.mesh); TRK.nightMats = (TRK.nightMats || []).concat([a.mat]); C17.fachadas += J.Q.length; C17.tri += J.Q.length * 2; }
}
/* pared pintada entre dos puntos, de izquierda a derecha vista desde fuera */
const pared = (J, a, b, z0, z1, paint, below, k) => J.Q.push({ p0: [a[0], a[1], 0], p1: [b[0], b[1], 0], z0, z1, paint, below: below === undefined ? 1.1 : below, w: Math.hypot(b[0] - a[0], b[1] - a[1]), h: z1 - z0, k: k || 1 });
/* marco propio: origen, y dirección de u; o hacia la izquierda */
const marcoXY = (x, y, tx, ty) => { const l = Math.hypot(tx, ty) || 1; return { a: [x, y], tx: tx / l, ty: ty / l, nx: -ty / l, ny: tx / l }; };
/* piso que sigue el terreno: rectángulo u0–u1 × o0–o1 del marco F */
function piso(B, F, u0, u1, o0, o1, dz, col, paso) { const p = paso || 2, n = Math.max(1, Math.ceil((u1 - u0) / p)), m = Math.max(1, Math.ceil((o1 - o0) / p)), q = (u, o) => { const e = enF(F, u, o, 0); return g3(e[0], e[1], dz); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n), c = lerp(o0, o1, j / m), d = lerp(o0, o1, (j + 1) / m), k = .92 + hash2(i * 3.1 + u0, j * 7.7 + o0) * .14; B.quad(q(a, c), q(b, c), q(b, d), q(a, d), null, [col[0] * k, col[1] * k, col[2] * k]); } }

/* ───────── edificios del mapa que se visten por fuera ───────── */
const cual = (x, y) => { let b = -1, m = 6; for (let k = 0; k < W.nb; k++) { const d = Math.hypot(W.bCx[k] - x, W.bCy[k] - y); if (d < m) { m = d; b = k; } } return b; };
const oculta = L => { for (const [x, y] of L) { const b = cual(x, y); if (b >= 0) W.bHide[b] = 1; } };
/* prepara un edificio (alto y color, sin la fachada genérica); las paredes se cuelgan al construir: [x, y, alto, color, hacia (punto de la calle), pintor(largo, normal)] */
const VISTE = [
  [3042.4, 2646.1, 8, '#e9eaea', [3006, 2640], () => 'renault'], [3047.4, 2671.8, 8, '#e9eaea', [3010, 2672], () => 'renault'],
  [2972, 2550.5, 7.4, '#565b60', [3000, 2552], () => 'cintas'], [2983.4, 2644.8, 6.8, '#a8abab', [2984, 2600], () => 'naranja'], [2974.6, 2648, 6.6, '#c4232a', [2975, 2600], () => 'roja'],
  [3028.4, 3047.8, 4.2, '#b8a888', [3075, 3085], () => 'grafEsq'], [3073.6, 3027.8, 5.8, '#c4c8ca', [3052, 3040], () => 'estacion'],
  [3063.2, 3220.1, 10.2, '#c9c8c4', [3076, 3205], l => (l < 14 ? 'pilastras' : 'costillas')],
  [3024.4, 3001, 4.4, '#d6d4cc', [3055, 3002], () => 'ciegoCrema']];
function prepViste() { for (const v of VISTE) { const b = cual(v[0], v[1]); if (b < 0 || W.bHide[b]) continue; const P = ringOf(b).P; let z = -1e9; for (const p of P) z = Math.max(z, gt(p[0], p[1])); v.b = b; v.zb = Math.min(z, gt(W.bCx[b], W.bCy[b]) + .8) + .1; const base = W.bZ1[b] - W.bH[b]; W.bZ1[b] = v.zb + v[2]; W.bH[b] = Math.max(2.6, W.bZ1[b] - base); W.bKind[b] = 0; W.bRect[b] = 0; const c = hex3(v[3]); W.bAttr[b] |= 16; for (let k = 0; k < 3; k++) W.bRGB[b * 3 + k] = c[k]; W.bPlain.set(b, -1); } }
function viste(J, x, y) { const v = VISTE.find(q => q[0] === x && q[1] === y); if (!v || v.b === undefined) return; const P = ringOf(v.b).P;
  for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1.8) continue; const R = ringOf(v.b), F = marco(v.b, k), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, hx = v[4][0] - mx, hy = v[4][1] - my, d = Math.hypot(hx, hy); if ((F.nx * hx + F.ny * hy) / d < .32) continue;
    pared(J, enF(F, 0, .14, 0), enF(F, F.l, .14, 0), v.zb, W.bZ1[v.b], P17[v[5](F.l)], 2.2); } }

/* ───────── piezas ───────── */
const FRU = ['#d8782a', '#c8302a', '#6a9a34', '#e0b83a', '#b8c44a', '#8a4a2a'].map(rgb), TELA = ['#c83a4a', '#2f5fb0', '#e8e4da', '#1c1c20', '#e0b030', '#3f9a5a', '#d87a3a', '#e08aa8'].map(rgb);
/* venta de andén: sombrilla de gajos y su mesa; tipo 0 frutas, 1 ropa y cacharros, 2 carro de comidas */
function venta(J, F, z, c1, c2, tipo) { const { BL } = J, A = rgb(c1), B = rgb(c2 || c1), r = 1.25, zc = z + 2.5, P = (a, q, zz) => enF(F, Math.cos(a) * q, Math.sin(a) * q, zz); tubo(BL, F.a[0], F.a[1], z, zc, .025, .025, [.7, .7, .7], 5);
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832, b = (k + 1) / 8 * 6.2832, q = k % 2 ? A : B; BL.tri([F.a[0], F.a[1], zc], P(a, r, zc - .48), P(b, r, zc - .48), null, q); BL.quad(P(a, r, zc - .48), P(b, r, zc - .48), P(b, r, zc - .64), P(a, r, zc - .64), null, q.map(v => v * .75)); }
  if (tipo === 2) { caja(BL, F, -.9, .9, -.4, .4, z + .4, z + 1, [.72, .73, .74]); caja(BL, F, -.85, .85, -.38, .38, z + 1, z + 1.35, [.55, .66, .7]); caja(BL, F, -.95, .95, -.45, .45, z + .92, z + .98, A); for (const u of [-.6, .6]) disco(BL, F, u, -.46, -.4, z + .25, .25, NE, 8); return; }
  caja(BL, F, -.95, .95, -.45, .45, z + .64, z + .72, rgb('#6a4a30')); for (const u of [-.9, .86]) for (const v of [-.4, .36]) caja(BL, F, u, u + .05, v, v + .05, z, z + .64, rgb('#4a3424'));
  for (let k = 0; k < 8; k++) { const u = -.9 + (k % 4) * .46, v = k < 4 ? -.42 : .02, h = hash2(k * 3.3, F.a[0]); caja(BL, F, u, u + .4, v, v + .38, z + .72, z + .82 + h * .14, (tipo ? TELA : FRU)[(h * 53 | 0) % (tipo ? 8 : 6)]); } }
/* farola negra de dos brazos curvos */
function farola(J, F, z) { const { BL, BF } = J; tubo(BL, F.a[0], F.a[1], z - .2, z + 7.2, .11, .07, NE, 7); tubo(BL, F.a[0], F.a[1], z - .05, z + .45, .19, .16, NE, 7); for (const [sg, r, h0, h1] of [[1, 1.9, 5, 8], [-1, 1.3, 4.6, 7]]) { let p = enF(F, 0, 0, z + h0); for (let j = 1; j <= 5; j++) { const t = j / 5 * 1.5708, q = enF(F, 0, sg * r * (1 - Math.cos(t)), z + lerp(h0, h1, Math.sin(t))); barra(BL, p, q, .035, NE); p = q; } const c = enF(F, 0, sg * (r + .3), 0), H = { ...F, a: [c[0], c[1]] }; caja(BL, H, -.15, .15, -.36, .36, z + h1 - .04, z + h1 + .1, NE); caja(BF, H, -.11, .11, -.3, .3, z + h1 - .07, z + h1 - .04, [1, .95, .84]); } }
/* valla de carretera sobre su poste: tablero de w × h a zb metros del piso, de cara a −u */
function valla(J, F, z, zb, w, h, paint, espalda) { const { BL } = J; tubo(BL, F.a[0], F.a[1], z - .5, z + zb, .28, .24, [.42, .43, .45], 10); caja(BL, F, .02, .3, -w / 2, w / 2, z + zb, z + zb + h, [.3, .31, .33]); for (const v of [-w * .3, w * .3]) barra(BL, enF(F, .1, 0, z + zb - 1.2), enF(F, .1, v, z + zb), .06, [.4, .41, .43]); caja(BL, F, -.7, .02, -w / 2, w / 2, z + zb - .12, z + zb - .05, [.45, .45, .47]);
  pared(J, enF(F, -.02, w / 2, 0), enF(F, -.02, -w / 2, 0), z + zb, z + zb + h, P17[paint], 0, .8); if (espalda) pared(J, enF(F, .34, -w / 2, 0), enF(F, .34, w / 2, 0), z + zb, z + zb + h, P17[espalda], 0, .8); for (const v of [-w * .3, 0, w * .3]) { barra(BL, enF(F, -.05, v, z + zb), enF(F, -1.1, v, z + zb - .25), .02, NE); caja(J.BF, F, -1.25, -1, v - .2, v + .2, z + zb - .3, z + zb - .2, [1, .96, .86]); } }
/* letrero verde de dos renglones en su poste */
function verde(J, F, z, paint) { tubo(J.BL, F.a[0], F.a[1], z - .2, z + 3.7, .06, .05, GRI, 6); caja(J.BL, F, .02, .07, -1.3, 1.3, z + 2.3, z + 3.7, GRI); pared(J, enF(F, 0, 1.3, 0), enF(F, 0, -1.3, 0), z + 2.3, z + 3.7, P17[paint], 0, 1.2); }
/* cubierta de estación de servicio: losa con su faja de color, columnas, islas y surtidores */
function cubierta(J, F, l, w, faja, col, alto) { const { BL, BF } = J, q = [[0, 0], [l, 0], [l, w], [0, w]].map(([u, o]) => { const e = enF(F, u, o, 0); return gt(e[0], e[1]); }), z = Math.max(...q), z0 = z + alto, z1 = z0 + .95, c = rgb(col);
  caja(BL, F, .02, l - .02, .02, w - .02, z0 + .02, z1 - .02, [.86, .86, .85]); const e = [[0, 0], [l, 0], [l, w], [0, w]].map(([u, o]) => enF(F, u, o, 0)); for (let k = 0; k < 4; k++) { const a = e[k], b = e[(k + 1) % 4]; pared(J, a, b, z0, z1, P17[faja], 0, .7); }
  for (const u of [l * .22, l * .78]) for (const o of w > 9 ? [w * .3, w * .7] : [w / 2]) { const p = enF(F, u, o, 0), zp = gt(p[0], p[1]), H = { ...F, a: [p[0], p[1]] }; caja(BL, H, -1.9, 1.9, -.6, .6, zp - .3, zp + .3, [.7, .7, .68]); caja(BL, H, -1.9, 1.9, -.62, .62, zp + .16, zp + .24, AMA); caja(BL, H, -.2, .2, -.2, .2, zp + .3, z0 + .05, [.88, .88, .87]); caja(BL, H, -.21, .21, -.21, .21, zp + .3, zp + 1.3, c);
    for (const v of [-1.2, 1.2]) { caja(BL, H, v - .32, v + .32, -.28, .28, zp + .3, zp + 1.95, [.9, .9, .89]); caja(BL, H, v - .33, v + .33, -.29, .29, zp + 1.62, zp + 1.97, c); caja(BL, H, v - .2, v + .2, -.3, .3, zp + 1.15, zp + 1.5, [.06, .09, .1]); for (const s of [-.31, .29]) caja(BL, H, v + .1, v + .22, s, s + .03, zp + .7, zp + 1.05, NE); } }
  for (let u = 1.6; u < l - 1; u += 3) for (let o = 1.6; o < w - 1; o += 3) caja(BF, F, u, u + .9, o, o + .9, z0 - .03, z0 - .01, [1, .98, .94]); return z0; }
/* tótem de precios, de dos caras */
function totem(J, F, w, h, paint) { const z = gt(F.a[0], F.a[1]); caja(J.BL, F, -.2, .2, -w / 2, w / 2, z - .3, z + h, [.85, .85, .84]); pared(J, enF(F, -.23, w / 2, 0), enF(F, -.23, -w / 2, 0), z + .1, z + h, P17[paint], 0, 1.2); pared(J, enF(F, .23, -w / 2, 0), enF(F, .23, w / 2, 0), z + .1, z + h, P17[paint], 0, 1.2); }
const bolardo = (J, x, y, c) => { const z = gt(x, y) + ZA; tubo(J.BL, x, y, z - .1, z + .85, .06, .05, c || AMA, 6); };
/* baranda de barandal metálico en W, amarilla */
function guarda(J, P) { const { BL } = J; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2)); for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], zp = gt(p[0], p[1]), zq = gt(q[0], q[1]); tubo(BL, p[0], p[1], zp - .2, zp + .85, .06, .06, [.5, .5, .48], 5); for (const h of [.58, .74]) barra(BL, [p[0], p[1], zp + h], [q[0], q[1], zq + h], .06, AMA); } } }
/* malla eslabonada en postes de concreto */
function malla(J, P, alto) { const { BL } = J; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3)); for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], zp = gt(p[0], p[1]), zq = gt(q[0], q[1]); tubo(BL, p[0], p[1], zp - .3, zp + alto + .1, .07, .06, [.62, .61, .58], 5); BL.quad([p[0], p[1], zp - .2], [q[0], q[1], zq - .2], [q[0], q[1], zq + .45], [p[0], p[1], zp + .45], null, [.5, .49, .46]); for (const h of [.8, 1.15, 1.5, 1.85, alto]) if (h <= alto) barra(BL, [p[0], p[1], zp + h], [q[0], q[1], zq + h], .012, [.55, .56, .56]); } } }
const siembra = L => { for (const [x, y, h, esp] of L) { arbol(x, y, h, esp); C17.arboles++; } };

/* ───────── los ejes ───────── */
const AV = [[2985.2, 2455], [2988.3, 2476], [2995.7, 2531.5], [3000.7, 2579], [3001.8, 2589], [3006.7, 2629.5], [3011.2, 2670]], CE = [[3086, 3258], [3094, 3351], [3104.3, 3445.8], [3115, 3545]];
/* las vías del mapa que corren sobre el eje, a menos de m metros */
const eje = (AX, m, y0, y1) => () => { const P = [], lejos = (x, y) => { let r = 1e9; for (let k = 1; k < AX.length; k++) { const a = AX[k - 1], b = AX[k], sx = b[0] - a[0], sy = b[1] - a[1], t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / (sx * sx + sy * sy), 0, 1); r = Math.min(r, Math.hypot(x - a[0] - sx * t, y - a[1] - sy * t)); } return r; };
  for (const r of W.roads) { if (r.cls > 2 || !r.P || P.includes(r.P)) continue; const Q = r.P; for (let k = r.a; k < r.b; k++) { const xa = Q[k * 2], ya = Q[k * 2 + 1], xb = Q[k * 2 + 2], yb = Q[k * 2 + 3], my = (ya + yb) / 2; if (my < y0 || my > y1 || Math.abs(yb - ya) < 1 || Math.abs(xb - xa) > Math.abs(yb - ya) * .5) continue; if (lejos((xa + xb) / 2, my) < m) { P.push(Q); break; } } }
  return P.length ? { AX: AX.map(p => p.slice()), P } : null; };
/* la calzada de siempre no se tiende debajo de la nueva */
const sinFondo = (X, e0, e1) => { const bajo = (x, y) => { const q = X.st(x, y); return q[0] > X.S0 + .5 - (e0 || 0) && q[0] < X.S1 - .5 + (e1 || 0) && Math.abs(q[1]) < X.HW + .6; }; for (const Q of [...X.vias, ...X.C.otros]) { const pv = Q.sinCalzada; Q.sinCalzada = (x, y) => (pv && pv(x, y)) || bajo(x, y); } if (W.junc) for (const J of W.junc) if (bajo(J.x, J.y)) { J.plano = true; J.lift = -10; J.sinAnden = true; } };
/* los senderos del mapa que cruzan la avenida o la estación de servicio, y las calles que mueren en ella (el motor solo ve las que la cruzan o
   empiezan ahí), pintaban andén y losa sobre la calzada */
const senderos = X => { const en = (x, y) => { const q = X.st(x, y); return q[0] > 1 && q[0] < 211 && (Math.abs(q[1]) < 14.4 || (q[1] > 0 && q[1] < 38 && q[0] > 130 && q[0] < 172)); }; for (const r of W.roads) { const Q = r.P; if (!Q || X.vias.includes(Q) || X.C.otros.has(Q)) continue; let hay = false; for (let k = r.a; k <= r.b && !hay; k++) hay = en(Q[k * 2], Q[k * 2 + 1]); if (!hay) continue; const calle = r.cls < 3; if (calle) X.C.otros.add(Q);
    const pone = (n, f) => { const pv = Q[n]; Q[n] = (...a) => (pv && pv(...a)) || f(...a); }; pone('sinCalzada', calle ? (x, y) => { const q = X.st(x, y); return q[0] > 1 && q[0] < 211 && Math.abs(q[1]) < X.HW - .1; } : en); pone('sinAnden', calle ? X.dentro : en); if (calle) { pone('sinAndenSeg', X.enTramo); pone('sinPoste', X.dentro); pone('sinFarola', X.dentro); } } };
const orillas = X => { X.C.cruces[0] = X.S0 - X.BOCA; X.C.cruces[X.C.cruces.length - 1] = X.S1 + X.BOCA; };
/* el nombre de la calle que se lee en las fotos sobre la calzada lo pone el visor: aquí no va */
const sinNombre = X => { X.BK.i.splice(0, (X.CC.length - 1) * 2 * 6); };
const tiras = (J, X) => (a, b, o0, o1, col, z) => { const n = Math.max(1, Math.ceil((b - a) / 1.8)), dz = z || ZC + .03; for (let k = 0; k < n; k++) { const q = lerp(a, b, k / n), r = lerp(a, b, (k + 1) / n), f = v => (typeof v === 'function' ? v : () => v); const p0 = f(o0), p1 = f(o1); J.BT.quad(X.p3(q, p0(q), dz), X.p3(r, p0(r), dz), X.p3(r, p1(r), dz), X.p3(q, p1(q), dz), null, col); } };
/* cebra que cruza de o0 a o1, blanca o blanca y azul */
const cebra = (T, s, o0, o1, az) => { if (az) T(s, s + 3, o0, o1, AZU, ZC + .02); for (let q = o0 + .2; q < o1 - .3; q += .98) T(s + .1, s + 2.9, q, q + .5, BLA); };

/* ───────── la avenida ───────── */
const C17BIS = 77.6, C17C = 124.9, C16B = 176.3, HWA = 9.2;
/* separador: [s, borde oriental, borde occidental] */
const SEP = [[1, .65, 3.7], [10, .75, 2.9], [21, 1.05, 2.2], [77, .75, 2.15], [212, .75, 2.15]];
const sep = i => s => { let k = 1; while (k < SEP.length - 1 && SEP[k][0] < s) k++; const a = SEP[k - 1], b = SEP[k], t = clamp((s - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[i], b[i], t); };
function piezasAvenida(X) {
  const { C, L, at, pt, p3, marcoEje, HW, S0, S1, grp } = X, J = juego(), { BL, BT } = J, T = tiras(J, X), se = sep(1), so = sep(2), z3 = (s, o) => { const p = pt(s, o); return gt(p[0], p[1]); };
  /* separador de sardinel gris con adoquín rojizo; se abre en las carreras 17 y 16 Bis */
  for (const [a, b] of [[S0, C17C - 7], [C17C + 7, C16B - 6.5], [C16B + 6.5, S1]]) { const n = Math.ceil((b - a) / 1.6); for (let k = 0; k < n; k++) { const s = lerp(a, b, k / n), r = lerp(a, b, (k + 1) / n), P = (q, i, dz) => p3(q, (i ? so : se)(q), dz), c = k % 5 === 4 ? .86 : 1, cs = Math.min(s - a, b - s) < 5 ? AMA : [.66 * c, .66 * c, .63 * c]; BL.quad(P(s, 0, .05), P(r, 0, .05), P(r, 0, ZA), P(s, 0, ZA), null, cs); BL.quad(P(r, 1, .05), P(s, 1, .05), P(s, 1, ZA), P(r, 1, ZA), null, cs); const e = .16, Q = (q, i, dz) => p3(q, i ? so(q) - e : se(q) + e, dz); BL.quad(P(s, 0, ZA), P(r, 0, ZA), Q(r, 0, ZA), Q(s, 0, ZA), null, cs); BL.quad(Q(s, 1, ZA), Q(r, 1, ZA), P(r, 1, ZA), P(s, 1, ZA), null, cs); const w = .9 + hash2(k, 3) * .16; BL.quad(Q(s, 0, ZA), Q(r, 0, ZA), Q(r, 1, ZA), Q(s, 1, ZA), null, [.27 * w, .105 * w, .075 * w]); }
    for (const s of [a, b]) BL.quad(p3(s, se(s), .05), p3(s, so(s), .05), p3(s, so(s), ZA), p3(s, se(s), ZA), null, AMA); }
  /* carriles: tres que suben y dos que bajan; línea amarilla junto al separador y blanca en el borde */
  const cru = s => Math.min(Math.abs(s - C17C), Math.abs(s - C16B)) < 9 || Math.abs(s - C17BIS) < 2;
  for (const o of [-2.55, -5.85, 5.7]) for (let s = S0 + 3; s < S1 - 4; s += 7.5) if (!cru(s) && !cru(s + 3)) T(s, s + 3, o - .06, o + .06, BLA);
  for (const [a, b] of [[S0 + 1, C17C - 8.5], [C17C + 8.5, C16B - 8], [C16B + 8, S1 - .5]]) { T(a, b, s => se(s) - .32, s => se(s) - .2, AMA); T(a, b, s => so(s) + .2, s => so(s) + .32, AMA); T(a, b, -HW + .3, -HW + .42, BLA); T(a, b, HW - .42, HW - .3, BLA); }
  /* pasos de cebra: blanca y azul en la carrera 17 */
  cebra(T, C17C - 8, -HW + .1, se(110) - .1, 1); cebra(T, C17C + 5, so(130) + .1, HW - .1, 1); cebra(T, C16B - 7.5, -HW + .1, se(170) - .1); cebra(T, C16B + 4.6, so(180) + .1, HW - .1); T(C17C - 9.3, C17C - 8.9, -HW + .2, se(110) - .1, BLA); T(C17C + 8.9, C17C + 9.3, so(130) + .1, HW - .2, BLA);
  for (const [s, o, g] of [[C17C - 18, -.95, 1], [C17C - 18, -4.2, 1], [C17C - 18, -7.5, 1], [C17C + 19, 4, -1], [C17C + 19, 7.4, -1], [40, -4.2, 1]]) { const q = at(s), p = pt(s, o); X.calco(p[0], p[1], -q[2] * g, -q[3] * g, 3.6, 1.2, CAL.flecha); }
  /* bandas amarillas y negras al pie de los postes, y las tablillas verdes de las esquinas */
  for (const p of X.PP) for (let k = 0; k < 6; k++) tubo(BL, p.x, p.y, p.z + .1 + k * .24, p.z + .1 + (k + 1) * .24, .165, .162, k % 2 ? NE : AMA, 8);
  for (const [s, o] of [[C17BIS - 6, -HW - .6], [C17C + 6, -HW - .6], [C16B - 6, HW + .6]]) { const F = marcoEje(s, o), z = z3(s, o) + ZA; tubo(BL, F.a[0], F.a[1], z, z + 2.9, .04, .04, GRI, 6); caja(BL, F, -.02, .02, -.55, .55, z + 2.5, z + 2.85, [.05, .28, .14]); caja(BL, F, -.5, .5, -.02, .02, z + 2.1, z + 2.45, [.05, .28, .14]); }

  /* oriente: tapete de concreto de Renault, con los carros en exhibición y su sardinel amarillo */
  { const F = marcoEje(178.5, -HW - 5), z = .2; for (let s = 183; s < 210; s += 2) { const a = pt(s, -HW - 4.9), b = pt(Math.min(210, s + 2), -HW - 4.9), f = y => (y < 2636 ? 3025.2 : y < 2649 ? lerp(3025, 3029.5, (y - 2635.5) / 13) : 3032.5), n = 6; for (let k = 0; k < n; k++) { const xa = lerp(a[0], Math.max(a[0], f(a[1])), k / n), xb = lerp(a[0], Math.max(a[0], f(a[1])), (k + 1) / n), xc = lerp(b[0], Math.max(b[0], f(b[1])), k / n), xd = lerp(b[0], Math.max(b[0], f(b[1])), (k + 1) / n), w = .32 + hash2(s, k) * .03; BL.quad(g3(xa, a[1], z), g3(xb, a[1], z), g3(xd, b[1], z), g3(xc, b[1], z), null, [w, w, w * .97]); } }
    for (const [s, o] of [[186.5, -16.2], [191, -17], [195.5, -17.8], [200, -18.2], [204.5, -18.4]]) { const p = pt(s, o), q = at(s); poner(p, [-q[3], q[2]], gt(p[0], p[1]) + .24, {}); }
    for (const k of [0, 1, 2]) { const p = pt(184 + k * 9, -HW - 5.3), zz = gt(p[0], p[1]); tubo(BL, p[0], p[1], zz, zz + 7.5, .06, .05, [.85, .85, .85], 6); const H = marcoXY(p[0], p[1], 1, .25); BL.quad(enF(H, .05, 0, zz + 4.2), enF(H, 1.15, .12, zz + 4.1), enF(H, 1.1, .1, zz + 7.2), enF(H, .05, 0, zz + 7.3), null, k === 1 ? [.93, .72, .02] : [.9, .9, .9]); } }
  /* la fila de motos frente al almacén, los puestos de esquina y las jardineras */
  { const MC = ['#b3261e', '#16161a', '#1f4fa8', '#e8e8e4', '#d8a020', '#2f8f4a']; for (let k = 0; k < 15; k++) { const s = 102.6 + k * 1.08, p = pt(s, -HW - 1.35), q = at(s), an = Math.atan2(q[3], q[2]) + 1.25 + hash2(k, 2) * .12, F = { a: p, tx: Math.cos(an), ty: Math.sin(an) }; F.nx = F.ty; F.ny = -F.tx; moto(BL, F, gt(p[0], p[1]) + ZA, MC[(hash2(k, 7) * 6) | 0]); } }
  for (const [s, o, c1, c2, t] of [[70.8, -HW - 1.2, '#c8302a', '#e8e4da', 2], [66, -HW - 1.6, '#2a5fc0', '#e8c63a', 0], [119.4, -HW - 1.3, '#c8302a', '#c8302a', 2], [86, -HW - 1.2, '#e8c63a', '#c8302a', 0], [171.8, -HW - 1.4, '#2f9a5a', '#e8e4da', 2], [98.5, HW + 1.5, '#d8782a', '#e8e4da', 2]]) venta(J, marcoEje(s, o), z3(s, o) + ZA, c1, c2, t);
  /* detrás de los números 946 a 949: el altillo de madera retirado del local ocre */
  { const F = marcoEje(35.4, -14.6), z = z3(40, -13) + 5.2; caja(BL, F, 0, 8.6, -6, 0, z - .3, z + 2.7, rgb('#6a4526')); for (let u = .5; u < 8; u += 2.1) caja(BL, F, u, u + 1.3, 0, .05, z + .7, z + 1.9, [.1, .12, .13]); caja(BL, F, -.4, 9, -6.4, .6, z + 2.7, z + 2.85, rgb('#8d8a80')); }
  /* marquesina de la casa verde, volada sobre el andén */
  { const F = marcoEje(58, -10.4), z = z3(65, -11) + ZA; caja(BL, F, 0, 14.6, -.9, .1, z + 3.35, z + 3.5, rgb('#7d8486')); for (const u of [.4, 4.6, 8.6]) { const p = enF(F, u, 0, 0); tubo(BL, p[0], p[1], z - .2, z + 3.36, .07, .07, rgb('#8fc4a8'), 6); } }

  /* occidente: la fonda, con techo de teja a cuatro aguas ribeteado de verde y postes verdes */
  { const s0 = 101.6, s1 = 120.2, o0 = 13.4, o1 = 23.5, F = marcoEje(s0, o0), l = s1 - s0, w = o1 - o0, z = Math.max(z3(s0, o0), z3(s1, o0)) + .1, h = 3.5, e = (u, o) => enF(F, u, o, 0); caja(BL, F, .3, l - .3, .3, w - .3, z - 2.6, z + .06, rgb('#8a4a38'));
    pared(J, e(0, 0), e(l, 0), z, z + h, P17.fonda, 2); pared(J, e(l, 0), e(l, w), z, z + h, P17.fonda, 2.4); pared(J, e(0, w), e(0, 0), z, z + h, P17.fonda, 2.4); pared(J, e(l, w), e(0, w), z, z + h, P17.ciegoLad, 2.6, .5);
    const v = .95, zt = z + h - .1, zc = zt + 2.5, A = [[-v, -v], [l + v, -v], [l + v, w + v], [-v, w + v]].map(([u, o]) => enF(F, u, o, zt)), R1 = enF(F, w / 2, w / 2, zc), R2 = enF(F, l - w / 2, w / 2, zc), agua = (a, b, c, d) => { const n = 12, m = 5; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = (f, g) => [0, 1, 2].map(k => lerp(lerp(a[k], b[k], f), lerp(d[k], c[k], f), g) + (k === 2 ? (j === 0 && g === 0 ? 0 : -.0) : 0)), k = .78 + hash2(i * 3 + a[0], j * 5) * .4; BL.quad(q(i / n, j / m), q((i + 1) / n, j / m), q((i + 1) / n, (j + 1) / m), q(i / n, (j + 1) / m), null, [.27 * k, .075 * k, .04 * k]); } };
    agua(A[0], A[1], R2, R1); agua(A[1], A[2], R2, R2); agua(A[2], A[3], R1, R2); agua(A[3], A[0], R1, R1); for (let k = 0; k < 4; k++) barra(BL, A[k], A[(k + 1) % 4], .1, [.06, .42, .12]); barra(BL, R1, R2, .13, [.3, .1, .06]); for (const [a, b] of [[A[0], R1], [A[3], R1], [A[1], R2], [A[2], R2]]) barra(BL, a, b, .1, [.3, .1, .06]);
    for (let u = 0; u <= l + .01; u += l / 6) { const p = enF(F, u, -.7, 0); tubo(BL, p[0], p[1], gt(p[0], p[1]) - .2, zt + .1, .08, .08, [.05, .3, .1], 7); } }
  /* la estación de servicio: tapete de concreto, cubierta roja al norte y blanca de gas al sur, tienda, tótem y setos */
  { const con = [.29, .29, .275], F = marcoEje(131.5, HW + 4.8); piso(BL, F, 0, 40, 0, 22.5, .19, con, 2.5); caja(BL, F, 0, 40, 22.5, 22.8, z3(150, 36) - 3, z3(150, 36) + 2.2, [.62, .6, .55]);
    const R = marcoEje(152, 17.4), B = marcoEje(136, 17.4); cubierta(J, R, 15, 12.5, 'fajaRoja', '#d0252b', 4.7); cubierta(J, B, 12.5, 11, 'fajaGazel', '#1f8a4a', 4.5);
    const K0 = marcoEje(144, 32.2), z = z3(152, 32) + .15; caja(BL, K0, .05, 15.95, .05, 4, z - 2, z + 3.6, rgb('#c4c8ca')); pared(J, enF(K0, 0, 0, 0), enF(K0, 16, 0, 0), z, z + 3.6, P17.estacion, 1.5); pared(J, enF(K0, 16, 0, 0), enF(K0, 16, 4, 0), z, z + 3.6, P17.ciegoGris, 1.5, .5); pared(J, enF(K0, 0, 4, 0), enF(K0, 0, 0, 0), z, z + 3.6, P17.ciegoGris, 1.5, .5);
    totem(J, marcoEje(133.2, HW + 6), 2.1, 8.6, 'totemRojo'); totem(J, marcoEje(169, HW + 6.2), 1.6, 5.6, 'totemGas');
    for (const [a, b] of [[133.8, 140], [150, 157], [164.5, 168.4]]) { const I = marcoEje(a, HW + 5.2), zz = Math.max(z3(a, 15), z3(b, 15)); caja(BL, I, 0, b - a, 0, 1.5, zz - 1, zz + .42, [.68, .68, .65]); caja(BL, I, .15, b - a - .15, .15, 1.35, zz + .42, zz + .5, [.1, .2, .05]); for (let u = .5; u < b - a - .3; u += .8) { const p = enF(I, u, .75, 0); arbol(p[0], p[1], .9 + hash2(u, a) * .3, 'duranta', { z: zz + .45 }); } }
    for (const [s, o, t, g] of [[141, 20.6, 1, 1], [146, 26, 0, 1], [157, 20, 1, 1], [163, 27.4, 0, -1], [160, 20.2, 1, 1], [148.8, 15.8, 1, -1]]) { const p = pt(s, o), q = at(s); poner(p, [q[2] * g, q[3] * g], gt(p[0], p[1]) + .23, { taxi: !!t }); } }
  /* la tienda roja: ajedrez en el andén de la esquina */
  { const F = marcoEje(182.5, HW + .4); for (let i = 0; i < 26; i++) for (let j = 0; j < 9; j++) { const a = enF(F, i * .55, j * .55, 0), b = enF(F, (i + 1) * .55, j * .55, 0), c = enF(F, (i + 1) * .55, (j + 1) * .55, 0), d = enF(F, i * .55, (j + 1) * .55, 0), k = (i + j) & 1 ? [.72, .72, .7] : [.3, .3, .3]; BT.quad(g3(a[0], a[1], ZA + .012), g3(b[0], b[1], ZA + .012), g3(c[0], c[1], ZA + .012), g3(d[0], d[1], ZA + .012), null, k); } }
  /* edificios vestidos por los costados que se ven */
  { const b = cual(3034, 2602), P = ringOf(b).P; for (let k = 0; k < P.length; k++) { const F = marco(b, k), z = gt(...enF(F, F.l / 2, 1, 0).slice(0, 2)) + .2; if (F.ny < -.7) pared(J, enF(F, 0, .2, 0), enF(F, F.l, .2, 0), z, W.bZ1[b], P17.kia, 1.5); } }   /* el costado de Kia sobre la carrera 17 */
  for (const [x, y] of [[3042.4, 2646.1], [3047.4, 2671.8], [2972, 2550.5], [2983.4, 2644.8], [2974.6, 2648]]) viste(J, x, y);
  /* baranda amarilla del talud, y las vallas */
  guarda(J, [1, 15, 30, 45, 60].map(s => pt(s, HW + 4.9))); { const F = marcoEje(12, -HW - 8), z = z3(12, -HW - 8); valla(J, F, z, 7.5, 9, 4.2, 'valla1', 'valla0'); } { const F = marcoEje(205, HW + 10), z = z3(205, HW + 10); valla(J, F, z, 6.5, 8, 3.8, 'valla2', 'valla1'); } verde(J, marcoEje(203, HW + 1.6), z3(203, HW + 1.6) + ZA, 'verdeTerminal'); verde(J, marcoEje(156, -HW - .9), z3(156, -HW - .9) + ZA, 'verdeCentro');
  for (const s of [C17BIS - 5.2, C17BIS + 5.2, C17C - 5.2, C17C + 5.4, C16B - 5.2]) for (const o of [-HW - 1, -HW - 2.4]) { const p = pt(s, o); bolardo(J, p[0], p[1]); }
  cierra(J, grp, [4096, 2048]);
}
const avenida = calle({ id: 'calle-17-avenida', rotulo: 'Cl. 17', calles: ['', 'Cra. 17 Bis', 'Cra. 17', 'Cra. 16 Bis', ''], eje: eje(AV, 6.5, 2456, 2664), HW: HWA, BOCA: 4, anden: 5, S0: 1, S1: 211, cruces: [-3, C17BIS, C17C, C16B, 215], tabla: AVENIDA, esp: P17, semilla: 1701, sentido: 1, farola: 1, piso: 'asfalto', tono: .62, baldosa: 1, tinteBaldosa: [.6, .42, .37], sinEsquina: [0, 4], lot0: 8, lot1: 199, hondo: 24,
  postes: -1, posteCol: [.52, .5, .46], sinPoste: s => s > 178, lienzo: [4096, 2048], dens: () => 0, motos: [0, 0, 0, 0], paramento: [[S, 1, 14, 13], [S, 73, 83, 11.6], [S, 119.5, 133, 12.6], [S, 170, 211, 14.2], [N, 1, 62, 12.4], [N, 71, 84, 13.5], [N, 101, 211, 13.6]],
  salta: l => { const c = (l.s0 + l.s1) / 2; if (l.off > 17.5) return true; if (!AVENIDA.some(t => t[0] === l.sd && c >= t[1] && c < t[2])) C17.sinTabla.push(['A', l.sd, l.s0, l.s1, l.off]); return false; },
  antes: X => { senderos(X); sinFondo(X); oculta([[2974, 2614.8], [2972.8, 2601.6], [2986.1, 2591.1], [2984, 2562], [2981.3, 2567], [2975.5, 2567.8]]); prepViste(); },
  prep: X => { orillas(X); const L = []; for (const [s, o, h, e] of [[3, 13.6, 9, 'saman'], [12, 16.5, 8, 'ficus'], [21, 14.4, 9.5, 'saman'], [31, 17, 7, 'guayacan'], [39, 14.2, 8.5, 'ficus'], [49, 15.6, 9, 'saman'], [58, 17.4, 6, 'plumosa'], [97.5, 12.2, 7.5, 'almendro'], [122.5, 15.6, 7, 'ficus'], [87, 11.9, 6.5, 'ficus'], [174.5, 15.5, 6, 'almendro'], [201, 13.6, 5.5, 'guayacan'], [207, 15.4, 6, 'guayacan'], [177.5, -15.2, 7, 'ficus'], [4, -13.4, 8.5, 'ficus'], [9, -16.5, 7.5, 'plumosa'], [16, -21, 8, 'plumosa']]) { const p = X.pt(s, o); L.push([p[0], p[1], h, e]); } siembra(L); },
  calcos: sinNombre, piezas: piezasAvenida });

/* ───────── el Centro ───────── */
/* casas que el mapa no trae: [costado, s0, s1, pintor, alto, fondo, distancia al eje, color, [pintor del costado sur, del norte]] */
function libres(J, X, L) { for (const [sd, s0, s1, esp, h, fo, of, col, lados] of L) { const { pt, marcoEje, QN, QS } = X, a = pt(sd > 0 ? s0 : s1, sd * of), b = pt(sd > 0 ? s1 : s0, sd * of), m = pt((s0 + s1) / 2, sd * of), z = gt(m[0], m[1]) + ZA - .02, F = marcoEje(s0, sd * of), l = s1 - s0, d = sd * fo;
  caja(J.BL, F, .02, l - .02, Math.min(sd * .06, d), Math.max(sd * .06, d), z - 1.5, z + h, rgb(col)); caja(J.BL, F, -.05, l + .05, Math.min(-sd * .12, sd * .25), Math.max(-sd * .12, sd * .25), z + h - .02, z + h + .16, rgb(col).map(v => v * .8)); (sd > 0 ? QN : QS).push({ p0: [a[0], a[1], 0], p1: [b[0], b[1], 0], z0: z, z1: z + h, paint: P17[esp], below: 1.1, w: l, h, k: 1 }); C17.libres++;
  const lado = (u, p) => { if (!p) return; const c = enF(F, u, 0, 0), e = enF(F, u, d, 0), izq = (u > l / 2) === (sd > 0); pared(J, izq ? c : e, izq ? e : c, z, z + h, P17[p], 1.1, .5); }; if (lados) { lado(-.03, lados[0]); lado(l + .03, lados[1]); } } }
const balcones = (J, X, sd, s0, s1, n, y0, u, k, of, a, col) => { const w = (s1 - s0) / k; for (let f = 0; f < n; f++) for (let q = 0; q < k; q++) { const s = s0 + w * (q + .5), F = X.marcoEje(s, sd * of), z = gt(...X.pt((s0 + s1) / 2, sd * of)) + ZA + y0 + f * u, c = col || [.62, .61, .58], g = [.08, .085, .1], lo = Math.min(0, -sd * .8), hi = Math.max(0, -sd * .8); caja(J.BL, F, -a / 2, a / 2, lo, hi, z - .14, z, c); const v = -sd * .78; for (const h of [.08, .92]) caja(J.BL, F, -a / 2, a / 2, v - .02, v + .02, z + h, z + h + .05, g); for (let e = -a / 2; e <= a / 2 + .01; e += .17) caja(J.BL, F, e - .012, e + .012, v - .012, v + .012, z, z + .95, g); for (const e of [-a / 2, a / 2]) caja(J.BL, F, e - .02, e + .02, lo, hi, z + .92, z + .97, g); } };
function centro(id, S0, S1, o) {
  const x = {}, T = calle({ id, rotulo: 'Cl. 17', calles: o.calles, eje: eje(CE, 4, 3262, 3530), HW: o.HW, BOCA: 3.4, anden: o.anden || 3, S0, S1, cruces: [S0 - 3.4, S1 + 3.4], tabla: CENTRO, esp: P17, semilla: o.semilla, sentido: 1, farola: 0, sinEsquina: [0, 1], lot0: S0, lot1: S1, hondo: 40, tapa: 1.5, sale: .2, piso: 'asfalto', tono: .95, postes: 0, sinCable: 1, lienzo: [2048, 2048],
    dens: (b, sd) => (sd === o.parq ? .3 : 0), taxi: () => .25, motos: [o.motos || 3], paramento: o.paramento,
    salta: l => { const c = (l.s0 + l.s1) / 2; if ((o.salta || []).some(q => q[0] === l.sd && c > q[1] && c < q[2])) return true; if (!CENTRO.some(t => t[0] === l.sd && c >= t[1] && c < t[2])) C17.sinTabla.push([id, l.sd, l.s0, l.s1, l.off]); return false; },
    antes: X => { sinFondo(X, ...(o.sal || [])); if (o.oculta) oculta(o.oculta); for (const P of X.vias) { const pv = P.sinFarola; P.sinFarola = (px, py) => (pv && pv(px, py)) || X.dentro(px, py); } x.z = (o.guarda || []).map(([a, b]) => { const k = cual(a, b); return k < 0 ? null : [k, W.bZ1[k], W.bH[k]]; }); },
    prep: X => { orillas(X); for (const q of x.z) if (q) { W.bZ1[q[0]] = q[1]; W.bH[q[0]] = q[2]; } },   /* la esquina que ya vistió la carrera conserva su alto */
    calcos: sinNombre,
    piezas: X => { const J = juego(), { pt, marcoEje, HW, grp } = X, Tz = tiras(J, X), z3 = (s, u) => gt(...pt(s, u)) + ZA; if (o.libres) libres(J, X, o.libres);
      /* la calzada sigue hasta el sardinel de la carrera, que es de otro módulo */
      if (o.sal) for (const [a, b] of [[S0 - o.sal[0], S0], [S1, S1 + o.sal[1]]]) for (let k = 0, n = Math.ceil((b - a) / 1.75); k < n; k++) for (let j = 0; j < 4; j++) { const s = lerp(a, b, k / n), r = lerp(a, b, (k + 1) / n), u = -3.6 + j * 1.8, v = u + 1.8, c = [.9, .9, .89]; X.BC.quad(X.p3(s, u, ZC - .01), X.p3(r, u, ZC - .01), X.p3(r, v, ZC - .01), X.p3(s, v, ZC - .01), [u / 4, s / 3.5, u / 4, r / 3.5, v / 4, r / 3.5, v / 4, s / 3.5], c); }
      for (const [a, b, u, v] of o.pisos || []) piso(J.BL, X.marcoEje(a, 0), 0, b - a, u, v, ZA - .015, [.42, .415, .39], 1.4);
      for (const [s, sd, c1, c2, t, q] of o.ventas || []) venta(J, marcoEje(s, sd * (HW + (q || .95))), z3(s, sd * (HW + (q || .95))), c1, c2, t); for (const [s, sd] of o.farolas || []) farola(J, { ...marcoEje(s, sd * (HW + .35)) }, z3(s, sd * (HW + .35)));
      /* línea amarilla del borde, señales de no parquear y bolardos */
      for (const sd of [1, -1]) Tz(S0 + 1, S1 - 1, sd * (HW - .3), sd * (HW - .2), sd === (o.parq || 9) ? BLA : AMA); for (const [s, sd] of o.senales || []) { const F = marcoEje(s, sd * (HW + .4)), z = z3(s, sd * (HW + .4)); tubo(J.BL, F.a[0], F.a[1], z, z + 2.5, .03, .03, GRI, 5); disco(J.BL, { ...F, tx: F.nx, ty: F.ny, nx: F.tx, ny: F.ty }, 0, -.03, -.01, z + 2.3, .32, [.7, .06, .06], 14); disco(J.BL, { ...F, tx: F.nx, ty: F.ny, nx: F.tx, ny: F.ty }, 0, -.05, -.03, z + 2.3, .23, [.9, .9, .9], 14); }
      if (o.mas) o.mas(J, X, Tz, z3); cierra(J, grp, [1024, 1024]); } }); return T; }

const C109 = centro('calle-17-carrera-10-a-9', 11.4, 86.2, { calles: ['Cra. 10', 'Cra. 9'], HW: 3.3, anden: 4.8, semilla: 1702, parq: S, motos: 4, salta: [[N, 78.4, 99]], paramento: [[S, 11, 87, 8.1], [N, 46, 60, 5.8]],
  libres: [[N, 47, 59, 'gris', 7.2, 11, 6, '#b9b9b4', ['ciegoGris', 'ciegoGris']]], ventas: [[14, N, '#c8302a', '#e8e4da', 0], [19.5, N, '#2a5fc0', '#e8c63a', 1], [25, N, '#e8c63a', '#c8302a', 1], [36, N, '#2f9a5a', '#e8e4da', 0], [44, N, '#d8782a', '#2a5fc0', 1], [52, N, '#c8302a', '#c8302a', 1], [63, N, '#2a5fc0', '#2a5fc0', 1], [68, N, '#e08aa8', '#e8e4da', 1], [75, N, '#e8c63a', '#2f9a5a', 0]], farolas: [[22, N], [48, N], [72, N]], senales: [[30, N], [56, S]],
  /* El Gran Tesoro: el volado del frontón; casa republicana: balcones de balaustre */
  mas: (J, X, T, z3) => { const o = X.Fd(1, 22); caja(J.BL, X.marcoEje(16.6, o), 0, 10.3, -.7, .05, z3(21, 6.5) + 3.55, z3(21, 6.5) + 3.72, rgb('#e8e4d8')); for (let k = 0; k < 5; k++) { const s = 27.3 + (k + .5) * 3.9, F = X.marcoEje(s, 6.35), z = z3(37, 6.35) + 4.25, c = rgb('#f0ead8'); caja(J.BL, F, -1.45, 1.45, -.75, 0, z - .16, z, c); caja(J.BL, F, -1.45, 1.45, -.75, -.6, z + .82, z + .95, c); for (let u = -1.35; u < 1.4; u += .27) tubo(J.BL, ...enF(F, u, -.68, 0).slice(0, 2), z, z + .84, .06, .045, c, 5); } } });
const C98 = centro('calle-17-carrera-9-a-8', 100.4, 180.6, { calles: ['Cra. 9', 'Cra. 8'], HW: 2.8, anden: 2.6, semilla: 1703, sal: [0, 5.5], motos: 3, salta: [[N, 99, 116.6], [S, 99, 118.9], [S, 40, 99]], guarda: [[3091.6, 3432], [3112, 3418]],
  ventas: [[119, N, '#2a5fc0', '#e8c63a', 1], [124, N, '#c8302a', '#e8e4da', 1], [130, S, '#e8c63a', '#e8c63a', 1], [137, N, '#e08aa8', '#2a5fc0', 1], [146, N, '#2f9a5a', '#e8e4da', 0], [152, N, '#c8302a', '#c8302a', 1], [158, S, '#d8782a', '#e8e4da', 0], [163, N, '#2a5fc0', '#2a5fc0', 1], [169, N, '#e8c63a', '#c8302a', 1], [174, S, '#c8302a', '#e8e4da', 2], [177, N, '#2f9a5a', '#e8c63a', 1]], farolas: [[128, N], [154, N], [176, S]], senales: [[140, S], [167, S]],
  mas: (J, X, T, z3) => { /* La Gran Vía: antepechos volados, uno por piso */ for (let f = 0; f < 3; f++) { const F = X.marcoEje(119.7, -4.2), z = z3(131, -4.2) + 4.1 + f * 3.03; caja(J.BL, F, 0, 22.1, 0, .62, z, z + .92, rgb('#eadcd4')); caja(J.BL, F, 0, 22.1, 0, .66, z + .88, z + .96, rgb('#c4b0a6')); }
    for (let k = 0; k < 4; k++) { const F = X.marcoEje(144 + k * 2.65, 4.2), z = z3(148, 4.2) + 4.35; caja(J.BL, F, -.95, .95, -.35, 0, z - .1, z + .05, rgb('#f6efdc')); } } });
const C87 = centro('calle-17-carrera-8-a-7', 199.4, 279, { calles: ['Cra. 8', 'Cra. 7'], HW: 2.8, anden: 2.6, semilla: 1704, sal: [7.7, 8.7], pisos: [[196.5, 210.4, -7.9, -5.2]], motos: 4, salta: [[N, 272.6, 290], [S, 190, 290]], oculta: [[3103.5, 3505.9]], paramento: [[S, 199, 211, 5.4], [S, 211, 265, 4.9], [N, 242, 255, 4.4]],
  libres: [[S, 199.8, 209.6, 'deco', 13.4, 1, 7.7, '#ead9a4', ['ciegoCrema', null]], [S, 210.2, 223, 'deco', 13.4, 13, 4.95, '#ead9a4', ['ciegoCrema', null]], [S, 223, 236.4, 'neoclasico', 13.8, 13, 4.95, '#a3aca0', ['ciegoGris', 'ciegoGris']], [S, 236.4, 248, 'blancoGris', 15.4, 13, 4.95, '#e0e2e2', ['ciegoGris', 'ciegoGris']], [S, 248, 261.4, 'terracota', 11.6, 13, 4.95, '#b5583a', [null, 'ciegoLad']], [N, 242.4, 254.6, 'toldos', 18, 12, 4.45, '#d8d6cc', ['ciegoCrema', 'ciegoCrema']], [N, 219.5, 241, 'torre', 44, 16, 9, '#b4a58c', ['torre', 'torre']]],
  ventas: [[206, N, '#2a5fc0', '#e8c63a', 1], [212, S, '#c8302a', '#e8e4da', 0], [218, N, '#e8c63a', '#e8c63a', 1], [225, S, '#2f9a5a', '#e8e4da', 1], [231, N, '#c8302a', '#2a5fc0', 1], [239, S, '#d8782a', '#e8e4da', 1], [246, N, '#e08aa8', '#e8e4da', 1], [252, S, '#2a5fc0', '#2a5fc0', 1], [260, N, '#c8302a', '#c8302a', 2], [268, N, '#e8c63a', '#2f9a5a', 0]], farolas: [[216, S], [240, S], [262, S]], senales: [[222, N], [256, N]],
  mas: (J, X, T, z3) => { balcones(J, X, S, 210.2, 223, 3, 4.05, 3, 3, 4.95, 2.9); balcones(J, X, S, 223, 236.4, 3, 4.1, 2.98, 3, 4.95, 2.6); 
    /* los balcones curvos y grises del edificio de piedra */
    for (const [a, b] of [[218, 229.4], [230, 242]]) for (let f = 0; f < 4; f++) for (const q of [.27, .75]) { const s = lerp(a, b, q), F = X.marcoEje(s, 4), z = z3((a + b) / 2, 4) + 4.02 + f * 2.9, n = 8, r = 2.35, P = (k, h, e) => { const t = k / n * Math.PI; return enF(F, -Math.cos(t) * (r + e), -Math.sin(t) * (1 + e), z + h); }, g = [.42, .42, .42]; for (let k = 0; k < n; k++) { J.BL.quad(P(k, -.18, 0), P(k + 1, -.18, 0), P(k + 1, .92, 0), P(k, .92, 0), null, g.map(v => v * (.82 + .2 * Math.sin(k / n * 3.1)))); J.BL.quad(P(k, .92, 0), P(k + 1, .92, 0), P(k + 1, .92, -.12), P(k, .92, -.12), null, [.55, .55, .55]); J.BL.tri(enF(F, 0, 0, z - .18), P(k + 1, -.18, 0), P(k, -.18, 0), null, [.3, .3, .3]); J.BL.tri(enF(F, 0, 0, z), P(k, 0, 0), P(k + 1, 0, 0), null, [.4, .39, .37]); } } } });

/* ───────── de la carrera 12 a la 10: entre Victoria y la plaza ─────────
   Los dos lados ya eran de otros módulos (ccvictoria.js, victoria.js); aquí van la calzada de dos carriles con su bahía al occidente, los andenes
   y los dos edificios que faltaban antes de la carrera 10: el de pilastras y el republicano de la esquina. */
const CD = [[3067.2, 3120], [3069.9, 3139.1], [3073.9, 3167.1], [3078.9, 3207.1], [3080.9, 3225.1], [3084.3, 3250]], PAL = [[3071.5, 3225.5], [3075, 3251.5], [3072, 3255.5], [3060, 3257]];
const frente = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; return { a, l, tx, ty, nx: ty, ny: -tx }; };   /* de izquierda a derecha visto desde la calle; o hacia afuera */
function republicano(J) { const { BL } = J, z0 = 1408.3, z1 = W.bZ1[cual(3067, 3243)] + .3, h = z1 - z0, c = rgb('#c4c0ba'), s = rgb('#97918a'), q = rgb('#d6d1c8');
  [['palacio', .16], ['chaflan', .16], ['palacioLiso', .3]].forEach(([p, o], k) => { const F = frente(PAL[k], PAL[k + 1]), l = F.l; pared(J, enF(F, 0, o, 0), enF(F, l, o, 0), z0, z1, P17[p], 3.2, 1.2);
    /* cornisa de tres vueltas y la faja de entrepiso */
    for (const [e, a, b, col] of [[.38, h - 1.3, h - 1.16, q], [.58, h - .62, h - .42, q], [.95, h - .42, h - .2, c], [1.05, h - .2, h, s]]) caja(BL, F, -.05 - (k ? .1 : 0), l + .1, 0, e, z0 + a, z0 + b, col); caja(BL, F, 0, l, 0, .3, z0 + 4.34, z0 + 4.52, q);
    const P = k ? null : [l * .25, l * .25 + 3.6], tr = P ? [[0, P[0], 2], [P[1], l, 5]] : [[0, l, k === 1 ? 1 : Math.round(l / 3.1)]];
    for (const [a, b, n] of tr) { const m = (b - a) / n; for (let i = 0; i <= n; i++) { const u = clamp(a + m * i, .28, l - .28); caja(BL, F, u - .25, u + .25, o - .1, o + .11, z0 + .5, z0 + h - 1.62, c); caja(BL, F, u - .34, u + .34, o - .1, o + .2, z0 + h - 1.62, z0 + h - 1.3, q); }
      if (k !== 1) for (let i = 0; i < n; i++) { const u = a + m * (i + .5); caja(BL, F, u - .89, u + .89, o, o + .3, z0 + 5.38, z0 + 5.5, q); caja(BL, F, u - .89, u + .89, o, o + .3, z0 + 6.02, z0 + 6.14, q); caja(BL, F, u - .82, u + .82, o, o + .2, z0 + 8.5, z0 + 8.64, q); caja(BL, F, u - .82, u + .82, o, o + .16, z0 + 1.12, z0 + 1.25, q); caja(BL, F, u - .82, u + .82, o, o + .18, z0 + 4.14, z0 + 4.28, q); } }
    if (P) { const m = (P[0] + P[1]) / 2, zt = z0 + h; for (const u of [P[0] + .28, P[1] - .28]) { const e = enF(F, u, .5, 0); tubo(BL, e[0], e[1], z0 + 4.9, zt - 1.3, .2, .17, q, 9); caja(BL, F, u - .3, u + .3, .15, .8, z0 + 4.52, z0 + 4.9, c); caja(BL, F, u - .3, u + .3, .15, .8, z0 - 2.4, z0 + 4.34, c); }
      /* frontón partido por la cornisa, con sus dos copas */
      const A = u => enF(F, m + u, 1, zt - .02), T = enF(F, m, 1, zt + 1.25), B = u => enF(F, m + u, .1, zt - .02), Tb = enF(F, m, .1, zt + 1.25); BL.tri(A(-2.3), A(2.3), T, null, c); BL.tri(B(2.3), B(-2.3), Tb, null, c); BL.quad(A(-2.3), T, Tb, B(-2.3), null, s); BL.quad(T, A(2.3), B(2.3), Tb, null, s); barra(BL, A(-2.45), [T[0], T[1], T[2] + .05], .11, q); barra(BL, A(2.45), [T[0], T[1], T[2] + .05], .11, q); }
    for (const u of k === 0 ? [l * .25 - .2, l * .25 + 3.8, l - .3] : k === 1 ? [l - .1] : []) { const e = enF(F, u, .45, 0); tubo(BL, e[0], e[1], zt0(z1), z1 + .35, .22, .16, c, 8); tubo(BL, e[0], e[1], z1 + .35, z1 + .7, .16, .32, c, 8); tubo(BL, e[0], e[1], z1 + .7, z1 + 1.05, .32, .05, s, 8); } }); }
const zt0 = z => z - .1;
const C1210 = calle({ id: 'calle-17-carrera-12-a-10', rotulo: 'Cl. 17', calles: ['Cra. 12', 'Cra. 10'], eje: eje(CD, 4, 3129, 3246), HW: 4.6, BOCA: 3.4, anden: 5, S0: 10, S1: 125, cruces: [6.6, 128.4], tabla: [], esp: P17, semilla: 1705, sentido: 1, farola: 1, sinEsquina: [0, 1], piso: 'asfalto', tono: .7, baldosa: 3, tinteBaldosa: [.72, .67, .6], postes: 0, sinCable: 1, lienzo: [512, 512], salta: () => true,
  dens: (b, sd) => (sd === N ? .6 : 0), libre: (s, sd) => s < 88 || s > 96, taxi: () => .15, motos: [4], paramento: [[N, 0, 94, 6], [N, 94, 106.5, 9.4], [N, 106.5, 135, 9.1], [S, 0, 135, 6.4]],
  antes: X => { sinFondo(X); for (const P of X.vias) { const pv = P.sinFarola; P.sinFarola = (x, y) => (pv && pv(x, y)) || X.dentro(x, y); }
    /* los senderos del mapa que cruzan de Victoria a la plaza dejaban losas sueltas sobre la calzada */
    const encima = (x, y) => { const q = X.st(x, y); return q[0] > X.S0 && q[0] < X.S1 && Math.abs(q[1]) < X.HW + .6; };
    for (const r of W.roads) { const Q = r.P; if (!Q || r.cls < 3 || X.vias.includes(Q) || X.C.otros.has(Q)) continue; let hay = false; for (let k = r.a; k <= r.b && !hay; k++) hay = Q[k * 2] > 3040 && Q[k * 2] < 3115 && Q[k * 2 + 1] > 3115 && Q[k * 2 + 1] < 3265; if (!hay) continue; const pv = Q.sinCalzada; Q.sinCalzada = (x, y) => (pv && pv(x, y)) || encima(x, y); } }, prep: orillas, calcos: sinNombre,
  piezas: X => { const J = juego(), { pt, marcoEje, grp } = X, Tz = tiras(J, X), z3 = (s, o) => gt(...pt(s, o)) + ZA, OCR = rgb('#d8a83a'); viste(J, 3063.2, 3220.1); republicano(J);
    /* bahía de parqueo de rayas amarillas, división de carriles y borde */
    for (let s = 13; s < 122; s += 5.5) Tz(s, s + 2, 2.35, 2.47, OCR); for (let s = 14; s < 120; s += 8) Tz(s, s + 3.4, -1.12, -1, BLA); Tz(11, 124, -4.35, -4.25, AMA); for (const [a, b] of [[86, 88.5], [96, 98.5]]) Tz(a, b, 2.35, 4.5, OCR);
    /* las puntas de la bahía: el andén avanza hasta la calzada angosta */
    for (const [a, b] of [[8.4, 10.2], [124.8, 126.6]]) caja(J.BL, marcoEje(a, 0), 0, b - a, 2.45, 6, z3((a + b) / 2, 4) - .7, z3((a + b) / 2, 4), [.36, .335, .3]);
    /* adoquín hasta los muros de la esquina */
    piso(J.BL, marcoEje(93.5, 0), 0, 32, 4.75, 9.7, ZA - .012, [.3, .275, .245], 1.5);
    /* y en las dos puntas, donde el andén del mapa se corta antes de llegar */
    { const MX = [[3066.5, 3105], [3069, 3126], [3071, 3139], [3082, 3225], [3086, 3258]], mx = y => { let k = 1; while (k < MX.length - 1 && MX[k][1] < y) k++; const a = MX[k - 1], b = MX[k]; return lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])); }, muro = y => (y < 3251.5 ? 3071.5 + (y - 3225.5) * .1346 : 3075 - (y - 3251.5) * .75) + .1, ap = y => (y < 3240 ? 3085.45 + (y - 3210) * .1167 : 3088.95 + (y - 3240) * .132) + .15;
      const rell = (y0, y1, xa, xb) => { const n = Math.ceil((y1 - y0) / 1.2); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = lerp(y0, y1, i / n), b = lerp(y0, y1, (i + 1) / n), q = (y, k) => g3(lerp(xa(y), xb(y), k / 3), y, ZA + .06), k = .94 + hash2(a, j) * .12; J.BL.quad(q(a, j), q(a, j + 1), q(b, j + 1), q(b, j), null, [.3 * k, .275 * k, .245 * k]); } };
      rell(3243.4, 3255.4, muro, y => mx(y) - 3.62); rell(3243.4, 3251.6, y => mx(y) + 3.62, ap); rell(3120.5, 3131, y => mx(y) - 7.1, y => mx(y) - 3.62); rell(3120.5, 3131, y => mx(y) + 3.62, y => 3073.9 + (y - 3118.4) * .1165); }
    farola(J, marcoEje(99, 5.1), z3(99, 5.1)); farola(J, marcoEje(115.5, 5.1), z3(115.5, 5.1)); farola(J, marcoEje(60, 5.1), z3(60, 5.1));
    { const F = marcoEje(66, -7.9), z = z3(66, -7.4), e = (u, o) => enF(F, u, o, 0); caja(J.BL, F, .03, 2.57, -.02, 1.67, z - .4, z + 2.25, [.45, .47, .49]); caja(J.BL, F, -.15, 2.75, -.2, 1.95, z + 2.25, z + 2.35, [.35, .36, .38]); pared(J, e(0, 1.7), e(2.6, 1.7), z, z + 2.25, P17.caseta, .4, 1.2); pared(J, e(0, -.05), e(0, 1.7), z, z + 2.25, P17.caseta, .4, 1.2); pared(J, e(2.6, 1.7), e(2.6, -.05), z, z + 2.25, P17.caseta, .4, 1.2); }
    { const F = marcoEje(24, -5.9), z = z3(24, -5.9); caja(J.BL, F, -.08, .08, -.55, .55, z - .2, z + 2.6, [.3, .32, .35]); pared(J, enF(F, -.1, .5, 0), enF(F, -.1, -.5, 0), z + .3, z + 2.5, P17.paradero, 0, 1.4); pared(J, enF(F, .1, -.5, 0), enF(F, .1, .5, 0), z + .3, z + 2.5, P17.paradero, 0, 1.4); }
    for (const [s, o, a, b, t] of [[52, -7.2, '#c8302a', '#e8e4da', 2], [84, 5.7, '#e8c63a', '#2a5fc0', 0], [90.5, 6.6, '#2f9a5a', '#e8e4da', 2], [103, 7, '#c8302a', '#e8c63a', 1]]) venta(J, marcoEje(s, o), z3(s, o), a, b, t);
    cierra(J, grp, [2048, 2048]); } });

/* ───────── del retorno del Terminal a la avenida: arboleda, patio de buses y la punta del separador ───────── */
const EJT = [[2968, 2271], [2972, 2346], [2974, 2366], [2982, 2415], [2987, 2440], [2989.5, 2458]];
const enT = (y, o) => { let k = 1; while (k < EJT.length - 1 && EJT[k][1] < y) k++; const a = EJT[k - 1], b = EJT[k], t = (y - a[1]) / (b[1] - a[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [lerp(a[0], b[0], t) + (b[1] - a[1]) / l * o, y - (b[0] - a[0]) / l * o]; };   /* o > 0, al oriente */
const PATIO = [[2998, 2282], [3046, 2288], [3036, 2372], [3003, 2374]];
function prepTerminal() { for (const j of W.junc) if (j.x > 3000 && j.x < 3022 && j.y > 2664 && j.y < 2678) j.sinAnden = true;
  const L = []; for (const [y, o, h, e] of [[2280, 10.5, 10, 'saman'], [2292, 10, 11, 'saman'], [2305, 11, 9, 'ficus'], [2317, 10, 10.5, 'saman'], [2330, 10.4, 9, 'ficus'], [2343, 10, 11, 'saman'], [2356, 10.6, 9.5, 'almendro'], [2369, 10, 10.5, 'saman'], [2383, 11, 9, 'ficus'], [2397, 10.4, 10, 'saman'], [2411, 11.4, 8, 'guayacan'], [2425, 10.6, 9, 'saman'], [2439, 11.4, 8.5, 'ficus'],
  [2286, 14.5, 7, 'guadua'], [2300, 15.5, 8, 'guadua'], [2324, 15, 7.5, 'guadua'], [2350, 14.6, 3.6, 'platano'], [2352.5, 16, 3.2, 'platano'], [2376, 15.4, 7.5, 'guadua'], [2391, 15, 3.8, 'platano'], [2405, 17, 8, 'guadua'], [2420, 16, 3.4, 'platano'], [2432, 18, 7, 'plumosa']]) { const p = enT(y, o); L.push([p[0], p[1], h, e]); }
  L.push([2974.5, 2421, 6.5, 'plumosa'], [2978.2, 2434, 5.5, 'plumosa'], [2970, 2412, 3.6, 'robelini'], [2981.6, 2444, 3, 'robelini']); for (let k = 0; k < 14; k++) L.push([2966.5 + k * 1.05, 2409.5 + k * 2.4 + (k % 2) * 1.2, .8 + hash2(k, 3) * .4, k % 3 ? 'duranta' : 'mata']); siembra(L); }
function buildTerminal17() {
  const grp = new THREE.Group(); grp.name = 'calle-17-terminal'; const J = juego(), { BL, BT } = J;
  /* cebreado blanco donde se juntan las dos calzadas */
  { const q = (y, o) => { const p = enT(y, o); return g3(p[0], p[1], ZC + .06); }; for (let y = 2382; y < 2412; y += 2.4) { const w = lerp(.6, 3.4, (y - 2382) / 30); BT.quad(q(y, -5.2), q(y + .75, -5.2), q(y + .75 + w * .6, -5.2 + w * .9), q(y + w * .6, -5.2 + w * .9), null, BLA); } }
  /* junta con el tablero del puente: entre los dos tramos del mapa asomaba una raya de prado */
  for (const [xa, xb] of [[3001.6, 3010], [3010.4, 3020]]) for (let k = 0; k < 4; k++) { const a = lerp(xa, xb, k / 4), b = lerp(xa, xb, (k + 1) / 4); BL.quad(g3(a, 2669.4, ZC + .05), g3(b, 2669, ZC + .05), g3(b, 2676.5, ZC + .05), g3(a, 2676.9, ZC + .05), null, [.06, .062, .066]); }
  /* franja de prado del andén oriental y el muro bajo con malla del patio de buses */
  malla(J, [enT(2278, 21), enT(2310, 21), enT(2345, 21), enT(2378, 21), enT(2410, 20), enT(2440, 19.5)], 2.1);
  /* el patio: buses en fila, busetas, carros y las casetas del fondo */
  { const R = k => hash2(k * 1.31, 9.7), zb = (x, y) => gt(x, y) + .08, p = [[3004, 2368, 0], [3008.2, 2368.4, 1], [3012.4, 2368.6, 4], [3016.6, 2369, 2], [3020.8, 2369, 5], [3025, 2369.2, 3], [3029.2, 2369.2, 0], [3006, 2349, 6], [3010.2, 2349.4, 0], [3018.6, 2349.6, 3], [3022.8, 2350, 1], [3027, 2350, 4], [3031.2, 2350.4, 2], [3009, 2328, 2], [3013.2, 2328.4, 5], [3017.4, 2328.6, 1], [3026, 2329, 0], [3030.2, 2329.4, 6], [3034.4, 2329.6, 3], [3014, 2307, 4], [3018.2, 2307.4, 0], [3026.6, 2308, 2]];
    p.forEach(([x, y, l], k) => bus(BL, [x, y], [.08, R(k) < .5 ? .997 : -.997], l, zb(x, y), k % 4 === 3 ? 7.4 : 10.6)); for (const [x, y, a] of [[3040, 2352, 1.5], [3040.6, 2346, 1.6], [3041, 2340, 1.5], [3036, 2304, .1], [3030, 2297, .1], [3006, 2309, 1.5]]) poner([x, y], [Math.cos(a), Math.sin(a)], zb(x, y), {});
    const F = marcoXY(3001, 2286, 1, .13), z = gt(3020, 2288); caja(BL, F, 0, 34, -5, 0, z - 2, z + 3.4, rgb('#b8b2a0')); caja(BL, F, -.5, 34.5, -5.5, 2.4, z + 3.4, z + 3.55, rgb('#8a5a48')); for (let u = .3; u < 34; u += 4.2) caja(BL, F, u, u + 3, 0, .06, z, z + 2.6, u % 8 < 4 ? [.12, .13, .14] : [.45, .47, .48]); for (let u = 0; u < 35; u += 6.8) { const e = enF(F, u, 2.2, 0); tubo(BL, e[0], e[1], gt(e[0], e[1]) - .2, z + 3.42, .07, .07, GRI, 6); }
    for (const [x, y] of [[3000, 2340], [3037, 2362], [3038, 2312]]) { const g = gt(x, y); tubo(BL, x, y, g - .3, g + 9, .12, .08, [.6, .6, .58], 7); caja(BL, marcoXY(x, y, 1, 0), -.7, .7, -.15, .15, g + 8.8, g + 9, NE); caja(J.BF, marcoXY(x, y, 1, 0), -.65, .65, -.12, .12, g + 8.76, g + 8.79, [1, .96, .86]); } }
  /* la valla y el letrero verde de la punta del separador */
  { const p = [2972.6, 2427], F = marcoXY(p[0], p[1], .22, .975); valla(J, F, gt(p[0], p[1]), 7, 9, 4.2, 'valla0', 'valla2'); const q = enT(2452, 7.2); verde(J, marcoXY(q[0], q[1], .16, .98), gt(q[0], q[1]) + .2, 'verdeCentro'); }
  /* postes de concreto y sus cables por el andén oriental */
  { let a = null; for (const y of [2284, 2314, 2344, 2374, 2404, 2434]) { const p = enT(y, 6.6), z = gt(p[0], p[1]) + .2; tubo(BL, p[0], p[1], z - .4, z + 9.5, .16, .1, [.56, .55, .5], 7); const F = marcoXY(p[0], p[1], .1, .99); caja(BL, F, -.06, .06, -.9, .9, z + 8.9, z + 9, [.4, .38, .34]); for (let k = 0; k < 5; k++) tubo(BL, p[0], p[1], z + k * .24, z + (k + 1) * .24, .175, .172, k % 2 ? NE : AMA, 7); const c = [[.8, 9.05], [-.8, 9.05], [0, 7.6], [.1, 6.8]].map(([o, h]) => enF(F, 0, o, z + h)); if (a) c.forEach((b, i) => { const e = a[i], n = 6, f = t => [lerp(e[0], b[0], t), lerp(e[1], b[1], t), lerp(e[2], b[2], t) - (.5 + i * .15) * 4 * t * (1 - t)]; for (let k = 0; k < n; k++) barra(BL, f(k / n), f((k + 1) / n), .014, NE); }); a = c; } }
  cierra(J, grp, [1024, 1024]); G.scene.add(grp); return grp;
}

/* ───────── la esquina de la carrera 12 ───────── */
function buildEsquina12() {
  const grp = new THREE.Group(); grp.name = 'calle-17-carrera-12'; const J = juego(), { BL } = J;
  viste(J, 3028.4, 3047.8); viste(J, 3073.6, 3027.8); viste(J, 3024.4, 3001);
  /* el edificio blanco de tres pisos que asoma detrás de la casa rayada, y el armazón de la valla */
  { const F = marcoXY(3029.5, 3056.4, 1, -.1), z = gt(3036, 3050), h = 10.2, l = 17, w = 8.5; caja(BL, F, .05, l - .05, -.05, w - .05, z - 1, z + h, rgb('#e9e8e2')); const e = (u, o) => enF(F, u, o, 0); pared(J, e(0, 0), e(l, 0), z, z + h, P17.blancoTres, 1); pared(J, e(l, 0), e(l, w), z, z + h, P17.blancoTres, 1); pared(J, e(l, w), e(0, w), z, z + h, P17.blancoTres, 1); pared(J, e(0, w), e(0, 0), z, z + h, P17.ciegoLad, 1, .6); valla(J, marcoXY(3049, 3060, .1, 1), gt(3049, 3060) + 3.6, 2.6, 8, 3.6, 'valla2', 'valla1'); }
  /* muro bajo de letras de colores, con la casa de un piso detrás */
  { const P = [[3047.6, 3054.4], [3047.2, 3047], [3046.6, 3040]]; for (let k = 1; k < P.length; k++) { const b = P[k - 1], a = P[k], z = Math.max(gt(a[0], a[1]), gt(b[0], b[1])) + .1; pared(J, a, b, z, z + 2.3, P17.letrero, 1.2); BL.quad([a[0] - .22, a[1], z - 1], [b[0] - .22, b[1], z - 1], [b[0] - .22, b[1], z + 2.3], [a[0] - .22, a[1], z + 2.3], null, [.5, .49, .46]); BL.quad([a[0], a[1], z + 2.3], [b[0], b[1], z + 2.3], [b[0] - .22, b[1], z + 2.3], [a[0] - .22, a[1], z + 2.3], null, [.55, .54, .5]); } }
  /* andén de concreto entre los muros y el sardinel, hasta la carrera 12 */
  for (const [ox, y0, y1, lado] of [[3053.4, 3055, 3068, -1], [3069, 3057.5, 3067, 1]]) for (let y = y0; y < y1 - .1; y += 1.6) for (let k = 0; k < 3; k++) { const b = Math.min(y1, y + 1.6), q = (v, t) => { const e = 3058.9 + (v - 3049) * .174 + lado * 3.95; return g3(lerp(ox, e, t), v, .26); }, c = .36 + hash2(y, k) * .05; BL.quad(q(y, k / 3), q(y, (k + 1) / 3), q(b, (k + 1) / 3), q(b, k / 3), null, [c, c, c * .95]); }
  /* estación de servicio de la esquina oriental */
  { const F = marcoXY(3068.5, 3042.2, 1, -.06); piso(BL, F, -.5, 27, -2, 15.5, .16, [.29, .29, .275], 2.5); cubierta(J, marcoXY(3071.5, 3044.4, 1, -.1), 21, 9, 'fajaRoja', '#d0252b', 4.7); totem(J, marcoXY(3069.4, 3060.6, .12, 1), 2.2, 9, 'totemRojo');
    { const I = marcoXY(3068.6, 3058.8, 1, -.05), z = gt(3071, 3060) + .1; caja(BL, I, 0, 7.5, 0, 3, z - .6, z + .35, AMA); caja(BL, I, .18, 7.3, .18, 2.8, z + .3, z + .42, [.1, .2, .05]); }
    for (const [x, y, a, t] of [[3077, 3046.6, 0, 1], [3085, 3051.4, 3.1, 0], [3088, 3046, 0, 1], [3079, 3057, 3, 1]]) poner([x, y], [Math.cos(a), Math.sin(a)], gt(x, y) + .2, { taxi: !!t }); }
  venta(J, marcoXY(3056.6, 3061.8, 1, 0), gt(3056.6, 3061.8) + .3, '#c8302a', '#e8e4da', 2); venta(J, marcoXY(3054.2, 3068.6, 1, 0), gt(3054.2, 3068.6) + .3, '#2a5fc0', '#e8c63a', 0);
  cierra(J, grp, [2048, 1024]); G.scene.add(grp); return grp;
}
function prepEsquina12() { oculta([[3083, 3049]]);
  /* el sendero de la estación atravesaba el muro de la trinchera y dejaba losas sueltas en la calzada: lo reemplaza el patio */
  const deso = (x, y) => x > 3055 && x < 3099 && y > 3043 && y < 3053, si = () => true;
  for (const r of W.roads) if (r.cls === 6 && r.P && deso(r.P[r.a * 2], r.P[r.a * 2 + 1]) && deso(r.P[r.b * 2], r.P[r.b * 2 + 1])) for (const n of ['sinCalzada', 'sinAnden', 'sinPoste', 'sinFarola']) r.P[n] = si;
  for (const j of W.junc) if (deso(j.x, j.y)) j.sinAnden = true;
  siembra([[3073, 3060.4, 1, 'duranta'], [3071.4, 3060.2, 1.1, 'duranta'], [3074.6, 3060, .9, 'duranta'], [3098, 3051.5, 6, 'ficus'], [3041, 3044, 6.5, 'almendro'], [3037, 3033, 7, 'ficus']]); }

const TR = [avenida, C1210, C109, C98, C87];
/* el puente de la glorieta arrancaba hasta 1,1 m por encima de la avenida: su rampa se lleva a ras en la junta, y ahí no hay andén suelto */
function empataPuente() { const toca = (P, k) => [[3006, 2671], [3015, 2670]].some(q => Math.hypot(P[k * 2] - q[0], P[k * 2 + 1] - q[1]) < 3);
  for (const P of new Set(W.roads.filter(r => r.cls === 0 && r.P).map(r => r.P))) { let hay = false; for (let k = 0; k < P.length / 2; k++) if (toca(P, k)) { hay = true; if (P.lift) P.lift[k] = 0; } if (!hay) continue; const pv = P.sinAnden; P.sinAnden = (x, y) => (pv && pv(x, y)) || (y > 2663 && y < 2676); }
  for (const J of W.junc) if (toca([J.x, J.y], 0)) J.lift = 0; }
export function prepCalle17() { if (!W.nb) return; W.bPlain = W.bPlain || new Map(); prepEsquina12(); prepTerminal(); for (const t of TR) t.prep(); empataPuente(); }
export function buildCalle17() { for (const t of TR) t.build(); C17.grupos = [buildTerminal17(), buildEsquina12()]; C17.tramos = TR.map(t => t.C); C17.tri += C17.tramos.reduce((a, c) => a + c.tri, 0); TRK.nightMats = (TRK.nightMats || []).concat([mLuz]); C17.ready = C17.tramos.every(c => c.ready); }
