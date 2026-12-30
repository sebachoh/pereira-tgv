/* La postura de quien va en moto. Se calcula una vez sobre una copia de la persona: sentada, algo echada hacia delante, las manos en los puños y
   los pies en los estribos (cada brazo y cada pierna se resuelve como dos segmentos y su articulación). De ahí salen las dos cosas que hacen falta:
   los giros de los huesos para quien juega (montado()) y una malla ya quieta en esa postura para los demás motoristas (gfx/motos.js). */
import * as THREE from 'three';
import * as SK from 'three/addons/utils/SkeletonUtils.js';
import { PER } from './persona.js';
import { ponJinete, casco } from '../gfx/motos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), RAIZ = V(0, .31, -.15), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), M = new THREE.Matrix4();
const MONTA = new THREE.Matrix4().makeRotationY(Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(RAIZ.x, RAIZ.y, RAIZ.z));   /* de la persona (mira a +z) a la moto (mira a +x) */
let POSE = null, antes = null;
const huesos = o => { const H = {}; o.traverse(h => { if (h.isBone) H[h.name.replace(/^Bip01_?/, '')] = h; }); return H; };
/* giro del hueso en el mundo → en su padre */
const fija = (h, q) => { h.parent.getWorldQuaternion(q2); h.quaternion.copy(q2.invert().multiply(q)); h.updateMatrixWorld(true); };
/* tuerce el hueso lo justo para que apunte hacia d */
const apunta = (h, d) => { h.getWorldQuaternion(q1); a.set(1, 0, 0).applyQuaternion(q1); fija(h, new THREE.Quaternion().setFromUnitVectors(a, d.clone().normalize()).multiply(q1)); };
function dosHuesos(h1, h2, h3, meta, polo) {
  const p = h1.getWorldPosition(V(0, 0, 0)), l1 = p.distanceTo(h2.getWorldPosition(b)), l2 = b.distanceTo(h3.getWorldPosition(c)), d = meta.clone().sub(p), l = Math.min(d.length(), (l1 + l2) * .998); d.normalize(); const x = (l1 * l1 + l * l - l2 * l2) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), u = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(), codo = p.clone().addScaledVector(d, x).addScaledVector(u, h);
  apunta(h1, codo.clone().sub(p)); apunta(h2, meta.clone().sub(codo));
}
const base = (h, x, y) => { x = x.clone().normalize(); const z = x.clone().cross(y).normalize(); fija(h, new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(x, z.clone().cross(x), z))); };
export function preparaJinete() {
  if (POSE || !PER.ready) return; const o = SK.clone(PER.modelo); o.rotation.set(0, 0, 0); o.position.set(0, 0, 0); const mix = new THREE.AnimationMixer(o); mix.clipAction(PER.A.sentado.getClip()).play(); mix.update(0); o.updateMatrixWorld(true); const H = huesos(o);
  const q = new THREE.Quaternion(); H.Spine.getWorldQuaternion(q); fija(H.Spine, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), .3).multiply(q)); H.Neck.getWorldQuaternion(q); fija(H.Neck, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -.36).multiply(q));
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    dosHuesos(H[L + '_Thigh'], H[L + '_Calf'], H[L + '_Foot'], V(.2 * s, .39, 0).sub(RAIZ).add(V(0, 0, -.04)), V(.35 * s, .25, 1)); base(H[L + '_Foot'], V(0, -1, .08), V(.12 * s, .08, 1)); if (H[L + '_Toe0']) base(H[L + '_Toe0'], V(.12 * s, 0, 1), V(0, 1, 0));
    dosHuesos(H[L + '_UpperArm'], H[L + '_Forearm'], H[L + '_Hand'], V(.33 * s, 1.075, .215).sub(RAIZ), V(.5 * s, -.8, -.4)); base(H[L + '_Hand'], V(-.06 * s, -.16, 1), V(0, -1, -.16));
    for (let i = 1; i <= 4; i++) for (const [j, g] of [['', .95], ['1', 1.15], ['2', .7]]) { const d = H[L + '_Finger' + i + j]; if (d) d.rotation.set(0, 0, g); } }
  o.updateMatrixWorld(true); POSE = { q: {}, p: null }; for (const n in H) POSE.q[n] = H[n].quaternion.clone(); POSE.p = H.Pelvis.position.clone();
  /* la cabeza, para el casco: el hueso está en la nuca y el centro del cráneo queda unos centímetros arriba y adelante */
  const hd = H.Head.getWorldPosition(V(0, 0, 0)).add(V(0, .085, .025)), cab = MONTA.clone().multiply(M.makeTranslation(hd.x, hd.y, hd.z)).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2));
  const mallas = []; o.traverse(m => { if (!m.isMesh) return; const L = Array.isArray(m.material) ? m.material : [m.material]; if (L[0].name === 'pelo') return; const g0 = m.geometry, n = g0.attributes.position.count, P = new Float32Array(n * 3), g = new THREE.BufferGeometry(); if (m.isSkinnedMesh) m.skeleton.update(); for (let i = 0; i < n; i++) { m.getVertexPosition(i, a).applyMatrix4(m.matrixWorld).applyMatrix4(MONTA); a.toArray(P, i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (g0.attributes.uv) g.setAttribute('uv', g0.attributes.uv); g.setIndex(g0.index); g.computeVertexNormals(); const t = L[0].clone(); t.onBeforeCompile = L[0].onBeforeCompile; t.customProgramCacheKey = L[0].customProgramCacheKey; mallas.push([g, t, L[0].name === 'ropa']); });
  ponJinete(mallas, cab.clone()); void casco;
}
/* la persona que juega, montada en la moto c (o de vuelta a la suya con null). La cabeza se guarda dentro del casco */
export function montado(co) {
  if (!PER.ready) return; if (co) preparaJinete(); const H = montado.H || (montado.H = huesos(PER.modelo)); if (!co) { if (antes) { for (const n in antes.q) H[n].quaternion.copy(antes.q[n]); H.Pelvis.position.copy(antes.p); antes = null; } return; }
  if (!antes) { antes = { q: {}, p: H.Pelvis.position.clone() }; for (const n in H) antes.q[n] = H[n].quaternion.clone(); }
  for (const n in POSE.q) H[n].quaternion.copy(POSE.q[n]); H.Pelvis.position.copy(POSE.p); PER.modelo.rotation.set(0, 0, 0); PER.mancha.visible = false; if (PER.cabeza) PER.cabeza.scale.setScalar(1);
  M.multiplyMatrices(co.m, MONTA).decompose(PER.group.position, PER.group.quaternion, a);
}
