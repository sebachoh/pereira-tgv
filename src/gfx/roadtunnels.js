/* Túneles de carretera que pasan bajo un cerro (el del Puente Helicoidal). La calzada del mapa acaba en cada boca;
   aquí se levanta el frontal de hormigón con su vano oscuro y, detrás, el falso túnel cubierto de tierra hasta que el cerro lo tapa. */
import * as THREE from 'three';
import { gz, groundColor } from '../world.js';
import { ROAD_TUNNELS } from './bridgedata.js';
import { mergeStatic } from './merge.js';
import { lin } from './style.js';

export function buildRoadTunnels() {
  const root = new THREE.Group(); root.name = 'bocas';
  const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .92, metalness: 0, envMapIntensity: .3 }, o));
  const mCon = std(0xb4b0a6), mTrim = std(0x7b7872), mFloor = std(0x202124), mDark = new THREE.MeshBasicMaterial({ color: 0x07080a });
  const unit = new THREE.BoxGeometry(1, 1, 1), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(), S = new THREE.Vector3();
  /* caja en el sistema de un punto del eje: a lo ancho (n), a lo largo (t) y en alto; medidas en metros */
  const box = (ox, oy, t, n, z0, cn, ct, cz, sn, st, sz, mat, cast) => {
    const m = new THREE.Mesh(unit, mat); X.set(n[0], 0, -n[1]); Z.set(t[0], 0, -t[1]);
    m.matrix.makeBasis(X, Y, Z).scale(S.set(sn, sz, st)).setPosition(ox + n[0] * cn + t[0] * ct, z0 + cz, -(oy + n[1] * cn + t[1] * ct));
    m.matrixAutoUpdate = false; m.castShadow = !!cast; m.receiveShadow = true; root.add(m);
  };
  const ePos = [], eCol = [], eIdx = [], col = [0, 0, 0], H = 5.6, TH = 1, WING = 3.2, FOOT = 4, STEP = 5;
  const earth = (x, y, z) => { groundColor(x, y, z, .5, col); ePos.push(x, z, -y); eCol.push(lin(col[0]), lin(col[1]), lin(col[2])); };
  for (const tn of ROAD_TUNNELS) {
    if (tn[0] !== 1) continue;
    const src = tn[5], np = src.length / 2, w = tn[2] + 1.1;
    for (const end of [0, 1]) {
      /* el eje, recorrido desde esta boca hacia dentro */
      const P = []; for (let k = 0; k < np; k++) { const q = end ? np - 1 - k : k; P.push(src[q * 2], src[q * 2 + 1]); }
      const cum = [0]; for (let k = 1; k < np; k++) cum.push(cum[k - 1] + Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]));
      const L = cum[np - 1], zA = gz(P[0], P[1]), zB = gz(P[np * 2 - 2], P[np * 2 - 1]);
      const at = s => { let k = 1; while (k < np - 1 && cum[k] < s) k++; const l = cum[k] - cum[k - 1] || 1, f = (s - cum[k - 1]) / l, dx = (P[k * 2] - P[k * 2 - 2]) / l, dy = (P[k * 2 + 1] - P[k * 2 - 1]) / l; return [P[k * 2 - 2] + dx * l * f, P[k * 2 - 1] + dy * l * f, dx, dy, zA + (zB - zA) * s / L]; };
      const m0 = at(0), t0 = [m0[2], m0[3]], n0 = [-t0[1], t0[0]], z0 = m0[4], ox = m0[0], oy = m0[1], FW = w * 2 + (TH + WING) * 2;
      /* frontal: muro con el vano, aletas a los lados y albardilla */
      box(ox, oy, t0, n0, z0, 0, .9, H / 2 + .1, w * 2, .1, H, mDark);
      box(ox, oy, t0, n0, z0, 0, .45, .08, w * 2, .9, .06, mFloor);
      for (const sd of [-1, 1]) box(ox, oy, t0, n0, z0, sd * (w + (TH + WING) / 2), .3, (H + TH + 1.6 - FOOT) / 2, TH + WING, .6, H + TH + 1.6 + FOOT, mCon, true);
      box(ox, oy, t0, n0, z0, 0, .3, H + (TH + 1.6) / 2, w * 2 + .02, .6, TH + 1.6, mCon, true);
      box(ox, oy, t0, n0, z0, 0, .22, H + TH + 1.72, FW + .4, .9, .24, mTrim);
      /* tramo cubierto: cajón de hormigón y manto de tierra, hasta que el cerro lo tapa */
      const base = ePos.length / 3; let prev = null, rows = 0;
      for (let s = .6; s <= Math.min(L / 2, 90); s += STEP) {
        const c = at(s), n = [-c[3], c[2]], zt = c[4] + H + TH + .35, wt = w + TH + .25;
        if (prev) {
          const mx = (prev[0] + c[0]) / 2, my = (prev[1] + c[1]) / 2, dx = c[0] - prev[0], dy = c[1] - prev[1], l = Math.hypot(dx, dy) || 1, tt = [dx / l, dy / l], nn = [-tt[1], tt[0]], zm = (prev[4] + c[4]) / 2;
          for (const sd of [-1, 1]) box(mx, my, tt, nn, zm, sd * (w + TH / 2), 0, (H - FOOT) / 2, TH, l + .4, H + FOOT, mCon, true);
          box(mx, my, tt, nn, zm, 0, 0, H + TH / 2, w * 2 + TH * 2, l + .4, TH, mCon, true);
        }
        const foot = sd => { const gs = gz(c[0] + n[0] * sd * (wt + 1), c[1] + n[1] * sd * (wt + 1)), df = Math.min(wt + Math.max(.6, 1.5 * Math.max(0, zt - gs)), w + TH + WING + rows * 4.5), x = c[0] + n[0] * sd * df, y = c[1] + n[1] * sd * df; earth(x, y, gz(x, y) - .4); };
        foot(1); earth(c[0] + n[0] * wt, c[1] + n[1] * wt, zt); earth(c[0] - n[0] * wt, c[1] - n[1] * wt, zt); foot(-1);
        if (rows) for (let q = 0; q < 3; q++) { const a = base + (rows - 1) * 4 + q, b = a + 1, c2 = a + 4, d = c2 + 1; eIdx.push(a, c2, b, b, c2, d); }
        rows++; prev = c; if (rows > 1 && gz(c[0], c[1]) >= zt + .3) break;
      }
    }
  }
  const out = mergeStatic(root);
  if (eIdx.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ePos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(eCol, 3)); g.setIndex(eIdx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: .97, side: THREE.DoubleSide })); m.receiveShadow = true; m.matrixAutoUpdate = false; out.add(m);
  }
  return out;
}
