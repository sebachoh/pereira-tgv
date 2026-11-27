/* El TGV M como modelo 3D: caja de dos pisos por secciones, morro afilado con parabrisas, bandas de ventanas reflectantes,
   bogies con ruedas que giran, pantógrafo, fuelles entre coches y luces. Ejes del coche: x adelante, y a la izquierda, z arriba. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { cars, poses, S, LT, LP } from '../sim.js';
import { tunAt } from '../track.js';
import { G } from './scene.js';
import { halfW, WIN } from './interior.js';

const HALF = [[0, .30], [1.16, .30], [1.36, .46], [1.45, .86], [1.455, 1.6], [1.455, 2.5], [1.45, 3.08], [1.38, 3.56], [1.16, 4.02], [.72, 4.25], [0, 4.32]], TOP = 4.32, BOT = .30;
const RING = []; for (let k = 0; k < HALF.length; k++) RING.push([-HALF[k][0], HALF[k][1]]); for (let k = HALF.length - 2; k > 0; k--) RING.push([HALF[k][0], HALF[k][1]]);   /* de abajo-centro, por la derecha... cierra en abajo-centro */
const NR = RING.length;
/* secciones: [x, ancho, techo, fondo] */
function loft(rings, capA, capB) {
  const pos = [], idx = [];
  for (const r of rings) { const sc = (r[2] - r[3]) / (TOP - BOT); for (let k = 0; k < NR; k++) pos.push(r[0], RING[k][0] * r[1], r[3] + (RING[k][1] - BOT) * sc); }
  for (let q = 0; q < rings.length - 1; q++) for (let e = 0; e < NR; e++) { const a = q * NR + e, b = q * NR + (e + 1) % NR, c = b + NR, d = a + NR; idx.push(a, c, b, a, d, c); }
  const cap = (q, flip) => { const base = pos.length / 3, r = rings[q]; pos.push(r[0], 0, (r[2] + r[3]) / 2); for (let e = 0; e < NR; e++) { const a = q * NR + e, b = q * NR + (e + 1) % NR; if (flip) idx.push(base, a, b); else idx.push(base, b, a); } };
  if (capA) cap(0, true); if (capB) cap(rings.length - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* subdivide las secciones del morro con una curva suave, para que no se noten las caras */
function smoothRings(R, per) {
  const out = [], cr = (p0, p1, p2, p3, t) => .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  for (let i = 0; i < R.length - 1; i++) { const a = R[Math.max(0, i - 1)], b = R[i], c = R[i + 1], d = R[Math.min(R.length - 1, i + 2)]; for (let k = 0; k < per; k++) { const t = k / per; out.push([lerp(b[0], c[0], t), cr(a[1], b[1], c[1], d[1], t), cr(a[2], b[2], c[2], d[2], t), cr(a[3], b[3], c[3], d[3], t)]); } }
  out.push(R[R.length - 1]); return out;
}
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni); let vo = 0, io = 0;
  for (const g of list) { pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3); const ia = g.index.array; for (let k = 0; k < ia.length; k++) idx[io + k] = ia[k] + vo; vo += g.attributes.position.count; io += ia.length; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setIndex(new THREE.BufferAttribute(idx, 1)); return m;
}
/* rectángulo sobre el costado plano del coche (y = ±1.462), mirando hacia fuera */
/* panel que sigue la curva de la caja entre varias alturas (para las ventanas del piso alto, donde la carrocería ya se cierra) */
function curved(list, x0, x1, zs, sgn, off) {
  const pos = [], nor = [], idx = [];
  for (let k = 0; k < zs.length; k++) { const z = zs[k], y = (halfW(z) + off) * sgn, k0 = Math.max(0, k - 1), k1 = Math.min(zs.length - 1, k + 1), dy = halfW(zs[k1]) - halfW(zs[k0]), dz = zs[k1] - zs[k0], l = Math.hypot(dy, dz) || 1; pos.push(x0, y, z, x1, y, z); nor.push(0, sgn * dz / l, -dy / l, 0, sgn * dz / l, -dy / l); }
  for (let k = 0; k < zs.length - 1; k++) { const a = k * 2, b = a + 1, c = a + 3, d = a + 2; if (sgn > 0) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); list.push(g);
}
function sidePanel(list, x0, x1, z0, z1, sgn, y) {
  const g = new THREE.BufferGeometry(), Y = (y || 1.464) * sgn; g.setAttribute('position', new THREE.Float32BufferAttribute([x0, Y, z0, x1, Y, z0, x1, Y, z1, x0, Y, z1], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, sgn, 0, 0, sgn, 0, 0, sgn, 0, 0, sgn, 0], 3)); g.setIndex(sgn > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); list.push(g);
}
export const TR = { group: null, cars: [], wheels: [], mats: {} };
export function buildTrain() {
  const M = TR.mats;
  M.body = new THREE.MeshPhysicalMaterial({ color: 0xf2f3f5, roughness: .32, metalness: .12, clearcoat: .7, clearcoatRoughness: .25, envMapIntensity: 1.1 });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: .6, metalness: .4, envMapIntensity: .6 });
  M.roof = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: .55, metalness: .35 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0x0c1420, roughness: .06, metalness: .9, envMapIntensity: 1.6, emissive: 0xffd9a0, emissiveIntensity: 0 });
  M.carm = new THREE.MeshPhysicalMaterial({ color: 0xd6164a, roughness: .35, metalness: .1, clearcoat: .6 });
  M.grey = new THREE.MeshPhysicalMaterial({ color: 0x4a4f58, roughness: .4, metalness: .3, clearcoat: .4 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0x8c9098, roughness: .35, metalness: .9 });
  M.head = new THREE.MeshBasicMaterial({ color: 0xfff4d0, toneMapped: false }); M.tail = new THREE.MeshBasicMaterial({ color: 0xff2a22, toneMapped: false }); M.off = new THREE.MeshStandardMaterial({ color: 0x30333a, roughness: .4 });
  /* remolque de dos pisos */
  const gT = loft([[-LT / 2, 1, TOP, BOT], [-LT / 2 + .25, 1, TOP, BOT], [LT / 2 - .25, 1, TOP, BOT], [LT / 2, 1, TOP, BOT]].map((r, i) => (i === 0 || i === 3 ? [r[0], .96, TOP - .08, BOT + .04] : r)), true, true);
  const glT = [], drT = [], bandT = [];
  for (const sg of [1, -1]) {
    for (let k = 0; k < WIN.n; k++) { const x0 = WIN.x0 + k * WIN.pitch; sidePanel(glT, x0, x0 + WIN.w, 1.12, 1.92, sg); curved(glT, x0, x0 + WIN.w, [WIN.z0, 3.08, 3.56, WIN.z1], sg, .011); }
    sidePanel(bandT, -6.75, 6.95, 1.02, 2.02, sg, 1.461); curved(bandT, -6.75, 6.95, [2.86, 3.08, 3.56, 3.71], sg, .005);   /* franja oscura que une las ventanas */
    sidePanel(drT, -LT / 2 + .55, -LT / 2 + 1.75, .62, 2.72, sg); sidePanel(glT, -LT / 2 + .8, -LT / 2 + 1.5, 1.5, 2.45, sg, 1.468);
    sidePanel(drT, LT / 2 - 1.75, LT / 2 - .55, .62, 2.72, sg); sidePanel(glT, LT / 2 - 1.5, LT / 2 - .8, 1.5, 2.45, sg, 1.468);
  }
  /* motriz: caja técnica y morro */
  const nose = smoothRings([[1.2, 1, 4.2, BOT], [3.4, 1, 4.2, BOT], [5.2, .985, 4.08, .31], [6.6, .95, 3.72, .34], [7.7, .88, 3.18, .39], [8.5, .76, 2.56, .46], [9.05, .6, 1.98, .55], [9.4, .4, 1.5, .66], [9.58, .16, 1.16, .84]], 5);
  const gP = loft([[-LP / 2, .96, 4.12, BOT + .04], [-LP / 2 + .25, 1, 4.2, BOT], ...nose], true, true);
  const glP = [], bandP = [], drP = [];
  for (const sg of [1, -1]) { sidePanel(bandP, -8.6, 2.6, 2.3, 3.0, sg, 1.461); for (let k = 0; k < 6; k++) sidePanel(drP, -8.3 + k * 1.75, -8.3 + k * 1.75 + 1.3, 2.38, 2.92, sg, 1.466); sidePanel(drP, 2.9, 3.9, .62, 2.6, sg); sidePanel(glP, 3.1, 3.7, 1.6, 2.4, sg, 1.468); }
  /* parabrisas: sigue la piel del morro, un pelo por fuera */
  { const pos = [], idx = [], rows = []; for (const r of nose) if (r[0] > 5.6 && r[0] < 8.3) rows.push(r);
    for (const r of rows) { const sc = (r[2] - r[3]) / (TOP - BOT); for (let k = 7; k <= 13; k++) { const y = RING[k][0] * r[1], z = r[3] + (RING[k][1] - BOT) * sc, l = Math.hypot(y, z - 2.2) || 1; pos.push(r[0], y + y / l * .02, z + (z - 2.2) / l * .02 + .012); } }
    for (let q = 0; q < rows.length - 1; q++) for (let e = 0; e < 6; e++) { const a = q * 7 + e, b = a + 1, c = b + 7, d = a + 7; idx.push(a, c, b, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); glP.push(g); }
  const roofP = merge([box(6.5, 1.5, .28, -5.2, 0, 4.28), box(2.2, 1.2, .22, -.2, 0, 4.26), box(.5, .5, .5, -3.0, 0, 4.4)]);
  /* pantógrafo */
  const pan = (() => { const L = []; const arm = (x0, z0, x1, z1, w) => { const l = Math.hypot(x1 - x0, z1 - z0), g = new THREE.BoxGeometry(l, w, .07); g.rotateY(-Math.atan2(z1 - z0, x1 - x0)); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); L.push(g); };
    arm(-3.0, 4.45, -4.1, 5.05, .5); arm(-4.1, 5.05, -3.05, 5.72, .4); L.push(box(.3, 1.9, .06, -3.05, 0, 5.76)); L.push(box(.08, .08, .5, -3.0, .3, 4.45), box(.08, .08, .5, -3.0, -.3, 4.45)); return merge(L); })();
  /* bogie: bastidor, cuatro ruedas, cajas de grasa */
  const frame = merge([box(3.0, .16, .34, 0, 1.02, .56), box(3.0, .16, .34, 0, -1.02, .56), box(.5, 2.2, .3, 0, 0, .6), box(2.2, 1.7, .12, 0, 0, .78)]);
  /* el eje del cilindro ya es el transversal del coche (y) */
  const wheel = merge([new THREE.CylinderGeometry(.46, .46, .13, 22), new THREE.CylinderGeometry(.5, .5, .03, 22).translate(0, -.05, 0), box(.5, .16, .1, 0, 0, 0)]), axle = new THREE.CylinderGeometry(.09, .09, 1.5, 8);
  const bellows = box(.5, 2.5, 3.5, 0, 0, 2.15), skirtT = merge([box(LT - 4.6, 2.86, .5, 0, 0, .34)]), skirtP = merge([box(LP - 6.5, 2.86, .5, -1.4, 0, .34)]);
  const lamp = new THREE.SphereGeometry(.13, 10, 8);
  TR.group = new THREE.Group(); TR.group.name = 'tren';
  cars.forEach((car, ci) => {
    const g = new THREE.Group(); g.matrixAutoUpdate = false; const add = (geo, mat, sh) => { const m = new THREE.Mesh(geo, mat); m.castShadow = sh !== false; m.receiveShadow = true; g.add(m); return m; };
    if (car.power) { add(gP, M.body); add(merge(bandP), M.grey, false); add(merge(drP), M.dark, false); add(merge(glP), M.glass, false); add(roofP, M.roof); add(pan, M.dark); add(skirtP, M.dark);
      const lights = []; for (const y of [-.5, .5]) { const l = new THREE.Mesh(lamp, M.off); l.position.set(9.36, y, 1.02); l.scale.set(.5, 1, 1); g.add(l); lights.push(l); } g.userData.lights = lights; }
    else { add(gT, M.body); add(merge(bandT), M.grey, false); add(merge(glT), M.glass, false); add(merge(drT), M.carm, false); add(skirtT, M.dark); }
    for (const bx of [-car.len * .36, car.len * .36]) {
      const b = new THREE.Group(); b.position.set(bx, 0, 0); const f = new THREE.Mesh(frame, M.dark); f.castShadow = true; b.add(f);
      for (const ax of [-1.1, 1.1]) { const w = new THREE.Group(); w.position.set(ax, 0, .46); for (const y of [-.72, .72]) { const m = new THREE.Mesh(wheel, M.steel); m.position.y = y; if (y < 0) m.rotation.z = Math.PI; m.castShadow = true; w.add(m); } const a = new THREE.Mesh(axle, M.steel); w.add(a); b.add(w); TR.wheels.push(w); }
      g.add(b);
    }
    if (ci < cars.length - 1) { const bl = new THREE.Mesh(bellows, M.dark); bl.position.x = -car.len / 2 - .22; g.add(bl); }
    TR.group.add(g); TR.cars.push(g);
  });
  /* faro: un foco que alumbra la vía de noche */
  const sp = TR.spot = new THREE.SpotLight(0xfff0d2, 0, 380, .36, .75, 1.3); G.scene.add(sp, sp.target);
  G.scene.add(TR.group); return TR;
}
const F3 = new THREE.Vector3(), L3 = new THREE.Vector3(), U3 = new THREE.Vector3(), m4 = new THREE.Matrix4();
export function updateTrain(dt, hideHead) {
  const spin = S.v * dt / .46;
  for (let k = 0; k < cars.length; k++) {
    const p = poses[k], g = TR.cars[k], mir = cars[k].mir;
    F3.set(p.fx, p.fz, -p.fy).multiplyScalar(mir); L3.set(p.lx, p.lz, -p.ly).multiplyScalar(mir); U3.set(p.ux, p.uz, -p.uy);
    m4.makeBasis(F3, L3, U3); m4.setPosition(p.cx, p.cz, -p.cy); g.matrix.copy(m4); g.matrixWorldNeedsUpdate = true;
    g.visible = !(hideHead && k === 0);
    if (g.userData.lights) for (const l of g.userData.lights) l.material = k === 0 ? TR.mats.head : TR.mats.tail;   /* blanco en cabeza, rojo en cola */
  }
  for (const w of TR.wheels) w.rotation.y += spin * S.dir;
  TR.mats.glass.emissiveIntensity = G.night * .6;
  { const p = poses[0], sp = TR.spot; sp.position.set(p.cx + p.fx * 9.2 + p.ux * 1.3, p.cz + p.fz * 9.2 + p.uz * 1.3, -(p.cy + p.fy * 9.2 + p.uy * 1.3)); sp.target.position.set(p.cx + p.fx * 90, p.cz + p.fz * 90 - 1.5, -(p.cy + p.fy * 90)); sp.target.updateMatrixWorld(); TR.tun = (TR.tun || 0) + ((tunAt(S.s) ? 1 : 0) - (TR.tun || 0)) * Math.min(1, dt * 2); sp.intensity = Math.max(G.night * 9000, TR.tun * 1800); }
}
