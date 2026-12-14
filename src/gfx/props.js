/* Mobiliario y señalización. En las celdas cercanas: farolas con su charco de luz, semáforos, señales de PARE y de ceda el paso,
   paraderos y carros parqueados. A lo largo de la línea: pasos a nivel con barreras, señales luminosas, postes kilométricos
   y cartelones de velocidad. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, hash2 } from '../util.js';
import { W, gz, CELL, nearRoad, M, rampOver, enTrinchera } from '../world.js';
import { T, RAIL, side, nearest, at, crossSeg, atGrade } from '../track.js';
import { CITY } from './city.js';
import { S, LEN } from '../sim.js';
import { G } from './scene.js';
import { NEAR } from './near.js';
import { mergeStatic } from './merge.js';

export const PROPS = { mPost: null, mSig: null, mPool: null, mSign: null, mCar: null, gLamp: null, gPool: null, gTL: null, gSign: null, gCar: null, gShelter: null, gates: [], signals: [], group: null };
const col = (g, r, gg, b) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let k = 0; k < n; k++) { c[k * 3] = r; c[k * 3 + 1] = gg; c[k * 3 + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const box = (w, h, d, x, y, z, r, g, b) => col(new THREE.BoxGeometry(w, h, d).translate(x, y, z), r, g, b), cyl = (r0, r1, h, x, y, z, r, g, b, seg) => col(new THREE.CylinderGeometry(r0, r1, h, seg || 8).translate(x, y, z), r, g, b);
const GREY = [.16, .17, .18], GLOW = [1, 1, 1];
/* material con color por vértice en el que lo que es casi blanco puro (o un color muy vivo) brilla */
function glowMat(always, opts) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .6, metalness: .3, emissive: always ? 0xffffff : 0xffdcae, emissiveIntensity: always ? 1.4 : 0 }, opts || {}));
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor.rgb * step(.9, max(vColor.r, max(vColor.g, vColor.b)));\n#endif'); };
  return m;
}
function signAtlas() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d'), S2 = 256; c.textAlign = 'center'; c.textBaseline = 'middle';
  const cell = (k, f) => { c.save(); c.translate((k % 4) * S2 + S2 / 2, ((k / 4) | 0) * S2 + S2 / 2); f(); c.restore(); }, F = (px, w) => `${w || 800} ${px}px "Barlow Condensed","Arial Narrow",sans-serif`;
  cell(0, () => { c.fillStyle = '#fff'; c.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; c.lineTo(Math.cos(a) * 122, Math.sin(a) * 122); } c.fill(); c.fillStyle = '#c4161c'; c.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; c.lineTo(Math.cos(a) * 110, Math.sin(a) * 110); } c.fill(); c.fillStyle = '#fff'; c.font = F(84); c.fillText('PARE', 0, 6); });
  cell(1, () => { c.fillStyle = '#c4161c'; c.beginPath(); c.moveTo(-118, -100); c.lineTo(118, -100); c.lineTo(0, 110); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-78, -76); c.lineTo(78, -76); c.lineTo(0, 62); c.fill(); c.fillStyle = '#1b1b1b'; c.font = F(30); c.fillText('CEDA', 0, -44); });
  cell(2, () => { c.fillStyle = '#1456a8'; c.fillRect(-92, -116, 184, 232); c.fillStyle = '#fff'; c.fillRect(-70, -70, 140, 96); c.fillStyle = '#1456a8'; c.fillRect(-58, -58, 116, 40); c.fillStyle = '#fff'; c.beginPath(); c.arc(-42, 34, 13, 0, 7); c.arc(42, 34, 13, 0, 7); c.fill(); c.font = F(34); c.fillText('PARADERO', 0, 82); });
  const lim = (k, n) => cell(k, () => { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 120, 0, 7); c.fill(); c.strokeStyle = '#c4161c'; c.lineWidth = 26; c.beginPath(); c.arc(0, 0, 100, 0, 7); c.stroke(); c.fillStyle = '#1b1b1b'; c.font = F(n > 99 ? 100 : 120); c.fillText(String(n), 0, 8); });
  lim(3, 30); lim(4, 60);
  cell(5, () => { c.fillStyle = '#f4d21f'; c.beginPath(); c.moveTo(0, -124); c.lineTo(124, 0); c.lineTo(0, 124); c.lineTo(-124, 0); c.fill(); c.strokeStyle = '#1b1b1b'; c.lineWidth = 8; c.beginPath(); c.moveTo(0, -108); c.lineTo(108, 0); c.lineTo(0, 108); c.lineTo(-108, 0); c.closePath(); c.stroke(); c.lineWidth = 12; c.beginPath(); c.moveTo(-46, 44); c.lineTo(46, 44); c.moveTo(-46, 20); c.lineTo(46, 20); c.stroke(); c.fillStyle = '#1b1b1b'; c.fillRect(-34, -40, 68, 44); c.fillRect(-14, -62, 20, 24); });
  cell(6, () => { c.save(); for (const a of [.52, -.52]) { c.save(); c.rotate(a); c.fillStyle = '#fff'; c.fillRect(-124, -22, 248, 44); c.strokeStyle = '#1b1b1b'; c.lineWidth = 5; c.strokeRect(-124, -22, 248, 44); c.fillStyle = '#1b1b1b'; c.font = F(26); c.fillText(a > 0 ? 'CRUCE DE' : 'FERROCARRIL', 0, 2); c.restore(); } c.restore(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function carGeo() {
  const s = new THREE.Shape(); s.moveTo(-2.05, .3); s.lineTo(-2.12, .72); s.quadraticCurveTo(-2.1, .95, -1.7, 1.0); s.quadraticCurveTo(-1.35, 1.42, -.85, 1.45); s.lineTo(.3, 1.45); s.quadraticCurveTo(.8, 1.42, 1.15, 1.02); s.quadraticCurveTo(1.9, .95, 2.08, .78); s.lineTo(2.12, .3); s.closePath();
  const body = new THREE.ExtrudeGeometry(s, { depth: 1.46, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 1, curveSegments: 3 }).translate(0, 0, -.73);
  const parts = [col(body, 1, 1, 1)], glass = [.05, .07, .1];
  for (const z of [-.84, .84]) { const g = new THREE.PlaneGeometry(1.9, .36).translate(-.3, 1.2, 0); if (z < 0) g.rotateY(Math.PI); g.translate(0, 0, z); parts.push(col(g, ...glass)); }
  parts.push(col(new THREE.PlaneGeometry(1.36, .52).rotateY(Math.PI / 2).rotateZ(.82).translate(.78, 1.23, 0), ...glass), col(new THREE.PlaneGeometry(1.36, .5).rotateY(-Math.PI / 2).rotateZ(-.86).translate(-1.32, 1.24, 0), ...glass));
  for (const x of [-1.32, 1.3]) parts.push(col(new THREE.CylinderGeometry(.33, .33, 1.76, 9).rotateX(Math.PI / 2).translate(x, .33, 0), .03, .03, .035));
  for (const z of [-.55, .55]) { parts.push(box(.06, .14, .3, 2.2, .72, z, 1, 1, .95), box(.06, .12, .3, -2.2, .78, z, .5, .02, .02)); }
  return mergeGeometries(parts.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }), false);
}
export function initProps() {
  PROPS.mPost = glowMat(false); PROPS.mSig = glowMat(true); PROPS.mCar = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .45, envMapIntensity: .9 });
  const cvp = document.createElement('canvas'); cvp.width = cvp.height = 128; const c = cvp.getContext('2d'), g = c.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  const tp = new THREE.CanvasTexture(cvp); PROPS.mHalo = new THREE.PointsMaterial({ map: tp, color: 0xffd9a0, size: 3.2, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  PROPS.mPool = new THREE.MeshBasicMaterial({ map: tp, color: 0xffb868, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -14 });
  PROPS.mSign = new THREE.MeshStandardMaterial({ map: signAtlas(), alphaTest: .5, side: THREE.DoubleSide, roughness: .55, metalness: .1 });
  PROPS.mSign.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSp;').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = vec2((uv.x + mod(aSp, 4.0)) * .25, (uv.y + 1.0 - floor(aSp / 4.0)) * .5);\n#endif'); };
  /* poste de hormigón de la red eléctrica, con dos crucetas; los cables se tienden aparte, de poste a poste */
  PROPS.gUtil = mergeGeometries([cyl(.1, .15, 9.4, 0, 4.7, 0, .52, .5, .46), box(1.7, .1, .1, 0, 8.9, 0, .4, .38, .35), box(1.15, .1, .1, 0, 7.9, 0, .4, .38, .35), cyl(.2, .2, .55, .32, 7.2, 0, .45, .46, .48)]); PROPS.mWire = new THREE.LineBasicMaterial({ color: 0x1f2125 });
  /* un cable mide un píxel de ancho a cualquier distancia: de lejos se desvanece (punteándolo, sin transparencia) para no parecer una viga */
  PROPS.mWire.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWd;').replace('#include <project_vertex>', '#include <project_vertex>\nvWd = -mvPosition.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWd;').replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'if ( fract( sin( dot( floor( gl_FragCoord.xy ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) < .93 * smoothstep( 40.0, 170.0, vWd ) ) discard;\n\tvec4 diffuseColor = vec4( diffuse, opacity );'); };
  PROPS.gLamp = mergeGeometries([cyl(.06, .1, 8, 0, 4, 0, ...GREY), box(1.9, .07, .07, .95, 7.95, 0, ...GREY), box(.75, .1, .28, 1.75, 7.86, 0, ...GLOW), box(.8, .1, .32, 1.75, 7.94, 0, ...GREY)]);
  PROPS.gPool = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  PROPS.gTL = mergeGeometries([cyl(.07, .09, 5.2, 0, 2.6, 0, ...GREY), box(2.6, .09, .09, 1.3, 5.1, 0, ...GREY), box(.32, .95, .3, 2.5, 4.6, 0, .06, .06, .07), col(new THREE.SphereGeometry(.1, 8, 6).translate(2.5, 4.9, -.16), 1, .12, .08), col(new THREE.SphereGeometry(.1, 8, 6).translate(2.5, 4.6, -.16), .35, .25, .02), col(new THREE.SphereGeometry(.1, 8, 6).translate(2.5, 4.3, -.16), .03, .3, .08)]);
  PROPS.gSign = new THREE.PlaneGeometry(1, 1); PROPS.gPole = cyl(.035, .035, 1, 0, .5, 0, .5, .52, .55, 6);
  PROPS.gShelter = mergeGeometries([box(3.6, .1, 1.6, 0, 2.5, 0, .2, .35, .5), box(.08, 2.5, .08, -1.7, 1.25, -.7, ...GREY), box(.08, 2.5, .08, 1.7, 1.25, -.7, ...GREY), box(3.4, 1.5, .05, 0, 1.55, -.74, .55, .7, .8), box(2.6, .07, .4, 0, .5, -.4, .5, .34, .2)]);
  PROPS.gCar = carGeo();
  NEAR.extra.push(cellProps);
  buildLineside();
}
const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), tc = new THREE.Color();
const CARCOL = [0xf2f2f2, 0xd9d9dc, 0x1c1c1e, 0x8a8d92, 0xb0191e, 0x1f3f7a, 0xe8e4d8, 0x3a3d42, 0xc8a21e, 0x2f5f44, 0x7a7d82, 0xf5f5f5];
function inst(geo, mat, list, stride, set, cast) { const n = list.length / stride; if (!n) return null; const im = new THREE.InstancedMesh(geo, mat, n); for (let k = 0; k < n; k++) set(im, k, k * stride); im.instanceMatrix.needsUpdate = true; im.userData.shared = true; im.castShadow = !!cast; im.receiveShadow = false; im.matrixAutoUpdate = false; im.computeBoundingSphere(); return im; }
/* lo que la ciudad subió la calzada de este tramo para tapar un quiebro del terreno, a s metros de su inicio */
function dqAt(r, s) { const D = r.dq; if (!D) return 0; const d = D.d, n = d.length; if (s <= d[0]) return D.v[0]; if (s >= d[n - 1]) return D.v[n - 1]; let i = 1; while (d[i] < s) i++; return lerp(D.v[i - 1], D.v[i], (s - d[i - 1]) / (d[i] - d[i - 1] || 1)); }
function cellProps(c) {
  const ids = W.chunkRoads.get(c.ci), lamps = [], cars = [], signs = [], tls = [], shelters = [], poles = [], wire = [];
  const cable = (a, b) => { if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 58 || rampOver((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 10.5)) return;   /* ni vanos larguísimos ni cables que atraviesen un puente */ for (const [lat, h] of [[.75, 8.95], [-.75, 8.95], [.5, 7.95], [-.5, 7.95]]) { const ax2 = a[0] + a[4] * lat, ay2 = a[1] - a[3] * lat, bx2 = b[0] + b[4] * lat, by2 = b[1] - b[3] * lat, mx = (ax2 + bx2) / 2, my = (ay2 + by2) / 2, mz = (a[2] + b[2]) / 2 + h - .5; wire.push(ax2, a[2] + h, -ay2, mx, mz, -my, mx, mz, -my, bx2, b[2] + h, -by2); } };
  if (ids) for (const id of ids) {
    const r = W.roads[id]; if (r.cls > 2 || (r.fl & 2) || r.P.sinks) continue; const P = r.P, mid = (r.a + r.b) >> 1, lc = W.LC[clamp((P[mid * 2 + 1] / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((P[mid * 2] / CELL) | 0, 0, W.lx - 1)], urban = lc === 2 || lc === 3 || lc === 4;
    const lit = (r.fl & 4) || (urban && r.cls <= 2) || r.cls === 0, park = urban && r.cls >= 1 && r.hw >= 2.6 && !(r.fl & 8) && !r.P.bus; if (!lit && !park) continue;
    let dl = hash2(id * .37, 1.1) * 30, dc = hash2(id * .71, 2.3) * 6, sideL = P.ladoFarola || (id & 1 ? 1 : -1), dpz = hash2(id * .53, 7.7) * 30, prevP = null, run = 0;
    const pole = urban && r.cls === 2 && r.hw >= 2.4 && !(r.fl & 8), sideP = -sideL;   /* calles de barrio: postes y cables por la acera contraria a las farolas */
    for (let k = r.a; k < r.b; k++) {
      const x0 = P[k * 2], y0 = P[k * 2 + 1], dx = P[k * 2 + 2] - x0, dy = P[k * 2 + 3] - y0, len = Math.hypot(dx, dy); if (len < .5) { run += len; continue; } const ex = dx / len, ey = dy / len, yaw = Math.atan2(ex, ey);
      const L0 = P.lift[k], L1 = P.lift[k + 1], up = d => Math.max(0, lerp(L0, L1, d / len));   /* en las rampas de acceso a un puente, farolas y carros suben con la calzada */
      /* cota de la calzada a d metros del punto y a o metros del eje (derecha > 0): el mismo plano entre bordes que dibuja la ciudad */
      const road = (d, o) => { const cx = x0 + ex * d, cy = y0 + ey * d, L = up(d), zp = lerp(gz(cx - ey * r.hw, cy + ex * r.hw), gz(cx + ey * r.hw, cy - ex * r.hw), clamp((o + r.hw) / (2 * r.hw), 0, 1)); return lerp(zp, gz(cx, cy), Math.min(1, L)) + L + dqAt(r, run + d); };
      if (lit) { for (; dl < len; dl += r.cls === 0 ? 30 : 38) { const o = ((P.hwFarola || r.hw) + 1.1) * sideL; let x = x0 + ex * dl + ey * o, y = y0 + ey * dl - ex * o; if (P.ponFarola) { const pf = P.ponFarola(x, y); if (pf) { x = pf[0]; y = pf[1]; } }   /* ponFarola: la vía rehecha dice dónde cae (circunvalar.js) */
        const sl = sideL; if (r.hw > 6) sideL = -sideL; if (nearest(x, y, 6) || enTrinchera(x, y) || (P.sinFarola && P.sinFarola(x, y))) continue; const z = gz(x, y) + up(dl) + dqAt(r, run + dl); if (rampOver(x, y, z, 9.5)) continue; lamps.push(x, y, z, yaw + (sl > 0 ? 0 : Math.PI), sl); } dl -= len; }
      if (pole) { for (; dpz < len; dpz += 36) { const o = (r.hw + 1.35) * sideP, x = x0 + ex * dpz + ey * o, y = y0 + ey * dpz - ex * o; if (nearest(x, y, 9) || up(dpz) > .6 || enTrinchera(x, y) || (P.sinPoste && P.sinPoste(x, y)) || rampOver(x, y, gz(x, y), 10.5)) { prevP = null; continue; } const cur = [x, y, gz(x, y) + dqAt(r, run + dpz), ex, ey]; poles.push(x, y, cur[2], yaw + (sideP > 0 ? 0 : Math.PI)); if (prevP) cable(prevP, cur); prevP = cur; } dpz -= len; }
      if (park) { for (; dc < len; dc += 6.4) { const hk = hash2(id * 1.3 + k * .7, dc * .37); if (hk > .14) continue; const sd = hk < .07 ? 1 : -1, o = (r.hw - 1.05) * sd, x = x0 + ex * dc + ey * o, y = y0 + ey * dc - ex * o; if (nearest(x, y, 7) || enTrinchera(x, y) || (P.sinAnden && P.sinAnden(x, y))) continue; const z = road(dc, o) + .1; if (rampOver(x, y, z, 2.8)) continue; cars.push(x, y, z, yaw + (sd > 0 ? 0 : Math.PI), hk * 60); } dc -= len; }
      run += len;
    }
  }
  const pts = W.chunkPts.get(c.ci); if (pts) for (const p of pts) { if (W.sinSenal && W.sinSenal(p[1], p[2])) continue; const rd = nearRoad(p[1], p[2], 2, 16); if (!rd) continue; const yaw = Math.atan2(rd.ex, rd.ey), sd = (p[1] - rd.px) * rd.ey - (p[2] - rd.py) * rd.ex >= 0 ? 1 : -1, o = rd.hw + .9, x = rd.px + rd.ey * o * sd, y = rd.py - rd.ex * o * sd, z = gz(x, y);
    const fy = yaw + (sd > 0 ? 0 : Math.PI); if (p[0] === 0) tls.push(x, y, z, fy); else if (p[0] === 1) signs.push(x, y, z, fy, 0, .78, 2.5); else if (p[0] === 4) signs.push(x, y, z, fy, 1, .8, 2.4); else if (p[0] === 3) { shelters.push(rd.px + rd.ey * (o + .8) * sd, rd.py - rd.ex * (o + .8) * sd, z, yaw + (sd > 0 ? Math.PI / 2 : -Math.PI / 2)); signs.push(x, y, z, fy, 2, .6, 2.6); } }
  const add = m => { if (m) c.group.add(m); };
  add(inst(PROPS.gUtil, PROPS.mPost, poles, 4, (im, k, o) => { q.setFromAxisAngle(ax, -poles[o + 3] + Math.PI); ps.set(poles[o], poles[o + 2], -poles[o + 1]); sc.set(1, 1, 1); mt.compose(ps, q, sc); im.setMatrixAt(k, mt); }, true));
  if (wire.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); wg.computeBoundingSphere(); const ln = new THREE.LineSegments(wg, PROPS.mWire); ln.matrixAutoUpdate = false; c.group.add(ln); }
  /* la farola mira hacia la calzada: su brazo va por +x */
  add(inst(PROPS.gLamp, PROPS.mPost, lamps, 5, (im, k, o) => { q.setFromAxisAngle(ax, -lamps[o + 3] + Math.PI); ps.set(lamps[o], lamps[o + 2], -lamps[o + 1]); sc.set(1, 1, 1); mt.compose(ps, q, sc); im.setMatrixAt(k, mt); }, true));
  const pool = inst(PROPS.gPool, PROPS.mPool, lamps, 5, (im, k, o) => { const yaw = lamps[o + 3], x = lamps[o] - Math.cos(yaw) * 1.7, y = lamps[o + 1] + Math.sin(yaw) * 1.7; q.identity(); ps.set(x, lamps[o + 2] + .3, -y); sc.set(27, 1, 27); mt.compose(ps, q, sc); im.setMatrixAt(k, mt); }); if (pool) { pool.renderOrder = 9; pool.userData.pool = true; add(pool);
    const hp = new Float32Array(lamps.length / 5 * 3); for (let k = 0, o = 0; o < lamps.length; k++, o += 5) { const yaw = lamps[o + 3]; hp[k * 3] = lamps[o] - Math.cos(yaw) * 1.75; hp[k * 3 + 1] = lamps[o + 2] + 7.8; hp[k * 3 + 2] = -(lamps[o + 1] + Math.sin(yaw) * 1.75); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.computeBoundingSphere(); const halo = new THREE.Points(hg, PROPS.mHalo); halo.userData.pool = true; halo.renderOrder = 10; halo.matrixAutoUpdate = false; c.group.add(halo); }
  add(inst(PROPS.gCar, PROPS.mCar, cars, 5, (im, k, o) => { q.setFromAxisAngle(ax, -cars[o + 3] + Math.PI / 2); ps.set(cars[o], cars[o + 2], -cars[o + 1]); const s = .92 + (cars[o + 4] % 1) * .14; sc.set(s, s, s); mt.compose(ps, q, sc); im.setMatrixAt(k, mt); im.setColorAt(k, tc.setHex(CARCOL[(cars[o + 4] | 0) % CARCOL.length])); }, true));
  add(inst(PROPS.gTL, PROPS.mSig, tls, 4, (im, k, o) => { q.setFromAxisAngle(ax, -tls[o + 3] + Math.PI); ps.set(tls[o], tls[o + 2], -tls[o + 1]); sc.set(1, 1, 1); mt.compose(ps, q, sc); im.setMatrixAt(k, mt); }, true));
  add(inst(PROPS.gShelter, PROPS.mPost, shelters, 4, (im, k, o) => { q.setFromAxisAngle(ax, -shelters[o + 3]); ps.set(shelters[o], shelters[o + 2], -shelters[o + 1]); sc.set(1, 1, 1); mt.compose(ps, q, sc); im.setMatrixAt(k, mt); }, true));
  if (signs.length) { const n = signs.length / 7, g = PROPS.gSign.clone(), asp = new Float32Array(n), im = new THREE.InstancedMesh(g, PROPS.mSign, n);
    for (let k = 0; k < n; k++) { const o = k * 7; q.setFromAxisAngle(ax, -signs[o + 3]); ps.set(signs[o], signs[o + 2] + signs[o + 6], -signs[o + 1]); sc.set(signs[o + 5], signs[o + 5], 1); mt.compose(ps, q, sc); im.setMatrixAt(k, mt); asp[k] = signs[o + 4]; }
    g.setAttribute('aSp', new THREE.InstancedBufferAttribute(asp, 1)); im.matrixAutoUpdate = false; im.computeBoundingSphere(); c.group.add(im);
    add(inst(PROPS.gPole, PROPS.mPost, signs, 7, (pm, k, o) => { q.identity(); ps.set(signs[o], signs[o + 2], -signs[o + 1]); sc.set(1, signs[o + 6], 1); mt.compose(ps, q, sc); pm.setMatrixAt(k, mt); })); }
}

/* ───────── a lo largo de la línea ───────── */
function label(text, w, h, bg, fg, px) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `800 ${px}px "Barlow Condensed","Arial Narrow",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 2); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function buildLineside() {
  const g = new THREE.Group(); g.name = 'senales'; const X = T.X, Y = T.Y, Z = T.Z, YAW = T.YAW, n = T.n, A = [0, 0];
  const mPole = new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: .5, metalness: .6 }), mWhite = new THREE.MeshStandardMaterial({ color: 0xf0efe8, roughness: .7 }), mBlack = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: .6 }), mConc = new THREE.MeshStandardMaterial({ color: 0x9d9a92, roughness: .85 });
  const dyn = [], put = (geo, mat, x, y, z, yaw) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, z, -y); o.rotation.y = -yaw; o.castShadow = true; g.add(o); return o; };
  /* postes kilométricos */
  const gKm = new THREE.BoxGeometry(.5, .7, .08), gKp = new THREE.BoxGeometry(.1, 1.4, .1);
  for (let km = 1; km * 100 < n - 2; km++) { const i = km * 100; if (T.TUN[i]) continue; side(i, -3.9, A); const z = Z[i] + RAIL - .6, t = label(String(km), 64, 96, '#f4f2ea', '#15161a', 54); put(gKp, mPole, A[0], A[1], z + .7, YAW[i]); put(gKm, [mWhite, mWhite, mWhite, mWhite, new THREE.MeshStandardMaterial({ map: t, roughness: .6 }), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })], A[0], A[1], z + 1.6, YAW[i]); }
  /* cartelones de velocidad, donde cambia el límite */
  const limTex = new Map(), gDisc = new THREE.CircleGeometry(.55, 24), gDp = new THREE.BoxGeometry(.09, 2.6, .09); let last = -1, lastI = -99;
  for (let i = 5; i < n - 5; i++) { const L = T.LIM[i]; if (L === last || T.TUN[i] || i - lastI < 30) continue; last = L; lastI = i;
    if (!limTex.has(L)) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#f4f2ea'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = '#c4161c'; c.lineWidth = 12; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); c.fillStyle = '#15161a'; c.font = `800 ${L > 99 ? 50 : 60}px "Barlow Condensed","Arial Narrow",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(L), 64, 68); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; limTex.set(L, new THREE.MeshStandardMaterial({ map: t, roughness: .5, side: THREE.DoubleSide, transparent: true, alphaTest: .5 })); }
    side(i, 3.95, A); const z = Z[i] + RAIL - .6; put(gDp, mPole, A[0], A[1], z + 1.3, YAW[i]); put(gDisc, limTex.get(L), A[0], A[1], z + 3.0, YAW[i]).castShadow = false; }
  /* señales luminosas: cada kilómetro y medio, en verde hasta que el tren las pasa */
  const gMast = new THREE.BoxGeometry(.14, 5.2, .14), gHead = new THREE.BoxGeometry(.5, 1.2, .25), gL = new THREE.SphereGeometry(.13, 10, 8);
  for (let i = 60; i < n - 40; i += 150) { if (T.TUN[i] || M.stations.some(s => Math.abs(s.i - i) < 25)) continue; side(i, -3.6, A); const z = Z[i] + RAIL - .6, yaw = YAW[i]; put(gMast, mPole, A[0], A[1], z + 2.6, yaw); const h = put(gHead, mBlack, A[0], A[1], z + 5.3, yaw);
    const mk = (dz, hex) => { const m = new THREE.MeshBasicMaterial({ color: hex }); for (const dzz of [.14, -.14]) { const l = put(gL, m, A[0] + Math.sin(yaw) * -dzz, A[1] + Math.cos(yaw) * -dzz, z + 5.3 + dz, yaw); l.castShadow = false; l.userData.keep = true; } return m; };
    PROPS.signals.push({ s: i * 10, red: mk(.3, 0x330000), green: mk(-.3, 0x00ff66) }); }
  /* pasos a nivel: losa entre carriles, barreras que bajan al acercarse el tren, cruz de San Andrés y luces */
  const gPost = new THREE.BoxGeometry(.3, 1.2, .3), gBoom = new THREE.BoxGeometry(6.5, .12, .12).translate(3.25, 0, 0), gX = new THREE.PlaneGeometry(1.5, 1.5), gLp = new THREE.BoxGeometry(.1, 3.2, .1);
  const tb = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 16; const c = cv.getContext('2d'); for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#f2f0ea' : '#c4161c'; c.fillRect(k * 32, 0, 32, 16); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })(), mBoom = new THREE.MeshStandardMaterial({ map: tb, roughness: .6 });
  const xbs = [], mLampOn = new THREE.MeshBasicMaterial({ color: 0xff2a1a }), gL4 = mergeGeometries([gL.clone().translate(-.3, 0, 0), gL.clone().translate(.3, 0, 0)]);
  for (const i of T.cross) {
    const rd = nearRoad(X[i], Y[i], 2, 14); if (!rd) continue; const ryaw = Math.atan2(rd.ex, rd.ey), hw = Math.max(2.4, rd.hw), gg = new THREE.Group(), booms = [], lamps = [];
    for (const sd of [1, -1]) { const bx = X[i] + rd.ex * 6.2 * sd - rd.ey * (hw + .6) * sd, by = Y[i] + rd.ey * 6.2 * sd + rd.ex * (hw + .6) * sd, zb = gz(bx, by); put(gPost, mBlack, bx, by, zb + .6, ryaw);
      const piv = new THREE.Group(); piv.position.set(bx, zb + 1.05, -by); piv.rotation.y = sd > 0 ? -ryaw : Math.PI - ryaw; const bm = new THREE.Mesh(gBoom, mBoom); bm.castShadow = true; piv.add(bm); gg.add(piv); booms.push(bm);
      const lx = bx - rd.ey * 1.1 * sd, ly = by + rd.ex * 1.1 * sd; put(gLp, mPole, lx, ly, zb + 1.6, ryaw); xbs.push(lx, zb + 3.3, -ly, -ryaw + (sd > 0 ? Math.PI : 0));
      const lm = new THREE.Mesh(gL4, mLampOn); lm.position.set(lx, zb + 2.5, -ly); lm.rotation.y = -ryaw; lm.visible = false; gg.add(lm); lamps.push(lm); }
    gg.userData.cull = { x: X[i], y: Z[i], z: -Y[i], max: 1500 }; dyn.push(gg); PROPS.gates.push({ s: i * 10, booms, lamps, a: 1 });
  }
  /* todas las cruces de San Andrés, en una sola malla */
  if (xbs.length) { const n4 = xbs.length / 4, gx2 = gX.clone(), asp = new Float32Array(n4).fill(6), xm = new THREE.InstancedMesh(gx2, PROPS.mSign, n4), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < n4; k++) { q4.setFromAxisAngle(up, xbs[k * 4 + 3]); p4.set(xbs[k * 4], xbs[k * 4 + 1], xbs[k * 4 + 2]); m4.compose(p4, q4, s4); xm.setMatrixAt(k, m4); } gx2.setAttribute('aSp', new THREE.InstancedBufferAttribute(asp, 1)); xm.frustumCulled = false; dyn.push(xm); }
  const merged = PROPS.group = mergeStatic(g); for (const o of dyn) merged.add(o); const dk = buildDecks(); if (dk) merged.add(dk); G.scene.add(merged);
}
/* donde una calle cruza la vía a ras de suelo, la calzada sube en rampa hasta la cabeza del carril y pasa entre los rieles */
function buildDecks() {
  const pos = [], uv = [], idx = [], seen = new Set(), hits = [], X = T.X, Y = T.Y, Z = T.Z, u0 = (1216 + 5) / 2048, u1 = (1216 + 192 - 5) / 2048;
  for (let id = 0; id < W.roads.length; id++) { const r = W.roads[id];
    if (r.cls === 3 || r.cls === 4 || (r.fl & 2) || !T.keepRoad.has(id)) continue; const P = r.P;
    for (let k = r.a; k < r.b; k++) {
      hits.length = 0; crossSeg(P[k * 2], P[k * 2 + 1], P[k * 2 + 2], P[k * 2 + 3], hits);
      for (let h = 0; h < hits.length; h += 2) {
        const i = hits[h], t = hits[h + 1]; if (!atGrade(i) || !atGrade(i + 1)) continue;
        const x = X[i] + (X[i + 1] - X[i]) * t, y = Y[i] + (Y[i + 1] - Y[i]) * t, key = Math.round(x / 3) * 100003 + Math.round(y / 3); if (seen.has(key)) continue; seen.add(key);
        let ex = P[k * 2 + 2] - P[k * 2], ey = P[k * 2 + 3] - P[k * 2 + 1]; const l = Math.hypot(ex, ey) || 1; ex /= l; ey /= l;
        const yw = T.YAW[i], sn = Math.abs(ex * Math.cos(yw) - ey * Math.sin(yw)); if (sn < .3) continue;   /* casi paralela: no es un cruce */
        const kf = 1 / Math.max(.45, sn), hw = Math.max(r.hw, 1.2) + .3, nx = -ey, ny = ex, zr = Z[i] + (Z[i + 1] - Z[i]) * t + RAIL - .03, U = [-(2.7 * kf + 7.5), -2.7 * kf, 2.7 * kf, 2.7 * kf + 7.5], base = pos.length / 3;
        for (let q = 0; q < 4; q++) for (const sd of [1, -1]) { const px = x + ex * U[q] + nx * hw * sd, py = y + ey * U[q] + ny * hw * sd; pos.push(px, q === 0 || q === 3 ? gz(px, py) + .1 : zr, -py); uv.push(sd > 0 ? u0 : u1, U[q] / 12); }
        for (let q = 0; q < 3; q++) { const a = base + q * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
        for (const sd of [0, 1]) { const b2 = pos.length / 3; for (const q of [1, 2]) { const o = (base + q * 2 + sd) * 3; pos.push(pos[o], pos[o + 1], pos[o + 2], pos[o], pos[o + 1] - 1.1, pos[o + 2]); uv.push(u0, 0, u0, .1); } idx.push(b2, b2 + 1, b2 + 3, b2, b2 + 3, b2 + 2); }
      }
    }
  }
  if (!idx.length) return null;
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge.computeVertexNormals();
  const m = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ map: CITY.roadTex, roughness: .9, metalness: 0, side: THREE.DoubleSide, envMapIntensity: .25 })); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'cruces'; PROPS.ndecks = seen.size; return m;
}
export function updateProps(dt) {
  const n = G.night; PROPS.mPost.emissiveIntensity = n * 5; PROPS.mPool.opacity = n * .62; PROPS.mHalo.opacity = n * .95;
  { const lit = n > .04; if (lit !== PROPS.lit || NEAR.built !== PROPS.seen) { PROPS.lit = lit; PROPS.seen = NEAR.built; for (const c of NEAR.cells.values()) if (c.stage >= 2) for (const o of c.group.children) if (o.userData.pool) o.visible = lit; } }
  const head = S.s, tail = S.s - S.dir * LEN;
  for (const sg of PROPS.signals) { const d = (sg.s - head) * S.dir, passed = d < 0 && d > -1500; sg.red.color.setHex(passed ? 0xff2a1a : 0x330000); sg.green.color.setHex(passed ? 0x003311 : 0x00ff66); }
  for (const gt of PROPS.gates) { const d0 = (gt.s - head) * S.dir, d1 = (gt.s - tail) * S.dir, closed = d0 < 320 + Math.abs(S.v) * 9 && d1 > -25, tgt = closed ? 0 : 1; gt.a += clamp(tgt - gt.a, -dt * .5, dt * .5);
    for (const b of gt.booms) b.rotation.z = gt.a * 1.35; const on = closed && ((G.time * 2) | 0) % 2 === 0; for (const l of gt.lamps) l.visible = on; }
}
