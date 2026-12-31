/* La vía en 3D: plataforma y balasto con traviesas, carriles con peralte, catenaria, viaductos con sus pilas,
   túneles con su revestimiento y sus bocas, y estaciones. */
import * as THREE from 'three';
import { clamp, lerp, hash2 } from '../util.js';
import { W, gz, gzRaw, groundColor, nearRoad } from '../world.js';
import { T, RAIL, side, at, cant, ELEV } from '../track.js';
import { G } from './scene.js';
import { mergeStatic } from './merge.js';
import { hilos } from './hilos.js';

const STEP = 10 / 3, lin = v => Math.pow(clamp(v, 0, 1), 2.2), A = [0, 0], B = [0, 0], P = {};
export const TRK = { group: null, lamps: null };
function tex(w, h, draw, repS) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = repS ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
function speckle(c, x0, y0, w, h, n, cols, smin, smax) { for (let k = 0; k < n; k++) { c.fillStyle = cols[(Math.random() * cols.length) | 0]; const s = smin + Math.random() * (smax - smin); c.fillRect(x0 + Math.random() * w, y0 + Math.random() * h, s, s * (.6 + Math.random() * .6)); } }
/* la plataforma vista desde arriba, 13,2 m de ancho: tierra, subbalasto, balasto, traviesas de hormigón */
function bedTex() {
  return tex(1024, 256, (c, w, h) => {
    c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, w, h);
    const u = m => (m / 13.2 + .5) * w;
    let g = c.createLinearGradient(u(-4.9), 0, u(-2.9), 0); g.addColorStop(0, 'rgba(150,138,118,0)'); g.addColorStop(.5, 'rgba(146,134,116,1)'); g.addColorStop(1, '#8b8275'); c.fillStyle = g; c.fillRect(u(-4.9), 0, u(-2.9) - u(-4.9), h);
    g = c.createLinearGradient(u(2.9), 0, u(4.9), 0); g.addColorStop(1, 'rgba(150,138,118,0)'); g.addColorStop(.5, 'rgba(146,134,116,1)'); g.addColorStop(0, '#8b8275'); c.fillStyle = g; c.fillRect(u(2.9), 0, u(4.9) - u(2.9), h);
    c.fillStyle = '#857c70'; c.fillRect(u(-2.9), 0, u(2.9) - u(-2.9), h);
    speckle(c, u(-4.4), 0, u(4.4) - u(-4.4), h, 5200, ['rgba(60,54,48,.5)', 'rgba(168,160,148,.55)', 'rgba(110,100,90,.5)', 'rgba(196,190,180,.4)', 'rgba(84,74,64,.5)'], 2, 6);
    speckle(c, 0, 0, w, h, 2600, ['rgba(120,116,100,.12)', 'rgba(255,255,255,.2)', 'rgba(90,96,70,.1)'], 3, 9);
    c.fillStyle = 'rgba(70,52,38,.20)'; c.fillRect(u(-.62), 0, u(.62) - u(-.62), h);
    for (let k = 0; k < 4; k++) { const y = (k + .5) / 4 * h, sh = h * .108;
      c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(u(-1.22), y - sh / 2 + 3, u(1.22) - u(-1.22), sh);
      c.fillStyle = '#b6b1a5'; c.fillRect(u(-1.2), y - sh / 2, u(1.2) - u(-1.2), sh); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(u(-1.2), y - sh / 2, u(1.2) - u(-1.2), 2);
      speckle(c, u(-1.2), y - sh / 2, u(1.2) - u(-1.2), sh, 60, ['rgba(90,84,76,.25)', 'rgba(220,216,206,.3)'], 1, 4);
      for (const r of [-.7175, .7175]) { c.fillStyle = '#4a4744'; c.fillRect(u(r) - 9, y - sh * .36, 18, sh * .72); c.fillStyle = '#7a4f34'; c.fillRect(u(r) - 5, y - sh * .5, 10, sh); } }
    for (const r of [-.7175, .7175]) { c.fillStyle = 'rgba(30,22,16,.35)'; c.fillRect(u(r) - 4, 0, 13, h); }
  });
}
/* vía en placa: losa de hormigón con juntas, para viaductos y túneles */
function slabTex() {
  return tex(512, 256, (c, w, h) => { c.fillStyle = '#a7a59d'; c.fillRect(0, 0, w, h); speckle(c, 0, 0, w, h, 3000, ['rgba(80,78,72,.18)', 'rgba(210,208,200,.2)'], 1, 5);
    const u = m => (m / 6.6 + .5) * w; c.fillStyle = '#8d8b84'; c.fillRect(u(-1.35), 0, u(1.35) - u(-1.35), h); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, h - 3, w, 3);
    for (let k = 0; k < 4; k++) { const y = (k + .5) / 4 * h; for (const r of [-.7175, .7175]) { c.fillStyle = '#c2bfb4'; c.fillRect(u(r) - 22, y - 14, 44, 28); c.fillStyle = '#4a4744'; c.fillRect(u(r) - 12, y - 8, 24, 16); } }
    for (const r of [-.7175, .7175]) { c.fillStyle = 'rgba(30,22,16,.3)'; c.fillRect(u(r) - 3, 0, 9, h); }
    c.fillStyle = '#6f6d66'; c.fillRect(u(-2.6), 0, 6, h); c.fillRect(u(2.6) - 6, 0, 6, h); });
}
function concTex(dark) {
  return tex(256, 256, (c, w, h) => { c.fillStyle = dark ? '#77756f' : '#b9b6ac'; c.fillRect(0, 0, w, h); speckle(c, 0, 0, w, h, 2400, ['rgba(60,58,52,.14)', 'rgba(235,232,222,.16)', 'rgba(120,110,96,.1)'], 1, 6);
    for (let k = 0; k < 14; k++) { const x = Math.random() * w, g = c.createLinearGradient(0, 0, 0, h * (.3 + Math.random() * .6)); g.addColorStop(0, 'rgba(40,38,34,.22)'); g.addColorStop(1, 'rgba(40,38,34,0)'); c.fillStyle = g; c.fillRect(x, 0, 3 + Math.random() * 9, h); }
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); }, true);
}
/* revestimiento del túnel: dovelas de hormigón, banda clara de guiado y canaleta de cables */
function liningTex() {
  return tex(512, 256, (c, w, h) => { c.fillStyle = '#6b6963'; c.fillRect(0, 0, w, h); speckle(c, 0, 0, w, h, 4200, ['rgba(40,38,34,.2)', 'rgba(170,166,156,.14)', 'rgba(90,70,50,.1)'], 1, 7);
    for (let k = 0; k < 9; k++) { const x = Math.random() * w, g = c.createLinearGradient(x, 0, x + 40, 0); g.addColorStop(0, 'rgba(30,28,24,0)'); g.addColorStop(.5, 'rgba(30,28,24,.25)'); g.addColorStop(1, 'rgba(30,28,24,0)'); c.fillStyle = g; c.fillRect(x, 0, 40, h); }
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, w, 3); for (const x of [.25, .5, .75]) c.fillRect(w * x, 0, 2, h);
    for (const x of [.085, .915]) { c.fillStyle = '#d8d4c4'; c.fillRect(w * x - 8, 0, 16, h); c.fillStyle = '#2a2a2c'; c.fillRect(w * (x < .5 ? x + .035 : x - .035) - 4, 0, 8, h); } });
}
/* secciones de la vía cada 3,3 m sobre la curva suave: centro, vector a la derecha, peralte */
let NS = 0, SX, SY, SZ, RX, RY, CT, SI;
function sections() {
  NS = Math.floor(T.len / STEP) + 1; SX = new Float32Array(NS); SY = new Float32Array(NS); SZ = new Float32Array(NS); RX = new Float32Array(NS); RY = new Float32Array(NS); CT = new Float32Array(NS); SI = new Int32Array(NS);
  for (let k = 0; k < NS; k++) { at(Math.min(k * STEP, T.len - .01), P); SX[k] = P.x; SY[k] = P.y; SZ[k] = P.z; RX[k] = Math.cos(P.yaw); RY[k] = -Math.sin(P.yaw); CT[k] = Math.sin(cant(P.kap)); SI[k] = P.i; }
}
/* cinta: une un perfil transversal entre secciones consecutivas. Perfil: [desvío, altura sobre el carril, u, peso del peralte] */
function strip(k0, k1, PR, use, vLen, flat, colorOf) {
  const np = PR.length, pos = [], uv = [], idx = [], col = colorOf ? [] : null; let any = false;
  for (let k = k0; k <= k1; k++) for (let q = 0; q < np; q++) { const p = PR[q], o = p[0]; pos.push(SX[k] + RX[k] * o, SZ[k] + p[1] + o * CT[k] * (p[3] === undefined ? 1 : p[3]), -(SY[k] + RY[k] * o)); uv.push(p[2] || 0, k * STEP / vLen); if (col) colorOf(k, q, col); }
  for (let k = k0; k < k1; k++) { if (!use(k)) continue; any = true; const r = (k - k0) * np; for (let q = 0; q < np - 1; q++) { if (PR[q][4]) continue; const a = r + q, b = a + 1, c = b + np, d = a + np; idx.push(a, b, c, a, c, d); } }
  if (!any) return null;
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  if (flat) g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
const TUBE = [[4.25, -.2], [4.25, 2.2], [3.95, 3.9], [3.05, 5.3], [1.65, 6.2], [0, 6.5], [-1.65, 6.2], [-3.05, 5.3], [-3.95, 3.9], [-4.25, 2.2], [-4.25, -.2]];

export function buildTrack() {
  sections();
  const n = T.n, X = T.X, Y = T.Y, Z = T.Z, YAW = T.YAW, GAP = T.GAP, TUN = T.TUN, group = TRK.group = new THREE.Group(); group.name = 'via';
  const mBed = new THREE.MeshStandardMaterial({ map: bedTex(), roughness: .95, metalness: 0, vertexColors: true, envMapIntensity: .3 }), mSlab = new THREE.MeshStandardMaterial({ map: slabTex(), roughness: .85, metalness: 0, envMapIntensity: .3 });
  const mRail = new THREE.MeshStandardMaterial({ roughness: .32, metalness: .9, vertexColors: true, envMapIntensity: 1.1 }), mConc = new THREE.MeshStandardMaterial({ map: concTex(false), roughness: .85, metalness: 0, envMapIntensity: .3 }), mSteel = new THREE.MeshStandardMaterial({ color: 0x8b9096, roughness: .55, metalness: .7, envMapIntensity: .6 });
  const tLin = liningTex(), mLining = new THREE.MeshStandardMaterial({ map: tLin, roughness: .9, metalness: 0, side: THREE.DoubleSide, envMapIntensity: .1, color: 0x9a9a9a, emissive: 0xffe0b0, emissiveMap: tLin, emissiveIntensity: .3 });   /* las luminarias bañan la bóveda */
  const elev = i => GAP[i] > ELEV && !TUN[i], kind = k => { const i = SI[k]; return TUN[i] && TUN[Math.min(n - 1, i + 1)] ? 2 : elev(i) && elev(Math.min(n - 1, i + 1)) ? 1 : 0; };
  const add = (g, m, cast) => { if (!g) return; const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = !!cast; o.matrixAutoUpdate = false; group.add(o); return o; };
  const gc = [0, 0, 0], BED = [[-6.6, -1.55, 0, 0], [-4.9, -.66, .129, 0], [-2.9, -.62, .28, .6], [-1.85, -.2, .36, 1], [1.85, -.2, .64, 1], [2.9, -.62, .72, .6], [4.9, -.66, .871, 0], [6.6, -1.55, 1, 0]];
  const bedCol = (k, q, col) => { if (q > 1 && q < 6) { col.push(1, 1, 1); return; } const o = BED[q][0]; groundColor(SX[k] + RX[k] * o, SY[k] + RY[k] * o, 0, 0, gc); const m = q === 0 || q === 7 ? .12 : .5; col.push(lin(lerp(gc[0], .53, m)), lin(lerp(gc[1], .47, m)), lin(lerp(gc[2], .37, m))); };
  const SLAB = [[-2.75, -.42, .083], [-2.75, -.2, .1], [2.75, -.2, .9], [2.75, -.42, .917]];
  const RL = [[-.07, -.172], [-.037, 0]], RT = [[-.037, 0], [.037, 0]], RR = [[.037, 0], [.07, -.172]], rust = [lin(.30), lin(.20), lin(.14)], steel = [lin(.80), lin(.82), lin(.86)];
  const RAILS = []; for (const off of [-.7175, .7175]) for (const pr of [RL, RT, RR]) { RAILS.push([off + pr[0][0], pr[0][1]], [off + pr[1][0], pr[1][1], 0, 1, 1]); }
  const DECK = [[-3.4, -.2], [-3.4, 1.0], [-3.12, 1.0], [-3.12, -.27], [3.12, -.27], [3.12, 1.0], [3.4, 1.0], [3.4, -.2], [3.4, -.75], [1.9, -2.8], [-1.9, -2.8], [-3.4, -.75], [-3.4, -.2]];
  /* en ciudad la plataforma se estrecha: balasto entre dos bordillos y un cerramiento a cada lado, abierto solo en los pasos a nivel y en las estaciones */
  const URB = new Uint8Array(NS), OPEN = new Uint8Array(NS);
  for (let k = 0; k < NS; k++) { if (kind(k) !== 0) continue; const lc = W.LC[clamp((SY[k] / 60) | 0, 0, W.ly - 1) * W.lx + clamp((SX[k] / 60) | 0, 0, W.lx - 1)]; URB[k] = lc === 2 || lc === 3 || nearRoad(SX[k], SY[k], 6, 12.5) ? 1 : 0; }
  for (let k = 1; k < NS - 1; k++) if (URB[k - 1] && URB[k + 1]) URB[k] = 1;
  const openAt = (s, r) => { for (let k = Math.max(0, Math.floor((s - r) / STEP)); k <= Math.min(NS - 1, Math.ceil((s + r) / STEP)); k++) OPEN[k] = 1; };
  for (const c of T.kept || []) openAt(c.s, c.hw + 5); for (const st of T.ST) openAt(st.s, 128);
  for (let k = 0; k < NS; k++) if (T.FOSO[SI[k]]) OPEN[k] = 1;   /* en el foso el cerramiento son sus muros (gfx/foso.js) */
  const BEDN = [[-3.1, -1.0, .262, 0], [-3.1, -.28, .264, 0], [-2.82, -.28, .286, 0], [-2.72, -.62, .294, .6], [-1.85, -.2, .36, 1], [1.85, -.2, .64, 1], [2.72, -.62, .706, .6], [2.82, -.28, .714, 0], [3.1, -.28, .736, 0], [3.1, -1.0, .738, 0]];
  const bedColN = (k, q, col) => { if (q > 2 && q < 7) col.push(1, 1, 1); else col.push(1.5, 1.47, 1.4); };
  const tFence = tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(58,84,70,.95)'; c.lineWidth = 2; for (let k = -h; k < w + h; k += 13) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h, h); c.moveTo(k, h); c.lineTo(k + h, 0); c.stroke(); } c.fillStyle = '#b4b1a6'; c.fillRect(0, 0, 24, h); c.fillStyle = '#3a5446'; c.fillRect(w - 7, 0, 7, h); c.fillRect(24, 0, w - 24, 7); });
  const mFence = new THREE.MeshStandardMaterial({ map: tFence, alphaTest: .35, side: THREE.DoubleSide, roughness: .7, metalness: .2, envMapIntensity: .3 });
  const SEG = 180;   /* tramos de 600 m, para que solo se dibuje lo que se ve */
  for (let k0 = 0; k0 < NS - 1; k0 += SEG) {
    const k1 = Math.min(NS - 1, k0 + SEG);
    add(strip(k0, k1, BED, k => kind(k) === 0 && !(URB[k] && URB[k + 1]), 2.4, false, bedCol), mBed);
    add(strip(k0, k1, BEDN, k => kind(k) === 0 && URB[k] && URB[k + 1], 2.4, false, bedColN), mBed);
    for (const o of [-3.4, 3.4]) add(strip(k0, k1, [[o, -.95, 0, 0], [o, 1.3, 1, 0]], k => kind(k) === 0 && URB[k] && URB[k + 1] && !OPEN[k] && !OPEN[k + 1], 2.5, false), mFence);
    add(strip(k0, k1, SLAB, k => kind(k) !== 0, 2.4, false), mSlab);
    /* carriles: cabeza brillante por arriba, alma y patín con óxido */
    { const g = strip(k0, k1, RAILS, () => true, 1, false, (k, q, col) => { const c = (q % 6 === 2 || q % 6 === 3) ? steel : rust; col.push(c[0], c[1], c[2]); }); if (g) { g.deleteAttribute('uv'); add(g, mRail); } }
    add(strip(k0, k1, DECK.map((p, q) => [p[0], p[1], (q % 2) * .5, 1, p[4]]), k => kind(k) === 1, 4, true), mConc, true);
    /* túnel: solera aparte (va con la vía en placa), hastiales y bóveda */
    add(strip(k0, k1, TUBE.map((p, q) => [p[0], p[1], q / (TUBE.length - 1), 0]), k => kind(k) === 2 && !T.FOSO[SI[k]], 4.8, false), mLining, true);   /* el cajón del foso tiene su propia sección */
    /* falso túnel: en los primeros 40 m tras cada boca, donde hay poca tierra encima, la bóveda lleva por fuera su cáscara de concreto */
    add(strip(k0, k1, TUBE.map((p, q) => [p[0] * 1.1, p[1] + (p[1] > 1 ? .45 : 0), q / (TUBE.length - 1) * 3, 0]).reverse(), k => kind(k) === 2 && !T.FOSO[SI[k]] && T.TUNS.some(r => SI[k] - r[0] < 9 || r[1] - SI[k] < 9), 4.8, false), mConc, true);
    add(strip(k0, k1, [[-4.25, -.2, 0, 0], [-2.75, -.2, .2, 0], [-2.75, -.42, .25, 0, 1], [2.75, -.42, .75, 0, 1], [2.75, -.2, .8, 0], [4.25, -.2, 1, 0]], k => kind(k) === 2, 4.8, true), mConc);
  }
  /* pilas de viaducto: fuste y cabecero */
  { const piers = [], clear = i => { const r = nearRoad(X[i], Y[i], 6, 9); return !r || r.d > r.hw + 2.4; };   /* ninguna pila en mitad de una calle */
    for (let i = 3; i < n - 3; i++) if (elev(i) && i % (GAP[i] > 35 ? 5 : 3) === 0 && GAP[i] > 4.2) { const j = clear(i) ? i : elev(i + 1) && clear(i + 1) ? i + 1 : elev(i - 1) && clear(i - 1) ? i - 1 : -1; if (j >= 0) piers.push(j); }
    const g = new THREE.BoxGeometry(1, 1, 1), im = new THREE.InstancedMesh(g, mConc, piers.length * 2), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), ps = new THREE.Vector3();
    piers.forEach((i, k) => { const zt = Z[i] + RAIL - 2.8, zg = gzRaw(X[i], Y[i]) - 2.5, h = Math.max(1, zt - zg); q.setFromAxisAngle(ax, -YAW[i]);
      ps.set(X[i], zg + h / 2, -Y[i]); sc.set(lerp(2.8, 4.2, clamp(h / 50, 0, 1)), h, lerp(1.4, 2.4, clamp(h / 50, 0, 1))); mt.compose(ps, q, sc); im.setMatrixAt(k * 2, mt); ps.set(X[i], zt - .5, -Y[i]); sc.set(5.0, 1.0, 2.2); mt.compose(ps, q, sc); im.setMatrixAt(k * 2 + 1, mt); });
    im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; group.add(im); }
  /* catenaria: postes cada 50 m con ménsula, hilo de contacto y sustentador con su flecha */
  { const posts = []; for (let i = 2; i < n - 2; i += 5) if (!TUN[i]) posts.push(i);
    const gp = new THREE.BoxGeometry(.2, 1, .2), ga = new THREE.BoxGeometry(1, .07, .07), ip = new THREE.InstancedMesh(gp, mSteel, posts.length), ia = new THREE.InstancedMesh(ga, mSteel, posts.length * 3), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), ps = new THREE.Vector3(), e = new THREE.Euler();
    posts.forEach((i, k) => { const sd = elev(i) ? 3.26 : 3.3, z = Z[i] + RAIL, zb = elev(i) ? z + .9 : z - 1.2, top = z + 7.6; side(i, sd, A); q.setFromAxisAngle(ax, -YAW[i]); ps.set(A[0], (zb + top) / 2, -A[1]); sc.set(1, top - zb, 1); mt.compose(ps, q, sc); ip.setMatrixAt(k, mt);
      side(i, sd / 2 - .1, B); ps.set(B[0], z + 6.9, -B[1]); sc.set(sd + .2, 1, 1); mt.compose(ps, q, sc); ia.setMatrixAt(k * 3, mt);
      e.set(0, -YAW[i], .34, 'YXZ'); q.setFromEuler(e); ps.set(B[0], z + 6.0, -B[1]); sc.set(sd * 1.04, .8, .8); mt.compose(ps, q, sc); ia.setMatrixAt(k * 3 + 1, mt);
      side(i, sd * .3, B); q.setFromAxisAngle(ax, -YAW[i]); ps.set(B[0], z + 5.42, -B[1]); sc.set(sd * .62, .7, .7); mt.compose(ps, q, sc); ia.setMatrixAt(k * 3 + 2, mt); });
    ip.castShadow = true; ip.frustumCulled = false; ia.frustumCulled = false; group.add(ip, ia);
    const wire = [], sag = t => 6.9 - .95 * (1 - (2 * t - 1) ** 2), Q = {}, cx = (s, h) => { at(s, Q); wire.push(Q.x, Q.z + h, -Q.y); };
    for (let k = 0; k < NS - 1; k++) { const s0 = k * STEP, s1 = Math.min(T.len - .01, s0 + STEP), i = SI[k];
      if (TUN[i]) { cx(s0, 5.3); cx(s1, 5.3); continue; }
      const t0 = (((s0 - 20) % 50) + 50) % 50 / 50, t1 = t0 + STEP / 50; cx(s0, 5.3); cx(s1, 5.3); cx(s0, sag(t0)); cx(s1, sag(Math.min(1, t1)));
      if (k % 3 === 0) { cx(s0, 5.3); cx(s0, sag(t0)); } }
    const gw = new THREE.BufferGeometry(); gw.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); const ln = hilos(gw, new THREE.LineBasicMaterial({ color: 0x23262c })); ln.frustumCulled = false; group.add(ln); }
  buildTunnels(group, mConc);
  buildStations(group, mConc, mSteel);
  G.scene.add(group); return group;
}
/* bocas de túnel (muro de frente con el hueco de la bóveda) y luminarias cada 20 m */
function buildTunnels(group, mConc) {
  const X = T.X, Y = T.Y, Z = T.Z, YAW = T.YAW, lamps = [];
  const sh = new THREE.Shape(); sh.moveTo(-11, -2.5); sh.lineTo(11, -2.5); sh.lineTo(11, 8.4); sh.lineTo(7, 9.9); sh.lineTo(-7, 9.9); sh.lineTo(-11, 8.4); sh.closePath();
  const hole = new THREE.Path(); TUBE.forEach((p, q) => (q ? hole.lineTo(p[0], p[1] + .02) : hole.moveTo(p[0], p[1] + .02))); hole.closePath(); sh.holes.push(hole);
  const gPortal = new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: false }), gCap = new THREE.BoxGeometry(15, .5, 2.0);
  { const uv = gPortal.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 4, uv.getY(k) / 4); }
  for (const r of T.TUNS) {
    if (r.foso) continue;   /* cajón bajo la calle: sin boca de ladera; sus dinteles y sus luces van con el foso */
    for (const [i, dir] of [[r[0], 1], [r[1], -1]]) {
      const m = new THREE.Mesh(gPortal, mConc); m.position.set(X[i], Z[i] + RAIL, -Y[i]); m.rotation.y = Math.PI - YAW[i] + (dir < 0 ? Math.PI : 0); m.translateZ(-.7); m.castShadow = true; m.receiveShadow = true; group.add(m);
      const c = new THREE.Mesh(gCap, mConc); c.position.set(X[i], Z[i] + RAIL + 10.1, -Y[i]); c.rotation.y = m.rotation.y; c.castShadow = true; group.add(c);
    }
    for (let i = r[0] + 1; i < r[1]; i += 2) for (const sd of [-3.9, 3.9]) { side(i, sd, A); lamps.push(A[0], Z[i] + RAIL + 4.05, -A[1], YAW[i]); }
  }
  const gl = new THREE.BoxGeometry(.2, .12, 1.8), ml = new THREE.MeshBasicMaterial({ color: 0xfff4d6, toneMapped: false }), im = new THREE.InstancedMesh(gl, ml, lamps.length / 4), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), ps = new THREE.Vector3();
  for (let k = 0; k < lamps.length / 4; k++) { q.setFromAxisAngle(ax, -lamps[k * 4 + 3]); ps.set(lamps[k * 4], lamps[k * 4 + 1], lamps[k * 4 + 2]); mt.compose(ps, q, one); im.setMatrixAt(k, mt); }
  im.frustumCulled = false; group.add(im); TRK.lamps = im;
}
/* estaciones: andén a la derecha con su borde táctil, marquesina sobre pilares, letreros a dos caras, bancas y edificio de viajeros */
function buildStations(root, mConc, mSteel) {
  let group = new THREE.Group();
  const X = T.X, Y = T.Y, Z = T.Z, YAW = T.YAW, n = T.n, PH = .62;
  const tPlat = tex(512, 256, (c, w, h) => { c.fillStyle = '#b9b5aa'; c.fillRect(0, 0, w, h); speckle(c, 0, 0, w, h, 1800, ['rgba(80,76,68,.14)', 'rgba(232,228,218,.2)'], 1, 5);
    c.strokeStyle = 'rgba(70,66,60,.35)'; c.lineWidth = 1.5; for (let x = 0; x <= w; x += w / 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += h / 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.fillStyle = '#f2f0e8'; c.fillRect(0, 0, w * .035, h); c.fillStyle = '#e8bf2e'; c.fillRect(w * .075, 0, w * .075, h); c.fillStyle = 'rgba(120,90,0,.35)'; for (let y = 4; y < h; y += 10) for (let x = w * .08; x < w * .145; x += 9) c.fillRect(x, y, 4, 4); });
  const mPlat = new THREE.MeshStandardMaterial({ map: tPlat, roughness: .8, envMapIntensity: .3 }), mRoof = new THREE.MeshStandardMaterial({ color: 0x3c4046, roughness: .45, metalness: .5 }), mFascia = new THREE.MeshStandardMaterial({ color: 0xb8173f, roughness: .45, metalness: .2 }), mWhite = new THREE.MeshStandardMaterial({ color: 0xe9eaec, roughness: .5, metalness: .3 }), mWood = new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: .7 });
  const mLamp = new THREE.MeshBasicMaterial({ color: 0xfff2d0 });
  /* andén de la estación de salida (estacion.js pone lo demás): asfalto, bordillo claro, línea blanca y banda podotáctil */
  const tPlat0 = tex(1024, 512, (c, w, h) => { const u = m => m / 5.72 * w; c.fillStyle = '#7d7f82'; c.fillRect(0, 0, w, h); speckle(c, 0, 0, w, h, 9000, ['rgba(28,28,30,.22)', 'rgba(150,150,150,.16)', 'rgba(96,92,86,.2)'], 1, 4);
    for (let k = 0; k < 7; k++) { c.fillStyle = `rgba(${k % 2 ? '30,30,32' : '120,118,112'},.10)`; c.beginPath(); c.ellipse(u(1.6) + Math.random() * u(3.6), Math.random() * h, 60 + Math.random() * 130, 30 + Math.random() * 70, Math.random() * 3, 0, 7); c.fill(); }
    c.fillStyle = '#cfccc3'; c.fillRect(0, 0, u(.34), h); speckle(c, 0, 0, u(.34), h, 500, ['rgba(90,86,80,.16)', 'rgba(250,248,240,.25)'], 1, 3); c.fillStyle = 'rgba(60,58,54,.5)'; for (let y = 0; y < h; y += h / 3) c.fillRect(0, y, u(.34), 2); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(u(.34), 0, 2, h);
    c.fillStyle = '#f1efe6'; c.fillRect(u(.44), 0, u(.1), h); c.fillStyle = '#e4e0d2'; c.fillRect(u(.86), 0, u(.42), h); c.fillStyle = 'rgba(120,112,92,.55)'; for (let y = 5; y < h; y += 11) for (let x = u(.88); x < u(1.27); x += 11) { c.beginPath(); c.arc(x + 3, y, 3.1, 0, 7); c.fill(); } c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(u(.86) - 2, 0, 2, h); c.fillRect(u(1.28), 0, 2, h);
    c.fillStyle = '#a9a69e'; c.fillRect(u(5.5), 0, u(.22), h); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(u(5.5) - 2, 0, 2, h); }), mPlat0 = new THREE.MeshStandardMaterial({ map: tPlat0, roughness: .85, envMapIntensity: .25 });
  const k2 = i => Math.round(i * 10 / STEP), stripI = (i0, i1, PR, m, cast, flat, vLen) => { const g = strip(k2(i0), k2(i1), PR, () => true, vLen || 3, flat); const o = new THREE.Mesh(g, m); o.castShadow = !!cast; o.receiveShadow = true; o.matrixAutoUpdate = false; group.add(o); };
  const gCol = new THREE.CylinderGeometry(.11, .11, 1, 10), gSeat = new THREE.BoxGeometry(1.8, .07, .5), gBack = new THREE.BoxGeometry(1.8, .45, .06), gLeg = new THREE.BoxGeometry(.06, .45, .45), gLamp = new THREE.BoxGeometry(1.2, .06, .16);
  const put = (g, m, x, y, z, yaw, sx, sy, sz, cast) => { const o = new THREE.Mesh(g, m); o.position.set(x, z, -y); o.rotation.y = -yaw; if (sx) o.scale.set(sx, sy, sz); o.castShadow = !!cast; o.receiveShadow = true; group.add(o); return o; };
  for (const st of T.ST) {
    const i0 = Math.max(1, st.i - 11), i1 = Math.min(n - 2, st.i + 11), a0 = Math.max(i0, st.i - 7), a1 = Math.min(i1, st.i + 7);
    const salida = st === T.ST[0];
    stripI(i0, i1, [[1.98, PH, 0, 0], [7.7, PH, 1, 0]], salida ? mPlat0 : mPlat, false, false, 3);
    stripI(i0, i1, [[1.98, -1.3, 0, 0], [1.98, PH, .5, 0, 1], [7.7, PH, .5, 0], [7.7, -1.8, 1, 0]], mConc, true, true, 4);
    if (salida) { root.add(mergeStatic(group)); group = new THREE.Group(); continue; }   /* la de salida se viste en estacion.js, al estilo de la SNCF */
    /* marquesina: losa fina inclinada hacia atrás con frente carmín */
    stripI(a0, a1, [[8.3, 4.2, 1, 0], [2.5, 4.62, 0, 0], [2.5, 4.8, 0, 0], [8.3, 4.38, 1, 0], [8.3, 4.2, 1, 0]], mRoof, true, true);
    stripI(a0, a1, [[2.46, 4.5, 0, 0], [2.46, 4.86, 1, 0]], mFascia, false, true);
    for (let i = a0; i <= a1; i++) { side(i, 6.9, A); const z = Z[i] + RAIL + PH; put(gCol, mWhite, A[0], A[1], z + 1.85, YAW[i], 1, 3.7, 1, true);
      side(i, 4.6, B); put(gLamp, mLamp, B[0], B[1], Z[i] + RAIL + 4.42, YAW[i] + Math.PI / 2);
      if ((i - a0) % 2 === 1) { const o = 7.15; side(i, o, A); const bx = (A[0] + T.X[i + 1] + Math.cos(YAW[i + 1]) * o) / 2, by = (A[1] + T.Y[i + 1] - Math.sin(YAW[i + 1]) * o) / 2, yw = YAW[i] + Math.PI / 2; put(gSeat, mWood, bx, by, z + .45, yw, 0, 0, 0, true); put(gBack, mWood, bx + Math.cos(YAW[i]) * .24, by - Math.sin(YAW[i]) * .24, z + .72, yw); for (const e of [-.8, .8]) put(gLeg, mSteel, bx + Math.sin(YAW[i]) * e, by + Math.cos(YAW[i]) * e, z + .22, yw); } }
    /* letreros a dos caras */
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d'), name = st.n.toUpperCase(); c.fillStyle = '#0f1d55'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#b8173f'; c.fillRect(0, 112, 512, 16); c.fillStyle = '#f7f3e8'; c.textAlign = 'center'; c.textBaseline = 'middle'; let fs = 70; do { c.font = '700 ' + fs + 'px "Barlow Condensed","Arial Narrow",sans-serif'; fs -= 4; } while (c.measureText(name).width > 470 && fs > 28); c.fillText(name, 256, 60);
    const tn = new THREE.CanvasTexture(cv); tn.colorSpace = THREE.SRGBColorSpace; tn.anisotropy = 8; const mSign = new THREE.MeshStandardMaterial({ map: tn, roughness: .5, emissive: 0xffffff, emissiveMap: tn, emissiveIntensity: .25 }), gSign = new THREE.PlaneGeometry(3.6, .9);
    for (const k of [-9, -4, 4, 9]) { const i = clamp(st.i + k, i0, i1); side(i, 5.0, A); const z = Z[i] + RAIL + PH + 2.75; for (const f of [0, Math.PI]) put(gSign, mSign, A[0], A[1], z, YAW[i] + Math.PI / 2 + f); if (Math.abs(k) > 7) put(gCol, mSteel, A[0], A[1], z - 1.6, YAW[i], .6, 2.3, .6, true); }
    /* edificio de viajeros: pabellón acristalado con alero */
    { const i = st.i, L = 34, D = 9, Hh = 5.6, yw = YAW[i]; side(i, 8.3 + D / 2, A); const zb = Z[i] + RAIL + PH - .1;
      const cvb = document.createElement('canvas'); cvb.width = 1024; cvb.height = 256; const b = cvb.getContext('2d'); b.fillStyle = '#e4e1d8'; b.fillRect(0, 0, 1024, 256); const gg = b.createLinearGradient(0, 40, 0, 230); gg.addColorStop(0, '#5f7f96'); gg.addColorStop(1, '#27394a'); b.fillStyle = gg; b.fillRect(24, 44, 976, 190);
      b.fillStyle = '#d9dcdf'; for (let x = 24; x <= 1000; x += 61) b.fillRect(x - 3, 44, 6, 190); b.fillRect(24, 120, 976, 5); b.fillStyle = '#b8173f'; b.fillRect(0, 0, 1024, 34); b.fillStyle = '#fff'; b.font = '700 26px "Barlow Condensed","Arial Narrow",sans-serif'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('ESTACIÓN ' + name, 512, 18);
      b.fillStyle = '#1b2530'; for (const x of [390, 512, 634]) b.fillRect(x - 40, 130, 80, 104);
      const tb = new THREE.CanvasTexture(cvb); tb.colorSpace = THREE.SRGBColorSpace; tb.anisotropy = 8; const mB = new THREE.MeshStandardMaterial({ map: tb, roughness: .35, metalness: .2, emissive: 0xffe2a0, emissiveMap: tb, emissiveIntensity: 0 }); mB.userData.night = .5; TRK.nightMats = (TRK.nightMats || []).concat(mB);
      const body = put(new THREE.BoxGeometry(L, Hh, D), [mWhite, mWhite, mRoof, mConc, mB, mB], A[0], A[1], zb + Hh / 2, yw + Math.PI / 2, 0, 0, 0, true); body.receiveShadow = true;
      put(new THREE.BoxGeometry(L + 2.4, .28, D + 3), mRoof, A[0], A[1], zb + Hh + .14, yw + Math.PI / 2, 0, 0, 0, true);
      /* explanada del edificio hasta el suelo */
      put(new THREE.BoxGeometry(L + 6, 3, D + 4), mConc, A[0], A[1], zb - 1.5 + .02, yw + Math.PI / 2, 0, 0, 0, false); }
    root.add(mergeStatic(group)); group = new THREE.Group();
  }
}
