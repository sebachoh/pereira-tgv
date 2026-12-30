/* ───────── Combia y el Alto del Nudo: la montaña del noroccidente ─────────
   Desde Pereira se ve una cordillera corta detrás de Dosquebradas (Alto El Eraso, 2.138 m; Alto El Nudo, 2.167 m) y, al otro
   lado, las lomas de Combia. El mapa la traía como una loma lisa sin un árbol a más de 1,2 km, y en x = 0 se acababa: de ahí
   al occidente seguía el relieve de 300 m, pintado de un solo verde.
   Aquí, con los datos de tools/combia.py (combiadata.js y assets/combia.jpg):
   · el suelo de Combia, a 30 m, desde el borde del mapa hasta x = -10 200 (la cota entra en gzFar, world.js);
   · el color real del terreno, de Sentinel-2, sobre ese suelo, la ladera de Dosquebradas y el relieve lejano de alrededor;
   · el monte donde lo hay según ESA WorldCover: de lejos, manchas de copas que miran a la cámara y toman el color del satélite;
     de cerca, los árboles de veg.js (al oriente de x = 0 los siembra él, con esta misma cobertura; al occidente, este módulo);
   · las vías y las casas de OpenStreetMap, y las casas sueltas que solo ve el satélite.
   Aproximado: la especie y la talla de cada árbol, la altura y la fachada de las casas. */
import * as THREE from 'three';
import { clamp, lerp, smooth, hash2, vnoise } from '../util.js';
import { W, gz, gzRaw, CELL } from '../world.js';
import { G } from './scene.js';
import { VEG } from './veg.js';
import { COMBIA as D } from './combiadata.js';

export const COMB = { group: null, casas: 0, manchas: 0, tri: 0, cerca: 0, uni: { uSat: { value: null }, uMas: { value: null }, uSatOn: { value: 0 }, uCaja: { value: new THREE.Vector4(D.c[0], D.c[1], D.c[2] - D.c[0], D.c[3] - D.c[1]) }, uFoco: { value: new THREE.Vector3(0, 0, 0) } } };
const lin = v => Math.pow(clamp(v, 0, 1), 2.2), PX = 20, [MX, MY] = D.cn;
/* al sur mandan otros suelos: el de la avenida de Cerritos (hasta y = 3 960) y el del aeropuerto (hasta 4 560) */
const LIM = [[3960, -9680], [4560, -3680]];
const sur = x => (x < -9680 ? 3600 : x < -3680 ? 3960 : x < 0 ? 4560 : 4000);

/* ───────── máscara: dónde manda el satélite (rojo) y cuánto monte hay (verde), a 20 m ───────── */
export function prepCombia() {
  const C = W.combia; if (!C) return; const t0 = performance.now();
  let w = new Float32Array(MX * MY);
  for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) {
    const x = D.c[0] + (i + .5) * PX, y = D.c[1] + (j + .5) * PX; let v = smooth(0, 1500, x - D.c[0]) * smooth(0, 1500, D.c[2] - x) * smooth(0, 1500, D.c[3] - y) * smooth(20, 320, y - sur(x));
    if (v && x >= 0) { const lc = W.LC[clamp((y / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((x / CELL) | 0, 0, W.lx - 1)]; if (lc >= 2 && lc <= 5) v = 0; }
    w[j * MX + i] = v;
  }
  /* los sitios hechos a mano conservan su suelo */
  for (const p of W.pads || []) for (let j = Math.max(0, Math.floor((p.y0 - 40 - D.c[1]) / PX)); j <= Math.min(MY - 1, (p.y1 + 40 - D.c[1]) / PX); j++) for (let i = Math.max(0, Math.floor((p.x0 - 40 - D.c[0]) / PX)); i <= Math.min(MX - 1, (p.x1 + 40 - D.c[0]) / PX); i++) w[j * MX + i] = 0;
  for (let it = 0; it < 3; it++) { const o = w.slice(); for (let j = 1; j < MY - 1; j++) for (let i = 1; i < MX - 1; i++) { const k = j * MX + i; o[k] = (w[k] * 4 + (w[k - 1] + w[k + 1] + w[k - MX] + w[k + MX]) * 2 + w[k - MX - 1] + w[k - MX + 1] + w[k + MX - 1] + w[k + MX + 1]) / 16; } w = o; }
  C.peso = w;
  /* cobertura en un punto (0 pasto · 1 bosque · 2 cafetal, platanera y rastrojo · 3 construido · 4 suelo desnudo · 5 agua), o -1 fuera de la zona */
  C.cob = (x, y) => { const i = Math.floor((x - D.c[0]) / PX), j = Math.floor((y - D.c[1]) / PX); if (i < 0 || j < 0 || i >= MX || j >= MY) return -1; const k = j * MX + i; return (x < 0 ? w[k] > .5 || (y > sur(x) + 6 && x > D.x0) : w[k] > .5) ? C.U[k] : -1; };
  const t = new Uint8Array(MX * MY * 4); for (let k = 0; k < MX * MY; k++) { t[k * 4] = w[k] * 255; t[k * 4 + 1] = C.U[k] === 1 ? 255 : C.U[k] === 2 ? 170 : 0; t[k * 4 + 3] = 255; }
  const m = COMB.uni.uMas.value = new THREE.DataTexture(t, MX, MY, THREE.RGBAFormat); m.magFilter = THREE.LinearFilter; m.minFilter = THREE.LinearMipmapLinearFilter; m.generateMipmaps = true; m.needsUpdate = true;
  const s = COMB.uni.uSat.value = new THREE.TextureLoader().load(new URL('../../assets/combia.jpg', import.meta.url).href, () => { COMB.uni.uSatOn.value = 1; }, undefined, () => console.warn('Combia: no cargó la foto de satélite; queda el color del mapa'));
  s.colorSpace = THREE.SRGBColorSpace; s.anisotropy = 8; COMB.ms = performance.now() - t0;
}
/* pone el color del satélite en un material de suelo. mundo: nombre de la posición en la escena (vWp, si el material ya la trae); grano: factor de textura */
export function satPatch(mat, propia) {
  if (!W.combia) return; const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r); Object.assign(sh.uniforms, { uSat: COMB.uni.uSat, uMas: COMB.uni.uMas, uSatOn: COMB.uni.uSatOn, uCaja: COMB.uni.uCaja });
    if (propia) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uSat, uMas; uniform float uSatOn; uniform vec4 uCaja;' + (propia ? ' varying vec3 vWp;' : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 su = (vec2(vWp.x, -vWp.z) - uCaja.xy) / uCaja.zw;
    if (uSatOn > .5 && su.x > 0.0 && su.y > 0.0 && su.x < 1.0 && su.y < 1.0) { vec2 mk = texture2D(uMas, su).rg; vec3 sc = texture2D(uSat, su).rgb;${propia ? '' : `
      /* bajo el monte el suelo va en sombra, con el moteado de las copas; en el pasto, solo el grano fino del terreno */
      vec2 q = vWp.xz; float cp = texture2D(uDet, q / 173.0).b, gr = texture2D(uDet, q / 43.0).g; sc *= mix(.86 + gr * .28, .42 + cp * .78, mk.g);`}
      ${propia ? '' : '/* a ras de suelo, 10 m por píxel se ven borrosos: ahí entra también el verde del mapa */ mk.r *= mix(.5, 1.0, smoothstep(80.0, 900.0, length(vViewPosition)));'}
      diffuseColor.rgb = mix(diffuseColor.rgb, sc, mk.r); } }`);
  };
  mat.customProgramCacheKey = () => pk + '|combia' + (propia ? 1 : 0);
}

/* ───────── el suelo de Combia, entre el borde del mapa y x = -10 200 ───────── */
const USO = [[88, 124, 58], [38, 80, 44], [66, 104, 50], [118, 120, 100], [128, 118, 84], [90, 120, 110]];
export function sueloCombia(group, mat) {
  const C = W.combia; if (!C) return; const NQ = 32, PS = 30, { x0, y0, nx, ny, H } = C, bloques = C.bloques = [];
  const h = (i, j) => (i >= nx ? W.H[clamp(Math.round((y0 + j * PS) / PS), 0, W.ny - 1) * W.nx + i - nx + 1] : H[clamp(j, 0, ny - 1) * nx + Math.max(i, 0)]);
  const U = (x, y) => C.U[clamp(Math.floor((y - D.c[1]) / PX), 0, MY - 1) * MX + clamp(Math.floor((x - D.c[0]) / PX), 0, MX - 1)];
  for (let b = 0; b < ny - 1; b += NQ) for (let a = 0; a < nx - 1; a += NQ) {
    const a1 = Math.min(nx - 1, a + NQ), b1 = Math.min(ny - 1, b + NQ), par = []; let zmin = 1e9, zmax = -1e9, hay = false;
    for (const st of [1, 2]) {
      const pos = [], nor = [], co = [], idx = [], id = new Map();
      const v = (x, y) => { const key = x * 100000 + y; let k = id.get(key); if (k !== undefined) return k; k = pos.length / 3; id.set(key, k); const i = Math.floor((x - x0) / PS + 1e-6), j = Math.round((y - y0) / PS), z = C.z(x, y), dx = (h(i + 1, j) - h(i - 1, j)) / (2 * PS), dy = (h(i, j + 1) - h(i, j - 1)) / (2 * PS), l = Math.hypot(dx, dy, 1), n = vnoise(x / 420, y / 420) * 34 + vnoise(x / 130 + 40, y / 130) * 18, c = USO[U(x, y)];
        pos.push(x, z, -y); nor.push(-dx / l, 1 / l, dy / l); co.push(lin((c[0] + n * .8) / 255), lin((c[1] + n) / 255), lin((c[2] + n * .5) / 255)); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); return k; };
      const falda = (p, q) => { const o = pos.length / 3; for (const k of [p, q]) { pos.push(pos[k * 3], pos[k * 3 + 1] - 60, pos[k * 3 + 2]); nor.push(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]); co.push(co[k * 3], co[k * 3 + 1], co[k * 3 + 2]); } idx.push(p, o, o + 1, p, o + 1, q, p, o + 1, o, p, q, o + 1); };
      for (let j = b; j < b1; j += st) for (let i = a; i < a1; i += st) {
        const xa = x0 + i * PS, ya = y0 + j * PS, yb = y0 + Math.min(b1, j + st) * PS; let xb = x0 + Math.min(a1, i + st) * PS; for (const [y, x] of LIM) if (ya < y) xb = Math.min(xb, x); if (xb <= xa) continue;
        const p = v(xa, ya), q = v(xb, ya), r = v(xb, yb), s = v(xa, yb); idx.push(p, q, r, p, r, s); hay = true;
        if (i === a) falda(p, s); if (xb === x0 + a1 * PS || xb % PS) falda(q, r); if (j === b || ya === sur((xa + xb) / 2)) falda(p, q); if (yb === y0 + b1 * PS) falda(s, r);
      }
      if (!idx.length) break;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(co, 3)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.visible = st === 1; group.add(m); par.push(m); if (st === 1) COMB.tri += idx.length / 3;
    }
    if (hay && par.length === 2) bloques.push({ x: x0 + (a + a1) * PS / 2, y: y0 + (b + b1) * PS / 2, hi: par[0], lo: par[1] });
  }
}
/* el relieve de 300 m pierde los triángulos que tapa ese suelo; los nudos que cruzan el borde bajan un poco para no asomar */
export function hueco(far) {
  const C = W.combia; if (!C) return; const g = far.geometry, p = g.attributes.position, ix = g.index.array, out = [], X1 = 560, Y1 = C.y0 + (C.ny - 1) * 30, en = q => { const x = p.getX(q), y = -p.getZ(q); return x > C.x0 && x < X1 && y > C.y0 && y < Y1; };
  for (let k = 0; k < ix.length; k += 3) if (!(en(ix[k]) && en(ix[k + 1]) && en(ix[k + 2]))) out.push(ix[k], ix[k + 1], ix[k + 2]);
  for (let k = 0; k < p.count; k++) if (en(k)) p.setY(k, p.getY(k) - 25); g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); p.needsUpdate = true;
}

/* ───────── monte de lejos ───────── */
/* una mancha de copas en grises: el color lo pone el satélite */
function texMancha() {
  const w = 256, h = 192, cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h; const c = cv.getContext('2d', { willReadFrequently: true }); let s = 77; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let m = 0; m < 2; m++) { c.save(); c.beginPath(); c.rect(m * w, 0, w, h); c.clip();
    const L = []; for (let k = 0; k < 13; k++) { const u = (k + .5) / 13, a = Math.sin(u * Math.PI); L.push([m * w + 26 + u * (w - 52), h - 30 - a * (55 + R() * 48) * (m ? .9 : 1) + R() * 26, 24 + R() * 17]); } for (let k = 0; k < 9; k++) L.push([m * w + 36 + R() * (w - 72), h - 26 - R() * 30, 24 + R() * 12]);
    L.sort((a, b) => a[1] - b[1]);
    for (const [x, y, r] of L) { for (let k = 0; k < 85; k++) { const a = R() * 6.283, d = Math.sqrt(R()) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .85, luz = clamp(.46 - (py - y) / r * .24 - (px - x) / r * .05 + (R() - .5) * .16, .14, .92) * 255 | 0; c.fillStyle = `rgb(${luz},${luz},${luz})`; c.beginPath(); c.ellipse(px, py, 3 + R() * 5, 2.5 + R() * 4, R() * 3, 0, 6.283); c.fill(); } }
    c.restore(); }
  const src = c.getImageData(0, 0, w * 2, h).data, out = new Uint8Array(w * 2 * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w * 2; x++) { const o = (y * w * 2 + x) * 4, q = ((h - 1 - y) * w * 2 + x) * 4, a = src[o + 3]; out[q] = out[q + 1] = out[q + 2] = a < 40 ? 105 : src[o]; out[q + 3] = a; }
  const t = new THREE.DataTexture(out, w * 2, h, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
let OCU = null;   /* vías y casas de Combia, a 10 m: ahí no crece nada */
const ocupado = (x, y) => { const i = Math.floor((x - D.x0) / 10), j = Math.floor((y - D.y0) / 10); return i >= 0 && j >= 0 && i < 1020 && j < 960 && OCU[j * 1020 + i] === 1; };
function marca() {
  OCU = new Uint8Array(1020 * 960); const pon = (x, y, r) => { for (let j = Math.floor((y - r - D.y0) / 10); j <= Math.floor((y + r - D.y0) / 10); j++) for (let i = Math.floor((x - r - D.x0) / 10); i <= Math.floor((x + r - D.x0) / 10); i++) if (i >= 0 && j >= 0 && i < 1020 && j < 960) OCU[j * 1020 + i] = 1; };
  for (const c of D.casas) pon(c[0], c[1], c[2] / 2 + 1);
  for (const v of D.vias) for (let k = 5; k < v.length - 3; k += 2) { const ax = v[k] / 10, ay = v[k + 1] / 10, bx = v[k + 2] / 10, by = v[k + 3] / 10, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 6)); for (let q = 0; q <= n; q++) pon(lerp(ax, bx, q / n), lerp(ay, by, q / n), v[0] > 5 ? 2.5 : 4.5); }
}
function monteLejos(root) {
  const C = W.combia, BL = 2400, PASO = 19, nubes = new Map();
  for (let j = 0; j < (D.c[3] - D.c[1]) / PASO; j++) for (let i = 0; i < (D.c[2] - D.c[0]) / PASO; i++) {
    const x = D.c[0] + (i + hash2(i * 1.7, j * .9)) * PASO, y = D.c[1] + (j + hash2(i * .6, j * 2.3)) * PASO; if (x < D.x0 + 40 || y > D.y0 + (D.ny - 1) * 30 - 40) continue; const u = C.cob(x, y), r = hash2(i * 3.3 + 1, j * 1.9); if (u < 0 || r > (u === 1 ? .97 : u === 2 ? .62 : u === 0 ? .045 : .02)) continue;
    if (x < 0 ? ocupado(x, y) : W.sinMonte && W.sinMonte.some(m => m.en(x, y))) continue;
    const key = Math.floor(x / BL) + '_' + Math.floor(y / BL), t = hash2(i * 7.1, j * 5.3); (nubes.get(key) || nubes.set(key, []).get(key)).push(x, gzRaw(x, y), -y, u === 1 ? 21 + t * 9 : u === 2 ? 11 + t * 7 : 9 + t * 5, hash2(i * .31, j * 4.7));
  }
  const mat = new THREE.MeshLambertMaterial({ map: texMancha(), alphaTest: .42 }); COMB.uni.uLuz = { value: 1 };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, COMB.uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 aPos; attribute vec2 aDat; uniform vec3 uFoco; uniform vec4 uCaja; uniform sampler2D uSat; uniform float uSatOn; varying vec3 vTono;`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((uv.x + step(.5, fract(aDat.y * 7.0))) * .5, uv.y);')
      .replace('#include <beginnormal_vertex>', `
  float dc = distance(cameraPosition, aPos); vec3 hc = normalize(cameraPosition - aPos), de = normalize(cross(vec3(0.0, 1.0, 0.0), hc) + vec3(1e-5, 0.0, 0.0)), ar = cross(hc, de);
  vec3 objectNormal = normalize(de * (uv.x - .5) * 1.2 + ar * (uv.y - .4) * .9 + hc * .3 + vec3(0.0, .8, 0.0));`)
      .replace('#include <begin_vertex>', `
  /* de lejos, menos manchas y más anchas; cerca del punto de interés ya están los árboles */
  float lj = smoothstep(2200.0, 6500.0, dc), tam = aDat.x * (1.0 + .85 * lj) * step(aDat.y, mix(1.0, .3, lj)) * smoothstep(uFoco.z - 40.0, uFoco.z + 30.0, distance(aPos.xz, uFoco.xy));
  vec3 transformed = aPos + de * (uv.x - .5) * tam + mix(vec3(0.0, 1.0, 0.0), ar, smoothstep(.15, .75, hc.y)) * (uv.y - .2) * tam * .66;
  vTono = uSatOn > .5 ? textureLod(uSat, (vec2(aPos.x, -aPos.z) - uCaja.xy) / uCaja.zw, 1.0).rgb : vec3(.05, .13, .04); vTono *= .88 + .3 * fract(aDat.y * 31.0);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTono;').replace('#include <map_fragment>', '{ vec4 tx = texture2D(map, vMapUv); diffuseColor.a *= tx.a; diffuseColor.rgb = vTono * (.35 + tx.r * 1.75); }');
  };
  const quad = new THREE.PlaneGeometry(1, 1);
  for (const [key, L] of nubes) {
    const n = L.length / 5, a = new Float32Array(n * 3), b = new Float32Array(n * 2), g = new THREE.InstancedBufferGeometry(), [ka, kb] = key.split('_').map(Number); let z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < n; k++) { a[k * 3] = L[k * 5]; a[k * 3 + 1] = L[k * 5 + 1]; a[k * 3 + 2] = L[k * 5 + 2]; b[k * 2] = L[k * 5 + 3]; b[k * 2 + 1] = L[k * 5 + 4]; z0 = Math.min(z0, a[k * 3 + 1]); z1 = Math.max(z1, a[k * 3 + 1]); }
    g.setIndex(quad.index); g.setAttribute('position', quad.attributes.position); g.setAttribute('normal', quad.attributes.normal); g.setAttribute('uv', quad.attributes.uv); g.setAttribute('aPos', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('aDat', new THREE.InstancedBufferAttribute(b, 2)); g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3((ka + .5) * BL, (z0 + z1) / 2, -(kb + .5) * BL), Math.hypot(BL * .71, (z1 - z0) / 2) + 30);
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.name = 'monte-lejos'; root.add(m); COMB.manchas += n;
  }
}

/* ───────── monte de cerca, al occidente de x = 0 (al oriente lo siembra veg.js) ───────── */
const CH = 240, celdas = new Map(), mt = new THREE.Matrix4(), q4 = new THREE.Quaternion(), EY = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), es = new THREE.Vector3(), tin = new THREE.Color();
/* especie y talla según la cobertura: bosque, cafetal con platanera y sombrío, o árbol suelto en el pasto. La usa también veg.js */
export function especie(u, r1, r2, alt) {
  let sp, h; if (u === 1) { sp = r1 < .52 ? 1 : r1 < .84 ? 0 : r1 < .865 ? 7 : r1 < .95 ? 3 : 4; h = [10 + r2 * 9, 14 + r2 * 12, 0, 12 + r2 * 7, 3 + r2 * 2.5, 0, 0, 11 + r2 * 7][sp]; }
  else if (u === 2) { sp = r1 < .46 ? 4 : r1 < .7 ? 5 : r1 < .8 ? 3 : r1 < .98 ? 0 : 7; h = [8 + r2 * 6, 0, 0, 10 + r2 * 6, 1.8 + r2 * 1.4, 3.4 + r2 * 2, 0, 9 + r2 * 5][sp]; }
  else { sp = r1 < .62 ? 0 : r1 < .8 ? 4 : r1 < .93 ? 3 : 6; h = [8 + r2 * 8, 0, 0, 10 + r2 * 6, 2 + r2 * 2, 0, 7 + r2 * 4][sp]; }
  return [sp, h, sp === 1 ? h * .66 : sp === 3 ? h * 1.05 : sp === 4 ? h * 1.5 : h * (.95 + r1 * .2)];
}
/* el verde de cada árbol, a juego con el que trae el satélite de lejos: el bosque, más oscuro que el cafetal */
export const tono = (u, r) => (u === 1 ? .56 : u === 2 ? .68 : .74) + r * .24;
export const DENS = [.035, .92, .62, .03, .02, 0];   /* fracción de puntos con árbol, por cobertura, en una cuadrícula de 7,4 m */
function siembra(a, b) {
  const C = W.combia, T = [], P = 7.4, n = Math.ceil(CH / P);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const hx = a * CH + i * P, hy = b * CH + j * P, x = hx + hash2(hx * .913, hy * .277) * P, y = hy + hash2(hx * .177, hy * .811) * P; if (x > -3) continue; const u = C.cob(x, y); if (u < 0 || hash2(hx * .371, hy * .529) > DENS[u] || ocupado(x, y) || y < sur(x) + 8) continue;
    const r1 = hash2(x * .51, y * .73), r2 = hash2(x * 1.31, y * .29), e = especie(u, r1, r2), g = tono(u, r2); T.push(x, y, e[0], e[1], e[2], g * (.84 + r1 * .16), g, g * (.92 + r1 * .2)); }
  const N = T.length / 8; if (!N) return null; const im = new THREE.InstancedMesh(VEG.geo.clone(), VEG.mat, N), sp = new Float32Array(N);
  for (let k = 0; k < N; k++) { const o = k * 8; ps.set(T[o], gz(T[o], T[o + 1]) - .15, -T[o + 1]); q4.setFromAxisAngle(EY, hash2(T[o] * .7, T[o + 1] * .3) * 3.14); es.set(T[o + 4], T[o + 3], T[o + 4]); im.setMatrixAt(k, mt.compose(ps, q4, es)); sp[k] = T[o + 2]; im.setColorAt(k, tin.setRGB(Math.min(1, T[o + 5]), Math.min(1, T[o + 6]), Math.min(1, T[o + 7]))); }
  im.geometry.setAttribute('aSp', new THREE.InstancedBufferAttribute(sp, 1)); im.customDepthMaterial = VEG.dep; im.castShadow = true; im.matrixAutoUpdate = false; im.computeBoundingSphere(); COMB.cerca += N; return im;
}
/* sigue al punto de interés, como updateVeg (que la llama): siembra lo cercano y dice hasta dónde hay ya árboles de verdad */
export function updateCombia(x, y, ms) {
  const C = W.combia; if (!C || !COMB.group) return; const R1 = VEG.R1, dC = (a, b) => Math.hypot(Math.max(a * CH - x, 0, x - (a + 1) * CH), Math.max(b * CH - y, 0, y - (b + 1) * CH)); let r = VEG.rOk;
  if (x < R1) { const t1 = performance.now() + ms;
    for (;;) { let best = null, bd = R1; for (let b = Math.max(15, Math.floor((y - R1) / CH)); b <= Math.min(54, Math.floor((y + R1) / CH)); b++) for (let a = Math.max(-43, Math.floor((x - R1) / CH)); a <= Math.min(-1, Math.floor((x + R1) / CH)); a++) { if (celdas.has(a + '_' + b)) continue; const d = dC(a, b); if (d < bd) { bd = d; best = [a, b]; } }
      if (!best) break; if (performance.now() > t1) { r = Math.min(r, bd); break; } const m = siembra(best[0], best[1]); celdas.set(best[0] + '_' + best[1], m); if (m) COMB.group.add(m); } }
  for (const [k, m] of celdas) { const [a, b] = k.split('_').map(Number); if (dC(a, b) > VEG.R2) { if (m) { COMB.group.remove(m); COMB.cerca -= m.count; m.geometry.dispose(); m.dispose(); } celdas.delete(k); } }
  COMB.uni.uFoco.value.set(x, -y, r);
  const c = G.camera.position; for (const f of C.bloques) { const cer = Math.hypot(f.x - c.x, f.y + c.z) < 7600; if (f.hi.visible !== cer) { f.hi.visible = cer; f.lo.visible = !cer; } }
}

/* ───────── vías, casas y montaje ───────── */
export function buildCombia(tiendeVias, levantaCasas, Obra) {
  const C = W.combia; if (!C) return; const t0 = performance.now(), root = new THREE.Group(); root.name = 'combia'; marca();
  tiendeVias(root, D.vias, gz, { nombre: '-combia' });
  const casas = new THREE.Group(), T = new Map(); casas.name = 'combia-casas';
  D.casas.forEach((c, k) => { const r = hash2(k * .73, 4.1), h = c[2] * c[3] > 500 ? 60 : r < .66 ? 32 : r < .95 ? 60 : 92, ux = Math.cos(c[4]), uy = Math.sin(c[4]), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c[0] + ux * a * c[2] / 2 - uy * b * c[3] / 2, c[1] + uy * a * c[2] / 2 + ux * b * c[3] / 2]), o = [h, P[0][0] * 10, P[0][1] * 10];
    for (let q = 1; q < 4; q++) o.push((P[q][0] - P[q - 1][0]) * 10, (P[q][1] - P[q - 1][1]) * 10); const key = Math.floor(c[0] / 1500) + '_' + Math.floor(c[1] / 1500); (T.get(key) || T.set(key, []).get(key)).push(o); });
  for (const [k, L] of T) { const O = new Obra('casas-combia-' + k); COMB.casas += levantaCasas(O, L); const g = O.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 4200; }); COMB.tri += O.tri; casas.add(g); }
  monteLejos(root); G.scene.add(root, casas); COMB.group = root; COMB.casasG = casas; VEG.extra = updateCombia; COMB.ms += performance.now() - t0;
}
