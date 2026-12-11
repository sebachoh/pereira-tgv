/* Hitos de Pereira, modelados a mano a partir de fotografías:
   · Antigua Estación del Ferrocarril (Parque Olaya Herrera): dos pisos en amarillo y blanco, zócalo azul, corredor con balcón
     y torre del reloj; delante, el coche de viajeros que se conserva.
   · (la Gobernación de Risaralda tiene su propio módulo, gobernacion.js)
   · Viaducto César Gaviria Trujillo: atirantado, 211 m de vano central, dos pilonos en Y invertida.
   Cada uno sustituye al volumen genérico que el mapa trae en su sitio. */
import * as THREE from 'three';
import { lerp, clamp } from '../util.js';
import { W, M, gz, gzRaw, inPoly, nearRoad } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { nearest } from '../track.js';
import { mergeStatic } from './merge.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const HERO = { station: null, gob: [], cat: null, via: null };
export function findBld(x, y, lim) { let best = -1, bd = lim || 12; for (let b = 0; b < W.nb; b++) { const d = Math.hypot(W.bCx[b] - x, W.bCy[b] - y); if (d < bd) { bd = d; best = b; } } return best; }
export const ring = b => { const n = W.bN[b], o = W.bOff[b] * 2, out = []; for (let k = 0; k < n; k++) out.push([W.V[o + k * 2], W.V[o + k * 2 + 1]]); return out; };
/* antes de levantar la ciudad: se apartan los volúmenes genéricos que se van a sustituir y se corrigen alturas imposibles */
export function prepLandmarks() {
  const st = findBld(2805, 2900, 10); if (st >= 0) { HERO.station = { b: st, P: ring(st) }; W.bHide[st] = 1; }
  for (const [x, y] of [[2902, 2916], [2924, 2955], [2897, 2967]])   /* torre, ala oriental y Asamblea: las levanta gobernacion.js */
    { const b = findBld(x, y, 14); if (b >= 0 && !W.bHide[b]) { HERO.gob.push({ b, P: ring(b) }); W.bHide[b] = 1; } }
  /* la Catedral (la iglesia de la Plaza de Bolívar) y el volumen que el mapa pone bajo el Bolívar Desnudo */
  { let best = -1, bd = 45; for (let b = 0; b < W.nb; b++) if (W.bKind[b] === 3) { const d = Math.hypot(W.bCx[b] - 2785, W.bCy[b] - 3552); if (d < bd) { bd = d; best = b; } } if (best >= 0) { HERO.cat = { b: best, P: ring(best) }; W.bHide[best] = 1; }
    const sb = findBld(2898, 3517, 9); if (sb >= 0 && W.bR[sb] < 10) W.bHide[sb] = 1; }
  /* La plaza es una explanada despejada (Street View): mangos y palmas van solo en una franja junto al borde; dentro no crece nada. */
  { W.forceTree = W.forceTree || new Map(); const Q = PLAZA, add = (x, y, h, sp) => { const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(Math.round(x * 2) + '_' + Math.round(y * 2), sp ? { sp, h } : { sp: 0, h, esp: 'mango' }); };   /* esp: el modelo que le pone arboles.js */
    for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.round(l / 10), cx = (Q[0][0] + Q[2][0]) / 2, cy = (Q[0][1] + Q[2][1]) / 2; for (let q = 0; q < m; q++) { const f = (q + .5) / m, x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), palm = (q + k) % 3 === 1; add(x + (cx - x) * .09, y + (cy - y) * .09, palm ? 15.5 + (q % 3) * 1.2 : 11 + (q * 7 % 5) * .6, palm ? 2 : 0); } }
    W.open = (W.open || []).concat([offset(PLAZA, -10)]); }
  /* Parque El Lago Uribe Uribe: una manzana de árboles altos con el estanque redondo en el centro (Street View, Carrera 8 con Calle 24).
     Las calles que lo rodean dan el borde; dentro se siembra en tresbolillo, salvo en el estanque y su anillo pavimentado. */
  { const L = (M.labels || []).find(l => /^Parque El Lago/.test(l[0]));
    if (L) { const cx = L[1], cy = L[2], borde = (dx, dy) => { for (let d = 14; d < 70; d += 1.5) { const r = nearRoad(cx + dx * d, cy + dy * d, 2, 8); if (r && r.d < 1.6) return d - r.hw - 3.2; } return 36; };
      const E = borde(1, 0), Wt = borde(-1, 0), N = borde(0, 1), S = borde(0, -1), add = (x, y, h, sp) => { const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp, h }); };
      HERO.lago = { x: cx, y: cy, r: 15.5 }; let k = 0;
      for (let j = 0, y = cy - S; y <= cy + N; y += 7.2, j++) for (let x = cx - Wt + (j & 1) * 3.6; x <= cx + E; x += 7.2) { const jx = x + Math.sin(x * 1.7 + y) * 1.6, jy = y + Math.cos(y * 1.3 - x) * 1.6; if (Math.hypot(jx - cx, jy - cy) < 21.5) continue; const b = findBld(jx, jy, 14); if (b >= 0 && Math.hypot(W.bCx[b] - jx, W.bCy[b] - jy) < W.bR[b] + 1.5) continue; k++; const palm = k % 6 === 3; add(Math.round(jx * 2) / 2, Math.round(jy * 2) / 2, palm ? 16 + (k % 3) : 11.5 + (k * 7 % 6) * .8, palm ? 2 : 0); }
      const C = []; for (let a = 0; a < 14; a++) C.push([cx + Math.cos(a / 14 * Math.PI * 2) * 20.5, cy + Math.sin(a / 14 * Math.PI * 2) * 20.5]); W.open = (W.open || []).concat([C]); } }
  /* alrededor de cada monumento no se siembra nada: tienen que verse */
  W.noTree = (M.mon || []).map(m => [m[1], m[2], /Bol[ií]var/.test(m[0]) ? 10 : 6]);
  /* manzanas enteras que el mapa trae con decenas de pisos */
  for (let b = 0; b < W.nb; b++) if (W.bR[b] > 55 && W.bH[b] > 34) { const dz = W.bH[b] - 16; W.bH[b] = 16; W.bZ1[b] -= dz; }
}
/* Plaza de Bolívar: la manzana abierta frente a la Catedral (esquinas tomadas del mapa: SO, SE, NE, NO) */
const PLAZA = [[2835, 3486], [2912.5, 3477], [2918.5, 3556.5], [2837, 3565]];
export const K_ESTRIBO = 3.1;   /* el estribo del acceso de Pereira al viaducto, en decenas de metros desde el cruce de la carrera 7.ª (lo usa también isletas.js) */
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
  /* colores tomados de Street View (feb. 2026): muro crema, molduras claras, zócalo piedra y carpintería terracota; nada de azul */
  const YEL = '#e7dcc1', WHITE = '#f2ebd9', BLUE = '#b7ab8f', WOOD = '#9e4a33';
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
  const mPlain = new THREE.MeshStandardMaterial({ color: 0xe7dcc1, roughness: .9 }), mWhite = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: .8 }), mSlab = new THREE.MeshStandardMaterial({ color: 0x9c9890, roughness: .9 }), mRed = new THREE.MeshStandardMaterial({ color: 0x8e3327, roughness: .7 }), mBase = new THREE.MeshStandardMaterial({ color: 0xb7ab8f, roughness: .9 });
  const F = new Geo(), sideU = dep / L;
  F.wall(A, B, z0, zt, 0, 0, 1, 1); F.wall(C, D, z0, zt, 0, 0, 1, 1); F.wall(B, C, z0, zt, 0, 0, sideU, 1); F.wall(D, A, z0, zt, 0, 0, sideU, 1); g.add(F.mesh(mF));
  const base = new Geo(); for (let k = 0; k < 4; k++) base.wall(P[k], P[(k + 1) % 4], zb, z0, 0, 0, 1, 1); g.add(base.mesh(mBase));
  const roof = new Geo(); roof.poly(offset(P, -.25), zt - PAR, true); for (let k = 0; k < 4; k++) { const I = offset(P, -.25); roof.wall(I[(k + 1) % 4], I[k], zt - PAR, zt, 0, 0, 1, 1); } g.add(roof.mesh(mSlab));
  /* relieve de la fachada, que en la textura solo iba pintado: pilastras, cornisas, alféizares y los machones de la balaustrada */
  { const rl = new Geo(), HT2 = H1 + H2, al = (u, o) => [A[0] + tx * u + nx * o, A[1] + ty * u + ny * o], bw2 = L / NB;
    for (const o of [.07, -dep - .07]) { for (let k = 0; k <= NB; k++) { const u = clamp(k * bw2, .23, L - .23); rl.box(...al(u, o), z0 + HT2 / 2, .46, .16, HT2, yaw); rl.box(...al(u, o > 0 ? -.02 : -dep + .02), zt - PAR / 2 + .08, .4, .4, PAR + .16, yaw); } for (let k = 0; k < NB; k++) rl.box(...al((k + .5) * bw2, o + (o > 0 ? .05 : -.05)), z0 + H1 + .9, bw2 * .46, .22, .1, yaw); }
    for (const u of [-.07, L + .07]) for (const f of [.02, .34, .66, .98]) { rl.box(...al(u, -dep * f), z0 + HT2 / 2, .16, .46, HT2, yaw); rl.box(...al(u < 0 ? .02 : L - .02, -dep * f), zt - PAR / 2 + .08, .4, .4, PAR + .16, yaw); }
    for (const [zc, hh, out] of [[z0 + H1 + .05, .34, .16], [z0 + HT2 + .02, .36, .26], [zt + .07, .14, .1]]) rl.box(...al(L / 2, -dep / 2), zc, L + out * 2, dep + out * 2, hh, yaw);
    g.add(rl.mesh(new THREE.MeshStandardMaterial({ color: 0xefe8d6, roughness: .85 }))); }
  /* corredor del frente: losa con balcón sobre columnas */
  const along = (u, o) => [A[0] + tx * u + nx * o, A[1] + ty * u + ny * o], can = new Geo(), wh = new Geo(), bw = L / NB;
  can.box(...along(L / 2, 1.5), z0 + H1 - .05, L + .6, 3.2, .22, yaw); for (let k = 0; k <= NB; k++) can.box(...along(clamp(k * bw, .25, L - .25), 2.75), z0 + H1 / 2 - .1, .22, .22, H1 - .2, yaw); g.add(can.mesh(mPlain));
  wh.box(...along(L / 2, 3.05), z0 + H1 + .95, L + .6, .07, .07, yaw); wh.box(...along(L / 2, 3.05), z0 + H1 + .5, L + .6, .05, .05, yaw); for (let u = 0; u <= L + .01; u += .62) wh.box(...along(u, 3.05), z0 + H1 + .52, .05, .05, .9, yaw);
  /* torre del reloj, al centro del frente */
  const tw = 4.4, tc = along(L / 2, -tw / 2 - .1), zc = zt - .2, th = 5.6, T = new Geo(), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(e => [tc[0] + tx * e[0] * tw / 2 + nx * -e[1] * tw / 2, tc[1] + ty * e[0] * tw / 2 + ny * -e[1] * tw / 2]);
  const tClock = tex(256, 320, (c, w, h) => { c.fillStyle = YEL; c.fillRect(0, 0, w, h); c.fillStyle = WHITE; c.fillRect(0, 0, 14, h); c.fillRect(w - 14, 0, 14, h); c.fillRect(0, 0, w, 16); c.fillRect(0, h - 22, w, 22); c.fillRect(0, h * .56, w, 10);
    c.fillStyle = '#7b3626'; c.fillRect(w * .1, h * .1, w * .8, h * .4); c.fillStyle = '#cdbf9c'; c.beginPath(); c.arc(w / 2, h * .3, 62, 0, 7); c.fill(); c.fillStyle = '#f4f2ea'; c.beginPath(); c.arc(w / 2, h * .3, 50, 0, 7); c.fill(); c.strokeStyle = '#1d2430'; c.lineWidth = 5; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 38, h * .3 + Math.sin(a) * 38); c.lineTo(w / 2 + Math.cos(a) * 46, h * .3 + Math.sin(a) * 46); c.stroke(); } c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2, h * .3); c.lineTo(w / 2 + 20, h * .3 - 20); c.moveTo(w / 2, h * .3); c.lineTo(w / 2 - 6, h * .3 - 38); c.stroke();
    c.fillStyle = '#7b3626'; c.fillRect(w * .28, h * .62, w * .44, h * .28); c.fillStyle = 'rgba(0,0,0,.35)'; for (let y = h * .64; y < h * .9; y += 10) c.fillRect(w * .28, y, w * .44, 4); });
  for (let k = 0; k < 4; k++) T.wall(q[k], q[(k + 1) % 4], zc, zc + th, 0, 0, 1, 1); g.add(T.mesh(new THREE.MeshStandardMaterial({ map: tClock, roughness: .85 })));
  wh.box(tc[0], tc[1], zc + th + .12, tw + .5, tw + .5, .24, yaw); g.add(wh.mesh(mWhite));
  const cap = new Geo(), apex = [tc[0], tc[1], zc + th + 2.5], qo = offset(q, .3); for (let k = 0; k < 4; k++) { const a = qo[k], b = qo[(k + 1) % 4]; const n = cap.pos.length / 3; cap.pos.push(a[0], zc + th + .24, -a[1], b[0], zc + th + .24, -b[1], apex[0], apex[2], -apex[1]); cap.uv.push(0, 0, 1, 0, .5, 1); cap.idx.push(n, n + 1, n + 2); } cap.box(tc[0], tc[1], zc + th + 3, .12, .12, 1.2, yaw); g.add(cap.mesh(mRed));
  /* el coche de viajeros que se conserva delante, sobre su tramo de vía */
  { const lv = M.labels.find(l => /Vag[oó]n/.test(l[0]) && Math.hypot(l[1] - A[0], l[2] - A[1]) < 120), wc = lv ? [lv[1] + 5, lv[2] + 1] : along(L * .86, 6.2), wz = gz(wc[0], wc[1]) + .1,   /* el vagón, donde lo sitúa el mapa: al costado oriental, no delante de la fachada */ Wg = new Geo(), Rr = new Geo(), Dk = new Geo(), LW = 15.5;
    const tW = tex(1024, 128, (c, w, h) => { c.fillStyle = '#39423c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 14; k++) { const x = 40 + k * 68; c.fillStyle = '#20262a'; c.fillRect(x, 26, 44, 46); c.fillStyle = 'rgba(180,200,210,.25)'; c.fillRect(x + 3, 29, 38, 20); c.fillStyle = '#4a544c'; c.fillRect(x - 3, 72, 50, 4); } c.fillStyle = '#d9b520'; c.font = '700 26px "Barlow Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.fillText('FERROCARRIL DE CALDAS', w / 2, 108); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, h - 6, w, 6); });
    const c2 = Math.cos(yaw), s2 = Math.sin(yaw), R = (x, y) => [wc[0] + x * c2 - y * s2, wc[1] + x * s2 + y * c2], bq = [R(-LW / 2, -1.4), R(LW / 2, -1.4), R(LW / 2, 1.4), R(-LW / 2, 1.4)];
    Wg.wall(bq[0], bq[1], wz + 1.0, wz + 3.5, 0, 0, 1, 1); Wg.wall(bq[2], bq[3], wz + 1.0, wz + 3.5, 0, 0, 1, 1); Wg.wall(bq[1], bq[2], wz + 1.0, wz + 3.5, 0, 0, .12, 1); Wg.wall(bq[3], bq[0], wz + 1.0, wz + 3.5, 0, 0, .12, 1); Wg.poly(bq, wz + 1.0, false); g.add(Wg.mesh(new THREE.MeshStandardMaterial({ map: tW, roughness: .7, metalness: .2 })));
    /* techo abombado, rojo */
    for (let k = 0; k < 6; k++) { const a0 = -1.15 + k * (2.3 / 6), a1 = a0 + 2.3 / 6, p = a => [Math.sin(a) * 1.58, wz + 3.5 + (Math.cos(a) - Math.cos(1.15)) * .95]; const [y0, h0] = p(a0), [y1, h1] = p(a1), e0 = R(-LW / 2 - .5, y0), e1 = R(LW / 2 + .5, y0), e2 = R(LW / 2 + .5, y1), e3 = R(-LW / 2 - .5, y1); Rr.quad([e0[0], e0[1], h0], [e1[0], e1[1], h0], [e2[0], e2[1], h1], [e3[0], e3[1], h1], 0, 0, 1, 1); } g.add(Rr.mesh(mRed));
    for (const x of [-LW / 2 + 2.4, LW / 2 - 2.4]) { const b = R(x, 0); Dk.box(b[0], b[1], wz + .62, 2.6, 2.2, .5, yaw); for (const dx of [-.8, .8]) { const wq = R(x + dx, 0); Dk.box(wq[0], wq[1], wz + .42, .8, 1.5, .8, yaw); } } Dk.box(wc[0], wc[1], wz + .95, LW + 1.6, 2.5, .16, yaw);
    for (const y of [-.72, .72]) { const r = R(0, y); Dk.box(r[0], r[1], wz + .03, LW + 6, .08, .14, yaw); } g.add(Dk.mesh(new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: .6, metalness: .5 })));
    const bal = new Geo(); bal.box(wc[0], wc[1], wz - .12, LW + 7, 3.2, .3, yaw); g.add(bal.mesh(new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 1 }), false)); }
}
/* ───────── viaducto César Gaviria Trujillo ───────── */
function viaducto(g) {
  const V = M.viaducto; if (!V || !V.p || V.p.length < 20) return;
  /* Viaducto César Gaviria Trujillo (1997): atirantado de 31 + 83 + 211 + 83 + 31 m y 26 m de ancho (cuatro carriles y dos andenes), con torres de
     concreto de 56 m sobre el tablero. Modelado sobre Street View (tablero, 2026; Carrera 4 y Av. del Río, 2024): pilonos en rombo —una «A» cuyas
     patas se juntan arriba en una cabeza corta con su caja de anclajes y barandilla, y que por debajo del tablero vuelven a cerrarse hasta la zapata—,
     tirantes en pares que salen de la mitad alta de cada pata y bajan por fuera de la valla hasta ménsulas en la viga de borde, tablero de losa sobre
     vigas de acero rojo óxido con costillas, barrera central tipo New Jersey, baranda amarilla y roja, andenes, valla de seguridad y farolas de brazo curvo. */
  const P = V.p, n = P.length, DS = THREE.DoubleSide, TOP = 56, HJ = TOP - 3.4, KO = 15.3, JO = 1.45, EDGE = 14.2;
  const zAt = k => lerp(V.za, V.zb, k / (n - 1)), dir = k => { const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const pt = (k, o, dz) => { const d = dir(k); return new THREE.Vector3(P[k][0] + d[1] * o, zAt(k) + dz, -(P[k][1] - d[0] * o)); };
  const ptf = (kf, o, dz) => { const k0 = clamp(Math.floor(kf), 0, n - 2); return pt(k0, o, dz).lerp(pt(k0 + 1, o, dz), clamp(kf - k0, 0, 1)); };
  const AL = kf => { const d = dir(clamp(Math.round(kf), 0, n - 1)); return new THREE.Vector3(d[0], 0, -d[1]); }, AC = kf => { const d = dir(clamp(Math.round(kf), 0, n - 1)); return new THREE.Vector3(d[1], 0, d[0]); }, gAt = kf => { const q = ptf(kf, 0, 0); return gzRaw(q.x, -q.z); };
  /* barra entre dos puntos, de sección w1 (según e1) × w2, distinta en cada extremo; lleva coordenadas de textura en metros (contorno, largo) */
  const mk = () => ({ pos: [], uv: [], idx: [] }), X1 = new THREE.Vector3(), X2 = new THREE.Vector3(), AX = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const bar3 = (L, a, b, e1, w1a, w2a, w1b, w2b) => { AX.copy(b).sub(a); const len = AX.length(); AX.normalize(); X2.crossVectors(AX, e1).normalize(); X1.crossVectors(X2, AX).normalize(); if (w1b === undefined) w1b = w1a; if (w2b === undefined) w2b = w2a; const C = [];
    for (const [q, w1, w2] of [[a, w1a, w2a], [b, w1b, w2b]]) for (const [s1, s2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) C.push(q.x + X1.x * w1 * s1 / 2 + X2.x * w2 * s2 / 2, q.y + X1.y * w1 * s1 / 2 + X2.y * w2 * s2 / 2, q.z + X1.z * w1 * s1 / 2 + X2.z * w2 * s2 / 2);
    const per = [0, w1a, w1a + w2a, 2 * w1a + w2a, 2 * (w1a + w2a)], v3 = i => L.pos.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]);
    for (let f = 0; f < 4; f++) { const o = L.pos.length / 3, f1 = (f + 1) % 4; v3(f); v3(f1); v3(f1 + 4); v3(f + 4); L.uv.push(per[f], 0, per[f + 1], 0, per[f + 1], len, per[f], len); L.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const o = L.pos.length / 3; for (let i = 0; i < 8; i++) { v3(i); L.uv.push(0, 0); } L.idx.push(o, o + 2, o + 1, o, o + 3, o + 2, o + 4, o + 5, o + 6, o + 4, o + 6, o + 7); };
  const out = (L, mat, cast) => { if (!L.idx.length) return null; const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(L.pos, 3)); if (L.uv && L.uv.length) ge.setAttribute('uv', new THREE.Float32BufferAttribute(L.uv, 2)); ge.setIndex(L.idx); ge.computeVertexNormals(); const m = new THREE.Mesh(ge, mat); m.castShadow = cast !== false; m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m); return m; };
  /* perfil corrido a lo largo del tablero (u = distancia / vRep, v = avance por el perfil) */
  const extr = (PR, mat, vRep, cast, k0, k1) => { const np = PR.length, L = mk(), ks = []; if (k0 === undefined) { k0 = 0; k1 = n - 1; } ks.push(k0); for (let k = Math.floor(k0) + 1; k < k1; k++) ks.push(k); ks.push(k1);   /* con k0 y k1, solo ese tramo (puntos del eje, con decimales) */
    for (const kf of ks) PR.forEach((q, i) => { const v = ptf(kf, q[0], q[1]); L.pos.push(v.x, v.y, v.z); L.uv.push(kf * 10 / (vRep || 4), i / (np - 1)); });
    for (let k = 0; k < ks.length - 1; k++) for (let q = 0; q < np - 1; q++) { const a = k * np + q, b2 = a + 1, c = b2 + np, d = a + np; L.idx.push(a, b2, c, a, c, d); } return out(L, mat, cast); };
  const strip = (o0, d0, o1, d1, mat, vRep, k0, k1) => extr([[o0, d0], [o1, d1]], mat, vRep, false, k0, k1);
  /* cara vertical que sigue el tablero a una distancia o del eje, desde la cota top(k) (sobre la rasante) hasta metro y pico bajo el suelo */
  const muro = (L, k0, k1, o, top) => { const st = []; for (let kf = k0; kf < k1 - 1e-6; kf += .25) st.push(kf); st.push(k1); const b = L.pos.length / 3;
    st.forEach((kf, i) => { const t = ptf(kf, o, top(kf)), zb = Math.min(gzRaw(t.x, -t.z) - 1.2, t.y - .1); L.pos.push(t.x, t.y, t.z, t.x, zb, t.z); L.uv.push(kf * 10, 0, kf * 10, t.y - zb); if (i) { const a = b + i * 2 - 2; L.idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } }); };
  /* ── materiales ── */
  const noise = (c, w, h, k, cols) => { for (let i = 0; i < k; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } };
  const tConc = tex(512, 512, (c, w, h) => { c.fillStyle = '#c9bea6'; c.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) { c.fillStyle = `rgba(${k % 2 ? '120,104,80' : '236,226,200'},.07)`; c.fillRect(0, k * 128, w, 128); } noise(c, w, h, 5200, ['rgba(88,76,58,.12)', 'rgba(240,232,214,.12)', 'rgba(120,112,96,.1)']);
    for (let k = 0; k < 26; k++) { const x = Math.random() * w, l = 60 + Math.random() * 300, y = Math.random() * h, gr = c.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(60,52,40,.22)'); gr.addColorStop(1, 'rgba(60,52,40,0)'); c.fillStyle = gr; c.fillRect(x, y, 3 + Math.random() * 9, l); }   /* chorreras */
    c.fillStyle = 'rgba(70,60,46,.42)'; for (let y = 0; y < h; y += 128) c.fillRect(0, y, w, 2.5); c.fillStyle = 'rgba(60,52,40,.5)'; for (let y = 40; y < h; y += 128) for (let x = 32; x < w; x += 64) { c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); c.beginPath(); c.arc(x, y + 56, 2.2, 0, 7); c.fill(); } }); tConc.wrapS = tConc.wrapT = THREE.RepeatWrapping; tConc.repeat.set(1 / 8, 1 / 16);   /* una junta de encofrado cada 4 m */
  const tRed = tex(128, 128, (c, w, h) => { c.fillStyle = '#7b2a26'; c.fillRect(0, 0, w, h); noise(c, w, h, 900, ['rgba(40,10,8,.22)', 'rgba(170,84,70,.16)', 'rgba(96,60,40,.2)']); c.fillStyle = 'rgba(40,12,10,.55)'; c.fillRect(0, 0, 5, h); c.fillStyle = 'rgba(190,110,96,.35)'; c.fillRect(5, 0, 2, h); }); tRed.wrapS = tRed.wrapT = THREE.RepeatWrapping;
  const mPyl = new THREE.MeshStandardMaterial({ map: tConc, roughness: .86, side: DS, envMapIntensity: .75, emissive: 0xffdcae, emissiveIntensity: 0 }), mDeck = new THREE.MeshStandardMaterial({ color: 0xb4b0a6, roughness: .85, flatShading: true, side: DS });
  const mRed = new THREE.MeshStandardMaterial({ map: tRed, roughness: .62, metalness: .25, side: DS, envMapIntensity: .4 }), mRib = new THREE.MeshStandardMaterial({ color: 0x7b2a26, roughness: .62, metalness: .25, flatShading: true, side: DS, envMapIntensity: .4 });
  const mStay = new THREE.MeshStandardMaterial({ color: 0xcfd0cb, roughness: .5, metalness: .2, side: DS, emissive: 0xfff2d8, emissiveIntensity: 0 }), mTube = new THREE.MeshStandardMaterial({ color: 0x3d4148, roughness: .5, metalness: .7, side: DS }), mPost = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: .45, metalness: .65, side: DS });
  const mLamp = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: .4, emissive: 0xfff0cc, emissiveIntensity: 0 }), mBeacon = new THREE.MeshBasicMaterial({ color: 0xff2a1e, toneMapped: false });
  /* ── acceso de Pereira ──
     El tablero de acero no arranca en el cruce de la carrera 7.ª. Street View (2024 y 2026, una docena de puntos alrededor) muestra desde el
     cruce unos 30 m de terraplén —talud de pasto hacia la calle 11, muro de contención hacia la bajada del costado oeste— hasta un estribo;
     de ahí, un viaducto de concreto de vigas cajón sobre pilas en martillo que pasa sobre la glorieta de la carrera 6.ª con unos cinco metros
     de gálibo, y solo en la pila de transición (31 m antes de la de anclaje) empiezan las vigas rojas. La baranda del andén es de tubo rojo
     mientras el suelo queda cerca; la valla alta de celosía empieza donde la ladera se descuelga. Puntos del eje (uno cada 10 m): */
  const kA = V.mid - 10.55, kB = V.mid + 10.55, K_EST = K_ESTRIBO, K_ACERO = kA - 11.4, K_VALLA = 9.6, PEND = 1.8;
  /* el ramal curvo del costado oeste sale del tablero entre estos puntos: ahí se abren la valla (K_R) y la defensa amarilla (K_G), y el andén se asfalta */
  const K_R0 = 11.8, K_R1 = 13.7, K_G0 = 12.8, K_G1 = 14.6, tramos = (sd, a, b, h0, h1) => (sd > 0 ? [[a, b]] : [[a, h0], [h1, b]]);
  /* ── tablero: losa de punta a punta; del estribo a la transición, dos vigas cajón de concreto; de ahí en adelante, vigas de borde y costillas cada 5 m ── */
  extr([[-13.4, -.14], [-13.4, .3], [-13.15, .3], [-13.15, -.14], [13.15, -.14], [13.15, .3], [13.4, .3], [13.4, -.14], [13.4, -.6], [-13.4, -.6], [-13.4, -.14]], mDeck);
  for (const o of [-12.4, 12.4]) extr([[o - .5, -2.85], [o + .5, -2.85], [o + .5, -2.7], [o + .2, -2.7], [o + .2, -.6], [o - .2, -.6], [o - .2, -2.7], [o - .5, -2.7], [o - .5, -2.85]], mRed, 2.5, true, K_ACERO, n - 1);
  const Lc = mk(), Lr = mk(), Ls = mk(), Lt = mk(), Lp = mk(), Lh = mk(), Ld = mk(), Lk = mk();
  for (let kf = .25; kf < n - 1; kf += .5) if (kf > K_ACERO) bar3(Lr, ptf(kf, -12.2, -1.35), ptf(kf, 12.2, -1.35), AL(kf), .28, 1.5);
  { const tBox = tex(256, 256, (c, w, h) => { c.fillStyle = '#b7b1a2'; c.fillRect(0, 0, w, h); noise(c, w, h, 2600, ['rgba(70,64,54,.14)', 'rgba(236,230,214,.14)', 'rgba(110,104,92,.12)']);
      for (let k = 0; k < 9; k++) { const x = Math.random() * w, l = 20 + Math.random() * 50, y = Math.random() * h, gr = c.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(50,46,38,.13)'); gr.addColorStop(1, 'rgba(50,46,38,0)'); c.fillStyle = gr; c.fillRect(x, y, 3 + Math.random() * 8, l); }
      c.fillStyle = 'rgba(60,54,44,.45)'; c.fillRect(0, 0, 2, h); }); tBox.wrapS = tBox.wrapT = THREE.RepeatWrapping; tBox.repeat.set(1, 3);
    const mBox = new THREE.MeshStandardMaterial({ map: tBox, roughness: .92, side: DS });
    for (const c of [-6.45, 6.45]) extr([[c - 3.85, -.6], [c - 3.05, -1.9], [c + 3.05, -1.9], [c + 3.85, -.6]], mBox, 6, true, K_EST, K_ACERO);
    for (const sd of [-1, 1]) extr([[sd * 13.4, -.6], [sd * 13.4, -.98], [sd * 13.05, -.98], [sd * 13.05, -.6]], mBox, 6, false, K_EST, K_ACERO);   /* goterón del borde */
    /* pilas: dos fustes por apoyo, cada uno con su cabecero en martillo bajo su viga; la que caería sobre la vía del tren se corre */
    for (const k0 of [5.9, 9.0, 12.0, 15.0]) for (const sd of [-1, 1]) { const c = sd * 6.45; let kf = k0; for (const d of [0, -.8, .8, -1.5, 1.5]) { const q = ptf(k0 + d, c, 0), r = nearest(q.x, -q.z, 8); if (!(r && !r.tun)) { kf = k0 + d; break; } }
      const top = ptf(kf, c, -2), zg = gzRaw(top.x, -top.z); if (top.y - zg < 2.5) continue; const al = AL(kf), b0 = top.clone(), c0 = top.clone(); b0.y = zg - 2; c0.y -= 1.5;
      bar3(Lk, b0, c0, al, 1.7, 2.6); bar3(Lk, ptf(kf, c - 1.3, -2.75), ptf(kf, c + 1.3, -2.75), al, 1.9, 1.5);
      for (const s2 of [-1, 1]) bar3(Lk, ptf(kf, c + s2 * 1.2, -2.75), ptf(kf, c + s2 * 4.7, -2.32), al, 1.9, 1.5, 1.9, .64); }
    /* estribo: muro frontal bajo las vigas, aleta del lado este (su coronación baja con el talud) y muro de contención del lado oeste */
    { const t = ptf(K_EST - .06, 0, -.6), b0 = t.clone(); b0.y = Math.min(...[-13, 0, 13].map(o => { const q = ptf(K_EST, o, 0); return gzRaw(q.x, -q.z); })) - 2; bar3(Lk, b0, t, AL(K_EST), 1.2, 26.8);
      const b = Lk.pos.length / 3, N = 8; for (let j = 0; j <= N; j++) { const o = 13.4 + 12 * j / N, q = ptf(K_EST, o, -.2 - (o - 13.4) / PEND), zb = gzRaw(q.x, -q.z) - 1.2; Lk.pos.push(q.x, Math.max(q.y, zb + .05), q.z, q.x, zb, q.z); Lk.uv.push(o, 0, o, Math.max(.05, q.y - zb)); if (j) { const a = b + j * 2 - 2; Lk.idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
      muro(Lk, .3, K_EST, -13.38, () => -.55); }
    /* talud del terraplén hacia la calle 11: baja 1 : 1,5 desde el borde del andén hasta encontrar el suelo; junto al cruce se estrecha */
    { const tG = tex(256, 256, (c, w, h) => { c.fillStyle = '#52733c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 12; k++) { const x = Math.random() * w, y = Math.random() * h, r = 26 + Math.random() * 44, gr = c.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, k % 3 ? 'rgba(34,66,26,.26)' : 'rgba(168,176,96,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); }
        const pal = ['rgba(30,62,20,.3)', 'rgba(150,182,92,.24)', 'rgba(84,120,52,.26)', 'rgba(196,188,110,.12)', 'rgba(52,92,36,.3)']; for (let k = 0; k < 6500; k++) { c.fillStyle = pal[k % pal.length]; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.6, 2 + Math.random() * 3.4); } }); tG.wrapS = tG.wrapT = THREE.RepeatWrapping;
      const L = mk(), NJ = 8, st = []; for (let kf = .5; kf < K_EST - 1e-6; kf += .25) st.push(kf); st.push(K_EST);
      for (const kf of st) { const wk = 12 * clamp((kf - .3) / 1.6, .12, 1); for (let j = 0; j <= NJ; j++) { const o = 13.4 + wk * j / NJ, q = ptf(kf, o, -.2 - (o - 13.4) / PEND), zg = gz(q.x, -q.z) - .25; L.pos.push(q.x, j === NJ ? zg : Math.max(q.y, zg), q.z); L.uv.push(kf * 10 / 6, o / 6); } }
      for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < NJ; j++) { const a = i * (NJ + 1) + j, b2 = a + 1, c = b2 + NJ + 1, d = a + NJ + 1; L.idx.push(a, b2, c, a, c, d); }
      out(L, new THREE.MeshStandardMaterial({ map: tG, roughness: .96, side: DS }), false); }
    out(Lk, new THREE.MeshStandardMaterial({ map: tConc, roughness: .9, side: DS })); }
  /* ── pilonos, a 105,5 m a cada lado del centro del vano principal ── */
  const legO = h => lerp(KO, JO, (h + 1.6) / (HJ + 1.6)), graf = [], halo = [], glow = [];
  for (const [k, main] of [[kA, 1], [kB, -1]]) {
    const al = AL(k), ac = AC(k), zb = Math.min(gAt(k), zAt(Math.round(k)) - 14) - 2, foot = ptf(k, 0, 0); foot.y = zb;
    for (const sd of [-1, 1]) { const knee = ptf(k, sd * KO, -1.6), jn = ptf(k, sd * JO, HJ), base = ptf(k, sd * 4.4, 0); base.y = zb;
      bar3(Lc, knee, jn, al, 4.6, 2.9, 3.5, 2.3); bar3(Lc, base, knee, al, 5.6, 3.8, 4.6, 2.9);   /* pata alta y pata baja: el rombo */
      { const A = jn.clone().sub(knee).normalize(), N = new THREE.Vector3().crossVectors(al, A).normalize(); if (N.dot(ac) * sd > 0) N.negate(); const c = knee.clone().addScaledVector(A, 4.3).addScaledVector(N, 1.47); graf.push([c, al.clone(), A]); }   /* cara que mira a la calzada, a la altura de la gente */
      /* nueve pares de tirantes hacia cada lado; cuanto más lejos llegan, más arriba se anclan. Bajan por fuera de la valla hasta la ménsula */
      for (const way of [1, -1]) { const span = way === main ? 105.5 : 83, d0 = way === main ? 13 : 11.5, d1 = span - (way === main ? 4.5 : 3.5);
        for (let j = 0; j < 9; j++) { const f = j / 8, h = lerp(TOP * .5, TOP * .915, f), kq = k + way * lerp(d0, d1, f) / 10, A = ptf(k + way * .17, sd * (legO(h) + .15), h), B = ptf(kq, sd * EDGE, -.45), D = B.clone().sub(A).normalize(), N = new THREE.Vector3().crossVectors(D, ac).normalize();
          for (const s2 of [-.14, .14]) { const a2 = A.clone().addScaledVector(N, s2), b2 = B.clone().addScaledVector(N, s2); bar3(Ls, a2, b2, ac, .105, .105); bar3(Lt, b2.clone().addScaledVector(D, -3.4), b2, ac, .2, .2); bar3(Lt, a2, a2.clone().addScaledVector(D, 1.3), ac, .19, .19); }
          bar3(Lr, ptf(kq, sd * 12.4, -1.05), ptf(kq, sd * (EDGE + .35), -.8), AL(kq), 1.1, .55, .9, .5); } } }
    bar3(Lc, ptf(k, 0, HJ - 1.3), ptf(k, 0, TOP), al, 4.0, 5.6, 3.6, 4.6); bar3(Lc, ptf(k, 0, TOP), ptf(k, 0, TOP + .35), al, 4.3, 5.2);   /* cabeza y su losa */
    bar3(Ld, ptf(k, 0, HJ - .2), ptf(k, 0, TOP - 1.0), al, 4.08, 2.1, 3.7, 1.9);   /* caja oscura de los anclajes, a la vista por las dos caras */
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bar3(Lp, ptf(k + su * .2, sv * 2.45, TOP + .35), ptf(k + su * .2, sv * 2.45, TOP + 1.45), al, .07, .07);
    for (const sv of [-1, 1]) for (const z of [.9, 1.45]) bar3(Lp, ptf(k - .2, sv * 2.45, TOP + z), ptf(k + .2, sv * 2.45, TOP + z), UP, .06, .06); for (const su of [-1, 1]) for (const z of [.9, 1.45]) bar3(Lp, ptf(k + su * .2, -2.45, TOP + z), ptf(k + su * .2, 2.45, TOP + z), UP, .06, .06);
    for (const sv of [-1, 1]) { const bm = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), mBeacon); bm.position.copy(ptf(k, sv * 2.1, TOP + .75)); g.add(bm); }   /* balizas */
    bar3(Lc, ptf(k, -15.6, -4.2), ptf(k, 15.6, -4.2), al, 3.4, 2.8); { const f0 = foot.clone(); f0.y -= 3; bar3(Lc, f0, foot, al, 9.5, 16); }   /* travesaño bajo el tablero y zapata */
  }
  /* ── pilas del tramo de acero (anclaje a 83 m de cada pilono, luego cada 31 m; por el sur, solo hasta la de transición) y estribo norte; la que caería sobre la vía del tren se corre ── */
  { const ks = []; for (let kf = kA - 8.3; kf > K_ACERO - .1; kf -= 3.1) ks.push(kf); for (let kf = kB + 8.3; kf < n - 2.5; kf += 3.1) ks.push(kf);
    for (const k0 of ks) { let kf = k0; for (const d of [0, -1, 1, -1.6, 1.6]) { const q = ptf(k0 + d, 0, 0), r = nearest(q.x, -q.z, 10.5); if (!(r && !r.tun)) { kf = k0 + d; break; } }
      const zg = gAt(kf), top = ptf(kf, 0, -2.9); if (top.y - zg < 6) continue; const b0 = top.clone(); b0.y = zg - 2.5; const c0 = top.clone(); c0.y -= 1.7; bar3(Lc, b0, c0, AL(kf), 2.4, 5.6); bar3(Lc, ptf(kf, -13.2, -3.75), ptf(kf, 13.2, -3.75), AL(kf), 2.8, 1.7); bar3(Lc, c0, top, AL(kf), 2.6, 9, 2.8, 14); }
    for (const kf of [n - 1.12]) { const t = ptf(kf, 0, -.6), b0 = t.clone(); b0.y = Math.min(gAt(kf), t.y) - 9; bar3(Lc, b0, t, AL(kf), 2.4, 27.4); } }
  /* ── farolas en el borde, cada 30 m: fuste de 11,5 m y brazo curvo hacia la calzada ── */
  for (let kf = 1.5; kf < n - 1.5; kf += 3) for (const sd of [-1, 1]) { if (Math.abs(kf - kA) < .7 || Math.abs(kf - kB) < .7 || (sd < 0 && kf > K_R0 && kf < K_G1)) continue; const al = AL(kf), q = (o, z) => ptf(kf, sd * o, z);
    bar3(Lp, q(12.5, .05), q(12.5, 11.5), al, .26, .26, .15, .15); bar3(Lp, q(12.5, 11.5), q(12.0, 12.35), al, .13, .13); bar3(Lp, q(12.0, 12.35), q(11.1, 12.85), al, .12, .12); bar3(Lp, q(11.1, 12.85), q(10.0, 12.9), al, .11, .11); bar3(Lp, q(10.25, 12.86), q(9.3, 12.78), al, .34, .16); bar3(Lh, q(10.15, 12.76), q(9.4, 12.69), al, .26, .05); const hp = q(9.8, 12.6); halo.push(hp.x, hp.y, hp.z); }
  out(Lc, mPyl); out(Lr, mRib, false); out(Ls, mStay, false); out(Lt, mTube, false); out(Lp, mPost, false); out(Lh, mLamp, false); out(Ld, mTube, false);
  /* grafitis y carteles pegados al pie de cada pata, como en la foto */
  { const tG = tex(512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round'; const cols = ['#1fb8a6', '#e23a6e', '#f2c21e', '#2a6fd6', '#111', '#f4f4f4', '#7a3fc2'];
      for (let t = 0; t < 7; t++) { let x = 30 + Math.random() * (w - 140), y = 70 + Math.random() * (h - 110); c.strokeStyle = cols[t % cols.length]; c.lineWidth = t < 2 ? 15 : 3 + Math.random() * 5; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 6; q++) { x += 12 + Math.random() * 26; c.quadraticCurveTo(x - 10, y + (Math.random() - .5) * 90, x, y + (Math.random() - .5) * 46); } c.stroke(); if (t < 2) { c.strokeStyle = '#111'; c.lineWidth = 2; c.stroke(); } }
      c.fillStyle = '#e9e6dc'; c.fillRect(w * .44, 14, 56, 78); c.fillStyle = '#2b2f36'; c.beginPath(); c.ellipse(w * .44 + 28, 50, 15, 22, 0, 0, 7); c.fill(); });
    const L = mk(); for (const [c, u, v] of graf) { const o = L.pos.length / 3; for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = c.clone().addScaledVector(u, su * 2.1).addScaledVector(v, sv * 1.25); L.pos.push(q.x, q.y, q.z); L.uv.push((su + 1) / 2, (sv + 1) / 2); } L.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    out(L, new THREE.MeshStandardMaterial({ map: tG, transparent: true, alphaTest: .06, roughness: .8, side: DS, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }), false); }
  /* ── lo que se pisa y lo que se ve al cruzarlo ── */
  { const tL = tex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#aab0b4'; c.lineWidth = 10; c.beginPath(); c.moveTo(0, 6); c.lineTo(w, 6); c.moveTo(0, h - 5); c.lineTo(w, h - 5); c.stroke(); c.lineWidth = 8; c.beginPath(); c.moveTo(8, h - 6); c.lineTo(w / 2, 8); c.lineTo(w - 8, h - 6); c.stroke(); c.lineWidth = 2.6; for (let y = 22; y < h - 8; y += 15) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } }); tL.wrapS = THREE.RepeatWrapping;
    /* cada calzada mide 8,85 m y la textura cubre 24 m: amarilla junto a la barrera, dos carriles de 3,8 m con su discontinua, borde blanco, rodadas y una flecha por carril en el sentido de la marcha */
    const asph = sgn => { const t = tex(512, 256, (c, w, h) => { c.fillStyle = '#3c3d40'; c.fillRect(0, 0, w, h); noise(c, w, h, 3600, ['rgba(20,20,22,.22)', 'rgba(150,150,150,.1)', 'rgba(90,90,96,.12)']); const Y = m => h - m / 8.85 * h, pm = w / 24;
        c.fillStyle = 'rgba(22,22,24,.2)'; for (const m of [1.5, 3.2, 5.3, 7.0]) c.fillRect(0, Y(m + .45), w, .9 / 8.85 * h); c.fillStyle = 'rgba(238,190,44,.95)'; c.fillRect(0, Y(.42), w, 4); c.fillStyle = 'rgba(236,234,226,.9)'; c.fillRect(0, Y(8.0), w, 4); for (const x of [0, 12]) c.fillRect(x * pm, Y(4.2), 4.5 * pm, 4);
        if (sgn < 0) { c.translate(w, 0); c.scale(-1, 1); } c.fillStyle = 'rgba(236,234,226,.85)'; for (const m of [2.3, 6.1]) { const y = Y(m), x = 17 * pm; c.fillRect(x, y - 2.2, 2.4 * pm, 4.4); c.beginPath(); c.moveTo(x + 2.3 * pm, y - 9); c.lineTo(x + 3.7 * pm, y); c.lineTo(x + 2.3 * pm, y + 9); c.closePath(); c.fill(); } }); t.wrapS = THREE.RepeatWrapping; const mt = new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: DS, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, emissive: 0xffd9a0, emissiveMap: t, emissiveIntensity: 0 }); glow.push(mt); return mt; };
    const tW = tex(128, 128, (c, w, h) => { c.fillStyle = '#5c5d5e'; c.fillRect(0, 0, w, h); noise(c, w, h, 700, ['rgba(20,20,22,.25)', 'rgba(170,170,170,.12)']); c.fillStyle = 'rgba(30,30,32,.4)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); }); tW.wrapS = tW.wrapT = THREE.RepeatWrapping;
    const tJ = tex(256, 128, (c, w, h) => { c.fillStyle = '#9b978c'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9a22a'; c.fillRect(0, 0, w, h * .42); noise(c, w, h, 1500, ['rgba(40,36,30,.3)', 'rgba(230,226,214,.18)', 'rgba(90,70,20,.25)']); c.fillStyle = 'rgba(24,22,20,.5)'; c.fillRect(0, h * .86, w, h * .14); for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(30,28,24,.28)'; c.fillRect(Math.random() * w, h * .2 + Math.random() * h * .5, 2 + Math.random() * 6, 30 + Math.random() * 40); } c.fillStyle = 'rgba(40,40,40,.6)'; c.fillRect(0, 0, 2, h); }); tJ.wrapS = THREE.RepeatWrapping;
    const mL = new THREE.MeshStandardMaterial({ map: tL, alphaTest: .4, side: DS, roughness: .5, metalness: .6 }), mY = new THREE.MeshStandardMaterial({ color: 0xd9a81e, roughness: .6, side: DS }), mR = new THREE.MeshStandardMaterial({ color: 0xa8362c, roughness: .6, side: DS, flatShading: true }), mJ = new THREE.MeshStandardMaterial({ map: tJ, roughness: .95, side: DS });
    const mW = new THREE.MeshStandardMaterial({ map: tW, roughness: .95, side: DS }), mK = new THREE.MeshStandardMaterial({ color: 0x9a968c, roughness: .95, side: DS }), Lq = mk(), Lb = mk(), mB2 = new THREE.MeshStandardMaterial({ color: 0x8c3a33, roughness: .55, metalness: .35, side: DS, flatShading: true });
    for (const sd of [-1, 1]) { strip(sd * .45, -.11, sd * 9.3, -.11, asph(sd), 24);
      extr([[sd * .36, -.12], [sd * .2, .2], [sd * .1, .8], [0, .8]], mJ, 6, false);   /* barrera New Jersey, media por lado */
      for (const [a, b] of tramos(sd, 0, n - 1, K_G0, K_G1)) { extr([[sd * 9.44, .42], [sd * 9.58, .42], [sd * 9.58, .74], [sd * 9.44, .74], [sd * 9.44, .42]], mY, 4, false, a, b); extr([[sd * 9.46, .98], [sd * 9.58, .98], [sd * 9.58, 1.1], [sd * 9.46, 1.1], [sd * 9.46, .98]], mR, 4, false, a, b); }
      strip(sd * 9.72, .05, sd * 12.72, .05, mW, 3); strip(sd * 9.72, -.12, sd * 9.72, .05, mK, 8);
      /* valla alta de celosía, solo donde el suelo queda lejos; antes, baranda de tubo rojo de 1,1 m con un poste cada 2 m */
      for (const [a, b] of tramos(sd, K_VALLA, n - 1, K_R0, K_R1)) { strip(sd * 12.78, .1, sd * 13.25, 5.0, mL, 3.2, a, b); extr([[sd * 13.18, 4.95], [sd * 13.36, 4.95], [sd * 13.36, 5.15], [sd * 13.18, 5.15], [sd * 13.18, 4.95]], mPost, 4, false, a, b); }
      if (sd < 0) strip(-13.36, .075, -9.3, .075, new THREE.MeshStandardMaterial({ color: 0x3c3d40, roughness: .92, side: DS }), 8, K_R0, K_G1 + .1);
      for (const z of [.5, .83, 1.16]) extr([[sd * 13.17, z - .03], [sd * 13.23, z - .03], [sd * 13.23, z + .03], [sd * 13.17, z + .03], [sd * 13.17, z - .03]], mB2, 4, false, .2, K_VALLA);
      for (let kf = .2; kf < K_VALLA + .01; kf += .2) bar3(Lb, ptf(kf, sd * 13.2, .05), ptf(kf, sd * 13.2, 1.18), AL(kf), .07, .07);
      for (let kf = .1; kf < n - 1; kf += .2) if (!(sd < 0 && kf > K_G0 && kf < K_G1)) bar3(Lq, ptf(kf, sd * 9.52, -.11), ptf(kf, sd * 9.52, 1.04), AL(kf), .1, .1); }
    out(Lq, mR, false); out(Lb, mB2, false); }
  /* ── tráfico sobre el tablero: catorce carros que cruzan por sus carriles, a 50–60 km/h ── */
  { const len = (n - 1) * 10, N = 14, body = mergeGeometries([new THREE.BoxGeometry(4.2, .62, 1.76).translate(0, .62, 0), new THREE.BoxGeometry(2.3, .1, 1.5).translate(-.25, 1.5, 0)]), dark = mergeGeometries([new THREE.BoxGeometry(2.5, .56, 1.62).translate(-.25, 1.2, 0), ...[[1.3, .86], [1.3, -.86], [-1.3, .86], [-1.3, -.86]].map(q => new THREE.CylinderGeometry(.33, .33, .22, 12).rotateX(Math.PI / 2).translate(q[0], .33, q[1]))]);
    const lite = (() => { const A = new THREE.BoxGeometry(.06, .14, 1.5).translate(2.11, .72, 0), B = new THREE.BoxGeometry(.06, .14, 1.5).translate(-2.11, .76, 0), col = (ge, r, gg, b) => { const k = ge.attributes.position.count, a = new Float32Array(k * 3); for (let i = 0; i < k; i++) { a[i * 3] = r; a[i * 3 + 1] = gg; a[i * 3 + 2] = b; } ge.setAttribute('color', new THREE.BufferAttribute(a, 3)); return ge; }; return mergeGeometries([col(A, 1, .95, .8), col(B, 1, .1, .08)]); })();
    const mB = new THREE.MeshStandardMaterial({ roughness: .4, metalness: .5, envMapIntensity: .9 }), iB = new THREE.InstancedMesh(body, mB, N), iD = new THREE.InstancedMesh(dark, new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: .35, metalness: .6 }), N), iL = new THREE.InstancedMesh(lite, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), N);
    const COL = [0xf2f2f2, 0xd9d9dc, 0x1c1c1e, 0x8a8d92, 0xb0191e, 0x1f3f7a, 0xe8c21e, 0xe8c21e, 0x3a3d42, 0xf5f5f5, 0x7a7d82, 0x2f5f44, 0xe8c21e, 0xc9ccd0], cars = [], tc = new THREE.Color();
    for (let i = 0; i < N; i++) { const way = i % 2 ? -1 : 1, lane = (i >> 1) % 2; cars.push({ s: 20 + ((i * 97) % (len - 40)), v: (13.5 + (i * 7 % 5) * .9 + lane * 1.2) * way, o: way * (lane ? 2.55 : 6.25) }); iB.setColorAt(i, tc.setHex(COL[i % COL.length])); }
    for (const im of [iB, iD, iL]) { im.frustumCulled = false; im.castShadow = im !== iL; g.add(im); }
    /* resplandor de cada farola: un punto de luz que solo se enciende de noche */
    const tH = tex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,240,205,1)'); gr.addColorStop(.25, 'rgba(255,226,170,.55)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(halo, 3)); const mHalo = new THREE.PointsMaterial({ map: tH, size: 7, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe8bc }), hp = new THREE.Points(hg, mHalo); hp.frustumCulled = false; hp.renderOrder = 10; g.add(hp);
    HERO.via = { cars, iB, iD, iL, len, ptf, AL, mPyl, mStay, mLamp, mHalo, glow }; }
}
/* el viaducto vivo: carros que cruzan y, de noche, farolas encendidas y pilonos iluminados */
const vM = new THREE.Matrix4(), vF = new THREE.Vector3(), vR = new THREE.Vector3(), vU = new THREE.Vector3(0, 1, 0);
export function updateLandmarks(night, dt) {
  const H = HERO.via; if (!H) return; H.mLamp.emissiveIntensity = night * 6; H.mPyl.emissiveIntensity = night * .32; H.mStay.emissiveIntensity = night * .22; H.mHalo.opacity = night * .95; H.mHalo.visible = night > .02; for (const mt of H.glow) mt.emissiveIntensity = night * .2;
  for (let i = 0; i < H.cars.length; i++) { const c = H.cars[i]; c.s += c.v * dt; if (c.s > H.len - 12) c.s = 12; else if (c.s < 12) c.s = H.len - 12; const kf = c.s / 10, p = H.ptf(kf, c.o, -.1); vF.copy(H.AL(kf)).multiplyScalar(Math.sign(c.v)); vR.crossVectors(vF, vU); vM.makeBasis(vF, vU, vR); vM.setPosition(p); H.iB.setMatrixAt(i, vM); H.iD.setMatrixAt(i, vM); H.iL.setMatrixAt(i, vM); }
  H.iB.instanceMatrix.needsUpdate = H.iD.instanceMatrix.needsUpdate = H.iL.instanceMatrix.needsUpdate = true;
}
/* ───────── Catedral de Nuestra Señora de la Pobreza ───────── */
function catedral(g) {
  const C = HERO.cat; if (!C) return; const P = C.P, n = P.length;
  let tx = 1, ty = 0, bl = 0; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > bl) { bl = l; tx = (b[0] - a[0]) / l; ty = (b[1] - a[1]) / l; } } if (tx < 0) { tx = -tx; ty = -ty; }
  const cx0 = P.reduce((s, p) => s + p[0], 0) / n, cy0 = P.reduce((s, p) => s + p[1], 0) / n, U = p => (p[0] - cx0) * tx + (p[1] - cy0) * ty, V = p => -(p[0] - cx0) * ty + (p[1] - cy0) * tx, at = (u, v) => [cx0 + tx * u - ty * v, cy0 + ty * u + tx * v];
  let uMin = 1e9, uMax = -1e9; for (const p of P) { uMin = Math.min(uMin, U(p)); uMax = Math.max(uMax, U(p)); }
  let v0 = 1e9, v1 = -1e9; for (const p of P) if (U(p) > uMax - 10) { v0 = Math.min(v0, V(p)); v1 = Math.max(v1, V(p)); }
  const vc = (v0 + v1) / 2, z0 = gz(...at(uMax, vc)) + .3, zb = Math.min(...P.map(p => gz(p[0], p[1]))) - 1.2, HB = 17, HF = 19.5, TS = 3.2, uF = uMax + .15, S3 = (x, y, z) => new THREE.Vector3(x, z, -y);
  const BRICK = '#b07a58', OLIVE = '#a9b2a0', TRIM = '#c9ccb8';   /* el cuerpo alto es de un gris verdoso claro, no oliva; el bajo, ladrillo a la vista de tono salmón (Street View, 2017) */
  const bricks = (c, x, y, w, h) => { c.fillStyle = BRICK; c.fillRect(x, y, w, h); for (let yy = y, r = 0; yy < y + h; yy += 5, r++) for (let xx = x - (r % 2) * 7; xx < x + w; xx += 14) { const j = (Math.random() - .5) * 34; c.fillStyle = `rgb(${188 + j},${132 + j * .6},${98 + j * .4})`; c.fillRect(Math.max(x, xx), yy, Math.min(13, x + w - Math.max(x, xx)), 4); } };
  /* galería sobre los portones: ventanitas de medio punto y óculos alternados entre pilastras, con su imposta debajo */
  const gallery = (c, x0, x1, yT, yB, m, first) => { const dx = (x1 - x0) / m, hh = yB - yT; c.fillStyle = '#c9a888'; c.fillRect(x0, yB + 3, x1 - x0, 6); for (let k = 0; k <= m; k++) c.fillRect(x0 + k * dx - 3, yT, 6, hh + 3);
    for (let k = 0; k < m; k++) { const cx = x0 + (k + .5) * dx; if ((k + first) % 2 === 0) arch(c, cx, yB - 4, Math.min(dx * .46, 30), hh * .86, '#1d2630', '#d6c0a2'); else { const r = Math.min(dx * .27, hh * .3); c.fillStyle = '#d6c0a2'; c.beginPath(); c.arc(cx, yT + hh * .5, r + 5, 0, 7); c.fill(); c.fillStyle = '#1d2630'; c.beginPath(); c.arc(cx, yT + hh * .5, r, 0, 7); c.fill(); } } };
  const arch = (c, cx, yb, w, h, fill, rim) => { if (rim) { c.fillStyle = rim; c.beginPath(); c.moveTo(cx - w / 2 - 7, yb); c.lineTo(cx - w / 2 - 7, yb - h + w / 2); c.arc(cx, yb - h + w / 2, w / 2 + 7, Math.PI, 0); c.lineTo(cx + w / 2 + 7, yb); c.fill(); } c.fillStyle = fill; c.beginPath(); c.moveTo(cx - w / 2, yb); c.lineTo(cx - w / 2, yb - h + w / 2); c.arc(cx, yb - h + w / 2, w / 2, Math.PI, 0); c.lineTo(cx + w / 2, yb); c.fill(); };
  const stucco = (c, x, y, w, h) => { c.fillStyle = OLIVE; c.fillRect(x, y, w, h); for (let k = 0; k < w * h / 900; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(50,50,36,.08)' : 'rgba(220,220,190,.07)'; c.fillRect(x + Math.random() * w, y + Math.random() * h, 4 + Math.random() * 10, 3 + Math.random() * 8); } };
  /* muros laterales: ladrillo abajo, estuco oliva arriba, un ventanal de medio punto por tramo */
  const tSide = tex(256, 512, (c, w, h) => { const Y = m => h - m / HB * h; stucco(c, 0, 0, w, Y(9.5)); bricks(c, 0, Y(9.5), w, h - Y(9.5)); c.fillStyle = TRIM; c.fillRect(0, Y(9.9), w, Y(9.3) - Y(9.9)); c.fillRect(0, 0, w, 12); c.fillRect(0, 0, 16, Y(9.5)); arch(c, w / 2, Y(10.8), 70, 130, '#1d2630', TRIM); arch(c, w / 2, Y(2.2), 60, 150, '#2a2019', '#c0a184'); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, Y(9.3), w, 3); }); tSide.wrapS = THREE.RepeatWrapping;
  const mSide = new THREE.MeshStandardMaterial({ map: tSide, roughness: .9 }), mOlive = new THREE.MeshStandardMaterial({ color: 0xa9b2a0, roughness: .9 }), mRoof = new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: .85 }), mDome = new THREE.MeshStandardMaterial({ color: 0x8e9398, roughness: .5, metalness: .35 }), mDark = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: .6, metalness: .4 });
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
    arch(c, w / 2, h, 170, Y(0) - Y(6.1), '#17120e', '#c8b08c'); c.fillStyle = '#3a2a1e'; c.fillRect(w / 2 - 72, Y(3.9), 144, Y(0) - Y(3.9)); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(w / 2 - 2, Y(3.9), 4, Y(0) - Y(3.9));
    gallery(c, 14, w - 14, Y(9.05), Y(7.05), 9, 0);
    c.fillStyle = TRIM; c.beginPath(); c.arc(w / 2, Y(14.4), 78, 0, 7); c.fill(); c.fillStyle = '#2a3038'; c.beginPath(); c.arc(w / 2, Y(14.4), 62, 0, 7); c.fill(); c.strokeStyle = TRIM; c.lineWidth = 6; for (let k = 0; k < 8; k++) { c.beginPath(); c.moveTo(w / 2, Y(14.4)); c.lineTo(w / 2 + Math.cos(k * Math.PI / 4) * 62, Y(14.4) + Math.sin(k * Math.PI / 4) * 62); c.stroke(); } c.fillStyle = TRIM; c.beginPath(); c.arc(w / 2, Y(14.4), 16, 0, 7); c.fill();
    for (const x of [70, w - 70]) arch(c, x, Y(11.6), 46, 150, '#1d2630', TRIM); });
  const tTow = tex(256, 880, (c, w, h) => { const HT = 26.5, Y = m => h - m / HT * h; stucco(c, 0, 0, w, Y(9.5)); bricks(c, 0, Y(9.5), w, h - Y(9.5)); c.fillStyle = TRIM; c.fillRect(0, Y(10.1), w, Y(9.3) - Y(10.1)); c.fillRect(0, Y(19.9), w, Y(19.3) - Y(19.9)); c.fillRect(0, 0, w, 18); c.fillRect(0, 0, 20, Y(9.5)); c.fillRect(w - 20, 0, 20, Y(9.5));
    arch(c, w / 2, h, 120, Y(0) - Y(5.7), '#17120e', '#c8b08c'); gallery(c, 24, w - 24, Y(9.05), Y(7.05), 3, 1); arch(c, w / 2, Y(12), 54, 150, '#1d2630', TRIM); arch(c, w / 2, Y(21), 84, 150, '#3f4a52', TRIM); c.fillStyle = 'rgba(0,0,0,.4)'; for (let y = Y(25); y < Y(21); y += 9) c.fillRect(w / 2 - 38, y, 76, 4); });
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
  /* adoquín de arcilla roja en espina de pez, con cenefas de piedra gris: así es el piso real de la plaza */
  const tP = tex(256, 256, (c, w, h) => { c.fillStyle = '#6e3a2b'; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const j = (Math.random() - .5) * 26, hz = (x + y) & 1; c.fillStyle = `rgb(${150 + j},${78 + j * .6},${58 + j * .5})`; if (hz) c.fillRect(x * 16 + 1, y * 16 + 1, 14, 6.5), c.fillRect(x * 16 + 1, y * 16 + 9, 14, 6.5); else c.fillRect(x * 16 + 1, y * 16 + 1, 6.5, 14), c.fillRect(x * 16 + 9, y * 16 + 1, 6.5, 14); } }); tP.wrapS = tP.wrapT = THREE.RepeatWrapping;
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge.computeVertexNormals();
  const pm = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ map: tP, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); pm.receiveShadow = true; pm.matrixAutoUpdate = false; pm.renderOrder = 2; g.add(pm);
  { /* cenefas de adoquín gris verdoso: anillos concéntricos y radios alrededor del Bolívar Desnudo, y una franja en el borde */
    const mo = (M.mon || []).find(m => /Bol[ií]var Desnudo/.test(m[0])), sx0 = mo ? mo[1] : 2896, sy0 = mo ? mo[2] : 3516, ux = Q[1][0] - Q[0][0], uy = Q[1][1] - Q[0][1], vx = Q[3][0] - Q[0][0], vy = Q[3][1] - Q[0][1], det = ux * vy - uy * vx, dx = sx0 - Q[0][0], dy = sy0 - Q[0][1], fx = (dx * vy - dy * vx) / det, fy = (ux * dy - uy * dx) / det;
    const tB = tex(1024, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); const cx = fx * w, cy = (1 - fy) * h, m = w / Math.hypot(ux, uy); c.strokeStyle = '#74776c'; c.lineWidth = 1.05 * m; for (const r of [8, 16, 25, 35, 46, 58, 70]) { c.beginPath(); c.arc(cx, cy, r * m, 0, 7); c.stroke(); }
      c.lineWidth = .8 * m; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + .26; c.beginPath(); c.moveTo(cx + Math.cos(a) * 8 * m, cy + Math.sin(a) * 8 * m); c.lineTo(cx + Math.cos(a) * 130 * m, cy + Math.sin(a) * 130 * m); c.stroke(); }
      c.lineWidth = 3 * m; c.strokeRect(0, 0, w, h); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(34,36,32,.3)'; for (let y = 0; y < h; y += 5) c.fillRect(0, y, w, 1); for (let x = 0; x < w; x += 9) c.fillRect(x, 0, 1, h); c.globalCompositeOperation = 'source-over'; });
    const gb = ge.clone(), u2 = gb.attributes.uv.array; for (let k = 0; k < u2.length; k++) u2[k] /= 10; gb.attributes.uv.needsUpdate = true;
    const bm = new THREE.Mesh(gb, new THREE.MeshStandardMaterial({ map: tB, transparent: true, alphaTest: .35, roughness: .92, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -10 })); bm.receiveShadow = true; bm.matrixAutoUpdate = false; bm.renderOrder = 3; g.add(bm); }
  { /* bolardos de hormigón con tapa amarilla en el borde y materas con flores, como en la plaza real */
    const mB = new THREE.MeshStandardMaterial({ color: 0x9c988d, roughness: .9 }), mY = new THREE.MeshStandardMaterial({ color: 0xe0b020, roughness: .6 }), mFl = new THREE.MeshStandardMaterial({ color: 0xb8303a, roughness: .8 }), mLf = new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: .9 }), bg = new THREE.Group();
    const gB = new THREE.CylinderGeometry(.17, .2, .55, 10), gY = new THREE.SphereGeometry(.185, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), gP = new THREE.CylinderGeometry(.62, .46, .7, 12), gF = new THREE.SphereGeometry(.56, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let e = 0; e < 4; e++) { const a = Q[e], b2 = Q[(e + 1) % 4], l = Math.hypot(b2[0] - a[0], b2[1] - a[1]), m = Math.round(l / 3.6);
      for (let q = 0; q < m; q++) { const f = (q + .5) / m, x = lerp(a[0], b2[0], f), y = lerp(a[1], b2[1], f), z = gz(x, y) + .13;
        if (q % 5 === 2) { const cxq = lerp(x, (Q[0][0] + Q[2][0]) / 2, .06), cyq = lerp(y, (Q[0][1] + Q[2][1]) / 2, .06); const pm2 = new THREE.Mesh(gP, mB); pm2.position.set(cxq, z + .35, -cyq); pm2.castShadow = true; bg.add(pm2); const lf = new THREE.Mesh(gF, mLf); lf.position.set(cxq, z + .68, -cyq); lf.scale.set(1, .55, 1); bg.add(lf); const fl = new THREE.Mesh(gF, mFl); fl.position.set(cxq, z + .78, -cyq); fl.scale.set(.8, .5, .8); bg.add(fl); }
        else { const bm = new THREE.Mesh(gB, mB); bm.position.set(x, z + .275, -y); bm.castShadow = true; bg.add(bm); const ym = new THREE.Mesh(gY, mY); ym.position.set(x, z + .55, -y); bg.add(ym); } } }
    g.add(mergeStatic(bg)); }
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
/* ───────── Parque El Lago: estanque redondo con brocal de piedra, isla y surtidor, y el anillo pavimentado que lo rodea ───────── */
function lago(g) {
  const L = HERO.lago; if (!L) return; const { x, y, r } = L, z = Math.max(gz(x, y), gz(x + r, y), gz(x - r, y), gz(x, y + r), gz(x, y - r)) + .1, grp = new THREE.Group();
  const mSt = new THREE.MeshStandardMaterial({ color: 0xb9b4a6, roughness: .9 }), mWa = new THREE.MeshStandardMaterial({ color: 0x3f6f66, roughness: .12, metalness: .1, envMapIntensity: 1.3 }), mJet = new THREE.MeshStandardMaterial({ color: 0xf2f7f8, roughness: .3, transparent: true, opacity: .75 });
  const tPav = tex(256, 256, (c, w, h) => { c.fillStyle = '#b3aa98'; c.fillRect(0, 0, w, h); for (let k = 0; k < 16; k++) for (let q = 0; q < 16; q++) { const j = (Math.random() - .5) * 22; c.fillStyle = `rgb(${182 + j},${172 + j},${154 + j})`; c.fillRect(q * 16 + 1, k * 16 + 1, 14, 14); } }); tPav.wrapS = tPav.wrapT = THREE.RepeatWrapping; tPav.repeat.set(10, 10);
  const add = (geo, mat, dz, cast) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, z + dz, -y); m.castShadow = !!cast; m.receiveShadow = true; grp.add(m); return m; };
  const ring = add(new THREE.RingGeometry(r + .6, r + 5, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tPav, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), .04); ring.renderOrder = 2;
  add(new THREE.CylinderGeometry(r + .6, r + .75, .55, 48, 1, true), mSt, .275, true); add(new THREE.RingGeometry(r, r + .6, 48).rotateX(-Math.PI / 2), mSt, .55);   /* brocal */
  add(new THREE.CylinderGeometry(r, r, .06, 48), mWa, .36);   /* lámina de agua */
  add(new THREE.CylinderGeometry(2.3, 2.6, .8, 20), mSt, .5, true); add(new THREE.CylinderGeometry(.9, 1.2, .9, 14), mSt, 1.3, true);   /* isla y taza */
  add(new THREE.ConeGeometry(.45, 4.6, 10), mJet, 4.0); for (let a = 0; a < 6; a++) { const j = add(new THREE.ConeGeometry(.16, 1.8, 6), mJet, 1.6); j.position.x += Math.cos(a * Math.PI / 3) * 1.9; j.position.z += Math.sin(a * Math.PI / 3) * 1.9; }
  /* bancas alrededor del estanque */
  const mWd = new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: .8 }); for (let a = 0; a < 10; a++) { const an = a / 10 * Math.PI * 2 + .3, b = add(new THREE.BoxGeometry(1.9, .45, .55), mWd, .28, true); b.position.x += Math.cos(an) * (r + 3.6); b.position.z -= Math.sin(an) * (r + 3.6); b.rotation.y = an + Math.PI / 2; }
  g.add(mergeStatic(grp));
}
export function buildLandmarks() {
  const g = new THREE.Group(); g.name = 'hitos';
  station(g); viaducto(g); catedral(g); plaza(g); lago(g); monuments(g);
  G.scene.add(g);
}
