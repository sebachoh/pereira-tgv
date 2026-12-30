/* Coomnes, el detalle: las piezas en relieve que visten a coomnes.js. Todo es geometría fundida por material (una orden de dibujo cada uno):

   · relieve(): marco, alféizar y dintel de cada puerta y ventana; reja salediza en las de abajo y balconcillo de forja con su losa en las altas;
   · barra(), porton(), pilar(), faroles, matera(), cables(): el portón de arco doble y puntas de lanza, sus machones con capitel y farol, las materas y el tendido.

   Lo que se ve aquí sale de la vista de calle de la Transversal 21 (abril de 2024): ver coomnes.js. */
import * as THREE from 'three';
import { tex } from './landmarks.js';
import { hash } from './bloques.js';

const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const NEGRO = rgb('#1b1c1d'), ALU = rgb('#b9bcb8'), MAD = rgb('#30251c'), ALF = rgb('#cfc9b8'), GRIS = rgb('#8d8b83'), CAP = rgb('#a9a69a'), VERDE = rgb('#4a6a4a');
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* los materiales del detalle; O es la Obra a la que se funden */
export function detalle(O, forja) {
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .8, metalness: 0 }, o)), D = { O, n: 0 };
  D.liso = std({ vertexColors: true, side: THREE.DoubleSide }); D.hierro = std({ color: 0x17181a, roughness: .5, metalness: .35, side: THREE.DoubleSide });
  D.vidrio = std({ color: 0x141c22, roughness: .07, metalness: .55, side: THREE.DoubleSide }); D.chapa = std({ vertexColors: true, roughness: .24, metalness: .25, side: THREE.DoubleSide });
  /* reja de ventana: una vuelta es 1 m de ancho por todo el alto */
  D.jaula = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#161718'; for (let x = 0; x < w; x += 32) c.fillRect(x + 12, 0, 7, h); for (const y of [0, .3, .7, .965]) c.fillRect(0, y * h, w, 9); c.strokeStyle = '#161718'; c.lineWidth = 5; for (let x = 32; x < w; x += 64) { c.beginPath(); c.arc(x, h * .5, 20, 0, 6.3); c.stroke(); } })), transparent: true, alphaTest: .05, depthWrite: false, side: THREE.DoubleSide, roughness: .55, metalness: .3 });
  D.jaulaB = D.jaula.clone(); D.jaulaB.map = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#eceae0'; for (let x = 0; x < w; x += 32) c.fillRect(x + 12, 0, 8, h); for (const y of [0, .14, .83, .965]) c.fillRect(0, y * h, w, 9); })); D.jaulaB.metalness = 0;
  D.concertina = D.jaula.clone(); D.concertina.map = rep(tex(256, 128, (c, w, h) => { c.strokeStyle = '#a8acad'; c.lineWidth = 4; for (let x = -64; x < w + 64; x += 32) { c.beginPath(); c.ellipse(x + 16, h / 2, 30, h / 2 - 4, .12, 0, 6.3); c.stroke(); } }));
  D.forja = forja; D.L = O.buf(D.liso); D.H = O.buf(D.hierro); D.V = O.buf(D.vidrio); D.P = O.buf(D.chapa); D.J = O.buf(D.jaula, false, 2); D.JB = O.buf(D.jaulaB, false, 2); D.K = O.buf(forja, false, 2); D.CC = O.buf(D.concertina, false, 2);
  return D;
}

/* ───────── vidrio de las calcas: lo oscuro y azulado refleja el cielo ───────── */
export function vidriera(mat) {
  mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  float cooV = smoothstep(.004, .03, sampledDiffuseColor.b - sampledDiffuseColor.r) * smoothstep(.45, .2, dot(sampledDiffuseColor.rgb, vec3(.3333)));
  roughnessFactor = mix(roughnessFactor, .09, cooV);`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = mix(metalnessFactor, .5, cooV);'); };
  mat.customProgramCacheKey = () => 'coomnes-vidrio'; return mat;
}

/* ───────── cajas y barras ───────── */
const pt = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
/* listón pegado al muro: frente y los cuatro cantos (sin la cara de atrás) */
function liston(B, F, s0, s1, e0, e1, z0, z1, col) {
  const p = (s, e, z) => pt(F, s, e, z);
  B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), null, col); B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), null, col); B.quad(p(s0, e0, z0), p(s1, e0, z0), p(s1, e1, z0), p(s0, e1, z0), null, col);
  B.quad(p(s1, e1, z0), p(s1, e0, z0), p(s1, e0, z1), p(s1, e1, z1), null, col); B.quad(p(s0, e0, z0), p(s0, e1, z0), p(s0, e1, z1), p(s0, e0, z1), null, col);
}
export { liston };
/* barra de sección cuadrada entre dos puntos */
export function barra(B, a, b, r, col) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, h = Math.hypot(dx, dy), u = h > .001 * l ? [-dy / h, dx / h, 0] : [1, 0, 0], v = [(dy * u[2] - dz * u[1]) / l, (dz * u[0] - dx * u[2]) / l, (dx * u[1] - dy * u[0]) / l];
  const q = (p, i) => { const su = (i === 0 || i === 3 ? -1 : 1) * r, sv = (i < 2 ? -1 : 1) * r; return [p[0] + u[0] * su + v[0] * sv, p[1] + u[1] * su + v[1] * sv, p[2] + u[2] * su + v[2] * sv]; };
  for (let i = 0; i < 4; i++) { const j = (i + 1) & 3; B.quad(q(a, j), q(a, i), q(b, i), q(b, j), null, col); }
}
/* tronco de pirámide o de cono de n lados */
export function tronco(B, p, z0, z1, r0, r1, n, col, giro) { const g = giro || 0; for (let k = 0; k < n; k++) { const a = g + k / n * 6.2832, b = g + (k + 1) / n * 6.2832, q = (t, r, z) => [p[0] + Math.cos(t) * r, p[1] + Math.sin(t) * r, z]; B.quad(q(a, r0, z0), q(b, r0, z0), q(b, r1, z1), q(a, r1, z1), null, col); if (r1 > .01) B.tri(q(a, r1, z1), q(b, r1, z1), [p[0], p[1], z1], null, col); } }

/* ───────── puertas y ventanas ───────── */
/* t: v ventana, d puerta, g garaje, b franja de los bloques · c: color del marco · r: J reja negra, B reja blanca, F balconcillo de forja */
const FICHA = { va: { t: 'v', c: ALU }, vb: { t: 'v', c: ALU }, vg: { t: 'v', c: ALU, r: 'B' }, vr: { t: 'v', c: NEGRO, r: 'J' }, vm: { t: 'v', c: NEGRO, r: 'F' }, vc: { t: 'v', c: NEGRO }, vt: { t: 'v', c: MAD }, pm: { t: 'd', c: NEGRO }, pb: { t: 'd', c: ALU }, ptr: { t: 'd', c: GRIS }, pt: { t: 'd', c: MAD }, ppo: { t: 'd', c: VERDE }, gar: { t: 'g', c: NEGRO }, pv: { t: 'v', c: rgb('#e6e5de') }, bw: { t: 'b' }, bn: { t: 'b' } };
const ficha = k => FICHA[k] || FICHA[k.replace(/\d+$/, '')];
export function relieve(D, F, k, sc, z, e, w, h) {
  const f = ficha(k); if (!f) return; const B = D.L, s0 = sc - w / 2, s1 = sc + w / 2, e0 = e - .03, a = f.t === 'g' ? .09 : .06, e1 = e + (f.t === 'g' ? .09 : .055); D.n++;
  if (f.t === 'b') { for (const s of [s0, s1]) liston(B, F, s - .035, s + .035, e0, e1, z, z + h, CAP); liston(B, F, s0, s1, e0, e + .1, z + .9, z + .97, ALF); return; }
  liston(B, F, s0 - a, s0, e0, e1, z, z + h + a, f.c); liston(B, F, s1, s1 + a, e0, e1, z, z + h + a, f.c); liston(B, F, s0, s1, e0, e1, z + h, z + h + a, f.c);
  if (f.t !== 'v') { if (f.t === 'g') liston(B, F, s0 - .02, s1 + .02, e0, e + .3, z - .06, z + .015, CAP); return; }
  liston(B, F, s0 - .12, s1 + .12, e0, e + .13, z - .07, z, ALF);
  if (f.r === 'J' || f.r === 'B') { const J = f.r === 'J' ? D.J : D.JB, o = e + .17, W = w + .1, q0 = sc - W / 2, q1 = sc + W / 2; J.quad(pt(F, q0, o, z), pt(F, q1, o, z), pt(F, q1, o, z + h), pt(F, q0, o, z + h), [0, 0, W, 0, W, 1, 0, 1]); for (const s of [q0, q1]) J.quad(pt(F, s, e, z), pt(F, s, o, z), pt(F, s, o, z + h), pt(F, s, e, z + h), [0, 0, .17, 0, .17, 1, 0, 1]); }
  if (f.r === 'F') balconcillo(D, F, s0 - .1, s1 + .1, e, .24, z, .62);
}
/* losa delgada con baranda de forja por tres lados */
export function balconcillo(D, F, s0, s1, e, v, z, h) {
  liston(D.L, F, s0 - .03, s1 + .03, e - .03, e + v + .04, z - .09, z - .01, ALF); const K = D.K, o = e + v, L = s1 - s0;
  K.quad(pt(F, s0, o, z), pt(F, s1, o, z), pt(F, s1, o, z + h), pt(F, s0, o, z + h), [0, 0, L, 0, L, 1, 0, 1]); for (const s of [s0, s1]) K.quad(pt(F, s, e, z), pt(F, s, o, z), pt(F, s, o, z + h), pt(F, s, e, z + h), [0, 0, v, 0, v, 1, 0, 1]);
  barra(D.H, pt(F, s0, o, z + h), pt(F, s1, o, z + h), .022); for (const s of [s0, s1]) { barra(D.H, pt(F, s, e, z + h), pt(F, s, o, z + h), .022); barra(D.H, pt(F, s, o, z), pt(F, s, o, z + h + .05), .02); }
}
/* baranda de terraza: pasamanos doble, parales y barrotes */
export function barandal(D, F, s0, s1, e, z, h) { const n = Math.max(1, Math.round((s1 - s0) / 1.3)); for (const d of [h, h - .18, .1]) barra(D.H, pt(F, s0, e, z + d), pt(F, s1, e, z + d), .02); for (let k = 0; k <= n; k++) barra(D.H, pt(F, lerp(s0, s1, k / n), e, z), pt(F, lerp(s0, s1, k / n), e, z + h), .028); const m = Math.round((s1 - s0) / .16); for (let k = 1; k < m; k++) barra(D.H, pt(F, lerp(s0, s1, k / m), e, z + .1), pt(F, lerp(s0, s1, k / m), e, z + h - .18), .009); }

/* ───────── el portón ───────── */
/* dos hojas de barrotes con punta de lanza: hombros a nivel, arco rebajado con doble pasamanos y otro arco invertido abajo */
export function porton(D, F, L, z) {
  const B = D.H, c = L / 2, sube = s => suave(1.12 - 1.05 * Math.abs(s - c) / c), top = s => 1.92 + .62 * sube(s), med = s => 1.55 + .62 * sube(s), baj = s => .42 - .26 * suave(1.1 - Math.abs(s - c) / c * 1.3), n = Math.round(L / .125), p = (s, h) => pt(F, s, 0, z + h);
  for (let k = 0; k <= n; k++) { const s = L * k / n, t = top(s) + .13; barra(B, p(s, .08), p(s, t), .0125); const q = p(s, 0); tronco(B, q, z + t, z + t + .13, .03, 0, 4, null); }
  const M = 36; for (const [f, r] of [[top, .028], [med, .024], [baj, .02]]) for (let k = 0; k < M; k++) barra(B, p(L * k / M, f(L * k / M)), p(L * (k + 1) / M, f(L * (k + 1) / M)), r);
  for (const h of [.1, 1.28]) barra(B, p(0, h), p(L, h), .026); for (const s of [.04, c - .05, c + .05, L - .04]) barra(B, p(s, .04), p(s, top(s)), .038);
}
/* machón redondo verde con capitel de concreto */
export function pilar(D, p, z, h, r) { const B = D.L; tronco(B, p, z - .3, z + .22, r + .06, r + .06, 16, CAP); tronco(B, p, z + .22, z + h, r, r, 16, VERDE); tronco(B, p, z + h, z + h + .06, r + .03, r + .1, 16, CAP); tronco(B, p, z + h + .06, z + h + .17, r + .1, r + .1, 16, CAP); tronco(B, p, z + h + .17, z + h + .21, r + .05, r + .04, 16, CAP); }
/* farol negro de cuatro caras con tejadillo y bola; luz: material que se enciende de noche */
export function farolNegro(D, p, z, k) { const B = D.H, L = D.O.buf(D.O.M.luz, false), g = .7854; tronco(B, p, z, z + .05 * k, .13 * k, .1 * k, 4, null, g); tronco(B, p, z + .05 * k, z + .1 * k, .05 * k, .05 * k, 6); tronco(L, p, z + .1 * k, z + .42 * k, .1 * k, .165 * k, 4, null, g); for (let i = 0; i < 4; i++) { const a = g + i * 1.5708, c = Math.cos(a), s = Math.sin(a); barra(B, [p[0] + c * .105 * k, p[1] + s * .105 * k, z + .1 * k], [p[0] + c * .175 * k, p[1] + s * .175 * k, z + .42 * k], .011 * k); } tronco(B, p, z + .42 * k, z + .45 * k, .215 * k, .215 * k, 4, null, g); tronco(B, p, z + .45 * k, z + .62 * k, .2 * k, .04 * k, 4, null, g); tronco(B, p, z + .62 * k, z + .72 * k, .035 * k, .012 * k, 6); }
/* farol de jardín: base, fuste acanalado y su linterna */
export function farolPie(D, p, z, h) { const B = D.H; tronco(B, p, z, z + .12, .17, .15, 8); tronco(B, p, z + .12, z + .5, .1, .06, 8); tronco(B, p, z + .5, z + h - .72, .048, .038, 8); for (const t of [.55, h * .55]) tronco(B, p, z + t, z + t + .06, .07, .07, 8); farolNegro(D, p, z + h - .74, 1.05); }
/* farol de pared, sobre su brazo */
export function aplique(D, F, s, e, z) { barra(D.H, pt(F, s, e, z), pt(F, s, e + .2, z + .05), .014); const q = F.pt(s, e + .2); farolNegro(D, q, z + .05, .5); }
/* matera de barro con mata y, a veces, flor */
const BARRO = rgb('#a5583a'), MATA = ['#3f7436', '#567f34', '#2f6231'].map(rgb), FLOR = ['#c63a4c', '#e06a8e', '#efeae0', '#d9862f'].map(rgb);
export function matera(D, p, z, k, sem) { const B = D.L, h = hash(sem || p[0] * 3.1 + p[1]); tronco(B, p, z, z + .27 * k, .12 * k, .18 * k, 9, BARRO); tronco(B, p, z + .27 * k, z + .32 * k, .2 * k, .2 * k, 9, BARRO); const m = MATA[(h * 3) | 0], z1 = z + .32 * k; for (let i = 0; i < 9; i++) { const a = i * 2.4 + h * 6, r = (.16 + .14 * hash(i + h * 9)) * k, hh = (.25 + .3 * hash(i * 1.7 + h * 5)) * k, x = p[0] + Math.cos(a) * r, y = p[1] + Math.sin(a) * r, u = -Math.sin(a) * .07 * k, v = Math.cos(a) * .07 * k; B.quad([p[0], p[1], z1 - .04], [x + u, y + v, z1 + hh * .55], [x + Math.cos(a) * .05, y + Math.sin(a) * .05, z1 + hh], [x - u, y - v, z1 + hh * .55], null, m); if (h > .4 && i % 3 === 0) tronco(B, [x, y], z1 + hh * .9, z1 + hh * .9 + .07 * k, .03 * k, .055 * k, 5, FLOR[(h * 97 | 0) % 4]); } }

/* ───────── tendido eléctrico ───────── */
/* poste de concreto con cruceta, aisladores y transformador (tr); hilos con su comba entre uno y otro */
export function posteLuz(D, p, z, h, d, tr) { const B = D.L, n = [-d[1], d[0]]; tronco(B, p, z - .3, z + h, .17, .1, 10, rgb('#a5a298')); const at = (o, zz) => [p[0] + n[0] * o, p[1] + n[1] * o, zz]; barra(D.H, at(-.85, z + h - .5), at(.85, z + h - .5), .05); for (const o of [-.75, 0, .75]) tronco(B, at(o, 0), z + h - .45, z + h - .25, .045, .03, 6, rgb('#6e4a3a')); if (tr) { const q = at(.42, 0); tronco(B, q, z + h - 2.4, z + h - 1.45, .27, .27, 12, rgb('#8f9698')); } }
export function cables(D, P) { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]), dx = (b.p[0] - a.p[0]) / L, dy = (b.p[1] - a.p[1]) / L; for (const [o, dz, r] of [[-.75, -.24, .011], [0, -.24, .011], [.75, -.24, .011], [.14, -1.9, .02], [.14, -2.25, .02], [-.14, -2.6, .028]]) { const q = t => [lerp(a.p[0], b.p[0], t) - dy * o, lerp(a.p[1], b.p[1], t) + dx * o, lerp(a.z, b.z, t) + dz - 4 * L * .012 * (1 + Math.abs(dz) * .25) * t * (1 - t)]; for (let k = 0; k < 8; k++) barra(D.H, q(k / 8), q((k + 1) / 8), r); } } }
