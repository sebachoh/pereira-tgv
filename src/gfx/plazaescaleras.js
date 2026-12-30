/* ───────── Plaza de Bolívar: la explanada a nivel, sus escaleras y la terraza de alrededor ─────────
   La plaza real no es un plano inclinado: es una explanada horizontal, hundida casi un metro, a la que se baja desde la calle 20 (la
   Catedral), la carrera 7 y la carrera 8 por gradas de unos cinco peldaños que alternan con muros de concreto con bancas. Por la calle 19,
   detrás del Bolívar Desnudo, se entra casi a nivel: allí la explanada acaba en un arco cuyo borde sirve de asiento, y a cada lado una
   escalera curva en abanico va muriendo en el piso.

   Medido: la planta de la explanada y que está a una sola cota (Zona_Dura del IGAC, 1:1.000); los bolardos, los 21 mangos y dos casetas (OpenStreetMap).
   Visto en Street View (marzo de 2024): qué lados tienen gradas, cuántos peldaños, muros, bancas, palmas, astas, casetas, colores del piso.
   Estimado: el desnivel (cinco peldaños de 17 cm), dónde empieza y acaba cada tramo, y el alto de los muros. La cota absoluta es la del relieve
   del juego en las calles de alrededor. El arco oriental va unos dos metros menos hondo que en el IGAC para dejar andén en la calle 19. */
import * as THREE from 'three';
import { lerp, smooth, clamp } from '../util.js';
import { W, M as META, gz, gzRaw } from '../world.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { box, cyl, beam, drape } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, rnd } from './bloques.js';
import { kit } from './plazasol.js';
import { arbol } from './arboles.js';

export const PESC = { listo: false, tri: 0, arboles: 0 };
/* borde de la plaza (SO, SE, NE, NO): por el oriente, la línea de bolardos de la calle 19 */
const PLAZA = [[2835, 3486], [2914.3, 3476.8], [2920.4, 3556.3], [2837, 3565]];
/* ejes propios de la explanada: u hacia la calle 19, v hacia la carrera 7, desde su esquina suroccidental */
const C0 = [2845, 3495.7], AN = -.1166, CU = Math.cos(AN), SU = Math.sin(AN), LU = 56.1, LV = 55.8;
const P = (u, v) => [C0[0] + u * CU - v * SU, C0[1] + u * SU + v * CU], UV = (x, y) => { const dx = x - C0[0], dy = y - C0[1]; return [dx * CU + dy * SU, -dx * SU + dy * CU]; };
const ZE = 1418.15, NP = 5, HP = .17, HU = .36, ZT = ZE + NP * HP, DG = (NP - 1) * HU, EM = .4, DZ = .04;   /* explanada · peldaños, contrahuella, huella · terraza · fondo de las gradas · muro · resalto del piso dibujado */
const RF = 10, AC = [49.65, 27.75], AR = 15.47, AA = Math.asin(14.05 / AR);   /* radio de los abanicos; arco oriental */

/* contorno de la explanada, antihorario: { u, v, t } con t el tipo del lado que empieza ahí: g gradas · m muro · b borde de asiento */
const K = (() => {
  const L = [], pon = (u, v, t) => L.push({ u, v, t }), recta = (a, b, t) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.6)); for (let k = 0; k < n; k++) pon(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), t); };
  const arco = (c, r, a0, a1, n, t) => { for (let k = 0; k < n; k++) { const a = lerp(a0, a1, k / n); pon(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, t); } }, q = Math.PI / 2, uf = LU - RF;
  const S = [[0, 2, 'm'], [2, 14, 'g'], [14, 22, 'm'], [22, 27, 'g'], [27, 34, 'm'], [34, uf, 'g']], N = [[0, 9, 'm'], [9, 13.5, 'g'], [13.5, 22.5, 'm'], [22.5, 27, 'g'], [27, 33, 'm'], [33, uf, 'g']], O = [[0, 7, 'm'], [7, 47, 'g'], [47, LV, 'm']];
  for (const [a, b, t] of S) recta([a, 0], [b, 0], t);
  arco([uf, RF], RF, -q, 0, 18, 'g'); recta([LU, RF], [LU, AC[1] - 14.05], 'b'); arco(AC, AR, -AA, AA, 30, 'b'); recta([LU, AC[1] + 14.05], [LU, LV - RF], 'b'); arco([uf, LV - RF], RF, 0, q, 18, 'g');
  for (const [a, b, t] of N.slice().reverse()) recta([b, LV], [a, LV], t);
  for (const [a, b, t] of O.slice().reverse()) recta([0, b], [0, a], t);
  /* normal hacia fuera en cada vértice (a inglete) */
  const n = L.length; L.forEach((p, k) => { const a = L[(k + n - 1) % n], b = L[(k + 1) % n], e1 = Math.hypot(p.u - a.u, p.v - a.v), e2 = Math.hypot(b.u - p.u, b.v - p.v), n1 = [(p.v - a.v) / e1, -(p.u - a.u) / e1], n2 = [(b.v - p.v) / e2, -(b.u - p.u) / e2], d = Math.max(.5, 1 + n1[0] * n2[0] + n1[1] * n2[1]); p.nu = (n1[0] + n2[0]) / d; p.nv = (n1[1] + n2[1]) / d; });
  return L;
})();
const NK = K.length, KP = K.map(p => [p.u, p.v]), off = (k, d) => [K[k].u + K[k].nu * d, K[k].v + K[k].nv * d];
/* distancia al contorno y tipo del lado más cercano */
function cerca(u, v) { let b = 1e9, t = 'g'; for (let k = 0; k < NK; k++) { const a = K[k], c = K[(k + 1) % NK], dx = c.u - a.u, dy = c.v - a.v, s = clamp(((u - a.u) * dx + (v - a.v) * dy) / (dx * dx + dy * dy), 0, 1), d = Math.hypot(u - a.u - dx * s, v - a.v - dy * s); if (d < b - 1e-6) { b = d; t = a.t; } } return [b, t]; }
/* la terraza: a nivel por los tres lados con gradas; hacia la calle 19 baja hasta casi la cota de la explanada, y en el borde de la calle toma la suya */
const orilla = (x, y) => dlinea(x, y, PLAZA, true);
function terraza(x, y, u, v, z) { const e = .4 * smooth(44, 33, v) * smooth(8, 15, v), h = lerp(ZT, ZE + e, smooth(44, 57.5, u)); return lerp(z, h, smooth(0, 3.4, orilla(x, y))); }
function top(x, y, z) {
  if (!dentro(x, y, PLAZA)) return z; const [u, v] = UV(x, y); if (dentro(u, v, KP)) return ZE;
  const h = terraza(x, y, u, v, z); if (u > -2 && u < LU + 2 && v > -2 && v < LV + 2) { const [d, t] = cerca(u, v); if (t === 'g' && d < DG) return Math.min(h, ZE + HP * (Math.floor(d / HU) + 1)); } return h;
}
/* el terreno que se dibuja va por debajo del piso; su malla es de 6 m, así que se hunde ya desde 9 m antes de la explanada y un palmo bajo las calzadas y andenes del borde */
function cut(x, y, z) { const o = orilla(x, y); if (!dentro(x, y, PLAZA)) return z - .35 * (1 - smooth(6, 9.5, o)); const [u, v] = UV(x, y), d = dentro(u, v, KP) ? 0 : cerca(u, v)[0]; return d < 9 || u > 42 ? Math.min(z - .35, ZE - .45) : Math.min(z, ZT) - .35; }

export function padPlazaBolivar() {
  if (!W.H) return;
  /* la malla de alturas trae un hoyo de metro y medio en la carrera 8, frente al costado sur: la calle iba en badén y arrastraba la plaza */
  { const i = 96, j = 116, k = j * META.nx + i; W.H[k] = Math.max(W.H[k], (W.H[k - 1] + W.H[k + 1]) / 2); PESC.nudo = W.H[k]; }
  const X = PLAZA.map(p => p[0]), Y = PLAZA.map(p => p[1]);
  (W.pads = W.pads || []).push({ x0: Math.min(...X) - 9.5, y0: Math.min(...Y) - 9.5, x1: Math.max(...X) + 9.5, y1: Math.max(...Y) + 9.5, top, cut, calles: true });
  const b = P(49.4, 24.4); W.bolivar = { x: b[0], y: b[1], z: ZE + DZ, giro: Math.PI + AN }; PESC.listo = true; PESC.P = P;
}

/* ───────── árboles: los 21 mangos del mapa, en su sitio, y las palmas reales de la explanada ───────── */
const MANGOS = [[2906.4, 3550.4], [2911.1, 3501.9], [2915.1, 3517.6], [2914.9, 3533.6], [2883, 3484.8], [2915.4, 3549.4], [2896, 3551.8], [2885.7, 3553], [2875.3, 3554.2], [2864.9, 3555.3], [2854.5, 3556.4], [2840.8, 3534], [2838.6, 3511.6], [2837.9, 3500.4], [2908.9, 3486], [2895.2, 3483.2], [2870.8, 3486], [2846.5, 3489.2], [2858.7, 3487.6], [2841.6, 3545.2], [2839.8, 3522.8]];
const PALMAS = [4.5, 11, 18, 30.5, 39].map(u => [u, 2.7]).concat([4.5, 13.5, 21, 29.5, 38].map(u => [u, LV - 2.7]), [[2.7, 10], [2.7, 18.5], [2.7, 37], [2.7, 45.5]]);
export function prepPlazaEscaleras() {
  if (!PESC.listo || !W.cellPT) return; const m = new Mascara(2828, 3470, 2926, 3570, 2); m.poli(PLAZA, 1.5); m.aplica(); const R = rnd(1863);
  for (const [x, y] of MANGOS) { arbol(x, y, 10.5 + R() * 3, 'mango'); PESC.arboles++; }
  for (const [u, v] of PALMAS) { const p = P(u, v); arbol(p[0], p[1], 14.5 + R() * 3, 'real', { z: ZE + .1 }); PESC.arboles++; }
}

/* ───────── texturas ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function hiladas(c, x0, y0, w, h, px, base, var1, R) {   /* adoquín en hiladas de 20 × 10 cm con su junta */
  const a = .1 * px, l = .2 * px, nj = Math.round(h / a), ni = Math.round(w / l); c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.fillStyle = base; c.fillRect(x0, y0, w, h);
  for (let j = 0; j < nj; j++) for (let i = -1; i < ni; i++) { const q = (R() - .5) * 2; c.fillStyle = `rgb(${var1.map(e => Math.round(e[0] + q * e[1])).join(',')})`; c.fillRect(x0 + (i + (j & 1) * .5) * l + .6, y0 + j * a + .6, l - 1.2, a - 1.2); } c.restore();
}
const ROJO = [[158, 20], [106, 14], [84, 12]], CLARO = [[182, 15], [139, 13], [114, 12]], GRIS = [[126, 11], [125, 11], [112, 10]];
export function buildPlazaEscaleras() {
  if (!PESC.listo) return; const O = new Obra('plaza-bolivar-piso'), R = rnd(77), A = O.parts, zS = (x, y) => gz(x, y) + DZ;
  const mk = (map, o) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: .93, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }, o || {}));
  const mRojo = mk(rep(tex(512, 512, (c, w, h) => hiladas(c, 0, 0, w, h, 128, '#5b3b30', ROJO, R)))), mGris = mk(rep(tex(512, 512, (c, w, h) => hiladas(c, 0, 0, w, h, 128, '#56574f', GRIS, R))));
  /* explanada: paños de arcilla clara de 7 m entre franjas de adoquín gris verdoso */
  const mExp = mk(rep(tex(1024, 1024, (c, w, h) => { const px = w / 7, f = .8 * px; hiladas(c, 0, 0, w, h, px, '#77584a', CLARO, R); hiladas(c, 0, 0, f, h, px, '#5b5c53', GRIS, R); hiladas(c, 0, h - f, w, f, px, '#5b5c53', GRIS, R); })));
  const mCon = new THREE.MeshStandardMaterial({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#a5a49c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 2600; k++) { c.fillStyle = R() < .5 ? 'rgba(60,60,56,.1)' : 'rgba(235,235,228,.1)'; c.fillRect(R() * w, R() * h, 1 + R() * 5, 1 + R() * 5); } c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, 0, 2, h); })), roughness: .9 });
  const mGra = new THREE.MeshStandardMaterial({ color: 0x86867d, roughness: .95, vertexColors: true }), mBan = new THREE.MeshStandardMaterial({ color: 0xc9c7bd, roughness: .85 }), mNeg = new THREE.MeshStandardMaterial({ color: 0x23272a, roughness: .5, metalness: .5 }), mTie = new THREE.MeshStandardMaterial({ color: 0x5a4834, roughness: 1 });
  const mRej = new THREE.MeshStandardMaterial({ map: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#1d2022'; c.lineWidth = 7; c.beginPath(); c.moveTo(w * .14, h); c.lineTo(w * .14, h * .42); c.arc(w / 2, h * .42, w * .36, Math.PI, 0); c.lineTo(w * .86, h); c.stroke(); c.fillStyle = '#1d2022'; c.fillRect(0, h * .8, w, 6); })), alphaTest: .4, side: THREE.DoubleSide, roughness: .6 });
  const p3 = (q, z) => { const e = P(q[0], q[1]); return [e[0], e[1], z]; }, dir = (a, b) => { const p = P(a[0], a[1]), q = P(b[0], b[1]), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, EU = [CU, SU], EV = [-SU, CU];

  /* piso: explanada, banda gris al borde y terraza de adoquín rojizo hasta los bolardos (y un metro más, por debajo de los andenes) */
  const XY = KP.map(q => P(q[0], q[1])), D0 = k => (K[k].t === 'g' ? DG : K[k].t === 'm' ? EM : 0), BA = 2.3;
  drape(O.bs(mExp), XY, [], 0, (x, y) => { const q = UV(x, y); return [q[0] / 7, q[1] / 7]; }, 90, () => ZE + DZ);
  const Bg = O.bs(mGris), Br = O.bs(mRojo), fuera = [];
  for (let k = 0; k < NK; k++) { const j = (k + 1) % NK, d = D0(k), m = 2; for (let q = 0; q < m; q++) { const d0 = lerp(d, DG + BA, q / m), d1 = lerp(d, DG + BA, (q + 1) / m), V = [off(k, d0), off(k, d1), off(j, d1), off(j, d0)].map((e, i) => { const w = P(e[0], e[1]); return [w[0], w[1], (i === 0 || i === 3) && !q ? alto(w) : zS(w[0], w[1])]; }); Bg.quad(V[0], V[1], V[2], V[3], V.flatMap(e => [e[0] / 4, e[1] / 4])); } const f = off(k, DG + BA); fuera.push(P(f[0], f[1])); }
  function alto(w) { const [u, v] = UV(w[0], w[1]); return terraza(w[0], w[1], u, v, gzRaw(w[0], w[1])) + DZ; }
  const c0 = [2878, 3521], anillo = d => PLAZA.map(p => { const l = Math.hypot(p[0] - c0[0], p[1] - c0[1]); return [p[0] + (p[0] - c0[0]) / l * d, p[1] + (p[1] - c0[1]) / l * d]; }), ext = anillo(1.2);
  drape(Br, ext, [fuera.map(p => p).reverse()], 0, (x, y) => { const q = UV(x, y); return [q[0] / 4, q[1] / 4]; }, 2.6, zS);
  /* y la franja hasta los andenes de alrededor: ahí el terreno dibujado va rebajado y quien caminaba se hundía bajo el piso */
  drape(Br, anillo(3.4), [ext.slice().reverse()], 0, (x, y) => { const q = UV(x, y); return [q[0] / 4, q[1] / 4]; }, 2.6, (x, y) => gz(x, y) - .02);

  /* gradas: contrahuella y huella de cada peldaño; donde la terraza baja, el peldaño queda a ras y desaparece */
  const Bp = O.buf(mGra), CH = [.5, .5, .5], CT = [1, 1, 1];
  for (let k = 0; k < NK; k++) { const j = (k + 1) % NK, t = K[k].t, ln = Math.hypot(K[j].u - K[k].u, K[j].v - K[k].v);
    if (t === 'm') continue; const hT = (i, d) => { const e = off(i, d), w = P(e[0], e[1]); return alto(w) - DZ; };
    if (t === 'b') { const a = hT(k, 0), b = hT(j, 0); if (Math.max(a, b) > ZE + .01) { Bp.quad(p3(KP[j], ZE), p3(KP[k], ZE), p3(KP[k], a + DZ), p3(KP[j], b + DZ), null, CH); const e = off(k, .42), f = off(j, .42), za = hT(k, .42), zb = hT(j, .42); Bp.quad(p3(KP[k], a + DZ + .015), p3(e, za + DZ + .015), p3(f, zb + DZ + .015), p3(KP[j], b + DZ + .015), null, CT); } continue; }
    for (let s = 0; s < NP; s++) { const d0 = s * HU, d1 = d0 + HU, a0 = off(k, d0), b0 = off(j, d0), za = Math.min(hT(k, d0), ZE + s * HP), zb = Math.min(hT(j, d0), ZE + s * HP), ya = Math.min(hT(k, d0), ZE + (s + 1) * HP), yb = Math.min(hT(j, d0), ZE + (s + 1) * HP);
      if (ya - za > .004 || yb - zb > .004) Bp.quad(p3(b0, zb + DZ), p3(a0, za + DZ), p3(a0, ya + DZ), p3(b0, yb + DZ), null, CH);
      if (s < NP - 1) { const a1 = off(k, d1), b1 = off(j, d1); Bp.quad(p3(a0, ya + DZ), p3(a1, Math.min(hT(k, d1), ZE + (s + 1) * HP) + DZ), p3(b1, Math.min(hT(j, d1), ZE + (s + 1) * HP) + DZ), p3(b0, yb + DZ), null, CT); } } }

  /* muros de contención: banca corrida hacia la calle, alas en los extremos y bancas claras sueltas hacia la explanada */
  const Bm = O.buf(mCon), HM = .8, muro = (a, b, z0, z1, e) => { const p = P(a[0], a[1]), q = P(b[0], b[1]); Bm.wall(p, q, z1, z1, z0, z0, e, 2); };
  for (let k = 0; k < NK;) { if (K[k].t !== 'm') { k++; continue; } let j = k; while (K[j % NK].t === 'm' && j - k < NK && (j === k || Math.hypot(K[j % NK].nu - K[(k + 1) % NK].nu, K[j % NK].nv - K[(k + 1) % NK].nv) < .05)) j++; const a = KP[k], b = KP[j % NK], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ti = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], no = [ti[1], -ti[0]], at = (s, d) => [a[0] + ti[0] * s + no[0] * d, a[1] + ti[1] * s + no[1] * d], D = dir(a, b), z0 = ZE - .2, z1 = ZT + HM;
    muro(at(0, EM / 2), at(l, EM / 2), z0, z1, EM);
    for (const s of [EM / 2, l - EM / 2]) muro(at(s, EM), at(s, 2), z0, z1, EM);
    if (l > 3) { const m = P(...at(l / 2, EM + .27)); box(A, m, ZT, l - 1.1, .36, .36, D, mCon); box(A, P(...at(l / 2, EM + .29)), ZT + .36, l - .84, .56, .11, D, mBan);
      const nb = Math.max(1, Math.floor(l / 3.4)); for (let q = 0; q < nb; q++) { const s = l * (q + .5) / nb; box(A, P(...at(s, -.62)), ZE + DZ + .36, 2.1, .52, .12, D, mBan); for (const e of [-.7, .7]) box(A, P(...at(s + e, -.62)), ZE + DZ - .02, .22, .42, .38, D, mBan); } }
    k = Math.max(j, k + 1); }

  /* alcorques: cuadrados con rejita de arcos los de los mangos; redondos y resaltados los de las palmas */
  const Bj = O.buf(mRej, false);
  for (const [x, y] of MANGOS) { const s = 1.3, Q = [[-s, -s], [s, -s], [s, s], [-s, s]].map(e => [x + e[0] * CU - e[1] * SU, y + e[0] * SU + e[1] * CU]), z = Q.map(p => zS(p[0], p[1])), zm = Math.max(...z);
    O.buf(mTie, false).quad(...Q.map(p => [p[0], p[1], zm + .05]), null); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; Bm.wall(Q[k], Q[j], zm + .12, zm + .12, Math.min(...z) - .1, Math.min(...z) - .1, .16, 2); Bj.quad([...Q[k], zm + .12], [...Q[j], zm + .12], [...Q[j], zm + .58], [...Q[k], zm + .58], [0, 0, 8, 0, 8, 1, 0, 1]); } }
  for (const [u, v] of PALMAS) { const p = P(u, v); cyl(A, p, ZE, 1.05, 1.05, .3, mCon, 20); cyl(A, p, ZE + .3, .84, .84, .015, mTie, 16, false); }

  /* bolardos: de concreto con cabeza dorada en las carreras, metálicos en la calle 19 */
  { const mBo = new THREE.MeshStandardMaterial({ color: 0x99958a, roughness: .9 }), mOr = new THREE.MeshStandardMaterial({ color: 0xd2a640, roughness: .6 }), mMe = new THREE.MeshStandardMaterial({ color: 0x85898b, roughness: .4, metalness: .6 }), gd = new THREE.SphereGeometry(.2, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    for (const [e, pa] of [[0, 2.8], [1, 2.4], [2, 2.8]]) { const a = PLAZA[e], b = PLAZA[e + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / pa), nx = -(b[1] - a[1]) / l * .45, ny = (b[0] - a[0]) / l * .45;
      for (let q = 0; q <= n; q++) { const x = lerp(a[0], b[0], (q + .15) / (n + .3)) + nx, y = lerp(a[1], b[1], (q + .15) / (n + .3)) + ny, z = zS(x, y); if (e === 1) cyl(A, [x, y], z - .1, .06, .06, .95, mMe, 8); else { cyl(A, [x, y], z - .1, .22, .2, .65, mBo, 10); const m = new THREE.Mesh(gd, mOr); m.position.set(x, z + .55, -y); m.updateMatrix(); m.matrixAutoUpdate = false; A.add(m); } } } }

  /* astas: ocho postes negros en arco detrás de la escultura */
  { const col = h => new THREE.MeshStandardMaterial({ color: h, roughness: .8, side: THREE.DoubleSide }), AM = col(0xf2c81e), AZ = col(0x1d3f94), RO = col(0xc8202c), VE = col(0x1d8a45), BLA = col(0xf0efe8), F = [[[AM, .5], [AZ, .25], [RO, .25]], [[VE, .5], [BLA, .5]], [[AM, .5], [RO, .5]]];
    for (let k = 0; k < 8; k++) { const a = lerp(-.92, .92, k / 7), q = [AC[0] + Math.cos(a) * (AR - 1.7), AC[1] + Math.sin(a) * (AR - 1.7)], p = P(q[0], q[1]); box(A, p, ZE, .62, .62, .3, EU, mCon); cyl(A, p, ZE + .3, .13, .08, 10.2, mNeg, 10); if (k % 2) continue;
      let z = ZE + 10.3; for (const [m, f] of F[(k / 2) % 3]) { const h = 1.5 * f, B = O.buf(m); for (let s = 0; s < 6; s++) { const w = s => [p[0] + EV[0] * s * .36 + EU[0] * Math.sin(s * 1.3 + k) * .13, p[1] + EV[1] * s * .36 + EU[1] * Math.sin(s * 1.3 + k) * .13], c = w(s), d = w(s + 1), y = s * .05, y1 = (s + 1) * .05; B.quad([...c, z - h - y], [...d, z - h - y1], [...d, z - y1], [...c, z - y], null); } z -= h; } } }

  /* casetas de cubierta metálica curva, con su mesón y sus bancas */
  { const mCh = new THREE.MeshStandardMaterial({ color: 0x8d9294, roughness: .45, metalness: .55, side: THREE.DoubleSide }), Bc = O.buf(mCh);
    for (const [x, y] of [[2852.2, 3486.2], [2877.9, 3483.3], [2869.9, 3558.4], [2890.9, 3556.2]]) { const z = Math.max(zS(x - 2, y), zS(x + 2, y)), w = (a, b, c) => [x + a * CU - b * SU, y + a * SU + b * CU, z + c], n = 8;
      for (let k = 0; k < n; k++) { const f = s => [lerp(-1.5, 1.5, s / n), 2.75 + Math.sin(s / n * Math.PI) * .45], a = f(k), b = f(k + 1); Bc.quad(w(-2.9, a[0], a[1]), w(2.9, a[0], a[1]), w(2.9, b[0], b[1]), w(-2.9, b[0], b[1]), null); }
      for (const a of [-2.5, 2.5]) { for (const b of [-1.1, 1.1]) box(A, w(a, b, 0), z - .4, .2, .2, 3.25, EU, mCon); beam(A, w(a, -1.45, 2.8), w(a, 1.45, 2.8), .12, .14, mCh); }
      box(A, [x, y], z - .2, 4, .7, .95, EU, mCon); for (const b of [-.85, .85]) box(A, w(0, b, 0), z - .2, 3.8, .4, .65, EU, mBan); } }

  /* faroles de dos brazos en la terraza y canecas anaranjadas */
  const luz = [], mCa = new THREE.MeshStandardMaterial({ color: 0xd4552a, roughness: .7 });
  for (const [u, v, d] of [[-3, 13, EV], [-3, 41, EV], [18, -3, EU], [42, -4, EU], [18, LV + 3, EU], [42, LV + 4, EU], [0.8 + LU, 5, EV], [0.8 + LU, LV - 5, EV]]) { const p = P(u, v), z = zS(p[0], p[1]); cyl(A, p, z - .2, .17, .13, .9, mNeg, 10); cyl(A, p, z + .7, .085, .06, 6.6, mNeg, 8);
    for (const s of [-1, 1]) { const e = [p[0] + d[0] * s * .9, p[1] + d[1] * s * .9]; beam(A, [p[0], p[1], z + 6.6], [e[0], e[1], z + 7.15], .05, .05, mNeg, false); box(A, e, z + 7.02, .5, .3, .1, d, mNeg, false); box(A, e, z + 6.97, .42, .24, .05, d, O.M.luz, false); } luz.push([p[0], p[1], z - .1, 12]); }
  for (const [u, v] of [[-2.4, 6.2], [-2.4, 48.6], [28, LV + 2.4], [28.2, -2.4], [58.5, 12]]) { const p = P(u, v), z = zS(p[0], p[1]); cyl(A, p, z, .2, .26, .85, mCa, 10); }

  /* pedestal del Bolívar Desnudo (la escultura, en bolivardesnudo.js): forrado en losas de piedra gris, con cuatro focos enrejados encima */
  { const L = 11.4, D = 5.4, H = 1.1, Bl = O.buf(new THREE.MeshStandardMaterial({ map: rep(tex(512, 256, (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const q = 116 + R() * 22; c.fillStyle = `rgb(${q + 14},${q + 11},${q + 4})`; c.fillRect(i * 128, j * 128, 128, 128); } for (let k = 0; k < 7000; k++) { c.fillStyle = R() < .5 ? 'rgba(40,44,48,.09)' : 'rgba(225,230,232,.08)'; c.fillRect(R() * w, R() * h, 1 + R() * 9, 1 + R() * 3); } c.fillStyle = 'rgba(28,30,32,.75)'; for (let i = 0; i < 4; i++) c.fillRect(i * 128, 0, 2, h); for (let j = 0; j < 2; j++) c.fillRect(0, j * 128, w, 2); })), roughness: .62 }));
    const w = (a, b, z) => p3([49.8 + a, 24.4 + b], ZE + z), Q = [[-L / 2, -D / 2], [L / 2, -D / 2], [L / 2, D / 2], [-L / 2, D / 2]], mPl = new THREE.MeshStandardMaterial({ color: 0x6b4a34, roughness: .5, metalness: .6 });
    for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.2; Bl.quad(w(...a, -.1), w(...b, -.1), w(...b, H), w(...a, H), [0, 0, l, 0, l, .5, 0, .5]); }
    Bl.quad(w(...Q[0], H), w(...Q[1], H), w(...Q[2], H), w(...Q[3], H), [0, 0, L / 3.2, 0, L / 3.2, D / 1.6, 0, D / 1.6]);
    box(A, w(-L / 2 - .015, 1.6, 0), ZE + .42, .04, .62, .42, EU, mPl, false); box(A, w(-4.6, D / 2 + .015, 0), ZE + .42, .62, .04, .42, EU, mPl, false);
    for (const a of [-4.2, 4.4]) for (const b of [-2.05, 2.05]) { box(A, w(a, b, 0), ZE + H, 1.1, .42, .03, EU, mNeg); box(A, w(a, b, 0), ZE + H + .03, .8, .2, .05, EU, O.M.luz, false); for (let q = 0; q < 7; q++) { let ant = null; for (let t = 0; t <= 6; t++) { const an = Math.PI * t / 6, e = w(a - .48 + q * .16, b + Math.cos(an) * .2, H + .02 + Math.sin(an) * .17); if (ant) beam(A, ant, e, .022, .022, mNeg, false); ant = e; } } } }
  luz.push([...P(49.8, 24.4), ZE + .8, 9]); kit(O).charcos(luz);
  const g = O.fin(); PESC.tri = O.tri; G.scene.add(g);
}
