/* El tráfico: carros que circulan por las calles del mapa alrededor de quien mira. Respetan su carril y el sentido, frenan detrás de otro, se turnan
   en los cruces, esperan el tren, esquivan lo que está parqueado y se detienen si alguien se les para al frente.

   · La red sale de W.ways: un tramo entre dos nudos es una arista; cada arista se muestrea cada 4 m la primera vez que hace falta.
   · La cota es la que dibuja la ciudad (misma fórmula que city.js). Donde ya hay baldosas de choque (colision.js) se mide de verdad, y de paso se
     comprueba que el carril cae sobre calzada: las avenidas rehechas a mano no siempre van por el eje del mapa.
   · Cada carro persigue un punto de su carril unos metros adelante, así que toma las curvas y vuelve a su carril tras un golpe sin casos aparte.

   main.js llama a pasoTrafico(dt, x, y, cam) en cada cuadro. Los carros los dibuja carros.js. conducir.js toma de aquí los que se roban y deja los abandonados. */
import * as THREE from 'three';
import { clamp, lerp, hash2, angDiff } from '../util.js';
import { W, M, CELL, gz, sinkAt } from '../world.js';
import { suelo } from '../gfx/bloques.js';
import { G } from '../gfx/scene.js';
import { PROPS } from '../gfx/props.js';
import { T as VIA } from '../track.js';
import { ficha, vivo, modelo, rueda } from '../gfx/carros.js';
import { pisoEn, listaEn } from './colision.js';
import { MOTOS, fichaMoto, updateMotos } from '../gfx/motos.js';

const movil = matchMedia('(pointer:coarse)').matches, PASO = 4, RMIN = 55, RMAX = 250, RFUERA = 330, CUPO = movil ? 26 : 56, VCLASE = [13.5, 10.5, 7.5], FRENO = 3.2;
/* autos: los que circulan · sueltos: los que alguien dejó tirados · mio: el que conduce la persona (conducir.js) · peaton: la persona cuando va a pie */
export const TRA = { on: true, autos: [], sueltos: [], mio: null, peaton: null, pito: null, cae: null, aristas: 0, cupo: CUPO };
const NUDO = new Map(), REJA = new Map(), CR = 120, claveR = (x, y) => Math.floor(x / CR) * 4096 + Math.floor(y / CR); let hecha = false, idc = 1;

/* ───────── la red ───────── */
/* los tramos retocados a mano no traen número de nudo: ahí manda la posición */
const clave = (P, k) => P.nid && P.nid[k] >= 0 ? P.nid[k] : Math.round(P[k * 2] * 4) + ',' + Math.round(P[k * 2 + 1] * 4);
function red() {
  hecha = true; const brazos = new Map(), sirve = P => P.cls <= 2 && !P.rio && !P.park && !P.bus && !(P.fl & 128) && P.hw >= 2 && P.length >= 4;
  const L = W.ways.filter(sirve); for (const P of L) { const n = P.length / 2; for (let k = 0; k < n; k++) { const i = clave(P, k); brazos.set(i, (brazos.get(i) || 0) + (k === 0 || k === n - 1 ? 1 : 2)); } }
  for (const P of L) { const n = P.length / 2; let a = 0; for (let k = 1; k < n; k++) { if (k < n - 1 && brazos.get(clave(P, k)) === 2) continue;
      let l = 0; for (let q = a + 1; q <= k; q++) l += Math.hypot(P[q * 2] - P[q * 2 - 2], P[q * 2 + 1] - P[q * 2 - 1]); if (l < .5) { a = k; continue; }
      const e = { P, a, b: k, L: l, cls: P.cls, hw: P.hw, uno: !!(P.fl & 1), na: clave(P, a), nb: clave(P, k), n: 0, van: [0, 0] }; TRA.aristas++;
      for (const [i, d] of [[e.na, 1], [e.nb, -1]]) { let N = NUDO.get(i); if (!N) NUDO.set(i, N = { L: [], x: P[(d > 0 ? a : k) * 2], y: P[(d > 0 ? a : k) * 2 + 1], hw: 0, pasa: null, t: 0 }); N.L.push({ e, d }); if (e.hw > N.hw) N.hw = e.hw; }
      const vis = new Set(); for (let q = a; q <= k; q++) { const x = P[q * 2], y = P[q * 2 + 1], m = q > a ? Math.ceil(Math.hypot(x - P[q * 2 - 2], y - P[q * 2 - 1]) / 60) : 1; for (let j = 1; j <= m; j++) { const f = q > a ? j / m : 1, c = claveR(q > a ? lerp(P[q * 2 - 2], x, f) : x, q > a ? lerp(P[q * 2 - 1], y, f) : y); if (vis.has(c)) continue; vis.add(c); (REJA.get(c) || REJA.set(c, []).get(c)).push(e); } }
      a = k; } }
  /* de un callejón no se sale: por dónde se puede seguir desde cada punta */
  for (let v = 0; v < 6; v++) for (const N of NUDO.values()) for (const q of N.L) { const M2 = NUDO.get(q.d > 0 ? q.e.nb : q.e.na); if (!M2.L.some(r => r.e !== q.e && !r.ciega && !(r.e.uno && r.d < 0))) q.ciega = true; }
}
/* puntos cada 4 m: posición, tangente, cota; pf guarda, por sentido, la corrección medida del carril */
function muestrea(e) {
  if (e.n) return e; const P = e.P, n = e.n = Math.max(2, Math.ceil(e.L / PASO) + 1), X = e.X = new Float32Array(n), Y = e.Y = new Float32Array(n), Z = e.Z = new Float32Array(n), TX = e.TX = new Float32Array(n), TY = e.TY = new Float32Array(n); e.ds = e.L / (n - 1); e.med = new Uint8Array(n); e.of = [new Float32Array(n), new Float32Array(n)];
  let tot = 0, ini = 0; const m = P.length / 2; for (let k = 1; k < m; k++) { tot += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]); if (k === e.a) ini = tot; }
  let k = e.a, s0 = 0, l = Math.hypot(P[k * 2 + 2] - P[k * 2], P[k * 2 + 3] - P[k * 2 + 1]); const V = M.viaducto, puente = !!(P.fl & 2), zA = gz(P[0], P[1]), zB = gz(P[m * 2 - 2], P[m * 2 - 1]);
  for (let i = 0; i < n; i++) { const s = i * e.ds; while (k < e.b - 1 && s > s0 + l) { s0 += l; k++; l = Math.hypot(P[k * 2 + 2] - P[k * 2], P[k * 2 + 3] - P[k * 2 + 1]); } const f = l > 0 ? clamp((s - s0) / l, 0, 1) : 0, x = X[i] = lerp(P[k * 2], P[k * 2 + 2], f), y = Y[i] = lerp(P[k * 2 + 1], P[k * 2 + 3], f), lf = lerp(P.lift[k], P.lift[k + 1], f);
    if (P.viad && V) { const a = V.p[0], b = V.p[V.p.length - 1], ux = b[0] - a[0], uy = b[1] - a[1]; Z[i] = lerp(V.za, V.zb, clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy), 0, 1)) - .1; }
    else if (puente) Z[i] = Math.max(gz(x, y) + .08, lerp(zA, zB, tot ? (ini + s) / tot : 0) + .35 + lf); else Z[i] = (lf > .3 || P.sinks ? gz(x, y) : suelo(x, y)) + lf - sinkAt(P, ini + s) + .08; }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], q = Math.hypot(dx, dy) || 1; TX[i] = dx / q; TY[i] = dy / q; }
  /* carril: en doble sentido, el centro de la mitad derecha; en sentido único, uno de los dos si caben */
  e.carril = e.uno ? (e.hw >= 3.2 ? [-e.hw / 2, e.hw / 2] : [0]) : [Math.min(e.hw / 2, e.hw - 1.15)]; if (e.hw > 5.2 && !e.uno) e.carril = [e.hw * .27, e.hw * .72]; if (e.hw > 8 && e.uno) e.carril = [-e.hw * .6, -e.hw * .2, e.hw * .2, e.hw * .6]; return e;
}
/* mide la calzada en la muestra i. Sube la cota a la de verdad y, si el carril pisa un andén o un separador, busca el sitio llano más cercano */
function mide(e, i) {
  if (e.med[i]) return; const x = e.X[i], y = e.Y[i], tx = e.TX[i], ty = e.TY[i]; if (!listaEn(x + ty * e.hw, y - tx * e.hw) || !listaEn(x - ty * e.hw, y + tx * e.hw)) return; e.med[i] = 1;
  const H = [], r = e.hw + 3.6, n = Math.ceil(r / .4), z = e.Z[i]; for (let k = -n; k <= n; k++) { const o = k * .4, h = pisoEn(x + ty * o, y - tx * o, z, 1.1); H.push(h === null || h < z - 1.4 ? null : h); }
  const llano = o => { const c = Math.round(o / .4) + n; let a = 1e9, b = -1e9, s = 0; for (let k = c - 2; k <= c + 2; k++) { const h = H[k]; if (h == null) return null; const q = h - (k - c) * ((H[Math.min(H.length - 1, c + 2)] || h) - (H[Math.max(0, c - 2)] || h)) / 4; if (q < a) a = q; if (q > b) b = q; s += h; } const p = Math.abs((H[c + 2] - H[c - 2]) / 1.6); return b - a < .075 && p < .16 ? s / 5 : null; };
  let zs = 0, nz = 0; for (const d of [0, 1]) { if (d && e.uno) { e.of[1][i] = 0; continue; } const sg = d ? -1 : 1; let b = null; for (const c of e.carril) { const o0 = c * sg; if (llano(o0) !== null) { b = 0; zs += llano(o0); nz++; break; } }
    if (b === null) { const o0 = e.carril[0] * sg; for (let k = 1; k <= 9 && b === null; k++) for (const s of [1, -1]) { const o = o0 + k * .4 * s, h = Math.abs(o) < r - .8 ? llano(o) : null; if (h !== null && (e.uno || o * sg > .5)) { b = (o - o0) * sg; zs += h; nz++; break; } } }
    e.of[d][i] = b || 0; }
  if (nz) e.Z[i] = zs / nz;
}

/* ───────── un punto de la ruta ───────── */
const pp = { x: 0, y: 0, z: 0, tx: 0, ty: 0, i: 0 };
/* a s metros del principio de la arista (en el sentido d), desviado o a la derecha */
function punto(e, d, s, o, q = pp) {
  muestrea(e); const u = clamp((d > 0 ? s : e.L - s) / e.ds, 0, e.n - 1), i = Math.min(e.n - 2, u | 0), f = u - i, tx = lerp(e.TX[i], e.TX[i + 1], f) * d, ty = lerp(e.TY[i], e.TY[i + 1], f) * d, l = Math.hypot(tx, ty) || 1, of = e.of[d > 0 ? 0 : 1], w = o + lerp(of[i], of[i + 1], f);
  q.tx = tx / l; q.ty = ty / l; q.x = lerp(e.X[i], e.X[i + 1], f) + q.ty * w; q.y = lerp(e.Y[i], e.Y[i + 1], f) - q.tx * w; q.z = lerp(e.Z[i], e.Z[i + 1], f); q.i = i; return q;
}
/* lo mismo siguiendo la ruta del carro más allá de su arista */
function ruta(c, s, o, q) { let e = c.e, d = c.d, k = 0; while (s > e.L && k < c.ruta.length) { s -= e.L; e = c.ruta[k].e; d = c.ruta[k].d; o = k === 0 && c.oSig !== null ? c.oSig : o; k++; } return punto(e, d, Math.min(s, e.L), o, q); }
const elige = (e, s) => { muestrea(e); const L = e.cls === 0 && W.carrilBus ? sinBus(e) : e.carril; return L[Math.floor(s * L.length) % L.length]; };
/* carriles de una avenida por los que no pasa el Megabús; si pasa por todos, lo más a la derecha que quepa */
function sinBus(e) {
  if (e.libres) return e.libres; const cerca = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < e.n; i++) { x0 = Math.min(x0, e.X[i]); x1 = Math.max(x1, e.X[i]); y0 = Math.min(y0, e.Y[i]); y1 = Math.max(y1, e.Y[i]); }
  for (const P of W.carrilBus) for (let k = 1; k < P.length; k++) { const [a, b] = P[k - 1], [c, d] = P[k]; if (Math.max(a, c) > x0 - 12 && Math.min(a, c) < x1 + 12 && Math.max(b, d) > y0 - 12 && Math.min(b, d) < y1 + 12) cerca.push([a, b, c - a, d - b, (c - a) ** 2 + (d - b) ** 2 || 1]); }
  const toca = o => { for (let i = 0; i < e.n; i++) { const x = e.X[i] + e.TY[i] * o, y = e.Y[i] - e.TX[i] * o; for (const [a, b, u, v, l] of cerca) { const f = clamp(((x - a) * u + (y - b) * v) / l, 0, 1); if (Math.hypot(a + u * f - x, b + v * f - y) < 2.35) return true; } } return false; };
  const L = cerca.length ? e.carril.filter(o => !toca(o)) : e.carril; return e.libres = L.length ? L : [Math.max(...e.carril, e.hw - 1)];
}
let conBus = false;
const finDe = (e, d) => NUDO.get(d > 0 ? e.nb : e.na);
function siguiente(c, e, d) {
  const N = finDe(e, d); muestrea(e); const i = d > 0 ? e.n - 1 : 0, tx = e.TX[i] * d, ty = e.TY[i] * d; let tot = 0; const O = [];
  for (const q of N.L) { if (q.e === e || q.ciega || (q.e.uno && q.d < 0) || (estrecha(q.e) && q.e.van[q.d > 0 ? 1 : 0] > 0)) continue; muestrea(q.e); const j = q.d > 0 ? 0 : q.e.n - 1, co = tx * q.e.TX[j] * q.d + ty * q.e.TY[j] * q.d; if (co < -.75) continue; const w = (co > .8 ? 5 : co > -.3 ? 1.5 : .3) * (q.e.cls === 0 ? 1.6 : q.e.cls === 1 ? 1.3 : 1); O.push([q, w]); tot += w; }
  let r = Math.random() * tot; for (const [q, w] of O) if ((r -= w) <= 0) return { e: q.e, d: q.d }; return null;
}
/* calles donde no caben dos carros de frente con algo parqueado: se recorren en un sentido a la vez */
const estrecha = e => !e.uno && e.hw < 2.8;

/* las motos no van todas por el centro del carril */
const carrilDe = (e, az, des) => { const o = elige(e, az); return des && !(e.cls === 0 && W.carrilBus) ? clamp(o + des, e.uno ? -e.hw + .7 : .6, Math.max(.6, e.hw - .7)) : o; };
/* ───────── poner y quitar ───────── */
function nuevo(e, d, s) {
  const r = Math.random(), moto = Math.random() < .36, taxi = !moto && Math.random() < .28, f = moto ? fichaMoto() : ficha(e.L * 3.1 + s + r * 971, r * 613, taxi), m = moto ? MOTOS[f.k] : modelo(f.k); muestrea(e); const az = Math.random(), des = moto ? Math.random() * 1.1 - .4 : 0, o = carrilDe(e, az, des), q = punto(e, d, s, o);
  const c = { id: idc++, moto, casco: f.casco, ropa: f.ropa, giro: 0, des, k: f.k, col: f.col, taxi: taxi ? 1 : 0, pla: (Math.random() * 16) | 0, L: m.L, W: m.W, H: m.H, e, d, s, o, o0: o, az, oSig: null, ruta: [], x: q.x, y: q.y, z: q.z, h: Math.atan2(q.tx, q.ty), v: 0, vq: 0, pend: 0, lado: 0, gen: .86 + Math.random() * .3, quieto: 0, gx: 0, gy: 0, susto: 0, mira: Math.random() * .3, est: null, m: new THREE.Matrix4(), pito: 0, nudo: null, vis: 0, traba: 0, freno: 0 };
  c.v = VCLASE[e.cls] * .6; e.van[d > 0 ? 0 : 1]++; alarga(c); return c;
}
function alarga(c) { let l = c.e.L - c.s; for (const r of c.ruta) l += r.e.L; while (l < 45 && c.ruta.length < 5) { const u = c.ruta[c.ruta.length - 1] || c, r = siguiente(c, u.e, u.d); if (!r) break; c.ruta.push(r); if (c.ruta.length === 1) c.oSig = carrilDe(r.e, c.az, c.des); l += r.e.L; } c.fin = c.ruta.length < 5 && l < 45 ? l : 1e9; }
function suelta(c) { c.e.van[c.d > 0 ? 0 : 1]--; if (c.nudo && c.nudo.pasa === c) c.nudo.pasa = null; c.nudo = null; }
export function quitaAuto(c) { const i = TRA.autos.indexOf(c); if (i >= 0) { TRA.autos.splice(i, 1); suelta(c); } const j = TRA.sueltos.indexOf(c); if (j >= 0) TRA.sueltos.splice(j, 1); }
const seVe = (x, y, cam) => { const dx = x - cam.x, dy = y - cam.y, d = Math.hypot(dx, dy); return d < 45 || (d < 210 && (dx * Math.sin(cam.yaw) + dy * Math.cos(cam.yaw)) / d > .45); };
let pobla0 = true, ux = 1e9, uy = 1e9;
function pobla(x, y, cam) {
  if (Math.hypot(x - ux, y - uy) > 400) pobla0 = true; ux = x; uy = y;
  for (let k = TRA.autos.length - 1; k >= 0; k--) { const c = TRA.autos[k], d = Math.hypot(c.x - x, c.y - y); if (d > RFUERA || (d > 60 && (c.quieto > 25 || c.fin < 6) && !seVe(c.x, c.y, cam)) || c.quieto > 90) quitaAuto(c); }
  let np = 0; for (const c of TRA.sueltos) if (c.parq) np++;
  for (let k = TRA.sueltos.length - 1; k >= 0; k--) { const c = TRA.sueltos[k]; if (Math.hypot(c.x - x, c.y - y) > (c.parq ? 210 : TRA.sueltos.length - np > 8 ? 120 : 900)) { TRA.sueltos.splice(k, 1); if (c.parq) c.parq.pq = false; } else if (c.parq && !c.fija && listaEn(c.x, c.y)) { c.fija = true; const g = pisoEn(c.x, c.y, c.z, 1); if (g !== null && Math.abs(g - c.z) < 1.2) { c.z = g; coloca(c); } } }
  parquea(x, y, cam);
  const falta = TRA.cupo - TRA.autos.length; if (falta <= 0) { pobla0 = false; return; }
  for (let t = 0; t < (pobla0 ? 260 : 10) && TRA.autos.length < TRA.cupo; t++) {
    const a = Math.random() * 6.283, r = lerp(pobla0 ? 18 : RMIN, RMAX, Math.sqrt(Math.random())), C = REJA.get(claveR(x + Math.sin(a) * r, y + Math.cos(a) * r)); if (!C) continue; const e = C[(Math.random() * C.length) | 0]; if (e.L < 14 || Math.random() > (e.cls === 0 ? 1 : e.cls === 1 ? .8 : .45)) continue;
    const d = e.uno || Math.random() < .5 ? 1 : -1; if (NUDO.get(d > 0 ? e.na : e.nb).L.find(q => q.e === e && q.d === d).ciega || (estrecha(e) && e.van[d > 0 ? 1 : 0])) continue; const s = 6 + Math.random() * (e.L - 12), q = punto(e, d, s, elige(e, .3)), dd = Math.hypot(q.x - x, q.y - y);
    if (dd > RMAX || dd < (pobla0 ? 16 : RMIN) || (!pobla0 && seVe(q.x, q.y, cam)) || VIA.X && cruza(q.x, q.y, 14)) continue; const { x: X, y: Y } = q; if (TRA.autos.some(c => Math.hypot(c.x - X, c.y - Y) < 13) || TRA.sueltos.some(c => Math.hypot(c.x - X, c.y - Y) < 9) || (TRA.mio && Math.hypot(TRA.mio.x - X, TRA.mio.y - Y) < 25) || (W.carrosCerca && W.carrosCerca(X, Y, 3.4).length)) continue;
    TRA.autos.push(nuevo(e, d, s)); }
  pobla0 = false;
}
/* filas de motos parqueadas junto al andén: cada tramo decide una vez si las tiene */
function parquea(x, y, cam) {
  let n = 0; for (const c of TRA.sueltos) if (c.parq) n++; for (let t = 0; t < (pobla0 ? 160 : 6) && n < (movil ? 14 : 34); t++) {
    const a = Math.random() * 6.283, r = Math.random() * 170, C = REJA.get(claveR(x + Math.sin(a) * r, y + Math.cos(a) * r)); if (!C) continue; const e = C[(Math.random() * C.length) | 0]; if (e.pq || e.L < 34 || e.cls === 0 || e.hw < 2.9 || e.P.viad || (e.P.fl & 2)) continue;
    const u = hash2(e.X ? e.L : e.L, e.P[0]); if (u > .4) { e.pq = true; continue; } const d = e.uno || u < .2 ? 1 : -1, s0 = 13 + hash2(e.P[1], e.L) * (e.L - 30), N = 1 + ((u * 37) % 3 | 0), F = []; let ve = false;
    for (let k = 0; k < N; k++) { const q = punto(e, d, s0 + k * 2.15, e.hw - .42), X = q.x, Y = q.y, z = q.z, h = Math.atan2(q.tx, q.ty), za = punto(e, d, s0 + k * 2.15 + 1, 0).z, dd = Math.hypot(X - x, Y - y); if (dd > 190 || dd < 5 || (!pobla0 && seVe(X, Y, cam))) { ve = true; break; } if (cruza(X, Y, 12) || (W.carrosCerca && W.carrosCerca(X, Y, 3.6).length)) continue; const f = fichaMoto(), m = MOTOS[f.k], g = pisoEn(X, Y, z, .6); F.push({ moto: true, k: f.k, col: f.col, casco: f.casco, ropa: f.ropa, taxi: 0, pla: 0, L: m.L, W: m.W, H: m.H, x: X, y: Y, z: g !== null && Math.abs(g - z) < 1 ? g : z, h: h + Math.random() * .16 - .08, v: 0, pend: Math.atan(za - z), lado: -.15, giro: -.35, m: new THREE.Matrix4(), gx: 0, gy: 0, freno: 0, parq: e }); }
    if (ve) continue; e.pq = true; for (const c of F) { coloca(c); TRA.sueltos.push(c); n++; } }
}
/* paso a nivel a menos de r metros; los devuelve con su barrera */
let PN = null; function cruza(x, y, r) { if (!PN) PN = PROPS.gates.map(g => ({ g, x: VIA.X[Math.round(g.s / 10)], y: VIA.Y[Math.round(g.s / 10)], h: VIA.YAW[Math.round(g.s / 10)] })); for (const p of PN) if (Math.abs(p.x - x) < r && Math.abs(p.y - y) < r) return p; return null; }

/* ───────── lo que estorba ───────── */
const OB = [];
function estorbos(x, y) {
  OB.length = 0; const caja = (c, v) => ({ c, x: c.x, y: c.y, z: c.z, fx: Math.sin(c.h), fy: Math.cos(c.h), ml: c.L / 2, ma: c.W / 2, v });
  for (const c of TRA.autos) OB.push(c.ob = caja(c, c.v)); for (const c of TRA.sueltos) OB.push(caja(c, 0)); if (TRA.mio) { const b = caja(TRA.mio, TRA.mio.v); b.mio = true; OB.push(b); }
  if (TRA.peaton) { const p = TRA.peaton; OB.push({ c: p, x: p.x, y: p.y, z: p.z, fx: 0, fy: 1, ml: .55, ma: .55, v: 0, gente: true }); }
  if (W.busesCerca) for (const b of W.busesCerca(x, y, 300)) OB.push({ c: b, x: b.x, y: b.y, z: b.z, fx: b.fx, fy: b.fy, ml: b.largo / 2, ma: b.ancho / 2, v: b.v || 0 });
  cruza(0, 0, 0); for (const p of PN) if (p.g.a < .8 && Math.abs(p.x - x) < 400 && Math.abs(p.y - y) < 400) OB.push({ c: p, x: p.x, y: p.y, z: suelo(p.x, p.y), fx: Math.sin(p.h), fy: Math.cos(p.h), ml: 12, ma: 3.4, v: 0, tren: true });
}

/* W.semaforos (gfx/semaforos.js): [{ x, y, r, cruz, accesos: [{ h, estado, cruz }] }], h es el rumbo de quien entra y cruz lo que mide de medio ancho la calle que
   va a cruzar. El centro no siempre es un nudo del mapa: cada arista guarda por qué cruces con semáforo pasa y a qué altura. Sin semáforo, se turnan */
function semDe(e) {
  const S = W.semaforos, n = S ? S.length : 0; if (e.semN === n) return e.sem; e.semN = n; e.sem = null; muestrea(e); const xm = e.X[e.n >> 1], ym = e.Y[e.n >> 1];
  for (let k = 0; k < n; k++) { const q = S[k]; if (Math.hypot(q.x - xm, q.y - ym) > e.L * .75 + 20) continue; let b = Math.max(6, Math.min(12, q.r || 0)), bi = -1; for (let i = 0; i < e.n; i++) { const d = Math.hypot(e.X[i] - q.x, e.Y[i] - q.y); if (d < b) { b = d; bi = i; } } if (bi >= 0) (e.sem = e.sem || []).push({ q, s: clamp(bi * e.ds + (q.x - e.X[bi]) * e.TX[bi] + (q.y - e.Y[bi]) * e.TY[bi], 0, e.L), tx: e.TX[bi], ty: e.TY[bi] }); }
  return e.sem;
}
/* metros hasta la raya del primer semáforo en rojo (o en ámbar, si da tiempo de parar) de la ruta; 1e9 si no hay */
function luzRoja(c, max, Ld) {
  let e = c.e, d = c.d, b = -c.s, k = 0; const vistos = []; for (;;) {
    for (const m of semDe(e) || []) { if (vistos.includes(m.q)) continue; const p = b + (d > 0 ? m.s : e.L - m.s), h = Math.atan2(m.tx * d, m.ty * d); if (p < 0) { vistos.push(m.q); continue; } let a = null, g = .8; for (const u of m.q.accesos) { const q = Math.abs(angDiff(u.h, h)); if (q < g) { g = q; a = u; } } vistos.push(m.q); if (!a) continue; const raya = p - (a.cruz || 4) - 2.3 - Ld; if (raya < -1.6 || raya > max) continue; if (a.estado === 'rojo' || (a.estado === 'ambar' && raya > c.v * c.v / (2 * FRENO))) return raya; }
    b += e.L; if (b > max + 16 || k >= c.ruta.length) return 1e9; e = c.ruta[k].e; d = c.ruta[k++].d; }
}

/* glorietas con prelación (P.anillo = su centro, en las calles que forman el anillo; se gira en contra del reloj): el que entra espera a que no
   venga nadie girando; el que ya va adentro no se turna con nadie */
const deAnillo = N => (N.ani === undefined ? N.ani = N.L.some(q => q.e.P.anillo) : N.ani);
function vieneGirando(N, c) {
  const q = N.L.find(q => q.e.P.anillo).e.P.anillo, an = Math.atan2(N.y - q[1], N.x - q[0]);
  for (const a of TRA.autos) { if (a === c || !a.e.P.anillo || Math.abs(a.x - N.x) > 26 || Math.abs(a.y - N.y) > 26) continue; let f = an - Math.atan2(a.y - q[1], a.x - q[0]); f -= Math.round(f / 6.28319) * 6.28319; if (f < -.16 || f > .3 + a.v * .065) continue;
    if (f > .1 && finDe(a.e, a.d) !== N && a.ruta[0] && !a.ruta[0].e.P.anillo) continue; return true; }   /* el que sale antes no estorba */
  return false;
}

/* ───────── conducir ───────── */
const qa = {}, qb = {};
function maneja(c, dt, cam) {
  const Ld = c.L / 2; c.mira -= dt; if (c.pito > 0) c.pito -= dt;
  /* el que va por una arista que ya se acabó sigue por la próxima */
  while (c.s > c.e.L && c.ruta.length) { c.e.van[c.d > 0 ? 0 : 1]--; c.s -= c.e.L; const r = c.ruta.shift(); c.e = r.e; c.d = r.d; c.e.van[c.d > 0 ? 0 : 1]++; c.o0 = c.oSig === null ? carrilDe(r.e, c.az, c.des) : c.oSig; c.o = c.o0; c.oSig = c.ruta[0] ? carrilDe(c.ruta[0].e, c.az, c.des) : null; } alarga(c);
  let vm = VCLASE[c.e.cls] * c.gen; const hasta = 6 + c.v * c.v / (2 * FRENO) + c.v * .5, max = Math.min(34, hasta + 5);
  /* parqueados y abandonados: de vez en cuando se busca por dónde pasar */
  if (c.mira <= 0) { c.mira = .3 + Math.random() * .15; c.fijo = []; const q = punto(c.e, c.d, c.s, 0, qa), L = W.carrosCerca ? W.carrosCerca(c.x, c.y, 24) : []; for (const u of TRA.sueltos) if (Math.hypot(u.x - c.x, u.y - c.y) < 24) L.push({ x: u.x, y: u.y, z: u.z, fx: Math.sin(u.h), fy: Math.cos(u.h), largo: u.L, ancho: u.W }); if (TRA.mio && Math.abs(TRA.mio.v) < .4 && TRA.mio.parado > 3) { const u = TRA.mio; L.push({ x: u.x, y: u.y, z: u.z, fx: Math.sin(u.h), fy: Math.cos(u.h), largo: u.L, ancho: u.W }); }
    for (const u of L) { if (Math.abs(u.z - c.z) > 2.2) continue; /* en el sistema de la calle, en el punto que le queda más cerca */ let b = 1e9, bs = 0; for (let s = Math.max(0, c.s - 6); s <= Math.min(c.e.L, c.s + 24); s += 2) { punto(c.e, c.d, s, 0, qa); const dd = Math.hypot(u.x - qa.x, u.y - qa.y); if (dd < b) { b = dd; bs = s; } } punto(c.e, c.d, bs, 0, qa); const al = (u.x - qa.x) * qa.tx + (u.y - qa.y) * qa.ty; if (Math.abs(al) > 6) continue; const co = Math.abs(u.fx * qa.tx + u.fy * qa.ty), si = Math.sqrt(Math.max(0, 1 - co * co)); c.fijo.push({ s: bs + al, o: (u.x - qa.x) * qa.ty - (u.y - qa.y) * qa.tx, ma: u.ancho / 2 * co + u.largo / 2 * si, ml: u.largo / 2 * co + u.ancho / 2 * si }); }
    const est = c.fijo.filter(u => u.s + u.ml > c.s - Ld - .5 && u.s - u.ml < c.s + Math.max(13, c.v * 2.2)), cabe = o => est.every(u => Math.abs(o - u.o) >= u.ma + c.W / 2 + .22), lim = c.e.hw - c.W / 2 - .05, viene = !c.e.uno && TRA.autos.some(a => a !== c && a.e === c.e && a.d !== c.d && c.e.L - a.s > c.s && c.e.L - a.s < c.s + 42); let b = null;
    for (let k = 0; k < 14 && b === null; k++) for (const s of [-1, 1]) { const o = c.o0 + s * k * .3; if (Math.abs(o) > lim && k) continue; if (viene && !c.e.uno && o < c.W / 2 + .1 && k && c.o > c.W / 2) continue; if (cabe(o)) { b = o; break; } } c.oq = b === null ? c.o0 : b; c.tapado = b === null; void q; }
  c.o += clamp((c.oq === undefined ? c.o0 : c.oq) - c.o, -dt * Math.max(.5, c.v * .4), dt * Math.max(.5, c.v * .4));
  /* curvas y cruces: cuánto gira la ruta más adelante */
  let dl = c.e.L - c.s, u = c; punto(c.e, c.d, c.e.L, 0, qa);
  for (let k = 0; k < c.ruta.length && dl < max; k++) { const r = c.ruta[k], N = finDe(u.e, u.d); punto(u.e, u.d, u.e.L, 0, qa); punto(r.e, r.d, 0, 0, qb); const g = Math.abs(angDiff(Math.atan2(qb.tx, qb.ty), Math.atan2(qa.tx, qa.ty))), vt = g > 1.1 ? 3.4 : g > .6 ? 4.6 : g > .28 ? 7 : 99; vm = Math.min(vm, Math.sqrt(vt * vt + 2 * 2.2 * Math.max(0, dl - 3)));
    if (deAnillo(N)) { if (!u.e.P.anillo && r.e.P.anillo) { const raya = dl - r.e.hw - .6 - Ld; if (raya > -1.2 && raya < hasta && vieneGirando(N, c)) vm = Math.min(vm, Math.sqrt(2 * FRENO * Math.max(0, raya))); } }   /* una glorieta: manda el que va girando */
    else if (N.L.length > 2) { const raya = dl - N.hw - 1.6 - Ld;   /* un cruce: pasa uno a la vez; los demás esperan antes de la bocacalle */
      if (c.nudo !== N && raya < hasta) { const p = N.pasa; if (!p || (p !== c && (TRA.autos.indexOf(p) < 0 || (p.e === u.e && p.d === u.d) || p.quieto > 5)) || p === c) { if (raya > -2 || !p) { if (!c.nudo || k === 0) { if (c.nudo && c.nudo !== N && c.nudo.pasa === c) c.nudo.pasa = null; N.pasa = c; c.nudo = N; } } } if (c.nudo !== N && raya > -3) vm = Math.min(vm, Math.sqrt(2 * FRENO * Math.max(0, raya))); } }
    dl += r.e.L; u = r; }
  if (c.nudo && Math.hypot(c.x - c.nudo.x, c.y - c.nudo.y) > c.nudo.hw + Ld + 1.5 && c.s < c.e.L * .5 + 9 && finDe(c.e, c.d) !== c.nudo) { if (c.nudo.pasa === c) c.nudo.pasa = null; c.nudo = null; }
  { let s = 3; const i0 = c.d > 0 ? c.s : c.e.L - c.s; for (; s < max && s < c.e.L - c.s; s += PASO) { const i = clamp(Math.round((i0 + c.d * s) / c.e.ds), 1, c.e.n - 2), j = clamp(i + 2, 0, c.e.n - 1), g = Math.abs(angDiff(Math.atan2(c.e.TX[i], c.e.TY[i]), Math.atan2(c.e.TX[j], c.e.TY[j]))); if (g > .22) { const vt = Math.max(3.2, Math.sqrt(2.6 * 2 * PASO / g)); vm = Math.min(vm, Math.sqrt(vt * vt + 2 * 2.2 * Math.max(0, s - 2))); } } }
  { const raya = W.semaforos ? luzRoja(c, hasta + 8, Ld) : 1e9; if (raya < 1e8) { vm = Math.min(vm, Math.sqrt(2 * FRENO * Math.max(0, raya))); c.luz = .3; if (c.nudo && c.nudo.pasa === c && raya > .3 && Math.hypot(c.x - c.nudo.x, c.y - c.nudo.y) > c.nudo.hw + Ld) { c.nudo.pasa = null; c.nudo = null; } } }
  if (c.fin < 1e8) vm = Math.min(vm, Math.sqrt(2 * FRENO * Math.max(0, c.fin - Ld - 1)));
  /* lo que hay delante, siguiendo el carril */
  let hueco = 1e9, quien = null; const cerca = []; for (const b of OB) if (b.c !== c && Math.abs(b.x - c.x) < max + 9 && Math.abs(b.y - c.y) < max + 9 && Math.abs(b.z - c.z) < 3) cerca.push(b);
  if (cerca.length) { const hx = Math.sin(c.h), hy = Math.cos(c.h); for (let s = Ld + .4; s < max + Ld && !quien; s += 1.1) { const t = s < Ld + 1.6 ? null : ruta(c, c.s + s, c.o, qa), x = t ? t.x : c.x + hx * s, y = t ? t.y : c.y + hy * s; for (const b of cerca) { const dx = x - b.x, dy = y - b.y, a = dx * b.fx + dy * b.fy, w = -dx * b.fy + dy * b.fx, mg = b.gente ? c.W / 2 + .35 : c.W / 2 + .1; if (Math.abs(a) < b.ml + (b.gente ? mg : .3) && Math.abs(w) < b.ma + mg) { if (c.paso > 0 && b.c.e) continue; hueco = s - Ld; quien = b; break; } } } }
  let fr = 3.4; if (quien) { const co = quien.fx * Math.sin(c.h) + quien.fy * Math.cos(c.h), vl = quien.gente || quien.tren ? 0 : Math.max(0, quien.v * co), aire = quien.gente ? 2.3 : 2; vm = Math.min(vm, Math.sqrt(vl * vl + 2 * FRENO * Math.max(0, hueco - aire))); if (hueco < 1.2 + c.v * c.v / 11) fr = 10; if (quien.gente && c.v > .6 && hueco < 14) { c.susto = 1; } }
  if (c.tapado) { let g = 1e9; for (const f of c.fijo || []) if (f.s > c.s && Math.abs(f.o - c.o) < f.ma + c.W / 2 + .1) g = Math.min(g, f.s - f.ml - c.s - Ld); vm = Math.min(vm, Math.sqrt(2 * FRENO * Math.max(0, g - 1.2))); }
  if (c.golpe > 0) { c.golpe -= dt; vm = 0; }
  /* acelerar, frenar */
  const v0 = c.v; if (vm > c.v) c.v = Math.min(vm, c.v + dt * 2.3 * (1 - c.v / 26)); else c.v = Math.max(vm, c.v - dt * Math.max(fr, c.v - vm > 3 ? 5 : 0)); if (c.v < .05 && vm < .3) c.v = 0; c.freno += ((c.v < v0 - .001 || c.v < .1 ? 1 : 0) - c.freno) * (1 - Math.exp(-dt * 9));
  if (c.luz > 0) c.luz -= dt; c.quieto = c.v < .25 && !(c.luz > 0) ? c.quieto + dt : 0; c.ante = quien && (quien.gente || quien.mio) ? (c.ante || 0) + dt : 0;
  if (c.ante > 2.2 && c.quieto > 1 && c.pito <= 0 && TRA.pito) { c.pito = 3 + Math.random() * 5; TRA.pito(c); }
  /* un nudo ciego de carros se deshace dejando que uno pase */
  if (c.paso > 0) c.paso -= dt; else if (c.quieto > 11 && quien && quien.c.e && !quien.mio && c.id < quien.c.id) c.paso = 3.5; if (c.tapado && c.quieto > 9) { c.tapado = false; c.oq = c.o0; c.mira = 5; }
  /* dirección: persigue un punto del carril */
  const la = 3.4 + c.v * .42, t = ruta(c, c.s + la, c.o, qa), al = angDiff(Math.atan2(t.x - c.x, t.y - c.y), c.h), dist = Math.max(2.5, Math.hypot(t.x - c.x, t.y - c.y)), kap = clamp(2 * Math.sin(clamp(al, -1.5, 1.5)) / dist, -.25, .25);
  c.h += c.v * kap * dt; c.x += Math.sin(c.h) * c.v * dt + c.gx * dt; c.y += Math.cos(c.h) * c.v * dt + c.gy * dt; const am = Math.exp(-dt * 1.8); c.gx *= am; c.gy *= am;
  const p = ruta(c, c.s, c.o, qa); c.s = Math.max(0, c.s + clamp((c.x - p.x) * p.tx + (c.y - p.y) * p.ty, -.4, c.v * dt * 2.2 + .4)); if (Math.hypot(c.x - p.x, c.y - p.y) > 14) c.quieto = 99;
  rueda(c, c.v, (c.moto ? MOTOS[c.k] : modelo(c.k)).r, dt); if (!c.moto) c.vira = (c.vira || 0) + (clamp(Math.atan(kap * c.L * .62), -.55, .55) - (c.vira || 0)) * (1 - Math.exp(-dt * 6));
  if (c.moto) { c.giro += (clamp(kap * 1.5, -.5, .5) - c.giro) * (1 - Math.exp(-dt * 6)); c.lado += (clamp(Math.atan(c.v * c.v * kap / 9.8), -.5, .5) - c.lado) * (1 - Math.exp(-dt * 4)); }
  asienta(c, dt, cam);
}
/* cota y cabeceo: de cerca, midiendo bajo cada eje; de lejos, la de la arista */
function asienta(c, dt, cam) {
  const hx = Math.sin(c.h), hy = Math.cos(c.h), b = c.L * .3, dc = Math.hypot(c.x - cam.x, c.y - cam.y); let za, zb; const p = ruta(c, c.s, 0, qa), i = p.i, zc = p.z;
  for (let k = 0; k < 3; k++) mide(c.e, clamp(i + c.d * k, 0, c.e.n - 1)); if (c.ruta[0] && c.e.L - c.s < 12) { const r = muestrea(c.ruta[0].e); for (let k = 0; k < 3; k++) mide(r, c.ruta[0].d > 0 ? Math.min(k, r.n - 1) : Math.max(0, r.n - 1 - k)); }
  if (dc < 75) { za = pisoEn(c.x + hx * b, c.y + hy * b, zc, 1); zb = pisoEn(c.x - hx * b, c.y - hy * b, zc, 1); if (za !== null && Math.abs(za - zc) > 1.3) za = null; if (zb !== null && Math.abs(zb - zc) > 1.3) zb = null; if (dc < 40 && za !== null && !c.moto) { const r = pisoEn(c.x + hy * c.W * .4, c.y - hx * c.W * .4, zc, 1), l = pisoEn(c.x - hy * c.W * .4, c.y + hx * c.W * .4, zc, 1); if (r !== null && l !== null && Math.abs(r - l) < .6) c.lado += (Math.atan2(l - r, c.W * .8) - c.lado) * (1 - Math.exp(-dt * 7)); } }
  if (za == null) za = ruta(c, c.s + b, 0, qa).z; if (zb == null) zb = c.s > b ? ruta(c, c.s - b, 0, qa).z : zc; const z = (za + zb) / 2, pe = Math.atan2(za - zb, 2 * b), k = c.nace ? 1 - Math.exp(-dt * 10) : 1; c.nace = 1; c.z += (z - c.z) * k; c.pend += (clamp(pe, -.3, .3) - c.pend) * k; coloca(c);
}
const qY = new THREE.Quaternion(), qP = new THREE.Quaternion(), qR = new THREE.Quaternion(), eX = new THREE.Vector3(1, 0, 0), eY = new THREE.Vector3(0, 1, 0), eZ = new THREE.Vector3(0, 0, 1), vP = new THREE.Vector3(), v1 = new THREE.Vector3(1, 1, 1);
/* la matriz de un carro en (x, y, z), rumbo h (0 norte, π/2 este), cabeceo pend y alabeo lado (positivo: baja por la derecha) */
export function coloca(c) { qY.setFromAxisAngle(eY, Math.PI / 2 - c.h); qP.setFromAxisAngle(eZ, c.pend || 0); qR.setFromAxisAngle(eX, c.lado || 0); c.m.compose(vP.set(c.x, c.z, -c.y), qY.multiply(qP).multiply(qR), v1); }

/* ───────── cada cuadro ───────── */
let tp = 0; const LM = [];
export function pasoTrafico(dt, x, y, cam) {
  if (!TRA.on || dt <= 0) return; if (!hecha) red(); if (!luces) haceLuces(); tp -= dt; if (tp <= 0) { tp = .25; pobla(x, y, cam); }
  if (!conBus && W.carrilBus) { conBus = true; for (const c of TRA.autos) if (c.e.cls === 0) c.o0 = carrilDe(c.e, c.az, c.des); }
  estorbos(x, y); for (const c of TRA.autos) maneja(c, dt, cam); LM.push(...TRA.autos); alumbra(cam); TRA.sueltos.forEach(s => LM.push(s)); updateMotos(G.camera, LM, TRA.mio); LM.length = 0;
}
/* los de cerca, con la misma forma que W.carrosCerca y además `c`, el carro */
export function autosCerca(x, y, r) { const L = [], f = c => { if (Math.hypot(c.x - x, c.y - y) < r) L.push({ c, x: c.x, y: c.y, z: c.z, fx: Math.sin(c.h), fy: Math.cos(c.h), largo: c.L, ancho: c.W, alto: c.H }); }; TRA.autos.forEach(f); TRA.sueltos.forEach(f); return L; }
/* un golpe: velocidad que se le suma, en m/s */
export function golpea(c, vx, vy) {
  /* a la moto que le pegan fuerte se le cae el motorista */
  if (c.e && c.moto && Math.hypot(vx, vy) > 2.2) { quitaAuto(c); c.e = null; c.gx = vx; c.gy = vy; c.lado = 1.2; c.cae = 1; TRA.sueltos.push(c); if (TRA.cae) TRA.cae(c); return; }
  if (c.e) { c.gx += vx; c.gy += vy; c.golpe = 2.5; c.v *= .3; } else { c.gx = (c.gx || 0) + vx; c.gy = (c.gy || 0) + vy; } }
vivo(pon => { const f = c => { if (!c.moto && !c.willys) pon(c.m, c.k, c.col, c.taxi, c.pla, c); }; TRA.autos.forEach(f); TRA.sueltos.forEach(f); if (TRA.mio) f(TRA.mio); });

/* de noche: faros y pilotos de los que van en marcha, y el haz sobre la calzada del que conduce la persona */
let luces = null; const NL = CUPO + 2;
function haceLuces() {
  const g = new THREE.BufferGeometry(), P = new Float32Array(NL * 12), C = new Float32Array(NL * 12); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  luces = new THREE.Points(g, new THREE.PointsMaterial({ map: PROPS.mHalo.map, vertexColors: true, size: 1.15, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); luces.frustumCulled = false; luces.renderOrder = 10; luces.visible = false; luces.matrixAutoUpdate = false; luces.name = 'luces-trafico'; luces.userData.sinChoque = true;
  const haz = luces.haz = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: PROPS.mHalo.map, color: 0xfff0cf, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -14 })); haz.frustumCulled = false; haz.renderOrder = 9; haz.visible = false; haz.matrixAutoUpdate = false; haz.userData.sinChoque = true; G.scene.add(luces, haz);
}
const mh = new THREE.Matrix4();
function alumbra() {
  const n = G.night, on = n > .05; luces.visible = on; luces.haz.visible = on && !!TRA.mio; if (!on) return; const P = luces.geometry.attributes.position.array, C = luces.geometry.attributes.color.array; let k = 0;
  const uno = c => { if (k >= NL * 4) return; const E = c.m.elements, l = c.L / 2 + .06, w = c.moto ? .03 : c.W * .36, hf = c.moto ? .88 : .68, ht = c.moto ? .8 : .86, r = .35 + .65 * (c.freno || 0); for (const [a, b, h, R, V, B] of [...(c.capo ? [] : [[c.moto ? .56 : l, w, hf, 1, .93, .78], [c.moto ? .56 : l, -w, hf, 1, .93, .78]]), [c.moto ? -.88 : -l, w, ht, r, .05, .03], [c.moto ? -.88 : -l, -w, ht, r, .05, .03]]) { P[k * 3] = E[0] * a + E[4] * h + E[8] * b + E[12]; P[k * 3 + 1] = E[1] * a + E[5] * h + E[9] * b + E[13]; P[k * 3 + 2] = E[2] * a + E[6] * h + E[10] * b + E[14]; C[k * 3] = R; C[k * 3 + 1] = V; C[k * 3 + 2] = B; k++; } };
  if (TRA.mio) uno(TRA.mio); for (const c of TRA.autos) uno(c); luces.geometry.setDrawRange(0, k); luces.geometry.attributes.position.needsUpdate = luces.geometry.attributes.color.needsUpdate = true; luces.material.opacity = Math.min(1, n * 1.05);
  if (TRA.mio) { mh.makeScale(19, 1, 9); mh.elements[12] = TRA.mio.L / 2 + 7.5; mh.elements[13] = .16; luces.haz.matrix.multiplyMatrices(TRA.mio.m, mh); luces.haz.material.opacity = n * .32; }
}
TRA.red = { NUDO, REJA, muestrea, punto }; void CELL; void hash2;
