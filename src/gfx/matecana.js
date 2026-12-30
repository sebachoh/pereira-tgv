/* Aeropuerto Internacional Matecaña (SKPE / PEI) y su entorno: el anexo occidental del mapa.
   El aeropuerto queda fuera del mapa del juego, entre 1,1 y 3,1 km al occidente de su borde, sobre la mesa que separa el
   cañón del río Otún (al norte) de la avenida 30 de Agosto (al sur). Allí el juego solo tenía el relieve lejano, de 300 m
   de malla. Este módulo le pone suelo propio de 10 m (x de -3 680 a 0, y de 2 460 a 4 560), lo cose al borde del mapa y al
   relieve lejano, y dibuja encima lo que hay: calles, casas, bosque, el río y —en matecanaaero.js— el aeropuerto.

   De dónde sale cada cosa (tools/matecana.py lo junta en matecanadata.js):
   · el suelo: relieve de Terrain Tiles corregido con los puntos con cota de la cartografía 1:1.000 del IGAC (vías, bordes
     de vía, cercas, drenajes y zonas duras). Sobre la pista sale a 1 324 m en el umbral 08 y a 1 347 m en el 26, como en el
     IGAC (la ficha del aeropuerto da 1 346 m);
   · calles, casas, cercas, ríos, bosques y usos del suelo: OpenStreetMap; la altura de las casas, la de su cubierta en el IGAC.
   Aproximado: el relieve donde el IGAC no tiene puntos (potreros y cañón, con el modelo de 30 m), la franja de 220 m en que
   el anexo se acomoda al borde del mapa (los dos relieves difieren hasta en 20 m), el estilo y el color de cada casa, el
   ancho de las calles (por su clase) y el arbolado del bosque (sembrado al azar donde el mapa dice bosque o la ladera es
   muy pendiente). */
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise, hash2 } from '../util.js';
import { W, gzRaw, gzFar } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { Buf } from './victoria.js';
import { tex } from './landmarks.js';
import { Obra, areaP, caja } from './bloques.js';
import { MAT_DATA as D } from './matecanadata.js';
import { nivelaAero, siembraAero, buildAero, VIAS_AERO, sobreLosa, enAeropuerto } from './matecanaaero.js';

const X0 = D.x0, Y0 = D.y0, PS = D.paso, NX = D.nx, NY = D.ny, X1 = X0 + (NX - 1) * PS, Y1 = Y0 + (NY - 1) * PS;
export const MAT = { ready: false, listo: false, group: null, H: null, U: null, tri: 0, casas: 0, vias: 0, puentes: 0, monte: 0, aero: null };
const lin = v => Math.pow(clamp(v, 0, 1), 2.2);
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); return a; };
const pares = (a, o, f) => { const P = []; for (let k = o || 0; k < a.length; k += 2) P.push([a[k] * (f || 1), a[k + 1] * (f || 1)]); return P; };
export const dmP = (a, o) => pares(a, o, .1);

/* cota del anexo: la de la malla que se dibuja (cada cuadro de 10 m, dos triángulos con la diagonal de suroeste a noreste) */
export function sueloMat(x, y) {
  if (MAT.fino) { const z = MAT.fino(x, y); if (z !== undefined) return z; }   /* la vía de entrada trae su propia malla (entradaaero.js) */
  const H = MAT.H, fx = clamp((x - X0) / PS, 0, NX - 1.0001), fy = clamp((y - Y0) / PS, 0, NY - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NX + i, a = H[k], d = H[k + NX + 1];
  return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + NX]) * u + (H[k + NX] - a) * v;
}
/* explana una zona: dentro del contorno el suelo toma la cota z (número o función); fuera, vuelve al relieve en b metros */
export function aplana(P, z, b) {
  const H = MAT.H, zf = typeof z === 'function' ? z : () => z; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const ds = (x, y) => { let d = 1e9; for (let k = 0, n = P.length; k < n; k++) { const a = P[k], c = P[(k + 1) % n], dx = c[0] - a[0], dy = c[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return d; };
  const en = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  for (let j = Math.max(0, Math.floor((y0 - b - Y0) / PS)); j <= Math.min(NY - 1, Math.ceil((y1 + b - Y0) / PS)); j++) for (let i = Math.max(0, Math.floor((x0 - b - X0) / PS)); i <= Math.min(NX - 1, Math.ceil((x1 + b - X0) / PS)); i++) {
    const x = X0 + i * PS, y = Y0 + j * PS, w = en(x, y) ? 1 : 1 - smooth(0, b, ds(x, y)); if (w > 0) { const k = j * NX + i; H[k] = lerp(H[k], zf(x, y), w); } }
}

/* cota del anexo antes de que nadie la retoque y sin haberlo preparado aún: la usa la avenida de las Américas, que cruza el borde del mapa y se nivela antes */
let CRUDO = null;
export function alturaMat(x, y) {
  if (!CRUDO) { const hb = b64(D.H), dv = new DataView(hb.buffer); CRUDO = new Float32Array(NX * NY); for (let k = 0; k < NX * NY; k++) CRUDO[k] = 1000 + dv.getUint16(k * 2, true) / 10; }
  const fx = clamp((x - X0) / PS, 0, NX - 1.0001), fy = clamp((y - Y0) / PS, 0, NY - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NX + i, H = CRUDO, z = (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + NX] * (1 - u) + H[k + NX + 1] * u) * v;
  return x > -220 ? lerp(gzRaw(0, y), z, smooth(0, 220, -x)) : z;
}

/* antes de construir nada: el suelo del anexo entra en gz(), el relieve lejano se hunde bajo él y se siembran los árboles de jardín */
export function prepMatecana() {
  const hb = b64(D.H), dv = new DataView(hb.buffer), H = MAT.H = new Float32Array(NX * NY); MAT.U = b64(D.U);
  for (let k = 0; k < NX * NY; k++) H[k] = 1000 + dv.getUint16(k * 2, true) / 10;
  nivelaAero(aplana, sueloMat);   /* las terrazas del lado tierra de la terminal */
  /* costuras: al occidente, al norte y al sur, con el relieve lejano (que junto al mapa va 12 m hundido); al oriente, con el borde del mapa */
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, tf = smooth(0, 260, x - X0) * smooth(0, 260, y - Y0) * smooth(0, 260, Y1 - y);
    if (tf < 1) H[k] = lerp(gzFar(x, y) - (W.combia && y > Y1 - 300 ? 0 : 12 * clamp((x + 380) / 300, 0, 1)), H[k], tf);
    if (x > -220) H[k] = lerp(gzRaw(0, y), H[k], smooth(0, 220, -x));
  }
  (W.pads = W.pads || []).push({ x0: X0, y0: Y0, x1: 0, y1: Y1, top: (x, y) => sueloMat(x, y), cut: (x, y) => sueloMat(x, y) });
  /* la malla lejana queda debajo: sus nudos de dentro del anexo bajan 200 m (los del borde se quedan, y con ellos casa la costura) */
  if (TERR.far) { const p = TERR.far.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = -p.getZ(k); if (x > X0 + 1 && x < -1 && y > Y0 + 1 && y < Y1 - 1) p.setY(k, p.getY(k) - 200); } p.needsUpdate = true; TERR.far.geometry.computeBoundingSphere(); }
  siembraAero(sueloMat);
  MAT.listo = true;
}

/* ───────── el suelo ───────── */
export const USO = [[88, 124, 58], [38, 80, 44], [124, 124, 114], [98, 134, 60], [78, 128, 62], [72, 98, 74]];
function mallaSuelo(root) {
  const H = MAT.H, U = MAT.U, h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)], CH = 46, g = new THREE.Group(); g.name = 'suelo';
  const col = new Float32Array(NX * NY * 3), nor = new Float32Array(NX * NY * 3);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, dzx = (h(i + 1, j) - h(i - 1, j)) / (2 * PS), dzy = (h(i, j + 1) - h(i, j - 1)) / (2 * PS), sl = Math.hypot(dzx, dzy), l = Math.hypot(sl, 1);
    nor[k * 3] = -dzx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = dzy / l;
    let r = 0, gg = 0, b = 0, n = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = USO[U[clamp(j + q, 0, NY - 1) * NX + clamp(i + p, 0, NX - 1)]], w = p || q ? 1 : 3; r += c[0] * w; gg += c[1] * w; b += c[2] * w; n += w; }
    r /= n; gg /= n; b /= n; const u = U[k], nz = vnoise(x / 420, y / 420) * 34 + vnoise(x / 130 + 40, y / 130) * 18, wood = u < 2 ? clamp((sl - .36) * 1.6, 0, .6) : 0, rock = clamp((sl - 1.05) * 1.6, 0, .5);
    r = lerp(lerp(r, 46, wood) + nz * .8, 122, rock); gg = lerp(lerp(gg, 88, wood) + nz, 112, rock); b = lerp(lerp(b, 50, wood) + nz * .5, 98, rock);
    col[k * 3] = lin(r / 255); col[k * 3 + 1] = lin(gg / 255); col[k * 3 + 2] = lin(b / 255);
  }
  MAT.col = col; MAT.nor = nor;   /* los usa estadio.js en la costura con su suelo */
  for (let b0 = 0; b0 < NY - 1; b0 += CH) for (let a0 = 0; a0 < NX - 1; a0 += CH) {
    const a1 = Math.min(NX - 1, a0 + CH), b1 = Math.min(NY - 1, b0 + CH), mi = a1 - a0 + 1, mj = b1 - b0 + 1, pos = new Float32Array(mi * mj * 3), no = new Float32Array(mi * mj * 3), co = new Float32Array(mi * mj * 3), idx = []; let zmin = 1e9, zmax = -1e9;
    for (let v = 0; v < mj; v++) for (let u = 0; u < mi; u++) { const k = (b0 + v) * NX + a0 + u, q = (v * mi + u) * 3, z = H[k]; pos[q] = X0 + (a0 + u) * PS; pos[q + 1] = z; pos[q + 2] = -(Y0 + (b0 + v) * PS); no[q] = nor[k * 3]; no[q + 1] = nor[k * 3 + 1]; no[q + 2] = nor[k * 3 + 2]; co[q] = col[k * 3]; co[q + 1] = col[k * 3 + 1]; co[q + 2] = col[k * 3 + 2]; zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
    for (let v = 0; v < mj - 1; v++) for (let u = 0; u < mi - 1; u++) { if (MAT.sinCelda && MAT.sinCelda(a0 + u, b0 + v)) continue; const k = v * mi + u; idx.push(k, k + 1, k + mi + 1, k, k + mi + 1, k + mi); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.BufferAttribute(no, 3)); ge.setAttribute('color', new THREE.BufferAttribute(co, 3)); ge.setIndex(idx);
    ge.boundingSphere = new THREE.Sphere(new THREE.Vector3(X0 + (a0 + a1) * PS / 2, (zmin + zmax) / 2, -(Y0 + (b0 + b1) * PS / 2)), Math.hypot((a1 - a0) * PS / 2, (b1 - b0) * PS / 2, (zmax - zmin) / 2) + 2);
    const m = new THREE.Mesh(ge, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 0; g.add(m); MAT.tri += idx.length / 3;
  }
  /* faldón del borde: tapa las rendijas con el relieve lejano y con las piezas gruesas del mapa */
  { const pos = [], no = [], co = [], idx = [], ring = []; for (let i = 0; i < NX; i++) ring.push(i); for (let j = 1; j < NY; j++) ring.push(j * NX + NX - 1); for (let i = NX - 2; i >= 0; i--) ring.push((NY - 1) * NX + i); for (let j = NY - 2; j > 0; j--) ring.push(j * NX);
    ring.forEach((k, q) => { const x = X0 + (k % NX) * PS, y = Y0 + ((k / NX) | 0) * PS; for (const dz of [0, -90]) { pos.push(x, H[k] + dz, -y); no.push(0, 1, 0); co.push(col[k * 3], col[k * 3 + 1], col[k * 3 + 2]); } const a = q * 2, b = ((q + 1) % ring.length) * 2, k2 = ring[(q + 1) % ring.length]; if (MAT.sinFalda && MAT.sinFalda((x + X0 + (k2 % NX) * PS) / 2, (y + Y0 + ((k2 / NX) | 0) * PS) / 2)) return; idx.push(a, b, b + 1, a, b + 1, a + 1, a, b + 1, b, a, a + 1, b + 1); });
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(co, 3)); ge.setIndex(idx); const m = new THREE.Mesh(ge, TERR.mat); m.matrixAutoUpdate = false; m.userData.lejos = 0; g.add(m); }
  root.add(g);
}

/* ───────── calles ───────── */
const ANCHO = [7.4, 4.6, 7.2, 6.6, 5.6, 3.8, 3, 2];
function texVias() {
  return tex(1024, 256, (c, w, h) => {
    const R = (() => { let s = 911; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
    const base = (x0, col, n) => { c.fillStyle = col; c.fillRect(x0, 0, 256, h); for (let k = 0; k < n; k++) { c.fillStyle = R() < .5 ? 'rgba(15,15,18,.16)' : 'rgba(170,170,165,.09)'; c.fillRect(x0 + R() * 252, R() * h, 1 + R() * 5, 1 + R() * 9); } };
    base(0, '#4a4a4c', 2600); base(256, '#4a4a4c', 2600); base(512, '#59595a', 2600); base(768, '#8e8674', 2200);
    /* 0: doble sentido, eje amarillo y bordes blancos · 1: un sentido de dos carriles · 2: liso · 3: destapada o senda */
    c.fillStyle = '#d8b53a'; c.fillRect(124, 0, 3, h); c.fillRect(129, 0, 3, h); c.fillStyle = 'rgba(232,232,226,.85)'; c.fillRect(10, 0, 4, h); c.fillRect(242, 0, 4, h);
    c.fillStyle = '#d8b53a'; c.fillRect(256 + 10, 0, 4, h); c.fillStyle = 'rgba(232,232,226,.85)'; c.fillRect(256 + 242, 0, 4, h); c.fillRect(256 + 126, 0, 4, h * .42);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(512, 0, 256, 3); c.fillRect(512, h / 2, 256, 3);
  });
}
/* línea de puntos cada `paso` metros con su tangente */
export function muestreo(P, paso) {
  const out = []; let s = 0;
  for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .02) continue; const m = Math.max(1, Math.ceil(L / paso)); for (let q = k ? 1 : 0; q <= m; q++) out.push([lerp(a[0], b[0], q / m), lerp(a[1], b[1], q / m), s + L * q / m]); s += L; }
  for (let k = 0; k < out.length; k++) { const a = out[Math.max(0, k - 1)], b = out[Math.min(out.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out[k][3] = (b[0] - a[0]) / l; out[k][4] = (b[1] - a[1]) / l; }
  return out;
}
/* calles tendidas sobre un suelo. V: lista como la de matecanadata.js; suelo(x, y): la cota; o.corta(x, y): donde la calle se interrumpe
   (el recuadro del estadio, que trae las suyas); o.nombre: sufijo de las mallas */
let MVIA = null;
export function tiendeVias(root, V, sueloMat, o) {
  const BV = new Buf(), BF = new Buf(), BP = new Buf(), corta = o && o.corta, suf = (o && o.nombre) || '', key = p => Math.round(p[0] * 2) + '_' + Math.round(p[1] * 2), nodo = new Map(), GR = [.5, .5, .5];
  /* cotas de los extremos de los puentes: en el suelo donde tocan una calle normal; entre puentes encadenados, repartidas por longitud */
  const L = V.map(v => { const P = dmP(v, 5); let s = 0; for (let k = 1; k < P.length; k++) s += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); return { P, s, pu: !!(v[1] & 2) && !VIAS_AERO.has(v[4]) }; });
  V.forEach((v, q) => { const e = L[q]; for (const p of [e.P[0], e.P[e.P.length - 1]]) { const kk = key(p); let n = nodo.get(kk); if (!n) nodo.set(kk, n = { z: sueloMat(p[0], p[1]), fijo: false, pu: [] }); if (e.pu) n.pu.push(q); else if (v[0] < 7) n.fijo = true; } });
  for (let it = 0; it < 80; it++) for (const [kk, n] of nodo) { if (n.fijo || n.pu.length < 2) continue; let s = 0, w = 0; for (const q of n.pu) { const e = L[q], a = key(e.P[0]), o = nodo.get(a === kk ? key(e.P[e.P.length - 1]) : a); s += o.z / e.s; w += 1 / e.s; } n.z = s / w; }
  V.forEach((v, q) => {
    const cls = v[0], fl = v[1], e = L[q]; if (VIAS_AERO.has(v[4]) || e.P.length < 2 || (cls === 5 && sobreLosa(e.P))) return;
    const uno = fl & 1, w = v[2] > 0 && cls < 5 ? clamp(v[2] * 3.4 + .6, 4, 11) : cls === 0 && !uno ? 9 : cls === 2 && uno ? 7.2 : ANCHO[cls], hw = w / 2, S = muestreo(e.P, cls < 5 ? 6 : 5), n = S.length, Z = new Float32Array(n);
    const col = cls === 7 ? 3 : cls === 6 ? 3 : cls >= 4 ? 2 : uno ? 1 : 0, u0 = (col * 256 + 6) / 1024, u1 = (col * 256 + 250) / 1024, dz = .1 + (7 - cls) * .014;
    if (e.pu) { const za = nodo.get(key(e.P[0])).z, zb = nodo.get(key(e.P[e.P.length - 1])).z; for (let k = 0; k < n; k++) Z[k] = lerp(za, zb, S[k][2] / e.s) + .1; }
    else { for (let k = 0; k < n; k++) { const p = S[k]; Z[k] = Math.max(sueloMat(p[0], p[1]), sueloMat(p[0] - p[4] * hw, p[1] + p[3] * hw), sueloMat(p[0] + p[4] * hw, p[1] - p[3] * hw)); }
      for (let it = 0; it < 2; it++) { let a = Z[0]; for (let k = 1; k < n - 1; k++) { const c = Z[k]; Z[k] = Math.max((a + c * 2 + Z[k + 1]) / 4, c - .25); a = c; } } }
    let pa = null;
    for (let k = 0; k < n; k++) { const p = S[k]; if (corta && corta(p[0], p[1])) { pa = null; continue; } const z = Z[k] + dz, lf = [p[0] - p[4] * hw, p[1] + p[3] * hw, z], rt = [p[0] + p[4] * hw, p[1] - p[3] * hw, z], vv = p[2] / 12;
      if (pa) { BV.quad(pa.rt, rt, lf, pa.lf, [u1, pa.vv, u1, vv, u0, vv, u0, pa.vv]); MAT.vias++;
        if (e.pu) { /* tablero: canto, cara de abajo y barandas */
          const zb = z - .9, zb0 = pa.rt[2] - .9; BP.quad([pa.rt[0], pa.rt[1], zb0], [rt[0], rt[1], zb], rt, pa.rt, null, GR); BP.quad([lf[0], lf[1], zb], [pa.lf[0], pa.lf[1], zb0], pa.lf, lf, null, GR); BP.quad([pa.lf[0], pa.lf[1], zb0], [lf[0], lf[1], zb], [rt[0], rt[1], zb], [pa.rt[0], pa.rt[1], zb0], null, [.3, .3, .3]);
          BP.wall([pa.rt[0], pa.rt[1]], [rt[0], rt[1]], pa.rt[2] + .95, z + .95, pa.rt[2], z, .25, 3, [.62, .62, .6]); BP.wall([pa.lf[0], pa.lf[1]], [lf[0], lf[1]], pa.lf[2] + .95, z + .95, pa.lf[2], z, .25, 3, [.62, .62, .6]); }
        else if (cls < 7) { /* faldón: donde la calle vuela sobre la ladera, un talud corto en vez de una rendija */
          for (const [a, b, sg] of [[pa.rt, rt, 1], [lf, pa.lf, 1]]) { const ga = sueloMat(a[0], a[1]), gb = sueloMat(b[0], b[1]); if (a[2] - ga > .3 || b[2] - gb > .3) BF.quad([a[0], a[1], Math.min(a[2] - .2, ga - .4)], [b[0], b[1], Math.min(b[2] - .2, gb - .4)], b, a, null, [.36, .4, .28]); } } }
      pa = { lf, rt, vv }; }
    if (e.pu) { MAT.puentes++; /* pilas donde el tablero vuela a más de 3 m */
      for (let d = 12; d < e.s - 8; d += 22) { const k = S.findIndex(p => p[2] >= d); if (k < 0) break; const p = S[k], g = sueloMat(p[0], p[1]); if (Z[k] - g > 3) BP.wall([p[0] - p[4] * hw * .6, p[1] + p[3] * hw * .6], [p[0] + p[4] * hw * .6, p[1] - p[3] * hw * .6], Z[k] - .8, Z[k] - .8, g - .5, g - .5, 1.1, 3, [.56, .56, .54]); } }
  });
  if (!MVIA) { const t = texVias(); t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; MVIA = new THREE.MeshStandardMaterial({ map: t, roughness: .92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }); }
  const m = BV.mesh(MVIA, false, 1); if (m) { m.name = 'calles' + suf; m.userData.lejos = 7000; root.add(m); }
  const mf = BF.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }), false, 0); if (mf) { mf.name = 'taludes' + suf; mf.userData.lejos = 4000; root.add(mf); }
  const mp = BP.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0 }), true, 0); if (mp) { mp.name = 'puentes' + suf; mp.userData.lejos = 7000; root.add(mp); }
}

/* ───────── casas ───────── */
const TINTE = [[.93, .9, .8], [.84, .78, .62], [.95, .84, .68], [.76, .84, .9], [.9, .74, .68], [.8, .88, .76], [.97, .95, .9], [.84, .72, .56], [.7, .78, .84], [.92, .88, .6], [.78, .62, .5]].map(c => c.map(lin));
/* casas de una lista como la de matecanadata.js, cada una con el estilo que le toca por tamaño y altura; omite(x, y): las que no se levantan */
export function levantaCasas(O, lista, omite) {
  let hechas = 0;
  lista.forEach((c, q) => {
    const P = [[c[1] / 10, c[2] / 10]]; for (let k = 3; k < c.length; k += 2) P.push([P[P.length - 1][0] + c[k] / 10, P[P.length - 1][1] + c[k + 1] / 10]);
    if (omite) { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } if (omite(x / P.length, y / P.length)) return; }
    const a = Math.abs(areaP(P)), h = c[0] / 10, n = clamp(Math.round(h / 3.4), 1, 14), r1 = hash2(q * .37, 5.1), r2 = hash2(q * .91, 2.3), cj = caja(P), rect = a > .8 * cj.L * cj.W;
    let e = 'cas', r = 'losa', m, col = TINTE[(r1 * TINTE.length) | 0];
    if (a > 1400 && n <= 3) { e = r1 < .6 ? 'nav' : 'blq'; r = rect ? 'dos' : 'met'; m = r2 < .5 ? 'met' : 'gris'; col = undefined; }
    else if (n >= 6) { e = r1 < .5 ? 'tor' : 'apt'; col = undefined; }
    else if (n >= 3) { e = r1 < .35 ? 'res' : r1 < .7 ? 'apt' : 'lad'; col = undefined; }
    else if (rect && a < 420 && r2 < .62) { r = 'dos'; m = r2 < .3 ? 'fib' : r2 < .5 ? 'teja' : 'gris'; }
    try { O.edificio(P, null, { n, e, r, m, col }, q); hechas++; } catch (_) { /* una planta degenerada no detiene el resto */ }
  });
  return hechas;
}
function casas(root) {
  const O = new Obra('casas-matecana'); MAT.casas = levantaCasas(O, D.casas, MAT.ajeno);
  const g = O.fin(); g.traverse(o => { if (o.isMesh) { o.userData.lejos = 6500; } }); MAT.tri += O.tri; root.add(g);
}

/* ───────── bosque: copas sembradas donde el mapa dice bosque o la ladera es muy pendiente ───────── */
function bosque(root) {
  const H = MAT.H, U = MAT.U, T = [], h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)];
  for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i, u = U[k]; if (u > 1) continue; const sl = Math.hypot(h(i + 1, j) - h(i - 1, j), h(i, j + 1) - h(i, j - 1)) / (2 * PS), r = hash2(i * 1.31, j * 2.17);
    if (!(u === 1 ? r < .78 : sl > .5 ? r < .6 : sl > .36 ? r < .25 : r < .012)) continue; const x = X0 + (i + hash2(i * 3.1, j) - .5) * PS, y = Y0 + (j + hash2(i, j * 4.7) - .5) * PS; if (x > -12 || (u !== 1 && enAeropuerto(x, y)) || (MAT.ajeno && MAT.ajeno(x, y))) continue; T.push([x, y, 3.6 + hash2(i * .7, j * .3) * 3.4, hash2(i * 5.3, j * 1.9)]); }
  copas(root, T, sueloMat); MAT.monte = T.length; MAT.tri += T.length * 20;
}
/* copas de monte: T = [x, y, radio, azar]; van por grupos de 900 m para que se descarten de lejos */
export function copas(root, T, sueloMat) {
  const geo = new THREE.IcosahedronGeometry(1, 0), p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let k = 0; k < p.count; k++) { const s = 1 + (hash2(Math.round(p.getX(k) * 7), Math.round(p.getY(k) * 7 + p.getZ(k) * 13)) - .5) * .5, y = p.getY(k); p.setXYZ(k, p.getX(k) * s, y * s * .85, p.getZ(k) * s); const v = .55 + .45 * clamp((y + 1) / 2, 0, 1); c[k * 3] = v; c[k * 3 + 1] = v; c[k * 3 + 2] = v; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: true }), M4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), cc = new THREE.Color(), CU = 900, grupos = new Map();
  for (const t of T) { const kk = Math.floor(t[0] / CU) + '_' + Math.floor(t[1] / CU); (grupos.get(kk) || grupos.set(kk, []).get(kk)).push(t); }
  for (const L of grupos.values()) { const im = new THREE.InstancedMesh(geo, mat, L.length);
    L.forEach((t, k) => { const z = sueloMat(t[0], t[1]); e3.set(0, t[3] * 6.28, 0); q4.setFromEuler(e3); M4.compose(new THREE.Vector3(t[0], z + t[2] * .8, -t[1]), q4, new THREE.Vector3(t[2], t[2] * (1.05 + t[3] * .5), t[2])); im.setMatrixAt(k, M4); cc.setRGB(lin(.13 + t[3] * .1), lin(.3 + t[3] * .14), lin(.12 + t[3] * .07)); im.setColorAt(k, cc); });
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); im.matrixAutoUpdate = false; im.castShadow = false; im.receiveShadow = true; im.name = 'bosque'; im.userData.lejos = 6500; root.add(im); }
}

/* ───────── río Otún y quebradas grandes: una cinta de agua en el fondo del cañón ───────── */
function rios(root) {
  const B = new Buf();
  for (const r of D.rios) { if (r[0] !== 0) continue; const S = muestreo(dmP(r, 1), 8), hw = 9, Z = S.map(p => Math.min(sueloMat(p[0], p[1]), sueloMat(p[0] - p[4] * hw, p[1] + p[3] * hw), sueloMat(p[0] + p[4] * hw, p[1] - p[3] * hw)) + .45);
    for (let it = 0; it < 3; it++) for (let k = 1; k < Z.length - 1; k++) Z[k] = (Z[k - 1] + Z[k] * 2 + Z[k + 1]) / 4;
    for (let k = 1; k < S.length; k++) { const a = S[k - 1], b = S[k]; if (MAT.otroRio && MAT.otroRio(b[0], b[1])) continue; B.quad([a[0] + a[4] * hw, a[1] - a[3] * hw, Z[k - 1]], [b[0] + b[4] * hw, b[1] - b[3] * hw, Z[k]], [b[0] - b[4] * hw, b[1] + b[3] * hw, Z[k]], [a[0] - a[4] * hw, a[1] + a[3] * hw, Z[k - 1]]); } }
  const m = B.mesh(new THREE.MeshStandardMaterial({ color: 0x5d7d76, roughness: .18, metalness: .1, envMapIntensity: 1.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), false, 1); if (m) { m.name = 'rio-otun'; m.userData.lejos = 7000; root.add(m); }
}

export function buildMatecana() {
  if (!MAT.listo) return;
  const root = new THREE.Group(); root.name = 'matecana';
  mallaSuelo(root); tiendeVias(root, MAT.omiteVias ? D.vias.filter(v => !MAT.omiteVias.has(v[4])) : D.vias, sueloMat, { corta: MAT.ajeno ? (x, y) => MAT.ajeno(x, y, 6) : null }); casas(root); bosque(root); rios(root);
  MAT.aero = buildAero(root, { D, suelo: sueloMat, muestreo, dmP });
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  G.scene.add(root); MAT.group = root; MAT.ready = true;
}
