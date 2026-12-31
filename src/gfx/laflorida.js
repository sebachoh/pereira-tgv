/* ───────── La Florida, corregimiento de Pereira, en el valle del río Otún ─────────
   El pueblo queda al sur del mapa. Este módulo le pone suelo propio a un cuadro de 1.200 × 1.200 m que casa con los nudos del relieve
   lejano (300 m), y levanta encima sus calles, sus casas, las canchas, la piscina, el río y la terminal de buses.
   De dónde sale (tools/laflorida.py → lafloridadata.js): el relieve, de Terrain Tiles; calles, plantas de casas, canchas, piscina y ríos,
   de OpenStreetMap; los colores y los techos, a ojo, de la foto aérea y de las fotos del pueblo (casas bajas de color con techo de zinc y de teja).
   Aproximado: el alto de las casas, las fachadas, los cultivos y los árboles. El letrero de la entrada y sus bancas son un añadido del juego. */
import { construyePueblo, enPueblo, viaPropia, vedado, CENTROS, CAPILLA } from './lafloridapueblo.js';
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise, hash2 } from '../util.js';
import { W, gzFar, M as META } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { tex } from './landmarks.js';
import { Buf, box, cyl, beam, drape } from './victoria.js';
import { dentro, dlinea, caja, cancha, centro } from './bloques.js';
import { mergeStatic } from './merge.js';
import { arbol } from './arboles.js';
import { copas } from './matecana.js';
import { aguaViva } from './post.js';
import { FLO_DATA as D } from './lafloridadata.js';

const X0 = D.x0, Y0 = D.y0, PS = D.ps, N = D.n, X1 = X0 + (N - 1) * PS, Y1 = Y0 + (N - 1) * PS;
export const FLO = { ready: false, listo: false, group: null, H: null, casas: 0, tri: 0, sitio: null };
const lin = v => Math.pow(clamp(v, 0, 1), 2.2), abre = (v, n) => { const P = []; for (let k = n; k < v.length; k += 2) P.push([X0 + v[k] / 10, Y0 + v[k + 1] / 10]); return P; };
const RIO = [], ANCHO = [7.5, 1.6], VIA = [3.1, 2.3, 1.7, .8];
const LOTE = [[12144, -2744], [12166, -2742], [12200, -2752], [12226, -2763], [12208, -2784], [12178, -2796], [12164, -2776]];   /* la terminal: explanada de tierra donde dan la vuelta los buses */

export function sueloFlo(x, y) {
  const H = FLO.H, fx = clamp((x - X0) / PS, 0, N - 1.0001), fy = clamp((y - Y0) / PS, 0, N - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * N + i, a = H[k], d = H[k + N + 1];
  return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + N]) * u + (H[k + N] - a) * v;
}
export function prepLaFlorida() {
  const s = atob(D.H), H = FLO.H = new Float32Array(N * N); for (let k = 0; k < N * N; k++) H[k] = D.z0 + (s.charCodeAt(k * 2) + s.charCodeAt(k * 2 + 1) * 256) / 100;
  const nudo = (P, m, f) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } for (let j = Math.max(0, Math.floor((y0 - m - Y0) / PS)); j <= Math.min(N - 1, Math.ceil((y1 + m - Y0) / PS)); j++) for (let i = Math.max(0, Math.floor((x0 - m - X0) / PS)); i <= Math.min(N - 1, Math.ceil((x1 + m - X0) / PS)); i++) f(j * N + i, X0 + i * PS, Y0 + j * PS); };
  /* terrazas: la terminal, las canchas y la piscina */
  for (const P of [LOTE, CAPILLA, ...D.canchas.map(c => abre(c, 0)), ...D.piscina.map(c => abre(c, 0))]) { const c = centro(P), z = sueloFlo(c[0], c[1]); nudo(P, 40, (k, x, y) => { const w = dentro(x, y, P) ? 1 : 1 - smooth(12, 38, dlinea(x, y, P, true)); if (w > 0) H[k] = lerp(H[k], z, w); }); }
  /* el cauce: baja siempre en el sentido del agua, y las orillas se acomodan a él */
  for (const r of D.rios) { const P0 = abre(r, 1), P = [P0[0]]; for (let k = 1; k < P0.length; k++) { const a = P0[k - 1], b = P0[k], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let q = 1; q <= n; q++) P.push([lerp(a[0], b[0], q / n), lerp(a[1], b[1], q / n)]); }
    let Z = P.map(p => { let m = 1e9; for (const [dx, dy] of [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]]) m = Math.min(m, sueloFlo(p[0] + dx, p[1] + dy)); return m; });
    for (let k = 1; k < Z.length; k++) Z[k] = Math.min(Z[k], Z[k - 1]); for (let it = 0; it < 20; it++) Z = Z.map((z, k) => (Z[Math.max(0, k - 1)] + z * 2 + Z[Math.min(Z.length - 1, k + 1)]) / 4); RIO.push({ P, Z, hw: ANCHO[r[0]], c: r[0] }); }
  for (const R of RIO) nudo(R.P, 45, (k, x, y) => { let d = 1e9, z = 0; for (let q = 0; q < R.P.length; q++) { const e = Math.hypot(R.P[q][0] - x, R.P[q][1] - y); if (e < d) { d = e; z = R.Z[q]; } } const m = R.c ? 16 : 26; if (d < m + 16) H[k] = Math.min(H[k], lerp(z - (R.c ? .5 : 1.2), Math.max(H[k], z), smooth(R.hw + 4, m + 14, d))); });
  /* costura con el relieve lejano */
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X0 + i * PS, y = Y0 + j * PS, w = smooth(0, 130, Math.min(x - X0, X1 - x, y - Y0, Y1 - y)), k = j * N + i; if (w < 1) H[k] = lerp(gzFar(x, y), H[k], w); }
  (W.pads = W.pads || []).push({ x0: X0, y0: Y0, x1: X1, y1: Y1, top: sueloFlo, cut: sueloFlo });
  if (TERR.far) { const g = TERR.far.geometry, p = g.attributes.position, I = g.index.array, out = [], en = k => p.getX(k) > X0 - 1 && p.getX(k) < X1 + 1 && -p.getZ(k) > Y0 - 1 && -p.getZ(k) < Y1 + 1; for (let k = 0; k < I.length; k += 3) if (!(en(I[k]) && en(I[k + 1]) && en(I[k + 2]))) out.push(I[k], I[k + 1], I[k + 2]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); }
  FLO.listo = true;
}

/* ───────── el suelo: potreros, eras de cultivo y monte ───────── */
const era = (x, y) => { const i = Math.floor((x * .94 + y * .34) / 58), j = Math.floor((y * .94 - x * .34) / 44); return hash2(i * 1.7 + 3, j * 2.3); };
function uso(x, y, casas) { let d = 1e9; for (const c of casas) d = Math.min(d, Math.hypot(c.c[0] - x, c.c[1] - y)); return d; }
function mallaSuelo(root, casas) {
  const H = FLO.H, pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), co = new Float32Array(N * N * 3), idx = [], h = (i, j) => H[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = X0 + i * PS, y = Y0 + j * PS, dx = (h(i + 1, j) - h(i - 1, j)) / (2 * PS), dy = (h(i, j + 1) - h(i, j - 1)) / (2 * PS), sl = Math.hypot(dx, dy), l = Math.hypot(sl, 1), d = uso(x, y, casas), n1 = vnoise(x / 60, y / 60), e = era(x, y);
    let r = .30 + n1 * .1, g = .47 + n1 * .1, b = .18 + n1 * .05; if (sl < .3 && d > 45 && e > .6) { const t = e > .85 ? [.47, .37, .26] : e > .74 ? [.38, .46, .2] : [.22, .42, .17]; r = t[0]; g = t[1]; b = t[2]; }
    const m = smooth(.3, .55, sl); r = lerp(r, .17, m); g = lerp(g, .33, m); b = lerp(b, .14, m); const u = 1 - smooth(6, 20, d); r = lerp(r, .47, u * .6); g = lerp(g, .46, u * .6); b = lerp(b, .36, u * .6);
    const w = smooth(0, 220, Math.min(x - X0, X1 - x, y - Y0, Y1 - y)), nf = vnoise(x / 900, y / 900) * .08 + vnoise(x / 2600 + 3, y / 2600) * .08; r = lerp(.27 + nf, r, w); g = lerp(.40 + nf, g, w); b = lerp(.20 + nf * .6, b, w);
    pos.set([x, H[k], -y], k * 3); nor.set([-dx / l, 1 / l, dy / l], k * 3); co.set([lin(r), lin(g), lin(b)], k * 3); if (i < N - 1 && j < N - 1) idx.push(k, k + 1, k + N + 1, k, k + N + 1, k + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, TERR.mat); m.name = 'suelo-florida'; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 0; root.add(m);
}

/* ───────── materiales ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
function materiales() {
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), DS = THREE.DoubleSide; let s = 41; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const mota = (c, w, h, n, C, a, b) => { for (let k = 0; k < n; k++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect(R() * w, R() * h, a + R() * b, a + R() * b); } };
  /* fachada de cuatro vanos de 3,2 m por 3 m de alto: el tinte de cada casa va por vértice, y las puertas y ventanas llevan su color */
  const fachada = tex(1024, 256, (c, w, h) => { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, w, h); mota(c, w, h, 900, ['rgba(90,80,60,.06)', 'rgba(255,255,255,.2)'], 3, 12); c.fillStyle = 'rgba(70,60,50,.5)'; c.fillRect(0, h - 62, w, 62);
    ['#2f6f9a', '#a8322a', '#2f7d4a', '#7a4a24'].forEach((q, k) => { const x = k * 256; c.fillStyle = '#e9e4d8'; c.fillRect(x + 28, 64, 84, 192); c.fillStyle = q; c.fillRect(x + 36, 72, 68, 184); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 69, 72, 3, 184); for (const y of [84, 170]) for (const a of [42, 76]) c.strokeRect(x + a, y, 22, y < 100 ? 70 : 74); c.fillStyle = '#e9e4d8'; c.fillRect(x + 142, 76, 92, 104); c.fillStyle = q; c.fillRect(x + 148, 82, 80, 92); c.fillStyle = '#1f2a30'; c.fillRect(x + 164, 88, 48, 80); c.fillStyle = q; c.fillRect(x + 186, 88, 4, 80); c.fillRect(x + 164, 124, 48, 4); }); });
  const zinc = tex(256, 256, (c, w, h) => { for (let x = 0; x < w; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, '#9d9d9d'); g.addColorStop(.5, '#f2f2f2'); g.addColorStop(1, '#9d9d9d'); c.fillStyle = g; c.fillRect(x, 0, 16, h); } mota(c, w, h, 70, ['rgba(90,50,30,.16)', 'rgba(40,40,40,.12)'], 6, 40); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 126, w, 2); });
  const asf = tex(256, 256, (c, w, h) => { c.fillStyle = '#5d5d5c'; c.fillRect(0, 0, w, h); mota(c, w, h, 5000, ['rgba(20,20,22,.2)', 'rgba(170,170,165,.14)'], 1, 3); }), tie = tex(256, 256, (c, w, h) => { c.fillStyle = '#9b8a72'; c.fillRect(0, 0, w, h); mota(c, w, h, 5000, ['rgba(70,55,40,.2)', 'rgba(215,200,175,.18)', 'rgba(120,105,85,.25)'], 1, 6); });
  const of = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 3 });
  return { fach: std({ map: rep(fachada), vertexColors: true, side: DS }), techo: std({ map: rep(zinc), vertexColors: true, side: DS, roughness: .65, metalness: .1 }), asf: std({ map: rep(asf), ...of(2) }), tie: std({ map: rep(tie), ...of(1) }), blanco: std({ color: 0xf2efe6 }), concreto: std({ color: 0xaaa79d }), madera: std({ color: 0x7a5231 }), teja: std({ color: 0xa4552f }), azul: std({ color: 0x2f7fb8, roughness: .5 }), rojo: std({ color: 0xc23a2b, roughness: .5 }), amar: std({ color: 0xe3b52c, roughness: .5 }), verde: std({ color: 0x2f7d4a, roughness: .5 }), negro: std({ color: 0x1b1c1e, roughness: .6 }), vidrio: std({ color: 0x25333c, roughness: .15, metalness: .3 }), pisc: aguaViva(std({ map: tex(512, 256, (c, w, h) => { c.fillStyle = '#4fc3dd'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; for (let x = 0; x < w; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = 'rgba(20,60,120,.75)'; for (const y of [48, 122, 196]) c.fillRect(30, y, w - 60, 12); }), roughness: .07, metalness: .05, envMapIntensity: 1.1 }), .35, .04), agua: aguaViva(std({ color: 0x4f6f62, roughness: .1, metalness: .1, envMapIntensity: 1.1, transparent: true, opacity: .9 }), .9, .11), espuma: std({ color: 0xe4ece8, transparent: true, opacity: .26, ...of(2) }), playa: std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8d8a80'; c.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { const g = 105 + R() * 90 | 0; c.fillStyle = `rgb(${g},${g - 3},${g - 12})`; c.beginPath(); c.ellipse(R() * w, R() * h, 3 + R() * 8, 2 + R() * 5, R() * 3, 0, 7); c.fill(); } })), side: DS, ...of(2) }), piedra: std({ color: 0x8b8982, roughness: 1, flatShading: true }) };
}

/* ───────── casas ───────── */
const PINTA = [[1, .98, .92], [.98, .9, .68], [.72, .88, .92], [.95, .72, .6], [.78, .9, .72], [1, .82, .5], [.93, .93, .95], [.88, .78, .92]], TECHO = [[.62, .63, .62], [.72, .73, .72], [.5, .5, .49], [.66, .3, .2], [.62, .34, .24], [.7, .24, .2]].map(c => c.map(lin));
function casa(Bm, Bt, C, k) {
  const { P, cj } = C, n = P.length, r = hash2(k * 1.31, 7.7), r2 = hash2(3.1, k * 2.17), A = cj.L * cj.W, dos = r2 > .8 && A > 60 && A < 260, h = (dos ? 5.6 : 2.9) + r * .3; let zmin = 1e9, zmax = -1e9; for (const p of P) { const z = sueloFlo(p[0], p[1]); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
  const zp = zmax + .15, zt = zp + h, tin = PINTA[(r * PINTA.length) | 0].map(v => lin(v)), rt = TECHO[(hash2(k, 5.5) * TECHO.length) | 0], u0 = ((r2 * 4) | 0) / 4; C.zp = zp; C.zt = zt;
  let area = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; } const Q = area > 0 ? P : P.slice().reverse();
  for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) continue; const v = Math.max(1, Math.round(l / 3.2)) / 4 * (l < 1.6 ? .02 : 1), f = dos ? 2 : 1;
    for (let q = 0; q < f; q++) { const z0 = zp + q * h / f, z1 = zp + (q + 1) * h / f; Bm.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [u0, 0, u0 + v, 0, u0 + v, 1, u0, 1], tin); }
    if (zp - zmin > .05) Bm.quad([a[0], a[1], zmin - .6], [b[0], b[1], zmin - .6], [b[0], b[1], zp], [a[0], a[1], zp], [.02, .02, .03, .02, .03, .1, .02, .1], tin); }
  /* techo a dos aguas sobre el rectángulo que la encierra, con alero */
  const al = .55, L = cj.L / 2 + al, V = cj.W / 2 + al, cu = Math.min(V * .42, 2.6), pt = (a, b, z) => { const p = cj.pt(a, b); return [p[0], p[1], z]; }, S = Math.hypot(V, cu), zb = zt - .06;
  for (const s of [-1, 1]) { const a = pt(-L * s, V * -s, zb), b = pt(L * s, V * -s, zb), c = pt(L * s, 0, zb + cu), d = pt(-L * s, 0, zb + cu); Bt.quad(a, b, c, d, [0, 0, 2 * L / 1.8, 0, 2 * L / 1.8, S / 1.8, 0, S / 1.8], rt);
    const e = L - al; Bm.tri(pt(e * s, -(cj.W / 2) * s, zt), pt(e * s, (cj.W / 2) * s, zt), pt(e * s, 0, zb + cu - .1), [.02, .8, .03, .8, .03, .9], tin); }
}
function vias(root, M) {
  const B = [new Buf(), new Buf()];
  for (const v of D.vias) { const c = v[0], P0 = abre(v, 1); if (viaPropia(P0)) continue; const hw = VIA[c], b = B[c > 1 ? 1 : 0], V = [P0[0]]; for (let k = 1; k < P0.length; k++) { const p = P0[k - 1], q = P0[k], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5)); for (let e = 1; e <= n; e++) V.push([lerp(p[0], q[0], e / n), lerp(p[1], q[1], e / n)]); }
    const E = V.map((p, i) => { const a = V[Math.max(0, i - 1)], q = V[Math.min(V.length - 1, i + 1)], l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, nx = (q[1] - a[1]) / l, ny = -(q[0] - a[0]) / l; return [-1, 0, 1].map(s => { const x = p[0] + nx * hw * s, y = p[1] + ny * hw * s; return [x, y, sueloFlo(x, y) + .1 - c * .012]; }); });
    let s = 0; for (let i = 1; i < V.length; i++) { const l = Math.hypot(V[i][0] - V[i - 1][0], V[i][1] - V[i - 1][1]); for (let q = 0; q < 2; q++) b.quad(E[i - 1][q + 1], E[i][q + 1], E[i][q], E[i - 1][q], [(q + 1) * hw / 4, s / 4, (q + 1) * hw / 4, (s + l) / 4, q * hw / 4, (s + l) / 4, q * hw / 4, s / 4]); s += l; } }
  drape(B[1], LOTE, [], .07, (x, y) => [x / 5, y / 5], 6, sueloFlo);
  for (const [b, m, n] of [[B[0], M.asf, 'calles-florida'], [B[1], M.tie, 'caminos-florida']]) { const q = b.mesh(m, false, 0); q.name = n; q.userData.lejos = 3500; root.add(q); }
}
function rio(root, M) {
  const B = new Buf(), F = new Buf(), Y = new Buf(), g = new THREE.Group();
  for (const R of RIO) { const P = R.P, hw = R.hw, z = k => R.Z[k] - (R.c ? .1 : .15), n = k => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, q = (k, o, dz) => { const e = n(k); return [P[k][0] + e[0] * o, P[k][1] + e[1] * o, z(k) + (dz || 0)]; };
    for (let k = 1; k < P.length; k++) { B.quad(q(k - 1, hw), q(k, hw), q(k, -hw), q(k - 1, -hw)); if (!R.c) for (const s of [-1, 1]) for (let e = 0; e < 3; e++) { const an = (i, e) => { const o = hw - 1 + e * (1.3 + hash2(i * .7, s) * 1.5), p = q(i, o * s); return [p[0], p[1], Math.max(sueloFlo(p[0], p[1]) + .07, e ? -1e9 : p[2] - .4)]; }, a = an(k - 1, e), b = an(k, e), c = an(k, e + 1), d = an(k - 1, e + 1), l = [k * 2, e, k * 2 + 2, e, k * 2 + 2, e + 1, k * 2, e + 1].map(v => v * .7); Y.quad(a, b, c, d, l); } if (!R.c) for (let e = 0; e < 5; e++) { const h = hash2(k * 2.3, e + 11), o = (h - .5) * hw * 1.7, t = hash2(k, e + 31), a = .05 + t * .2, m = (u, w) => { const A = q(k - 1, w, .03), Z = q(k, w, .03); return [lerp(A[0], Z[0], u), lerp(A[1], Z[1], u), lerp(A[2], Z[2], u)]; }; F.quad(m(t * .5, o + a), m(t * .5 + .3, o + a * .4), m(t * .5 + .3, o - a * .4), m(t * .5, o - a)); }
      if (!R.c) for (let e = 0; e < 5; e++) { const h = hash2(k * 1.9, e + 4), o = (e & 1 ? 1 : -1) * hw * (e > 3 ? h * .6 : .72 + h * .5), p = q(k, o), s = .22 + Math.pow(hash2(k, e * 3.7), 2.4) * 1.15, m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, s > .7 ? 1 : 0), M.piedra); m.scale.set(s * 1.3, s * .8, s); m.rotation.y = h * 6; m.position.set(p[0], p[2] - s * .1, -p[1]); m.castShadow = false; g.add(m); } } }
  for (const [b, m] of [[Y, M.playa], [B, M.agua], [F, M.espuma]]) { const e = b.mesh(m, false, 0); e.name = 'rio-florida'; e.userData.lejos = 3000; e.userData.sinChoque = true; root.add(e); } const p = mergeStatic(g); p.userData.lejos = 900; p.traverse(o => { o.userData.lejos = 900; }); root.add(p);
}

export function buildLaFlorida() {
  if (!FLO.listo) return; const root = FLO.group = new THREE.Group(), M = materiales(); root.name = 'laflorida';
  const casas = D.casas.map(c => { const P = abre(c, 0); return { P, c: centro(P), cj: caja(P) }; }).filter(c => c.cj.L > 2.5 && c.cj.W > 2 && !dentro(c.c[0], c.c[1], LOTE) && !enPueblo(c.c));
  const todas = casas.concat(CENTROS.map(c => ({ c })));
  mallaSuelo(root, todas); vias(root, M); rio(root, M);
  const Bm = new Buf(), Bt = new Buf(); casas.forEach((c, k) => casa(Bm, Bt, c, k + 1)); FLO.casas = casas.length; for (const [b, m, n] of [[Bm, M.fach, 'casas-florida'], [Bt, M.techo, 'techos-florida']]) { const q = b.mesh(m, true, 0); q.name = n; q.userData.lejos = 4000; root.add(q); }
  const g = new THREE.Group(); g.name = 'detalle-florida';
  /* piscina y canchas */
  for (const q of D.piscina) { const P = abre(q, 0), cj = caja(P), z = sueloFlo(...centro(P)); box(g, centro(P), z - .6, cj.L + 5, cj.W + 5, .72, [cj.ux, cj.uy], M.concreto); box(g, centro(P), z, cj.L, cj.W, .15, [cj.ux, cj.uy], M.pisc, false); }
  for (const q of D.canchas) { const P = abre(q, 0), cj = caja(P), z = sueloFlo(...centro(P)), m = new THREE.Mesh(new THREE.BoxGeometry(cj.L, .3, cj.W), cancha('multi')); m.position.set(cj.pt(0, 0)[0], z, -cj.pt(0, 0)[1]); m.rotation.y = Math.atan2(cj.uy, cj.ux); m.receiveShadow = true; g.add(m); for (const s of [-1, 1]) { const p = cj.pt(s * (cj.L / 2 - .3), 0), r = cj.pt(s * (cj.L / 2 - 1.4), 0); cyl(g, p, z, .08, .08, 3.1, M.negro, 6); beam(g, [...p, z + 3], [...r, z + 3.2], .1, .1, M.negro); box(g, r, z + 2.8, .06, 1.8, 1, [cj.ux, cj.uy], M.blanco); } }
  /* la terminal: caseta, el letrero del pueblo y sus bancas; la buseta y el quiosco van en lafloridapueblo.js */
  { const z = sueloFlo(12178, -2768) + .08, d = [.975, -.22], v = [-d[1], d[0]], f = (a, b) => [12180 + d[0] * a + v[0] * b, -2770 + d[1] * a + v[1] * b];
    box(g, f(-22, 4), z - .3, 7, 3, .35, d, M.concreto); for (const a of [-25, -19]) for (const b of [2.8, 5.2]) cyl(g, f(a, b), z, .07, .07, 2.6, M.verde, 8); box(g, f(-22, 4), z + 2.6, 7.6, 3.6, .1, d, M.teja); box(g, f(-22, 5), z + .42, 5.4, .4, .06, d, M.madera); for (const a of [-24, -20]) box(g, f(a, 5), z, .1, .35, .42, d, M.negro);
    /* letras de cuerpo entero, de colores, mirando a la explanada */
    const L = 'LA FLORIDA', C = ['#c23a2b', '#e3b52c', '#2f7d4a', '#2f7fb8'], W0 = 9.4, H0 = 1.5, t = tex(1024, 164, (c, w, h) => { c.clearRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 176px "Barlow Condensed","Arial Black",sans-serif'; for (let k = 0; k < L.length; k++) { c.fillStyle = C[k % 4]; c.fillText(L[k], (k + .5) * w / L.length, h * .55); } });
    const pl = f(10, 9.5), mt = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, side: THREE.FrontSide, roughness: .5 }); for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W0, H0), mt), q = [pl[0] + v[0] * k * .05, pl[1] + v[1] * k * .05]; m.position.set(q[0], z + .45 + H0 / 2, -q[1]); m.rotation.y = Math.atan2(-v[0], v[1]) ; m.name = 'letrero'; m.userData.keep = 1; g.add(m); } box(g, pl, z - .3, W0 + .6, .9, .72, d, M.concreto);
    for (const a of [2, 17]) { const p = f(a, 7.6); box(g, p, z + .4, 1.8, .42, .06, d, M.madera); box(g, f(a, 7.86), z + .5, 1.8, .06, .45, d, M.madera); for (const s of [-.7, .7]) box(g, f(a + s, 7.6), z, .08, .4, .4, d, M.negro); }
    const p = f(2, 7.42), sa = f(2, 6.2); FLO.sitio = { puesto: { x: p[0], y: p[1], z: z + .02, h: Math.atan2(-v[0], -v[1]) }, sale: [sa[0], sa[1], z, Math.atan2(-v[0], -v[1])], llega: [...f(-12, -1), Math.atan2(d[0], d[1])] }; }
  const q = mergeStatic(g); q.traverse(o => { o.userData.lejos = 1800; }); root.add(q);
  /* árboles: de verdad junto al pueblo; copas gruesas en las laderas, el guadual del sur y las orillas del río */
  const libre = (x, y, m) => { if (vedado(x, y, m - 1.5)) return false; for (const v of VP) if (dlinea(x, y, v, false) < m) return false; for (const c of casas) if (Math.hypot(c.c[0] - x, c.c[1] - y) < c.cj.L / 2 + m) return false; return !dentro(x, y, LOTE) && ![...D.canchas, ...D.piscina].some(c => { const P = abre(c, 0); return dentro(x, y, P) || dlinea(x, y, P, true) < 5; }); }, VP = D.vias.map(v => abre(v, 1)), T = [], ESP = ['yarumo', 'platano', 'mango', 'nogal', 'urapan', 'platano', 'guayacan', 'casco', 'yarumo', 'nogal'];
  for (let y = Y0 + 10; y < Y1 - 10; y += 15) for (let x = X0 + 10; x < X1 - 10; x += 15) { const a = hash2(x * .37, y * .71), b = hash2(x * 1.1 + 3, y * .3), px = x + (a - .5) * 13, py = y + (b - .5) * 13, r = hash2(x * .9, y * 1.7), sl = Math.hypot(sueloFlo(px + 8, py) - sueloFlo(px - 8, py), sueloFlo(px, py + 8) - sueloFlo(px, py - 8)) / 16; let dr = 1e9; for (const R of RIO) if (!R.c) for (let k = 0; k < R.P.length; k += 3) dr = Math.min(dr, Math.hypot(R.P[k][0] - px, R.P[k][1] - py));
    const guad = px > 12010 && px < 12130 && py > -2950 && py < -2810 && r < .95, d = uso(px, py, todas); if (dr < 13 || !libre(px, py, 5)) continue;
    if (d < 130 && !guad) { if (r < .16) arbol(px, py, 6 + a * 6, ESP[(b * ESP.length) | 0]); } else if (guad || r < (dr < 34 ? .75 : smooth(.24, .5, sl) * .95 + .02)) T.push([px, py, guad ? 6 + a * 2.5 : 4.2 + a * 3.6, b]); }
  root.add(construyePueblo(sueloFlo));
  copas(root, T, sueloFlo); FLO.monte = T.length;
  if (META.labels && !META.labels.some(l => l[0] === 'La Florida')) META.labels.push(['La Florida', 12100, -2620, 2]);
  G.scene.add(root); root.traverse(o => { if (o.isMesh) { const x = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; FLO.tri += x / 3 * (o.count || 1); } }); FLO.ready = true;
}
