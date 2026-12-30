/* El orden de los árboles de la ciudad.
   · ordenaArboles(): los del mapa que cayeron en la calzada (el punto quedó corrido o la calle se dibuja más ancha de lo que es) pasan a su
     borde, y los que quedaron dentro de una casa, a su antejardín; si no hay sitio a menos de unos metros, se quitan. Corre después de los prep…
   · hileras(ci): los árboles de andén que el mapa no trae, en fila paralela a la calle, a paso regular, de una sola especie por cuadra, con su
     alcorque; lejos de esquinas, farolas, postes, señales, cebras y fachadas. Se usa desde veg.js al sembrar cada celda. */
import { hash2 } from '../util.js';
import { W, gzRaw, CELL, RSZ, CHUNK, inPoly, inRoad, juncNear, rampOver } from '../world.js';
import { nearest } from '../track.js';
import { elige } from './especies.js';

export const ORDEN = { movidos: 0, quitados: 0, hileras: 0 };
const cel = v => (v / CELL) | 0, clave = (x, y) => Math.round(x * 2) + '_' + Math.round(y * 2);
const lado = (L, n) => Math.max(0, Math.min(n - 1, L));

/* distancia a la fachada más cercana, hasta r metros (negativa: dentro de una casa) */
export function aCasa(x, y, r) {
  let d = r; const li = cel(x), lj = cel(y), V = W.V;
  for (let j = lado(lj - 1, W.ly); j <= lado(lj + 1, W.ly); j++) for (let i = lado(li - 1, W.lx); i <= lado(li + 1, W.lx); i++) { const lc = j * W.lx + i;
    for (let k = W.bStart[lc]; k < W.bStart[lc + 1]; k++) { const b = W.bIdx[k]; if (W.bHide && W.bHide[b]) continue; const rr = W.bR[b] + d; if (Math.abs(x - W.bCx[b]) > rr || Math.abs(y - W.bCy[b]) > rr) continue; if (inPoly(b, x, y)) return -1;
      const n = W.bN[b], o = W.bOff[b] * 2; for (let p = 0, q = n - 1; p < n; q = p++) { const x0 = V[o + q * 2], y0 = V[o + q * 2 + 1], sx = V[o + p * 2] - x0, sy = V[o + p * 2 + 1] - y0, t = Math.max(0, Math.min(1, ((x - x0) * sx + (y - y0) * sy) / (sx * sx + sy * sy || 1))), e = Math.hypot(x0 + sx * t - x, y0 + sy * t - y); if (e < d) d = e; } } }
  return d;
}
/* la calzada a nivel (cls = 6: también senderos) que más se mete sobre un punto: cuánto le falta para salir (d < 0: está en el asfalto) y hacia dónde queda su borde */
function borde(x, y, cls = 2) {
  const li = cel(x), lj = cel(y); let b = null;
  for (let j = lado(lj - 1, W.ly); j <= lado(lj + 1, W.ly); j++) for (let i = lado(li - 1, W.lx); i <= lado(li + 1, W.lx); i++) { const R = W.cellR[j * W.lx + i]; if (!R) continue;
    for (let o = 0; o < R.length; o += RSZ) { if (R[o + 6] > cls || R[o + 6] === 3 || R[o + 6] === 4 || (R[o + 8] & 2)) continue; const sx = R[o + 3] - R[o], sy = R[o + 4] - R[o + 1], t = Math.max(0, Math.min(1, ((x - R[o]) * sx + (y - R[o + 1]) * sy) / (sx * sx + sy * sy || 1))), dx = x - R[o] - sx * t, dy = y - R[o + 1] - sy * t, l = Math.hypot(dx, dy), d = l - R[o + 7]; if (!b || d < b.d) { const s = Math.hypot(sx, sy) || 1; b = l > .05 ? { d, ux: dx / l, uy: dy / l } : { d, ux: -sy / s, uy: sx / s }; } } }
  return b;
}
const vale = (x, y) => { const b = borde(x, y); if (b && b.d <= .45) return false; const s = borde(x, y, 6); return (!s || s.d > .15) && aCasa(x, y, 1.2) >= .8; };
/* sitio bueno más cercano a un punto malo, a no más de 4,5 m; null si no lo hay */
function acomoda(x, y) {
  let px = x, py = y; for (let k = 0; k < 3; k++) { let b = borde(px, py), m = .8; if (!b || b.d > .5) { b = borde(px, py, 6); m = .4; if (!b || b.d > .2) break; } px += b.ux * (m - b.d); py += b.uy * (m - b.d); }
  if (Math.hypot(px - x, py - y) < 4.5 && vale(px, py)) return [px, py];
  for (const r of [1, 1.8, 2.6, 3.5, 4.4]) for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832, qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * r; if (vale(qx, qy)) return [qx, qy]; }
  return null;
}
export function ordenaArboles() {
  if (!W.cellPT || !W.arbolMapa || ORDEN.hecho) return; ORDEN.hecho = true; const F = W.forceTree || new Map(), nuevos = [], ocupa = new Map(), k2 = (x, y) => ((x / 2) | 0) * 65536 + ((y / 2) | 0);
  const cerca = (x, y, r) => { const i = (x / 2) | 0, j = (y / 2) | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const L = ocupa.get((i + a) * 65536 + j + b); if (L) for (const q of L) if (Math.hypot(q[0] - x, q[1] - y) < r) return true; } return false; }, pon = (x, y) => { const k = k2(x, y); (ocupa.get(k) || ocupa.set(k, []).get(k)).push([x, y]); };
  for (const T of W.cellPT) if (T) for (let k = 0; k < T.length; k += 2) if (F.has(clave(T[k], T[k + 1]))) pon(T[k], T[k + 1]);
  for (let c = 0; c < W.cellPT.length; c++) { const T = W.cellPT[c]; if (!T) continue; const Q = [];
    for (let k = 0; k < T.length; k += 2) { const x = T[k], y = T[k + 1], kk = clave(x, y); if (F.has(kk)) { Q.push(x, y); continue; }
      const p = vale(x, y) ? [x, y] : acomoda(x, y); if (!p || cerca(p[0], p[1], 1.6)) { ORDEN.quitados++; continue; } pon(p[0], p[1]);
      if (p[0] === x && p[1] === y) { Q.push(x, y); continue; } ORDEN.movidos++; nuevos.push(p[0], p[1], W.arbolMapa.get(kk)); }
    W.cellPT[c] = Q.length ? Q : null; }
  for (let k = 0; k < nuevos.length; k += 3) { const x = nuevos[k], y = nuevos[k + 1], ci = lado(cel(y), W.ly) * W.lx + lado(cel(x), W.lx); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); if (nuevos[k + 2]) W.arbolMapa.set(clave(x, y), nuevos[k + 2]); }
}
/* lo que hay plantado a menos de r metros: los del mapa y los puestos a mano */
export function hayArbol(x, y, r) {
  const li = cel(x), lj = cel(y); for (let j = lado(lj - 1, W.ly); j <= lado(lj + 1, W.ly); j++) for (let i = lado(li - 1, W.lx); i <= lado(li + 1, W.lx); i++) { const T = W.cellPT[j * W.lx + i]; if (T) for (let k = 0; k < T.length; k += 2) if (Math.abs(T[k] - x) < r && Math.abs(T[k + 1] - y) < r && Math.hypot(T[k] - x, T[k + 1] - y) < r) return true; } return false;
}
/* franja de la calle: donde solo van los de las hileras */
export const enFranja = (x, y) => { const b = borde(x, y); return !!b && b.d < 4.2; };
/* ficha de un árbol del mapa: su especie y su talla, o las del sitio si el mapa no las trae */
export function fichaMapa(x, y, z) {
  const a = W.arbolMapa && W.arbolMapa.get(clave(x, y)), b = borde(x, y), calle = b && b.d < 3.4; let esp = a && a[0], h = a && a[1];
  if (!esp) { const e = elige(calle ? 'calle' : 'parque', x, y, z, Math.floor(x / 60) * 37 + Math.floor(y / 60)); esp = e[0]; if (!h) h = e[1]; }
  if (!h) h = 5 + hash2(x * .7, 3.3) * 3; return { esp, h, copa: a && a[2] };
}
const PASO = 10.5;
/* hileras de la celda de 240 m ci: f(x, y, z, especie, talla, rumbo) por cada árbol; libre(x, y) son las demás reglas de veg.js */
export function hileras(ci, libre, f) {
  const ids = W.chunkRoads.get(ci); if (!ids) return; const pts = W.chunkPts.get(ci) || [];
  for (const id of ids) { const r = W.roads[id], P = r.P; if (r.cls > 2 || r.hw < 2.4 || (r.fl & 10) || P.sinks || P.bus || P.sinAnden || P.sinCalzada || P.sinFarola) continue;
    const m = (r.a + r.b) >> 1, lc = W.LC[lado(cel(P[m * 2 + 1]), W.ly) * W.lx + lado(cel(P[m * 2]), W.lx)]; if (lc !== 2 && lc !== 3 && lc !== 4) continue;
    const pasoF = r.cls === 0 ? 30 : 38, f0 = hash2(id * .37, 1.1) * 30, sF = P.ladoFarola || (id & 1 ? 1 : -1), p0 = hash2(id * .53, 7.7) * 30;   /* farolas y postes, con las cuentas de props.js */
    const estorbo = (s, sd) => { const k = Math.round((s - f0) / pasoF), lamp = r.hw > 6 ? (k & 1 ? -sF : sF) : sF; if (sd === lamp && Math.abs(s - f0 - k * pasoF) < 2.4) return true; const q = Math.round((s - p0) / 36); return sd === -sF && Math.abs(s - p0 - q * 36) < 2.4; };
    for (const sd of [1, -1]) { const g = id * 2 + (sd > 0 ? 1 : 0); if (hash2(g * .317, 4.7) > (r.cls === 2 ? .2 : .55)) continue; let run = 0, sig = 5 + hash2(g * .53, 2.1) * 4;
      for (let k = r.a; k < r.b; k++) { const x0 = P[k * 2], y0 = P[k * 2 + 1], dx = P[k * 2 + 2] - x0, dy = P[k * 2 + 3] - y0, len = Math.hypot(dx, dy); if (len < .5) { run += len; continue; } const ex = dx / len, ey = dy / len;
        while (sig < run + len) { let s = sig; sig += PASO; for (let q = 0; q < 3 && estorbo(s, sd); q++) s += 1.7; if (estorbo(s, sd) || s >= run + len) continue;
          const d = s - run, o = (r.hw + 1.05) * sd, x = x0 + ex * d + ey * o, y = y0 + ey * d - ex * o; if (P.lift[k] > .1 || P.lift[k + 1] > .1) continue;
          if (juncNear(x, y) < 5 || nearest(x, y, 12) || pts.some(q => Math.hypot(q[1] - x, q[2] - y) < 4.5)) continue;
          const b = borde(x, y); if (!b || b.d < .75 || inRoad(x + ex * 5, y + ey * 5) || inRoad(x - ex * 5, y - ey * 5) || borde(x, y, 6).d < .5 || aCasa(x, y, 3) < 1.5 || rampOver(x, y, gzRaw(x, y), 11) || !libre(x, y)) continue;
          const e = elige('calle', x, y, gzRaw(x, y), g); ORDEN.hileras++; f(x, y, e[0], e[1], Math.atan2(ey, ex)); }
        run += len; } } }
}
