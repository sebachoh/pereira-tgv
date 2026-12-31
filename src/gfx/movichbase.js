/* Lo que comparten movich.js (la torre, el testero y la piscina) y movichentrada.js (el frente a la Circunvalar): el marco, las cotas y los paños. */
import * as THREE from 'three';
import { suelo } from './bloques.js';

/* el marco de la torre: u a lo largo de la fachada norte (de occidente a oriente, desde su esquina) y v hacia la avenida */
const O0 = [3154.8, 2929.7], DU = [.99272, -.12058], DV = [.12058, .99272];
export { O0, DU, DV };
export const xy = (u, v) => [O0[0] + DU[0] * u + DV[0] * v, O0[1] + DU[1] * u + DV[1] * v];
export const uvm = (x, y) => { const a = x - O0[0], b = y - O0[1]; return [a * DU[0] + b * DU[1], a * DV[0] + b * DV[1]]; };
export const FU = { pt: xy }, FV = { pt: (s, e) => xy(e, s) };   /* paños a lo largo de u (e = v) y a lo largo de v (e = u) */
export const XY = Q => Q.map(p => xy(p[0], p[1]));
export const g2 = (u, v) => { const p = xy(u, v); return suelo(p[0], p[1]); };

/* cotas: la calzada bajo la marquesina, el vestíbulo (ocho peldaños arriba), el cielo del zócalo volado, el piso y el antepecho de la terraza, y el remate de su vidriera */
export const ZL = 1407.2, ZV = ZL + 1.28, ZS = 1411.3, ZF = 1412.5, ZA = 1413.5, ZW = 1416;
export const VB = 2.1, UE = 60.5, UT = 2.5;   /* vuelo del zócalo sobre la entrada, fin de la fachada norte y coronación del talud */

/* colores de los paños (los vértices van en lineal: se convierten desde el tono que se ve) */
export const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
/* paño vertical sobre la línea e del marco; la textura da una vuelta cada tu × tv metros, contando la altura desde zo */
export function pano(B, F, s0, s1, e, z0, z1, col, tu, tv, zo) { const u = tu || 3, v = tv || u, o = zo === undefined ? 1400 : zo; B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / u, (z0 - o) / v, s1 / u, (z0 - o) / v, s1 / u, (z1 - o) / v, s0 / u, (z1 - o) / v], col); }
/* paño horizontal; abajo: se ve desde abajo */
export function plano(B, u0, u1, v0, v1, z, col, t, abajo) { const k = t || 3, a = P3(FU, u0, v0, z), b = P3(FU, u1, v0, z), c = P3(FU, u1, v1, z), d = P3(FU, u0, v1, z), A = [u0 / k, v0 / k], D = [u1 / k, v1 / k]; if (abajo) B.quad(d, c, b, a, [A[0], D[1], D[0], D[1], D[0], A[1], A[0], A[1]], col); else B.quad(a, b, c, d, [A[0], A[1], D[0], A[1], D[0], D[1], A[0], D[1]], col); }
/* caja en el marco: de s0 a s1, de e0 a e1 y de z0 a z1. tapas: 0 ninguna, 1 la de arriba, 2 las dos */
export function caj(B, F, s0, s1, e0, e1, z0, z1, col, tapas, t) {
  const k = t || 3, p = (s, e, z) => P3(F, s, e, z), uv = (a, b) => [0, 0, a / k, 0, a / k, b / k, 0, b / k], w = s1 - s0, d = e1 - e0, h = z1 - z0;
  B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), uv(w, h), col); B.quad(p(s1, e0, z0), p(s0, e0, z0), p(s0, e0, z1), p(s1, e0, z1), uv(w, h), col);
  B.quad(p(s1, e1, z0), p(s1, e0, z0), p(s1, e0, z1), p(s1, e1, z1), uv(d, h), col); B.quad(p(s0, e0, z0), p(s0, e1, z0), p(s0, e1, z1), p(s0, e0, z1), uv(d, h), col);
  if (tapas !== 0) B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), uv(w, d), col);
  if (tapas === 2) B.quad(p(s0, e0, z0), p(s1, e0, z0), p(s1, e1, z0), p(s0, e1, z0), uv(w, d), col);
}
/* una calca centrada en sc sobre la línea e, apoyada en z0 (w: ancho, si no es el suyo); vuelta: vista desde el otro lado del marco */
export function pon(B, A, F, k, sc, z0, e, w, vuelta) { const m = A.m[k], a = w || m[0], h = m[1] * a / m[0]; B.quad(P3(F, sc - a / 2, e, z0), P3(F, sc + a / 2, e, z0), P3(F, sc + a / 2, e, z0 + h), P3(F, sc - a / 2, e, z0 + h), A.uv(k, vuelta)); }
/* la paralela a una línea, a d metros por su izquierda */
export const paralela = (P, d) => P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; });
