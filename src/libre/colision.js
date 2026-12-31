/* Con qué se tropieza quien anda a pie. No hay geometría de colisión aparte: se usa la misma que se dibuja (calles, andenes, fachadas, muros, escaleras,
   bancas…), repartida en baldosas de 64 m que se preparan alrededor de la persona, unos milisegundos por cuadro. El relieve va aparte, por su fórmula. */
import * as THREE from 'three';
import { clamp } from '../util.js';
import { gz, gzDraw } from '../world.js';
import { G } from '../gfx/scene.js';
import { ARB } from '../gfx/arboles.js';

const RG = 64, NB = 16, BN = RG / NB, FUERA = new Set(['terreno', 'cordillera', 'combia', 'vegetacion', 'arboles-3d', 'tren', 'rios', 'persona', 'marcas-libre', 'megabuses', 'partido']), CAP = 9000;
export const COL = { pasos: [], reg: new Map(), ver: 0, cand: [], candT: -1e9, obra: null };
const info = new WeakMap(), v = new THREE.Vector3(), mm = new THREE.Matrix4();

/* ¿esta malla estorba? 0 no · 1 sí · 2 es el hueco de una calle deprimida, que abre el relieve */
function clase(o) {
  const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || !o.geometry || !o.geometry.attributes.position) return 0;
  if (m.colorWrite === false) return m.stencilWrite && o.geometry.index ? 2 : 0;
  if (m.isShaderMaterial || m.blending === THREE.AdditiveBlending || (m.alphaTest > 0 && !m.isMeshStandardMaterial) || o.userData.sinChoque) return 0;
  return 1;
}
function hoja(o, L) { if (o.isMesh) { let i = info.get(o); if (!i) { const c = clase(o); i = { c, x: 0, y: 0, r: -1 }; if (c) { if (!o.isInstancedMesh) { const g = o.geometry; if (!g.boundingSphere) { if (!g.attributes.position.array) i.c = 0; else g.computeBoundingSphere(); } if (i.c) { v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); i.x = v.x; i.y = -v.z; i.r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); } } } info.set(o, i); }
      if (i.c && o.geometry.attributes.position.array) L.push(o); } }
/* la lista de mallas que estorban se rehace cada poco, y son más de diez mil: también a ratos, y se cambia entera al terminar */
function* candidatas() {
  const L = []; let c = 0;
  function* anda(o) { if ((++c & 511) === 0) yield; hoja(o, L);
    for (const h of o.children) if (h.children.length) yield* anda(h); else { if ((++c & 511) === 0) yield; hoja(h, L); } }
  for (const h of G.scene.children) if (!FUERA.has(h.name)) { if (h.isMesh && h.renderOrder <= -10) continue; yield* anda(h); }
  COL.cand = L; COL.candT = performance.now(); COL.rev = true;
}
const toca = (o, x0, y0) => { const i = info.get(o); return i.r < 0 || (i.x + i.r > x0 && i.x - i.r < x0 + RG && i.y + i.r > y0 && i.y - i.r < y0 + RG); };

/* prepara una baldosa: recorre las mallas que la tocan y se queda con sus triángulos. Es un generador: se le da cuerda por ratos */
function* obra(R, L) {
  let T = new Float32Array(9 * 4096), n = 0; const H = [], x0 = R.x, y0 = R.y, x1 = x0 + RG, y1 = y0 + RG;
  const mete = (ax, ay, az, bx, by, bz, cx, cy, cz) => { if (n * 9 + 9 > T.length) { const q = new Float32Array(T.length * 2); q.set(T); T = q; } const o = n * 9; T[o] = ax; T[o + 1] = ay; T[o + 2] = az; T[o + 3] = bx; T[o + 4] = by; T[o + 5] = bz; T[o + 6] = cx; T[o + 7] = cy; T[o + 8] = cz; n++; };
  let cuenta = 0;
  for (const m of L) {
    const g = m.geometry, P = g.attributes.position && g.attributes.position.array, I = g.index && g.index.array, i = info.get(m); if (!P || (g.index && !I)) continue; const nt = (I ? I.length : P.length / 3) / 3, st = g.attributes.position.isInterleavedBufferAttribute ? 0 : 3; if (!st) continue;
    const uno = (E, a, b, c, sale) => { const ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b], by = P[b + 1], bz = P[b + 2], cx = P[c], cy = P[c + 1], cz = P[c + 2]; let X, Y, Z, X2, Y2, Z2, X3, Y3, Z3;
      if (E) { X = E[0] * ax + E[4] * ay + E[8] * az + E[12]; Z = E[1] * ax + E[5] * ay + E[9] * az + E[13]; Y = -(E[2] * ax + E[6] * ay + E[10] * az + E[14]); X2 = E[0] * bx + E[4] * by + E[8] * bz + E[12]; Z2 = E[1] * bx + E[5] * by + E[9] * bz + E[13]; Y2 = -(E[2] * bx + E[6] * by + E[10] * bz + E[14]); X3 = E[0] * cx + E[4] * cy + E[8] * cz + E[12]; Z3 = E[1] * cx + E[5] * cy + E[9] * cz + E[13]; Y3 = -(E[2] * cx + E[6] * cy + E[10] * cz + E[14]); }
      else { X = ax; Z = ay; Y = -az; X2 = bx; Z2 = by; Y2 = -bz; X3 = cx; Z3 = cy; Y3 = -cz; }
      if ((X < x0 && X2 < x0 && X3 < x0) || (X > x1 && X2 > x1 && X3 > x1) || (Y < y0 && Y2 < y0 && Y3 < y0) || (Y > y1 && Y2 > y1 && Y3 > y1)) return; sale(X, Y, Z, X2, Y2, Z2, X3, Y3, Z3); };
    if (m.isInstancedMesh) {
      const A = m.instanceMatrix.array; if (!A) continue; if (!g.boundingBox) g.computeBoundingBox(); const B = g.boundingBox, gr = Math.max(B.max.x - B.min.x, B.max.z - B.min.z, .1), alto = B.max.y - B.min.y;
      for (let k = 0; k < m.count; k++) { if ((++cuenta & 1023) === 0) yield; mm.fromArray(A, k * 16); mm.premultiply(m.matrixWorld); const E = mm.elements, r = gr * 1.5 * Math.max(Math.hypot(E[0], E[1], E[2]), Math.hypot(E[8], E[9], E[10])); if (E[12] + r < x0 || E[12] - r > x1 || -E[14] + r < y0 || -E[14] - r > y1) continue;
        if (nt <= 160) for (let t = 0; t < nt; t++) uno(E, (I ? I[t * 3] : t * 3) * 3, (I ? I[t * 3 + 1] : t * 3 + 1) * 3, (I ? I[t * 3 + 2] : t * 3 + 2) * 3, mete);
        else { /* piezas menudas y muy detalladas: su caja; si son altas, como una farola, solo el fuste */
          const fuste = alto > 2.6 && gr > .5 && alto > gr * 1.2, a = fuste ? -.14 : B.min.x, b = fuste ? .14 : B.max.x, c = fuste ? -.14 : B.min.z, d = fuste ? .14 : B.max.z, y = B.min.y, z = B.max.y, C = [[a, y, c], [b, y, c], [b, y, d], [a, y, d], [a, z, c], [b, z, c], [b, z, d], [a, z, d]].map(p => [E[0] * p[0] + E[4] * p[1] + E[8] * p[2] + E[12], -(E[2] * p[0] + E[6] * p[1] + E[10] * p[2] + E[14]), E[1] * p[0] + E[5] * p[1] + E[9] * p[2] + E[13]]);
          for (const f of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]) { mete(...C[f[0]], ...C[f[1]], ...C[f[2]]); mete(...C[f[0]], ...C[f[2]], ...C[f[3]]); } } }
      continue; }
    const W0 = m.matrixWorld.elements, id = W0[0] === 1 && W0[5] === 1 && W0[10] === 1 && !W0[12] && !W0[13] && !W0[14] && !W0[1] && !W0[2] && !W0[4] && !W0[6] && !W0[8] && !W0[9], E = id ? null : W0, sale = i.c === 2 ? (...q) => { H.push(q[0], q[1], q[3], q[4], q[6], q[7]); } : mete;
    for (let t = 0; t < nt; t++) { if ((++cuenta & 1023) === 0) yield; const a = (I ? I[t * 3] : t * 3) * 3, b = (I ? I[t * 3 + 1] : t * 3 + 1) * 3, c = (I ? I[t * 3 + 2] : t * 3 + 2) * 3;
      if (!E) { const ax = P[a], bx = P[b], cx = P[c]; if ((ax < x0 && bx < x0 && cx < x0) || (ax > x1 && bx > x1 && cx > x1)) continue; const ay = -P[a + 2], by = -P[b + 2], cy = -P[c + 2]; if ((ay < y0 && by < y0 && cy < y0) || (ay > y1 && by > y1 && cy > y1)) continue; if (i.c === 2) H.push(ax, ay, bx, by, cx, cy); else mete(ax, ay, P[a + 1], bx, by, P[b + 1], cx, cy, P[c + 1]); }
      else uno(E, a, b, c, sale); }
  }
  yield;
  /* reparto en casillas de 4 m */
  const ca = (x, o) => clamp(((x - o) / BN) | 0, 0, NB - 1), cel = k => { const o = k * 9; return [ca(Math.min(T[o], T[o + 3], T[o + 6]), x0), ca(Math.max(T[o], T[o + 3], T[o + 6]), x0), ca(Math.min(T[o + 1], T[o + 4], T[o + 7]), y0), ca(Math.max(T[o + 1], T[o + 4], T[o + 7]), y0)]; };
  const S = new Uint32Array(NB * NB + 1); for (let k = 0; k < n; k++) { if ((k & 2047) === 0) yield; const c = cel(k); for (let j = c[2]; j <= c[3]; j++) for (let i = c[0]; i <= c[1]; i++) S[j * NB + i + 1]++; }
  for (let k = 0; k < NB * NB; k++) S[k + 1] += S[k]; const X = new Uint32Array(S[NB * NB]), q = S.slice(); for (let k = 0; k < n; k++) { if ((k & 2047) === 0) yield; const c = cel(k); for (let j = c[2]; j <= c[3]; j++) for (let i = c[0]; i <= c[1]; i++) X[q[j * NB + i]++] = k; }
  R.T = T.slice(0, n * 9); R.n = n; R.S = S; R.X = X; R.H = new Float32Array(H); R.vis = new Uint32Array(n); R.listo = true; COL.ver++;
}
const firma = L => { let h = L.length; for (const m of L) h = (h * 31 + m.id * 7 + (m.isInstancedMesh ? m.count : 0)) | 0; return h; };
/* mantiene las baldosas a menos de r metros de (x, y); devuelve cuántas faltan. Con `lejos` prepara además, sin prisa y una sola vez, las que
   quedan hasta esa distancia: las usa el tráfico (trafico.js) para asentar sus carros en la calzada */
export function preparaCol(x, y, ms, r = 34, lejos = 0) {
  const now = performance.now(), fin = now + ms, nec = [], aro = [];
  if (!COL.busca && now - COL.candT > 900) COL.busca = candidatas();
  if (COL.busca) { const f = COL.cand.length ? now + Math.min(ms, 1.5) : Infinity; do { if (COL.busca.next().done) { COL.busca = null; break; } } while (performance.now() < f); }
  const D = Math.max(r, lejos);
  for (let j = Math.floor((y - D) / RG); j <= Math.floor((y + D) / RG); j++) for (let i = Math.floor((x - D) / RG); i <= Math.floor((x + D) / RG); i++) { const k = i * 4096 + j, c = i * RG < x + r && i * RG + RG > x - r && j * RG < y + r && j * RG + RG > y - r; let R = COL.reg.get(k); if (!R) { R = { k, x: i * RG, y: j * RG, sig: null, listo: false, n: 0, vis: null, H: null }; COL.reg.set(k, R); } R.uso = now; (c ? nec : aro).push(R); }
  if (COL.rev) { COL.rev = false; COL.repasa = new Set(COL.reg.values()); }
  { let una = false; for (const R of nec.concat(aro)) { if (COL.obra && COL.obra.R === R) continue; if (R.sig !== null) { if (una || !COL.repasa || !COL.repasa.delete(R) || aro.includes(R)) continue; una = true; } else if (aro.includes(R)) { if (una) continue; una = true; }   /* las de debajo, ya; el resto, una por cuadro */
    const L = COL.cand.filter(m => toca(m, R.x, R.y)), s = firma(L); if (s !== R.sig) { R.sig = s; R.L = L; R.pide = true; } } }
  while (performance.now() < fin) {
    if (!COL.obra) { let b = null, bd = 1e9; const elige = (L, m) => { for (const R of L) if (R.pide) { const d = Math.hypot(R.x + 32 - x, R.y + 32 - y) + (R.listo ? m : 0); if (d < bd) { bd = d; b = R; } } }; elige(nec, 500); if (!b || b.listo) elige(aro, 900); if (!b) break; b.pide = false; COL.obra = { R: b, it: obra(b, b.L) }; }
    if (COL.obra.it.next().done) { COL.obra.R.L = null; COL.obra = null; }
  }
  if (COL.reg.size > 24 + aro.length * 2) for (const [k, R] of COL.reg) if (now - R.uso > 20000 && !(COL.obra && COL.obra.R === R)) COL.reg.delete(k);
  return nec.reduce((a, R) => a + (R.listo ? 0 : 1), 0);
}

/* los triángulos y los troncos a mano: se recogen en un cuadro de 11 m y se renuevan al andar */
const L9 = new Float64Array(CAP * 9), Lz = new Float64Array(CAP * 3); let Ln = 0, lx = 1e9, ly = 1e9, lv = -1, lt = 0, lD = 0, marca = 1; const TR = [], HU = [];
export function recoge(x, y, D = 5.6) {
  const now = performance.now(); if (Math.abs(x - lx) < 1.5 && Math.abs(y - ly) < 1.5 && lv === COL.ver && lD === D && now - lt < 1500) return; lD = D; lx = x; ly = y; lv = COL.ver; lt = now; Ln = 0; TR.length = HU.length = 0; const x0 = x - D, x1 = x + D, y0 = y - D, y1 = y + D; marca++;
  for (let j = Math.floor(y0 / RG); j <= Math.floor(y1 / RG); j++) for (let i = Math.floor(x0 / RG); i <= Math.floor(x1 / RG); i++) { const R = COL.reg.get(i * 4096 + j); if (!R || !R.listo) continue;
    for (let q = 0; q < R.H.length; q += 6) { const H = R.H; if (Math.max(H[q], H[q + 2], H[q + 4]) > x0 && Math.min(H[q], H[q + 2], H[q + 4]) < x1 && Math.max(H[q + 1], H[q + 3], H[q + 5]) > y0 && Math.min(H[q + 1], H[q + 3], H[q + 5]) < y1) HU.push(H.subarray(q, q + 6)); }
    const a0 = clamp(Math.floor((x0 - R.x) / BN), 0, NB - 1), a1 = clamp(Math.floor((x1 - R.x) / BN), 0, NB - 1), b0 = clamp(Math.floor((y0 - R.y) / BN), 0, NB - 1), b1 = clamp(Math.floor((y1 - R.y) / BN), 0, NB - 1), T = R.T;
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) for (let q = R.S[b * NB + a]; q < R.S[b * NB + a + 1]; q++) { const k = R.X[q]; if (R.vis[k] === marca) continue; R.vis[k] = marca; const o = k * 9; if (Math.max(T[o], T[o + 3], T[o + 6]) < x0 || Math.min(T[o], T[o + 3], T[o + 6]) > x1 || Math.max(T[o + 1], T[o + 4], T[o + 7]) < y0 || Math.min(T[o + 1], T[o + 4], T[o + 7]) > y1) continue; if (Ln >= CAP) continue;
      const p = Ln * 9; for (let e = 0; e < 9; e++) L9[p + e] = T[o + e]; const ux = L9[p + 3] - L9[p], uy = L9[p + 4] - L9[p + 1], uz = L9[p + 5] - L9[p + 2], wx = L9[p + 6] - L9[p], wy = L9[p + 7] - L9[p + 1], wz = L9[p + 8] - L9[p + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz); if (l < 1e-7) continue;
      Lz[Ln * 3] = Math.min(L9[p + 2], L9[p + 5], L9[p + 8]); Lz[Ln * 3 + 1] = Math.max(L9[p + 2], L9[p + 5], L9[p + 8]); Lz[Ln * 3 + 2] = Math.abs(nz) / l; Ln++; } }
  for (const B of ARB.B.values()) { if (!B.fijo && (Math.abs(B.x - x) > 140 || Math.abs(B.y - y) > 140)) continue; for (const t of B.T) if (Math.abs(t.x - x) < D + 1.4 && Math.abs(t.y - y) < D + 1.4 && t.gr.S.tipo !== 'm') { const e = t.m, al = Math.hypot(e[4], e[5], e[6]); TR.push({ x: t.x, y: t.y, z: e[13] - .5, h: 1e3, r: t.gr.S.tipo === 'g' ? .5 : clamp(al * .28, .12, .55) }); } }
}
export const cuantos = () => Ln;
const enTri = (x, y, ax, ay, bx, by, cx, cy) => { const a = (bx - ax) * (y - ay) - (by - ay) * (x - ax), b = (cx - bx) * (y - by) - (cy - by) * (x - bx), c = (ax - cx) * (y - cy) - (ay - cy) * (x - cx); return (a >= -1e-9 && b >= -1e-9 && c >= -1e-9) || (a <= 1e-9 && b <= 1e-9 && c <= 1e-9); };
/* altura del piso bajo (x, y) a la que se llega desde z: lo más alto que quede por debajo de z + sube */
export function piso(x, y, z, sube) {
  let best = -1e9; const top = z + sube;
  for (let k = 0; k < Ln; k++) { if (Lz[k * 3] > top || Lz[k * 3 + 1] < best || Lz[k * 3 + 2] < .45) continue; const o = k * 9, ax = L9[o], ay = L9[o + 1], bx = L9[o + 3], by = L9[o + 4], cx = L9[o + 6], cy = L9[o + 7]; if (!enTri(x, y, ax, ay, bx, by, cx, cy)) continue;
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-9) continue; const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, w = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d, h = u * L9[o + 2] + w * L9[o + 5] + (1 - u - w) * L9[o + 8]; if (h <= top && h > best) best = h; }
  /* el relieve: no cuenta donde una calle deprimida lo abre, ni para quien ya va por debajo (un túnel, un cajón) */
  let g = gzDraw(x, y); if (z > g - 1.1 && !HU.some(h => enTri(x, y, h[0], h[1], h[2], h[3], h[4], h[5]))) { if (g > best) best = g; }
  return best > -1e8 ? best : Math.min(z, gz(x, y));
}
/* lo mismo que piso(), preguntando directamente a la baldosa, en cualquier sitio donde esté preparada; null si no lo está. Sirve a muchos carros a la vez */
export const listaEn = (x, y) => { const R = COL.reg.get(Math.floor(x / RG) * 4096 + Math.floor(y / RG)); return !!R && R.listo; };
export function pisoEn(x, y, z, sube) {
  const R = COL.reg.get(Math.floor(x / RG) * 4096 + Math.floor(y / RG)); if (!R || !R.listo) return null; const T = R.T, c = clamp(((y - R.y) / BN) | 0, 0, NB - 1) * NB + clamp(((x - R.x) / BN) | 0, 0, NB - 1), top = z + sube; let best = -1e9;
  for (let q = R.S[c]; q < R.S[c + 1]; q++) { const o = R.X[q] * 9, ax = T[o], ay = T[o + 1], bx = T[o + 3], by = T[o + 4], cx = T[o + 6], cy = T[o + 7]; if (!enTri(x, y, ax, ay, bx, by, cx, cy)) continue; const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-6) continue;
    const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, w = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d, h = u * T[o + 2] + w * T[o + 5] + (1 - u - w) * T[o + 8]; if (h <= top && h > best) best = h; }
  const g = gzDraw(x, y); if (g > best && z > g - 1.1) { let hueco = false; for (let q = 0; q < R.H.length && !hueco; q += 6) hueco = enTri(x, y, R.H[q], R.H[q + 1], R.H[q + 2], R.H[q + 3], R.H[q + 4], R.H[q + 5]); if (!hueco) best = g; }
  return best > -1e8 ? best : null;
}
/* punto del triángulo k más cercano a (px, py, pz) */
const cp = [0, 0, 0];
function cerca(k, px, py, pz) {
  const o = k * 9, ax = L9[o], ay = L9[o + 1], az = L9[o + 2], abx = L9[o + 3] - ax, aby = L9[o + 4] - ay, abz = L9[o + 5] - az, acx = L9[o + 6] - ax, acy = L9[o + 7] - ay, acz = L9[o + 8] - az, apx = px - ax, apy = py - ay, apz = pz - az, pon = (u, w) => { cp[0] = ax + abx * u + acx * w; cp[1] = ay + aby * u + acy * w; cp[2] = az + abz * u + acz * w; };
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) return pon(0, 0);
  const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) return pon(1, 0);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return pon(d1 / (d1 - d3), 0);
  const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) return pon(0, 1);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return pon(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return pon(1 - w, w); }
  const dn = 1 / (va + vb + vc); pon(vb * dn, vc * dn);
}
/* saca del muro a una persona de radio r y altura h con los pies en p.z; lo que no llega a `sube` no es muro, es escalón. Devuelve si tocó algo y si dio con la cabeza */
export function empuja(p, r, h, sube) {
  /* por una puerta automática se pasa aunque el vidrio se vea cerrado: { x, y, ux, uy, ml, ma } = centro, eje de la pared, medio ancho y medio fondo */
  for (const q of COL.pasos) { const dx = p.x - q.x, dy = p.y - q.y; if (Math.abs(dx * q.ux + dy * q.uy) < q.ml && Math.abs(-dx * q.uy + dy * q.ux) < q.ma) return 0; }
  let toco = 0; const E = [p.z + sube + r * .9, p.z + h * .58, p.z + h - r];
  for (let it = 0; it < 3; it++) { let mov = false;
    for (const ez of E) for (let k = 0; k < Ln; k++) { if (Lz[k * 3] > ez + r || Lz[k * 3 + 1] < ez - r || Lz[k * 3 + 2] > .72) continue; cerca(k, p.x, p.y, ez); const dx = p.x - cp[0], dy = p.y - cp[1], dz = ez - cp[2], d2 = dx * dx + dy * dy + dz * dz; if (d2 >= r * r) continue;
      const dh = Math.hypot(dx, dy), lim = Math.sqrt(Math.max(0, r * r - dz * dz)); if (dh < 1e-5) continue; const e = lim - dh; if (e <= 1e-4) continue; p.x += dx / dh * e; p.y += dy / dh * e; mov = true; toco |= 1; }
    for (const t of TR) { const dx = p.x - t.x, dy = p.y - t.y, d = Math.hypot(dx, dy), R = r + t.r; if (d < R && p.z + h > t.z) { const e = R - d; p.x += (d > 1e-4 ? dx / d : 1) * e; p.y += (d > 1e-4 ? dy / d : 0) * e; mov = true; toco |= 1; } }
    if (!mov) break; }
  return toco;
}
/* ¿hay techo encima de la cabeza, entre z y z + d? */
export function techo(x, y, z, d) { for (let k = 0; k < Ln; k++) { if (Lz[k * 3 + 2] < .45 || Lz[k * 3] > z + d || Lz[k * 3 + 1] < z) continue; const o = k * 9; if (!enTri(x, y, L9[o], L9[o + 1], L9[o + 3], L9[o + 4], L9[o + 6], L9[o + 7])) continue; const m = (L9[o + 2] + L9[o + 5] + L9[o + 8]) / 3; if (m > z && m < z + d) return true; } return false; }
/* cuánto avanza un rayo (dirección unitaria) antes de topar con algo, hasta len */
export function rayo(ox, oy, oz, dx, dy, dz, len) {
  let best = len;
  for (let k = 0; k < Ln; k++) { const o = k * 9, ax = L9[o], ay = L9[o + 1], az = L9[o + 2], e1x = L9[o + 3] - ax, e1y = L9[o + 4] - ay, e1z = L9[o + 5] - az, e2x = L9[o + 6] - ax, e2y = L9[o + 7] - ay, e2z = L9[o + 8] - az, hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, a = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(a) < 1e-9) continue;
    const f = 1 / a, sx = ox - ax, sy = oy - ay, sz = oz - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = f * (dx * qx + dy * qy + dz * qz); if (w < 0 || u + w > 1) continue; const t = f * (e2x * qx + e2y * qy + e2z * qz); if (t > .02 && t < best) best = t; }
  return best;
}
/* lo mismo que rayo(), en cualquier sitio con la baldosa preparada y con la normal de lo que toca: para lo que se lanza (golpe.js). El tramo es corto. Devuelve { t, n } o null */
export function rayoEn(x, y, z, dx, dy, dz, len) {
  let best = len, n = null; const X = x + dx * len, Y = y + dy * len;
  for (let j = Math.floor(Math.min(y, Y) / BN); j <= Math.floor(Math.max(y, Y) / BN); j++) for (let i = Math.floor(Math.min(x, X) / BN); i <= Math.floor(Math.max(x, X) / BN); i++) {
    const a = Math.floor(i / NB), b = Math.floor(j / NB), R = COL.reg.get(a * 4096 + b); if (!R || !R.listo) continue; const T = R.T, c = (j - b * NB) * NB + i - a * NB;
    for (let q = R.S[c]; q < R.S[c + 1]; q++) { const o = R.X[q] * 9, ax = T[o], ay = T[o + 1], az = T[o + 2], e1x = T[o + 3] - ax, e1y = T[o + 4] - ay, e1z = T[o + 5] - az, e2x = T[o + 6] - ax, e2y = T[o + 7] - ay, e2z = T[o + 8] - az, hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, d = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(d) < 1e-9) continue;
      const f = 1 / d, sx = x - ax, sy = y - ay, sz = z - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = f * (dx * qx + dy * qy + dz * qz); if (w < 0 || u + w > 1) continue; const t = f * (e2x * qx + e2y * qy + e2z * qz); if (t < 0 || t >= best) continue;
      const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x, l = (nx * dx + ny * dy + nz * dz > 0 ? -1 : 1) / Math.hypot(nx, ny, nz); best = t; n = [nx * l, ny * l, nz * l]; } }
  /* el relieve, salvo donde lo abre una calle deprimida o si ya se va por debajo */
  const g = gzDraw(X, Y); if (z + dz * len < g && z > gzDraw(x, y) - .5) { const R = COL.reg.get(Math.floor(X / RG) * 4096 + Math.floor(Y / RG)); let hueco = false; if (R && R.listo) for (let q = 0; q < R.H.length && !hueco; q += 6) hueco = enTri(X, Y, R.H[q], R.H[q + 1], R.H[q + 2], R.H[q + 3], R.H[q + 4], R.H[q + 5]);
    if (!hueco) { const g0 = gzDraw(x, y), a = Math.max(0, z - g0), b = g - (z + dz * len), t = len * a / (a + b || 1); if (t < best) { best = t; const e = .5, gx = (gzDraw(X + e, Y) - gzDraw(X - e, Y)) / (2 * e), gy = (gzDraw(X, Y + e) - gzDraw(X, Y - e)) / (2 * e), l = Math.hypot(gx, gy, 1); n = [-gx / l, -gy / l, 1 / l]; } } }
  return n ? { t: best, n } : null;
}
/* los troncos a menos de r metros, como cilindros */
export function troncosCerca(x, y, r) { const L = []; for (const B of ARB.B.values()) for (const t of B.T) if (Math.abs(t.x - x) < r && Math.abs(t.y - y) < r && t.gr.S.tipo !== 'm') { const e = t.m, al = Math.hypot(e[4], e[5], e[6]); L.push({ x: t.x, y: t.y, z: e[13] - .5, r: t.gr.S.tipo === 'g' ? .4 : clamp(al * .28, .12, .55) * .8, alto: 4 }); } return L; }
/* saca a p de una caja orientada (un coche del tren, una cabina): centro, adelante unitario en planta, medio largo, medio ancho */
export function empujaCaja(p, r, cx, cy, fx, fy, ml, ma) { const dx = p.x - cx, dy = p.y - cy, a = dx * fx + dy * fy, b = -dx * fy + dy * fx, ea = ml + r - Math.abs(a), eb = ma + r - Math.abs(b); if (ea <= 0 || eb <= 0) return false; if (ea < eb) { const s = a < 0 ? -1 : 1; p.x += fx * ea * s; p.y += fy * ea * s; } else { const s = b < 0 ? -1 : 1; p.x += -fy * eb * s; p.y += fx * eb * s; } return true; }
/* lo mismo contra una caja orientada en planta: centro, adelante unitario, medios largo, ancho y alto */
export function rayoCaja(ox, oy, oz, dx, dy, dz, len, cx, cy, cz, fx, fy, ml, ma, mh) {
  const px = ox - cx, py = oy - cy, O = [px * fx + py * fy, -px * fy + py * fx, oz - cz], Q = [dx * fx + dy * fy, -dx * fy + dy * fx, dz], M = [ml, ma, mh]; let t0 = 0, t1 = len;
  for (let k = 0; k < 3; k++) { if (Math.abs(Q[k]) < 1e-9) { if (Math.abs(O[k]) > M[k]) return len; continue; } let a = (-M[k] - O[k]) / Q[k], b = (M[k] - O[k]) / Q[k]; if (a > b) [a, b] = [b, a]; if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return len; }
  return t0;
}
