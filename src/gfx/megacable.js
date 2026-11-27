/* Megacable de Pereira: el teleférico urbano que sale del Parque Olaya Herrera hacia el Terminal, la UTP y Villa Santana.
   Trazado, torres y estaciones vienen del mapa (megadata.js). Diez pasajeros por cabina, cabinas cada 110 m a 5 m/s. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp } from '../util.js';
import { W, gz, gzRaw, inPoly } from '../world.js';
import { G } from './scene.js';
import { MEGA } from './megadata.js';
import { Geo, tex, findBld } from './landmarks.js';
import { mergeStatic } from './merge.js';

export const CABLE = { cabins: null, n: 0, len: 0, SX: null, SY: null, SZ: null, step: 8, gauge: 2.9, speed: 5, gap: 112 };
const isSt = k => MEGA.stations.some(s => s.k === k);
export function prepMegacable() { for (const s of MEGA.stations) { const cx = s.P.reduce((a, p) => a + p[0], 0) / s.P.length, cy = s.P.reduce((a, p) => a + p[1], 0) / s.P.length, b = findBld(cx, cy, 16); if (b >= 0) W.bHide[b] = 1; } }
/* techo más alto bajo un punto (para que el cable libre los edificios) */
function roofAt(x, y) { let top = -1e9; const li = clamp((x / 60) | 0, 0, W.lx - 1), lj = clamp((y / 60) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const lc = j * W.lx + i; for (let k = W.bStart[lc]; k < W.bStart[lc + 1]; k++) { const b = W.bIdx[k]; if (!W.bHide[b] && Math.abs(x - W.bCx[b]) < W.bR[b] + 4 && Math.abs(y - W.bCy[b]) < W.bR[b] + 4 && (inPoly(b, x, y) || Math.hypot(x - W.bCx[b], y - W.bCy[b]) < 5)) top = Math.max(top, W.bZ1[b]); } } return top; }
const col = (g, r, gg, b) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let k = 0; k < n; k++) { c[k * 3] = r; c[k * 3 + 1] = gg; c[k * 3 + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
function cabinGeo() {
  const r = .42, s = new THREE.Shape(), w = 1.0, h0 = -4.75, h1 = -2.55; s.moveTo(-w + r, h0); s.lineTo(w - r, h0); s.quadraticCurveTo(w, h0, w, h0 + r); s.lineTo(w, h1 - r); s.quadraticCurveTo(w, h1, w - r, h1); s.lineTo(-w + r, h1); s.quadraticCurveTo(-w, h1, -w, h1 - r); s.lineTo(-w, h0 + r); s.quadraticCurveTo(-w, h0, -w + r, h0);
  const body = new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -.85), GL = [.06, .09, .12], parts = [col(body, .93, .94, .95)];
  for (const z of [-.96, .96]) { const g = new THREE.PlaneGeometry(1.6, 1.15).translate(0, -3.35, 0); if (z < 0) g.rotateY(Math.PI); g.translate(0, 0, z); parts.push(col(g, ...GL)); const b = new THREE.PlaneGeometry(1.7, .22).translate(0, -4.42, 0); if (z < 0) b.rotateY(Math.PI); b.translate(0, 0, z * 1.001); parts.push(col(b, .1, .55, .3)); }
  for (const x of [-1.005, 1.005]) parts.push(col(new THREE.PlaneGeometry(1.45, 1.15).rotateY(x > 0 ? Math.PI / 2 : -Math.PI / 2).translate(x, -3.35, 0), ...GL));
  parts.push(col(new THREE.BoxGeometry(.1, 2.45, .1).translate(0, -1.3, 0), .2, .21, .23), col(new THREE.BoxGeometry(.5, .16, .22).translate(0, -.08, 0), .2, .21, .23), col(new THREE.BoxGeometry(1.2, .1, .9).translate(0, -2.5, 0), .2, .21, .23));
  return mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g)), false);
}
export function buildMegacable() {
  const L = MEGA.line, n = L.length, hz = new Float32Array(n), g = new THREE.Group(); g.name = 'megacable';
  for (let k = 0; k < n; k++) hz[k] = gz(L[k][0], L[k][1]) + (isSt(k) ? 10.2 : isSt(k - 1) || isSt(k + 1) ? 16 : 27);
  const span = k => Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]), sagOf = l => l * l / 21000, zOn = (k, f) => lerp(hz[k], hz[k + 1], f) - 4 * sagOf(span(k)) * f * (1 - f);
  /* se suben las torres hasta que el cable libra el suelo por 9 m y los techos por 7 m */
  for (let it = 0; it < 4; it++) for (let k = 0; k < n - 1; k++) { const l = span(k), m = Math.max(2, Math.round(l / 12)); for (let q = 1; q < m; q++) { const f = q / m, x = lerp(L[k][0], L[k + 1][0], f), y = lerp(L[k][1], L[k + 1][1], f), need = Math.max(gzRaw(x, y) + 9, roofAt(x, y) + 7) + 4.8, def = need - zOn(k, f); if (def > 0) { if (!isSt(k)) hz[k] = Math.min(hz[k] + def * (1 - f) * 1.2 + .2, gz(L[k][0], L[k][1]) + 62); if (!isSt(k + 1)) hz[k + 1] = Math.min(hz[k + 1] + def * f * 1.2 + .2, gz(L[k + 1][0], L[k + 1][1]) + 62); } } }
  /* muestreo del eje cada 8 m */
  const SX = [], SY = [], SZ = []; for (let k = 0; k < n - 1; k++) { const l = span(k), m = Math.max(1, Math.round(l / CABLE.step)); for (let q = 0; q < m; q++) { const f = q / m; SX.push(lerp(L[k][0], L[k + 1][0], f)); SY.push(lerp(L[k][1], L[k + 1][1], f)); SZ.push(zOn(k, f)); } } SX.push(L[n - 1][0]); SY.push(L[n - 1][1]); SZ.push(hz[n - 1]);
  CABLE.SX = SX; CABLE.SY = SY; CABLE.SZ = SZ; CABLE.n = SX.length; let len = 0; const SD = CABLE.SD = [0]; for (let k = 1; k < SX.length; k++) { len += Math.hypot(SX[k] - SX[k - 1], SY[k] - SY[k - 1]); SD.push(len); } CABLE.len = len;
  /* los dos ramales del cable */
  { const pts = []; for (const sd of [1, -1]) for (let k = 0; k < SX.length - 1; k++) { const dx = SX[k + 1] - SX[k], dy = SY[k + 1] - SY[k], l = Math.hypot(dx, dy) || 1, nx = dy / l * CABLE.gauge * sd, ny = -dx / l * CABLE.gauge * sd; pts.push(SX[k] + nx, SZ[k], -(SY[k] + ny), SX[k + 1] + nx, SZ[k + 1], -(SY[k + 1] + ny)); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const ln = new THREE.LineSegments(ge, new THREE.LineBasicMaterial({ color: 0x24272c })); ln.frustumCulled = false; g.add(ln); }
  /* torres: fuste, cruceta y balancines de poleas */
  const mCol = new THREE.MeshStandardMaterial({ color: 0xc9cbcc, roughness: .7 }), mSt = new THREE.MeshStandardMaterial({ color: 0x353a40, roughness: .5, metalness: .6 }), tw = new THREE.Group();
  for (let k = 0; k < n; k++) { if (isSt(k)) continue; const x = L[k][0], y = L[k][1], z0 = gz(x, y) - 1.5, top = hz[k] + .8, a = L[Math.max(0, k - 1)], b = L[Math.min(n - 1, k + 1)], yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.55, .95, top - z0, 14), mCol); c.position.set(x, (z0 + top) / 2, -y); c.castShadow = true; tw.add(c);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.7, .55, CABLE.gauge * 2 + 1.6), mSt); arm.position.set(x, top + .1, -y); arm.rotation.y = yaw; arm.castShadow = true; tw.add(arm);
    for (const sd of [1, -1]) { const sx = x + Math.sin(yaw) * CABLE.gauge * sd, sy = y - Math.cos(yaw) * CABLE.gauge * sd, sh = new THREE.Mesh(new THREE.BoxGeometry(4.4, .4, .3), mSt); sh.position.set(sx, hz[k] + .28, -sy); sh.rotation.y = yaw; tw.add(sh); } }
  g.add(mergeStatic(tw));
  /* estaciones: caja metálica clara sobre pilotes de concreto, como las de verdad */
  const tPan = tex(256, 256, (c, w, h) => { c.fillStyle = '#cfd2d4'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = `rgba(${x % 32 ? '255,255,255' : '60,66,72'},.1)`; c.fillRect(x, 0, 16, h); c.fillStyle = 'rgba(40,44,48,.28)'; c.fillRect(x, 0, 1.5, h); } c.fillStyle = '#2b3036'; c.fillRect(0, h - 30, w, 30); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(0, 0, w, 4); }); tPan.wrapS = THREE.RepeatWrapping;
  const mPan = new THREE.MeshStandardMaterial({ map: tPan, roughness: .55, metalness: .35 }), mConc = new THREE.MeshStandardMaterial({ color: 0xb4b1a8, roughness: .9 }), Bx = new Geo(), Cn = new Geo();
  for (const s of MEGA.stations) { let P = s.P.slice(); let ar = 0; for (let k = 0; k < P.length; k++) { const q = P[(k + 1) % P.length]; ar += P[k][0] * q[1] - q[0] * P[k][1]; } if (ar < 0) P.reverse();
    const zg = Math.max(...P.map(p => gz(p[0], p[1]))), zb = Math.min(...P.map(p => gz(p[0], p[1]))) - 1.5, zf = zg + 4.6, zt = zg + 11.6; let cum = 0, bestL = 0, bk = 0;
    for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); Bx.wall(a, b, zf, zt, cum / 6, 0, (cum + l) / 6, 1); cum += l; if (l > bestL) { bestL = l; bk = k; } Cn.box(a[0] + (b[0] - a[0]) * .08, a[1] + (b[1] - a[1]) * .08, (zb + zf) / 2, .8, .8, zf - zb, Math.atan2(b[1] - a[1], b[0] - a[0])); }
    Cn.poly(P, zf, false); Cn.poly(P, zt, true); Cn.poly(P, zg + .15, true);
    /* rótulo en el lado más largo */
    const a = P[bk], b = P[(bk + 1) % P.length], l = bestL, ex = (b[0] - a[0]) / l, ey = (b[1] - a[1]) / l, mx = (a[0] + b[0]) / 2 + ey * .12, my = (a[1] + b[1]) / 2 - ex * .12, sw = Math.min(l * .8, 13);
    const ts = tex(1024, 128, (c, w, h) => { c.fillStyle = '#0f6b3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = '700 70px "Barlow Condensed","Arial Narrow",sans-serif'; c.fillText('MEGACABLE · ' + s.n.toUpperCase(), w / 2, h / 2 + 4, w - 40); });
    const sg = new Geo(); sg.quad([mx - ex * sw / 2, my - ey * sw / 2, zt - 2.6], [mx + ex * sw / 2, my + ey * sw / 2, zt - 2.6], [mx + ex * sw / 2, my + ey * sw / 2, zt - 1.0], [mx - ex * sw / 2, my - ey * sw / 2, zt - 1.0], 0, 0, 1, 1); g.add(sg.mesh(new THREE.MeshStandardMaterial({ map: ts, roughness: .6 }), false)); }
  g.add(Bx.mesh(mPan)); g.add(Cn.mesh(mConc));
  /* cabinas */
  const N = Math.floor(2 * len / CABLE.gap), im = CABLE.cabins = new THREE.InstancedMesh(cabinGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .3, envMapIntensity: .8 }), N); im.frustumCulled = false; im.castShadow = true; g.add(im);
  G.scene.add(g); updateMegacable(0);
}
const mt = new THREE.Matrix4(), q4 = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
export function updateMegacable(time) {
  const im = CABLE.cabins; if (!im) return; const { SX, SY, SZ, SD, len } = CABLE, N = im.count, tot = 2 * len;
  let k = 0;
  for (let c = 0; c < N; c++) {
    const s = (c * (tot / N) + time * CABLE.speed) % tot, back = s > len, d = back ? tot - s : s; if (c === 0 || d < SD[k]) k = 0; while (k < SD.length - 2 && SD[k + 1] < d) k++;
    const f = clamp((d - SD[k]) / (SD[k + 1] - SD[k] || 1), 0, 1), dx = SX[k + 1] - SX[k], dy = SY[k + 1] - SY[k], l = Math.hypot(dx, dy) || 1, sd = back ? -1 : 1, x = lerp(SX[k], SX[k + 1], f) + dy / l * CABLE.gauge * sd, y = lerp(SY[k], SY[k + 1], f) - dx / l * CABLE.gauge * sd;
    q4.setFromAxisAngle(ax, Math.atan2(dy, dx)); ps.set(x, lerp(SZ[k], SZ[k + 1], f), -y); mt.compose(ps, q4, one); im.setMatrixAt(c, mt);
  }
  im.instanceMatrix.needsUpdate = true;
}
