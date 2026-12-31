/* Las motos de la ciudad: cuatro modelos de los que más se ven en Pereira, y quien va montado.
   Cada moto son dos mallas (el cuerpo, y la dirección con la rueda delantera, que gira) con el color y el acabado en los vértices, así que todas
   comparten un material. Todas tienen el sillín, los puños y los estribos en el mismo sitio: con una sola postura (jinete.js) vale para todas.
   Marco de la moto: x adelante, y arriba, z a la derecha, origen en el piso entre las dos ruedas; es el mismo de los carros.
   updateMotos(cam, L) dibuja la lista L: { m, k, col, giro, e (circula: lleva conductor), casco, ropa }. La llama trafico.js. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G } from './scene.js';

/* wr, wf: ejes; r: radio de las ruedas; ge: ancho de la llanta; tipo de carrocería */
export const MOTOS = [
  { id: 'boxer', marca: 'Bajaj', n: 'Boxer CT 100', L: 1.98, W: .74, H: 1.1, wr: -.62, wf: .66, r: .295, ge: .04, t: 'calle', peso: 4 },
  { id: 'nkd', marca: 'AKT', n: 'NKD 125', L: 2.0, W: .76, H: 1.12, wr: -.62, wf: .67, r: .3, ge: .052, t: 'naked', peso: 4 },
  { id: 'agility', marca: 'Kymco', n: 'Agility 125', L: 1.92, W: .7, H: 1.12, wr: -.6, wf: .65, r: .235, ge: .055, t: 'scooter', peso: 2 },
  { id: 'xtz', marca: 'Yamaha', n: 'XTZ 125', L: 2.08, W: .8, H: 1.18, wr: -.64, wf: .72, r: .325, ge: .05, t: 'doble', peso: 2 }];
export const COLMOTO = [0xb3161b, 0xb3161b, 0x17181b, 0x17181b, 0x17181b, 0x1c3f94, 0x1c3f94, 0xe9e9e6, 0xc9cccf, 0xd9551a, 0x2f6b3a, 0xe0b010];
const CASCOS = [0x101114, 0x101114, 0xf0f0ee, 0xb3161b, 0x1c3f94, 0xd8dadc, 0xe0a010], ROPAS = [[1, 1, 1], [1.5, 2.3, 3.8], [3.6, 1.7, 1.4], [1.6, 2.9, 1.7], [3.4, 3.2, 2.6], [.7, .7, .75], [2.4, 2.5, 2.7]];
export const fichaMoto = () => { let q = Math.random() * 12, k = 0; while (k < MOTOS.length - 1 && (q -= MOTOS[k].peso) > 0) k++; const u = L => L[(Math.random() * L.length) | 0]; return { k, col: u(COLMOTO), casco: u(CASCOS), ropa: u(ROPAS) }; };

/* ───────── piezas ───────── */
/* acabado: [pintura del color de la moto, aspereza, metal] */
const PIN = [1, .28, .15], PLA = [0, .72, 0], GOM = [0, .92, 0], CRO = [0, .18, .95], ALU = [0, .42, .8], NEGM = [0, .38, .5], CUE = [0, .82, 0], VID = [0, .1, .2];
const hx = c => new THREE.Color(c), v = (x, y, z = 0) => new THREE.Vector3(x, y, z), UP = v(0, 1, 0);
class Taller {
  constructor(q) { this.q = q; this.L = []; this.gira = null; }
  pon(g, c, a, m) {
    if (m) g.applyMatrix4(m); g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count, C = new Float32Array(n * 3), A = new Float32Array(n * 3), t = hx(c); for (let i = 0; i < n; i++) { C.set([t.r, t.g, t.b], i * 3); A.set(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(A, 3)); { const R = new Float32Array(n * 2); if (this.gira) for (let i = 0; i < n; i++) R.set(this.gira, i * 2); g.setAttribute('aRueda', new THREE.BufferAttribute(R, 2)); } this.L.push(g); return this;
  }
  barra(p, q, r, c, a, r2 = r, n = 10) { const d = q.clone().sub(p), l = d.length(), g = new THREE.CylinderGeometry(r2, r, l, Math.max(5, Math.round(n * this.q))); return this.pon(g, c, a, new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), v(1, 1, 1))); }
  tubo(P, r, c, a, cerr) { return this.pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, cerr, 'catmullrom', .5), Math.max(4, Math.round(P.length * 5 * this.q)), r, Math.max(4, Math.round(8 * this.q))), c, a); }
  bola(p, s, c, a, ph = [0, Math.PI * 2, 0, Math.PI], rot) { const g = new THREE.SphereGeometry(1, Math.max(8, Math.round(22 * this.q)), Math.max(6, Math.round(14 * this.q)), ...ph); return this.pon(g, c, a, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), s)); }
  caja(p, s, c, a, rz = 0, ry = 0) { return this.pon(new THREE.BoxGeometry(s.x, s.y, s.z), c, a, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), v(1, 1, 1))); }
  /* cuerpo liso a lo largo de x: S = [x, y del centro, media altura, media anchura, cuadratura (2 redondo, 4 casi cuadrado)], con las puntas cerradas; dz lo corre de lado */
  cuerpo(S, c, a, dz = 0) {
    const n = Math.max(8, Math.round(20 * this.q)), sub = this.q > .7 ? 4 : 2, R = []; const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < sub + (i === S.length - 2 ? 1 : 0); j++) { const A = S[Math.max(0, i - 1)], B = S[i], C = S[i + 1], D = S[Math.min(S.length - 1, i + 2)]; R.push(B.map((_, k) => { const q = cr(A[k], B[k], C[k], D[k], j / sub); return k === 2 || k === 3 ? Math.max(.002, q) : q; })); }
    const P = [], I = []; for (const [x, y, hh, w, e] of R) for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, s = Math.sin(t), o = Math.cos(t), f = 2 / (e || 2.4); P.push(x, y + hh * Math.sign(s) * Math.abs(s) ** f, dz + w * Math.sign(o) * Math.abs(o) ** f); }
    const m = R.length; for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) { const a0 = i * n + k, a1 = i * n + (k + 1) % n; I.push(a0, a0 + n, a1, a1, a0 + n, a1 + n); }
    for (const [i, s] of [[0, 1], [m - 1, -1]]) { const c0 = P.length / 3; P.push(R[i][0], R[i][1], dz); for (let k = 0; k < n; k++) { const a0 = i * n + k, a1 = i * n + (k + 1) % n; s > 0 ? I.push(c0, a0, a1) : I.push(c0, a1, a0); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); /* que mire hacia fuera */ const N = g.attributes.normal, q = Math.round(m / 2) * n; if (N.getZ(q) * 1 < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); g.computeVertexNormals(); } return this.pon(g, c, a);
  }
  /* la rueda: todo lo que se ponga aquí rueda alrededor de su eje, (x, r) */
  rueda(x, r, ge, radios) { this.gira = [x, r]; this.llanta(x, r, ge, radios); this.gira = null; return this; }
  llanta(x, r, ge, radios) {
    const q = this.q; this.pon(new THREE.TorusGeometry(r - ge, ge, Math.max(6, Math.round(12 * q)), Math.max(14, Math.round(40 * q))), '#101113', GOM, new THREE.Matrix4().makeTranslation(x, r, 0)); this.pon(new THREE.TorusGeometry(r - ge * 1.75, ge * .42, 6, Math.max(14, Math.round(36 * q))), radios ? '#b9bdc0' : '#1b1c1f', radios ? CRO : NEGM, new THREE.Matrix4().compose(v(x, r), new THREE.Quaternion(), v(1, 1, 1.7)));
    this.barra(v(x, r, -.055), v(x, r, .055), .045, '#8b8f93', ALU); const R = r - ge * 1.8; if (q < .7 && radios) return this;
    if (radios) for (let i = 0; i < 28; i++) { const t = i / 28 * 6.283, s = i % 2 ? 1 : -1, d = t + (i % 4 < 2 ? .32 : -.32); this.barra(v(x + Math.cos(d) * .04, r + Math.sin(d) * .04, .035 * s), v(x + Math.cos(t) * R, r + Math.sin(t) * R), .0028, '#c4c8ca', CRO, .0028, 4); }
    else for (let i = 0; i < 5; i++) { const t = i / 5 * 6.283 + .3; for (const d of [-.16, .16]) this.barra(v(x + Math.cos(t) * .035, r + Math.sin(t) * .035), v(x + Math.cos(t + d) * R, r + Math.sin(t + d) * R), .013, '#1e2023', NEGM, .01, 6); } return this;
  }
  disco(x, r, z) { this.pon(new THREE.CylinderGeometry(.115, .115, .005, Math.round(28 * this.q)).rotateX(Math.PI / 2), '#a9adb0', CRO, new THREE.Matrix4().makeTranslation(x, r, z)); return this.caja(v(x - .09, r + .07, z), v(.07, .06, .045), '#26282b', NEGM, .6); }
  /* arco de guardabarros sobre una rueda, de a0 a a1 (0 adelante, π/2 arriba) */
  guarda(x, y, r, w, a0, a1, c, a) { const n = Math.max(5, Math.round(14 * this.q)), P = [], I = [], K = [[-1, -.35], [-.8, .4], [0, .75], [.8, .4], [1, -.35]]; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n, e = 1 - .25 * Math.abs(i / n * 2 - 1) ** 3; for (const [u, h] of K) P.push(x + Math.cos(t) * (r + h * .022), y + Math.sin(t) * (r + h * .022), u * w * e); } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const q = i * 5 + k; I.push(q, q + 1, q + 5, q + 1, q + 6, q + 5, q, q + 5, q + 1, q + 1, q + 5, q + 6); }
    const J = []; for (let i = 0; i < I.length; i += 6) J.push(I[i], I[i + 1], I[i + 2]); void J; const A = [], B = []; for (let i = 0; i < I.length; i += 12) { A.push(...I.slice(i, i + 6)); B.push(...I.slice(i + 6, i + 12)); } for (const [Q, s] of [[A, 0], [B, .004]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.map((p, i) => (s && i % 3 === 1 ? p - s : p)), 3)); g.setIndex(Q); g.computeVertexNormals(); this.pon(g, c, a); } return this; }
  une() { const g = mergeGeometries(this.L); g.computeBoundingSphere(); return g; }
}

/* ───────── los modelos ───────── */
function motor(T, x, y, k, col = '#5c6064') {
  T.cuerpo([[x - .2 * k, y, .05, .07, 3], [x - .15 * k, y, .1 * k, .115, 3], [x + .06 * k, y - .005, .105 * k, .12, 3], [x + .15 * k, y, .07, .09, 3], [x + .18 * k, y, .03, .05, 3]], col, ALU); for (const z of [-1, 1]) T.barra(v(x - .07 * k, y, z * .1), v(x - .07 * k, y, z * .135), .075 * k, '#2a2c2f', NEGM, .068 * k, 18);
  const a = v(x + .08 * k, y + .06), b = v(x + .17 * k, y + .27 * k); T.barra(a, b, .06, '#4a4d50', ALU, .058, 12); const n = T.q > .7 ? 7 : 3; for (let i = 1; i <= n; i++) { const p = a.clone().lerp(b, .2 + .7 * i / n), d = b.clone().sub(a).normalize().multiplyScalar(.0045); T.barra(p.clone().sub(d), p.clone().add(d), .082, '#6c7074', ALU, .082, 12); }
  T.caja(b.clone().add(v(.005, .02)), v(.12, .06, .13), '#33363a', NEGM, -.4);
}
function escape(T, x0, y0, alto) { const E = alto ? [v(x0, y0, .03), v(x0 + .12, y0 - .06, .1), v(x0 + .02, y0 - .02, .16), v(-.28, .52, .15)] : [v(x0, y0, .03), v(x0 + .13, y0 - .13, .07), v(x0 + .08, .24, .11), v(-.1, .2, .14), v(-.3, .25, .15)]; T.tubo(E, .017, alto ? '#2b2d30' : '#c2c5c7', alto ? NEGM : CRO); const a = E[E.length - 1], b = a.clone().add(alto ? v(-.36, .13, 0) : v(-.48, .07, .01)); T.barra(a, a.clone().lerp(b, .12), .02, '#a9adb0', CRO, .04, 14); T.barra(a.clone().lerp(b, .12), b, .042, '#2a2c2f', NEGM, .046, 14); T.barra(b, b.clone().add(b.clone().sub(a).setLength(.012)), .03, '#0a0a0b', PLA, .03, 10); T.caja(a.clone().lerp(b, .5).add(v(0, .008, .04)), v(.24, .05, .012), '#aeb2b5', CRO, alto ? .34 : .14); }
const placa = (T, x, y, rz) => { T.caja(v(x, y), v(.012, .13, .21), '#e8b70f', PLA, rz); T.caja(v(x - .007, y + .012), v(.006, .035, .16), '#17181a', PLA, rz); };
const PAT = (T, y) => { T.barra(v(-.02, y, -.28), v(-.02, y, .28), .014, '#17181a', GOM); T.barra(v(-.02, y, -.29), v(-.02, y, -.19), .02, '#17181a', GOM); T.barra(v(-.02, y, .19), v(-.02, y, .29), .02, '#17181a', GOM); T.barra(v(-.04, y + .02, -.12), v(-.22, .02, -.26), .011, '#2b2d30', NEGM); };
function trasera(T, m) { T.rueda(m.wr, m.r, m.ge, m.t === 'calle' || m.t === 'doble'); if (m.t !== 'calle') T.disco(m.wr, m.r, .062); else T.barra(v(m.wr, m.r, .02), v(m.wr, m.r, .075), .07, '#8b8f93', ALU, .06, 18); }
function basculante(T, m, x, y) { for (const z of [-.085, .085]) { T.barra(v(x, y, z), v(m.wr, m.r, z), .02, '#2a2c2f', NEGM, .016); const s = v(m.wr + .06, m.r + .02, z * 1.25), a = v(-.38, .7, z * 1.15); T.barra(s, a, .013, '#c2c5c7', CRO); if (T.q > .7) for (let i = 0; i < 9; i++) { const p = s.clone().lerp(a, .28 + i * .07), d = a.clone().sub(s).setLength(.006); T.barra(p.clone().sub(d), p.clone().add(d), .028, '#b3161b', NEGM, .028, 10); } else T.barra(s.clone().lerp(a, .25), s.clone().lerp(a, .9), .026, '#701215', NEGM); } T.caja(v((x + m.wr) / 2, (y + m.r) / 2 + .02, -.1), v(Math.hypot(x - m.wr, y - m.r) * .92, .075, .02), '#1c1d20', PLA, Math.atan2(y - m.r, x - m.wr)); }
function cuerpoMoto(m, q) {
  const T = new Taller(q); trasera(T, m);
  if (m.t === 'scooter') {
    T.cuerpo([[-.86, .8, .02, .05], [-.78, .74, .1, .13], [-.55, .66, .16, .175, 2.8], [-.3, .6, .18, .17, 2.8], [-.12, .52, .2, .14, 2.8], [-.05, .42, .16, .12, 3]], '#fff', PIN); T.cuerpo([[-.14, .3, .05, .17, 4], [.1, .285, .04, .185, 4], [.34, .3, .045, .17, 4], [.44, .36, .05, .15, 4]], '#1b1c1f', PLA);
    T.cuerpo([[-.74, .81, .025, .1, 3], [-.5, .815, .045, .145, 3], [-.24, .79, .045, .135, 3], [-.04, .77, .03, .09, 3]], '#141517', CUE); T.cuerpo([[-.6, .3, .1, .05, 3], [-.4, .3, .12, .07, 3], [-.12, .3, .08, .06, 3]], '#3b3e42', ALU, -.1); T.barra(v(-.32, .27, .15), v(-.8, .4, .16), .05, '#2a2c2f', NEGM, .055, 14);
    T.cuerpo([[-.89, .76, .03, .06, 3], [-.86, .76, .045, .11, 3], [-.8, .76, .03, .12, 3]], '#8f0b0e', VID); T.tubo([v(-.5, .84, -.16), v(-.8, .9, -.13), v(-.86, .9, 0), v(-.8, .9, .13), v(-.5, .84, .16)], .012, '#8b8f93', ALU); T.guarda(m.wr, m.r, m.r + .03, .07, 1.5, 3.3, '#1b1c1f', PLA); placa(T, -.88, .56, .25); PAT(T, .285); return T.une();
  }
  const d = m.t === 'doble', n = m.t === 'naked', y0 = d ? .44 : .38; motor(T, .06, y0, d ? .95 : 1, m.t === 'calle' ? '#7a7e82' : '#3a3d41'); basculante(T, m, -.14, .4); PAT(T, .3);
  /* chasis: tubo principal, cuna y subchasis */
  for (const [a, b] of [[v(.36, .9), v(-.08, .7)], [v(.34, .82), v(.24, .3)], [v(-.1, .72), v(-.12, .32)]]) T.barra(a, b, .02, '#1d1e21', NEGM); for (const z of [-.08, .08]) { T.barra(v(.24, .3, z), v(-.12, .3, z), .013, '#1d1e21', NEGM); T.barra(v(-.1, .7, z), v(-.74, .76, z), .013, '#1d1e21', NEGM); } escape(T, .25, y0 + .26, d);
  T.barra(v(.02, .62, -.1), v(.02, .62, .1), .055, '#1b1c1f', PLA, .055, 14);
  if (m.t === 'calle') {
    T.cuerpo([[-.1, .8, .03, .05], [-.05, .83, .075, .1], [.08, .86, .105, .135], [.24, .88, .105, .135], [.34, .89, .07, .09], [.38, .89, .03, .04]], '#fff', PIN); T.barra(v(.13, .955), v(.13, .975), .035, '#c2c5c7', CRO, .035, 16); for (const s of [-1, 1]) { T.cuerpo([[-.42, .62, .02, .015], [-.36, .63, .08, .022], [-.2, .62, .1, .025], [-.06, .61, .06, .02], [-.03, .61, .02, .012]], '#fff', PIN, s * .115); T.cuerpo([[-.04, .84, .012, .006], [.08, .855, .022, .01], [.26, .88, .012, .006]], '#e6e6e2', PLA, s * .134); }
    T.cuerpo([[-.76, .81, .03, .09, 3], [-.6, .81, .045, .125, 3], [-.3, .795, .045, .125, 3], [-.08, .805, .04, .1, 3], [-.03, .81, .02, .07, 3]], '#121315', CUE); T.guarda(m.wr, m.r, m.r + .05, .07, .9, 3.0, '#c2c5c7', CRO); T.tubo([v(-.6, .82, -.13), v(-.84, .86, -.12), v(-.9, .88, 0), v(-.84, .86, .12), v(-.6, .82, .13)], .011, '#c2c5c7', CRO); for (const x of [-.7, -.78, -.86]) T.barra(v(x, .86, -.12), v(x, .86, .12), .008, '#c2c5c7', CRO); T.bola(v(-.82, .73), v(.035, .035, .06), '#8f0b0e', VID); placa(T, -.86, .6, .25);
  } else if (n) {
    T.cuerpo([[-.12, .79, .03, .05], [-.05, .83, .08, .1], [.1, .88, .125, .155], [.24, .9, .12, .16], [.36, .88, .07, .1], [.42, .87, .03, .05]], '#fff', PIN); T.barra(v(.12, .99), v(.12, 1.008), .03, '#26282b', NEGM, .03, 14); for (const s of [-1, 1]) { T.cuerpo([[.0, .74, .015, .01], [.16, .76, .08, .025], [.34, .74, .1, .035], [.44, .74, .05, .02], [.48, .75, .015, .01]], '#1b1c1f', PLA, s * .15); T.cuerpo([[-.4, .7, .015, .01], [-.28, .67, .06, .022], [-.08, .66, .08, .028], [.02, .7, .03, .012]], '#1b1c1f', PLA, s * .12); }
    T.cuerpo([[-.4, .84, .03, .1, 3], [-.24, .79, .045, .13, 3], [-.1, .795, .04, .11, 3], [-.05, .82, .02, .07, 3]], '#121315', CUE); T.cuerpo([[-.8, .94, .012, .04, 3], [-.66, .9, .03, .1, 3], [-.46, .865, .035, .115, 3], [-.38, .85, .02, .1, 3]], '#121315', CUE); T.cuerpo([[-.86, .92, .015, .02], [-.74, .85, .045, .075], [-.52, .77, .06, .12], [-.34, .73, .05, .115], [-.2, .72, .02, .08]], '#fff', PIN); T.cuerpo([[-.88, .88, .012, .03, 3], [-.85, .875, .025, .055, 3], [-.8, .87, .02, .06, 3]], '#8f0b0e', VID); T.barra(v(-.7, .8), v(-.9, .58), .012, '#1b1c1f', PLA); T.guarda(m.wr, m.r, m.r + .035, .065, 1.7, 2.7, '#1b1c1f', PLA); placa(T, -.9, .6, .4); T.cuerpo([[.02, .29, .02, .03], [.12, .27, .05, .11], [.26, .33, .08, .1], [.3, .4, .03, .05]], '#1b1c1f', PLA);
  } else {
    T.cuerpo([[-.14, .81, .02, .05], [-.04, .85, .06, .085], [.12, .92, .1, .12], [.24, .95, .1, .125], [.32, .94, .04, .06]], '#fff', PIN); T.barra(v(.18, 1.035), v(.18, 1.06), .03, '#17181a', PLA, .03, 14); for (const s of [-1, 1]) { T.cuerpo([[.02, .82, .02, .01], [.2, .84, .1, .025], [.38, .8, .14, .035], [.48, .82, .06, .02]], '#fff', PIN, s * .13); T.cuerpo([[-.56, .82, .015, .01], [-.4, .77, .06, .02], [-.18, .74, .08, .022], [-.06, .78, .03, .012]], '#fff', PIN, s * .11); }
    T.cuerpo([[-.72, .89, .02, .07, 3], [-.5, .86, .035, .11, 3], [-.24, .825, .045, .12, 3], [-.02, .87, .035, .09, 3], [.08, .92, .015, .05, 3]], '#121315', CUE); T.cuerpo([[-1.0, .93, .008, .05, 3], [-.8, .88, .016, .085, 3], [-.56, .83, .02, .1, 3]], '#fff', PIN); T.bola(v(-.88, .87), v(.03, .03, .055), '#8f0b0e', VID); placa(T, -.9, .72, .35); T.cuerpo([[0, .3, .02, .05], [.1, .28, .03, .1], [.24, .34, .06, .09]], '#7a7e82', ALU);
  }
  return T.une();
}
/* la dirección: horquilla, rueda delantera, manubrio, farola, tablero y espejos. EJE: por dónde gira */
const PUNO = v(.3, 1.02, .33), TIJA = v(.34, .93); export const EJE = m => { const a = v(m.wf - .03, m.r), d = TIJA.clone().sub(a).normalize(); return [a, d]; };
function direccion(m, q) {
  const T = new Taller(q), [, d] = EJE(m), eje = v(m.wf, m.r), sc = m.t === 'scooter', doble = m.t === 'doble', cal = m.t === 'calle', alto = sc ? v(.4, .78) : TIJA; T.rueda(m.wf, m.r, m.ge * (doble ? .86 : .9), cal || doble); if (!cal) T.disco(m.wf, m.r, -.06); else T.barra(v(m.wf, m.r, -.075), v(m.wf, m.r, -.02), .06, '#8b8f93', ALU, .07, 18);
  for (const z of [-.085, .085]) { const a = v(eje.x, eje.y, z), b = v(alto.x, alto.y, z), k = a.clone().lerp(b, .48); T.barra(a, k, .024, doble ? '#1b1c1f' : '#6c7074', doble ? PLA : ALU, .023); T.barra(k, b, .017, '#c9cdd0', CRO); if (doble && q > .7) for (let i = 0; i < 9; i++) { const p = k.clone().lerp(b, i * .06), e = d.clone().multiplyScalar(.007); T.barra(p.clone().sub(e), p.clone().add(e), .028, '#17181a', GOM, .028, 10); } }
  T.caja(alto.clone().add(v(0, .01)), v(.07, .03, .22), '#2a2c2f', NEGM, -.4); T.caja(alto.clone().lerp(eje, .22), v(.06, .03, .21), '#2a2c2f', NEGM, -.4);
  /* manubrio */
  for (const s of [-1, 1]) { const g = v(PUNO.x, PUNO.y, PUNO.z * s); T.tubo([v(alto.x + .01, sc ? .98 : .955, 0), v(alto.x + .02, sc ? .99 : .965, s * .07), v(.36, 1.02, s * .19), v(.325, 1.022, s * .27), g], .011, sc ? '#1b1c1f' : cal ? '#c2c5c7' : '#26282b', cal ? CRO : NEGM); T.barra(v(.315, 1.021, s * .27), v(.296, 1.018, s * .385), .018, '#0f1011', GOM); T.barra(v(.35, 1.015, s * .26), v(.37, 1.0, s * .37), .006, '#b9bdc0', CRO); T.caja(v(.34, 1.03, s * .25), v(.05, .04, .04), '#17181a', PLA);
    T.barra(v(.345, 1.03, s * .22), v(.335, 1.17, s * .3), .006, '#17181a', NEGM); T.bola(v(.33, 1.2, s * .33), v(.014, .042, .06), '#17181a', PLA); T.bola(v(.322, 1.2, s * .33), v(.01, .035, .052), '#aebac2', CRO); const xi = sc ? .5 : doble ? .5 : .46; T.barra(v(xi - .04, .86, s * .09), v(xi - .04, .86, s * .17), .006, '#17181a', PLA); T.bola(v(xi - .04, .86, s * .185), v(.032, .022, .025), '#d9781a', VID); }
  if (sc) { T.cuerpo([[.3, .99, .03, .09], [.36, 1.0, .06, .15], [.43, .98, .06, .13], [.48, .96, .02, .05]], '#fff', PIN); T.cuerpo([[.36, .66, .24, .17, 3], [.42, .64, .26, .185, 3], [.5, .62, .2, .13, 2.6], [.56, .6, .1, .06]], '#fff', PIN); T.cuerpo([[.33, .64, .22, .15, 3], [.37, .64, .25, .17, 3], [.4, .64, .24, .16, 3]], '#1b1c1f', PLA); T.bola(v(.535, .74), v(.04, .05, .085), '#e9f0f3', VID); }
  else if (cal) { T.bola(v(.44, .9), v(.1, .085, .085), '#26282b', NEGM); T.bola(v(.475, .9), v(.075, .076, .076), '#e9f0f3', VID); T.pon(new THREE.TorusGeometry(.079, .008, 6, Math.round(26 * q)).rotateY(Math.PI / 2), '#c2c5c7', CRO, new THREE.Matrix4().makeTranslation(.48, .9, 0)); T.cuerpo([[.36, .99, .02, .05], [.4, 1.01, .035, .085, 3], [.44, 1.0, .02, .06]], '#1b1c1f', PLA); }
  else if (doble) { T.cuerpo([[.4, 1.0, .08, .09, 3], [.45, .97, .14, .13, 3], [.51, .93, .13, .11, 3], [.55, .9, .06, .05]], '#fff', PIN); T.cuerpo([[.5, .9, .05, .07, 3], [.55, .89, .055, .075, 3], [.575, .885, .03, .04, 3]], '#e9f0f3', VID); T.cuerpo([[.3, .78, .008, .05, 3], [.55, .8, .014, .075, 3], [.8, .76, .012, .07, 3], [1.02, .68, .006, .04, 3]], '#fff', PIN); }
  else { T.cuerpo([[.36, .98, .06, .07, 3], [.41, .96, .11, .11, 2.8], [.49, .91, .1, .1, 2.6], [.55, .87, .04, .04]], '#fff', PIN); T.cuerpo([[.46, .88, .045, .075, 2.8], [.53, .87, .055, .08, 2.8], [.565, .86, .025, .04]], '#e9f0f3', VID); T.cuerpo([[.33, 1.03, .012, .05, 3], [.37, 1.05, .035, .08, 3], [.42, 1.06, .02, .06, 3]], '#17181a', PLA); }
  if (!doble) T.guarda(m.wf, m.r, m.r + .028, .062, .35, 2.35, '#fff', PIN); return T.une();
}

/* ───────── quien va montado, visto de lejos (de cerca lo pone jinete.js) ───────── */
function bulto() {
  const T = new Taller(.45), r = '#5b5f68', j = '#23293a', p = '#7a5138'; T.cuerpo([[-.24, 1.02, .16, .13], [-.14, 1.14, .3, .18], [-.02, 1.22, .28, .19], [.05, 1.26, .14, .12]], r, [1, .9, 0]); T.bola(v(.0, 1.66), v(.145, .15, .13), '#fff', [0, .3, 0]);
  for (const s of [-1, 1]) { const h = v(-.13, .9, s * .1), k = v(.24, .74, s * .19), a = v(.02, .36, s * .2), o = v(-.02, 1.4, s * .2), c = v(.1, 1.15, s * .32), m = v(.27, 1.05, s * .33); T.barra(h, k, .08, j, CUE, .062); T.barra(k, a, .06, j, CUE, .045); T.cuerpo([[-.06, .33, .04, .045], [.08, .32, .045, .05], [.2, .3, .02, .035]], '#1a1a1c', CUE, s * .2); T.barra(o, c, .055, r, [1, .9, 0], .045); T.barra(c, m, .045, r, [1, .9, 0], .036); T.bola(m, v(.045, .035, .045), p, CUE); } return T.une();
}
/* casco cerrado con su visor, para la cabeza que deje la postura; centro en el origen, mirando a +x */
export function casco() { const T = new Taller(1); T.bola(v(0, 0), v(.142, .145, .123), '#fff', [1, .22, .1]); T.cuerpo([[-.11, -.05, .06, .075], [0, -.075, .085, .118], [.1, -.085, .06, .1], [.155, -.09, .03, .05]], '#fff', [1, .22, .1]); T.bola(v(.01, .012), v(.15, .1, .131), '#0c0f13', VID, [Math.PI - 1.15, 2.3, .95, 1.05]); return T.une(); }

/* ───────── dibujarlas ───────── */
let grupo = null, R = null; const TOPE = 90, cT = new THREE.Color(), m4 = new THREE.Matrix4(), mg = new THREE.Matrix4(), mt = new THREE.Matrix4(), dir = new THREE.Vector3();
export function materialMoto() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.1 });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMat;\nattribute vec2 aRueda;\nattribute float aRod;\nvarying vec2 vAca;\nvec2 rodar( vec2 p ) { float c = cos( aRod ), s = sin( aRod ); return vec2( p.x * c + p.y * s, p.y * c - p.x * s ); }').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tif ( aRueda.y > 0. ) objectNormal.xy = rodar( objectNormal.xy );').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tif ( aRueda.y > 0. ) transformed.xy = rodar( transformed.xy - aRueda ) + aRueda;').replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\n\tvColor *= mix( vec3( 1. ), instanceColor, aMat.x );\n#endif\n\tvAca = aMat.yz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAca;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vAca.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vAca.y;'); }; return m;
}
export const instancia = (geo, mat, n, nombre) => { const i = new THREE.InstancedMesh(geo, mat, n); if (geo.attributes.aRueda) geo.setAttribute('aRod', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); i.count = 0; i.visible = false; i.frustumCulled = false; i.castShadow = true; i.receiveShadow = true; i.matrixAutoUpdate = false; i.userData.sinChoque = true; i.name = nombre; grupo.add(i); return i; };
/* motos aparcadas: L = [{ p: [x, y], z, dir: [dx, dy] }]. Van todas en una sola malla fija, con su color ya puesto; quien la pide la cuelga de su grupo */
export function motosAparcadas(L, detalle) {
  const lejos = MOTOS.map(m => [cuerpoMoto(m, detalle || .42), direccion(m, detalle || .42)]), G0 = [], X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(), M = new THREE.Matrix4(), c = new THREE.Color();
  L.forEach((q, i) => { const l = Math.hypot(q.dir[0], q.dir[1]), k = (i * 7 + (i >> 2)) % 4; c.setHex(COLMOTO[(i * 5 + (i >> 1)) % COLMOTO.length]); X.set(q.dir[0] / l, 0, -q.dir[1] / l); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z).setPosition(q.p[0], q.z, -q.p[1]);
    for (const g0 of lejos[k % MOTOS.length]) { const g = g0.clone().applyMatrix4(M), C = g.attributes.color, a = g.attributes.aMat; for (let j = 0; j < C.count; j++) { const f = a.getX(j); C.setXYZ(j, C.getX(j) * (1 + (c.r - 1) * f), C.getY(j) * (1 + (c.g - 1) * f), C.getZ(j) * (1 + (c.b - 1) * f)); } g.deleteAttribute('aRod'); g.deleteAttribute('aRueda'); G0.push(g); } });
  const g = mergeGeometries(G0); g.setAttribute('aRueda', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.setAttribute('aRod', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, materialMoto()); m.name = 'motos-aparcadas'; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 380; return m;
}
function prepara() {
  grupo = new THREE.Group(); grupo.name = 'motos'; grupo.userData.sinChoque = true; const mat = materialMoto(); R = { mat, niv: [1, .42].map((q, n) => MOTOS.map(m => ({ c: instancia(cuerpoMoto(m, q), mat, n ? TOPE : 24, 'moto-' + m.id), d: instancia(direccion(m, q), mat, n ? TOPE : 24, 'moto-dir-' + m.id), eje: EJE(m) }))), bulto: instancia(bulto(), mat, TOPE, 'motorista'), casco: instancia(casco(), mat, 40, 'casco'), jin: null }; G.scene.add(grupo);
}
/* jinete.js avisa cuando tiene la figura de verdad: mallas ya en postura, en el marco de la moto, y dónde queda la cabeza */
export function ponJinete(mallas, cabeza) { if (!grupo) prepara(); R.jin = { L: mallas.map(([g, m, ropa]) => ({ im: instancia(g, m, 24, 'motorista-3d'), ropa })), cabeza }; }
const mete = (im, m, c, rod) => { if (im.count >= im.instanceMatrix.count) return false; im.setMatrixAt(im.count, m); if (Array.isArray(c)) cT.setRGB(...c); else cT.setHex(c); { const a = im.geometry.attributes.aRod; if (a) a.array[im.count] = rod || 0; } im.setColorAt(im.count++, cT); return true; };
export function updateMotos(cam, L, mio) {
  if (!grupo) { if (!L.length && !mio) return; prepara(); } const T = grupo.children; for (const i of T) i.count = 0; const px = cam.position.x, py = cam.position.y, pz = cam.position.z; cam.getWorldDirection(dir);
  const una = c => { const E = c.m.elements, dx = E[12] - px, dy = E[13] - py, dz = E[14] - pz, d = Math.hypot(dx, dy, dz); if (d > 420 || (d > 30 && dx * dir.x + dy * dir.y + dz * dir.z < d * .2 - 10)) return; const n = d < 32 ? 0 : 1; let q = R.niv[n][c.k]; if (!mete(q.c, c.m, c.col, c.rod)) { q = R.niv[1][c.k]; if (!mete(q.c, c.m, c.col, c.rod)) return; }
    const [p, e] = q.eje; mg.makeTranslation(p.x, p.y, p.z).multiply(mt.makeRotationAxis(e, -(c.giro || 0))).multiply(mt.makeTranslation(-p.x, -p.y, -p.z)); mete(q.d, m4.multiplyMatrices(c.m, mg), c.col, c.rod);
    if (!c.e && c !== mio) return; if (c === mio) { if (!c.capo && R.jin) mete(R.casco, m4.multiplyMatrices(c.m, R.jin.cabeza), c.casco || 0x101114); return; }
    if (R.jin && d < 42 && mete(R.casco, m4.multiplyMatrices(c.m, R.jin.cabeza), c.casco)) { for (const { im, ropa } of R.jin.L) mete(im, c.m, ropa ? c.ropa : 0xffffff); } else mete(R.bulto, c.m, c.casco); };
  for (const c of L) if (c.moto) una(c); if (mio && mio.moto) una(mio);
  for (const i of T) { i.visible = i.count > 0; if (i.visible) for (const a of [i.instanceMatrix, i.instanceColor, i.geometry.attributes.aRod]) { if (!a) continue; a.clearUpdateRanges(); a.addUpdateRange(0, i.count * a.itemSize); a.needsUpdate = true; } }
}
/* motos parqueadas: L = [[punto del mapa, cota, rumbo]]. Devuelve las mallas (una por modelo y pieza), quietas y con el manubrio volteado */
export function motosQuietas(L, nombre) {
  const mat = materialMoto(), V = MOTOS.map(() => []), out = [], q = new THREE.Quaternion(), uno = new THREE.Vector3(1, 1, 1), az = (p, k) => { const s = Math.sin(p[0] * 12.99 + p[1] * 78.23 + k * 37.7) * 43758.55; return s - Math.floor(s); };
  for (const [p, z, d] of L) { let w = az(p, 1) * 12, k = 0; while (k < MOTOS.length - 1 && (w -= MOTOS[k].peso) > 0) k++; q.setFromEuler(new THREE.Euler(-.13, Math.atan2(d[1], d[0]), 0, 'YXZ')); V[k].push([new THREE.Matrix4().compose(new THREE.Vector3(p[0], z, -p[1]), q, uno), COLMOTO[(az(p, 2) * COLMOTO.length) | 0]]); }
  V.forEach((l, k) => { if (!l.length) return; const m = MOTOS[k], [e, x] = EJE(m), giro = new THREE.Matrix4().makeTranslation(e.x, e.y, e.z).multiply(new THREE.Matrix4().makeRotationAxis(x, -.5)).multiply(new THREE.Matrix4().makeTranslation(-e.x, -e.y, -e.z));
    for (const [g, dir] of [[cuerpoMoto(m, .42), 0], [direccion(m, .42), 1]]) { if (g.attributes.aRueda) g.setAttribute('aRod', new THREE.InstancedBufferAttribute(new Float32Array(l.length), 1)); const i = new THREE.InstancedMesh(g, mat, l.length); l.forEach(([M, col], j) => { i.setMatrixAt(j, dir ? new THREE.Matrix4().multiplyMatrices(M, giro) : M); i.setColorAt(j, new THREE.Color(col)); }); i.castShadow = i.receiveShadow = true; i.matrixAutoUpdate = false; i.name = nombre; i.computeBoundingSphere(); out.push(i); } });
  return out;
}
