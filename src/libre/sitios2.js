/* Los sitios de la segunda tanda de misiones que el mapa no traía. Cada uno queda donde es; plantas y rumbos salen de la foto aérea (Esri) y de
   OpenStreetMap, y el aspecto, de las fotos públicas de cada lugar. Aproximado: alturas, muebles y todo lo que las fotos no enseñan.
   · Piscinas de la Villa Olímpica: la de 50 m con sus carriles, la de clavados con las plataformas y la pequeña del nororiente, en la terraza de
     baldosa entre la tribuna y el bloque de camerinos, que ya estaban.
   · Canaán (sector La Julita): la cancha grande y la pequeña de grama sintética, lado a lado, con sus dos casetas largas de teja y el parqueadero.
   · Alto del Oso (Dosquebradas): la plazoleta de lajas hexagonales con sus jardineras de ladrillo y la Virgen.
   · La Exquisita: panadería de la calle 28 con carrera 6. Se rehace la casa de la esquina, con el primer piso abierto a la calle.
   · Cholaos Peter: el local de verdad queda en la Circunvalar n.º 3-55, a una cuadra; aquí es un puesto en la plazoleta de La Rebeca.
   Los letreros son letra de palo, sin logotipos. */
import * as THREE from 'three';
import { clamp, lerp, smooth, hash2 } from '../util.js';
import { W, gz, gzDraw } from '../world.js';
import { G } from '../gfx/scene.js';
import { tex, findBld } from '../gfx/landmarks.js';
import { Buf, box, cyl, beam, drape } from '../gfx/victoria.js';
import { dentro, dlinea, cancha } from '../gfx/bloques.js';
import { mergeStatic } from '../gfx/merge.js';
import { EST } from '../gfx/estadio.js';
import { ESTD } from '../gfx/estadiodata.js';
import { MAT } from '../gfx/matecana.js';
import { MAT_DATA as AD } from '../gfx/matecanadata.js';
import { arbol } from '../gfx/arboles.js';
import { TRK } from '../gfx/trackgfx.js';
import { marco, letrero as letreroA, mesa, baranda, matSitios } from './sitios.js';

export const SIT2 = { listo: false, group: null, piscina: null, canaan: null, oso: null, exquisita: null, peter: null, tri: 0 };
const letrero = (g, p, z, w, h, ang, ...r) => letreroA(g, p, z, w, h, ang + Math.PI, ...r);   /* aquí ang es el rumbo hacia el que da la cara */
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y)), rumbo = v => Math.atan2(v[0], v[1]);

/* ───────── dónde va cada uno ───────── */
const PI = marco([-3611, 2759], .4718), ZPI = 1281.7;                           /* a, hacia el nororiente por el largo de la piscina; b, a su derecha */
const TERRAZA = [[-61, -19.4], [26, -19.4], [44, -19.4], [51, 8], [51, 29], [26, 29], [26, 21.5], [-61, 21.5]].map(p => PI(...p));
const POZAS = { olimpica: [-25.3, 25.3, -12, 12.6], clavados: [-52.5, -32.5, -12.5, 12.5], chica: [30.5, 47, 10, 25.5] };
const enPoza = (a, b, m = 0) => { for (const k in POZAS) { const q = POZAS[k]; if (a > q[0] - m && a < q[1] + m && b > q[2] - m && b < q[3] + m) return k; } return null; };
const inv = (f, o) => (x, y) => { const dx = x - o[0], dy = y - o[1]; return [dx * f.u[0] + dy * f.u[1], dx * f.v[0] + dy * f.v[1]]; };
const iPI = inv(PI, [-3611, 2759]);
const CO = [3063.5, 773], CA = marco(CO, -.4735), iCA = inv(CA, CO), ZCA = 1427.2, CLUB = [-47, 52, -75, 59];       /* a, hacia el norte; b, hacia el oriente */
const CANCHAS = [{ a: 0, b: 0, L: 84, W: 45 }, { a: 2, b: -56.8, L: 78, W: 31 }];
const AO = [9696, 4866], OS = marco(AO, -1.42), ROSO = 15; let ZOS = 2009.8;                              /* a, hacia el occidente: Pereira */
const EXO = [2105, 3754], EX = marco(EXO, .103), EXL = 13.3, EXW = 7.9;

/* antes del relieve: las dos explanadas de dentro del mapa */
export function padSitios2() {
  ZOS = gz(AO[0], AO[1]) + .1;
  const club = (z0, dz) => (x, y, z) => { const [a, b] = iCA(x, y), d = Math.hypot(Math.max(CLUB[0] - a, a - CLUB[1], 0), Math.max(CLUB[2] - b, b - CLUB[3], 0)); return d > 26 ? z : lerp(z0 - dz, z, smooth(2, 26, d)); }, alto = dz => (x, y, z) => { const d = Math.hypot(x - AO[0], y - AO[1]); return d > ROSO + 13 ? z : lerp(ZOS - dz, z, smooth(ROSO + 1, ROSO + 13, d)); };
  (W.pads = W.pads || []).push({ x0: 2955, y0: 670, x1: 3175, y1: 880, top: club(ZCA, 0), cut: club(ZCA, .3) }, { x0: AO[0] - 30, y0: AO[1] - 30, x1: AO[0] + 30, y1: AO[1] + 30, top: alto(0), cut: alto(.25) });
}
/* después del suelo de la Villa Olímpica y antes del de su avenida: la terraza de las piscinas, plana. Bajo la baldosa el relieve no asoma; dentro del
   agua se pisa el fondo, que baja desde la grada del extremo norte */
export function prepPiscinas() {
  if (!EST.H || !MAT.H) return; const pon = (H, x0, y0, ps, nx, ny) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * ps, y = y0 + j * ps; if (x < -3720 || x > -3500 || y < 2660 || y > 2860) continue; const d = dentro(x, y, TERRAZA) ? 0 : dlinea(x, y, TERRAZA, true); if (d < 26) { const k = j * nx + i; H[k] = lerp(ZPI - (d ? .12 : .5), H[k], smooth(9, 26, d)); } } };
  pon(EST.H, ESTD.x0, ESTD.y0, ESTD.paso, ESTD.nx, ESTD.ny); pon(MAT.H, AD.x0, AD.y0, AD.paso, AD.nx, AD.ny);
  const fondo = (x, y, z) => { const [a, b] = iPI(x, y); if (!dentro(x, y, TERRAZA)) return z; const k = enPoza(a, b); if (!k) return ZPI; const q = POZAS[k], g = k === 'chica' ? .8 : 1.22; return ZPI - Math.min(g, .28 + (q[1] - a) * .38); };
  W.pads.push({ x0: -3690, y0: 2680, x1: -3530, y1: 2830, top: fondo, cut: (x, y, z) => z });
}
export function prepSitios2() {
  for (const [x, y, r] of [[2110, 3761, 5], [3088, 802, 8], [3094, 788, 8], [3106, 764, 8]]) { const b = findBld(x, y, r); if (b >= 0) W.bHide[b] = 1; }
  const m = { en: (x, y) => { if (Math.hypot(x - AO[0], y - AO[1]) < ROSO + 9 || (Math.abs(iOS(x, y)[1]) < 16 && iOS(x, y)[0] > 0 && iOS(x, y)[0] < 70)) return true; const [a, b] = iCA(x, y); return a > CLUB[0] - 5 && a < CLUB[1] + 6 && b > CLUB[2] - 5 && b < CLUB[3] + 5; } };
  (W.sinMonte = W.sinMonte || []).push(m);
}
const iOS = inv(OS, AO);

/* ───────── materiales ───────── */
let M = null, X = null; const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 6; return t; };
function materiales() {
  M = matSitios(); const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o)), DS = THREE.DoubleSide; let s = 71; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const mota = (c, w, h, n, C, a, b) => { for (let k = 0; k < n; k++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect(R() * w, R() * h, a + R() * b, a + R() * b); } };
  const baldosa = tex(256, 256, (c, w, h) => { c.fillStyle = '#8a6a50'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { c.fillStyle = ['#c49a74', '#bd926c', '#cba37e', '#b98c66'][(R() * 4) | 0]; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } mota(c, w, h, 700, ['rgba(60,40,25,.08)', 'rgba(255,240,220,.1)'], 2, 7); });
  /* agua con la luz quebrada en el fondo; la olímpica lleva pintadas las líneas de sus diez carriles */
  const agua = lin => tex(lin ? 1024 : 256, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2aa6d6'); g.addColorStop(1, lin ? '#1c8fc6' : '#1a83bb'); c.fillStyle = g; c.fillRect(0, 0, w, h); if (lin) for (let k = 0; k < 10; k++) { const x = (k + .5) * w / 10; c.fillStyle = 'rgba(12,50,96,.85)'; c.fillRect(x - 6, 22, 12, h - 44); c.fillRect(x - 24, 22, 48, 6); c.fillRect(x - 24, h - 28, 48, 6); } c.strokeStyle = 'rgba(190,240,255,.28)'; c.lineWidth = 1.6; for (let k = 0; k < (lin ? 700 : 200); k++) { const x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y + R() * 10 - 5, x + 16 + R() * 12, y + R() * 10 - 5); c.stroke(); } });
  const lajas = tex(256, 444, (c, w, h) => { c.fillStyle = '#5f6157'; c.fillRect(0, 0, w, h); const r = w / 4 / Math.sqrt(3) * 1; for (let j = -1; j < 14; j++) for (let i = -1; i < 6; i++) { const x = i * r * Math.sqrt(3) + (j & 1) * r * Math.sqrt(3) / 2, y = j * r * 1.5 * (444 / (r * 1.5 * 12)); c.fillStyle = ['#a7a498', '#9d9b90', '#b0ada1', '#94938a'][(Math.abs(i * 7 + j * 3)) % 4]; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(x + Math.sin(k * Math.PI / 3) * r * .94, y + Math.cos(k * Math.PI / 3) * r * .94); c.fill(); } mota(c, w, h, 900, ['rgba(50,70,40,.12)', 'rgba(255,255,255,.07)'], 1, 6); });
  const ladrillo = tex(256, 256, (c, w, h) => { c.fillStyle = '#a79c8e'; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 5; x++) { c.fillStyle = ['#a4523a', '#93452f', '#b2624a', '#8a4433'][(R() * 4) | 0]; c.fillRect(x * 51.2 + (y & 1) * 25.6 + 1.5, y * 16 + 1.5, 48, 13); } });
  const malla = tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#2f5f45'; c.lineWidth = 3; for (let k = -2; k < 4; k++) { c.beginPath(); c.moveTo(k * 32, 0); c.lineTo(k * 32 + h, h); c.moveTo(k * 32, h); c.lineTo(k * 32 + h, 0); c.stroke(); } }), red = tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#f4f4f0'; c.lineWidth = 5; c.strokeRect(0, 0, w, h); });
  const panes = tex(512, 512, (c, w, h) => { c.fillStyle = '#2a1a10'; c.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) { c.fillStyle = '#8b5a30'; c.fillRect(0, j * 128 + 112, w, 16); for (let i = 0; i < 11; i++) { const q = (i + j) % 4, x = i * 47 + 24, y = j * 128 + 92; c.fillStyle = ['#d99a4a', '#e8b964', '#c47f36', '#f0cf8c'][q]; c.beginPath(); c.ellipse(x, y, 21, q === 1 ? 26 : 19, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,200,.35)'; c.beginPath(); c.ellipse(x - 5, y - 8, 9, 5, -.4, 0, 7); c.fill(); if (q === 2) { c.fillStyle = 'rgba(80,40,10,.5)'; for (let k = -1; k < 2; k++) c.fillRect(x + k * 9 - 1, y - 12, 2.5, 20); } } } });
  const casa = tex(512, 256, (c, w, h) => { c.fillStyle = '#e4dccb'; c.fillRect(0, 0, w, h); mota(c, w, h, 900, ['rgba(80,70,50,.06)', 'rgba(255,255,255,.16)'], 3, 12); for (let k = 0; k < 4; k++) { const x = k * 128 + 26; c.fillStyle = '#f6f2e8'; c.fillRect(x - 6, 62, 88, 122); c.fillStyle = '#28343b'; c.fillRect(x, 68, 76, 110); c.fillStyle = '#efe9da'; c.fillRect(x + 36, 68, 4, 110); c.fillRect(x, 108, 76, 4); c.strokeStyle = '#1d1d1f'; c.lineWidth = 2; for (let q = 0; q < 9; q++) { c.beginPath(); c.moveTo(x - 4 + q * 10.5, 140); c.lineTo(x - 4 + q * 10.5, 190); c.stroke(); } c.fillStyle = '#1d1d1f'; c.fillRect(x - 6, 138, 88, 4); c.fillRect(x - 6, 188, 88, 4); } });
  X = { baldosa: std({ map: rep(baldosa) }), aguaO: std({ map: rep(agua(true)), roughness: .06, metalness: .05, envMapIntensity: .7 }), agua: std({ map: rep(agua(false)), roughness: .06, metalness: .05, envMapIntensity: .7 }), borde: std({ color: 0xeef0ee, roughness: .5 }), lajas: std({ map: rep(lajas), roughness: .95 }), ladrillo: std({ map: rep(ladrillo) }), malla: std({ map: rep(malla), alphaTest: .4, side: DS }), red: std({ map: rep(red), alphaTest: .35, side: DS }), panes: std({ map: rep(panes), emissive: 0xffffff, emissiveIntensity: .12 }), casa: std({ map: rep(casa), side: DS }), poste: std({ color: 0x3d4a44, roughness: .6, metalness: .3 }), foco: std({ color: 0xf6f7ff, emissive: 0xf4f6ff, emissiveIntensity: .25 }), rojo: std({ color: 0xc8202a, roughness: .5 }), amar: std({ color: 0xf0bf24, roughness: .5 }), azul: std({ color: 0x2464a8, roughness: .5 }), tierra: std({ color: 0x8d7a60, roughness: 1 }), asf: std({ color: 0x8b887f, roughness: 1 }), seto: std({ color: 0x46702f, roughness: 1, flatShading: true }), flor1: std({ color: 0xd8385a, roughness: .9 }), flor2: std({ color: 0xf2c53a, roughness: .9 }), manto: std({ color: 0x5f8fc9, roughness: .7 }), negroP: std({ color: 0x191512, roughness: .6 }), hielo: std({ color: 0xf6fbff, roughness: .3 }), vidrio2: new THREE.MeshStandardMaterial({ color: 0xeaf4f6, transparent: true, opacity: .38, roughness: .1 }), avena: std({ color: 0xeaddc4, roughness: .5 }), toldo: std({ color: 0xffffff, side: DS, map: rep(tex(128, 32, (c, w, h) => { c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#d2262f'; c.fillRect(0, 0, w / 2, h); })) }) };
  X.foco.userData.night = 5; (TRK.nightMats = TRK.nightMats || []).push(X.foco);
}
/* caja en el marco f, de a0 a a1 y de b0 a b1, con la textura a escala t (metros por vuelta) */
function bloque(g, f, a0, a1, b0, b1, z, h, mat, t, cast) { const m = box(g, f((a0 + a1) / 2, (b0 + b1) / 2), z, a1 - a0, b1 - b0, h, f.u, mat, cast); if (t) { const uv = m.geometry.attributes.uv, n = m.geometry.attributes.normal; for (let i = 0; i < uv.count; i++) { const x = Math.abs(n.getX(i)) > .5, y = Math.abs(n.getY(i)) > .5; uv.setXY(i, uv.getX(i) * (x ? b1 - b0 : a1 - a0) / t, uv.getY(i) * (y ? b1 - b0 : h) / t); } } return m; }
const bola = (g, p, z, r, mat, sy) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat); m.scale.y = sy || 1; m.position.set(p[0], z, -p[1]); m.castShadow = true; g.add(m); return m; };
function reja(root, P, z, h, mat, t, poste) { const B = new Buf(), g = new THREE.Group(); for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); B.quad([...a, z], [...b, z], [...b, z + h], [...a, z + h], [0, 0, l / t, 0, l / t, h / t, 0, h / t]); if (poste) { const n = Math.max(1, Math.round(l / 6)); for (let q = 0; q <= n; q++) cyl(g, [lerp(a[0], b[0], q / n), lerp(a[1], b[1], q / n)], z, .05, .05, h + .1, X.poste, 6); beam(g, [...a, z + h], [...b, z + h], .06, .06, X.poste); } } root.add(B.mesh(mat, false, 0)); root.add(...g.children); }

/* ───────── piscinas ───────── */
function piscinas(g) {
  const Z = ZPI, rect = q => [PI(q[0], q[2]), PI(q[1], q[2]), PI(q[1], q[3]), PI(q[0], q[3])], B = new Buf(), F = new Buf();
  { const uv = (x, y) => { const p = iPI(x, y); return [p[0] / 2, p[1] / 2]; }, ANTI = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s > 0 ? P : P.slice().reverse(); }; drape(B, ANTI(TERRAZA), Object.values(POZAS).map(q => ANTI(rect(q)).reverse()), 0, uv, 400, () => Z); g.add(B.mesh(X.baldosa, false, 0)); }
  for (let k = 0; k < TERRAZA.length; k++) { const a = TERRAZA[k], b = TERRAZA[(k + 1) % TERRAZA.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; F.quad([...b, Z - 3], [...a, Z - 3], [...a, Z], [...b, Z], [0, 0, l, 0, l, 1.5, 0, 1.5]); } { const m = F.mesh(M.concreto, false, 0); m.material.side = THREE.DoubleSide; g.add(m); }
  for (const k in POZAS) { const q = POZAS[k], w = new Buf(), P = rect(q).map(p => [...p, Z - .14]), o = k === 'olimpica'; w.quad(P[0], P[3], P[2], P[1], o ? [0, 0, 1, 0, 1, 1, 0, 1] : [0, 0, 3, 0, 3, 2, 0, 2]); const m = w.mesh(o ? X.aguaO : X.agua, false, 0); m.userData.sinChoque = true; m.userData.keep = 1; m.material.side = THREE.DoubleSide; m.name = 'agua-piscina'; g.add(m);
    for (const [a0, a1, b0, b1] of [[q[0] - .5, q[0], q[2] - .5, q[3] + .5], [q[1], q[1] + .5, q[2] - .5, q[3] + .5], [q[0], q[1], q[2] - .5, q[2]], [q[0], q[1], q[3], q[3] + .5]]) bloque(g, PI, a0, a1, b0, b1, Z - .4, .43, X.borde, 0, false); }
  /* los flotadores entre carriles, los poyetes de salida y las banderas de espalda */
  { const q = POZAS.olimpica, w = (q[3] - q[2]) / 10, T = rep(tex(64, 8, (c, W2, H2) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#c8202a'; c.fillRect(0, 0, W2 / 2, H2); })), mt = new THREE.MeshStandardMaterial({ map: T, roughness: .5 }); for (let k = 1; k < 10; k++) { const b = q[2] + k * w, m = beam(g, [...PI(q[0], b), Z - .1], [...PI(q[1], b), Z - .1], .09, .07, mt, false), uv = m.geometry.attributes.uv; m.userData.sinChoque = true; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 40); }
    for (let k = 0; k < 10; k++) { const b = q[2] + (k + .5) * w; bloque(g, PI, q[1] + .55, q[1] + 1.2, b - .3, b + .3, Z, .62, X.borde); bloque(g, PI, q[1] + .5, q[1] + 1.22, b - .32, b + .32, Z + .62, .05, X.azul); }
    for (const a of [q[0] + 5, q[1] - 5]) { for (const b of [q[2] - 1.4, q[3] + 1.4]) cyl(g, PI(a, b), Z, .03, .03, 2.1, M.acero, 6); beam(g, [...PI(a, q[2] - 1.4), Z + 2.08], [...PI(a, q[3] + 1.4), Z + 2.08], .02, .02, M.negro, false); } }
  /* la torre de clavados: plataformas de 3, 5 y 7,5 m sobre el borde sur */
  { const q = POZAS.clavados, a = q[0]; for (const [b, h] of [[-7, 3], [-.5, 7.5], [6.5, 5]]) { for (const s of [-.7, .7]) for (const t of [-1.8, -4.4]) bloque(g, PI, a + t - .16, a + t + .16, b + s - .16, b + s + .16, Z, h - .2, M.concreto); bloque(g, PI, a - 5, a + 1.5, b - 1.1, b + 1.1, Z + h - .22, .22, X.borde); for (const s of [-1.05, 1.05]) beam(g, [...PI(a - 5, b + s), Z + h + .95], [...PI(a + .2, b + s), Z + h + .95], .05, .05, X.azul); beam(g, [...PI(a - 5, b - 1.05), Z + h + .95], [...PI(a - 5, b + 1.05), Z + h + .95], .05, .05, X.azul); for (let k = 0; k * .42 < h; k++) bloque(g, PI, a - 5.15, a - 5.05, b - .3, b + .3, Z + k * .42, .05, X.azul); for (const s of [-.32, .32]) bloque(g, PI, a - 5.15, a - 5.05, b + s - .03, b + s + .03, Z, h + .8, X.azul); } }
  /* sombrillas y asoleadoras, reja y letrero */
  for (const [a, b] of [[-18, 17.5], [-6, 17.5], [6, 17.5], [18, 17.5]]) { const p = PI(a, b); cyl(g, p, Z, .035, .035, 2.3, M.acero, 6); const c = new THREE.Mesh(new THREE.ConeGeometry(1.35, .5, 8), a % 4 ? X.rojo : X.amar); c.position.set(p[0], Z + 2.4, -p[1]); c.castShadow = true; g.add(c); for (const s of [-1.3, 1.3]) { bloque(g, PI, a + s - .3, a + s + .3, b - .9, b + .9, Z + .3, .07, X.borde); bloque(g, PI, a + s - .25, a + s + .25, b - .7, b - .6, Z, .3, X.poste); bloque(g, PI, a + s - .25, a + s + .25, b + .6, b + .7, Z, .3, X.poste); } }
  reja(g, [PI(26, 21.4), PI(1.6, 21.4)], Z, 1.9, X.malla, .35, true); reja(g, [PI(-1.6, 21.4), PI(-60.9, 21.4), PI(-60.9, -19.3)], Z, 1.9, X.malla, .35, true); reja(g, [PI(26, 28.9), PI(50.9, 28.9), PI(50.9, 8), PI(44, -19.3)], Z, 1.9, X.malla, .35, true);
  for (const s of [-1.7, 1.7]) bloque(g, PI, s - .2, s + .2, 21.2, 21.6, Z - .6, 3.4, X.borde); letrero(g, PI(0, 21.6), Z + 2.3, 4.4, .9, rumbo(PI.v), 'PISCINAS', '#1c5f9c', '#ffffff', 'Villa Olímpica'); letrero(g, PI(0, 21.2), Z + 2.3, 4.4, .9, rumbo(PI.v) + Math.PI, 'PISCINAS', '#1c5f9c', '#ffffff', 'Villa Olímpica');
  { const w = new Buf(), n = 6; let zf = 1e9; for (let k = 0; k < n; k++) { const b = 21.5 + k * 1.1, b1 = b + 1.1, e = p => { const q = PI(p, b1); return suelo(q[0], q[1]) + .04; }, za = k ? zf : Z, zb = lerp(Z, e(0), (k + 1) / n); w.quad([...PI(-1.5, b), za], [...PI(1.5, b), za], [...PI(1.5, b1), zb], [...PI(-1.5, b1), zb], [0, 0, 1, 0, 1, 1, 0, 1]); zf = zb; } const m = w.mesh(M.concreto, false, 0); g.add(m); }
  const p = PI(26.6, 1.4), h = rumbo(PI.u) + Math.PI;
  SIT2.piscina = { f: PI, inv: iPI, z: Z, za: Z - .14, q: POZAS.olimpica, x: p[0], y: p[1], h, llega: [...PI(9, 16.2), rumbo(PI.v) + Math.PI, Z + .02] };
}

/* ───────── Canaán ───────── */
function canaan(g) {
  const Z = ZCA;
  bloque(g, CA, CLUB[0], CLUB[1], CLUB[2], 25, Z - .28, .26, X.asf, 0, false); bloque(g, CA, -38, 30, 25, CLUB[3], Z - .28, .3, X.asf, 0, false);
  const mt = cancha('sint'); for (const c of CANCHAS) { bloque(g, CA, c.a - c.L / 2 - 1.5, c.a + c.L / 2 + 1.5, c.b - c.W / 2 - 1.5, c.b + c.W / 2 + 1.5, Z - .2, .205, X.seto, 0, false); const m = new THREE.Mesh(new THREE.PlaneGeometry(c.L, c.W).rotateX(-Math.PI / 2), mt), p = CA(c.a, c.b); m.position.set(p[0], Z + .02, -p[1]); m.rotation.y = Math.atan2(CA.u[1], CA.u[0]); m.receiveShadow = true; m.userData.keep = 1; g.add(m);
    /* arcos con su malla */
    const wa = c.W > 40 ? 3 : 2.5, ha = 2.2; for (const s of [-1, 1]) { const a = c.a + s * (c.L / 2 - .25), at = a + s * 1.5; for (const b of [-wa, wa]) { cyl(g, CA(a, c.b + b), Z, .06, .06, ha, X.borde, 8); beam(g, [...CA(a, c.b + b), Z + ha], [...CA(at, c.b + b), Z + .1], .05, .05, X.borde); } beam(g, [...CA(a, c.b - wa), Z + ha], [...CA(a, c.b + wa), Z + ha], .12, .12, X.borde); const R = new Buf(), P = (x, y, z) => [...CA(x, c.b + y), Z + z]; R.quad(P(at, -wa, 0), P(at, wa, 0), P(a, wa, ha), P(a, -wa, ha), [0, 0, 24, 0, 24, 11, 0, 11]); for (const b of [-wa, wa]) R.tri(P(a, b, 0), P(at, b, 0), P(a, b, ha), [0, 0, 7, 0, 0, 11]); const n = R.mesh(X.red, false, 0); n.userData.sinChoque = true; n.userData.keep = 1; g.add(n); }
    /* la malla de cerramiento: alta tras los arcos y baja a los lados, con su puerta */
    const A = c.L / 2 + 1.6, V = c.W / 2 + 1.6, q = (a, b) => CA(c.a + a, c.b + b); reja(g, [q(A, -V), q(A, V)], Z, 5, X.malla, .5, true); reja(g, [q(-A, -V), q(-A, V)], Z, 5, X.malla, .5, true); for (const s of [-1, 1]) { const pu = c.W > 40 && s > 0; reja(g, [q(-A, s * V), q(pu ? 6 : -1.6, s * V)], Z, pu ? 2.4 : 3, X.malla, .5, true); reja(g, [q(pu ? 9 : 1.6, s * V), q(A, s * V)], Z, 3, X.malla, .5, true); }
    for (const a of [-A * .62, A * .62]) for (const s of [-1, 1]) { const p2 = q(a, s * (V + .7)); cyl(g, p2, Z, .14, .09, 12, X.poste, 8); const d = s > 0 ? [-CA.v[0], -CA.v[1]] : CA.v, r = [p2[0] + d[0] * .5, p2[1] + d[1] * .5]; box(g, r, Z + 11.7, 1.9, .3, .55, CA.u, X.foco); } }
  /* las dos casetas largas de teja: camerinos, tienda y corredor */
  for (const [a0, a1, b0, b1, d] of [[-40, 34, -37, -31.5, 1], [-44, 9, 26.4, 33, -1]]) { const mu = d > 0 ? b0 : b1 - 3.2; bloque(g, CA, a0, a1, mu, mu + 3.2, Z, 2.7, M.blanco); bloque(g, CA, a0 - .02, a1 + .02, mu - .02, mu + 3.22, Z, .7, M.verde); for (let a = a0 + 3; a < a1 - 2; a += 6) { const f = d > 0 ? mu + 3.21 : mu - .05; bloque(g, CA, a, a + 1, f, f + .04, Z, 2.05, M.tabla, 0, false); bloque(g, CA, a + 2, a + 3.6, f, f + .04, Z + 1.1, .9, M.negro, 0, false); cyl(g, CA(a, d > 0 ? b1 - .3 : b0 + .3), Z, .06, .06, 2.55, X.poste, 6); }
    const B = new Buf(), P = (a, b, z) => [...CA(a, b), Z + z], c = (b0 + b1) / 2, al = .5, L = (a1 - a0 + 1) / 1.6; B.quad(P(a0 - .5, b1 + al, 2.55), P(a1 + .5, b1 + al, 2.55), P(a1 + .5, c, 3.7), P(a0 - .5, c, 3.7), [0, 0, L, 0, L, 2.2, 0, 2.2]); B.quad(P(a1 + .5, b0 - al, 2.55), P(a0 - .5, b0 - al, 2.55), P(a0 - .5, c, 3.7), P(a1 + .5, c, 3.7), [0, 0, L, 0, L, 2.2, 0, 2.2]); g.add(B.mesh(M.teja, true, 0)); }
  /* bancas de suplentes, mesas de la tienda y letrero a la entrada del parqueadero */
  for (const a of [-12, 14]) { const b = 23.4; bloque(g, CA, a - 2, a + 2, b - .2, b + .2, Z + .42, .06, M.tabla); for (const s of [-1.7, 1.7]) bloque(g, CA, a + s - .05, a + s + .05, b - .18, b + .18, Z, .42, X.poste); }
  for (const a of [-4, -9]) mesa(g, CA(a, 28.2), Z, rumbo(CA.v) + Math.PI, { mat: X.rojo, tapa: X.borde });
  letrero(g, CA(9.1, 29.7), Z + 2.75, 6.2, 1.1, rumbo(CA.u), 'CANAÁN', '#17462f', '#ffffff', 'Canchas sintéticas'); letrero(g, CA(-10, 33.1), Z + 2.6, 7, 1.1, rumbo(CA.v), 'CANAÁN', '#17462f', '#ffffff', 'Canchas sintéticas');
  for (const [a, b, h, e] of [[34, 40, 12, 'mango'], [40, 31, 11, 'saman'], [-42, 40, 9, 'guayacan'], [-43, 52, 10, 'mango'], [-44.5, -20, 11, 'yarumo'], [33, 55, 9, 'guayacan']]) { const p = CA(a, b); arbol(p[0], p[1], h, e); }
  const p = CA(0, 6); SIT2.canaan = { f: CA, inv: iCA, z: Z + .02, c: CANCHAS[0], x: p[0], y: p[1], llega: [...CA(7.5, 24.2), rumbo(CA.v) + Math.PI, Z + .05], wa: 3, ha: 2.2 };
}

/* ───────── Alto del Oso ───────── */
function oso(g) {
  const Z = ZOS, P = []; for (let k = 0; k < 6; k++) P.push([AO[0] + Math.sin(k * Math.PI / 3 - 1.42) * ROSO, AO[1] + Math.cos(k * Math.PI / 3 - 1.42) * ROSO]);
  { const B = new Buf(), L = new Buf(), c = [...AO, Z]; for (let k = 0; k < 6; k++) { const a = P[k], b = P[(k + 1) % 6], uv = p => { const q = iOS(p[0], p[1]); return [q[1] / 3.2, q[0] / 5.55]; }; B.tri(c, [...b, Z], [...a, Z], [...uv(AO), ...uv(b), ...uv(a)]); L.quad([...a, Z - 2.5], [...b, Z - 2.5], [...b, Z], [...a, Z], [0, 0, 9, 0, 9, 1.5, 0, 1.5]); } const m = B.mesh(X.lajas, false, 0), n = L.mesh(X.ladrillo, false, 0); m.material.side = n.material.side = THREE.DoubleSide; g.add(m, n); }
  /* jardineras de ladrillo en cuatro de los lados; la vista del occidente queda libre */
  for (const k of [1, 2, 3, 4]) { const a = P[k], b = P[(k + 1) % 6], t0 = k === 3 ? .62 : .1, t1 = k === 2 ? .38 : .9, c0 = [lerp(a[0], b[0], t0), lerp(a[1], b[1], t0)], c1 = [lerp(a[0], b[0], t1), lerp(a[1], b[1], t1)], l = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), d = [(c1[0] - c0[0]) / l, (c1[1] - c0[1]) / l], n = [AO[0] - (a[0] + b[0]) / 2, AO[1] - (a[1] + b[1]) / 2], nl = Math.hypot(...n), w = 1.7, p = [(c0[0] + c1[0]) / 2 + n[0] / nl * w / 2, (c0[1] + c1[1]) / 2 + n[1] / nl * w / 2]; const m = box(g, p, Z, l, w, .5, d, X.ladrillo), uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * l / 1.2, uv.getY(i) * .4); box(g, p, Z + .5, l - .4, w - .4, .06, d, X.tierra);
    for (let q = 0; q < l / .7; q++) { const h = hash2(q * 1.7, k * 3.1), h2 = hash2(q, k + 9), e = [c0[0] + d[0] * (.4 + q * .7) + n[0] / nl * (.4 + h2 * .9), c0[1] + d[1] * (.4 + q * .7) + n[1] / nl * (.4 + h2 * .9)]; bola(g, e, Z + .68 + h * .1, .26 + h * .12, X.seto, .8); if (h2 > .35) bola(g, [e[0] + .1, e[1] + .08], Z + .92 + h * .15, .1, h > .5 ? X.flor1 : X.flor2); } }
  /* la Virgen, bajo su arco, sobre un pedestal de piedra en el lado del oriente; mira a la ciudad */
  { const o = OS(-9.5, 0), f = marco(o, rumbo(OS.u)); bloque(g, f, -1.6, 1.6, -1.6, 1.6, Z, .35, M.concreto); bloque(g, f, -.7, .7, -.7, .7, Z + .35, 1.5, X.ladrillo, 1); bloque(g, f, -.8, .8, -.8, .8, Z + 1.85, .12, X.borde); const L = [[.36, 0], [.33, .3], [.24, .85], [.2, 1.1], [.22, 1.28], [.12, 1.42], [.05, 1.46]].map(q => new THREE.Vector2(...q)), y = Z + 1.97, tu = new THREE.Mesh(new THREE.LatheGeometry(L, 18), M.loza), ma = new THREE.Mesh(new THREE.LatheGeometry(L.map(q => new THREE.Vector2(q.x * 1.18 + .015, q.y * 1.02)), 18, rumboLat(f.u) + .62, Math.PI * 2 - 1.24), X.manto); ma.material.side = THREE.DoubleSide; for (const m of [tu, ma]) { m.position.set(o[0], y, -o[1]); m.castShadow = true; g.add(m); } bola(g, o, y + 1.54, .115, M.loza, 1.2); const ve = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 8, 0, Math.PI * 2, 0, 1.9), X.manto); ve.position.set(o[0] - f.u[0] * .035, y + 1.56, -(o[1] - f.u[1] * .035)); g.add(ve); for (const s of [-1, 1]) beam(g, [...f(.1, s * .2), y + 1.15], [...f(.27, s * .02), y + 1.12], .08, .08, M.loza); const ar = new THREE.Mesh(new THREE.TorusGeometry(1.25, .1, 8, 22, Math.PI), M.blanco); ar.position.set(o[0], Z + 2.6, -o[1]); ar.rotation.y = Math.atan2(f.v[1], f.v[0]); ar.castShadow = true; g.add(ar); for (const s of [-1.25, 1.25]) cyl(g, f(0, s), Z + .35, .1, .1, 2.27, M.blanco, 10); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const e = f(1.1 + k * .1, s * (.6 + k * .28)); cyl(g, e, Z + .35, .07, .09, .16, M.teja, 8); bola(g, e, Z + .6, .13, k & 1 ? X.flor1 : X.flor2); } }
  /* bancas y baranda hacia el occidente, y el letrero */
  for (const b of [-4.6, 0, 4.6]) { bloque(g, OS, 7.4, 7.9, b - 1, b + 1, Z + .42, .07, M.tabla); for (const s of [-.8, .8]) bloque(g, OS, 7.45, 7.85, b + s - .06, b + s + .06, Z, .42, M.concreto); }
  { const e = (k, t) => [lerp(P[k][0], P[(k + 1) % 6][0], t), lerp(P[k][1], P[(k + 1) % 6][1], t)]; for (const k of [5, 0]) baranda(g, e(k, .02), e(k, .98), Z, Z); }
  { const p = OS(-3, 12.3), h = rumbo(OS.v) + Math.PI; for (const s of [-1.5, 1.5]) cyl(g, [p[0] + Math.cos(h) * s, p[1] - Math.sin(h) * s], Z, .07, .07, 2.3, M.guadua, 8); letrero(g, p, Z + 1.3, 3.6, .9, h, 'ALTO DEL OSO', '#5a2f16', '#f3ead2', 'Dosquebradas · ' + Math.round(Z).toLocaleString('es-CO') + ' m'); }
  /* el camino que llega por el norte y por el sur */
  { const B = new Buf(), L = [[-13, 78], [-15, 52], [-19, 30], [-19.5, 8], [-18.5, -14], [-16, -40], [-14, -70]].map(q => OS(q[0], q[1])), V = []; for (let k = 1; k < L.length; k++) for (let q = k > 1 ? 1 : 0; q <= 6; q++) V.push([lerp(L[k - 1][0], L[k][0], q / 6), lerp(L[k - 1][1], L[k][1], q / 6)]); const E = V.map((p, i) => { const a = V[Math.max(0, i - 1)], b = V[Math.min(V.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-1.7, 0, 1.7].map(s => { const x = p[0] + (b[1] - a[1]) / l * s, y = p[1] - (b[0] - a[0]) / l * s; return [x, y, suelo(x, y) + .09]; }); }); for (let i = 1; i < V.length; i++) for (const q of [0, 1]) B.quad(E[i - 1][q + 1], E[i][q + 1], E[i][q], E[i - 1][q]); const m = B.mesh(X.tierra, false, 0); m.material.side = THREE.DoubleSide; g.add(m); }
  for (const [a, b, h, e] of [[-24, 9, 11, 'yarumo'], [-26, -6, 9, 'guayacan'], [-22, -22, 12, 'yarumo'], [-10, 25, 10, 'yarumo'], [-8, -24, 8, 'guayacan'], [-23, 24, 9, 'arrayan']]) { const p = OS(a, b); arbol(p[0], p[1], h, e); }
  const p = OS(9.6, 2.3), h = rumbo(OS.u); SIT2.oso = { x: p[0], y: p[1], z: Z, h, llega: [...OS(-4, -6), h, Z + .02] };
}
const rumboLat = u => Math.atan2(u[0], -u[1]);

/* ───────── La Exquisita ───────── */
function exquisita(g) {
  let zp = -1e9; for (const a of [0, EXL / 2, EXL]) for (const b of [-.3, EXW]) { const p = EX(a, b); zp = Math.max(zp, suelo(...p)); } zp += .1; const H1 = 3.3, H2 = 3.2, c = (a0, a1, b0, b1, z, h, m, t, s) => bloque(g, EX, a0, a1, b0, b1, zp + z, h, m, t, s);
  c(0, EXL, 0, EXW, -1.4, 1.4, X.baldosa, 1.6, false); c(0, EXL, EXW - .15, EXW, 0, H1, X.negroP); c(0, .18, 0, EXW, 0, H1, X.negroP); c(EXL - .18, EXL, 0, EXW, 0, H1, X.negroP); for (const a of [0, 4.7, 9.5, EXL - .35]) c(a, a + .35, 0, .35, 0, H1, X.negroP); c(0, EXL, 0, EXW, H1 - .12, .24, M.negro);
  { const B = new Buf(), P = (a, b, z) => [...EX(a, b), zp + z], h0 = H1 + .1, h1 = H1 + H2; for (const [a0, b0, a1, b1, u] of [[EXL, 0, 0, 0, 1], [0, 0, 0, EXW, .62], [EXL, EXW, EXL, 0, .62], [0, EXW, EXL, EXW, .02]]) B.quad(P(a1, b1, h0), P(a0, b0, h0), P(a0, b0, h1), P(a1, b1, h1), [0, 0, u, 0, u, 1, 0, 1]); g.add(B.mesh(X.casa, true, 0)); c(-.25, EXL + .25, -.35, EXW + .2, H1 + H2, .22, M.teja, 1.5); }
  const cal = rumbo([-EX.v[0], -EX.v[1]]); c(.3, EXL - .3, -.12, 0, H1 - .75, .72, X.negroP); letrero(g, EX(EXL / 2, -.14), zp + H1 - .74, 7.4, .7, cal, 'LA EXQUISITA', '#191512', '#e8c27a', 'Panadería · la avena de la 28');
  c(EXL, EXL + 1.05, .02, 5.4, -1, 1 + H1 + H2, M.blanco || M.negro);
  /* por dentro: mostrador, estantes de pan, horno y las mesas junto a la calle */
  c(1.2, 9.6, 5.3, 6, 0, .95, M.tabla, 1.4); c(1.1, 9.7, 5.2, 6.1, .95, .05, M.negro); c(1.6, 5.2, 5.35, 5.9, 1, .4, X.vidrio2, 0, false); c(1.7, 5.1, 5.4, 5.85, 1.02, .12, X.amar, 0, false); c(5.8, 6.5, 5.4, 5.9, 1, .4, M.acero);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.2), X.panes), p = EX(5.2, EXW - .32); m.position.set(p[0], zp + 1.75, -p[1]); m.rotation.y = Math.atan2(-EX.v[0], EX.v[1]); g.add(m); c(1, 9.4, EXW - .3, EXW - .15, .5, 2.4, M.tabla); } c(10.1, 12.9, 6.6, EXW - .2, 0, 2.1, M.acero); c(10.4, 12.6, 6.56, 6.6, .9, .7, M.negro, 0, false);
  /* la avena, en su jarra grande, con los vasos servidos */
  { const p = EX(7.9, 5.6); cyl(g, p, zp + 1, .17, .19, .42, X.avena, 16); cyl(g, p, zp + 1.42, .2, .2, .03, M.acero, 16); for (let k = 0; k < 4; k++) vaso(g, EX(8.4 + k * .16, 5.5), zp + 1); }
  for (const a of [2.6, 11.4]) mesa(g, EX(a, 3), zp, rumbo(EX.u), { mat: M.tabla }); const s = mesa(g, EX(7.1, 2.5), zp, cal, { mat: M.tabla }); for (const a of [2.6, 7.2, 11.4]) { const p = EX(a, 3); cyl(g, p, zp + H1 - .8, .2, .05, .22, M.negro, 12, false); cyl(g, p, zp + H1 - .82, .09, .09, .05, X.foco, 10, false); }
  SIT2.exquisita = { puesto: s, x: EX(7.8, 4.4)[0], y: EX(7.8, 4.4)[1], z: zp, zt: .755, sale: [...EX(6, 1), zp, cal], llega: [...EX(7, -1.6), cal + Math.PI] };
}
function vaso(g, p, z) { cyl(g, p, z, .032, .04, .13, X.avena, 12, false); cyl(g, p, z + .13, .041, .041, .012, X.hielo, 12, false); }
/* ───────── Cholaos Peter ───────── */
function peter(g) {
  const O = [4394.6, 2861.6], f = marco(O, Math.PI + .1); let z = -1e9; for (const a of [-1, 1]) for (const b of [-1.6, 1.6]) z = Math.max(z, suelo(...f(a, b))); z += .02; const c = (a0, a1, b0, b1, h0, h, m, t, s) => bloque(g, f, a0, a1, b0, b1, z + h0, h, m, t, s);
  c(-1, .9, -1.6, 1.6, -.4, .45, X.borde); c(.55, .85, -1.55, 1.55, .05, .95, X.rojo); c(.45, 1.05, -1.65, 1.65, 1, .05, X.borde); c(-1, -.9, -1.6, 1.6, .05, 2.3, X.amar); for (const b of [-1.6, 1.5]) c(-1, .2, b, b + .1, .05, 2.3, X.amar); for (const b of [-1.55, 1.55]) cyl(g, f(.8, b), z, .035, .035, 2.4, M.acero, 6);
  { const B = new Buf(), P = (a, b, h) => [...f(a, b), z + h]; B.quad(P(1.7, -1.9, 2.15), P(1.7, 1.9, 2.15), P(-1.1, 1.9, 2.75), P(-1.1, -1.9, 2.75), [0, 0, 7, 0, 7, 1, 0, 1]); B.quad(P(1.7, -1.9, 1.95), P(1.7, 1.9, 1.95), P(1.7, 1.9, 2.15), P(1.7, -1.9, 2.15), [0, 0, 7, 0, 7, 1, 0, 1]); g.add(B.mesh(X.toldo, true, 0)); }
  letrero(g, f(.5, 0), z + 2.72, 3.3, .75, rumbo(f.u), 'CHOLAOS PETER', '#f0bf24', '#a3121c', 'Cholao · raspao · salpicón'); letrero(g, f(-1.02, 0), z + 1.2, 2.8, .8, rumbo(f.u) + Math.PI, 'CHOLAOS PETER', '#f0bf24', '#a3121c');
  /* la máquina de raspar hielo, los frascos de colores y las frutas */
  c(-.2, .3, -1.2, -.7, 1.05, .1, M.acero); c(-.05, .15, -1.05, -.85, 1.05, .6, X.azul); const FR = [X.rojo, X.amar, M.verde, X.flor1, X.azul, X.amar]; FR.forEach((m, k) => { const p = f(.72, -.35 + k * .2); cyl(g, p, z + 1.05, .045, .045, .22, m, 8, false); cyl(g, p, z + 1.27, .02, .015, .07, X.borde, 6, false); }); for (let k = 0; k < 9; k++) bola(g, f(.65 + (k % 3) * .12, 1.05 + ((k / 3) | 0) * .13), z + 1.11, .06, [X.flor2, X.rojo, M.verde][k % 3]); cholao(g, f(.95, -.55), z + 1.05);
  const s = mesa(g, f(3.4, 1.2), z - .02, rumbo(f.u) + Math.PI, { mat: X.rojo, tapa: X.borde }); mesa(g, f(3.6, -1.6), z - .02, rumbo(f.u) + Math.PI - .4, { mat: X.amar, tapa: X.borde });
  SIT2.peter = { puesto: s, x: f(1.75, 0)[0], y: f(1.75, 0)[1], z, zt: .755, sale: [...f(2.3, -.2), z + .1, rumbo(f.u)], llega: [...f(6, 0), rumbo(f.u) + Math.PI] };
}
/* un cholao: hielo raspado con jarabe, fruta picada, leche condensada y cereza */
function cholao(g, p, z) { cyl(g, p, z, .045, .065, .15, X.vidrio2, 14, false); cyl(g, p, z + .005, .038, .055, .06, X.rojo, 12, false); cyl(g, p, z + .065, .054, .06, .07, X.amar, 12, false); bola(g, p, z + .16, .062, X.hielo, .75); for (let k = 0; k < 6; k++) { const a = k * 1.05; box(g, [p[0] + Math.sin(a) * .042, p[1] + Math.cos(a) * .042], z + .165, .028, .024, .024, [Math.cos(a), Math.sin(a)], [X.flor2, X.rojo, M.verde][k % 3], false); } bola(g, p, z + .222, .018, X.rojo); beam(g, [p[0] + .02, p[1], z + .08], [p[0] + .07, p[1] + .02, z + .33], .008, .008, X.azul, false); }
/* lo que se sirve en la mesa mientras se come; devuelve cómo recogerlo */
export function sirve2(s, zt, que) { const g = new THREE.Group(), f = marco([s.x, s.y], s.h), z = s.z + zt; g.name = 'marcas-libre'; if (que === 'avena') { vaso(g, f(.5, .1), z); cyl(g, f(.52, -.12), z, .09, .11, .014, M.loza, 16, false); bola(g, f(.52, -.12), z + .045, .055, M.arepa, .7); } else cholao(g, f(.5, 0), z); G.scene.add(g); return () => { g.removeFromParent(); g.traverse(o => o.geometry && o.geometry.dispose()); }; }

export function buildSitios2() {
  materiales(); const root = SIT2.group = new THREE.Group(); root.name = 'sitios2';
  for (const [n, f, lejos] of [['piscinas', piscinas, 1500], ['canaan', canaan, 1800], ['alto-del-oso', oso, 1600], ['exquisita', exquisita, 700], ['peter', peter, 500]]) { const g = new THREE.Group(); g.name = n; try { f(g); } catch (e) { console.error(n, e); continue; } const m = mergeStatic(g); m.name = n; m.traverse(o => { o.userData.lejos = lejos; }); root.add(m); }
  root.traverse(o => { if (o.isMesh) SIT2.tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); G.scene.add(root); SIT2.listo = true;
}
