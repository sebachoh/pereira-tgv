/* Parque Arboleda, el frente a la avenida Circunvalar, tal como se ve en Street View (abril de 2024):
   · la terraza de restaurantes queda nueve peldaños sobre el andén, detrás de jardineras con lenguas de suegra y baranda de vidrio;
     marquesina enchapada en madera con cielo raso blanco sobre columnas en V (Coco Barril y Bodega BBC al occidente, Crepes & Waffles al oriente);
   · el portal: muro gris claro con un marco antracita de dos pisos, cielo raso de madera, jardín vertical en las jambas y el vidrio
     abierto que deja ver el interior; arriba, la terraza del tercer piso bajo vigas y vidrio verde;
   · al occidente, el cuerpo gris de H&M y la caja enmarcada de la terraza alta; al oriente, el cielo raso rojo plegado y el rótulo;
   · en el andén, los árboles grandes (uno inclinado, junto a la escalinata), bancas, puestos de sombrilla y la esquina ajardinada.
   s va de occidente a oriente y e > 0 hacia la avenida (el marco FS). */
import * as THREE from 'three';
import { cyl, beam } from './victoria.js';
import { rnd, suelo } from './bloques.js';
import { lado } from './coomnes.js';
import { arbol } from './arboles.js';
import { CIRC } from './circunvalar.js';
import { ZT, HP, Z2, Z3, ZR, ZP, FS, SA, SB, SE, C, ANT, GRO, GRM, GRC, BLA, BEI, REL, P3, pano, caj, escalera, pon, FP, cajL, plano, prisma, gente, mesa } from './arboledacomun.js';

const PA = 36.7, PB = 46.3, ZM = ZT + 8.4, EP = -6;   /* el vano del portal, la cota de su marco y el plano de su muro */
const NOGAL = C('#8a5a34'), MIEL = C('#b9834f'), NEGRO = C('#26282b'), CREMA = C('#efe6d4'), VERDE = C('#4c7f3c'), GRIS = C('#c9c7c0');
/* lo que el módulo de la avenida (circunvalar.js) deja de sembrar aquí: el andén del centro comercial se arregla en este archivo */
const mio = (x, y) => { if (x < 4040 || x > 4128 || y < 2660 || y > 2692 || !CIRC.st) return false; const q = CIRC.st(x, y, 34); return !!q && q[1] > 7.7 && q[0] > 784 && q[0] < 862; };

export function frente(K) {
  const { O, M, A, D, Bp, Bl, Bc, Bv, Bg, Bgv, Bs, Bm, Bj, Bz, Bk, Br, gS } = K, R = rnd(515), DS = THREE.DoubleSide;
  { const pv = CIRC.ajeno; CIRC.ajeno = (x, y) => (pv && pv(x, y)) || mio(x, y); }
  /* deco: muebles, matas y gente de afuera (no estorban al caminar); Bi: interiores de los restaurantes, con luz propia */
  M.deco = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: DS }); M.fijo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: DS }); M.rest = new THREE.MeshBasicMaterial({ vertexColors: true, side: DS });
  const Bd = O.buf(M.deco), Bf = O.buf(M.fijo), Bi = O.buf(M.rest, false), pt = FS.pt, X = (a, b, z) => P3(FS, a, b, z);
  const baranda = (s0, e0, s1, e1, z) => { Bg.quad(X(s0, e0, z + .06), X(s1, e1, z + .06), X(s1, e1, z + 1), X(s0, e0, z + 1)); beam(O.parts, X(s0, e0, z + 1.04), X(s1, e1, z + 1.04), .05, .05, M.acero, false); const L = Math.hypot(s1 - s0, e1 - e0), n = Math.max(1, Math.round(L / 1.6)); for (let k = 0; k <= n; k++) { const t = k / n; cyl(O.parts, pt(s0 + (s1 - s0) * t, e0 + (e1 - e0) * t), z, .02, .02, 1.04, M.acero, 5, false); } };

  /* ── un ala: zócalo con la terraza, restaurante abierto y marquesina ── */
  const ala = (s0, s1, puertas, pared, silla) => {
    const zb = Math.min(gS(s0, .5), gS(s1, .5), gS((s0 + s1) / 2, .5)) - 1, zc = ZT + 3.6, L = s1 - s0;
    caj(Bs, FS, s0, s1, -10, 0, zb, ZT, BEI, 1, 1.2);
    /* el salón: fondo, costados, piso de madera, cielo raso, barra con estantes y lámparas */
    cajL(Bi, FS, s0 + .2, s1 - .2, -9.95, -9.85, ZT, zc, pared, 0); for (const s of [s0 + .2, s1 - .35]) cajL(Bi, FS, s, s + .15, -9.9, -4.6, ZT, zc, pared, 0); plano(Bi, FS, s0 + .2, s1 - .2, -9.9, -4.5, ZT + .015, NOGAL); plano(Bi, FS, s0 + .2, s1 - .2, -9.9, -4.5, zc - .02, C('#2a2624'));
    { const a = s0 + L * .3, b = s0 + L * .7; cajL(Bi, FS, a, b, -8.5, -7.9, ZT, ZT + 1.1, MIEL); cajL(Bi, FS, a - .05, b + .05, -8.55, -7.82, ZT + 1.1, ZT + 1.16, NEGRO); for (const z of [1.3, 1.85, 2.4]) { cajL(Bi, FS, a, b, -9.85, -9.6, ZT + z, ZT + z + .05, NOGAL); for (let s = a + .1; s < b - .1; s += .16) { const h = .16 + R() * .2, q = R(); cajL(Bi, FS, s, s + .09, -9.78, -9.68, ZT + z + .05, ZT + z + .05 + h, q < .3 ? C('#3f6b3a') : q < .55 ? C('#8a4a1f') : q < .8 ? C('#d8c9a0') : C('#b0392c')); } } for (const s of [a + .8, (a + b) / 2, b - .8]) gente(Bi, pt(s, -9.1), ZT, -1.69, (s * 13) | 0); }
    for (let s = s0 + 1.6; s < s1 - 1; s += 2.6) for (const e of [-6.4]) { if (puertas.some(p => Math.abs(s - p) < 1.5)) continue; mesa(Bi, pt(s, e), ZT, R() * 3, MIEL, silla, 4, R() < .5); prisma(Bi, pt(s, e), ZT + 2.3, ZT + 2.55, .24, .06, 8, C('#e8b45a')); prisma(Bi, pt(s, e), ZT + 2.55, zc, .01, .01, 3, NEGRO, false); plano(Bi, FS, s - .13, s + .13, e - .13, e + .13, ZT + 2.31, [1.6, 1.35, .9]); if (R() < .6) gente(Bi, pt(s + .72, e), ZT, R() * 6, (R() * 90) | 0, true); }
    /* la vidriera, con sus parales y las puertas abiertas */
    { const cor = [s0 + .1]; for (const p of puertas) cor.push(p - 1.1, p + 1.1); cor.push(s1 - .1); for (let k = 0; k < cor.length; k += 2) { const a = cor[k], b = cor[k + 1], n = Math.max(1, Math.round((b - a) / 2)); pano(Bg, FS, a, b, -4.5, ZT, zc); for (let i = 0; i <= n; i++) caj(Bk, FS, a + (b - a) * i / n - .035, a + (b - a) * i / n + .035, -4.54, -4.46, ZT, zc, null, 0); caj(Bk, FS, a, b, -4.54, -4.46, ZT, ZT + .1, null, 1); } for (const p of puertas) caj(Bk, FS, p - 1.1, p + 1.1, -4.54, -4.46, ZT + 2.5, ZT + 2.6, null, 2); caj(Bl, FS, s0, s1, -4.7, -4.35, zc - .02, ZT + 4.4, BLA, 0); }
    for (const s of [s0, s1 - .12]) caj(Bl, FS, s, s + .12, -10, -4.5, ZT, ZT + 4.6, GRC, 0);
    /* la marquesina: canto de madera, vientre blanco con luces, columnas blancas en V */
    caj(Bm, FS, s0, s1, -4.6, .55, zc + .1, ZT + 4.7, null, 1, 1.2); caj(Bl, FS, s0 + .06, s1 - .06, -4.6, .48, zc, zc + .1, BLA, 2);
    for (let s = s0 + 1.5; s < s1; s += 3) cyl(O.parts, pt(s, -2.1), zc - .035, .11, .11, .03, O.M.luz, 8, false);
    const nc = Math.round(L / 6.2); for (let k = 0; k < nc; k++) { const s = s0 + L * (k + .5) / nc; for (const g of [-1, 1]) beam(O.parts, X(s, -.55, ZT + 1.6), X(s + g * 1.15, -.55, zc), .13, .13, M.blan); beam(O.parts, X(s, -.55, ZT), X(s, -.55, ZT + 1.65), .17, .17, M.blan); }
    /* mesas de la terraza y baranda; al pie, la jardinera */
    for (let s = s0 + 1.5; s < s1 - .9; s += 2.3) for (const e of [-1.45, -3.3]) { if (e < -2 && puertas.some(p => Math.abs(s - p) < 1.7)) continue; const a = R() * 3; mesa(Bd, pt(s, e), ZT, a, e < -2 ? MIEL : C('#e9e4d8'), silla, 4, e < -2); for (let k = 0; k < 4; k++) if (R() < .3) { const g = a + k * 1.5708; gente(Bd, [pt(s, e)[0] + Math.cos(g) * .72, pt(s, e)[1] + Math.sin(g) * .72], ZT, g + Math.PI, (R() * 90) | 0, true); } }
    baranda(s0 + .1, -.12, s1 - .1, -.12, ZT);
    { const N = Math.max(1, Math.round(L / 8)); for (let k = 0; k < N; k++) { const a = s0 + .4 + (L - .8) * k / N, b = s0 + .4 + (L - .8) * (k + 1) / N, za = gS(a, 1), zc2 = gS(b, 1), zj = Math.max(za, zc2) + .48; caj(Bs, FS, a, b, 0, 1.35, Math.min(za, zc2) - .8, zj, BEI, 0, 1.2); plano(Bf, FS, a, b, .12, 1.25, zj - .06, C('#4a3828')); for (const [u, v, c] of [[0, .12, 0], [1.25, 1.35, 0]]) caj(Bs, FS, a, b, u, v, zj - .05, zj + .04, GRIS, 1, 1.2);
      for (const e of [.35, .7]) Bz.quad(X(a, e, zj - .06), X(b, e, zj - .06), X(b, e, zj + 1.35), X(a, e, zj + 1.35), [e, 0, e + (b - a) / 1.6, 0, e + (b - a) / 1.6, 1, e, 1]);
      for (let s = a + .15; s < b; s += .3) { const q = pt(s + R() * .2, 1.05 + R() * .12); prisma(Bd, q, zj - .06, zj + .1 + R() * .12, .16, .05, 5, R() < .55 ? C('#8a2f3f') : R() < .5 ? C('#c9546a') : VERDE); } } }
  };
  ala(0, SA, [8, 24.5], C('#7a4632'), C('#3a2c22')); ala(SB, SE, [55.4], C('#d9c7a4'), C('#7c5233'));

  /* los nombres sobre la madera de la marquesina */
  pon(D, A, FS, 'coco', 17, ZT + 3.8, .58, 7.4); pon(D, A, FS, 'bbc', 27.6, ZT + 3.76, .58, 2.7); pon(D, A, FS, 'crepes', SB + 7.2, ZT + 3.82, .58, 7.6);

  /* ── ala occidental, arriba: cuerpo gris oscuro de H&M, el muro hundido, y la caja enmarcada de la terraza alta ── */
  caj(Bp, FS, -.15, 11.5, -10.1, -1.9, ZT + 4.65, ZP, GRO, 2, 4.8); pon(D, A, FS, 'hm', 5.7, ZT + 6.3, -1.84, 4.2);
  caj(Bl, FS, 11.5, SA, -10, -3.2, ZT + 4.65, Z3 - 1, GRM, 0); pano(Bc, FS, 13, SA - 1.4, -3.14, Z2 + .3, Z3 - 1.3, null, 6, 2 * HP, ZT);
  { const a = 11.5, b = SA - .6, e = -.9, z0 = Z3 - 1.05, z1 = ZP + .1; caj(Bl, FS, a, b, -10, e, z0, Z3, GRC, 2); caj(Bl, FS, a, b, -10, e, z1 - 1, z1, GRC, 2); for (const s of [a, b - .75]) caj(Bl, FS, s, s + .75, -10, e, Z3, z1 - 1, GRC, 0);
    cajL(Bi, FS, a + .75, b - .75, -9.9, -9.8, Z3, z1 - 1, C('#4a3d35'), 0); plano(Bi, FS, a + .75, b - .75, -9.9, e - .1, z1 - 1.02, C('#6b4a30')); plano(Bi, FS, a + .75, b - .75, -9.9, e - .1, Z3 + .015, C('#8b8378')); baranda(a + .75, e - .1, b - .75, e - .1, Z3);
    for (let s = a + 2.4; s < b - 1.5; s += 2.7) for (const u of [-2.6, -5.4]) { const g = R() * 3; mesa(Bi, pt(s, u), Z3, g, MIEL, C('#33363a'), 4); prisma(Bi, pt(s, u), Z3 + 2.6, Z3 + 2.8, .2, .05, 7, [1.5, 1.2, .75]); if (R() < .6) gente(Bi, [pt(s, u)[0] + Math.cos(g) * .72, pt(s, u)[1] + Math.sin(g) * .72], Z3, g + Math.PI, (R() * 90) | 0, true); } }

  /* ── ala oriental, arriba: muro claro con la ventana de Arturo Calle; encima, el cielo raso rojo plegado, su terraza y el rótulo ── */
  caj(Bl, FS, SB, SE, -10, -2.5, ZT + 4.65, Z3, BLA, 2); pano(Bc, FS, SB + 1.4, SE - 5.5, -2.44, Z2 + .3, Z2 + 3.7, null, 6, 2 * HP, ZT); pon(D, A, FS, 'arturo', SB + 5.2, Z2 + 4.1, -2.44, 6.4); pon(D, A, FS, 'ac', SE - 2.9, Z2 + .7, -2.44, 3.4);
  caj(Bl, FS, SB, SE, -10, -8, Z3, ZR, GRC, 0); pano(Bc, FS, SB + .3, SE - .3, -7.94, Z3, ZR - .7, null, 6, 2 * HP, ZT); baranda(SB + .1, -2.62, SE - .1, -2.62, Z3);
  for (let s = SB + 1.6; s < SE - 1; s += 2.5) for (const e of [-4, -6.2]) { const g = R() * 3; mesa(Bd, pt(s, e), Z3, g, CREMA, C('#a33a2e'), 4); if (R() < .5) gente(Bd, [pt(s, e)[0] + Math.cos(g) * .72, pt(s, e)[1] + Math.sin(g) * .72], Z3, g + Math.PI, (R() * 90) | 0, true); }
  for (let s = SB; s < SE - .1; s += 2.4) { const b = Math.min(SE, s + 2.4), m = (s + b) / 2; Br.quad(X(s, -8, ZR - .5), X(m, -8, ZR - 1.4), X(m, -2.3, ZR - 1.4), X(s, -2.3, ZR - .5)); Br.quad(X(m, -8, ZR - 1.4), X(b, -8, ZR - .5), X(b, -2.3, ZR - .5), X(m, -2.3, ZR - 1.4)); cyl(O.parts, pt(m, -5), ZR - 2.5, .26, .26, .2, O.M.luz, 10, false); }
  Bv.quad(X(SB, -2.3, ZR - .2), X(SE + .1, -2.3, ZR - .2), X(SE + .1, -8, ZR - .2), X(SB, -8, ZR - .2), [0, 0, 3, 0, 3, 1.5, 0, 1.5]);
  caj(Bp, FS, SB, SE + .1, -2.3, -1.6, ZR - 1.3, ZP + .2, GRO, 1, 4.8); pon(D, A, FS, 'logo', SB + 2.1, ZR - 1.1, -1.55, 1.9); pon(D, A, FS, 'marca', SB + 8.3, ZR - .78, -1.55, 8.4);

  /* ── el portal ── */
  { const zp = gS((SA + SB) / 2, 1.2) + .12, n = Math.max(2, Math.round((ZT - zp) / .165)), hu = .33, eT = .5 - n * hu;
    escalera(Bl, FS, SA + .15, SB - .15, .5, zp, ZT, n, hu, C('#77777a')); for (let i = 0; i < n; i++) { const z = zp + (i + 1) * (ZT - zp) / n; plano(Bf, FS, SA + .15, SB - .15, .5 - i * hu - .07, .5 - i * hu + .005, z + .006, C('#4a4a4d')); }
    caj(Bl, FS, SA, SB, -10, eT, zp - 1.5, ZT, REL, 1); for (const s of [SA + .02, SB - .27]) caj(Bs, FS, s, s + .25, eT, .75, zp - 1, ZT + .12, BEI, 1, 1.2);
    for (const s of [SA + .45, SA + 5.3, SB - 5.3, SB - .45]) { beam(O.parts, X(s, .5, zp + .95), X(s, eT, ZT + .95), .05, .05, M.acero, false); beam(O.parts, X(s, eT, ZT + .95), X(s, eT - .9, ZT + .95), .05, .05, M.acero, false); for (const [e, z] of [[.45, zp], [eT, ZT], [eT - .9, ZT]]) cyl(O.parts, pt(s, e), z, .025, .025, .95, M.acero, 6, false); }
    /* el muro claro con sus dos vanos y el marco antracita del grande */
    caj(Bl, FS, SA, PA, -10, EP, ZT, ZP + .3, GRC, 1); caj(Bl, FS, PB, SB, -10, EP, ZT, ZP + .3, GRC, 1); caj(Bl, FS, PA, PB, -10, EP, ZM, Z3, GRC, 2); caj(Bl, FS, PA, PB, -10, EP, ZR - 1.2, ZP + .3, GRC, 2);
    caj(Bp, FS, PA - .75, PA + .05, -9.9, EP + .7, ZT, ZM + .1, ANT, 0, 4.8); caj(Bp, FS, PB - .05, PB + .75, -9.9, EP + .7, ZT, ZM + .1, ANT, 0, 4.8); caj(Bp, FS, PA - .75, PB + .75, -9.9, EP + .7, ZM - .75, ZM + .1, ANT, 2, 4.8);
    Bm.quad(X(PA, EP + .7, ZM - .77), X(PB, EP + .7, ZM - .77), X(PB, -9.9, ZM - .77), X(PA, -9.9, ZM - .77), [0, 0, 8, 0, 8, 3.8, 0, 3.8]); for (let s = PA + 1.4; s < PB; s += 1.7) cyl(O.parts, pt(s, -7.6), ZM - .82, .13, .13, .04, O.M.luz, 8, false);
    /* jardines de las jambas: el paño y las matas que se descuelgan */
    for (const [s, g] of [[PA + .06, 1], [PB - .06, -1]]) { const J = g > 0 ? lado(pt(s, EP + .4), pt(s, -9.6)) : lado(pt(s, -9.6), pt(s, EP + .4)); pano(Bj, J, 0, J.L, .03, ZT + .35, ZM - .8, null, 3); for (let k = 0; k < 190; k++) { const u = R() * J.L, z = ZT + .5 + R() * (ZM - ZT - 1.5), r = .12 + R() * .2, q = J.pt(u, .06), w = J.pt(u + (R() - .5) * .3, .12 + r); Bd.tri([...J.pt(u - .1, .05), z + .1], [...J.pt(u + .1, .05), z + .1], [w[0], w[1], z - r * 1.3], null, [VERDE, C('#6f9f3f'), C('#2f6a34'), C('#8fb35a')][(R() * 4) | 0]); if (R() < .1) prisma(Bd, q, z, z + .08, .09, .05, 5, C('#b0436a')); } caj(Bs, FS, g > 0 ? s : s - .5, g > 0 ? s + .5 : s, -9.6, EP + .4, ZT, ZT + .42, GRO, 1, 1.2); }
    /* el cerramiento de vidrio: puertas automáticas abiertas, montantes y la viga del segundo piso */
    { const e = -9.9, a = PA, b = PB, p0 = 39.4, p1 = 43.6; for (const [s0, s1, z0, z1] of [[a, p0 - 1.6, ZT, ZT + 2.7], [p1 + 1.6, b, ZT, ZT + 2.7], [a, b, ZT + 2.7, ZM - .8]]) pano(Bg, FS, s0, s1, e, z0, z1); for (const s of [p0 - .85, p1 + .85]) pano(Bg, FS, s - .85, s + .85, e + .12, ZT, ZT + 2.6);
      for (let k = 0; k <= 6; k++) { const s = a + (b - a) * k / 6; caj(Bk, FS, s - .04, s + .04, e - .06, e + .06, ZT + 2.7, ZM - .8, null, 0); } for (const s of [a + .04, p0 - 1.7, p0, p1, p1 + 1.7, b - .04]) caj(Bk, FS, s - .04, s + .04, e - .05, e + .16, ZT, ZT + 2.7, null, 0); caj(Bk, FS, a, b, e - .1, e + .22, ZT + 2.62, ZT + 2.86, null, 2); caj(Bk, FS, a, b, e - .06, e + .06, ZT + 5.2, ZT + 5.32, null, 2); plano(Bf, FS, p0, p1, e - .9, e + 1.5, ZT + .012, C('#3a3a3c')); }
    /* el disco del centro comercial, en bandera junto al marco */
    { const s = PA - .9, z = ZT + 6.2; cyl(O.parts, pt(s, EP + 1.4), z + 1.02, .03, .03, .06, M.negro, 6, false); beam(O.parts, X(s - .2, EP, z + 1.05), X(s - .2, EP + 1.4, z + 1.05), .08, .08, M.negro, false); caj(Bk, FS, s - 1, s + .8, EP + .9, EP + 1.0, z + .95, z + 1.1, null, 2); pon(D, A, FS, 'logo', s - .1, z, EP + 1.04, 2.1); }
    /* el tercer piso: terraza bajo vigas y vidrio verde */
    { const zt = ZR - 1.25; plano(Bi, FS, PA, PB, -10, EP, Z3 + .015, C('#9a938a')); cajL(Bi, FS, PA, PB, -9.95, -9.85, Z3, zt, C('#6d6a63'), 0); pano(Bc, FS, PA + .6, PB - .6, -9.8, Z3, Z3 + 3, null, 6, 2 * HP, ZT); Bgv.quad(X(PA, EP, zt), X(PB, EP, zt), X(PB, -9.9, zt), X(PA, -9.9, zt)); plano(Bi, FS, PA, PB, -9.9, EP, zt + .03, C('#a9d6a4')); for (let s = PA + .5; s < PB; s += 1.05) caj(Bl, FS, s - .06, s + .06, -9.9, EP - .05, zt - .42, zt, C('#a9ab8c'), 2); baranda(PA, EP + .1, PB, EP + .1, Z3);
      for (const s of [38.5, 41.5, 44.5]) { mesa(Bi, pt(s, -7.7), Z3, s, MIEL, C('#33363a'), 4); gente(Bi, pt(s + .72, -7.7), Z3, 3, (s * 3) | 0, true); } }
    /* la gente que entra, sale y espera en las gradas */
    for (const [s, e, h] of [[38.2, -4.4, -1.6], [39, -4.1, 0], [40.8, -6.2, 1.5], [42.1, -7.9, 1.4], [43.4, -3.4, -1.3], [44.6, -5.2, 2.8], [45.2, -5.5, -.4], [47.2, -3.8, -1.7]]) gente(Bd, pt(s, e), ZT, h, (s * 7) | 0); for (const [s, i] of [[34.1, 4], [35, 5], [36.4, 3]]) { const z = zp + (i + 1) * (ZT - zp) / n; gente(Bd, pt(s, .5 - (i + .6) * hu), z - .05 - .4 + .4, -1.69, (s * 9) | 0, true); } }

  /* ── los dos extremos: escalinata ancha al occidente; al oriente, rampa con pasamanos entre jardines ── */
  { const q = gS(-2.4, 1) + .1, n = Math.max(1, Math.round((ZT - q) / .16)); escalera(Bl, FS, -4.4, 0, .9, q, ZT, n, .34, C('#b4b1a8')); caj(Bl, FS, -4.4, 0, -6.5, .9 - n * .34, q - 1.5, ZT, C('#b4b1a8'), 1); caj(Bs, FS, -4.75, -4.4, -6.5, 1, q - 1.5, ZT + .35, BEI, 1, 1.2); for (const s of [-4.3, -2.2]) { beam(O.parts, X(s, .8, q + .92), X(s, .9 - n * .34, ZT + .92), .05, .05, M.acero, false); cyl(O.parts, pt(s, .8), q, .025, .025, .92, M.acero, 6, false); cyl(O.parts, pt(s, .9 - n * .34), ZT, .025, .025, .92, M.acero, 6, false); }
    pon(D, A, lado(pt(0, -10), pt(0, -4.5)), 'hm', 3, ZT + 1.2, .06, 2.6); }
  { const a = SE - .06, b = SE + 7, zb = gS(b, -2.6) + .1, q = (s, e) => X(s, e, ZT + (zb - ZT) * (s - a) / (b - a)); Bl.quad(q(a, -1.8), q(b, -1.8), q(b, -4), q(a, -4), [0, 0, 2.4, 0, 2.4, .8, 0, .8], C('#b4b1a8')); for (const e of [-1.8, -4]) { const g = -4 === e ? -.18 : .18; Bs.quad(X(a, e, zb - 1.6), X(b, e, zb - 1.6), q(b, e), q(a, e), [0, 0, 6, 0, 6, 1.4, 0, 1.4], BEI); for (const h of [.5, .92]) beam(O.parts, [...pt(a, e + g * .3), ZT + h], [...pt(b, e + g * .3), zb + h], .045, .045, M.acero, false); for (let s = a; s <= b + .01; s += 1.4) cyl(O.parts, pt(s, e + g * .3), ZT + (zb - ZT) * (s - a) / 7 - .05, .022, .022, .98, M.acero, 5, false); } }
  { const F = lado(FP[18], FP[19]); pon(D, A, F, 'panel', F.L / 2, ZT + 1.2, .06, 3.3); const z = gS(68.4, 1.2); caj(Bl, FS, 64.1, 72.7, .9, 1.5, z - .8, z + .35, GRM, 1); pon(D, A, FS, 'soy', 68.4, z + .35, 1.2, 8.2); }

  /* ── el andén: árboles, alcorques, bancas, bolardos, canecas y ventas ── */
  const zA = (s, e) => { const p = pt(s, e); return suelo(p[0], p[1]) + .32; };
  for (const [s, e, h, es] of [[7.5, 5.5, 11, 'saman'], [21.5, 5.3, 11, 'urapan'], [32.4, 5.1, 12.5, 'saman'], [49.6, 5.2, 10.5, 'gualanday'], [55.2, 5.3, 12, 'urapan'], [61.4, 5.2, 12.5, 'acacia'], [68.2, 5.2, 11, 'urapan']]) { const p = pt(s, e); arbol(p[0], p[1], h, es, { z: suelo(p[0], p[1]) + .26 }); }
  for (const [s, e] of [[14, 2.1], [18.5, 2.1], [27.5, 2.1], [52.6, 2.1], [58.4, 2.1]]) { const z = zA(s, e); caj(Bf, FS, s - .9, s + .9, e - .22, e + .22, z + .4, z + .47, NOGAL, 2); for (const u of [-.7, .7]) caj(Bf, FS, s + u - .06, s + u + .06, e - .2, e + .2, z - .1, z + .4, GRIS, 0); if (R() < .7) gente(Bd, pt(s + .4, e), z, -1.69, (R() * 90) | 0, true); }
  for (const s of [3.2, 11.8, 37, 47.6, 64]) { const p = pt(s, 4.3), z = zA(s, 4.3); prisma(Bf, p, z, z + .8, .19, .22, 9, C('#2c4a36')); prisma(Bf, p, z + .8, z + .86, .24, .2, 9, NEGRO); }
  /* el puesto de la sombrilla de colores (como en la foto) y dos más */
  const COL = ['#c8372d', '#2f6fb8', '#e7b22c', '#2f8a4c', '#f0ede4'].map(C);
  for (const [s, e, k] of [[29.6, 3.7, 0], [47.8, 3.4, 2], [66, 3.6, 4]]) { const z = zA(s, e), p = pt(s, e); caj(Bf, FS, s - .55, s + .55, e - .3, e + .3, z + .32, z + .95, k ? C('#d9d6cc') : C('#9fa3a6'), 2); caj(Bf, FS, s - .5, s + .5, e - .26, e + .26, z + .95, z + 1.4, C('#cfe3e6'), 1); for (let i = 0; i < 9; i++) caj(Bd, FS, s - .5 + i * .11, s - .42 + i * .11, e + .27, e + .31, z + 1, z + 1.12 + (i % 3) * .08, COL[i % 5], 1); for (const u of [-.42, .42]) prisma(Bf, pt(s + u, e), z, z + .32, .03, .03, 4, NEGRO, false); prisma(Bd, p, z + 1.4, z + 2.35, .022, .022, 4, NEGRO, false);
    for (let i = 0; i < 8; i++) { const a = i * .7854, b = a + .7854, r = 1.15; Bd.tri([p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, z + 2.1], [p[0] + Math.cos(b) * r, p[1] + Math.sin(b) * r, z + 2.1], [p[0], p[1], z + 2.55], null, COL[k === 4 ? (i & 1 ? 4 : 0) : (i + k) % 4]); } gente(Bd, pt(s - .9, e - .1), z, -1.2, k * 3 + 2); }
  for (const [s, e, h] of [[5, 2.6, 0], [5.7, 2.8, .1], [16.4, 3, 3], [24, 2.7, .1], [34.8, 2.2, 3.1], [41, 2.4, 1.5], [42, 2.7, 1.4], [54, 3, 0], [60.4, 2.8, 3.1], [61.2, 2.7, 3.1]]) gente(Bd, pt(s, e), zA(s, e), h, (s * 11 + 3) | 0);
  /* el triángulo de la esquina: seto recortado y matas de color */
  for (let s = 63.6; s < 72.6; s += .42) for (const [e, c, h] of [[-.3, C('#8fae3a'), .62], [-.75, C('#7fa034'), .7]]) { const p = pt(s + R() * .1, e), z = suelo(p[0], p[1]); prisma(Bd, p, z, z + h, .34, .28, 6, c); }
  for (let k = 0; k < 60; k++) { const s = 63.4 + R() * 6, e = -4.9 - R() * 4.2, p = pt(s, e), z = suelo(p[0], p[1]); prisma(Bd, p, z, z + .35 + R() * .5, .3, .08, 5, [VERDE, C('#a8324a'), C('#d9b13a'), C('#5f9440')][(R() * 4) | 0]); }
}
