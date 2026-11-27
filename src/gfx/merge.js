/* Funde en una sola malla por material todas las piezas fijas de un grupo (columnas, bancas, postes…):
   se ven igual y cuestan una orden de dibujo en vez de cientos. Las que llevan userData.keep se respetan. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const sets = new Map(), keep = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    if (o.isInstancedMesh || Array.isArray(o.material) || o.userData.keep || o.children.length) { keep.push(o); return; }
    const key = o.material.uuid + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' + Object.keys(o.geometry.attributes).sort().join(',');
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
    (sets.get(key) || sets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, list: [] }).get(key)).list.push(g);
  });
  const out = new THREE.Group(); out.name = root.name;
  for (const s of sets.values()) {
    const g = s.list.length > 1 ? mergeGeometries(s.list, false) : s.list[0];
    if (!g) { for (const q of s.list) { const m = new THREE.Mesh(q, s.mat); m.castShadow = s.cast; m.receiveShadow = s.recv; m.matrixAutoUpdate = false; out.add(m); } continue; }
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, s.mat); m.castShadow = s.cast; m.receiveShadow = s.recv; m.matrixAutoUpdate = false; out.add(m);
  }
  /* lo que no se funde conserva su sitio en el mundo */
  for (const o of keep) { if (o.parent && keep.includes(o.parent)) continue; const mw = o.matrixWorld.clone(); out.add(o); o.matrix.copy(mw); o.matrix.decompose(o.position, o.quaternion, o.scale); }
  return out;
}
