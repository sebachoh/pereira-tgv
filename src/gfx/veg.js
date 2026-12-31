/* Vegetación del Eje Cafetero: bosque andino, guaduales, palmas de cera, cafetales con su sombrío, platanales,
   guayacanes en flor y los árboles del mapa. Cada árbol son dos planos cruzados con su silueta pintada;
   se siembran por celdas de 240 m alrededor del tren, según el uso del suelo. */
import * as THREE from 'three';
import { hileras, enFranja, fichaMapa, hayArbol } from './hileras.js';
import { elige } from './especies.js';
import { clamp, lerp, hash2, vnoise, smooth } from '../util.js';
import { W, gz, gzRaw, CHUNK, CELL, inPoly, nearRoad, M } from '../world.js';
import { nearest, RAIL } from '../track.js';
import { G } from './scene.js';
import { especie, tono, DENS } from './combia.js';

export const VEG = { rOk: 1150, extra: null, cells: new Map(), group: null, mat: null, dep: null, geo: null, R1: 1150, R2: 1420, uni: { uTime: { value: 0 } }, count: 0, a3: null, b3: null };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ───────── siluetas ───────── */
function sprites() {
  const S = 512, cv = document.createElement('canvas'); cv.width = S * 4; cv.height = S * 3; const c = cv.getContext('2d', { willReadFrequently: true }), R = rng(4711); let ox = 0, oy = 0;
  const cell = k => { ox = (k % 4) * S; oy = ((k / 4) | 0) * S; };
  const trunk = (x0, y0, x1, y1, w0, w1, col) => { c.fillStyle = col || '#5b4a3a'; c.beginPath(); c.moveTo(ox + x0 - w0, oy + y0); c.lineTo(ox + x1 - w1, oy + y1); c.lineTo(ox + x1 + w1, oy + y1); c.lineTo(ox + x0 + w0, oy + y0); c.fill(); c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(ox + x0 - w0, oy + y0); c.lineTo(ox + x1 - w1, oy + y1); c.lineTo(ox + x1 - w1 * .3, oy + y1); c.lineTo(ox + x0 - w0 * .3, oy + y0); c.fill(); };
  const branch = (x0, y0, x1, y1, w) => { c.strokeStyle = '#54453a'; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(ox + x0, oy + y0); c.quadraticCurveTo(ox + x0, oy + (y0 + y1) / 2, ox + x1, oy + y1); c.stroke(); };
  /* copa: racimos de hojas en tres pasadas (sombra, cuerpo, luz) dentro de unos lóbulos */
  const crown = (lobes, n, r0, r1, pal) => {
    const pts = []; for (let k = 0; k < n; k++) { const L = lobes[(R() * lobes.length) | 0], a = R() * 6.283, d = Math.sqrt(R()) * L[2]; pts.push([L[0] + Math.cos(a) * d, L[1] + Math.sin(a) * d * (L[3] || 1), r0 + R() * (r1 - r0)]); }
    pts.sort((a, b) => b[1] - a[1]);
    for (const [pass, dx, dy, sc] of [[0, 3, 5, 1.06], [1, 0, 0, .95], [2, -5, -7, .6]]) for (const p of pts) { c.fillStyle = pal[pass][(R() * pal[pass].length) | 0]; c.beginPath(); c.ellipse(ox + p[0] + dx, oy + p[1] + dy, p[2] * sc, p[2] * sc * (.75 + R() * .3), R() * 3, 0, 6.283); c.fill(); }
    for (let k = 0; k < n * 9; k++) { const p = pts[(R() * pts.length) | 0], a = R() * 6.283, d = R() * p[2]; c.fillStyle = R() < .55 ? pal[2][(R() * pal[2].length) | 0] : pal[0][(R() * pal[0].length) | 0]; c.globalAlpha = .55; c.beginPath(); c.ellipse(ox + p[0] + Math.cos(a) * d, oy + p[1] + Math.sin(a) * d - 3, 2 + R() * 4, 1.5 + R() * 3, R() * 3, 0, 6.283); c.fill(); } c.globalAlpha = 1;
  };
  const GREEN = [['#1f3d1c', '#24461f', '#1a3619', '#2b4a22'], ['#3c6b2c', '#44752f', '#356327', '#4b7a33', '#3f6f36'], ['#6f9a3d', '#84ab48', '#5f8f3a', '#93b552']];
  const DARK = [['#1f3f20', '#24482a', '#1b3a1c'], ['#34632e', '#3a6c33', '#2f5a2a', '#3f7436'], ['#5d8f3f', '#6b9a45', '#78a44a']];
  const SILV = [['#34502f', '#3c5836'], ['#6c8f62', '#7a9a6e', '#628658'], ['#a9c097', '#b8cba6', '#9ab488']];
  const YEL = [['#7a6a18', '#5b6a22'], ['#d8b21e', '#e6c02a', '#c9a418', '#6f8a30'], ['#f6dc4a', '#fbe76a', '#f0cf38']];
  /* 0 árbol frondoso de copa ancha */
  cell(0); trunk(256, 512, 256, 300, 15, 9); branch(256, 330, 170, 230, 9); branch(256, 320, 345, 220, 9); branch(256, 300, 256, 190, 8);
  crown([[256, 170, 150, .8], [150, 210, 95, .8], [362, 210, 95, .8], [256, 110, 105, .7], [200, 250, 70, .6], [315, 250, 70, .6]], 170, 16, 34, GREEN);
  /* 1 árbol alto de bosque: fuste largo y copa arriba */
  cell(1); trunk(256, 512, 252, 210, 12, 6, '#6a5a4c'); branch(253, 260, 190, 180, 6); branch(253, 240, 320, 165, 6);
  crown([[256, 120, 118, .8], [180, 165, 70, .8], [335, 160, 72, .8], [256, 60, 70, .7], [300, 215, 40, .7]], 130, 14, 28, DARK);
  /* 2 palma de cera: estípite altísimo y penacho */
  cell(2); trunk(256, 512, 258, 96, 6.5, 4, '#b9b3a2'); for (let y = 500; y > 110; y -= 15) { c.fillStyle = 'rgba(70,64,54,.3)'; c.fillRect(ox + 249, oy + y, 15, 2.2); }
  for (let k = 0; k < 15; k++) { const a = -Math.PI * (.05 + k / 14 * .9), len = 78 + R() * 26, ex = 258 + Math.cos(a) * len, ey = 96 + Math.sin(a) * len * .7 + (1 - Math.abs(Math.sin(a))) * 34; c.strokeStyle = k % 2 ? '#3e6b2e' : '#2c5425'; c.lineWidth = 3; c.beginPath(); c.moveTo(ox + 258, oy + 96); c.quadraticCurveTo(ox + 258 + Math.cos(a) * len * .5, oy + 96 + Math.sin(a) * len * .8, ox + ex, oy + ey); c.stroke();
    for (let t = .18; t < 1; t += .055) { const px = lerp(258, ex, t) + Math.cos(a) * 4, py = lerp(96, ey, t) + Math.sin(a) * len * .12 * Math.sin(t * 3.1), l = 15 * (1 - Math.abs(t - .5)); c.strokeStyle = R() < .5 ? '#4f8236' : '#33602a'; c.lineWidth = 2; c.beginPath(); c.moveTo(ox + px, oy + py); c.lineTo(ox + px - Math.sin(a) * 4, oy + py + l); c.stroke(); } }
  /* 3 guadual: cañas que se arquean, con plumeros */
  cell(3); for (let k = 0; k < 13; k++) { const x0 = 196 + R() * 120, lean = (R() - .5) * 320, top = 40 + R() * 130, cx1 = x0 + lean * .15, ex = x0 + lean; c.strokeStyle = k % 3 ? '#6f8f3c' : '#8aa348'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(ox + x0, oy + 512); c.quadraticCurveTo(ox + cx1, oy + 190, ox + ex, oy + top); c.stroke();
    for (let t = .42; t < 1; t += .028) { const q = 1 - t, px = q * q * x0 + 2 * q * t * cx1 + t * t * ex, py = q * q * 512 + 2 * q * t * 190 + t * t * top; c.fillStyle = ['#4f8a34', '#6da03f', '#3d7230', '#85b24a'][(R() * 4) | 0]; c.globalAlpha = .82; c.beginPath(); c.ellipse(ox + px + (R() - .5) * 38, oy + py + (R() - .3) * 26, 9 + R() * 12, 3 + R() * 4, R() * 3, 0, 6.283); c.fill(); } c.globalAlpha = 1; }
  /* 4 arbusto: cafeto, matorral, seto */
  cell(4); crown([[256, 390, 150, .62], [160, 430, 90, .6], [352, 430, 90, .6], [256, 320, 90, .6], [256, 462, 175, .26], [128, 462, 70, .6], [384, 462, 70, .6]], 210, 14, 28, DARK); for (let k = 0; k < 60; k++) { c.fillStyle = R() < .5 ? '#a8362c' : '#c9482f'; c.beginPath(); c.arc(ox + 120 + R() * 270, oy + 320 + R() * 150, 2.6, 0, 6.283); c.fill(); }
  /* 5 platanera: hojas grandes en penacho */
  cell(5); trunk(256, 512, 256, 300, 13, 9, '#7d8a4a'); for (let k = 0; k < 11; k++) { const a = -Math.PI * (.08 + k / 10 * .84), len = 150 + R() * 60, mx = 256 + Math.cos(a) * len * .5, my = 300 + Math.sin(a) * len * .75, ex = 256 + Math.cos(a) * len, ey = 300 + Math.sin(a) * len * .55 + (1 - Math.abs(Math.sin(a))) * 60;
    c.fillStyle = ['#3f7f32', '#4f9338', '#35702d', '#62a542'][k % 4]; c.beginPath(); c.moveTo(ox + 256, oy + 300); c.quadraticCurveTo(ox + mx - Math.sin(a) * 34, oy + my + Math.cos(a) * 34 - 20, ox + ex, oy + ey); c.quadraticCurveTo(ox + mx + Math.sin(a) * 30, oy + my - Math.cos(a) * 30 + 14, ox + 256, oy + 300); c.fill(); c.strokeStyle = 'rgba(190,220,120,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(ox + 256, oy + 300); c.quadraticCurveTo(ox + mx, oy + my, ox + ex, oy + ey); c.stroke(); }
  /* 6 guayacán amarillo en flor */
  cell(6); trunk(256, 512, 256, 310, 13, 8); branch(256, 340, 175, 240, 8); branch(256, 330, 340, 235, 8); branch(256, 310, 256, 200, 7);
  crown([[256, 180, 140, .8], [160, 220, 90, .8], [352, 220, 90, .8], [256, 120, 95, .7]], 150, 14, 30, YEL);
  /* 7 yarumo: copa abierta y plateada sobre ramas en candelabro */
  cell(7); trunk(256, 512, 256, 250, 10, 6, '#8d8676'); branch(256, 300, 150, 170, 7); branch(256, 290, 362, 160, 7); branch(256, 260, 250, 110, 6); branch(256, 330, 200, 250, 5); branch(256, 320, 320, 240, 5);
  crown([[150, 150, 70, .7], [362, 140, 72, .7], [250, 90, 70, .7], [200, 240, 45, .7], [320, 230, 45, .7]], 95, 16, 30, SILV);
  /* 8 conífera de pisos (araucaria, pino) */
  const cono = (r0, r1, y0, y1, n, P) => { for (const [pass, dx, dy] of [[0, 3, 4], [1, 0, 0], [2, -4, -4]]) for (let k = 0; k < n; k++) { const t = (k + R()) / n, y = lerp(y1, y0, t), w = lerp(r1, r0, Math.pow(1 - t, .85)), x = 256 + (R() * 2 - 1) * w * (pass === 2 ? .8 : 1); c.fillStyle = P[pass][(R() * P[pass].length) | 0]; c.beginPath(); c.ellipse(ox + x + dx, oy + y + dy, 8 + 20 * (1 - t) * (r0 / 150), 5 + 7 * (1 - t), (x - 256) * .0025, 0, 6.283); c.fill(); } };
  cell(8); trunk(256, 512, 256, 60, 8, 2, '#5a4a3b'); cono(165, 3, 30, 455, 330, DARK);
  /* 9 pino vela: columna cerrada */
  cell(9); trunk(256, 512, 256, 420, 8, 6); for (const [pass, sx] of [[0, 1], [1, .92], [2, .6]]) for (let k = 0; k < 420; k++) { const t = R(), y = 500 - t * 480, w = 205 * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + t * .88)), .55) * sx; c.fillStyle = DARK[pass][(R() * DARK[pass].length) | 0]; c.beginPath(); c.ellipse(ox + 256 + (R() * 2 - 1) * w, oy + y, 9 + R() * 14, 7 + R() * 9, 0, 0, 6.283); c.fill(); }
  /* 10 palma en macolla: cañas delgadas y frondas en arco desde abajo */
  cell(10); for (let k = 0; k < 7; k++) { const x1 = 256 + (k - 3) * 40, y1 = 300 - (k % 3) * 40; trunk(256 + (k - 3) * 12, 512, x1, y1, 5, 4, '#a3a552'); for (let i = 0; i < 8; i++) { const a = -Math.PI * (.04 + i / 7 * .92), l = 118 + R() * 46, ex = x1 + Math.cos(a) * l, ey = y1 + Math.sin(a) * l + 30; for (let t = .1; t < 1; t += .05) { const px = lerp(x1, ex, t), py = lerp(y1, ey, t) - Math.sin(t * 3.14) * 34, h = 34 * Math.sin(Math.PI * Math.pow(t, .7)); c.strokeStyle = ['#4f8a30', '#669e3c', '#3d7429', '#86b14a'][(R() * 4) | 0]; c.lineWidth = 4; c.beginPath(); c.moveTo(ox + px, oy + py); c.lineTo(ox + px + Math.cos(a) * h * .5, oy + py + h * .8); c.moveTo(ox + px, oy + py); c.lineTo(ox + px + Math.cos(a) * h * .7, oy + py - h * .5); c.stroke(); } } }
  /* 11 acacia amarilla: parasol con flor encima */
  cell(11); trunk(256, 512, 256, 330, 14, 9); branch(256, 380, 130, 230, 9); branch(256, 370, 385, 225, 9); branch(256, 340, 256, 190, 8); branch(256, 360, 195, 180, 6); branch(256, 360, 325, 175, 6);
  crown([[256, 130, 130, .6], [135, 190, 100, .55], [378, 185, 100, .55], [200, 105, 85, .6], [325, 105, 85, .6]], 170, 13, 26, GREEN); for (let k = 0; k < 170; k++) { const a = R() * 6.283, d = Math.sqrt(R()), x = 256 + Math.cos(a) * d * 205, y = 128 + Math.sin(a) * d * 80 + Math.abs(Math.cos(a) * d) * 45; c.fillStyle = ['#e8c02a', '#f3d23c', '#d5a81c'][(R() * 3) | 0]; c.globalAlpha = .9; c.beginPath(); c.ellipse(ox + x, oy + y, 3 + R() * 4, 5 + R() * 6, R() - .5, 0, 6.283); c.fill(); } c.globalAlpha = 1;
  /* el fondo transparente se rellena con el color medio de cada silueta: si no, de lejos los árboles se ennegrecen */
  const Wd = S * 4, Hd = S * 3, src = c.getImageData(0, 0, Wd, Hd).data, out = new Uint8Array(Wd * Hd * 4), avg = [];
  for (let k = 0; k < 12; k++) { const x0 = (k % 4) * S, y0 = ((k / 4) | 0) * S; let r = 0, g = 0, b = 0, n = 0; for (let y = y0; y < y0 + S; y += 3) for (let x = x0; x < x0 + S; x += 3) { const o = (y * Wd + x) * 4; if (src[o + 3] > 220) { r += src[o]; g += src[o + 1]; b += src[o + 2]; n++; } } avg.push([r / (n || 1), g / (n || 1), b / (n || 1)]); }
  for (let y = 0; y < Hd; y++) { const so = y * Wd * 4, d = (Hd - 1 - y) * Wd * 4, row = (y / S) | 0; for (let x = 0; x < Wd; x++) { const o = so + x * 4, q = d + x * 4, a = src[o + 3], av = avg[row * 4 + ((x / S) | 0)]; if (a < 48) { out[q] = av[0]; out[q + 1] = av[1]; out[q + 2] = av[2]; } else { out[q] = src[o]; out[q + 1] = src[o + 1]; out[q + 2] = src[o + 2]; } out[q + 3] = a; } }
  const t = new THREE.DataTexture(out, Wd, Hd, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}
/* dos planos cruzados de 1 × 1 con el pie en el origen */
function crossGeo() {
  const pos = [], uv = [], nor = [], idx = []; for (const a of [0, Math.PI / 2]) { const cx = Math.cos(a) * .5, cz = Math.sin(a) * .5, b = pos.length / 3; pos.push(-cx, 0, -cz, cx, 0, cz, cx, 1, cz, -cx, 1, -cz); uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (let k = 0; k < 4; k++) nor.push(0, 1, 0); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
export function initVeg() {
  const map = sprites(), patch = sh => { sh.uniforms.uTime = VEG.uni.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSp; uniform float uTime;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = vec2((uv.x + mod(aSp, 4.0)) * .25, (uv.y + 2.0 - floor(aSp / 4.0)) / 3.0);\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n { float ph = instanceMatrix[3].x * .37 + instanceMatrix[3].z * .23; transformed.x += sin(uTime * 1.1 + ph) * .012 * position.y * position.y; transformed.z += cos(uTime * .9 + ph * 1.3) * .010 * position.y * position.y; }\n#endif');
    /* cada plano se ve por las dos caras con la misma luz: sin esto, three da la vuelta a la normal en la cara de atrás y media arboleda sale en negro */
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n normal *= faceDirection;\n#endif'); };
  VEG.mat = new THREE.MeshLambertMaterial({ map, alphaTest: .3, side: THREE.DoubleSide, alphaToCoverage: true }); VEG.mat.onBeforeCompile = patch;
  VEG.dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .3 }); VEG.dep.onBeforeCompile = patch;
  VEG.geo = crossGeo(); VEG.group = new THREE.Group(); VEG.group.name = 'vegetacion'; G.scene.add(VEG.group);
}
/* ───────── siembra ───────── */
const SPORT = new Set([2, 3, 4, 7, 8]), tint = new THREE.Color(), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), sc = new THREE.Vector3();
function inZone(z, x, y) { const n = W.zN[z], o = W.zO[z] * 2, V = W.ZV; let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = V[o + i * 2], yi = V[o + i * 2 + 1], xj = V[o + j * 2], yj = V[o + j * 2 + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
let VIA = null;
function plant(ci) {
  if (VIA === null) { const p = M.viaducto && M.viaducto.p; VIA = p ? [Math.min(...p.map(q => q[0])) - 20, Math.min(...p.map(q => q[1])) - 20, Math.max(...p.map(q => q[0])) + 20, Math.max(...p.map(q => q[1])) + 20] : false; }
  const a = ci % W.gx, b = (ci / W.gx) | 0, out = [], zones = [];
  for (let db = -1; db <= 1; db++) for (let da = -1; da <= 1; da++) { const L = W.chunkZones.get((b + db) * W.gx + a + da); if (L) for (const z of L) if (SPORT.has(W.zT[z])) zones.push(z); }
  const free = (x, y, li, lj, urban, fila) => {   /* fila: un árbol de andén, que ya midió su calle (hileras.js) */
    const r = nearest(x, y, 9); if (r && !r.tun && r.z + RAIL - gzRaw(x, y) < 14) return false;
    if (W.noWild) for (const Q of W.noWild) { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; if (c) return false; }   /* parques modelados a mano: solo lo sembrado */
    if (W.noTree) for (const t of W.noTree) if (Math.abs(x - t[0]) < t[2] && Math.abs(y - t[1]) < t[2]) return false;
    if (W.sinMonte) for (const m of W.sinMonte) if (m.en(x, y)) return false;   /* lo construido en los conjuntos de bloques.js (UTP, Milán) */
    const rd = fila ? null : nearRoad(x, y, 6, 14); if (rd && rd.d < rd.hw + (urban ? 2.6 : 1.6)) return false;
    for (const z of zones) if (Math.abs(x - W.zCx[z]) < W.zR[z] && Math.abs(y - W.zCy[z]) < W.zR[z] && inZone(z, x, y)) return false;
    for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const lc = j * W.lx + i; for (let k = W.bStart[lc]; k < W.bStart[lc + 1]; k++) { const bb = W.bIdx[k], rr = W.bR[bb] + 1.5; if (Math.abs(x - W.bCx[bb]) < rr && Math.abs(y - W.bCy[bb]) < rr && (inPoly(bb, x, y) || Math.hypot(x - W.bCx[bb], y - W.bCy[bb]) < 2.5)) return false; } }
    return true;
  };
  /* junto a la vía, la copa se recorta para que no invada el gálibo ni tape la cabina; pegado a ella no se planta */
  /* un árbol puesto a mano (W.forceTree) puede traer su ancho (w), su tinte (c), un resalto sobre el relieve (dz: jardineras elevadas)
     y permiso para crecer junto al tablero del viaducto (via: las palmas de la isleta de la glorieta, isletas.js).
     Los del mapa y los de la ciudad (e3: 1, los de parques, calles y patios; 2, el monte que queda entre las casas) se ofrecen antes a
     arboles.js (VEG.a3): se los queda él —los dibuja en 3D de cerca y con su silueta de lejos— y aquí no se ponen. Al soltar la celda, VEG.b3 */
  const orilla = (i, j) => { for (let b = Math.max(0, j - 2); b <= Math.min(W.ly - 1, j + 2); b++) for (let a = Math.max(0, i - 2); a <= Math.min(W.lx - 1, i + 2); a++) { const l = W.LC[b * W.lx + a]; if (l >= 2 && l <= 4) return true; } return false; };   /* ¿hay ciudad a menos de dos cuadros de 60 m? */
  let campo = false;   /* en los potreros las matas también van en 3D de cerca (los cafetales lejos de la ciudad no: son miles) */
  const put = (x, y, sp, h, w, tr, tg, tb, ft, e3) => { if (!e3 && campo && sp === 4) e3 = 2; if (W.rioIn && W.rioIn(x, y, 3.4)) return;   /* nada crece dentro del cauce ni en la playa de cantos */
    if (W.open) for (const Q of W.open) { if (Q.bb && (x < Q.bb[0] || x > Q.bb[2] || y < Q.bb[1] || y > Q.bb[3])) continue; let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; if (c) return; }   /* explanadas despejadas (la Plaza de Bolívar) */
    if (!(ft && ft.via) && VIA && x > VIA[0] && x < VIA[2] && y > VIA[1] && y < VIA[3]) { const p = M.viaducto.p; for (let q = 1; q < p.length; q++) { const a = p[q - 1], b = p[q], sx = b[0] - a[0], sy = b[1] - a[1], t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / (sx * sx + sy * sy), 0, 1); if (Math.hypot(a[0] + sx * t - x, a[1] + sy * t - y) < 18) return; } }   /* nada crece atravesando el tablero del viaducto */
    if (W.tendido) { const hm = W.tendido(x, y, w / 2); if (h > hm) { if (hm < 3) return; w *= hm / h; h = hm; } }   /* bajo el MegaCable la copa no llega a las cabinas, ni crece dentro de sus estaciones */
    const nr = nearest(x, y, 20); if (nr && !nr.tun && nr.z + RAIL - gzRaw(x, y) < 14) { if (nr.d < 8.5) return; const mw = (nr.d - 4.6) * 2; if (w > mw) { h = Math.min(h, Math.max(4.5, h * mw / w + 2)); w = mw; } } const z = gz(x, y) - .12 + ((ft && ft.dz) || 0);
    if (e3 && VEG.a3 && VEG.a3(ci, x, y, z, sp, h, w, tr, tg, tb, ft, e3 === 2)) return; out.push(x, y, z, sp, h, w, tr, tg, tb); };
  /* árboles de andén, en hilera (hileras.js), y los sueltos de patios y parques, que no se amontonan */
  const sueltos = [], junto = (x, y, r) => { for (let k = sueltos.length - 2; k >= 0; k -= 2) if (Math.abs(sueltos[k] - x) < r && Math.abs(sueltos[k + 1] - y) < r) return true; return hayArbol(x, y, r) || !!(VEG.fijo && VEG.fijo(x, y, r)); };
  hileras(ci, (x, y) => !junto(x, y, 5.5) && free(x, y, clamp((x / CELL) | 0, 0, W.lx - 1), clamp((y / CELL) | 0, 0, W.ly - 1), true, true), (x, y, esp, h, alc) => { sueltos.push(x, y); put(x, y, 0, h, h, 1, 1, 1, { esp, alc }, 1); });
  for (let lj = b * 4; lj < b * 4 + 4 && lj < W.ly; lj++) for (let li = a * 4; li < a * 4 + 4 && li < W.lx; li++) {
    const lc = W.LC[lj * W.lx + li], x0 = li * CELL, y0 = lj * CELL, alt = gzRaw(x0 + 30, y0 + 30), slope = Math.hypot(gzRaw(x0 + 50, y0 + 30) - gzRaw(x0 + 10, y0 + 30), gzRaw(x0 + 30, y0 + 50) - gzRaw(x0 + 30, y0 + 10)) / 40;
    const M = W.cellPT[lj * W.lx + li]; if (M) for (let k = 0; k < M.length; k += 2) { const ft = W.forceTree && W.forceTree.get(Math.round(M[k] * 2) + '_' + Math.round(M[k + 1] * 2)); if (ft && ft.m3) continue;   /* árbol de verdad: lo pone arboles.js */
      if (!ft) { if (VEG.fijo && VEG.fijo(M[k], M[k + 1], 2.2)) continue; const fm = fichaMapa(M[k], M[k + 1], alt); put(M[k], M[k + 1], 0, fm.h, fm.copa || fm.h * 1.2, 1, 1, 1, fm, 1); continue; }   /* del mapa: con su especie y su talla (arbolesdata.js) */
      const r = hash2(M[k] * .13, M[k + 1] * .17), sp = ft ? ft.sp : r < .12 ? 6 : r < .2 ? 2 : r < .3 ? 7 : 0, h = ft ? ft.h : sp === 2 ? 13 + r * 30 : 6.5 + hash2(M[k] * .7, 3.3) * 5.5; const fc = ft && ft.c; put(M[k], M[k + 1], sp, h, ft && ft.w ? ft.w : sp === 2 ? h * .32 : h * (.9 + r * .3), fc ? fc[0] : .85 + r * .3, fc ? fc[1] : .9 + r * .2, fc ? fc[2] : .85, ft, 1); }
    /* ribera de los ríos con cauce (rios.js): guadua, monte y platanera a unos metros del agua */
    { const RV = W.rioVeg && W.rioVeg.get(lj * W.lx + li); if (RV) for (let k = 0; k < RV.length; k += 6) { const x = RV[k], y = RV[k + 1]; if (!free(x, y, li, lj, lc === 2 || lc === 3)) continue; const g1 = .82 + hash2(x * .51, y * .73) * .3; put(x, y, RV[k + 2], RV[k + 3], RV[k + 4], g1 * .96, g1, g1 * .9, null, RV[k + 5]); } }
    if (lc === 5) continue;
    let nb = 0; for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) nb += W.bStart[j * W.lx + i + 1] - W.bStart[j * W.lx + i]; const ciudad = nb >= 5;   /* hay casas alrededor */
    const wood = lc === 0 || lc === 6 ? clamp((slope - .3) * 1.7, 0, .7) : 0, step = lc === 1 ? 6.6 : lc === 6 ? 5 : lc === 4 ? 11 : lc === 0 ? 8.5 : 16, urban = lc === 2 || lc === 3;
    /* en la montaña de Combia y el Alto del Nudo manda la cobertura real (gfx/combia.js) */
    if (W.combia && (lc === 0 || lc === 1 || lc === 6) && W.combia.cob(x0 + 30, y0 + 30) >= 0) { const P = 7.4, i1 = Math.ceil((x0 + CELL) / P), j1 = Math.ceil((y0 + CELL) / P);
      for (let gy = Math.ceil(y0 / P); gy < j1; gy++) for (let gx = Math.ceil(x0 / P); gx < i1; gx++) { const hx = gx * P, hy = gy * P, x = hx + (hash2(hx * .913, hy * .277) - .5) * P, y = hy + (hash2(hx * .177, hy * .811) - .5) * P, u = W.combia.cob(x, y); if (u < 0 || hash2(hx * .371, hy * .529) > DENS[u] || !free(x, y, li, lj, false)) continue;
        const r1 = hash2(x * .51, y * .73), r2 = hash2(x * 1.31, y * .29), e = especie(u, r1, r2), g = tono(u, r2); put(x, y, e[0], e[1], e[2], g * (.84 + r1 * .16), g, g * (.92 + r1 * .2), null, ciudad ? 2 : 0); }
      continue; }
    for (let gy = 0; gy * step < CELL; gy++) for (let gx = 0; gx * step < CELL; gx++) {
      const hx = x0 + gx * step, hy = y0 + gy * step, r0 = hash2(hx * .371 + 11.1, hy * .529 + 3.7), patch = lc === 0 ? smooth(.5, .66, .5 + vnoise(hx / 120 + 7.7, hy / 120 + 2.2) * .9 + vnoise(hx / 37, hy / 37 + 5) * .4) : 0, dens = lc === 1 ? .9 : lc === 6 ? .52 : lc === 4 ? .5 : lc === 0 ? .07 + patch * .78 + wood * .9 : .3; if (r0 > dens) continue;
      const x = hx + hash2(hx * .913, hy * .277 + 1.9) * step, y = hy + hash2(hx * .177 + 9.3, hy * .811) * step, r1 = hash2(x * .51, y * .73), r2 = hash2(x * 1.31 + 4.1, y * .29 + 8.8); if (x >= x0 + CELL || y >= y0 + CELL) continue;
      if (!free(x, y, li, lj, urban)) continue;
      if (urban || lc === 4) { const parque = lc === 4 && !ciudad; if (enFranja(x, y) || junto(x, y, parque ? 5.5 : 4.5)) continue; const e = elige(parque || (lc === 4 && r2 < .8) ? 'parque' : 'patio', x, y, alt), hh = e[1]; sueltos.push(x, y); put(x, y, e[0] === 'matorral' ? 4 : 0, hh, hh * 1.2, 1, 1, 1, { esp: e[0] }, 1); continue; }   /* la ciudad: especies del inventario (especies.js) */
      campo = lc === 0 || (lc === 6 && (nb > 0 || orilla(li, lj)));
      let sp, h, w; const g1 = .8 + r2 * .35, tr = g1 * (.92 + r1 * .16), tg = g1, tb = g1 * (.86 + r1 * .2);
      if (lc === 1 || (lc === 0 && (wood > .2 || patch > .5) && r1 < .8)) { sp = r1 < .46 ? 1 : r1 < .74 ? 0 : r1 < .83 ? 7 : r1 < .9 ? 3 : alt > 1750 && r1 < .96 ? 2 : 4; h = sp === 1 ? 15 + r2 * 13 : sp === 0 ? 10 + r2 * 9 : sp === 7 ? 11 + r2 * 7 : sp === 3 ? 12 + r2 * 7 : sp === 2 ? 26 + r2 * 22 : 3 + r2 * 2.5; w = sp === 1 ? h * .66 : sp === 2 ? h * .3 : sp === 3 ? h * 1.05 : h * (.95 + r1 * .25); }
      else if (lc === 6) { if (r1 < .86) { sp = 4; h = 1.7 + r2 * 1.1; w = h * 1.55; } else if (r1 < .95) { sp = 5; h = 3.6 + r2 * 1.8; w = h * 1.1; } else { sp = r2 < .5 ? 0 : 7; h = 9 + r2 * 6; w = h; } }
      else if (lc === 0) { sp = r1 < .34 ? 0 : r1 < .5 ? 4 : r1 < .62 ? 3 : r1 < .72 ? 5 : r1 < .8 ? 7 : r1 < .87 ? 6 : alt > 1750 && r1 < .95 ? 2 : 1; h = sp === 0 ? 8 + r2 * 8 : sp === 4 ? 2.2 + r2 * 2 : sp === 3 ? 10 + r2 * 7 : sp === 5 ? 3.5 + r2 * 2 : sp === 7 ? 10 + r2 * 6 : sp === 6 ? 8 + r2 * 5 : sp === 2 ? 24 + r2 * 22 : 13 + r2 * 10; w = sp === 2 ? h * .3 : sp === 1 ? h * .66 : sp === 3 ? h * 1.05 : h * (.95 + r1 * .2); }
      else if (lc === 4) { sp = r1 < .5 ? 0 : r1 < .64 ? 6 : r1 < .78 ? 7 : r1 < .88 ? 2 : 4; h = sp === 2 ? 12 + r2 * 10 : sp === 4 ? 2 + r2 * 1.5 : 8 + r2 * 7; w = sp === 2 ? h * .34 : h * (.95 + r1 * .2); }
      else { sp = r1 < .5 ? 0 : r1 < .62 ? 6 : r1 < .74 ? 5 : r1 < .86 ? 4 : r1 < .93 ? 2 : 7; h = sp === 2 ? 9 + r2 * 8 : sp === 4 ? 1.8 + r2 * 1.6 : sp === 5 ? 3.2 + r2 * 1.6 : 5.5 + r2 * 5; w = sp === 2 ? h * .36 : h * (.9 + r1 * .2); }
      put(x, y, sp, h, w, tr, tg, tb, null, lc === 4 || urban ? 1 : ciudad ? 2 : 0);
    }
  }
  const n = out.length / 9; if (!n) return null;
  const im = new THREE.InstancedMesh(VEG.geo, VEG.mat, n), asp = new Float32Array(n);
  for (let k = 0; k < n; k++) { const o = k * 9; ps.set(out[o], out[o + 2], -out[o + 1]); q.setFromAxisAngle(ax, hash2(out[o] * .7, out[o + 1] * .3) * 3.14); sc.set(out[o + 5], out[o + 4], out[o + 5]); mt.compose(ps, q, sc); im.setMatrixAt(k, mt); asp[k] = out[o + 3]; tint.setRGB(Math.min(1, out[o + 6]), Math.min(1, out[o + 7]), Math.min(1, out[o + 8])); im.setColorAt(k, tint); }
  im.geometry = VEG.geo.clone(); im.geometry.setAttribute('aSp', new THREE.InstancedBufferAttribute(asp, 1)); im.customDepthMaterial = VEG.dep; im.castShadow = true; im.receiveShadow = false; im.matrixAutoUpdate = false; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); VEG.count += n; return im;
}
const dCell = (a, b, x, y) => Math.hypot(Math.max(a * CHUNK - x, 0, x - (a + 1) * CHUNK), Math.max(b * CHUNK - y, 0, y - (b + 1) * CHUNK));
export function updateVeg(x, y, ms) {
  VEG.uni.uTime.value = G.time;
  const R1 = VEG.R1, a0 = Math.max(0, Math.floor((x - R1) / CHUNK)), a1 = Math.min(W.gx - 1, Math.floor((x + R1) / CHUNK)), b0 = Math.max(0, Math.floor((y - R1) / CHUNK)), b1 = Math.min(W.gy - 1, Math.floor((y + R1) / CHUNK));
  let best = -1, bd = 1e9, pend = 0;
  for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const ci = b * W.gx + a; if (VEG.cells.has(ci)) continue; const d = dCell(a, b, x, y); if (d > R1) continue; pend++; if (d < bd) { bd = d; best = ci; } }
  for (const [ci, m] of VEG.cells) { if (dCell(ci % W.gx, (ci / W.gx) | 0, x, y) > VEG.R2) { if (m) { VEG.group.remove(m); VEG.count -= m.count; m.geometry.dispose(); m.dispose(); } VEG.cells.delete(ci); if (VEG.b3) VEG.b3(ci); } }
  const t1 = performance.now() + ms;
  while (best >= 0 && ms > 0) { const m = plant(best); VEG.cells.set(best, m); if (m) VEG.group.add(m); pend--; if (performance.now() > t1) break;
    best = -1; bd = 1e9; for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const ci = b * W.gx + a; if (VEG.cells.has(ci)) continue; const d = dCell(a, b, x, y); if (d <= R1 && d < bd) { bd = d; best = ci; } } }
  VEG.rOk = pend > 0 && best >= 0 ? Math.min(R1, dCell(best % W.gx, (best / W.gx) | 0, x, y)) : R1; if (VEG.extra) ms > 0 && VEG.extra(x, y, ms * .6);
  return pend;
}
