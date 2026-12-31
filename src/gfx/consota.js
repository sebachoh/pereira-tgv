/* ───────── Parque Consotá, de Comfamiliar Risaralda (sector Galicia, vía a Cerritos, Pereira): el suelo y el entorno ─────────
   El parque queda fuera del mapa del juego, 800 m al sur de la franja de la avenida de Cerritos (gfx/cerritos.js). Este módulo pone suelo
   propio de 5 m a un recuadro de 1 200 × 1 500 m (x de -10 280 a -9 080, y de 1 260 a 2 760), lo cose al relieve lejano y a esa franja, y
   dibuja vías, senderos, lagos, el río Consota, monte y las casas de alrededor. Lo que se levanta dentro del parque está aparte:
   consotaagua.js (piscinas, toboganes, canchas) y consotaedif.js (construcciones); consotakit.js trae las piezas que comparten.

   De dónde sale cada cosa (tools/consota.py lo junta en consotadata.js):
   · Medido: suelo, plantas de las 252 construcciones, piscinas, playas y canchas, de la cartografía 1:1.000 del IGAC (2021); vías, senderos y
     orillas de los lagos, de la foto aérea de Esri a 30 cm (±2 m); calles y casas de afuera, de OpenStreetMap y del IGAC.
   · Visto: el nombre y el aspecto de cada sitio, en el mapa del parque de 2026 (69 puntos) y las fotos que publica Comfamiliar.
   · Aproximado: alturas (la cota de cubierta del IGAC suele ser la del alero), interiores, especie y talla de los árboles, animales y
     mobiliario, y la franja de 40 a 100 m en que el recuadro se acomoda al relieve lejano. */
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise, hash2 } from '../util.js';
import { W, M as MAPA, gzFar } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { aguaViva } from './post.js';
import { Obra, rnd, corrido, areaP, dlinea, dentro } from './bloques.js';
import { arbol } from './arboles.js';
import { USO, tiendeVias, levantaCasas, copas } from './matecana.js';
import { CONS_D as D } from './consotadata.js';
import { siembraConsota, buildEdifConsota } from './consotaedif.js';
import { buildAguaConsota } from './consotaagua.js';

const X0 = D.x0, Y0 = D.y0, PS = D.paso, NX = D.nx, NY = D.ny, X1 = X0 + (NX - 1) * PS, Y1 = Y0 + (NY - 1) * PS;
export const CONS = { ready: false, listo: false, group: null, H: null, tri: 0, arboles: 0, copas: 0, casas: 0, piscinas: [] };
const lin = v => Math.pow(clamp(v, 0, 1), 2.2);
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); return a; };
const dmP = (a, o) => { const P = []; for (let k = o || 0; k < a.length; k += 2) P.push([a[k] / 10, a[k + 1] / 10]); return P; };
const delta = (a, o) => { const k0 = o || 0, P = [[a[k0] / 10, a[k0 + 1] / 10]]; for (let k = k0 + 2; k < a.length; k += 2) { const q = P[P.length - 1]; P.push([q[0] + a[k] / 10, q[1] + a[k + 1] / 10]); } return P; };

export function sueloCons(x, y) {
  const H = CONS.H, fx = clamp((x - X0) / PS, 0, NX - 1.0001), fy = clamp((y - Y0) / PS, 0, NY - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NX + i, a = H[k], d = H[k + NX + 1];
  return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + NX]) * u + (H[k + NX] - a) * v;
}

/* ───────── antes de construir: suelo, costuras, hueco en el relieve lejano y árboles ───────── */
export function prepConsota() {
  if (!TERR.far) return;
  const hb = b64(D.H), dv = new DataView(hb.buffer), H = CONS.H = new Float32Array(NX * NY), wb = CONS.wb = new Float32Array(NX * NY); CONS.U = b64(D.U);
  for (let k = 0; k < NX * NY; k++) H[k] = 1000 + dv.getUint16(k * 2, true) / 50;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, w = smooth(0, 90, x - X0) * smooth(0, 55, X1 - x) * smooth(0, 36, y - Y0) * smooth(0, 100, Y1 - y); wb[k] = w; if (w < 1) H[k] = lerp(gzFar(x, y), H[k], w); }
  (W.pads = W.pads || []).push({ x0: X0, y0: Y0, x1: X1, y1: Y1, top: sueloCons, cut: sueloCons });
  { const g = TERR.far.geometry, p = g.attributes.position, ix = g.index.array, out = [], en = q => { const x = p.getX(q), y = -p.getZ(q); return x > X0 - 1 && x < X1 + 1 && y > Y0 - 1 && y < Y1 + 1; };
    for (let k = 0; k < ix.length; k += 3) if (!(en(ix[k]) && en(ix[k + 1]) && en(ix[k + 2]))) out.push(ix[k], ix[k + 1], ix[k + 2]);
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); }
  /* plantas con nombre: número del IGAC → contorno antihorario */
  CONS.ed = new Map(); for (const e of D.edif) { const P = delta(e, 2); if (!CONS.ed.has(e[0]) || areaP(P) > areaP(CONS.ed.get(e[0]))) CONS.ed.set(e[0], P); }
  CONS.du = new Map(); for (const k in D.duras) CONS.du.set(+k, D.duras[k].map(q => delta(q)));
  CONS.lagos = Object.fromEntries(D.lagos.map(l => [l[0], { z: 1000 + l[1] / 100, P: delta(l, 2) }])); CONS.sendas = D.sendas.map(s => ({ n: s[0], w: s[1], m: s[2], P: dmP(s[3]) })); CONS.senderos = D.senderos.map(s => dmP(s));
  siembra(); if (MAPA.labels) MAPA.labels.push(['Parque Consotá', -9700, 1660, 2]);
  CONS.listo = true;
}

function siembra() {
  const R = rnd(1969), A = D.arb; let n = 0; const pon = (x, y, h, e) => { const v = .9 + R() * .22; arbol(x, y, h, e, e === 'guadua' ? { lejos: [.34 * v, .48 * v, .28 * v] } : e === 'guayacan' || e === 'real' || e === 'plumosa' ? null : { lejos: [.46 * v, .56 * v, .44 * v] }); n++; };
  /* el parque es un guadual con claros: guadua donde la copa es cerrada y árboles de sombra donde se abre */
  const MEZ = ['mango', 'ficus', 'saman', 'yarumo', 'guayacan', 'casco', 'almendro', 'mango', 'real', 'tulipan', 'gualanday', 'plumosa'];
  for (let k = 0; k < A.length; k += 3) { const x = A[k], y = A[k + 1]; if (A[k + 2]) pon(x, y, 11 + R() * 5.5, 'guadua'); else { const e = MEZ[(R() * MEZ.length) | 0]; pon(x, y, e === 'real' ? 12 + R() * 5 : e === 'saman' ? 10 + R() * 4 : e === 'plumosa' ? 6 + R() * 3 : 6.5 + R() * 5, e); } }
  /* el monte que rodea el parque: árboles de verdad hasta 120 m de los caminos; más allá, copas en bulto */
  const L = [...CONS.sendas.map(s => s.P), ...CONS.senderos], cer = (x, y) => { for (const P of L) for (let k = 0; k < P.length; k += 2) { const dx = P[k][0] - x, dy = P[k][1] - y; if (dx * dx + dy * dy < 14400) return true; } return false; }, C = D.copas, MO = ['guadua', 'guadua', 'nogal', 'yarumo', 'urapan', 'mango', 'nogal', 'guadua', 'saman'];
  CONS.lejos = []; for (let k = 0; k < C.length; k += 2) { if (!cer(C[k], C[k + 1])) { CONS.lejos.push(C[k], C[k + 1]); continue; } const e = MO[(R() * MO.length) | 0]; pon(C[k], C[k + 1], (e === 'guadua' ? 11 : e === 'nogal' ? 10 : 8.5) + R() * 5, e); }
  CONS.arboles = n + siembraConsota(CONS, arbol);
}

/* ───────── la malla del suelo: de 5 m de cerca y de 20 m, algo más baja, de lejos ───────── */
function mallaSuelo(root) {
  const H = CONS.H, U = CONS.U, wb = CONS.wb, h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)], col = new Float32Array(NX * NY * 3), nor = new Float32Array(NX * NY * 3);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, dzx = (h(i + 1, j) - h(i - 1, j)) / (2 * PS), dzy = (h(i, j + 1) - h(i, j - 1)) / (2 * PS), sl = Math.hypot(dzx, dzy), l = Math.hypot(sl, 1);
    nor[k * 3] = -dzx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = dzy / l;
    let r = 0, gg = 0, b = 0, n = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = USO[U[clamp(j + q, 0, NY - 1) * NX + clamp(i + p, 0, NX - 1)]], w = p || q ? 1 : 3; r += c[0] * w; gg += c[1] * w; b += c[2] * w; n += w; }
    r /= n; gg /= n; b /= n; const nz = vnoise(x / 420, y / 420) * 34 + vnoise(x / 60 + 40, y / 60) * 16, rock = clamp((sl - 1.05) * 1.6, 0, .5); r = lerp(r + nz * .8, 122, rock); gg = lerp(gg + nz, 112, rock); b = lerp(b + nz * .5, 98, rock);
    const nf = vnoise(x / 900, y / 900) * .08 + vnoise(x / 2600 + 3, y / 2600) * .08, t = smooth(0, .8, wb[k]); col[k * 3] = lerp(lin(.27 + nf), lin(r / 255), t); col[k * 3 + 1] = lerp(lin(.40 + nf), lin(gg / 255), t); col[k * 3 + 2] = lerp(lin(.20 + nf * .6), lin(b / 255), t); }
  const CH = 40, pieza = (a0, b0, a1, b1, paso, baja) => {
    const ci = [], cj = []; for (let i = a0; i <= a1; i += paso) ci.push(i); for (let j = b0; j <= b1; j += paso) cj.push(j); const mi = ci.length, mj = cj.length, pos = [], no = [], co = [], idx = [];
    const vert = (i, j, dz) => { const k = j * NX + i; let z = H[k]; if (baja && !(i === 0 || j === 0 || i === NX - 1 || j === NY - 1)) { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) z = Math.min(z, h(i + a, j + b)); z -= .5; } pos.push(X0 + i * PS, z + dz, -(Y0 + j * PS)); for (let e = 0; e < 3; e++) { no.push(nor[k * 3 + e]); co.push(col[k * 3 + e]); } };
    for (const j of cj) for (const i of ci) vert(i, j, 0);
    for (let v = 0; v < mj - 1; v++) for (let u = 0; u < mi - 1; u++) { const k = v * mi + u; idx.push(k, k + 1, k + mi + 1, k, k + mi + 1, k + mi); }
    const an = []; for (let u = 0; u < mi; u++) an.push([ci[u], cj[0]]); for (let v = 1; v < mj; v++) an.push([ci[mi - 1], cj[v]]); for (let u = mi - 2; u >= 0; u--) an.push([ci[u], cj[mj - 1]]); for (let v = mj - 2; v > 0; v--) an.push([ci[0], cj[v]]);
    const s0 = pos.length / 3; for (const q of an) { vert(q[0], q[1], 0); vert(q[0], q[1], -20); } an.forEach((_, q) => { const a = s0 + q * 2, b = s0 + ((q + 1) % an.length) * 2; idx.push(a, a + 1, b + 1, a, b + 1, b); });
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(co, 3)); ge.setIndex(idx); ge.computeBoundingSphere();
    const m = new THREE.Mesh(ge, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 0; m.renderOrder = -8; if (!baja) CONS.tri += idx.length / 3; return m; };
  const g = new THREE.Group(); g.name = 'suelo-consota';
  for (let b0 = 0; b0 < NY - 1; b0 += CH) for (let a0 = 0; a0 < NX - 1; a0 += CH) { const a1 = Math.min(NX - 1, a0 + CH), b1 = Math.min(NY - 1, b0 + CH), L = new THREE.LOD(), cx = X0 + (a0 + a1) / 2 * PS, cy = Y0 + (b0 + b1) / 2 * PS, cz = h((a0 + a1) >> 1, (b0 + b1) >> 1), f = pieza(a0, b0, a1, b1, 1, false), c = pieza(a0, b0, a1, b1, 4, true);
    L.position.set(cx, cz, -cy); for (const m of [f, c]) { m.position.set(-cx, -cz, cy); m.updateMatrix(); } L.addLevel(f, 0); L.addLevel(c, 1100, .08); L.updateMatrix(); L.matrixAutoUpdate = false; g.add(L); }
  root.add(g);
}

/* ───────── lagos y río: láminas algo más anchas que su orilla; el suelo las recorta ───────── */
function aguas(root) {
  const mk = (c, r) => aguaViva(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: .08, envMapIntensity: 1.15, side: THREE.DoubleSide }), .5, .035), COL = { botes: 0x2f4238, chalupas: 0x34543f, pesca: 0x5a8468, humedal: 0x4b4434, patos: 0x4a5c44 };
  const pon = (pos, idx, mat, n) => { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals(); ge.computeBoundingSphere(); const m = new THREE.Mesh(ge, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = n; m.userData.sinChoque = true; m.userData.lejos = 3500; root.add(m); CONS.tri += idx.length / 3; };
  for (const n in CONS.lagos) { const l = CONS.lagos[n], P = corrido(l.P, 2.4), T = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []), pos = [], idx = []; for (const p of P) pos.push(p[0], l.z, -p[1]); for (const t of T) idx.push(t[0], t[1], t[2]); pon(pos, idx, mk(COL[n], .12), 'lago-' + n); }
  const Q = D.rio, V = new Map(), pos = [], idx = []; for (let k = 0; k < Q.length; k += 3) { const x = X0 + Q[k] * PS, y = Y0 + Q[k + 1] * PS, w = CONS.wb[Q[k + 1] * NX + Q[k]]; V.set(Q[k + 1] * NX + Q[k], pos.length / 3); pos.push(x, lerp(gzFar(x, y) - 2, 1000 + Q[k + 2] / 20, w), -y); }
  /* dos celdas más a cada lado, a la misma cota: la orilla la recorta el terreno y no la cuadrícula */
  for (let r = 0; r < 2; r++) { const N = new Map(); for (const k of V.keys()) for (const d of [1, -1, NX, -NX]) { const q = k + d, i = q % NX, j = (q / NX) | 0; if (V.has(q) || i < 1 || j < 1 || i >= NX - 1 || j >= NY - 1) continue; const z = pos[V.get(k) * 3 + 1], e = N.get(q); if (e === undefined || z < e) N.set(q, z); } for (const [q, z] of N) { if (CONS.H[q] < z - .3) continue; V.set(q, pos.length / 3); pos.push(X0 + (q % NX) * PS, z, -(Y0 + ((q / NX) | 0) * PS)); } }
  for (const [k, a] of V) { if (k % NX === NX - 1) continue; const b = V.get(k + 1), c = V.get(k + NX + 1), d = V.get(k + NX); if (b !== undefined && c !== undefined && d !== undefined) idx.push(a, b, c, a, c, d); }
  if (idx.length) pon(pos, idx, mk(0x47432c, .3), 'rio-consota');
}

/* ───────── vías y senderos de adentro ───────── */
function vias(root) {
  const O = new Obra('vias-consota'), S = O.S;
  /* cinta partida también a lo ancho, para que el suelo de 5 m no asome por en medio */
  O.cinta = (P, hw, dz, mat, tile) => { const B = O.bs(mat), n = P.length, m = Math.max(1, Math.ceil(hw * 2 / 1.7)), R = P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0], p[1], -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); let s = 0;
    for (let k = 0; k < n - 1; k++) { const a = R[k], b = R[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = Math.max(1, Math.ceil(l / 2)), q = (t, o) => { const x = lerp(a[0], b[0], t) + lerp(a[2], b[2], t) * o, y = lerp(a[1], b[1], t) + lerp(a[3], b[3], t) * o; return [x, y, sueloCons(x, y) + dz]; };
      for (let e = 0; e < c; e++) for (let i = 0; i < m; i++) { const t0 = e / c, t1 = (e + 1) / c, o0 = hw * (2 * i / m - 1), o1 = hw * (2 * (i + 1) / m - 1), v0 = (s + l * t0) / tile, v1 = (s + l * t1) / tile, u0 = 1 - i / m, u1 = 1 - (i + 1) / m; B.quad(q(t0, o0), q(t1, o0), q(t1, o1), q(t0, o1), [u0, v0, u0, v1, u1, v1, u1, v0]); } s += l; } };
  const MA = { asf: S.asf, con: S.con, tie: S.tie, ado: S.ado }, ama = new THREE.MeshStandardMaterial({ color: 0xd9ae2c, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const lado = (P, o) => P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * o, p[1] + (b[0] - a[0]) / l * o]; });
  const fino = P => { const o = [P[0]]; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], c = P[k + 1]; if (!c) { o.push(b); break; } o.push([lerp(b[0], a[0], .22), lerp(b[1], a[1], .22)], [b[0] * .7 + (a[0] + c[0]) * .15 * .5 + b[0] * .15, b[1] * .7 + (a[1] + c[1]) * .15 * .5 + b[1] * .15], [lerp(b[0], c[0], .22), lerp(b[1], c[1], .22)]); } return o; };
  CONS.senderos.forEach((P, k) => O.cinta(fino(P), .95, .09 + (k % 4) * .004, S.con, 2.4));
  CONS.sendas.forEach((s, k) => { const P = fino(s.P); O.cinta(P, s.w / 2, .13 + (k % 9) * .008, MA[s.m], 5); if (s.n === 'principal' || s.n === 'entrada') { for (const q of [-1, 1]) { O.cinta(lado(P, q * (s.w / 2 + .1)), .12, .24, ama, 3); O.cinta(lado(P, q * (s.w / 2 + 1.2)), .95, .19, S.con, 2.4); } }
    else if (s.n === 'occidental' || s.n === 'recepcion') for (const q of [-1, 1]) O.cinta(lado(P, q * (s.w / 2 - .06)), .09, .235, ama, 3); });
  const g = O.fin(); g.traverse(o => { if (o.isMesh) { o.userData.lejos = 2600; o.matrixAutoUpdate = false; o.updateMatrix(); } }); CONS.tri += O.tri; root.add(g);
}

export function buildConsota() {
  if (!CONS.listo) return;
  const root = new THREE.Group(); root.name = 'parque-consota';
  mallaSuelo(root); aguas(root); vias(root); tiendeVias(root, D.vias, sueloCons, { nombre: '-consota' });
  for (let k = 0; k < 2; k++) { const O = new Obra('casas-consota-' + k), L = D.casas.filter(c => (c[1] < -98200) === (k === 0)); CONS.casas += levantaCasas(O, L); const g = O.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 2400; }); CONS.tri += O.tri; root.add(g); }
  { const T = [], C = CONS.lejos, tmp = new THREE.Group(); for (let k = 0; k < C.length; k += 2) T.push([C[k], C[k + 1], 3.8 + hash2(C[k] * .7, C[k + 1] * .3) * 2.6, hash2(C[k] * 5.3, C[k + 1] * 1.9)]); copas(tmp, T, sueloCons); for (const m of [...tmp.children]) { m.userData.lejos = 3600; root.add(m); } CONS.copas = T.length; CONS.tri += T.length * 20; }
  buildAguaConsota(root, CONS); buildEdifConsota(root, CONS);
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  G.scene.add(root); CONS.group = root; CONS.ready = true;
}
