/* La ciudad de cerca: las celdas de 240 m alrededor del tren se levantan con detalle (fachadas con puertas, ventanas y balcones;
   tejados de teja, zinc o plancha según la casa) y sustituyen ahí a los volúmenes lejanos. Se construyen poco a poco, sin tirones. */
import * as THREE from 'three';
import { vidrioVivo } from './post.js';
import { orthoPatch } from './ortho.js';
import { clamp, lerp, hash2 } from '../util.js';
import { W, CHUNK, analyze } from '../world.js';
import { G } from './scene.js';
import { lin, wallStyle, roofStyle, storeys, techo } from './style.js';
import { facadeAtlas, roofAtlas } from './facades.js';
import { setCellHidden } from './city.js';
import { quitar } from './carros.js';

export const NEAR = { cells: new Map(), group: null, mFac: null, mRoof: null, R1: 440, R2: 640, extra: [], built: 0, pending: 0 };
const EPS = 1.5 / 2048, vrow = (row, f) => 1 - (row + 1) / 8 + EPS + (1 / 8 - 2 * EPS) * f, rrow = (row, f) => row * 16 + Math.min(f, 15.98) * .999;   /* cubiertas: fila del atlas × 16 + vueltas dentro de la fila (se repite a lo alto: lo despliega el material) */
/* metros que cubre el atlas a lo ancho y cada fila a lo alto, por material (teja, lámina ondulada, plancha, junta alzada): tejas y ondas salen a su tamaño */
const US = [12, 11, 6, 14], VS = [3.2, 3.66, 6, 4];

class Buf {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.n = 0; }
  /* cara plana en coordenadas del mapa (x este, y norte, z arriba), en abanico; la normal sale de los tres primeros puntos */
  face(P, UV, r, g, b) {
    const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2], k = P.length - 1, vx = P[k][0] - P[0][0], vy = P[k][1] - P[0][1], vz = P[k][2] - P[0][2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const b0 = this.n;
    for (let q = 0; q < P.length; q++) { this.pos.push(P[q][0], P[q][2], -P[q][1]); this.nor.push(nx, nz, -ny); this.uv.push(UV[q][0], UV[q][1]); this.col.push(r, g, b); }
    for (let q = 1; q < P.length - 1; q++) this.idx.push(b0, b0 + q, b0 + q + 1); this.n += P.length;
  }
  /* triángulos sueltos con la normal dada (coordenadas del mapa): I son ternas de índices sobre P */
  tris(P, UV, I, nx, ny, nz, r, g, b) {
    const b0 = this.n; for (let q = 0; q < P.length; q++) { this.pos.push(P[q][0], P[q][2], -P[q][1]); this.nor.push(nx, nz, -ny); this.uv.push(UV[q][0], UV[q][1]); this.col.push(r, g, b); }
    for (let q = 0; q < I.length; q++) this.idx.push(b0 + I[q]); this.n += P.length;
  }
  wall(x1, y1, x2, y2, za, zb, nx, ny, u0, u1, va, vb, r, g, b, dk) {
    const b0 = this.n, d = dk === undefined ? 1 : dk; this.pos.push(x1, za, -y1, x2, za, -y2, x2, zb, -y2, x1, zb, -y1); for (let q = 0; q < 4; q++) this.nor.push(nx, 0, -ny);
    this.uv.push(u0, va, u1, va, u1, vb, u0, vb); this.col.push(r * d, g * d, b * d, r * d, g * d, b * d, r, g, b, r, g, b); this.idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); this.n += 4;
  }
  mesh(mat) {
    if (!this.n) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}
const wc = [0, 0, 0], rc = [0, 0, 0], GOOD = [0, 3, 4, 6, 7], GOOD1 = [0, 4, 7];
function build(b, F, RF) {
  const n = W.bN[b], o = W.bOff[b] * 2, V = W.V, kind = W.bKind[b], H = W.bH[b], zF = W.bZ1[b] - H, zB = W.bZ0[b] - 1.5, st = storeys(b);
  if (!W.bAna[b]) analyze(b);
  const mask = W.bParty[b], front = W.bFront[b], fcls = W.bFcls[b], plain = W.bPlain ? W.bPlain.get(b) : undefined, mat = wallStyle(b, wc), centro = Math.hypot(W.bCx[b] - 2876, W.bCy[b] - 3521) < 950; roofStyle(b, rc);
  const wr = lin(wc[0] / 255), wg = lin(wc[1] / 255), wb = lin(wc[2] / 255), rr = lin(rc[0] / 255), rg_ = lin(rc[1] / 255), rb = lin(rc[2] / 255), h1 = hash2(b * .913 + 3.3, 1.7), brickish = mat === 1, tower = kind === 1 || kind === 4, pt = k => [V[o + (k % n) * 2], V[o + (k % n) * 2 + 1]];
  /* cubierta: 0 plana · 1 a un agua · 2 a dos aguas · 3 a cuatro aguas */
  const tc = techo(b), rmat = tc >> 2; let rt = tc & 3, f = front, gen = null;
  if (n === 4 && (kind === 2 || kind === 3 || (kind === 0 && W.bRect[b]))) {   /* cuatro esquinas: la construcción de siempre, con aleros */
    const la = Math.hypot(V[o + 2] - V[o], V[o + 3] - V[o + 1]), lb = Math.hypot(V[o + 4] - V[o + 2], V[o + 5] - V[o + 3]);
    if (kind === 2 || kind === 3) { rt = 2; f = la > lb ? 0 : 1; }
    else if (rt === 2 && rmat !== 0) { const fl = (front & 1) ? lb : la, dl = (front & 1) ? la : lb; if (dl > fl * 1.5) f = front + 1; }   /* lote estrecho y hondo: el caballete va a lo largo, como se ve desde arriba */
  } else if (rt) {   /* planta cualquiera: el caballete sigue al lado más largo; la altura sale de la anchura medida a través */
    let L = 0, kx = 1, ky = 0; for (let k = 0; k < n; k++) { const a = pt(k), c = pt(k + 1), l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > L) { L = l; kx = (c[0] - a[0]) / l; ky = (c[1] - a[1]) / l; } }
    let d0 = 1e9, d1 = -1e9, s0 = 1e9; for (let k = 0; k < n; k++) { const p = pt(k), d = -p[0] * ky + p[1] * kx, q = p[0] * kx + p[1] * ky; d0 = Math.min(d0, d); d1 = Math.max(d1, d); s0 = Math.min(s0, q); }
    if (rt === 3) rt = 2; gen = { kx, ky, d0, d1, s0, w: d1 - d0, dm: (d0 + d1) / 2 };
  }
  let A, B, C, D, tx = 1, ty = 0, nfx = 0, nfy = -1, wd = 1, dp = 1, rise = 0;
  if (gen) { const w = gen.w; rise = rt === 1 ? clamp(w * .12, .4, 1.5) : clamp(w * .5 * (rmat === 0 ? .42 : rmat === 3 ? .16 : .3), .5, 2.6); if (H - rise < 2.3) rise = H - 2.3; if (rise < .35 || w < 2.5) { rt = 0; rise = 0; gen = null; } }
  else if (rt) { A = pt(f); B = pt(f + 1); C = pt(f + 2); D = pt(f + 3); wd = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; dp = Math.hypot(C[0] - B[0], C[1] - B[1]) || 1; tx = (B[0] - A[0]) / wd; ty = (B[1] - A[1]) / wd; nfx = ty; nfy = -tx;
    rise = rt === 1 ? clamp(dp * .1, .45, 1.1) : clamp(dp * .5 * (kind === 2 ? .2 : .42), .6, kind === 3 ? 4.5 : 2.3); if (H - rise < 2.3) rise = H - 2.3; if (rise < .35) { rt = 0; rise = 0; } }
  const zT = zF + H - rise, hs = (zT - zF) / st;
  /* muros, piso a piso */
  for (let k = 0; k < n; k++) {
    const x1 = V[o + k * 2], y1 = V[o + k * 2 + 1], k2 = (k + 1) % n, x2 = V[o + k2 * 2], y2 = V[o + k2 * 2 + 1], ex = x2 - x1, ey = y2 - y1, l = Math.hypot(ex, ey); if (l < .25) continue;
    const nx = ey / l, ny = -ex / l, party = !tower && k < 30 && (mask >> k & 1), isFront = k === front, nb = Math.max(1, Math.round(l / 3)), hk = hash2(b * .37 + k * 1.9, 4.1);
    let rg, ru, cr = wr, cg = wg, cb = wb, uo = (hk * 8) | 0, uu = (hk * 64) & 7;
    if (party) { rg = ru = 7; cr = cg = cb = .62; }
    else if (tower) { ru = 3; rg = isFront || hk < .3 ? 2 : 3; uu = uo; }
    else if (kind === 2) { rg = ru = 4; if (isFront) { rg = 0; uo = 2; } }
    else if (kind === 3) { rg = ru = 4; if (isFront) { rg = 0; uo = nb > 1 ? 7 : 0; ru = 1; } }
    else if (isFront) { rg = (fcls <= 1 && h1 < .5) || (centro && h1 < .86) ? 2 : brickish ? 5 : 0;   /* en el centro casi toda planta baja es un local */ ru = brickish ? 6 : 1; if (rg !== 2) uo = nb === 1 ? GOOD1[(hk * 3) | 0] : GOOD[(hk * 5) | 0]; }
    else { const open = l > 4.5 && hk < .55; rg = brickish ? 7 : 4; ru = open ? (brickish ? 6 : 1) : rg; }
    if (plain !== undefined && (plain >> k & 1)) { rg = ru = 4; uo = uu = 6; cr = wr; cg = wg; cb = wb; }   /* muro con fachada pintada encima (avenida.js): liso y sin balcones; desde la tesela 6 hay 12 m sin ventanucos */
    if (zF - zB > .05) F.wall(x1, y1, x2, y2, zB, zF, nx, ny, uo / 8, (uo + nb) / 8, vrow(brickish || party ? 7 : 4, 0), vrow(brickish || party ? 7 : 4, .25), cr * .8, cg * .8, cb * .8);
    for (let s = 0; s < st; s++) { const row = s ? ru : rg, u = s ? uu : uo; F.wall(x1, y1, x2, y2, zF + s * hs, zF + (s + 1) * hs, nx, ny, u / 8, (u + nb) / 8, vrow(row, 0), vrow(row, 1), cr, cg, cb, s ? 1 : .9);
      /* balcón con antepecho, donde la fachada pinta una puerta balconera */
      if (s && !party && (row === 1 || row === 6 || row === 3)) for (let j = 0; j < nb; j++) { const tl = (u + j) & 7; if (!(row === 3 ? tl === 3 || tl === 7 : tl === 1 || tl === 4)) continue;
        const f = (j + .5) / nb, bx = x1 + ex * f, by = y1 + ey * f, tx = ex / l, ty = ey / l, w = Math.min(row === 3 ? 2.6 : 2.2, l / nb * .86) / 2, dp = .85, zf = zF + s * hs - .12, zt = zf + 1.05, br = brickish ? 7 : 4, v0 = vrow(br, .02), v1 = vrow(br, .3);
        const ax = bx - tx * w, ay = by - ty * w, cx2 = bx + tx * w, cy2 = by + ty * w, ox = nx * dp, oy = ny * dp;
        F.wall(ax + ox, ay + oy, cx2 + ox, cy2 + oy, zf, zt, nx, ny, 0, .09, v0, v1, cr * .96, cg * .96, cb * .96, .85); F.wall(ax, ay, ax + ox, ay + oy, zf, zt, -tx, -ty, 0, .04, v0, v1, cr * .9, cg * .9, cb * .9, .85); F.wall(cx2 + ox, cy2 + oy, cx2, cy2, zf, zt, tx, ty, 0, .04, v0, v1, cr * .9, cg * .9, cb * .9, .85);
        F.face([[ax, ay, zf + .12], [cx2, cy2, zf + .12], [cx2 + ox, cy2 + oy, zf + .12], [ax + ox, ay + oy, zf + .12]], [[0, v0], [.09, v0], [.09, v1], [0, v1]], cr * .7, cg * .7, cb * .7); F.face([[ax, ay, zf], [ax + ox, ay + oy, zf], [cx2 + ox, cy2 + oy, zf], [cx2, cy2, zf]], [[0, v0], [.09, v0], [.09, v1], [0, v1]], cr * .55, cg * .55, cb * .55); }
    }
  }
  /* cubierta */
  if (rt === 0) {
    const zr = zT - (kind === 2 ? 0 : tower ? .55 : .3), row = kind === 2 ? 3 : 2; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < n; k++) { x0 = Math.min(x0, V[o + k * 2]); x1 = Math.max(x1, V[o + k * 2]); y0 = Math.min(y0, V[o + k * 2 + 1]); y1 = Math.max(y1, V[o + k * 2 + 1]); }
    const b0 = RF.n; for (let k = 0; k < n; k++) { const x = V[o + k * 2], y = V[o + k * 2 + 1]; RF.pos.push(x, zr, -y); RF.nor.push(0, 1, 0); RF.uv.push((x - x0) / 6 + h1 * 3, rrow(row, (y - y0) / (y1 - y0 || 1))); RF.col.push(rr, rg_, rb); } RF.n += n;
    if (n === 4) RF.idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
    else { const pts = []; for (let k = 0; k < n; k++) pts.push(new THREE.Vector2(V[o + k * 2], V[o + k * 2 + 1])); for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) { const up = (pts[t[1]].x - pts[t[0]].x) * (pts[t[2]].y - pts[t[0]].y) - (pts[t[1]].y - pts[t[0]].y) * (pts[t[2]].x - pts[t[0]].x) > 0; RF.idx.push(b0 + t[0], b0 + (up ? t[1] : t[2]), b0 + (up ? t[2] : t[1])); } }
    /* tanque de agua en la plancha */
    if (kind === 0 && h1 < .42 && W.bR[b] > 3.6) { const cx = W.bCx[b] + (h1 - .2) * 2.4, cy = W.bCy[b] + (hash2(b * .61, 2.2) - .5) * 2, blue = hash2(b * .29, 6.1) < .45, tr = blue ? .03 : .015, tg = blue ? .1 : .015, tb = blue ? .3 : .02, R0 = .56, zt = zr + 1.3, ring = []; for (let k = 0; k < 8; k++) ring.push([cx + Math.cos(k * Math.PI / 4) * R0, cy + Math.sin(k * Math.PI / 4) * R0]);
      for (let k = 0; k < 8; k++) { const a = ring[k], c = ring[(k + 1) % 8]; RF.face([[a[0], a[1], zr], [c[0], c[1], zr], [c[0], c[1], zt], [a[0], a[1], zt]], [[0, rrow(2, .1)], [.02, rrow(2, .1)], [.02, rrow(2, .2)], [0, rrow(2, .2)]], tr, tg, tb); } RF.face(ring.map(p => [p[0], p[1], zt]), ring.map(() => [0, rrow(2, .15)]), tr * 1.6, tg * 1.6, tb * 1.6); }
    if (tower && W.bR[b] > 8) { const cx = W.bCx[b], cy = W.bCy[b], s = Math.min(3.2, W.bR[b] * .28), zt = zT + 2.4, q = [[cx - s, cy - s], [cx + s, cy - s], [cx + s, cy + s], [cx - s, cy + s]]; for (let k = 0; k < 4; k++) { const a = q[k], c = q[(k + 1) % 4], l = 2 * s; F.wall(a[0], a[1], c[0], c[1], zr, zt, (c[1] - a[1]) / l, -(c[0] - a[0]) / l, 0, .25, vrow(4, .3), vrow(4, 1), wr * .9, wg * .9, wb * .9); } RF.face(q.map(p => [p[0], p[1], zt]), [[0, rrow(2, 0)], [1, rrow(2, 0)], [1, rrow(2, 1)], [0, rrow(2, 1)]], rr * .9, rg_ * .9, rb * .9); }
  } else if (gen) {
    /* cubierta inclinada sobre una planta cualquiera: a un agua, un solo plano; a dos aguas, la planta se parte por el caballete
       y cada mitad sube hasta él. Los muros se rematan hasta la cubierta (hastiales) y el caballete lleva su cumbrera */
    const { kx, ky, d0, d1, s0, w, dm } = gen, row = rmat === 2 ? 1 : rmat, mono = rt === 1, hw = w / 2, g = mono ? rise / w : rise / hw, sl = Math.hypot(1, g), dOf = p => -p[0] * ky + p[1] * kx, sOf = p => p[0] * kx + p[1] * ky;
    const zOf = d => mono ? zT + rise * (d - d0) / w : zT + rise * (1 - Math.abs(d - dm) / hw), P = []; for (let k = 0; k < n; k++) P.push(pt(k));
    const corta = sg => { const out = []; for (let i = 0; i < n; i++) { const a = P[i], c = P[(i + 1) % n], da = (dOf(a) - dm) * sg, dc = (dOf(c) - dm) * sg; if (da <= 0) out.push(a); if ((da < 0 && dc > 0) || (da > 0 && dc < 0)) { const t = da / (da - dc); out.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); } } return out; };
    const paño = (Q, lado) => { if (Q.length < 3) return; const pts = Q.map(p => new THREE.Vector2(p[0], p[1])), I = [], sn = lado > 0 ? -1 : 1, lm = 1 / Math.hypot(g, 1);
      for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) { const up = (pts[t[1]].x - pts[t[0]].x) * (pts[t[2]].y - pts[t[0]].y) - (pts[t[1]].y - pts[t[0]].y) * (pts[t[2]].x - pts[t[0]].x) > 0; I.push(t[0], up ? t[1] : t[2], up ? t[2] : t[1]); }
      const k = lado > 0 ? .95 : 1; RF.tris(Q.map(p => [p[0], p[1], zOf(dOf(p))]), Q.map(p => { const d = dOf(p); return [(sOf(p) - s0) / US[row] + h1 * 3, rrow(row, (lado > 0 ? d1 - d : d - d0) * sl / VS[row])]; }), I, sn * g * ky * lm, -sn * g * kx * lm, lm, rr * k, rg_ * k, rb * k); };
    if (mono) paño(P, 0); else { paño(corta(1), 0); paño(corta(-1), 1); }
    const cum = [];
    for (let k = 0; k < n; k++) { const a = P[k], c = P[(k + 1) % n], ex = c[0] - a[0], ey = c[1] - a[1], l = Math.hypot(ex, ey); if (l < .25) continue;
      const da = dOf(a), dc = dOf(c), za = zOf(da), zc = zOf(dc), cruza = !mono && (da - dm) * (dc - dm) < 0, t = cruza ? (dm - da) / (dc - da) : 0; if (cruza) cum.push(sOf(a) + (sOf(c) - sOf(a)) * t); else if (!mono) { if (Math.abs(da - dm) < 1e-4) cum.push(sOf(a)); }
      if (Math.max(za, zc, cruza ? zT + rise : 0) - zT < .04) continue;
      const party = !tower && k < 30 && (mask >> k & 1), rw = party || brickish ? 7 : 4, cr = party ? .62 : wr, cg = party ? .62 : wg, cb = party ? .62 : wb, fv = z => vrow(rw, .5 + Math.min(1, (z - zT) / 2.9) * .5);
      const Q = [[a[0], a[1], zT], [c[0], c[1], zT], [c[0], c[1], zc]], U = [[0, fv(zT)], [l / 24, fv(zT)], [l / 24, fv(zc)]]; if (cruza) { Q.push([a[0] + ex * t, a[1] + ey * t, zT + rise]); U.push([l * t / 24, fv(zT + rise)]); } Q.push([a[0], a[1], za]); U.push([0, fv(za)]);
      const I = []; for (let q = 1; q < Q.length - 1; q++) I.push(0, q, q + 1); F.tris(Q, U, I, ey / l, -ex / l, 0, cr, cg, cb); }
    if (!mono && cum.length >= 2) { cum.sort((a, c) => a - c); const zc = zT + rise + .05, hc = .17, kc = rmat === 0 ? .86 : 1.1, v0 = rrow(2, .4), v1 = rrow(2, .46), xy = (q, d) => [q * kx - d * ky, q * ky + d * kx, zc];
      for (let k = 0; k + 1 < cum.length; k += 2) { if (cum[k + 1] - cum[k] < .3) continue; RF.tris([xy(cum[k], dm - hc), xy(cum[k + 1], dm - hc), xy(cum[k + 1], dm + hc), xy(cum[k], dm + hc)], [[0, v0], [.04, v0], [.04, v1], [0, v1]], [0, 1, 2, 0, 2, 3], 0, 0, 1, Math.min(1, rr * kc), Math.min(1, rg_ * kc), Math.min(1, rb * kc)); } }
  } else {
    const ov = kind === 2 ? .3 : .42, og = .22, row = rmat === 2 ? 1 : rmat, uOf = p => ((p[0] - A[0]) * tx + (p[1] - A[1]) * ty) / US[row] + h1 * 2, P3 = (p, a, c, z) => [p[0] + nfx * a + tx * c, p[1] + nfy * a + ty * c, z];
    const M1 = [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2], M2 = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2], zR = zT + rise, sl = rise / (dp / 2), vk = (rt === 1 ? (dp + 2 * ov) * Math.hypot(1, rise / dp) : (dp / 2 + ov) * Math.hypot(1, sl)) / VS[row], uvq = (ps, fs) => ps.map((p, i) => [uOf(p), rrow(row, fs[i] * vk)]), side = k => { const party = kind === 0 && (mask >> ((f + k) % 4) & 1); return party || brickish ? 7 : 4; }, sc = k => (kind === 0 && (mask >> ((f + k) % 4) & 1)) ? [.62, .62, .62] : [wr, wg, wb];
    if (rt === 1) {
      const s1 = rise / dp, ps = [P3(A, ov, -og, zT + rise + ov * s1), P3(B, ov, og, zT + rise + ov * s1), P3(C, -ov, og, zT - ov * s1), P3(D, -ov, -og, zT - ov * s1)]; RF.face(ps, uvq(ps, [1, 1, 0, 0]), rr, rg_, rb);
      const c0 = sc(0), c1 = sc(1), c3 = sc(3); F.wall(A[0], A[1], B[0], B[1], zT, zT + rise, nfx, nfy, 0, wd / 24, vrow(side(0), .55), vrow(side(0), 1), c0[0], c0[1], c0[2]);
      F.face([[B[0], B[1], zT], [C[0], C[1], zT], [B[0], B[1], zT + rise]], [[0, vrow(side(1), .5)], [dp / 24, vrow(side(1), .5)], [0, vrow(side(1), 1)]], c1[0], c1[1], c1[2]); F.face([[D[0], D[1], zT], [A[0], A[1], zT], [A[0], A[1], zT + rise]], [[0, vrow(side(3), .5)], [dp / 24, vrow(side(3), .5)], [dp / 24, vrow(side(3), 1)]], c3[0], c3[1], c3[2]);
    } else if (rt === 3 && wd > dp + 1.2) {
      const h = dp / 2, e1 = [M1[0] + tx * h, M1[1] + ty * h, zR], e2 = [M2[0] - tx * h, M2[1] - ty * h, zR], a = P3(A, ov, -ov, zT - ov * sl), bq = P3(B, ov, ov, zT - ov * sl), c = P3(C, -ov, ov, zT - ov * sl), d = P3(D, -ov, -ov, zT - ov * sl);
      RF.face([a, bq, e2, e1], uvq([a, bq, e2, e1], [0, 0, 1, 1]), rr, rg_, rb); RF.face([c, d, e1, e2], uvq([c, d, e1, e2], [0, 0, 1, 1]), rr * .96, rg_ * .96, rb * .96);
      RF.face([bq, c, e2], [[0, rrow(row, 0)], [dp / US[row], rrow(row, 0)], [dp / US[row] / 2, rrow(row, vk)]], rr, rg_, rb); RF.face([d, a, e1], [[0, rrow(row, 0)], [dp / US[row], rrow(row, 0)], [dp / US[row] / 2, rrow(row, vk)]], rr * .96, rg_ * .96, rb * .96);
    } else {
      const a = P3(A, ov, -og, zT - ov * sl), bq = P3(B, ov, og, zT - ov * sl), c = P3(C, -ov, og, zT - ov * sl), d = P3(D, -ov, -og, zT - ov * sl), m1 = [M1[0] - tx * og, M1[1] - ty * og, zR], m2 = [M2[0] + tx * og, M2[1] + ty * og, zR];
      RF.face([a, bq, m2, m1], uvq([a, bq, m2, m1], [0, 0, 1, 1]), rr, rg_, rb); RF.face([c, d, m1, m2], uvq([c, d, m1, m2], [0, 0, 1, 1]), rr * .95, rg_ * .95, rb * .95);
      { const kc = rmat === 0 ? .86 : 1.1, zc = zR + .05, hc = .17, v0 = rrow(2, .4), v1 = rrow(2, .46);   /* cumbrera */
        RF.tris([[m1[0] + nfx * hc, m1[1] + nfy * hc, zc], [m2[0] + nfx * hc, m2[1] + nfy * hc, zc], [m2[0] - nfx * hc, m2[1] - nfy * hc, zc], [m1[0] - nfx * hc, m1[1] - nfy * hc, zc]], [[0, v0], [.04, v0], [.04, v1], [0, v1]], [0, 1, 2, 0, 2, 3], 0, 0, 1, Math.min(1, rr * kc), Math.min(1, rg_ * kc), Math.min(1, rb * kc)); }
      const c1 = sc(1), c3 = sc(3), r1 = side(1), r3 = side(3), fr = Math.min(1, rise / 2.9);
      F.face([[B[0], B[1], zT], [C[0], C[1], zT], [M2[0], M2[1], zR]], [[0, vrow(r1, .5)], [dp / 24, vrow(r1, .5)], [dp / 48, vrow(r1, .5 + fr * .5)]], c1[0], c1[1], c1[2]); F.face([[D[0], D[1], zT], [A[0], A[1], zT], [M1[0], M1[1], zR]], [[0, vrow(r3, .5)], [dp / 24, vrow(r3, .5)], [dp / 48, vrow(r3, .5 + fr * .5)]], c3[0], c3[1], c3[2]);
    }
    if (kind === 3) {   /* campanario */
      const s = Math.min(2.2, wd * .22), cx = A[0] + tx * (s + .2) - nfx * (s + .2), cy = A[1] + ty * (s + .2) - nfy * (s + .2), zt = zF + H + 5.5, q = [[cx - tx * s + nfx * s, cy - ty * s + nfy * s], [cx + tx * s + nfx * s, cy + ty * s + nfy * s], [cx + tx * s - nfx * s, cy + ty * s - nfy * s], [cx - tx * s - nfx * s, cy - ty * s - nfy * s]];
      for (let k = 0; k < 4; k++) { const p = q[k], p2 = q[(k + 1) % 4], l = 2 * s; F.wall(p[0], p[1], p2[0], p2[1], zF, zt, (p2[1] - p[1]) / l, -(p2[0] - p[0]) / l, 0, .125, vrow(4, 0), vrow(4, 1), wr, wg, wb); RF.face([[p[0], p[1], zt], [p2[0], p2[1], zt], [cx, cy, zt + 3.4]], [[0, rrow(0, 0)], [.5, rrow(0, 0)], [.25, rrow(0, 1)]], rr, rg_, rb); }
    }
  }
}

/* ───────── celdas ───────── */
export function initNear() {
  const fa = facadeAtlas(), g = NEAR.group = new THREE.Group(); g.name = 'cerca';
  const mf = NEAR.mFac = new THREE.MeshStandardMaterial({ map: fa.map, vertexColors: true, side: THREE.DoubleSide, roughness: .86, metalness: 0, envMapIntensity: .8, emissive: 0xffffff, emissiveMap: fa.em, emissiveIntensity: 0 }); vidrioVivo(mf);   /* los vidrios reflejan el cielo y el Sol (gfx/post.js) */
  /* el pañete se tiñe con el color de la casa; los vidrios (azulados y sin tinte) reflejan el cielo */
  mf.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#if defined( USE_COLOR )\n diffuseColor.rgb *= mix(vec3(1.0), vColor, sampledDiffuseColor.a);\n#endif\n float gls = (1.0 - sampledDiffuseColor.a) * step(sampledDiffuseColor.r * 1.2 + 0.004, sampledDiffuseColor.b) * step(sampledDiffuseColor.r, 0.25);\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.60, 0.68), gls * 0.6);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.06, gls);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(metalness, 0.85, gls);'); };
  NEAR.mRoof = new THREE.MeshStandardMaterial({ map: roofAtlas(), vertexColors: true, side: THREE.DoubleSide, roughness: .82, metalness: .05, envMapIntensity: .4 });
  /* la coordenada v de las cubiertas lleva la fila del atlas (parte entera de v / 16) y, dentro de ella, vueltas que se repiten a lo
     alto: así las hiladas de teja y los solapes de las láminas tienen su tamaño en cualquier faldón, sea corto o largo */
  NEAR.mRoof.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `{ float fila = floor( vMapUv.y / 16.0 ), vv = vMapUv.y - fila * 16.0; vec2 uc = vec2( vMapUv.x, vv * 0.242 ), ua = vec2( vMapUv.x, 1.0 - ( fila + 1.0 ) * 0.25 + 0.004 + 0.242 * fract( vv ) );
      vec4 sampledDiffuseColor = textureGrad( map, ua, dFdx( uc ), dFdy( uc ) ); diffuseColor *= sampledDiffuseColor; }`); };
  NEAR.mRoof.customProgramCacheKey = () => 'cubiertas';
  orthoPatch(NEAR.mRoof, 0, .92, true, [330, 600]);   /* alrededor del tren, tejados modelados; la foto aérea solo entra a lo lejos, donde ya no se distingue una lámina de otra */
  G.scene.add(g);
}
function start(ci) {
  const a = ci % W.gx, b = (ci / W.gx) | 0, list = [];
  for (let j = b * 4; j < b * 4 + 4 && j < W.ly; j++) for (let i = a * 4; i < a * 4 + 4 && i < W.lx; i++) { const lc = j * W.lx + i; for (let k = W.bStart[lc]; k < W.bStart[lc + 1]; k++) if (!W.bHide[W.bIdx[k]]) list.push(W.bIdx[k]); }
  return { ci, a, b, list, i: 0, F: new Buf(), RF: new Buf(), group: new THREE.Group(), stage: 0, extra: 0 };
}
function step(c, t1) {
  if (c.stage === 0) { while (c.i < c.list.length) { build(c.list[c.i++], c.F, c.RF); if ((c.i & 7) === 0 && performance.now() > t1) return false; } c.stage = 1; return false; }
  if (c.stage === 1) { const m1 = c.F.mesh(NEAR.mFac), m2 = c.RF.mesh(NEAR.mRoof); if (m1) c.group.add(m1); if (m2) c.group.add(m2); c.F = c.RF = null; NEAR.group.add(c.group); setCellHidden(c.ci, true); c.stage = 2; return false; }
  if (c.stage === 2) { while (c.extra < NEAR.extra.length) { NEAR.extra[c.extra++](c); if (performance.now() > t1) return false; } c.stage = 3; NEAR.built++; }
  return true;
}
function unload(c) { if (c.stage >= 2) { NEAR.group.remove(c.group); setCellHidden(c.ci, false); } c.group.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); if (c.carros) quitar(c.carros); NEAR.cells.delete(c.ci); }
const dCell = (a, b, x, y) => Math.hypot(Math.max(a * CHUNK - x, 0, x - (a + 1) * CHUNK), Math.max(b * CHUNK - y, 0, y - (b + 1) * CHUNK));
/* mantiene las celdas alrededor del punto de interés; gasta como mucho `ms` milisegundos por llamada */
export function updateNear(x, y, ms) {
  const a0 = Math.max(0, Math.floor((x - NEAR.R1) / CHUNK)), a1 = Math.min(W.gx - 1, Math.floor((x + NEAR.R1) / CHUNK)), b0 = Math.max(0, Math.floor((y - NEAR.R1) / CHUNK)), b1 = Math.min(W.gy - 1, Math.floor((y + NEAR.R1) / CHUNK));
  for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const ci = b * W.gx + a; if (!NEAR.cells.has(ci) && dCell(a, b, x, y) <= NEAR.R1) NEAR.cells.set(ci, start(ci)); }
  let best = null, bd = 1e9, pend = 0;
  for (const c of NEAR.cells.values()) { const d = dCell(c.a, c.b, x, y); if (d > NEAR.R2) { unload(c); continue; } if (c.stage < 3) { pend++; if (d < bd) { bd = d; best = c; } } }
  NEAR.pending = pend; if (!best) return 0;
  if (ms <= 0) return pend; const t1 = performance.now() + ms; while (performance.now() < t1) { if (step(best, t1)) { NEAR.pending--; break; } }
  return NEAR.pending;
}
