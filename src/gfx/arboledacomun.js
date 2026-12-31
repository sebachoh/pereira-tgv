/* Parque Arboleda: lo que comparten la caja del edificio (arboleda.js), su frente a la avenida (arboledafrente.js) y el interior
   (arboledadentro.js): la planta, las cotas, los colores y las piezas de geometría. */
import * as THREE from 'three';
import { lado } from './coomnes.js';

/* la planta (antihoraria): 0-2 costado occidental de la caja alta, 8-9 muro de la calle 6, 11-17 frente a la avenida
   (12-16 es el retranqueo del portal), 19-33 calle 5, 33-35 saliente nororiental y 35-0 carrera 12 Bis */
export const FP = [[4026.9, 2842.2], [4021.8, 2829.7], [4018.9, 2803.7], [4043.8, 2801.2], [4043.1, 2793.5], [4054.6, 2791.8], [4052.8, 2773.9], [4057.8, 2773.1], [4056.2, 2760.9], [4049.2, 2693.6], [4051.1, 2693.3], [4050.2, 2683.6],
  [4082.7, 2679.6], [4083.9, 2689.5], [4091.5, 2688.5], [4099.5, 2687.7], [4098.0, 2678.0], [4112.3, 2676.2], [4113.8, 2686.1], [4117.9, 2685.9], [4118.0, 2698.1], [4119.4, 2698.0], [4120.6, 2714.3], [4121.9, 2714.1],
  [4122.6, 2723.3], [4122.6, 2741.3], [4121.5, 2741.7], [4120.2, 2757.7], [4119.7, 2772.5], [4119.9, 2791.6], [4120.0, 2798.4], [4117.8, 2826.5], [4116.8, 2826.7], [4117.7, 2837.6], [4099.9, 2839.5], [4099.3, 2834.6]];
export const CAJA_O = [FP[0], FP[1], FP[2], FP[3], FP[4], FP[5], [4075.5, 2791.7], [4080.2, 2836.6]];              /* la caja alta del cuerpo norte */
export const LOSA = [[4052.2, 2722.5], [4122.3, 2714.2], [4122.6, 2741.5], [4054.9, 2748.7]];                       /* la losa de oficinas */
export const SOLAR = [[4029.5, 2806.5], [4073.5, 2802], [4077, 2832.6], [4032.5, 2837.2]], MEC = [[4059, 2752], [4079, 2749.8], [4081.5, 2789.5], [4058.5, 2790]];
/* cotas: terraza de la avenida (nueve peldaños sobre el andén, como en Street View), pisos comerciales de 5,7 m, cubierta y antepecho; cubiertas de la caja alta y de la losa */
export const ZT = 1450.9, HP = 5.7, Z2 = ZT + HP, Z3 = Z2 + HP, ZR = Z3 + HP, ZP = ZR + .9, ZC = 1485.2, ZL = 1492;
/* el frente: s a lo largo (de occidente a oriente), e > 0 hacia la avenida. SA-SB: el portal; SE: fin del ala oriental */
export const FS = lado(FP[11], FP[17]), SA = 32.75, SB = 48.13, SE = 62.5;
/* colores de los paños (los vértices van en lineal: se convierten desde el tono que se ve) */
export const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const ANT = C('#34363a'), GRO = C('#585a5e'), GRM = C('#a3a5a7'), GRC = C('#d3d3ce'), BLA = C('#f2f2ed'), OXI = C('#9f988c'), BEI = C('#cbbca2'), PIE = C('#48484b'), REL = C('#8e8e8b'), MAQ = C('#54575a'), FOSO = C('#3b3c3f');
/* ───────── geometría ───────── */
export const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
/* paño vertical sobre la línea e del marco (mira hacia fuera); la textura da una vuelta cada tu × tv metros, contando la altura desde zo */
export function pano(B, F, s0, s1, e, z0, z1, col, tu, tv, zo) { const u = tu || 3, v = tv || u, o = zo || 0; B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / u, (z0 - o) / v, s1 / u, (z0 - o) / v, s1 / u, (z1 - o) / v, s0 / u, (z1 - o) / v], col); }
/* caja en el marco: de s0 a s1 a lo largo, de e0 a e1 hacia fuera y de z0 a z1. tapas: 0 ninguna, 1 la de arriba, 2 las dos */
export function caj(B, F, s0, s1, e0, e1, z0, z1, col, tapas, t) {
  const k = t || 3, p = (s, e, z) => P3(F, s, e, z), uv = (a, b) => [0, 0, a / k, 0, a / k, b / k, 0, b / k], w = s1 - s0, d = e1 - e0, h = z1 - z0;
  B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), uv(w, h), col); B.quad(p(s1, e0, z0), p(s0, e0, z0), p(s0, e0, z1), p(s1, e0, z1), uv(w, h), col);
  B.quad(p(s1, e1, z0), p(s1, e0, z0), p(s1, e0, z1), p(s1, e1, z1), uv(d, h), col); B.quad(p(s0, e0, z0), p(s0, e1, z0), p(s0, e1, z1), p(s0, e0, z1), uv(d, h), col);
  if (tapas !== 0) B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), uv(w, d), col);
  if (tapas === 2) B.quad(p(s0, e0, z0), p(s1, e0, z0), p(s1, e1, z0), p(s0, e1, z0), uv(w, d), col);
}
/* escalera de n peldaños que sube hacia dentro (e decreciente) desde el pie (eP, zP) hasta zT */
export function escalera(B, F, s0, s1, eP, zP, zT, n, hu, col) { const dz = (zT - zP) / n; for (let i = 0; i < n; i++) caj(B, F, s0, s1, eP - (i + 1) * hu, eP - i * hu, zP - 1.2, zP + (i + 1) * dz, col, 1); }
/* una calca centrada en sc sobre la línea e, apoyada en z0 (w: ancho, si no es el suyo); «ponV» la pone de pie, leída de abajo arriba */
export function pon(B, A, F, k, sc, z0, e, w) { const m = A.m[k], a = w || m[0], h = m[1] * a / m[0]; B.quad(P3(F, sc - a / 2, e, z0), P3(F, sc + a / 2, e, z0), P3(F, sc + a / 2, e, z0 + h), P3(F, sc - a / 2, e, z0 + h), A.uv(k)); }
export function ponV(B, A, F, k, sc, z0, e, alto) { const m = A.m[k], a = m[1] * alto / m[0], r = A.R[k]; B.quad(P3(F, sc - a / 2, e, z0), P3(F, sc + a / 2, e, z0), P3(F, sc + a / 2, e, z0 + alto), P3(F, sc - a / 2, e, z0 + alto), [r[0], r[3], r[0], r[1], r[2], r[1], r[2], r[3]]); }

/* Los interiores van con luz propia (material básico): cada cara de una caja lleva su sombra puesta, como si estuviera horneada.
   Así no les entra el sol por el techo ni se apagan de noche. */
const tono = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export function cajL(B, F, s0, s1, e0, e1, z0, z1, col, tapas) {
  const p = (s, e, z) => P3(F, s, e, z), c = col, a = tono(c, .92), b = tono(c, .74);
  B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), null, a); B.quad(p(s1, e0, z0), p(s0, e0, z0), p(s0, e0, z1), p(s1, e0, z1), null, a);
  B.quad(p(s1, e1, z0), p(s1, e0, z0), p(s1, e0, z1), p(s1, e1, z1), null, b); B.quad(p(s0, e0, z0), p(s0, e1, z0), p(s0, e1, z1), p(s0, e0, z1), null, b);
  if (tapas !== 0) B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), null, c);
  if (tapas === 2) B.quad(p(s0, e0, z0), p(s1, e0, z0), p(s1, e1, z0), p(s0, e1, z0), null, tono(c, .62));
}
/* plano horizontal; tu: metros por vuelta de la textura */
export function plano(B, F, s0, s1, e0, e1, z, col, tu) { const t = tu || 1; B.quad(P3(F, s0, e1, z), P3(F, s1, e1, z), P3(F, s1, e0, z), P3(F, s0, e0, z), [s0 / t, -e1 / t, s1 / t, -e1 / t, s1 / t, -e0 / t, s0 / t, -e0 / t], col); }
/* prisma vertical de n caras (troncos, cabezas, materas): r0 abajo, r1 arriba */
export function prisma(B, p, z0, z1, r0, r1, n, col, tapa) { const q = (k, r, z) => { const a = k / n * 6.2832; return [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, z]; };
  for (let k = 0; k < n; k++) { const c = tono(col, .8 + .2 * Math.cos(k / n * 6.2832 + .8)); B.quad(q(k, r0, z0), q(k + 1, r0, z0), q(k + 1, r1, z1), q(k, r1, z1), null, c); if (tapa !== false && r1 > .01) B.tri([p[0], p[1], z1], q(k, r1, z1), q(k + 1, r1, z1), null, col); } }
/* gente quieta: h, rumbo hacia donde mira (radianes, 0 = oriente); sentada o de pie */
const PIEL = ['#c98f6b', '#a8704c', '#e0b08c', '#7d5236'].map(C), PELO = ['#1d1613', '#2f211a', '#4a3324', '#6b6560'].map(C), ROPA = ['#c8423a', '#2f5f9a', '#e7e3d8', '#2f3338', '#d9a441', '#4f8a5b', '#8a4f7d', '#e08a8a', '#5f7fae', '#f0f0ec'].map(C), TELA = ['#27324a', '#1f2022', '#4b5d78', '#7a6a55', '#8f8f8c'].map(C);
export function gente(B, p, z, h, k, sienta) {
  const c = Math.cos(h), s = Math.sin(h), F = { pt: (a, b) => [p[0] + c * b - s * a, p[1] + s * b + c * a] }, ro = ROPA[k % 10], pa = TELA[k % 5], pi = PIEL[k % 4], pe = PELO[(k * 3) % 4], y = z + (sienta ? -.4 : 0), alto = .94 + (k * 7 % 5) * .03, q = v => y + v * alto;
  for (const d of [-1, 1]) if (sienta) { cajL(B, F, d * .1 - .07, d * .1 + .07, 0, .46, q(.8), q(.95), pa); cajL(B, F, d * .1 - .06, d * .1 + .06, .36, .48, z + .04, q(.84), pa); cajL(B, F, d * .1 - .05, d * .1 + .05, .36, .6, z, z + .08, PELO[0]); }
    else { const u = d * (k % 3 ? .02 : .12); cajL(B, F, d * .1 - .07, d * .1 + .07, u - .08, u + .08, z + .06, q(.86), pa, 0); cajL(B, F, d * .1 - .05, d * .1 + .05, u - .09, u + .17, z, z + .08, PELO[0]); }
  cajL(B, F, -.19, .19, -.11, .11, q(.84), q(1.18), ro, 0); cajL(B, F, -.22, .22, -.12, .12, q(1.18), q(1.46), ro);
  for (const d of [-1, 1]) { cajL(B, F, d * .27 - .05, d * .27 + .05, -.06, .06, q(1.1), q(1.44), ro); if (sienta || k % 3 === 0) cajL(B, F, d * .24 - .04, d * .24 + .04, -.02, .34, q(1.06), q(1.14), pi, 2); else cajL(B, F, d * .27 - .04, d * .27 + .04, -.05, .05, q(.8), q(1.1), pi, 2); }
  prisma(B, F.pt(0, 0), q(1.46), q(1.54), .055, .055, 6, pi, false); prisma(B, F.pt(0, .01), q(1.52), q(1.66), .075, .105, 7, pi, false); prisma(B, F.pt(0, .01), q(1.66), q(1.74), .105, .085, 7, pi); prisma(B, F.pt(0, -.025), q(1.63), q(1.72), .118, .112, 7, pe, false); prisma(B, F.pt(0, -.02), q(1.72), q(1.79), .112, .05, 7, pe); if (k % 2) cajL(B, F, -.09, .09, -.15, -.07, q(1.4), q(1.7), pe);
}
/* mesa redonda o cuadrada con sus sillas; ang: giro */
export function mesa(B, p, z, ang, col, asiento, n, cuadrada) {
  const c = Math.cos(ang), s = Math.sin(ang), F = { pt: (a, b) => [p[0] + c * a - s * b, p[1] + s * a + c * b] }; prisma(B, p, z, z + .72, .05, .05, 5, C('#2b2c2e'), false); prisma(B, p, z, z + .04, .24, .2, 8, C('#2b2c2e'));
  if (cuadrada) cajL(B, F, -.4, .4, -.4, .4, z + .71, z + .76, col); else prisma(B, p, z + .71, z + .76, .42, .42, 10, col);
  for (let k = 0; k < n; k++) { const a = ang + k * 6.2832 / n, q = [p[0] + Math.cos(a) * .72, p[1] + Math.sin(a) * .72], G = { pt: (u, v) => [q[0] + Math.cos(a) * u - Math.sin(a) * v, q[1] + Math.sin(a) * u + Math.cos(a) * v] };
    cajL(B, G, -.2, .2, -.2, .2, z + .43, z + .48, asiento, 2); cajL(B, G, .17, .21, -.2, .2, z + .48, z + .88, asiento); for (const u of [-.18, .16]) for (const v of [-.18, .16]) cajL(B, G, u, u + .03, v, v + .03, z, z + .43, C('#2b2c2e'), 0); }
}
