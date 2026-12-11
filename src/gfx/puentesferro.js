/* Los puentes de la avenida del Ferrocarril entre el parque de la Paz y la carrera 9 (Pereira), que el tren pasa por debajo uno tras otro.

   Sobre Street View (marzo y abril de 2024, marzo de 2026) y la foto de satélite:
   · calle 14: un puente de vigas de hormigón, de dos calzadas con separador, con barandas de tubo amarillo en los bordes;
   · calle 13: un puente atirantado pequeño: dos pilones de hormigón, uno a cada lado del tablero y algo abiertos hacia fuera, plantados en el
     separador de la avenida, con un abanico de tirantes blancos hacia cada estribo; barandas de acero gris;
   · carrera 9: un puente largo de vigas que sale a nivel de la calle 10, pasa sobre la avenida y baja a la calle 12, con defensa y
     baranda amarillas (su perfil está en PERFILES, world.js);
   · pegada a la carrera 9 por el norte, la pasarela de la estación del Megabús: una celosía de acero verde sobre columnas de hormigón, con
     escaleras de acero en los extremos; cien metros más al norte, otro cruce igual. En la realidad un ramal baja en rampa por el separador
     hasta la estación Villavicencio; aquí el separador es la vía del tren, así que ese ramal se quita y la estación pasa a la plazoleta.
   La ciudad (city.js) pone el tablero, las rampas y las pilas de cada puente; a los de aquí se les cambia el pretil macizo por un bordillo
   (`P.pret`) y este módulo les pone encima las barandas, los pilones con sus tirantes y la celosía. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz } from '../world.js';
import { G } from './scene.js';
import { mergeStatic } from './merge.js';
import { beam, box } from './victoria.js';

export const PFE = { ready: false, group: null, n: 0 };

const via = (cls, ax, ay, bx, by) => W.ways.find(P => { const n = P.length / 2; return (P.fl & 2) && P.cls === cls && Math.hypot(P[0] - ax, P[1] - ay) < 4 && Math.hypot(P[n * 2 - 2] - bx, P[n * 2 - 1] - by) < 4; });
const V = {};
/* el tablero de una vía en puente, como lo tiende city.js: punto del eje a la distancia d, su cota y la tangente */
function eje(P) {
  const n = P.length / 2, D = [0]; for (let k = 1; k < n; k++) D.push(D[k - 1] + Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]));
  const tot = D[n - 1], zA = gz(P[0], P[1]), zB = gz(P[n * 2 - 2], P[n * 2 - 1]);
  const at = d => { d = clamp(d, 0, tot); let k = 1; while (k < n - 1 && D[k] < d) k++; const l = D[k] - D[k - 1] || 1, t = (d - D[k - 1]) / l, x = lerp(P[k * 2 - 2], P[k * 2], t), y = lerp(P[k * 2 - 1], P[k * 2 + 1], t);
    return [x, y, Math.max(gz(x, y) + .08, lerp(zA, zB, d / tot) + .35 + lerp(P.lift[k - 1], P.lift[k], t)), (P[k * 2] - P[k * 2 - 2]) / l, (P[k * 2 + 1] - P[k * 2 - 1]) / l]; };
  return { tot, at, half: Math.max(P.hw, 1.1) + .35, alto: d => { const a = at(d); return a[2] - gz(a[0], a[1]); } };
}
/* punto a `off` metros del eje (sg = 1 a la izquierda del sentido de la vía) */
const lado = (E, d, off, sg) => { const a = E.at(d); return [a[0] - a[4] * off * sg, a[1] + a[3] * off * sg, a[2], a[3], a[4]]; };

export function prepPuentesFerro() {
  V.c14e = via(1, 3344, 3049, 3337, 2982); V.c14w = via(1, 3336, 3049, 3328, 2982); V.c13 = via(1, 3424, 2953, 3430, 3050); V.k9 = via(2, 3733, 3277, 3490, 3307);
  /* pasarelas: los dos brazos junto a la carrera 9 y el cruce de más al norte; cada extremo libre baja por el sendero que trae el mapa */
  const pas = [via(5, 3651, 3300, 3626, 3317), via(5, 3682, 3300, 3651, 3300), via(5, 3690, 3419, 3643, 3436)];
  V.esc = [[pas[0], 1, [.539, .843]], [pas[1], 0, [.909, .417]], [pas[2], 0, [-.656, -.754]], [pas[2], 1, [-.107, -.994]]].filter(e => e[0]); V.pas = pas.filter(Boolean);
  for (const P of [V.c14e, V.c14w, V.k9]) if (P) P.pret = .3;
  for (const P of V.pas) { P.pret = .15; P.noStair = true; }
  /* el ramal que baja por el separador a la estación Villavicencio caería sobre la vía del tren: fuera, con su rampa (la estación pasa a la
     plazoleta del costado occidental, megabus.js) */
  const senda = (ax, ay, bx, by) => W.ways.find(P => { const n = P.length / 2; return P.cls === 5 && Math.hypot(P[0] - ax, P[1] - ay) < 4 && Math.hypot(P[n * 2 - 2] - bx, P[n * 2 - 1] - by) < 4; });
  for (const P of [via(5, 3653, 3299, 3654, 3327), senda(3653, 3299, 3662, 3378)]) if (P) P.park = 1;
  if (V.c13) { V.c13.noPier = true; if (!META.labels.some(l => l[0] === 'Puente de la calle 13')) META.labels.push(['Puente de la calle 13', 3427, 3012, 2]); }
  if (V.k9 && !META.labels.some(l => l[0] === 'Puente de la carrera 9')) META.labels.push(['Puente de la carrera 9', 3640, 3289, 2]);
  PFE.ready = true;
}

/* baranda de tubos: postes cada `paso` metros y largueros a las alturas de `rails` ([altura, grueso]) */
function baranda(g, E, sg, d0, d1, o) {
  const L = d1 - d0; if (L < 1) return; const NR = Math.max(1, Math.ceil(L / 6)), NP = Math.max(1, Math.round(L / o.paso));
  for (let k = 0; k <= NP; k++) { const p = lado(E, d0 + L * k / NP, o.off, sg); box(g, p, p[2] + o.base, o.wp, o.wp, o.h - o.base, [p[3], p[4]], o.mat, false); }
  for (let k = 0; k < NR; k++) { const a = lado(E, d0 + L * k / NR, o.off, sg), b = lado(E, d0 + L * (k + 1) / NR, o.off, sg); for (const [hr, wr] of o.rails) beam(g, [a[0], a[1], a[2] + hr], [b[0], b[1], b[2] + hr], wr, wr, o.mat, false); }
}
/* celosía de pasarela: cordones, montantes y cruces de San Andrés */
function celosia(g, E, sg, d0, d1, o) {
  const L = d1 - d0; if (L < 2) return; const N = Math.max(1, Math.round(L / o.paso)), w = o.w, P = []; for (let k = 0; k <= N; k++) P.push(lado(E, d0 + L * k / N, o.off, sg));
  for (let k = 0; k <= N; k++) { const p = P[k]; box(g, p, p[2] + .05, w, w, o.h, [p[3], p[4]], o.mat, false); }
  for (let k = 0; k < N; k++) { const a = P[k], b = P[k + 1], za = a[2] + .08, zb = b[2] + .08;
    for (const hr of [0, 1.05, o.h]) beam(g, [a[0], a[1], za + hr], [b[0], b[1], zb + hr], hr ? w : w * 1.5, hr ? w : w * 1.5, o.mat, false);
    beam(g, [a[0], a[1], za], [b[0], b[1], zb + o.h], w * .8, w * .8, o.mat, false); beam(g, [a[0], a[1], za + o.h], [b[0], b[1], zb], w * .8, w * .8, o.mat, false); }
}
/* escalera de acero de una pasarela: descansillo al final del tablero y dos tramos de peldaños con otro descansillo a media altura */
function escalera(g, E, fin, dir, M) {
  const a = E.at(fin ? E.tot : 0), sg = fin ? 1 : -1, c = [a[0] + a[3] * sg * 1.2, a[1] + a[4] * sg * 1.2], zt = a[2], SL = .17 / .3, WD = 1.9, LAND = 1.6, n = [-dir[1], dir[0]], P = s => [c[0] + dir[0] * (1.2 + s), c[1] + dir[1] * (1.2 + s)];
  let H = zt - gz(c[0], c[1]); for (let it = 0; it < 3; it++) { const f = P(H / SL + LAND); H = zt - gz(f[0], f[1]) - .12; } if (H < 1.5) return;
  const R1 = H / 2 / SL, m = Math.max(2, Math.round(H / 2 / .17)), zc = gz(c[0], c[1]);
  box(g, c, zt - .14, 2.4, E.half * 2, .14, [a[3], a[4]], M.paso); box(g, c, zc - .6, .55, .55, zt - .14 - zc + .6, [a[3], a[4]], M.horm);
  for (const f of [0, 1]) { const s0 = f ? R1 + LAND : 0, z0 = zt - f * H / 2, z1 = z0 - H / 2;
    for (let k = 0; k < m; k++) box(g, P(s0 + (k + .5) * R1 / m), z0 - (k + 1) * H / 2 / m - .07, R1 / m + .03, WD, .07, dir, M.paso, false);
    for (const s of [1, -1]) { const p0 = P(s0), p1 = P(s0 + R1), o = [n[0] * s * WD / 2, n[1] * s * WD / 2];
      beam(g, [p0[0] + o[0], p0[1] + o[1], z0 - .2], [p1[0] + o[0], p1[1] + o[1], z1 - .2], .08, .3, M.verde, false);
      for (const hr of [1.02, .55]) beam(g, [p0[0] + o[0], p0[1] + o[1], z0 + hr], [p1[0] + o[0], p1[1] + o[1], z1 + hr], .06, .06, M.verde, false);
      const np = Math.max(2, Math.round(R1 / 1.4)); for (let k = 0; k <= np; k++) { const q = P(s0 + R1 * k / np); box(g, [q[0] + o[0], q[1] + o[1]], lerp(z0, z1, k / np) - .1, .06, .06, 1.12, dir, M.verde, false); } } }
  /* descansillo intermedio sobre dos pies */
  const pm = P(R1 + LAND / 2), zm = zt - H / 2, zg = gz(pm[0], pm[1]); box(g, pm, zm - .12, LAND + .1, WD, .12, dir, M.paso);
  for (const s of [1, -1]) { const o = [n[0] * s * (WD / 2 - .12), n[1] * s * (WD / 2 - .12)], q0 = P(R1), q1 = P(R1 + LAND); box(g, [pm[0] + o[0], pm[1] + o[1]], zg - .5, .2, .2, zm - .12 - zg + .5, dir, M.verde);
    for (const hr of [1.02, .55]) beam(g, [q0[0] + n[0] * s * WD / 2, q0[1] + n[1] * s * WD / 2, zm + hr], [q1[0] + n[0] * s * WD / 2, q1[1] + n[1] * s * WD / 2, zm + hr], .06, .06, M.verde, false); }
}
/* tramo del puente que va en alto (más de `h` metros sobre el suelo) */
function enAlto(E, h) { let d0 = -1, d1 = -1; for (let d = 0; d <= E.tot; d += 2) if (E.alto(d) > h) { if (d0 < 0) d0 = d; d1 = d; } return d0 < 0 ? null : [Math.max(0, d0 - 1), Math.min(E.tot, d1 + 1)]; }

export function buildPuentesFerro() {
  if (!PFE.ready) return;
  const L = c => new THREE.MeshLambertMaterial({ color: c }), M = { ama: L(0xe0ae1a), gris: L(0x9aa1a6), blanco: L(0xf3f3ee), horm: L(0xb7b3a8), pilon: L(0xc4c0b5), verde: L(0x2c6a4b), paso: L(0xbfbbb0) }, parts = new THREE.Group();

  /* 1. calle 14: barandas amarillas en los dos bordes de fuera (las dos calzadas se tocan por el separador) */
  if (V.c14e && V.c14w) { const A = eje(V.c14e), B = eje(V.c14w), am = A.at(A.tot / 2), bm = B.at(B.tot / 2), sa = ((bm[0] - am[0]) * -am[4] + (bm[1] - am[1]) * am[3]) > 0 ? -1 : 1, sb = ((am[0] - bm[0]) * -bm[4] + (am[1] - bm[1]) * bm[3]) > 0 ? -1 : 1;
    for (const [E, sg] of [[A, sa], [B, sb]]) baranda(parts, E, sg, 0, E.tot, { off: E.half - .12, base: .25, h: 1.12, paso: 2, wp: .1, rails: [[1.1, .09], [.68, .06]], mat: M.ama }); }

  /* 2. carrera 9: baranda amarilla y, por dentro, la defensa de viga gruesa, en todo lo que va en alto */
  if (V.k9) { const E = eje(V.k9), r = enAlto(E, .9); if (r) for (const sg of [1, -1]) {
    baranda(parts, E, sg, r[0], r[1], { off: E.half - .1, base: .25, h: 1.12, paso: 2.5, wp: .09, rails: [[1.1, .08], [.74, .05], [.48, .05]], mat: M.ama });
    baranda(parts, E, sg, r[0], r[1], { off: E.half - .42, base: .1, h: .52, paso: 5, wp: .16, rails: [[.52, .2]], mat: M.ama }); } }

  /* 3. pasarelas: celosía verde a los dos lados y, en cada extremo libre, su escalera de acero */
  for (const P of V.pas) { const E = eje(P); for (const sg of [1, -1]) celosia(parts, E, sg, 0, E.tot, { off: E.half - .08, h: 2, paso: 3, w: .09, mat: M.verde }); }
  for (const [P, fin, dir] of V.esc) escalera(parts, eje(P), fin, dir, M);

  /* 4. calle 13: pilas, pilones y tirantes */
  if (V.c13) { const E = eje(V.c13), hf = E.half, DP = Math.min(64.5, E.tot - 30), pila = d => { const a = E.at(d), n = [-a[4], a[3]], zg = gz(a[0], a[1]), zt = a[2] - 1.05; if (zt - zg < 2) return;
      box(parts, a, zg - 1.2, 5.2, 1.1, zt - zg + 1.2 - .9, n, M.horm); box(parts, a, zt - .9, hf * 2 - .3, 1.5, .9, n, M.horm); };
    for (const d of [24, 46, 89.5]) if (d < E.tot - 3) pila(d);
    /* barandas de acero gris sobre el pretil */
    for (const sg of [1, -1]) baranda(parts, E, sg, 0, E.tot, { off: hf - .06, base: .9, h: 1.36, paso: 3, wp: .07, rails: [[1.36, .07], [1.12, .05]], mat: M.gris });
    /* el pórtico de los pilones: dos fustes que suben desde el separador por fuera del tablero, y una viga cabezal bajo él */
    const a = E.at(DP), n = [-a[4], a[3]], zg = gz(a[0], a[1]), zd = a[2], OUT = hf + .78, HP = 11.5, LEAN = 1.05;
    box(parts, a, zd - 1.05 - 1.3, OUT * 2 + 1.15, 1.5, 1.3, n, M.pilon);
    for (const sg of [1, -1]) { const b = [a[0] + n[0] * OUT * sg, a[1] + n[1] * OUT * sg], t = [b[0] + n[0] * LEAN * sg, b[1] + n[1] * LEAN * sg];
      box(parts, b, zg - 1.2, 1.15, 1.5, zd - zg + 1.2, n, M.pilon); beam(parts, [b[0], b[1], zd - .4], [t[0], t[1], zd + HP], 1.3, .95, M.pilon); box(parts, t, zd + HP - .1, 1.2, 1.5, .55, n, M.pilon);
      /* abanico de tirantes a cada lado: el más largo sale de lo más alto */
      for (const dir of [1, -1]) for (let k = 0; k < 7; k++) { const d = DP + dir * (5.5 + 4 * k); if (d < 2 || d > E.tot - 1.5) continue; const q = lado(E, d, hf - .05, sg), u = .52 + .45 * k / 6;
        beam(parts, [q[0], q[1], q[2] + .9], [lerp(b[0], t[0], u), lerp(b[1], t[1], u), zd - .4 + (HP + .4) * u], .11, .11, M.blanco, false); } } }

  const grp = mergeStatic(parts); grp.name = 'puentes-ferrocarril'; let n = 0; grp.traverse(o => { if (o.isMesh) n++; }); G.scene.add(grp); PFE.group = grp; PFE.n = n;
}
