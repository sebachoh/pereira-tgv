/* Las aves del Lago de La Pradera: patos y gansos que nadan cerca del embarcadero y se arriman cuando uno les echa maíz (misión «aves»). */
import * as THREE from 'three';
import { clamp, angDiff } from '../util.js';
import { G } from '../gfx/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dentro, dlinea } from '../gfx/bloques.js';
import { AGUA_LAGO as LA } from '../gfx/lagopradera.js';

const N = 14, NG = 60; export const AVES = { grupo: null, comidas: 0 }; let IM = null, GR = null, L = [], K = [], t = 0, C = [0, 0], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), U = new THREE.Vector3(1, 1, 1);
const moja = (x, y) => dentro(x, y, LA.P) && !LA.islas.some(I => dentro(x, y, I)), libre = (x, y) => moja(x, y) && dlinea(x, y, LA.P, true) > .7 && !LA.islas.some(I => dlinea(x, y, I, true) < .7);
function pato(blanco) {
  const P = [], pon = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), q = new THREE.Color(c); for (let k = 0; k < n; k++) a.set([q.r, q.g, q.b], k * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); P.push(g.index ? g.toNonIndexed() : g); }, cu = blanco ? 0xf4f2ea : 0x6e5a44, cb = blanco ? 0xf6f4ee : 0x1f5a3c, cola = new THREE.ConeGeometry(.09, .2, 6).rotateZ(1.25).scale(1, 1, 1.4);
  pon(new THREE.SphereGeometry(.17, 10, 7).scale(1.65, .82, 1).translate(0, .07, 0), cu); pon(cola.translate(-.31, .14, 0), cu); for (const s of [-1, 1]) pon(new THREE.SphereGeometry(.12, 7, 5).scale(1.7, .75, .35).translate(-.05, .11, s * .14), blanco ? 0xe4e1d6 : 0x57483a);
  pon(new THREE.CylinderGeometry(.036, .055, .25, 7).rotateZ(-.22).translate(.23, .25, 0), blanco ? cu : 0xe9e6da); pon(new THREE.SphereGeometry(.062, 9, 7).scale(1.15, 1, .95).translate(.27, .4, 0), cb); pon(new THREE.BoxGeometry(.1, .022, .055).translate(.36, .385, 0), 0xe79a2a); for (const s of [-1, 1]) pon(new THREE.SphereGeometry(.011, 5, 4).translate(.3, .415, s * .054), 0x101010);
  return mergeGeometries(P);
}
/* cerca: el punto de la orilla desde donde se les echa el maíz */
export function preparaAves(cerca) {
  if (IM) return; C = cerca; const g = AVES.grupo = new THREE.Group(), mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }); g.name = 'marcas-libre'; let s = 17; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let q = 0; q < 900 && L.length < N; q++) { const a = R() * 6.28, r = 3 + R() * 20, x = C[0] + Math.sin(a) * r, y = C[1] + Math.cos(a) * r; if (libre(x, y) && !L.some(p => Math.hypot(p.x - x, p.y - y) < 1.2)) L.push({ x, y, h: R() * 6.28, v: 0, b: L.length % 3 !== 2, f: R() * 9, t: 0, mx: x, my: y, pica: 0, e: .9 + R() * .3 }); }
  IM = [true, false].map(b => { const m = new THREE.InstancedMesh(pato(b), mt, Math.max(1, L.filter(p => p.b === b).length)); m.castShadow = true; m.frustumCulled = false; g.add(m); return m; }); GR = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.022, 0), new THREE.MeshStandardMaterial({ color: 0xf0c23c, roughness: .7 }), NG); GR.count = 0; GR.frustumCulled = false; g.add(GR); G.scene.add(g);
}
/* un puñado de maíz: sale de la mano y cae al agua, delante */
export function echaMaiz(x, y, z, h) { let d = 2; for (; d < 9; d += .5) if (moja(x + Math.sin(h) * d, y + Math.cos(h) * d)) break; d += 1.1; for (let k = 0; k < 14; k++) { const a = h + (Math.random() - .5) * .5, v = d + Math.random() * 1.8 - .6, T = .75 + Math.random() * .15; if (K.length >= NG) K.shift(); K.push({ x, y, z, vx: Math.sin(a) * v / T, vy: Math.cos(a) * v / T, vz: (LA.z - z + 4.9 * T * T) / T, t: 0, agua: false }); } }
export function pasoAves(dt) {
  if (!IM) return; t += dt; dt = Math.min(dt, .1);
  for (const g of K) { g.t += dt; if (g.agua) continue; g.x += g.vx * dt; g.y += g.vy * dt; g.vz -= 9.8 * dt; g.z += g.vz * dt; if (g.z < LA.z + .02) { if (moja(g.x, g.y)) { g.agua = true; g.z = LA.z + .015; g.t = 0; } else if (g.t > 1.2) g.t = 99; } } K = K.filter(g => g.t < 26 && !g.comido);
  const G2 = K.filter(g => g.agua); L.forEach((p, i) => { p.t -= dt; let b = null, bd = 30; for (const g of G2) { const d = Math.hypot(g.x - p.x, g.y - p.y) + (g.de === i ? -1 : g.de != null ? 2.5 : 0); if (d < bd) { bd = d; b = g; } }
    if (b) { b.de = i; p.mx = b.x; p.my = b.y; if (Math.hypot(b.x - p.x - Math.sin(p.h) * .3, b.y - p.y - Math.cos(p.h) * .3) < .3) { b.comido = true; p.pica = .5; AVES.comidas++; } } else if (p.t < 0) { p.t = 4 + Math.random() * 8; for (let q = 0; q < 12; q++) { const a = Math.random() * 6.28, r = 2 + Math.random() * 7, x = p.x + Math.sin(a) * r, y = p.y + Math.cos(a) * r; if (libre(x, y) && Math.hypot(x - C[0], y - C[1]) < 24) { p.mx = x; p.my = y; break; } } }
    const dx = p.mx - p.x, dy = p.my - p.y, d = Math.hypot(dx, dy), vm = d < .25 ? 0 : b ? 1.3 : .32; p.v += (vm - p.v) * (1 - Math.exp(-dt * 2.5)); if (d > .2) p.h += clamp(angDiff(Math.atan2(dx, dy), p.h), -1, 1) * (1 - Math.exp(-dt * 4)); let x = p.x + Math.sin(p.h) * p.v * dt, y = p.y + Math.cos(p.h) * p.v * dt; for (const o of L) if (o !== p) { const ex = x - o.x, ey = y - o.y, l = Math.hypot(ex, ey); if (l < .55 && l > .001) { x += ex / l * (.55 - l) * .5; y += ey / l * (.55 - l) * .5; } } if (libre(x, y)) { p.x = x; p.y = y; } else { p.t = 0; p.v *= .5; } p.pica -= dt; });
  const n = [0, 0]; for (const p of L) { const k = p.b ? 0 : 1; E.set(0, Math.PI / 2 - p.h, p.pica > 0 ? -.75 * Math.sin(p.pica * 6.28) : Math.sin(t * 1.7 + p.f) * .03, 'YXZ'); Q.setFromEuler(E); U.setScalar(p.e); M4.compose(V.set(p.x, LA.z + .01 + Math.sin(t * 1.3 + p.f) * .012, -p.y), Q, U); IM[k].setMatrixAt(n[k]++, M4); } for (const m of IM) m.instanceMatrix.needsUpdate = true;
  U.setScalar(1); Q.identity(); K.forEach((g, i) => { M4.compose(V.set(g.x, g.z, -g.y), Q, U); GR.setMatrixAt(i, M4); }); GR.count = K.length; GR.instanceMatrix.needsUpdate = true;
}
