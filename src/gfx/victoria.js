/* Plaza Cívica Ciudad Victoria y su puente peatonal sobre la avenida del Ferrocarril (Pereira).

   Medido sobre la foto aérea y las fotos a pie de calle (2022-2026):
   · La plaza es una terraza plana de adoquín entre las calles 16 y 17: queda por encima del paseo del sur
     (graderías anchas en la esquina de la calle 17, un talud pintado con murales y unos pocos escalones hacia la calle 16)
     y por debajo de la carrera 10 y de la calle 16, de donde se baja a ella por gradas. Astas de bandera al norte,
     mástiles de alumbrado en las esquinas, materas redondas y palmas.
   · El puente es una celosía metálica verde que sale del jardín, cruza la avenida con una pila en el separador
     y llega al talud del sur, donde empieza La Calle del Encuentro. Su acceso del lado de la plaza es una rampa de concreto en V.

   En el mapa el puente venía como tres edificios macizos (uno de 16 m en mitad de la avenida) y la plaza, como una mancha gris
   sobre una ladera de 8 m de desnivel. Aquí se explana el terreno (W.pads), se quitan esos bloques y se construye todo a mano.
   Como el tren pasa justo por donde el puente real toca tierra, la celosía sigue un tramo más, cruza la vía por encima
   de la catenaria y baja por una escalera al lado de La Calle del Encuentro: eso es invención. */
import * as THREE from 'three';
import { clamp, lerp, hash2 } from '../util.js';
import { W, gz, gzRaw } from '../world.js';
import { T } from '../track.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { findBld, tex } from './landmarks.js';
import { orthoPatch } from './ortho.js';

export const VIC = { ready: false, planters: [], masts: [], flags: [] };

/* ───────── medidas ───────── */
const ZP = 1402.6;            /* cota de la explanada */
const BAND = 8.5, NT = 17;    /* gradas de bajada desde las calles altas: ancho de la franja y número de huellas */
/* contorno de la terraza, en sentido antihorario: esquina de las graderías, fin del talud, calle 16 sur, calle 16 norte, calle 17 norte */
const OUT = [[3088.5, 3137], [3135.5, 3127.5], [3147.5, 3130.5], [3162, 3240.5], [3102.5, 3248]];
const TA = .443;              /* parte del frente sur que ocupan las graderías; el resto es el talud del mural */
const RUN = 20 * .42 + 1.8;   /* lo que avanzan las graderías: dos tramos de once contrahuellas y un descanso */
/* adoquín que rodea la terraza, de andén a andén */
const APRON = [[3073.6, 3118.4], [3152.6, 3116.2], [3155.05, 3130], [3157.55, 3150], [3160.55, 3180], [3164.05, 3210], [3167.3, 3241.9], [3150, 3244.55], [3135, 3246.55], [3120, 3248.55], [3105, 3250.55], [3090.6, 3252.5], [3088.95, 3240], [3085.45, 3210], [3081.45, 3180], [3077.45, 3150], [3074.95, 3130]];
/* jardín entre el paseo y la avenida */
const LAWN = [[3082.5, 3100.5], [3086, 3095.3], [3095, 3088], [3105, 3084.3], [3115, 3083.3], [3125, 3084.3], [3135, 3088.3], [3144.5, 3096.3], [3148.6, 3101], [3152.6, 3116.2], [3073.6, 3118.4], [3077, 3108]];
/* puente: arranque de la celosía en el jardín, rumbo, largo hasta el quiebre del sur, descanso de la rampa y pie de la rampa */
const N0 = [3135, 3089.8], UB = [.864, -.505], L1 = 46, KK = [3124.7, 3095.8], FF = [3138.75, 3111.75], ZN = 1404.9, ZK = 1404.2, TP = 28;

const E = OUT.map((a, k) => { const b = OUT[(k + 1) % OUT.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, l, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l, nx: -(b[1] - a[1]) / l, ny: (b[0] - a[0]) / l }; });   /* n: hacia dentro */
const inQ = (Q, x, y) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
const dseg = (x, y, a, b) => { const sx = b[0] - a[0], sy = b[1] - a[1], t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / (sx * sx + sy * sy || 1), 0, 1); return Math.hypot(a[0] + sx * t - x, a[1] + sy * t - y); };
const off = (p, d, s) => [p[0] + d[0] * s, p[1] + d[1] * s];
const at3 = (p, z) => [p[0], p[1], z];
/* distancia hacia dentro del contorno (negativa fuera); din.k: arista más cercana */
const din = (x, y) => { let d = 1e9, bk = 0; for (let k = 0; k < E.length; k++) { const e = E[k], q = (x - e.a[0]) * e.nx + (y - e.a[1]) * e.ny; if (q < d) { d = q; bk = k; } } din.k = bk; return d; };
/* esquina i del contorno metido d metros (d < 0: sacado) y punto de la arista k a esa distancia */
const corner = (i, d) => { const n = OUT.length, a = E[(i + n - 1) % n], b = E[i % n], s = 1 + a.nx * b.nx + a.ny * b.ny, p = OUT[i % n]; return [p[0] + d * (a.nx + b.nx) / s, p[1] + d * (a.ny + b.ny) / s]; };
const ptE = (k, d, t) => { const a = corner(k, d), b = corner(k + 1, d); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
/* cuánto sube la calle sobre la explanada en el punto t de la arista k (0 donde la plaza queda por encima) */
const hCut = (k, t) => { const e = E[k]; return Math.max(0, gzRaw(e.a[0] + e.tx * e.l * t, e.a[1] + e.ty * e.l * t) - ZP); };

/* ───────── terreno: se llama al cargar el mundo, antes de que calles y casas tomen su cota ───────── */
export function padVictoria() {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of OUT) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const hEdge = (k, x, y) => { const e = E[k]; return hCut(k, clamp(((x - e.a[0]) * e.tx + (y - e.a[1]) * e.ty) / e.l, 0, 1)); };
  (W.pads = W.pads || []).push({ x0, y0, x1, y1,
    top: (x, y, z) => { const d = din(x, y); if (d <= 0) return z; return d >= BAND ? ZP : ZP + hEdge(din.k, x, y) * (1 - d / BAND); },
    cut: (x, y, z) => { if (z <= ZP - .6) return z; const d = din(x, y); return d <= 0 ? z : lerp(z, ZP - .6, clamp(d / 1.5, 0, 1)); } });
}

/* ───────── eje del puente ───────── */
function bridgeAxis() {
  if (VIC.ax) return VIC.ax;
  const S1 = off(N0, UB, L1); let Xc = null, zr = 0, bd = 1e9, e = [1, 0];
  for (let i = 30; i < Math.min(T.n - 1, 90); i++) { const sx = T.X[i + 1] - T.X[i], sy = T.Y[i + 1] - T.Y[i], t = clamp(((S1[0] - T.X[i]) * sx + (S1[1] - T.Y[i]) * sy) / (sx * sx + sy * sy || 1), 0, 1), px = T.X[i] + sx * t, py = T.Y[i] + sy * t, d = Math.hypot(px - S1[0], py - S1[1]); if (d < bd) { bd = d; Xc = [px, py]; zr = lerp(T.Z[i], T.Z[i + 1], t); const l = Math.hypot(sx, sy) || 1; e = [sx / l, sy / l]; } }
  const u2 = [(Xc[0] - S1[0]) / bd, (Xc[1] - S1[1]) / bd], LL = off(Xc, u2, 9.5), TE = off(Xc, u2, 7.55), zX = zr + 6.9, zS = ZN + (zX - ZN) * L1 / (L1 + bd), w = e;
  /* escalera: baja hacia el oriente, paralela a la vía, en dos tramos con descanso, y pisa el sendero que lleva a La Calle del Encuentro
     (hacia el occidente caería contra las casas, y sobre el paseo lo taparía) */
  const Q0 = off(LL, w, 1.8), FL = 20 * .29, Q1 = off(Q0, w, FL), Q2 = off(Q1, w, 1.5), Q3 = off(Q2, w, FL);
  return VIC.ax = { S1, Xc, zr, u2, l2: bd, LL, TE, zX, zS, e, w, Q0, Q1, Q2, Q3, FL };
}

/* ───────── antes de levantar la ciudad ───────── */
const treeNear = (x, y, r) => { const li = clamp((x / 60) | 0, 0, W.lx - 1), lj = clamp((y / 60) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const P = W.cellPT[j * W.lx + i]; if (P) for (let k = 0; k < P.length; k += 2) if (Math.hypot(P[k] - x, P[k + 1] - y) < r) return true; } return false; };
const forceTree = (x, y, h, sp) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp, h }); };
/* distancia al borde de la calzada más cercana (negativa encima); no cuentan los senderos */
function roadGap(x, y) {
  const lx = W.lx, ly = W.ly, ci0 = clamp((x / 60) | 0, 0, lx - 1), cj0 = clamp((y / 60) | 0, 0, ly - 1); let bd = 30;
  for (let j = Math.max(0, cj0 - 1); j <= Math.min(ly - 1, cj0 + 1); j++) for (let i = Math.max(0, ci0 - 1); i <= Math.min(lx - 1, ci0 + 1); i++) { const R = W.cellR[j * lx + i]; if (!R) continue;
    for (let o = 0; o < R.length; o += 10) { if (R[o + 6] >= 3) continue; const sx = R[o + 3] - R[o], sy = R[o + 4] - R[o + 1], t = clamp(((x - R[o]) * sx + (y - R[o + 1]) * sy) / (sx * sx + sy * sy || 1), 0, 1), d = Math.hypot(R[o] + sx * t - x, R[o + 1] + sy * t - y) - R[o + 7]; if (d < bd) bd = d; } }
  return bd;
}
export function prepVictoria() {
  if (!W.pads || !T.X || !W.cellPT) return;
  const A = bridgeAxis();
  /* los tres bloques con que el mapa dibuja el puente y sus rampas */
  for (const [x, y, r] of [[3153.4, 3079, 8], [3129, 3097.6, 8], [3178, 3064.5, 6]]) { const b = findBld(x, y, r); if (b >= 0 && W.bR[b] < 30) W.bHide[b] = 1; }
  /* el sendero del puente: la ciudad lo levantaría como un tablero de concreto, con su rampa, encima de la celosía */
  { const mid = off(N0, UB, L1 / 2); W.ways.forEach(P => { if (P.cls !== 5 || !(P.fl & 2)) return; const k = (P.length >> 2) * 2; if (Math.hypot(P[k] - mid[0], P[k + 1] - mid[1]) < 45) P.park = 1; }); }
  /* la mancha gris de la plaza: la pinta este módulo, no la ciudad */
  for (let z = 0; z < (W.nz || 0); z++) if (W.zT[z] === 6 && Math.hypot(W.zCx[z] - 3125, W.zCy[z] - 3190) < 30) W.zN[z] = 0;
  /* árboles del mapa: los que caen en el borde de la terraza salen al andén, que es donde están; los de dentro y los que atravesarían el puente se quitan */
  const way = [[FF, KK], [KK, N0], [N0, off(N0, UB, 6)], [A.S1, A.LL], [A.LL, A.Q3]], moved = [];
  for (let j = Math.floor(3020 / 60); j <= Math.floor(3270 / 60); j++) for (let i = Math.floor(3050 / 60); i <= Math.floor(3210 / 60); i++) { const ci = j * W.lx + i, P = W.cellPT[ci]; if (!P) continue; const keep = [];
    for (let k = 0; k < P.length; k += 2) { const x = P[k], y = P[k + 1]; if (way.some(s => dseg(x, y, s[0], s[1]) < 3.8)) continue; const d = din(x, y), e = E[din.k]; if (d <= 0) { if (din.k === 0 && d > -RUN - 1.5) continue; keep.push(x, y); continue; }   /* nada crece en las graderías ni en el talud */
      if (d < 6.5 && din.k >= 2) moved.push([x - e.nx * (d + 1.8), y - e.ny * (d + 1.8)]); }
    W.cellPT[ci] = keep; }
  for (const p of moved) if (roadGap(p[0], p[1]) > 2.1 && !treeNear(p[0], p[1], 3.5)) forceTree(p[0], p[1], 10.5 + hash2(p[0] * .31, p[1] * .47) * 4, 0);
  /* hileras de fuera: palmas a lo largo de la carrera 10 y árboles de copa en las calles 16 y 17 */
  const row = (k, o, step, r, sp, h0, h1) => { const e = E[k]; for (let s = step / 2; s < e.l; s += step) { const oo = k === 2 && gzRaw(e.a[0] + e.tx * s, e.a[1] + e.ty * s) < ZP - .2 ? 4.4 : o, x = e.a[0] + e.tx * s - e.nx * oo, y = e.a[1] + e.ty * s - e.ny * oo; if (roadGap(x, y) > 2.1 && !treeNear(x, y, r)) forceTree(x, y, h0 + hash2(x * .37, y * .91) * (h1 - h0), sp); } };
  row(3, 1.5, 8.5, 4, 2, 13, 16); row(2, 1.9, 8, 4.5, 0, 10.5, 13.5); row(4, 3.4, 9, 5, 0, 12, 15.5);
  /* dentro: palmas al pie de las gradas de la calle 16 y arbolitos en las materas del costado de la calle 17 */
  for (const t of [.25, .52, .86]) { const p = ptE(2, BAND + 1.7, t); forceTree(p[0], p[1], 14 + t * 2, 2); }
  for (const t of [.53, .61, .69, .77, .85, .93]) { const p = ptE(4, 2.7, t); VIC.planters.push(p); forceTree(p[0], p[1], 6 + hash2(t * 9, 3) * 1.5, 6); }
  /* jardín del sur */
  for (const [x, y, h] of [[3091, 3110.5, 14.5], [3111.5, 3112.5, 15.5], [3147, 3108.5, 14], [3101, 3094, 13.5]]) if (!treeNear(x, y, 3.5)) forceTree(x, y, h, 2);
  /* aquí no crece nada silvestre: solo lo sembrado arriba y lo que trae el mapa */
  const strip = (a, b, hw) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * hw, ny = (b[0] - a[0]) / l * hw; return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]; };
  W.noWild = (W.noWild || []).concat([APRON, LAWN, strip(A.S1, A.LL, 4), strip(off(A.LL, A.w, -3), A.Q3, 3)]);
  VIC.ready = true;
}

/* ───────── mallas ───────── */
const BL = [1, 1, 1], UV0 = [0, 0, 1, 0, 1, 1, 0, 1];
class Buf {
  constructor() { this.p = []; this.u = []; this.c = []; this.i = []; }
  v(q, u, v, col) { this.p.push(q[0], q[2], -q[1]); this.u.push(u, v); const c = col || BL; this.c.push(c[0], c[1], c[2]); return this.p.length / 3 - 1; }
  /* cuadrilátero a-b-c-d con puntos [x, y, z] del mapa, en sentido antihorario visto desde su cara */
  quad(a, b, c, d, uv, col) { const U = uv || UV0, o = this.v(a, U[0], U[1], col); this.v(b, U[2], U[3], col); this.v(c, U[4], U[5], col); this.v(d, U[6], U[7], col); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  tri(a, b, c, uv, col) { const U = uv || UV0, o = this.v(a, U[0], U[1], col); this.v(b, U[2], U[3], col); this.v(c, U[4], U[5], col); this.i.push(o, o + 1, o + 2); }
  /* muro de espesor th entre a y b, con coronación (zt) y pie (zb) de altura variable; s: metros por vuelta de textura */
  wall(a, b, zt0, zt1, zb0, zb1, th, s, col) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * th / 2, ny = dx / l * th / 2, k = s || 1;
    const a1 = [a[0] + nx, a[1] + ny], a2 = [a[0] - nx, a[1] - ny], b1 = [b[0] + nx, b[1] + ny], b2 = [b[0] - nx, b[1] - ny], U = [0, zb0 / k, l / k, zb1 / k, l / k, zt1 / k, 0, zt0 / k];
    this.quad(at3(a2, zb0), at3(b2, zb1), at3(b2, zt1), at3(a2, zt0), U, col); this.quad(at3(b1, zb1), at3(a1, zb0), at3(a1, zt0), at3(b1, zt1), [l / k, zb1 / k, 0, zb0 / k, 0, zt0 / k, l / k, zt1 / k], col);
    this.quad(at3(a2, zt0), at3(b2, zt1), at3(b1, zt1), at3(a1, zt0), [0, 0, l / k, 0, l / k, th / k, 0, th / k], col);
    this.quad(at3(a1, zb0), at3(a2, zb0), at3(a2, zt0), at3(a1, zt0), [0, zb0 / k, th / k, zb0 / k, th / k, zt0 / k, 0, zt0 / k], col); this.quad(at3(b2, zb1), at3(b1, zb1), at3(b1, zt1), at3(b2, zt1), [0, zb1 / k, th / k, zb1 / k, th / k, zt1 / k, 0, zt1 / k], col);
  }
  mesh(mat, cast, order) { if (!this.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = !!cast; m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = order || 0; return m; }
}
/* polígono (con huecos) tendido sobre el terreno, partido hasta que ningún lado pase de maxL */
function drape(buf, contour, holes, dz, uvf, maxL, zf) {   /* zf: otra cota de suelo (por defecto, gz) */
  const all = contour.concat(...holes), V = p => new THREE.Vector2(p[0], p[1]), tris = THREE.ShapeUtils.triangulateShape(contour.map(V), holes.map(h => h.map(V)));
  const vert = (x, y) => { const uv = uvf(x, y); return buf.v([x, y, (zf || gz)(x, y) + dz], uv[0], uv[1]); };
  const sub = (ax, ay, bx, by, cx, cy, depth) => { const l = Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - bx, cy - by), Math.hypot(ax - cx, ay - cy));
    if (l > maxL && depth < 6) { const abx = (ax + bx) / 2, aby = (ay + by) / 2, bcx = (bx + cx) / 2, bcy = (by + cy) / 2, cax = (cx + ax) / 2, cay = (cy + ay) / 2; sub(ax, ay, abx, aby, cax, cay, depth + 1); sub(abx, aby, bx, by, bcx, bcy, depth + 1); sub(cax, cay, bcx, bcy, cx, cy, depth + 1); sub(abx, aby, bcx, bcy, cax, cay, depth + 1); return; }
    const i0 = vert(ax, ay), i1 = vert(bx, by), i2 = vert(cx, cy); if ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) > 0) buf.i.push(i0, i1, i2); else buf.i.push(i0, i2, i1); };
  for (const f of tris) sub(all[f[0]][0], all[f[0]][1], all[f[1]][0], all[f[1]][1], all[f[2]][0], all[f[2]][1], 0);
}
/* piezas sueltas (se funden por material al final) */
const V3 = p => new THREE.Vector3(p[0], p[2], -p[1]);
function beam(g, a, b, w, h, mat, cast) { const A = V3(a), B = V3(b), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, A.distanceTo(B)), mat); m.position.copy(A).add(B).multiplyScalar(.5); m.lookAt(B); m.castShadow = cast !== false; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); return m; }
/* caja apoyada en z0, con su lado w a lo largo del rumbo dir */
function box(g, p, z0, w, dp, h, dir, mat, cast) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), mat); m.position.set(p[0], z0 + h / 2, -p[1]); m.rotation.y = Math.atan2(dir[1], dir[0]); m.castShadow = cast !== false; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); return m; }
function cyl(g, p, z0, r0, r1, h, mat, seg, cast) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, seg || 10), mat); m.position.set(p[0], z0 + h / 2, -p[1]); m.castShadow = cast !== false; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); return m; }
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const rnd = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

export { Buf, drape, beam, box, cyl };   /* las usa también encuentro.js, la calle del otro lado del puente */

/* ───────── texturas ───────── */
function textures() {
  const speck = (c, w, h, n, cols, R, s0, s1) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; const s = s0 + R() * (s1 - s0); c.fillRect(R() * w, R() * h, s, s); } };
  /* adoquín de arcilla oscurecido de la explanada: un paño de 10,5 m con su cenefa clara */
  const piso = rep(tex(512, 512, (c, w, h) => { const R = rnd(11); c.fillStyle = '#5a3f37'; c.fillRect(0, 0, w, h); const bw = w / 42, bh = h / 84;
    for (let j = 0; j < 84; j++) for (let i = -1; i < 42; i++) { const r = R(); c.fillStyle = r < .25 ? '#4d352f' : r < .5 ? '#64463c' : r < .72 ? '#573c34' : r < .9 ? '#6b4c42' : '#442f2a'; c.fillRect((i + (j & 1) * .5) * bw + .5, j * bh + .5, bw - 1, bh - 1); }
    speck(c, w, h, 2600, ['rgba(30,22,20,.16)', 'rgba(150,130,118,.10)'], R, 2, 7); for (let k = 0; k < 9; k++) { const x = R() * w, y = R() * h, g = c.createRadialGradient(x, y, 2, x, y, 30 + R() * 60); g.addColorStop(0, 'rgba(28,22,20,.22)'); g.addColorStop(1, 'rgba(28,22,20,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    c.fillStyle = '#857a6e'; c.fillRect(0, 0, w, 8); c.fillRect(0, 0, 8, h); c.fillStyle = 'rgba(40,34,30,.35)'; c.fillRect(0, 8, w, 2); c.fillRect(8, 0, 2, h); speck(c, w, 8, 160, ['rgba(60,54,50,.25)'], R, 1, 3); }));
  /* adoquín en espina de pescado del paseo y los andenes */
  const adoq = rep(tex(256, 256, (c, w) => { const R = rnd(23), n = 16, s = w / n, T2 = ['#8b7a6c', '#7a6a5e', '#94867a', '#6f6158', '#9c9085', '#84705f']; c.fillStyle = '#4c423c'; c.fillRect(0, 0, w, w);
    const br = (x, y, bw, bh) => { c.fillStyle = T2[(R() * T2.length) | 0]; for (const ox of [0, -n, n]) for (const oy of [0, -n, n]) c.fillRect((x + ox) * s + .7, (y + oy) * s + .7, bw * s - 1.4, bh * s - 1.4); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = (((i - j) % 4) + 4) % 4; if (r === 0) br(i, j, 2, 1); else if (r === 2) br(i, j - 1, 1, 2); }
    speck(c, w, w, 900, ['rgba(30,26,24,.14)', 'rgba(200,190,176,.08)'], R, 2, 6); }));
  /* piedra de las gradas */
  const piedra = rep(tex(256, 256, (c, w, h) => { const R = rnd(31); c.fillStyle = '#77736d'; c.fillRect(0, 0, w, h); speck(c, w, h, 2400, ['rgba(40,40,42,.14)', 'rgba(210,206,196,.10)'], R, 1, 5); c.fillStyle = 'rgba(40,38,36,.4)'; c.fillRect(0, 0, 2, h); c.fillRect(0, 0, w, 3); c.fillStyle = 'rgba(225,220,208,.25)'; c.fillRect(0, h - 5, w, 5); }));
  /* ladrillo rojo oscuro de muros y materas */
  const ladr = rep(tex(256, 256, (c, w, h) => { const R = rnd(41); c.fillStyle = '#5a3028'; c.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const r = R(); c.fillStyle = r < .3 ? '#8a4232' : r < .6 ? '#7c3a2c' : r < .85 ? '#93493a' : '#6a3226'; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } speck(c, w, h, 700, ['rgba(30,16,12,.18)'], R, 2, 6); }));
  /* mural del talud: fondo claro con manchas de color y figuras, como el que se ve desde el paseo */
  const mural = tex(1024, 256, (c, w, h) => { const R = rnd(57), C = ['#e58aa6', '#c9356f', '#7fc3e6', '#2f7fc0', '#f2c230', '#d9342b', '#58a846', '#f08a3a', '#7a4fa8', '#1f2a44'];
    c.fillStyle = '#ece6dc'; c.fillRect(0, 0, w, h); const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(120,180,225,.55)'); gr.addColorStop(.45, 'rgba(236,230,220,0)'); gr.addColorStop(1, 'rgba(232,140,168,.65)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 26; k++) { const x = R() * w, y = 30 + R() * (h - 60), r = 18 + R() * 46; c.fillStyle = C[(R() * C.length) | 0]; c.globalAlpha = .82; c.beginPath(); const n = 3 + ((R() * 5) | 0); for (let q = 0; q < n; q++) { const a = q / n * 6.283 + R() * .8, rr = r * (.6 + R() * .6); q ? c.lineTo(x + Math.cos(a) * rr * 1.5, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr * 1.5, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
    c.globalAlpha = 1; c.lineWidth = 5; c.lineCap = 'round'; for (let k = 0; k < 14; k++) { c.strokeStyle = k % 3 ? '#1f2a44' : '#ffffff'; c.beginPath(); let x = R() * w, y = 40 + R() * (h - 80); c.moveTo(x, y); for (let q = 0; q < 4; q++) { x += (R() - .3) * 70; y += (R() - .5) * 60; c.quadraticCurveTo(x + (R() - .5) * 50, y + (R() - .5) * 50, x, y); } c.stroke(); }
    c.fillStyle = 'rgba(60,50,44,.16)'; c.fillRect(0, 0, w, 14); for (let k = 0; k < 60; k++) { c.fillStyle = 'rgba(40,34,30,' + (.04 + R() * .08).toFixed(2) + ')'; c.fillRect(R() * w, 0, 3 + R() * 8, 30 + R() * 120); } });
  /* franjas de cebra del antepecho de la esquina de la calle 16 */
  const cebra = rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#eeeae2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1b1d'; for (let k = -4; k < 8; k++) { c.beginPath(); c.moveTo(k * 32, 0); c.lineTo(k * 32 + 16, 0); c.lineTo(k * 32 + 16 + h * .6, h); c.lineTo(k * 32 + h * .6, h); c.closePath(); c.fill(); } }));
  const pasto = rep(tex(256, 256, (c, w, h) => { const R = rnd(71); c.fillStyle = '#5f9146'; c.fillRect(0, 0, w, h); speck(c, w, h, 3800, ['rgba(30,62,20,.2)', 'rgba(150,182,92,.16)', 'rgba(84,120,52,.18)'], R, 1, 4); for (let k = 0; k < 6; k++) { const x = R() * w, y = R() * h, g = c.createRadialGradient(x, y, 2, x, y, 30 + R() * 40); g.addColorStop(0, 'rgba(120,150,70,.22)'); g.addColorStop(1, 'rgba(120,150,70,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } }));
  const conc = rep(tex(256, 256, (c, w, h) => { const R = rnd(83); c.fillStyle = '#a3a19b'; c.fillRect(0, 0, w, h); speck(c, w, h, 2400, ['rgba(50,50,52,.10)', 'rgba(236,233,226,.10)'], R, 1, 5); for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(46,44,42,' + (.05 + R() * .08).toFixed(2) + ')'; c.fillRect(R() * w, 0, 3 + R() * 9, h); } c.fillStyle = 'rgba(40,40,42,.3)'; c.fillRect(0, 0, w, 2); }));
  /* bandera de Pereira: triángulo amarillo sobre campo rojo, con el gorro frigio */
  const flag = tex(96, 64, (c, w, h) => { c.fillStyle = '#d3271d'; c.fillRect(0, 0, w, h); c.fillStyle = '#f6cf1a'; c.beginPath(); c.moveTo(w / 2, h * .06); c.lineTo(w * .94, h * .94); c.lineTo(w * .06, h * .94); c.closePath(); c.fill(); c.fillStyle = '#d3271d'; c.beginPath(); c.arc(w / 2, h * .66, h * .11, Math.PI, 0); c.lineTo(w / 2 + h * .13, h * .72); c.lineTo(w / 2 - h * .11, h * .72); c.closePath(); c.fill(); });
  return { piso, adoq, piedra, ladr, mural, cebra, pasto, conc, flag };
}

/* ───────── la plaza ───────── */
function plaza(out, parts, M) {
  const B = { piso: new Buf(), adoq: new Buf(), piedra: new Buf(), pint: new Buf(), muro: new Buf(), mural: new Buf(), cebra: new Buf(), pasto: new Buf() };
  const o0 = OUT[0], e2 = E[2], uvP = p => [((p[0] - o0[0]) * e2.ty - (p[1] - o0[1]) * e2.tx) / 10.5, ((p[0] - o0[0]) * e2.tx + (p[1] - o0[1]) * e2.ty) / 10.5];
  const pq = (a, b, c, d, z) => { const ua = uvP(a), ub = uvP(b), uc = uvP(c), ud = uvP(d); B.piso.quad(at3(a, z), at3(b, z), at3(c, z), at3(d, z), [ua[0], ua[1], ub[0], ub[1], uc[0], uc[1], ud[0], ud[1]]); };
  /* 1. explanada: el contorno metido BAND metros */
  { const C = OUT.map((p, i) => corner(i, BAND)); pq(C[0], C[1], C[2], C[3], ZP + .03); const u0 = uvP(C[0]), u3 = uvP(C[3]), u4 = uvP(C[4]); B.piso.tri(at3(C[0], ZP + .03), at3(C[3], ZP + .03), at3(C[4], ZP + .03), [u0[0], u0[1], u3[0], u3[1], u4[0], u4[1]]); }
  /* 2. franja del borde: gradas que bajan de la calle donde esta queda por encima, adoquín llano donde no */
  for (let k = 0; k < E.length; k++) { const e = E[k], ns = Math.ceil(e.l / 3.4);
    for (let s = 0; s < ns; s++) { const t0 = s / ns, t1 = (s + 1) / ns, H0 = hCut(k, t0), H1 = hCut(k, t1);
      if (H0 < .04 && H1 < .04) { pq(ptE(k, 0, t0), ptE(k, 0, t1), ptE(k, BAND, t1), ptE(k, BAND, t0), ZP + .03); continue; }
      for (let q = 0; q < NT; q++) { const d0 = BAND * q / NT, d1 = BAND * (q + 1) / NT, za = ZP + .03 + H0 * (1 - q / NT), zb = ZP + .03 + H1 * (1 - q / NT), zc = ZP + .03 + H0 * (1 - (q + 1) / NT), zd = ZP + .03 + H1 * (1 - (q + 1) / NT);
        const a = ptE(k, d0, t0), b = ptE(k, d0, t1), c = ptE(k, d1, t1), d = ptE(k, d1, t0), u0 = t0 * e.l / 2, u1 = t1 * e.l / 2;
        B.piedra.quad(at3(a, za), at3(b, zb), at3(c, zb), at3(d, za), [u0, d0 / 2, u1, d0 / 2, u1, d1 / 2, u0, d1 / 2]);
        B.piedra.quad(at3(d, zc), at3(d, za), at3(c, zb), at3(c, zd), [u0, 0, u0, .12, u1, .12, u1, 0]); } } }
  /* 3. frente sur: graderías pintadas a franjas en la esquina de la calle 17 */
  const e0 = E[0], oS = [-e0.nx, -e0.ny], PS = (t, d) => [e0.a[0] + e0.tx * e0.l * t + oS[0] * d, e0.a[1] + e0.ty * e0.l * t + oS[1] * d], foot = t => { const p = PS(t, RUN); return gz(p[0], p[1]) + .05; };
  { const NR = 22, ST = ['#d9342b', '#f08a3a', '#f2c230', '#58a846', '#2f8fc2', '#3d5fb0', '#8a4ba8'].map(rgb), ns = 7;
    for (let s = 0; s < ns; s++) { const t0 = TA * s / ns, t1 = TA * (s + 1) / ns, r0 = (ZP - foot(t0)) / NR, r1 = (ZP - foot(t1)) / NR, u0 = t0 * e0.l / 2, u1 = t1 * e0.l / 2; let d = 0;
      for (let q = 1; q <= NR; q++) { const za0 = ZP + .03 - (q - 1) * r0, za1 = ZP + .03 - (q - 1) * r1, zb0 = ZP + .03 - q * r0, zb1 = ZP + .03 - q * r1, a = PS(t0, d), b = PS(t1, d);
        B.pint.quad(at3(a, zb0), at3(b, zb1), at3(b, za1), at3(a, za0), null, ST[(q - 1) % ST.length]);
        if (q < NR) { const w = q === 11 ? 1.8 : .42, c = PS(t1, d + w), dd = PS(t0, d + w); B.piedra.quad(at3(a, zb0), at3(dd, zb0), at3(c, zb1), at3(b, zb1), [u0, d / 2, u0, (d + w) / 2, u1, (d + w) / 2, u1, d / 2]); d += w; } } }
    /* muro rojo oscuro que las cierra por la calle 17 */
    const a = PS(-.006, -.4), b = PS(-.006, RUN + .5); B.muro.wall(a, b, ZP + .95, foot(0) + .95, gz(a[0], a[1]) - .4, gz(b[0], b[1]) - .4, .45, 2); }
  /* 4. talud del mural: de la coronación de la terraza al paseo, cada vez más corto hacia la calle 16 */
  { const ns = 9, wT = t => lerp(8.5, 2.6, (t - TA) / (1 - TA));
    for (let s = 0; s < ns; s++) { const t0 = lerp(TA, 1, s / ns), t1 = lerp(TA, 1, (s + 1) / ns), a = PS(t0, 0), b = PS(t1, 0), c = PS(t1, wT(t1)), d = PS(t0, wT(t0));
      B.mural.quad(at3(d, gz(d[0], d[1]) - .06), at3(c, gz(c[0], c[1]) - .06), at3(b, ZP + .03), at3(a, ZP + .03), [s / ns, 0, (s + 1) / ns, 0, (s + 1) / ns, 1, s / ns, 1]); }
    B.muro.wall(PS(TA, -.2), PS(1, -.2), ZP + .5, ZP + .5, ZP - .1, ZP - .1, .3, 2);   /* antepecho */
    const a = PS(TA, 0), b = PS(TA, RUN), c = PS(1, 0), d = PS(1, 2.6); B.muro.wall(a, b, ZP + .5, gz(b[0], b[1]) + .5, gz(a[0], a[1]) - .4, gz(b[0], b[1]) - .4, .4, 2); B.muro.wall(c, d, ZP + .03, gz(d[0], d[1]) + .1, gz(c[0], c[1]) - .4, gz(d[0], d[1]) - .4, .3, 2); }
  /* 5. escalones hacia la esquina de la calle 16 y a lo largo de ella, mientras la plaza queda por encima del andén */
  { const NR = 10, TR = .32, o1 = [-E[1].nx, -E[1].ny], o2 = [-E[2].nx, -E[2].ny];
    for (const [k, PA, PB] of [[1, d => off(OUT[1], o1, d), d => corner(2, -d)], [2, d => corner(2, -d), d => off(OUT[3], o2, d)]]) { const e = E[k], ns = Math.ceil(e.l / 3.2), P = (t, d) => { const a = PA(d), b = PB(d); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }, hf = t => { const p = P(t, NR * TR); return Math.max(0, ZP - gz(p[0], p[1]) - .04); };
      for (let s = 0; s < ns; s++) { const t0 = s / ns, t1 = (s + 1) / ns, h0 = hf(t0), h1 = hf(t1); if (h0 < .04 && h1 < .04) continue; const r0 = h0 / NR, r1 = h1 / NR, u0 = t0 * e.l / 2, u1 = t1 * e.l / 2;
        for (let q = 1; q <= NR; q++) { const d = (q - 1) * TR, za0 = ZP + .03 - (q - 1) * r0, za1 = ZP + .03 - (q - 1) * r1, zb0 = ZP + .03 - q * r0, zb1 = ZP + .03 - q * r1, a = P(t0, d), b = P(t1, d);
          B.piedra.quad(at3(a, zb0), at3(b, zb1), at3(b, za1), at3(a, za0), [u0, 0, u1, 0, u1, .12, u0, .12]);
          if (q < NR) { const c = P(t1, d + TR), dd = P(t0, d + TR); B.piedra.quad(at3(a, zb0), at3(dd, zb0), at3(c, zb1), at3(b, zb1), [u0, d / 2, u0, (d + TR) / 2, u1, (d + TR) / 2, u1, d / 2]); } } } }
    const a = OUT[1], b = off(OUT[1], o1, NR * TR + .5); B.cebra.wall(a, b, ZP + .55, gz(b[0], b[1]) + .45, gz(a[0], a[1]) - .4, gz(b[0], b[1]) - .4, .4, 1.6); }
  /* 6. costado de la calle 17: muro de contención con antepecho donde la plaza vuela sobre el andén, y materas redondas */
  { const e = E[4], ns = Math.ceil(e.l / 4);
    for (let s = 0; s < ns; s++) { const a = [e.a[0] + e.tx * e.l * s / ns, e.a[1] + e.ty * e.l * s / ns], b = [e.a[0] + e.tx * e.l * (s + 1) / ns, e.a[1] + e.ty * e.l * (s + 1) / ns], ga = gzRaw(a[0], a[1]), gb = gzRaw(b[0], b[1]); if (ga > ZP - .05 && gb > ZP - .05) continue;
      B.muro.wall(off(a, [e.nx, e.ny], .18), off(b, [e.nx, e.ny], .18), ZP + .55, ZP + .55, Math.min(ga, ZP) - .4, Math.min(gb, ZP) - .4, .36, 2); }
    for (const p of VIC.planters) { cyl(parts, p, ZP, 1.2, 1.2, .55, M.ladr, 14); cyl(parts, p, ZP + .5, 1.05, 1.05, .08, M.tierra, 14, false); } }
  /* 7. alrededor: adoquín de andén a andén, y el jardín del sur */
  const r45 = (x, y) => [(x + y) * .3157, (x - y) * .3157];
  drape(B.adoq, APRON, [OUT], .07, r45, 7);
  { const a = FF, d = unitv(KK, FF), n = [-d[1], d[0]], b = off(FF, d, 5.2), Q = [off(a, n, 1.7), off(a, n, -1.7), off(b, n, -1.7), off(b, n, 1.7)]; drape(B.adoq, Q, [], .1, r45, 4); }   /* del pie de la rampa al paseo */
  drape(B.pasto, LAWN, [], .05, (x, y) => [x / 9, y / 9], 7);
  for (const [k, cast, order] of [['piso', 0, 2], ['adoq', 0, 2], ['piedra', 1, 2], ['pint', 1, 2], ['muro', 1, 0], ['mural', 1, 0], ['cebra', 1, 0], ['pasto', 0, 1]]) { const m = B[k].mesh(M[k], cast, order); if (m) out.push(m); }

  /* 8. astas de bandera al pie de las gradas del norte */
  for (let k = 0; k < 6; k++) { const p = ptE(3, BAND + 1.3, .56 + k * .037), th = -(.3 + (k % 3) * .07); cyl(parts, p, ZP, .09, .05, 12, M.acero, 8); cyl(parts, p, ZP, .28, .28, .25, M.conc, 8); cyl(parts, p, ZP + 12, .09, .09, .12, M.acero, 8, false);
    const g = new THREE.PlaneGeometry(2.1, 1.35, 8, 1), P = g.attributes.position; for (let q = 0; q < P.count; q++) { const x = P.getX(q) + 1.05; P.setZ(q, Math.sin(x * 2.6 + k * 1.3) * .16 * x / 2.1); P.setY(q, P.getY(q) - x * .12); } g.computeVertexNormals();
    const m = new THREE.Mesh(g, M.flag); m.position.set(p[0] + 1.08 * Math.cos(th), ZP + 11.2, -p[1] - 1.08 * Math.sin(th)); m.rotation.y = th; m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.keep = true; parts.add(m); }
  /* 9. mástiles de alumbrado tipo estadio en las cuatro esquinas, con la batería de reflectores mirando a la explanada */
  { const ctr = [(OUT[0][0] + OUT[2][0] + OUT[3][0] + OUT[4][0]) / 4, (OUT[0][1] + OUT[2][1] + OUT[3][1] + OUT[4][1]) / 4];
    for (const p of [corner(4, BAND + 2.2), corner(3, BAND + 2.2), corner(0, 4.5), corner(2, 5)]) { const d = unitv(p, ctr), HM = 17; cyl(parts, p, ZP, .24, .13, HM, M.acero, 10); cyl(parts, p, ZP, .5, .5, .4, M.conc, 10);
      const head = off(p, d, .25); box(parts, head, ZP + HM - .2, 2.3, .16, .12, [-d[1], d[0]], M.oscuro); box(parts, head, ZP + HM + .7, 2.3, .16, .12, [-d[1], d[0]], M.oscuro);
      for (let i = -1; i <= 1; i++) for (let j = 0; j < 2; j++) { const q = off(off(p, d, .42), [-d[1], d[0]], i * .78), m = box(parts, q, ZP + HM - .3 + j * .9, .62, .2, .5, [-d[1], d[0]], M.foco, false); m.rotateX(.35); m.updateMatrix(); } } }
  /* 10. vida del paseo: parasoles de los puestos al pie del talud y en la esquina de la calle 16 */
  { const U = [[3112, 3122.2, 0], [3118.5, 3121.4, 1], [3127, 3121, 2], [3139.5, 3123.6, 0], [3150.2, 3124.5, 1], [3097.5, 3121.6, 2]];
    for (const [x, y, k] of U) { const z = gz(x, y) + .07, m = new THREE.Mesh(new THREE.ConeGeometry(1.55, .55, 8, 1, true), M['toldo' + k]); m.position.set(x, z + 2.45, -y); m.rotation.y = x; m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; parts.add(m); cyl(parts, [x, y], z, .03, .03, 2.5, M.acero, 6, false); box(parts, [x + .2, y - .3], z, 1.3, .65, .74, [1, .1], M['toldo' + k]); box(parts, [x + .2, y - .3], z + .74, 1.42, .77, .05, [1, .1], M.acero, false); } }
}
const unitv = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };

/* ───────── el puente ───────── */
/* celosía Warren de paso inferior entre A y B; zf(f): cota del piso en la fracción f del tramo */
function celosia(g, A, B, np, zf, M) {
  const d = unitv(A, B), s = [-d[1], d[0]], HW = 1.75, HT = 2.6, P = [], ch = .24;
  for (let i = 0; i <= np; i++) { const f = i / np; P.push([lerp(A[0], B[0], f), lerp(A[1], B[1], f), zf(f)]); }
  const at = (i, sd, dz) => [P[i][0] + s[0] * HW * sd, P[i][1] + s[1] * HW * sd, P[i][2] + dz];
  for (let i = 0; i <= np; i++) {
    const end = i === 0 || i === np;
    for (const sd of [-1, 1]) { beam(g, at(i, sd, -.27), at(i, sd, HT + .1), end ? .24 : .13, end ? .24 : .13, M.verde);
      if (i < np) { beam(g, at(i, sd, -.15), at(i + 1, sd, -.15), ch, ch, M.verde); beam(g, at(i, sd, HT), at(i + 1, sd, HT), ch - .02, ch - .02, M.verde);
        if (i & 1) beam(g, at(i, sd, HT), at(i + 1, sd, -.15), .16, .16, M.verde); else beam(g, at(i, sd, -.15), at(i + 1, sd, HT), .16, .16, M.verde);
        for (const hz of [.38, .72, 1.08]) { const a = at(i, sd, hz), b = at(i + 1, sd, hz); a[0] -= s[0] * .16 * sd; a[1] -= s[1] * .16 * sd; b[0] -= s[0] * .16 * sd; b[1] -= s[1] * .16 * sd; beam(g, a, b, .05, .05, M.verde, false); } } }
    beam(g, at(i, -1, HT), at(i, 1, HT), .14, .16, M.verde); beam(g, at(i, -1, -.33), at(i, 1, -.33), .2, .32, M.verde);
    if (i < np) { beam(g, [P[i][0], P[i][1], P[i][2] - .08], [P[i + 1][0], P[i + 1][1], P[i + 1][2] - .08], HW * 2 - .3, .16, M.deck); if (i & 1) beam(g, at(i, -1, HT), at(i + 1, 1, HT), .08, .08, M.verde, false); else beam(g, at(i, 1, HT), at(i + 1, -1, HT), .08, .08, M.verde, false); } }
}
/* pila en martillo bajo el punto p: fuste hasta el suelo y cabezal atravesado al rumbo d, con la cara de arriba en zt */
function pila(g, p, d, zt, mat) { const z0 = gz(p[0], p[1]) - .4; box(g, p, z0, .8, .8, zt - .55 - z0, d, mat); box(g, p, zt - .55, .9, 4.3, .55, d, mat); }
function puente(out, parts, M) {
  const A = bridgeAxis(), S1 = A.S1, zAt = t => ZN + (A.zS - ZN) * t / L1;
  /* tramo principal sobre la avenida y tramo sobre la vía, que sigue subiendo hasta librar la catenaria y termina a nivel */
  celosia(parts, N0, S1, 13, f => lerp(ZN, A.zS, f), M);
  { const l = A.l2 + 7.55, fx = A.l2 / l; celosia(parts, S1, A.TE, 5, f => (f < fx ? lerp(A.zS, A.zX, f / fx) : A.zX), M); }
  /* apoyos: pórtico de arranque, pila en el separador con su escotadura en V, pórtico del quiebre sobre el talud */
  { const p = off(N0, UB, -1), z0 = gz(p[0], p[1]) - .4; box(parts, p, z0, .8, .8, ZN - 1.05 - z0, UB, M.conc); box(parts, off(N0, UB, -.5), ZN - 1.05, 1.9, 4.3, .55, UB, M.conc); }   /* un metro atrás: por delante pasa la ciclorruta */
  pila(parts, S1, unitv(N0, A.LL), A.zS - .5, M.conc);
  { let best = TP, bd = -1; for (let t = 22; t <= 36; t += .5) { const p = off(N0, UB, t), d = roadGap(p[0], p[1]); if (d > bd) { bd = d; best = t; } }
    const p = off(N0, UB, best), s = [-UB[1], UB[0]], zt = zAt(best) - 1.05, z0 = gz(p[0], p[1]) - .4, B = new Buf(), th = .38, c = (k, w, z) => [p[0] + s[0] * w + UB[0] * th * k, p[1] + s[1] * w + UB[1] * th * k, z];
    for (const k of [-1, 1]) { const q = [c(k, -.95, z0), c(k, .95, z0), c(k, 2.1, zt), c(k, -2.1, zt)]; if (k > 0) q.reverse(); B.quad(q[0], q[1], q[2], q[3], [0, 0, 1, 0, 1, 2, 0, 2]);
      const zm = lerp(z0, zt, .5), v = [c(k * 1.03, -1.25, zt - .5), c(k * 1.03, 1.25, zt - .5), c(k * 1.03, 0, zm)]; if (k > 0) v.reverse(); B.tri(v[0], v[1], v[2], null, [.42, .42, .42]); }
    for (const w of [-1, 1]) B.quad(c(-1, .95 * w, z0), c(1, .95 * w, z0), c(1, 2.1 * w, zt), c(-1, 2.1 * w, zt), [0, 0, .4, 0, .4, 2, 0, 2]);
    const m = B.mesh(M.concV, 1); if (m) out.push(m); box(parts, p, zt, .9, 4.4, .5, UB, M.conc); }
  /* acceso del lado de la plaza: tablero de concreto con antepechos hasta el descanso y rampa de vuelta hasta el jardín */
  const via = (a, za, b, zb, w, legs) => { const d = unitv(a, b), s = [-d[1], d[0]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    beam(parts, [a[0], a[1], za - .15], [b[0], b[1], zb - .15], w, .3, M.conc);
    for (const sd of [-1, 1]) { const pa = off(a, s, (w / 2 - .09) * sd), pb = off(b, s, (w / 2 - .09) * sd); beam(parts, [pa[0], pa[1], za + .52], [pb[0], pb[1], zb + .52], .18, 1.05, M.conc); beam(parts, [pa[0], pa[1], za + 1.14], [pb[0], pb[1], zb + 1.14], .08, .08, M.verde, false); }
    /* tornapuntas verdes en V donde hay altura; donde no, muros hasta el suelo */
    for (let k = 1; k <= legs; k++) { const f = k / (legs + 1), p = off(a, d, l * f), zu = lerp(za, zb, f) - .3, zg = gz(p[0], p[1]); if (zu - zg > 1.3) { const sp = Math.min(2.2, (zu - zg) * .55); for (const sd of [-1, 1]) for (const fw of [-1, 1]) { const q = off(off(p, d, sp * fw), s, (w / 2 - .5) * sd), ft = off(p, s, (w / 2 - .9) * sd); beam(parts, [ft[0], ft[1], zg - .2], [q[0], q[1], zu - (lerp(za, zb, f) - lerp(za, zb, clamp(f + sp * fw / l, 0, 1)))], .17, .17, M.verde); } box(parts, p, zg - .3, .7, w - .6, .5, d, M.conc); } }
    return { d, s, l }; };
  via(N0, ZN, KK, ZK, 3.5, 1);
  { const d1 = unitv(N0, KK), d2 = unitv(KK, FF), zF = gz(FF[0], FF[1]) + .12, c = off(off(KK, d1, .9), d2, -.6); box(parts, c, ZK - .3, 5.2, 5.2, .3, d1, M.conc);
    for (const [dir, o] of [[d1, 2.5], [[-d2[0], -d2[1]], 2.5]]) { const q = off(c, dir, o); box(parts, q, ZK, .18, 5.2, 1.05, dir, M.conc); }
    for (const sd of [-1, 1]) for (const fw of [-1, 1]) { const q = off(off(c, d1, 1.9 * fw), [-d1[1], d1[0]], 1.9 * sd), z0 = gz(q[0], q[1]) - .4; box(parts, q, z0, .4, .4, ZK - .3 - z0, d1, M.conc); }
    const r = via(off(KK, d2, 1.6), ZK, FF, zF, 3.2, 3), B = new Buf(), lw = 7;   /* los últimos metros de la rampa van macizos hasta el suelo */
    for (const sd of [-1, 1]) { const a = off(off(FF, r.d, -lw), r.s, 1.5 * sd), b = off(FF, r.s, 1.5 * sd), za = lerp(zF, ZK, lw / r.l); B.wall(a, b, za - .1, zF - .1, gz(a[0], a[1]) - .3, gz(b[0], b[1]) - .3, .2, 2); }
    const m = B.mesh(M.concV, 1); if (m) out.push(m); }
  /* desembarco del sur: plataforma sobre cuatro columnas y escalera metálica de dos tramos, paralela a la vía */
  { const u2 = A.u2, e = A.e, w = A.w, LL = A.LL, z = A.zX, sq = [-w[1], w[0]];
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = off(off(LL, u2, 1.75 * a), e, 1.75 * b), z0 = gz(q[0], q[1]) - .4; beam(parts, [q[0], q[1], z0], [q[0], q[1], z - .2], .26, .26, M.verde); }
    box(parts, LL, z - .2, 3.9, 3.9, .2, e, M.deck);
    const rail = (a, za, b, zb, posts) => { for (const hz of [.55, 1.05]) beam(parts, [a[0], a[1], za + hz], [b[0], b[1], zb + hz], .05, .05, M.verde, false); for (let k = 0; k <= posts; k++) { const f = k / posts, p = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)], zz = lerp(za, zb, f); beam(parts, [p[0], p[1], zz], [p[0], p[1], zz + 1.05], .05, .05, M.verde, false); } };
    rail(off(off(LL, u2, 1.9), e, -1.9), z, off(off(LL, u2, 1.9), e, 1.9), z, 3); rail(off(off(LL, u2, -1.9), w, -1.9), z, off(off(LL, u2, 1.9), w, -1.9), z, 3);
    for (const sd of [-1, 1]) rail(off(off(LL, w, 1.9), sq, 1.9 * sd), z, off(off(LL, w, 1.9), sq, .86 * sd), z, 1);
    const zM = (z + gz(A.Q3[0], A.Q3[1])) / 2, zG = gz(A.Q3[0], A.Q3[1]) + .05;
    const flight = (a, za, b, zb) => { const n = 21, r = (za - zb) / n; for (let j = 1; j < n; j++) { const p = off(a, w, (j - .5) * .29); box(parts, p, za - j * r - .05, .29, 1.6, .05, w, M.deck, false); }
      for (const sd of [-1, 1]) { const pa = off(a, sq, .86 * sd), pb = off(b, sq, .86 * sd); beam(parts, [pa[0], pa[1], za - .22], [pb[0], pb[1], zb - .22], .08, .3, M.verde); rail(pa, za, pb, zb, 4); } };
    flight(A.Q0, z, A.Q1, zM); flight(A.Q2, zM, A.Q3, zG);
    { const c = off(A.Q1, w, .75); box(parts, c, zM - .12, 1.5, 1.9, .12, w, M.deck); for (const sd of [-1, 1]) { const q = off(c, sq, .8 * sd), z0 = gz(q[0], q[1]) - .4; beam(parts, [q[0], q[1], z0], [q[0], q[1], zM - .1], .2, .2, M.verde); rail(off(A.Q1, sq, .86 * sd), zM, off(A.Q2, sq, .86 * sd), zM, 1); } }
    box(parts, off(A.Q3, w, .6), gz(A.Q3[0], A.Q3[1]) - .1, 1.6, 2, .16, w, M.conc, false); }
}

export function buildVictoria() {
  if (!VIC.ready) return;
  const TX = textures(), std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), dr = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const M = { piso: std({ map: TX.piso, emissive: 0xffe0b0, emissiveMap: TX.piso, emissiveIntensity: 0 }), adoq: std(Object.assign({ map: TX.adoq }, dr)), piedra: std({ map: TX.piedra, side: THREE.DoubleSide }), pint: std({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }),
    muro: std({ map: TX.ladr, side: THREE.DoubleSide }), mural: std({ map: TX.mural, roughness: .85, side: THREE.DoubleSide }), cebra: std({ map: TX.cebra, side: THREE.DoubleSide }), pasto: std(Object.assign({ map: TX.pasto, roughness: .95 }, dr)), ladr: std({ map: TX.ladr }), tierra: std({ color: 0x4a3a2c }),
    conc: std({ color: 0xa9a7a1 }), concV: std({ map: TX.conc, vertexColors: true, side: THREE.DoubleSide }), verde: std({ color: 0x1f6a3c, roughness: .55, metalness: .25 }), deck: std({ color: 0xb9b8b2, roughness: .85 }), acero: std({ color: 0xc3c6c9, roughness: .45, metalness: .5 }), oscuro: std({ color: 0x2a2c2e, roughness: .6 }),
    foco: std({ color: 0xe8e8e4, roughness: .4, emissive: 0xfff1d0, emissiveIntensity: 0 }), flag: std({ map: TX.flag, side: THREE.DoubleSide, roughness: .8 }), toldo0: std({ color: 0xd3312a, side: THREE.DoubleSide }), toldo1: std({ color: 0x2f6fc0, side: THREE.DoubleSide }), toldo2: std({ color: 0xf0c22e, side: THREE.DoubleSide }) };
  orthoPatch(M.pasto, 0, 1);
  M.piso.userData.night = .32; M.foco.userData.night = 2.4;
  const out = [], parts = new THREE.Group();
  plaza(out, parts, M); puente(out, parts, M);
  const grp = mergeStatic(parts); grp.name = 'ciudad-victoria'; for (const m of out) grp.add(m);
  TRK.nightMats = (TRK.nightMats || []).concat([M.piso, M.foco]); G.scene.add(grp); VIC.group = grp;
}
