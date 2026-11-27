/* Hitos de Pereira, modelados a mano a partir de fotografías:
   · Antigua Estación del Ferrocarril (Parque Olaya Herrera): dos pisos en amarillo y blanco, zócalo azul, corredor con balcón
     y torre del reloj; delante, el coche de viajeros que se conserva.
   · Gobernación de Risaralda (Laureano Forero): bandas de concreto a la vista, cada piso volando sobre el de abajo.
   · Viaducto César Gaviria Trujillo: atirantado, 211 m de vano central, dos pilonos en Y invertida.
   Cada uno sustituye al volumen genérico que el mapa trae en su sitio. */
import * as THREE from 'three';
import { lerp, clamp } from '../util.js';
import { W, M, gz, gzRaw, inPoly } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';

const HERO = { station: null, gob: [], cat: null };
export function findBld(x, y, lim) { let best = -1, bd = lim || 12; for (let b = 0; b < W.nb; b++) { const d = Math.hypot(W.bCx[b] - x, W.bCy[b] - y); if (d < bd) { bd = d; best = b; } } return best; }
export const ring = b => { const n = W.bN[b], o = W.bOff[b] * 2, out = []; for (let k = 0; k < n; k++) out.push([W.V[o + k * 2], W.V[o + k * 2 + 1]]); return out; };
/* antes de levantar la ciudad: se apartan los volúmenes genéricos que se van a sustituir y se corrigen alturas imposibles */
export function prepLandmarks() {
  const st = findBld(2805, 2900, 10); if (st >= 0) { HERO.station = { b: st, P: ring(st) }; W.bHide[st] = 1; }
  for (const [x, y] of [[2902, 2916], [2924, 2955]]) { const b = findBld(x, y, 14); if (b >= 0 && !W.bHide[b]) { HERO.gob.push({ b, P: ring(b) }); W.bHide[b] = 1; } }
  /* la Catedral (la iglesia de la Plaza de Bolívar) y el volumen que el mapa pone bajo el Bolívar Desnudo */
  { let best = -1, bd = 45; for (let b = 0; b < W.nb; b++) if (W.bKind[b] === 3) { const d = Math.hypot(W.bCx[b] - 2785, W.bCy[b] - 3552); if (d < bd) { bd = d; best = b; } } if (best >= 0) { HERO.cat = { b: best, P: ring(best) }; W.bHide[best] = 1; }
    const sb = findBld(2898, 3517, 9); if (sb >= 0 && W.bR[sb] < 10) W.bHide[sb] = 1; }
  /* los mangos de la plaza: una hilera por cada lado y unos cuantos dentro */
  { W.forceTree = W.forceTree || new Map(); const Q = PLAZA, add = (x, y, h) => { const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp: 0, h }); };
    for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.round(l / 10), cx = (Q[0][0] + Q[2][0]) / 2, cy = (Q[0][1] + Q[2][1]) / 2; for (let q = 0; q < m; q++) { const f = (q + .5) / m, x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f); add(x + (cx - x) * .09, y + (cy - y) * .09, 11 + (q * 7 % 5) * .6); } }
    for (const [fx, fy] of [[.3, .3], [.7, .3], [.3, .7], [.7, .72], [.5, .22], [.5, .8]]) add(lerp(lerp(Q[0][0], Q[1][0], fx), lerp(Q[3][0], Q[2][0], fx), fy), lerp(lerp(Q[0][1], Q[1][1], fx), lerp(Q[3][1], Q[2][1], fx), fy), 12.5); }
  /* alrededor de cada monumento no se siembra nada: tienen que verse */
  W.noTree = (M.mon || []).map(m => [m[1], m[2], /Bol[ií]var/.test(m[0]) ? 10 : 6]);
  /* manzanas enteras que el mapa trae con decenas de pisos */
  for (let b = 0; b < W.nb; b++) if (W.bR[b] > 55 && W.bH[b] > 34) { const dz = W.bH[b] - 16; W.bH[b] = 16; W.bZ1[b] -= dz; }
}
/* Plaza de Bolívar: la manzana abierta frente a la Catedral (esquinas tomadas del mapa: SO, SE, NE, NO) */
const PLAZA = [[2835, 3486], [2912.5, 3477], [2918.5, 3556.5], [2837, 3565]];
export const tex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
export class Geo {
  constructor() { this.pos = []; this.uv = []; this.idx = []; }
  /* cuadrilátero en coordenadas del mapa (x este, y norte, z arriba), antihorario visto desde fuera */
  quad(a, b, c, d, u0, v0, u1, v1) { const n = this.pos.length / 3; for (const p of [a, b, c, d]) this.pos.push(p[0], p[2], -p[1]); this.uv.push(u0, v0, u1, v0, u1, v1, u0, v1); this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  wall(p, q, z0, z1, u0, v0, u1, v1) { this.quad([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], u0, v0, u1, v1); }
  poly(P, z, up) { const n = this.pos.length / 3; for (const p of P) { this.pos.push(p[0], z, -p[1]); this.uv.push(p[0] / 6, p[1] / 6); }
    const tris = P.length > 4 ? THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []) : [[0, 1, 2], [0, 2, 3]].slice(0, P.length - 2);
    for (const t of tris) { const ccw = (P[t[1]][0] - P[t[0]][0]) * (P[t[2]][1] - P[t[0]][1]) - (P[t[1]][1] - P[t[0]][1]) * (P[t[2]][0] - P[t[0]][0]) > 0; (ccw === up) ? this.idx.push(n + t[0], n + t[1], n + t[2]) : this.idx.push(n + t[0], n + t[2], n + t[1]); } }
  box(cx, cy, cz, sx, sy, sz, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), R = (x, y) => [cx + x * c - y * s, cy + x * s + y * c], q = [R(-sx / 2, -sy / 2), R(sx / 2, -sy / 2), R(sx / 2, sy / 2), R(-sx / 2, sy / 2)]; for (let k = 0; k < 4; k++) this.wall(q[k], q[(k + 1) % 4], cz - sz / 2, cz + sz / 2, 0, 0, 1, 1); this.poly(q, cz + sz / 2, true); this.poly(q, cz - sz / 2, false); }
  mesh(mat, cast) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.idx); const f = g.toNonIndexed(); f.computeVertexNormals(); const m = new THREE.Mesh(f, mat); m.castShadow = cast !== false; m.receiveShadow = true; m.matrixAutoUpdate = false; return m; }
}
/* polígono desplazado d metros hacia fuera (d < 0, hacia dentro); vale para plantas sencillas en sentido antihorario */
export function offset(P, d) { const n = P.length, out = []; for (let k = 0; k < n; k++) { const a = P[(k + n - 1) % n], b = P[k], c = P[(k + 1) % n], e1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, n1 = [(b[1] - a[1]) / e1, -(b[0] - a[0]) / e1], n2 = [(c[1] - b[1]) / e2, -(c[0] - b[0]) / e2], den = Math.max(.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]); out.push([b[0] + (n1[0] + n2[0]) / den * d, b[1] + (n1[1] + n2[1]) / den * d]); } return out; }

/* ───────── antigua estación ───────── */
function station(g) {
  const S = HERO.station; if (!S || S.P.length !== 4) return;
  /* el frente es el lado largo que da al sur, a la avenida */
  let P = S.P; { let k0 = 0, best = -1e9; for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = l - (a[1] + b[1]) * .5 * .2; if (s > best) { best = s; k0 = k; } } P = [0, 1, 2, 3].map(k => P[(k0 + k) % 4]); }
  const [A, B, C, D] = P, L = Math.hypot(B[0] - A[0], B[1] - A[1]), dep = Math.hypot(C[0] - B[0], C[1] - B[1]), tx = (B[0] - A[0]) / L, ty = (B[1] - A[1]) / L, nx = ty, ny = -tx, yaw = Math.atan2(ty, tx);
  const z0 = Math.max(...P.map(p => gz(p[0], p[1]))) + .25, zb = Math.min(...P.map(p => gz(p[0], p[1]))) - 1, H1 = 4.5, H2 = 4.1, PAR = 1.1, zt = z0 + H1 + H2 + PAR, NB = 9;
  const YEL = '#ecd68c', WHITE = '#f6f3ea', BLUE = '#5d7f9c', WOOD = '#6a452c';
  const facade = lit => tex(2048, 512, (c, w, h) => {
    const Y = m => h - m / (H1 + H2 + PAR) * h, bw = w / NB;
    if (lit) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); } else { c.fillStyle = YEL; c.fillRect(0, 0, w, h); for (let k = 0; k < 2600; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(120,96,40,.06)' : 'rgba(255,255,255,.08)'; c.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 9, 2 + Math.random() * 5); }
      c.fillStyle = BLUE; c.fillRect(0, Y(.95), w, h - Y(.95)); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, Y(.95), w, 3);
      c.fillStyle = WHITE; c.fillRect(0, Y(H1 + .22), w, Y(H1 - .12) - Y(H1 + .22)); c.fillRect(0, Y(H1 + H2 + .2), w, Y(H1 + H2 - .16) - Y(H1 + H2 + .2)); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, Y(H1 - .12), w, 3); c.fillRect(0, Y(H1 + H2 - .16), w, 3);
      /* balaustrada del remate */
      c.fillStyle = YEL; c.fillRect(0, 0, w, Y(H1 + H2 + .2)); c.fillStyle = WHITE; c.fillRect(0, 0, w, 7); for (let x = 6; x < w; x += 15) { c.fillRect(x, 7, 6, Y(H1 + H2 + .2) - 7); } c.fillStyle = 'rgba(40,36,30,.55)'; for (let x = 12; x < w; x += 15) c.fillRect(x, 9, 9, Y(H1 + H2 + .2) - 11); }
    for (let k = 0; k < NB; k++) { const x = k * bw, cx = x + bw / 2;
      if (!lit) { c.fillStyle = WHITE; c.fillRect(x - 9, Y(H1 + H2 - .16), 18, Y(0) - Y(H1 + H2 - .16)); c.fillRect(x + bw - 9, Y(H1 + H2 - .16), 18, Y(0) - Y(H1 + H2 - .16)); }
      /* planta baja: puerta con arco; arriba, ventana con postigos y antepecho */
      const dw = bw * .36, dh = 3.0, wy0 = Y(H1 + 3.05), wy1 = Y(H1 + .95);
      if (lit) { if ((k * 7 + 3) % 5 < 3) { c.fillStyle = '#ffd596'; c.fillRect(cx - dw * .42, wy0 + 6, dw * .84, wy1 - wy0 - 10); } if (k % 3 === 1) { c.fillStyle = '#ffcf8a'; c.fillRect(cx - dw / 2 + 8, Y(dh - .5), dw - 16, Y(1.4) - Y(dh - .5)); } continue; }
      c.fillStyle = WHITE; c.beginPath(); c.moveTo(cx - dw / 2 - 9, Y(0)); c.lineTo(cx - dw / 2 - 9, Y(dh - .7)); c.arc(cx, Y(dh - .7), dw / 2 + 9, Math.PI, 0); c.lineTo(cx + dw / 2 + 9, Y(0)); c.fill();
      c.fillStyle = WOOD; c.beginPath(); c.moveTo(cx - dw / 2, Y(0)); c.lineTo(cx - dw / 2, Y(dh - .7)); c.arc(cx, Y(dh - .7), dw / 2, Math.PI, 0); c.lineTo(cx + dw / 2, Y(0)); c.fill();
      c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(cx - 2, Y(dh - .7), 4, Y(0) - Y(dh - .7)); c.fillStyle = 'rgba(30,40,50,.75)'; c.beginPath(); c.arc(cx, Y(dh - .7), dw / 2 - 7, Math.PI, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.1)'; for (const q of [-.25, .25]) c.fillRect(cx + dw * q - 9, Y(dh - 1.0), 18, Y(.5) - Y(dh - 1.0));
      c.fillStyle = WHITE; c.fillRect(cx - dw * .5 - 8, wy0 - 8, dw + 16, wy1 - wy0 + 16); c.fillStyle = '#2c3a46'; c.fillRect(cx - dw * .42, wy0, dw * .84, wy1 - wy0); c.fillStyle = WOOD; c.fillRect(cx - dw * .42, wy0, dw * .2, wy1 - wy0); c.fillRect(cx + dw * .22, wy0, dw * .2, wy1 - wy0); c.fillStyle = WHITE; c.fillRect(cx - 2, wy0, 4, wy1 - wy0); c.fillRect(cx - dw * .42, (wy0 + wy1) / 2 - 2, dw * .84, 4); }
  });
  const tF = facade(false), mF = new THREE.MeshStandardMaterial({ map: tF, roughness: .86, emissive: 0xffffff, emissiveMap: facade(true), emissiveIntensity: 0 }); mF.userData.night = 1; TRK.nightMats = (TRK.nightMats || []).concat(mF);
  const mPlain = new THREE.MeshStandardMaterial({ color: 0xece0b0, roughness: .9 }), mWhite = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: .8 }), mSlab = new THREE.MeshStandardMaterial({ color: 0x9c9890, roughness: .9 }), mRed = new THREE.MeshStandardMaterial({ color: 0x8e3327, roughness: .7 }), mBase = new THREE.MeshStandardMaterial({ color: 0x5d7f9c, roughness: .9 });
  const F = new Geo(), sideU = dep / L;
  F.wall(A, B, z0, zt, 0, 0, 1, 1); F.wall(C, D, z0, zt, 0, 0, 1, 1); F.wall(B, C, z0, zt, 0, 0, sideU, 1); F.wall(D, A, z0, zt, 0, 0, sideU, 1); g.add(F.mesh(mF));
  const base = new Geo(); for (let k = 0; k < 4; k++) base.wall(P[k], P[(k + 1) % 4], zb, z0, 0, 0, 1, 1); g.add(base.mesh(mBase));
  const roof = new Geo(); roof.poly(offset(P, -.25), zt - PAR, true); for (let k = 0; k < 4; k++) { const I = offset(P, -.25); roof.wall(I[(k + 1) % 4], I[k], zt - PAR, zt, 0, 0, 1, 1); } g.add(roof.mesh(mSlab));
  /* corredor del frente: losa con balcón sobre columnas */
  const along = (u, o) => [A[0] + tx * u + nx * o, A[1] + ty * u + ny * o], can = new Geo(), wh = new Geo(), bw = L / NB;
  can.box(...along(L / 2, 1.5), z0 + H1 - .05, L + .6, 3.2, .22, yaw); for (let k = 0; k <= NB; k++) can.box(...along(clamp(k * bw, .25, L - .25), 2.75), z0 + H1 / 2 - .1, .22, .22, H1 - .2, yaw); g.add(can.mesh(mPlain));
  wh.box(...along(L / 2, 3.05), z0 + H1 + .95, L + .6, .07, .07, yaw); wh.box(...along(L / 2, 3.05), z0 + H1 + .5, L + .6, .05, .05, yaw); for (let u = 0; u <= L + .01; u += .62) wh.box(...along(u, 3.05), z0 + H1 + .52, .05, .05, .9, yaw);
  /* torre del reloj, al centro del frente */
  const tw = 4.4, tc = along(L / 2, -tw / 2 - .1), zc = zt - .2, th = 5.6, T = new Geo(), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(e => [tc[0] + tx * e[0] * tw / 2 + nx * -e[1] * tw / 2, tc[1] + ty * e[0] * tw / 2 + ny * -e[1] * tw / 2]);
  const tClock = tex(256, 320, (c, w, h) => { c.fillStyle = YEL; c.fillRect(0, 0, w, h); c.fillStyle = WHITE; c.fillRect(0, 0, 14, h); c.fillRect(w - 14, 0, 14, h); c.fillRect(0, 0, w, 16); c.fillRect(0, h - 22, w, 22); c.fillRect(0, h * .56, w, 10);
    c.fillStyle = '#3f6f9e'; c.beginPath(); c.arc(w / 2, h * .3, 62, 0, 7); c.fill(); c.fillStyle = '#f4f2ea'; c.beginPath(); c.arc(w / 2, h * .3, 50, 0, 7); c.fill(); c.strokeStyle = '#1d2430'; c.lineWidth = 5; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 38, h * .3 + Math.sin(a) * 38); c.lineTo(w / 2 + Math.cos(a) * 46, h * .3 + Math.sin(a) * 46); c.stroke(); } c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2, h * .3); c.lineTo(w / 2 + 20, h * .3 - 20); c.moveTo(w / 2, h * .3); c.lineTo(w / 2 - 6, h * .3 - 38); c.stroke();
    c.fillStyle = '#3f6f9e'; c.fillRect(w * .28, h * .62, w * .44, h * .28); c.fillStyle = 'rgba(0,0,0,.35)'; for (let y = h * .64; y < h * .9; y += 10) c.fillRect(w * .28, y, w * .44, 4); });
  for (let k = 0; k < 4; k++) T.wall(q[k], q[(k + 1) % 4], zc, zc + th, 0, 0, 1, 1); g.add(T.mesh(new THREE.MeshStandardMaterial({ map: tClock, roughness: .85 })));
  wh.box(tc[0], tc[1], zc + th + .12, tw + .5, tw + .5, .24, yaw); g.add(wh.mesh(mWhite));
  const cap = new Geo(), apex = [tc[0], tc[1], zc + th + 2.5], qo = offset(q, .3); for (let k = 0; k < 4; k++) { const a = qo[k], b = qo[(k + 1) % 4]; const n = cap.pos.length / 3; cap.pos.push(a[0], zc + th + .24, -a[1], b[0], zc + th + .24, -b[1], apex[0], apex[2], -apex[1]); cap.uv.push(0, 0, 1, 0, .5, 1); cap.idx.push(n, n + 1, n + 2); } cap.box(tc[0], tc[1], zc + th + 3, .12, .12, 1.2, yaw); g.add(cap.mesh(mRed));
  /* el coche de viajeros que se conserva delante, sobre su tramo de vía */
  { const wc = along(L * .86, 6.2), wz = gz(wc[0], wc[1]) + .1, Wg = new Geo(), Rr = new Geo(), Dk = new Geo(), LW = 15.5;
    const tW = tex(1024, 128, (c, w, h) => { c.fillStyle = '#39423c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 14; k++) { const x = 40 + k * 68; c.fillStyle = '#20262a'; c.fillRect(x, 26, 44, 46); c.fillStyle = 'rgba(180,200,210,.25)'; c.fillRect(x + 3, 29, 38, 20); c.fillStyle = '#4a544c'; c.fillRect(x - 3, 72, 50, 4); } c.fillStyle = '#d9b520'; c.font = '700 26px "Barlow Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.fillText('FERROCARRIL DE CALDAS', w / 2, 108); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, h - 6, w, 6); });
    const c2 = Math.cos(yaw), s2 = Math.sin(yaw), R = (x, y) => [wc[0] + x * c2 - y * s2, wc[1] + x * s2 + y * c2], bq = [R(-LW / 2, -1.4), R(LW / 2, -1.4), R(LW / 2, 1.4), R(-LW / 2, 1.4)];
    Wg.wall(bq[0], bq[1], wz + 1.0, wz + 3.5, 0, 0, 1, 1); Wg.wall(bq[2], bq[3], wz + 1.0, wz + 3.5, 0, 0, 1, 1); Wg.wall(bq[1], bq[2], wz + 1.0, wz + 3.5, 0, 0, .12, 1); Wg.wall(bq[3], bq[0], wz + 1.0, wz + 3.5, 0, 0, .12, 1); Wg.poly(bq, wz + 1.0, false); g.add(Wg.mesh(new THREE.MeshStandardMaterial({ map: tW, roughness: .7, metalness: .2 })));
    /* techo abombado, rojo */
    for (let k = 0; k < 6; k++) { const a0 = -1.15 + k * (2.3 / 6), a1 = a0 + 2.3 / 6, p = a => [Math.sin(a) * 1.58, wz + 3.5 + (Math.cos(a) - Math.cos(1.15)) * .95]; const [y0, h0] = p(a0), [y1, h1] = p(a1), e0 = R(-LW / 2 - .5, y0), e1 = R(LW / 2 + .5, y0), e2 = R(LW / 2 + .5, y1), e3 = R(-LW / 2 - .5, y1); Rr.quad([e0[0], e0[1], h0], [e1[0], e1[1], h0], [e2[0], e2[1], h1], [e3[0], e3[1], h1], 0, 0, 1, 1); } g.add(Rr.mesh(mRed));
    for (const x of [-LW / 2 + 2.4, LW / 2 - 2.4]) { const b = R(x, 0); Dk.box(b[0], b[1], wz + .62, 2.6, 2.2, .5, yaw); for (const dx of [-.8, .8]) { const wq = R(x + dx, 0); Dk.box(wq[0], wq[1], wz + .42, .8, 1.5, .8, yaw); } } Dk.box(wc[0], wc[1], wz + .95, LW + 1.6, 2.5, .16, yaw);
    for (const y of [-.72, .72]) { const r = R(0, y); Dk.box(r[0], r[1], wz + .03, LW + 6, .08, .14, yaw); } g.add(Dk.mesh(new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: .6, metalness: .5 })));
    const bal = new Geo(); bal.box(wc[0], wc[1], wz - .12, LW + 7, 3.2, .3, yaw); g.add(bal.mesh(new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 1 }), false)); }
}
/* ───────── Gobernación de Risaralda ───────── */
function gobernacion(g) {
  if (!HERO.gob.length) return;
  const tC = tex(256, 256, (c, w, h) => { c.fillStyle = '#b9b3a7'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = `rgba(${Math.random() < .5 ? '70,66,58' : '235,230,220'},${.05 + Math.random() * .09})`; c.fillRect(x, 0, 8, h); } for (let k = 0; k < 14; k++) { const x = Math.random() * w, gr = c.createLinearGradient(0, 0, 0, h * (.4 + Math.random() * .6)); gr.addColorStop(0, 'rgba(40,36,30,.3)'); gr.addColorStop(1, 'rgba(40,36,30,0)'); c.fillStyle = gr; c.fillRect(x, 0, 4 + Math.random() * 12, h); } c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, h - 5, w, 5); }); tC.wrapS = tC.wrapT = THREE.RepeatWrapping;
  const tG = tex(256, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3d5564'); gr.addColorStop(1, '#16212a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#6c6a64'; for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 5, h); c.fillRect(0, 0, w, 6); }); tG.wrapS = THREE.RepeatWrapping;
  const mC = new THREE.MeshStandardMaterial({ map: tC, roughness: .92 }), mG = new THREE.MeshStandardMaterial({ map: tG, roughness: .2, metalness: .5, envMapIntensity: 1 }), C = new Geo(), Gl = new Geo();
  for (const { P } of HERO.gob) {
    const z0 = Math.max(...P.map(p => gz(p[0], p[1]))) + .2, zb = Math.min(...P.map(p => gz(p[0], p[1]))) - 1, n = P.length, NL = 3, HF = 3.9, perim = k => Math.hypot(P[(k + 1) % n][0] - P[k][0], P[(k + 1) % n][1] - P[k][1]);
    for (let k = 0; k < n; k++) C.wall(offset(P, -1.2)[k], offset(P, -1.2)[(k + 1) % n], zb, z0 + .4, 0, 0, perim(k) / 4, .3);
    for (let lv = 0; lv < NL; lv++) { const zf = z0 + .4 + lv * HF, In = offset(P, -1.6 + lv * .5), Out = offset(P, .3 + lv * 1.1), Out2 = offset(P, .3 + lv * 1.1 - .28);
      for (let k = 0; k < n; k++) { const k2 = (k + 1) % n, l = perim(k); Gl.wall(In[k], In[k2], zf, zf + 2.6, 0, 0, l / 3.2, 1); C.wall(Out[k], Out[k2], zf + 2.6, zf + HF + .5, 0, 0, l / 4, .45); C.wall(Out2[k2], Out2[k], zf + HF, zf + HF + .5, 0, 0, l / 4, .15); }
      C.poly(Out, zf + 2.6, false); C.poly(Out2, zf + HF, true); }
    C.poly(offset(P, -1.6 + NL * .5), z0 + .4 + NL * HF + .02, true);
    /* pilotes de la planta baja */
    for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = perim(k), m = Math.max(1, Math.round(l / 7)); for (let q = 0; q < m; q++) { const f = (q + .5) / m; C.box(lerp(a[0], b[0], f), lerp(a[1], b[1], f), z0 + 1.5, .7, .7, 3, Math.atan2(b[1] - a[1], b[0] - a[0])); } }
  }
  g.add(C.mesh(mC)); g.add(Gl.mesh(mG, false));
}
/* ───────── viaducto César Gaviria Trujillo ───────── */
function viaducto(g) {
  const V = M.viaducto; if (!V || !V.p || V.p.length < 20) return;
  const P = V.p, n = P.length, mConc = new THREE.MeshStandardMaterial({ color: 0xd4d1c8, roughness: .78, metalness: 0, envMapIntensity: .35 }), mDeck = new THREE.MeshStandardMaterial({ color: 0xb4b0a6, roughness: .85, flatShading: true });
  const zAt = k => lerp(V.za, V.zb, k / (n - 1)), dir = k => { const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const pt = (k, o, dz) => { const d = dir(k); return new THREE.Vector3(P[k][0] + d[1] * o, zAt(k) + dz, -(P[k][1] - d[0] * o)); };
  { const PR = [[-13.4, -.15], [-13.4, .95], [-13.1, .95], [-13.1, -.15], [13.1, -.15], [13.1, .95], [13.4, .95], [13.4, -.15], [13.4, -.9], [7, -2.6], [-7, -2.6], [-13.4, -.9], [-13.4, -.15]], np = PR.length, pos = [], idx = [];
    for (let k = 0; k < n; k++) for (const p of PR) { const v = pt(k, p[0], p[1] - .3); pos.push(v.x, v.y, v.z); }
    for (let k = 0; k < n - 1; k++) for (let q = 0; q < np - 1; q++) { const a = k * np + q, b = a + 1, c = b + np, d = a + np; idx.push(a, b, c, a, c, d); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); const m = new THREE.Mesh(ge, mDeck); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  const beam = (a, b, w, d) => { const l = a.distanceTo(b), m = new THREE.Mesh(new THREE.BoxGeometry(w, l, d), mConc); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.castShadow = true; m.receiveShadow = true; g.add(m); };
  /* pilonos en Y invertida: dos patas que se juntan a dos tercios de la altura y siguen en un solo mástil del que cuelgan los tirantes */
  const wires = [], k1 = Math.max(8, V.mid - 11), k2 = Math.min(n - 9, V.mid + 11);
  for (const [k, top] of [[k1, 58], [k2, 52]]) {
    const zg = Math.min(gzRaw(P[k][0], P[k][1]), V.ground + 6) - 4, join = top * .58;
    for (const sd of [-1, 1]) { const base = pt(k, sd * 16.5, 0); base.y = zg; const knee = pt(k, sd * 15.2, -1.2), jn = pt(k, sd * 1.2, join); beam(base, knee, 3.6, 4.4); beam(knee, jn, 2.8, 3.6); }
    beam(pt(k, 0, join - 2.5), pt(k, 0, top), 3.4, 4.0); beam(pt(k, -15.6, -3.4), pt(k, 15.6, -3.4), 2.8, 3.8);
    for (let j = 1; j <= 10; j++) for (const s of [-1, 1]) { const q = k + s * j; if (q < 1 || q > n - 2) continue; const h = top - 1.5 - (10 - j) * ((top - join - 3) / 10); for (const sd of [-1, 1]) { const an = pt(k, sd * .9, h), dk = pt(q, sd * 12.7, .4); wires.push(an.x, an.y, an.z, dk.x, dk.y, dk.z); } }
  }
  { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); g.add(new THREE.LineSegments(ge, new THREE.LineBasicMaterial({ color: 0xf0eee6 }))); }
  for (let k = 3; k < n - 3; k += 6) { if (Math.abs(k - k1) < 4 || Math.abs(k - k2) < 4 || (k > k1 && k < k2)) continue; const zg = gzRaw(P[k][0], P[k][1]); if (zAt(k) - zg < 7) continue; const a = pt(k, 0, -2.8), b = a.clone(); b.y = zg - 3; beam(b, a, 6.5, 2.4); }
}
/* ───────── Catedral de Nuestra Señora de la Pobreza ───────── */
function catedral(g) {
  const C = HERO.cat; if (!C) return; const P = C.P, n = P.length;
  let tx = 1, ty = 0, bl = 0; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > bl) { bl = l; tx = (b[0] - a[0]) / l; ty = (b[1] - a[1]) / l; } } if (tx < 0) { tx = -tx; ty = -ty; }
  const cx0 = P.reduce((s, p) => s + p[0], 0) / n, cy0 = P.reduce((s, p) => s + p[1], 0) / n, U = p => (p[0] - cx0) * tx + (p[1] - cy0) * ty, V = p => -(p[0] - cx0) * ty + (p[1] - cy0) * tx, at = (u, v) => [cx0 + tx * u - ty * v, cy0 + ty * u + tx * v];
  let uMin = 1e9, uMax = -1e9; for (const p of P) { uMin = Math.min(uMin, U(p)); uMax = Math.max(uMax, U(p)); }
  let v0 = 1e9, v1 = -1e9; for (const p of P) if (U(p) > uMax - 10) { v0 = Math.min(v0, V(p)); v1 = Math.max(v1, V(p)); }
  const vc = (v0 + v1) / 2, z0 = gz(...at(uMax, vc)) + .3, zb = Math.min(...P.map(p => gz(p[0], p[1]))) - 1.2, HB = 17, HF = 19.5, TS = 3.2, uF = uMax + .15, S3 = (x, y, z) => new THREE.Vector3(x, z, -y);
  const BRICK = '#a8603f', OLIVE = '#8b8d6e', TRIM = '#b6b598';
  const bricks = (c, x, y, w, h) => { c.fillStyle = BRICK; c.fillRect(x, y, w, h); for (let yy = y, r = 0; yy < y + h; yy += 5, r++) for (let xx = x - (r % 2) * 7; xx < x + w; xx += 14) { const j = (Math.random() - .5) * 34; c.fillStyle = `rgb(${168 + j},${96 + j * .6},${63 + j * .4})`; c.fillRect(Math.max(x, xx), yy, Math.min(13, x + w - Math.max(x, xx)), 4); } };
  const arch = (c, cx, yb, w, h, fill, rim) => { if (rim) { c.fillStyle = rim; c.beginPath(); c.moveTo(cx - w / 2 - 7, yb); c.lineTo(cx - w / 2 - 7, yb - h + w / 2); c.arc(cx, yb - h + w / 2, w / 2 + 7, Math.PI, 0); c.lineTo(cx + w / 2 + 7, yb); c.fill(); } c.fillStyle = fill; c.beginPath(); c.moveTo(cx - w / 2, yb); c.lineTo(cx - w / 2, yb - h + w / 2); c.arc(cx, yb - h + w / 2, w / 2, Math.PI, 0); c.lineTo(cx + w / 2, yb); c.fill(); };
  const stucco = (c, x, y, w, h) => { c.fillStyle = OLIVE; c.fillRect(x, y, w, h); for (let k = 0; k < w * h / 900; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(50,50,36,.08)' : 'rgba(220,220,190,.07)'; c.fillRect(x + Math.random() * w, y + Math.random() * h, 4 + Math.random() * 10, 3 + Math.random() * 8); } };
  /* muros laterales: ladrillo abajo, estuco oliva arriba, un ventanal de medio punto por tramo */
  const tSide = tex(256, 512, (c, w, h) => { const Y = m => h - m / HB * h; stucco(c, 0, 0, w, Y(9.5)); bricks(c, 0, Y(9.5), w, h - Y(9.5)); c.fillStyle = TRIM; c.fillRect(0, Y(9.9), w, Y(9.3) - Y(9.9)); c.fillRect(0, 0, w, 12); c.fillRect(0, 0, 16, Y(9.5)); arch(c, w / 2, Y(10.8), 70, 130, '#1d2630', TRIM); arch(c, w / 2, Y(2.2), 60, 150, '#2a2019', '#c0a184'); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, Y(9.3), w, 3); }); tSide.wrapS = THREE.RepeatWrapping;
  const mSide = new THREE.MeshStandardMaterial({ map: tSide, roughness: .9 }), mOlive = new THREE.MeshStandardMaterial({ color: 0x8b8d6e, roughness: .9 }), mRoof = new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: .85 }), mDome = new THREE.MeshStandardMaterial({ color: 0x8e9398, roughness: .5, metalness: .35 }), mDark = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: .6, metalness: .4 });
  const Wl = new Geo(); let cum = 0; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); Wl.wall(a, b, zb, z0 + HB, cum / 6.5, (zb - z0) / HB, (cum + l) / 6.5, 1); cum += l; } g.add(Wl.mesh(mSide));
  const Rf = new Geo(); Rf.poly(P, z0 + HB, true); const uA = uMin + 9, uB = uMax - 6.5, hw = 7.6, zr = z0 + HB + 4.6, q3 = (u, v, z) => { const p = at(u, v); return [p[0], p[1], z]; };
  Rf.quad(q3(uA, vc - hw, z0 + HB), q3(uB, vc - hw, z0 + HB), q3(uB, vc, zr), q3(uA, vc, zr), 0, 0, 1, 1); Rf.quad(q3(uB, vc + hw, z0 + HB), q3(uA, vc + hw, z0 + HB), q3(uA, vc, zr), q3(uB, vc, zr), 0, 0, 1, 1); Rf.quad(q3(uA, vc + hw, z0 + HB), q3(uA, vc - hw, z0 + HB), q3(uA, vc, zr), q3(uA, vc, zr), 0, 0, 1, 1); g.add(Rf.mesh(mRoof));
  /* cúpula del crucero, sobre tambor */
  const round = (r0, r1, h, u, v, z, mat) => { const p = at(u, v), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 20), mat); m.position.copy(S3(p[0], p[1], z + h / 2)); m.castShadow = true; m.receiveShadow = true; g.add(m); };
  const dome = (r, u, v, z, sq) => { const p = at(u, v), m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), mDome); m.position.copy(S3(p[0], p[1], z)); m.scale.y = sq || 1; m.castShadow = true; g.add(m); };
  const cross = (u, v, z, s) => { const p = at(u, v), a = new THREE.Mesh(new THREE.BoxGeometry(.14 * s, 1.9 * s, .14 * s), mDark), b = new THREE.Mesh(new THREE.BoxGeometry(.14 * s, .14 * s, 1.0 * s), mDark); a.position.copy(S3(p[0], p[1], z + .95 * s)); b.position.copy(S3(p[0], p[1], z + 1.35 * s)); b.rotation.y = Math.PI + Math.atan2(ty, tx); g.add(a, b); };
  const uC = uMin + 21; round(6.3, 6.3, 5.5, uC, vc, z0 + HB, mOlive); dome(6.5, uC, vc, z0 + HB + 5.5, 1.05); round(1.1, 1.0, 2, uC, vc, z0 + HB + 12, mOlive); dome(1.25, uC, vc, z0 + HB + 14); cross(uC, vc, z0 + HB + 15.1, 1);
  /* fachada: cuerpo central entre las dos torres */
  const tCen = tex(512, 640, (c, w, h) => { const Y = m => h - m / HF * h; stucco(c, 0, 0, w, Y(9.5)); bricks(c, 0, Y(9.5), w, h - Y(9.5)); c.fillStyle = TRIM; c.fillRect(0, Y(10.1), w, Y(9.3) - Y(10.1)); c.fillRect(0, 0, w, 22); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, Y(9.3), w, 4); c.fillRect(0, 22, w, 4);
    arch(c, w / 2, h, 190, Y(0) - Y(7.6), '#17120e', '#c8b08c'); c.fillStyle = '#3a2a1e'; c.fillRect(w / 2 - 80, Y(4.6), 160, Y(0) - Y(4.6)); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(w / 2 - 2, Y(4.6), 4, Y(0) - Y(4.6));
    c.fillStyle = TRIM; c.beginPath(); c.arc(w / 2, Y(14.4), 78, 0, 7); c.fill(); c.fillStyle = '#2a3038'; c.beginPath(); c.arc(w / 2, Y(14.4), 62, 0, 7); c.fill(); c.strokeStyle = TRIM; c.lineWidth = 6; for (let k = 0; k < 8; k++) { c.beginPath(); c.moveTo(w / 2, Y(14.4)); c.lineTo(w / 2 + Math.cos(k * Math.PI / 4) * 62, Y(14.4) + Math.sin(k * Math.PI / 4) * 62); c.stroke(); } c.fillStyle = TRIM; c.beginPath(); c.arc(w / 2, Y(14.4), 16, 0, 7); c.fill();
    for (const x of [70, w - 70]) arch(c, x, Y(11.6), 46, 150, '#1d2630', TRIM); });
  const tTow = tex(256, 880, (c, w, h) => { const HT = 26.5, Y = m => h - m / HT * h; stucco(c, 0, 0, w, Y(9.5)); bricks(c, 0, Y(9.5), w, h - Y(9.5)); c.fillStyle = TRIM; c.fillRect(0, Y(10.1), w, Y(9.3) - Y(10.1)); c.fillRect(0, Y(19.9), w, Y(19.3) - Y(19.9)); c.fillRect(0, 0, w, 18); c.fillRect(0, 0, 20, Y(9.5)); c.fillRect(w - 20, 0, 20, Y(9.5));
    arch(c, w / 2, h, 120, Y(0) - Y(6.2), '#17120e', '#c8b08c'); arch(c, w / 2, Y(12), 54, 150, '#1d2630', TRIM); arch(c, w / 2, Y(21), 84, 150, '#3f4a52', TRIM); c.fillStyle = 'rgba(0,0,0,.4)'; for (let y = Y(25); y < Y(21); y += 9) c.fillRect(w / 2 - 38, y, 76, 4); });
  const tTowC = tex(256, 384, (c, w, h) => { stucco(c, 0, 0, w, h); c.fillStyle = TRIM; c.fillRect(0, 0, w, 16); c.fillRect(0, h - 14, w, 14); c.fillRect(0, 0, 18, h); c.fillRect(w - 18, 0, 18, h); for (const x of [w * .32, w * .68]) { arch(c, x, h * .86, 56, h * .62, '#3f4a52', TRIM); c.fillStyle = 'rgba(0,0,0,.4)'; for (let y = h * .34; y < h * .84; y += 10) c.fillRect(x - 25, y, 50, 4); } });
  const Fc = new Geo(); Fc.wall(at(uF, v0 + 2 * TS), at(uF, v1 - 2 * TS), z0, z0 + HF, 0, 0, 1, 1); g.add(Fc.mesh(new THREE.MeshStandardMaterial({ map: tCen, roughness: .9 })));
  const box4 = (u, v, hf, za, zt, mat) => { const G4 = new Geo(), q = [[u - hf, v - hf], [u + hf, v - hf], [u + hf, v + hf], [u - hf, v + hf]].map(e => at(e[0], e[1])); for (let k = 0; k < 4; k++) G4.wall(q[k], q[(k + 1) % 4], za, zt, 0, 0, 1, 1); G4.poly(q, zt, true); g.add(G4.mesh(mat)); };
  const mTow = new THREE.MeshStandardMaterial({ map: tTow, roughness: .9 });
  for (const v of [v0 + TS, v1 - TS]) { box4(uF - TS, v, TS, z0, z0 + 26.5, mTow); round(2.7, 2.7, 1.3, uF - TS, v, z0 + 26.5, mOlive); dome(2.9, uF - TS, v, z0 + 27.8, 1.1); cross(uF - TS, v, z0 + 31, .8); }
  const hc = 4.3; box4(uF - hc - .6, vc, hc, z0 + HF - .2, z0 + 31, new THREE.MeshStandardMaterial({ map: tTowC, roughness: .9 })); round(4.1, 4.1, 2.2, uF - hc - .6, vc, z0 + 31, mOlive); dome(4.4, uF - hc - .6, vc, z0 + 33.2, 1.15); round(.9, .8, 1.8, uF - hc - .6, vc, z0 + 38.2, mOlive); dome(1.0, uF - hc - .6, vc, z0 + 40); cross(uF - hc - .6, vc, z0 + 40.9, 1.1);
  /* atrio: tres gradas hasta la calle */
  const St = new Geo(); for (let k = 0; k < 3; k++) { const p = at(uF + 1.2 + k * .5, vc); St.box(p[0], p[1], z0 - .12 - k * .16, 2.6 + k, v1 - v0 + 2, .16, Math.atan2(ty, tx)); } g.add(St.mesh(new THREE.MeshStandardMaterial({ color: 0xa9a59a, roughness: .9 }), false));
}
/* ───────── Plaza de Bolívar y Bolívar Desnudo ───────── */
function plaza(g) {
  const Q = PLAZA, N = 10, pos = [], uv = [], idx = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const fx = i / N, fy = j / N, x = lerp(lerp(Q[0][0], Q[1][0], fx), lerp(Q[3][0], Q[2][0], fx), fy), y = lerp(lerp(Q[0][1], Q[1][1], fx), lerp(Q[3][1], Q[2][1], fx), fy); pos.push(x, gz(x, y) + .13, -y); uv.push(fx * 10, fy * 10); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
  const tP = tex(256, 256, (c, w, h) => { c.fillStyle = '#b3aa9a'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const j = (Math.random() - .5) * 16; c.fillStyle = `rgb(${182 + j},${172 + j},${156 + j})`; c.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } c.fillStyle = '#a2664c'; c.fillRect(0, 0, w, 14); c.fillRect(0, 0, 14, h); c.fillStyle = 'rgba(60,54,46,.35)'; for (let k = 0; k <= 8; k++) { c.fillRect(k * 32, 0, 1, h); c.fillRect(0, k * 32, w, 1); } }); tP.wrapS = tP.wrapT = THREE.RepeatWrapping;
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge.computeVertexNormals();
  const pm = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ map: tP, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); pm.receiveShadow = true; pm.matrixAutoUpdate = false; pm.renderOrder = 2; g.add(pm);
  /* Bolívar Desnudo (Rodrigo Arenas Betancourt, 1963): jinete desnudo sobre un caballo lanzado, con la bandera de fuego en alto; bronce sobre pedestal en rampa */
  const mon = (M.mon || []).find(m => /Bol[ií]var Desnudo/.test(m[0])) || ['', 2893.5, 3514.5], bx = mon[1], by = mon[2], bz = gz(bx, by) + .1, yaw = -Math.PI / 2, sc = 1.3, grp = new THREE.Group();
  const mBr = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: .42, metalness: .85, envMapIntensity: 1.1 }), mPl = new THREE.MeshStandardMaterial({ color: 0x9a968c, roughness: .9 });
  const blob = (x, y, z, rx, ry, rz, pitch) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mBr); m.scale.set(rx, rz, ry); m.position.set(x, z, -y); m.rotation.z = pitch || 0; m.castShadow = true; grp.add(m); };
  const limb = (a, b, r0, r1) => { const A = new THREE.Vector3(a[0], a[2], -a[1]), B = new THREE.Vector3(b[0], b[2], -b[1]), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), 10), mBr); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.castShadow = true; grp.add(m); };
  blob(0, 0, 4.2, 1.9, .72, .82, .2); limb([1.4, 0, 4.6], [2.7, 0, 5.5], .5, .3); blob(3.1, 0, 5.45, .58, .2, .26, -.5);
  for (const y of [-.28, .28]) { limb([1.4, y, 3.8], [2.6, y, 3.35], .2, .12); limb([2.6, y, 3.35], [3.4, y * 1.2, 2.95], .12, .07); limb([-1.4, y, 3.9], [-2.4, y, 3.25], .24, .13); limb([-2.4, y, 3.25], [-3.2, y * 1.2, 3.55], .13, .07); limb([.3, y * 1.6, 5.0], [.75, y * 1.9, 4.15], .16, .1); }
  limb([-1.9, 0, 4.5], [-3.3, 0, 4.95], .2, .04); blob(.4, 0, 5.3, .36, .3, .62, -.6); blob(1.0, 0, 5.95, .2, .19, .22); limb([.7, .2, 5.7], [1.95, .25, 6.4], .11, .08); limb([.7, -.2, 5.6], [1.5, -.3, 5.2], .11, .08);
  { const p = [], ix = []; for (let k = 0; k <= 12; k++) { const f = k / 12, x = 1.95 - f * 4.4, z = 6.4 + f * .9 + Math.sin(f * 7) * .22, w = .1 + Math.sin(Math.min(1, f * 1.6) * Math.PI) * .75, y = .25 + Math.sin(f * 9) * .18; p.push(x, z + w, -y, x, z - w * .4, -y); } for (let k = 0; k < 12; k++) { const a = k * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); fg.setIndex(ix); fg.computeVertexNormals(); const fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: .42, metalness: .85, side: THREE.DoubleSide })); fm.castShadow = true; grp.add(fm); }
  { const ramp = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.5, 1.3), mBr); ramp.position.set(-.6, 2.5, 0); ramp.rotation.z = .42; ramp.castShadow = true; grp.add(ramp); const pl = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.1, 3.4), mPl); pl.position.set(0, .55, 0); pl.castShadow = true; pl.receiveShadow = true; grp.add(pl); }
  grp.scale.setScalar(sc); grp.rotation.y = yaw; grp.position.set(bx, bz, -by); g.add(mergeStatic(grp));
}
/* ───────── los demás monumentos del mapa: pedestal de piedra y figura de bronce; La Rebeca, en su fuente ───────── */
function monuments(g) {
  const mBr = new THREE.MeshStandardMaterial({ color: 0x53412c, roughness: .4, metalness: .85, envMapIntensity: 1.1 }), mSt = new THREE.MeshStandardMaterial({ color: 0xb3aea2, roughness: .9 }), mWa = new THREE.MeshStandardMaterial({ color: 0x5f8fa3, roughness: .1, metalness: .2, envMapIntensity: 1.4 }), grp = new THREE.Group();
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, z, -y); m.castShadow = true; m.receiveShadow = true; grp.add(m); return m; };
  for (const mo of M.mon || []) { if (/Bol[ií]var Desnudo/.test(mo[0])) continue; const x = mo[1], y = mo[2], z = gz(x, y), reb = /Rebeca/.test(mo[0]), bai = /Bailarina/.test(mo[0]), ph = reb ? 1.2 : mo[0] ? 2.6 : 1.6, s = mo[0] ? 1.25 : .9;
    if (reb) { add(new THREE.CylinderGeometry(5.2, 5.4, .7, 28), mSt, x, y, z + .35); add(new THREE.CylinderGeometry(4.8, 4.8, .06, 28), mWa, x, y, z + .68); }
    add(new THREE.BoxGeometry(2.6 * s, .35, 2.6 * s), mSt, x, y, z + .18); add(new THREE.BoxGeometry(1.5 * s, ph, 1.5 * s), mSt, x, y, z + .35 + ph / 2); add(new THREE.BoxGeometry(1.75 * s, .18, 1.75 * s), mSt, x, y, z + .35 + ph + .09);
    const zb = z + .53 + ph; add(new THREE.CylinderGeometry(.2 * s, .16 * s, 1.5 * s, 10), mBr, x - .16 * s, y, zb + .75 * s); add(new THREE.CylinderGeometry(.2 * s, .16 * s, 1.5 * s, 10), mBr, x + .16 * s, y, zb + .75 * s);
    const torso = add(new THREE.SphereGeometry(1, 14, 10), mBr, x, y, zb + 2.0 * s); torso.scale.set(.36 * s, .62 * s, .26 * s); const head = add(new THREE.SphereGeometry(.21 * s, 12, 10), mBr, x, y, zb + 2.85 * s);
    for (const sd of [-1, 1]) { const up = bai || (sd > 0 && !reb), arm = add(new THREE.CylinderGeometry(.09 * s, .07 * s, 1.15 * s, 8), mBr, x + sd * (up ? .5 : .46) * s, y, zb + (up ? 2.75 : 1.9) * s); arm.rotation.z = sd * (up ? -.75 : .2); }
    if (reb) { const jar = add(new THREE.SphereGeometry(.26, 10, 8), mBr, x + .7, y, zb + 2.2); jar.scale.y = 1.3; } }
  if (grp.children.length) g.add(mergeStatic(grp));
}
export function buildLandmarks() {
  const g = new THREE.Group(); g.name = 'hitos';
  station(g); gobernacion(g); viaducto(g); catedral(g); plaza(g); monuments(g);
  G.scene.add(g);
}
