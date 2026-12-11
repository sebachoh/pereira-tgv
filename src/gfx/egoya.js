/* Parque lineal Egoyá frente al Victoria (Pereira): el jardín entre las calles 17 y 18, del centro comercial a la avenida San Jerónimo (carrera 12).

   Sobre la foto de satélite y Street View (marzo de 2024 desde la avenida; abril de 2024 desde la calle 18; marzo de 2026 desde la calle 17):
   · al sur, de cara a la avenida, una explanada de adoquín gris con losetas blancas sueltas, árboles grandes en alcorques, carritos con parasol
     y una fila de casetas oscuras; al fondo, las letras blancas de «PEREIRA» delante del prado central;
   · un sendero en diagonal que sube desde la esquina de la calle 18 hasta un codo, de donde sale un ramal al norte (el paseo pintado del
     centro comercial) y otro al oriente (la esquina de la calle 17);
   · al noroccidente del sendero, la pérgola: una celosía blanca en cuadrícula sobre columnas ramificadas como árboles, de planta triangular,
     con un quiosco de café de cubierta oscura debajo, una caseta alargada al lado y un quiosco redondo hacia la calle 18;
   · el prado central despejado, rodeado de palmas; palmas también sobre las calles 17 y 18, y sombra densa en el resto;
   · sobre la calle 18, una fila de mojones blancos y jardineras de arbustos.
   El mapa traía la pérgola como un edificio macizo y los senderos como cintas de un metro. Aquí se tiende el suelo a mano (prado, explanada,
   senderos), se levanta la pérgola y se reparten los árboles del mapa entre palmas y árboles de sombra, corriendo los que caían en un sendero.
   El letrero del quiosco va en letra corriente. */
import * as THREE from 'three';
import { clamp } from '../util.js';
import { W, M as META, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { findBld, tex } from './landmarks.js';
import { rnd, fix, atlas } from './pintadas.js';
import { Buf, drape, beam, box, cyl } from './victoria.js';
import { orthoPatch } from './ortho.js';

export const EGO = { ready: false, pits: [] };

/* ───────── medidas ─────────
   Los mismos ejes del centro comercial: u corre hacia la calle 17 y v hacia el norte, desde la esquina suroccidental del edificio.
   El parque queda en v negativo: de −8,5 (el paseo pintado) a −52 (el andén de la avenida). */
const O = [2990, 3141], U = [.9932, -.1168], V = [.1168, .9932];
const PT = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
const LOC = (x, y) => { const dx = x - O[0], dy = y - O[1]; return [dx * U[0] + dy * U[1], dx * V[0] + dy * V[1]]; };
const BORDE = [[-6.7, -52], [70.4, -50.7], [71.8, -48.75], [71.75, -22.6], [73.3, -21], [74.5, -8.56], [-6.85, -8.56]];
const ESPL = [[-6.7, -52], [70.4, -50.7], [71.8, -48.75], [71.75, -40.5], [69.5, -36.9], [52.5, -36.9], [45, -38.6], [32, -43], [10, -43.6], [-6.75, -44]];
/* piso de la pérgola y de la fila de casetas del norte; su lado largo es el borde del sendero diagonal */
const PISO = [[-5.5, -8.56], [-5.5, -15.4], [1.8, -15.4], [1.8, -34], [4.6, -41.66], [37, -18.03], [40.4, -15.56], [40.4, -8.56]];
const TRI = [[5.5, -38.6], [35.2, -17], [5.1, -17.3]], hyp = u => -38.6 + (u - 5.5) * .7273;   /* la celosía y su hipotenusa */
const CODO = [42.2, -16.2];
/* senderos: [a, b, medio ancho, lado al que se corren los árboles que estorban (0: al suyo)] */
const SEND = [[[-5.5, -51], CODO, 1.6, 0], [CODO, [42, -8.5], 1.6, 0], [CODO, [73.6, -9.5], 1.4, 0], [[46, -38.4], [43.4, -17.6], 1.2, 0], [[-6.9, -38.6], [-1.5, -38.4], 1, 0], [[73.25, -49.8], [73.25, -22], 1.25, 1]];
const KC = [20.5, -21], KW = 9.4, KD = 5.4, KH = 3;       /* quiosco de café: centro, frente, fondo y alto */
const RK = [-1.5, -38.4], LET = [61.1, -35.9];            /* quiosco redondo y centro de las letras */
const CAJAS = [[14.6, 30.8, -48.6, -43.4], [-5.4, 39.9, -15.1, -9.5]];   /* casetas del mapa que se quedan: u0, u1, v0, v1 */
const dentro = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
/* distancia con signo a un tramo (positiva a su izquierda) y si cae entre sus extremos */
const alTramo = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l, d = (-(q[0] - a[0]) * dy + (q[1] - a[1]) * dx) / l; return { t, d, l, n: [-dy / l, dx / l], ok: t > -1 && t < l + 1 }; };
const azar = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
const treeNear = (x, y, r) => { const li = clamp((x / 60) | 0, 0, W.lx - 1), lj = clamp((y / 60) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const P = W.cellPT[j * W.lx + i]; if (P) for (let k = 0; k < P.length; k += 2) if (Math.hypot(P[k] - x, P[k + 1] - y) < r) return true; } return false; };
const forceTree = (x, y, h, sp) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp, h }); };

/* ───────── antes de levantar la ciudad ───────── */
export function prepEgoya() {
  if (!W.cellPT || !W.bHide || !W.ways) return;
  /* la pérgola (un bloque macizo en el mapa) y el quiosco redondo se hacen a mano; la fila de casetas de la explanada queda, pero oscura */
  { const b = findBld(PT(15, -25)[0], PT(15, -25)[1], 14); if (b < 0 || W.bR[b] > 40) return; W.bHide[b] = 1; }
  { const p = PT(RK[0], RK[1]), b = findBld(p[0], p[1], 5); if (b >= 0 && W.bR[b] < 8) W.bHide[b] = 1; }
  { const p = PT(22.5, -46), b = findBld(p[0], p[1], 7); if (b >= 0 && W.bH[b] < 6) fix(b, 3.1, [54, 52, 50], 2); }
  /* los dos senderos de un metro que traía el mapa los tiende este módulo, más anchos */
  { const c = PT(CODO[0], CODO[1]); W.ways.forEach(P => { if (P.cls !== 5 || P.hw > 1.1) return; for (let q = 0; q < P.length; q += 2) if (Math.hypot(P[q] - c[0], P[q + 1] - c[1]) < 3) { P.park = 1; return; } }); }
  /* árboles del mapa: fuera los que tapan las letras o caen en la pérgola, las casetas o el prado central; los que pisan un sendero se corren
     a su orilla; y cada uno queda de palma o de árbol de sombra según dónde esté */
  const F = W.forceTree = W.forceTree || new Map(), nuevos = [];
  for (let j = Math.floor(3070 / 60); j <= Math.floor(3145 / 60); j++) for (let i = Math.floor(2960 / 60); i <= Math.floor(3080 / 60); i++) {
    const ci = j * W.lx + i, T0 = W.cellPT[ci]; if (!T0) continue; const keep = [];
    for (let k = 0; k < T0.length; k += 2) {
      const x = T0[k], y = T0[k + 1], key = Math.round(x * 2) + '_' + Math.round(y * 2), q = LOC(x, y);
      if (!(q[0] > -10 && q[0] < 76 && q[1] > -54.6 && q[1] < -8.4) || F.has(key)) { keep.push(x, y); continue; }
      if (Math.abs(q[0] - LET[0]) < 7.6 && q[1] > -53.2 && q[1] < -33) continue;
      if (dentro(q[0], q[1], PISO) || Math.hypot(q[0] - RK[0], q[1] - RK[1]) < 3.3 || (q[0] > 52 && q[0] < 68 && q[1] > -34.5 && q[1] < -20)) continue;
      if (CAJAS.some(c => q[0] > c[0] && q[0] < c[1] && q[1] > c[2] && q[1] < c[3])) continue;
      const palma = (q[0] >= 44 && q[1] >= -32.5) || q[0] >= 70 || q[0] < -3.5, r = azar(x, y), sp = palma ? 2 : 0, h = palma ? 14 + r * 4.5 : 10.5 + r * 4.5;
      let mv = null; for (const [a, b, hw, lado] of SEND) { const e = alTramo(q, a, b); if (e.ok && Math.abs(e.d) < hw + .55) { const s = lado ? lado : e.d >= 0 ? 1 : -1, o = (hw + 1.1) * s - e.d; mv = [q[0] + e.n[0] * o, q[1] + e.n[1] * o]; break; } }
      if (mv) { nuevos.push([mv[0], mv[1], h, sp]); continue; }
      keep.push(x, y); F.set(key, { sp, h }); if (dentro(q[0], q[1], ESPL)) EGO.pits.push([x, y]);
    }
    W.cellPT[ci] = keep; }
  for (const [u, v, h, sp] of nuevos) { const p = PT(u, v); forceTree(p[0], p[1], h, sp); if (dentro(u, v, ESPL)) EGO.pits.push([Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2]); }
  /* lo que el mapa no trae: palmas sobre las calles 17 y 18, sombra en el prado del suroriente del sendero y arbustos en las jardineras */
  const siembra = (L, sp, h0, h1, r) => { for (const [u, v] of L) { const p = PT(u, v); if (treeNear(p[0], p[1], r)) continue; forceTree(p[0], p[1], h0 + azar(u, v) * (h1 - h0), sp); if (sp === 0 && dentro(u, v, ESPL)) EGO.pits.push([Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2]); } };
  siembra([[70.7, -42], [70.7, -33.5], [-5.4, -47], [-5.4, -33.5], [-5.4, -27], [-5.4, -20.5]], 2, 14, 18, 3.4);
  siembra([[14.5, -41], [21, -36.5], [29, -33.5], [36, -30], [30.5, -39.5], [38.5, -36], [41, -24.5], [0, -48.5], [-3.2, -31]], 0, 10.5, 15, 3.6);
  siembra([[-4, -17.5], [-.5, -16.9], [-3.5, -24], [0, -30.5], [-4.2, -29], [-1, -34.6], [54.1, -35.5], [68.1, -35.5]], 4, 1.3, 1.9, 1.4);
  siembra([[-3.8, -21], [.3, -23.4]], 5, 2.6, 3.2, 1.6);
  W.noWild = (W.noWild || []).concat([[PT(-9.6, -53.6), PT(75.2, -53.6), PT(75.2, -8.4), PT(-9.6, -8.4)]]);
  if (META.labels && !META.labels.some(l => /Egoy/i.test(l[0]) && Math.hypot(l[1] - 3020, l[2] - 3105) < 90)) META.labels.push(['Parque Lineal Egoyá', PT(27, -33)[0], PT(27, -33)[1], 2]);
  EGO.ready = true;
}

/* ───────── texturas ───────── */
function textures() {
  const R = rnd(4417), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const pasto = rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#56803a'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 9000; k++) { const x = R() * w, y = R() * h, j = R(); c.strokeStyle = j < .45 ? 'rgba(48,84,34,.5)' : j < .85 ? 'rgba(108,146,62,.42)' : 'rgba(150,158,84,.32)'; c.lineWidth = 1 + R(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - .5) * 5, y - 3 - R() * 5); c.stroke(); }
    for (let k = 0; k < 34; k++) { c.fillStyle = R() < .5 ? 'rgba(40,74,30,.12)' : 'rgba(150,176,84,.12)'; c.beginPath(); c.ellipse(R() * w, R() * h, 30 + R() * 60, 20 + R() * 50, R() * 3, 0, 7); c.fill(); } }));
  /* adoquín gris de la explanada, con alguna loseta blanca: 4 m por vuelta */
  const adoq = rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#6f6d69'; c.fillRect(0, 0, w, h);
    for (let j = 0; j < 32; j++) for (let i = -1; i < 16; i++) { const g = 138 + R() * 34, bl = R() < .035; c.fillStyle = bl ? '#e2dfd6' : `rgb(${g},${g - 2},${g - 6})`; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); }
    for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(50,44,38,${.04 + R() * .07})`; c.beginPath(); c.ellipse(R() * w, R() * h, 14 + R() * 40, 10 + R() * 26, R() * 3, 0, 7); c.fill(); } }));
  /* losa clara del piso de la pérgola: paños de un metro, 4 m por vuelta */
  const losa = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8f8c85'; c.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const g = 196 + R() * 22; c.fillStyle = `rgb(${g},${g - 3},${g - 10})`; c.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
    for (let k = 0; k < 700; k++) { c.fillStyle = R() < .5 ? 'rgba(40,36,30,.07)' : 'rgba(255,255,255,.08)'; c.fillRect(R() * w, R() * h, 2 + R() * 5, 2 + R() * 5); } }));
  /* celosía: cuadrícula blanca de 1,25 m sobre vacío */
  const reja = rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, w, 17); c.fillRect(0, 0, 17, h); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(17, 14, w - 17, 3); c.fillRect(14, 17, 3, h - 17); }));
  return { pasto, adoq, losa, reja };
}

/* ───────── fachadas del quiosco ───────── */
const KOSC = '#2f2c2a';
function pKioscoSur(d, w, h) {
  d.f(0, 0, w, h, KOSC); d.n(0, 0, w, h, 3, ['rgba(255,255,255,.04)', 'rgba(0,0,0,.1)'], .1, .4); d.f(0, 0, w, .12, '#1c1a19');
  d.f(.5, .9, 5.9, .1, '#8a6a48'); d.gl(.5, 1, 5.9, 1.25, { c0: '#70685a', c1: '#2c2620', m: 1.475, fr: '#15120f', mw: .06, lit: 'rgba(255,214,150,.9)' });
  for (let k = 0; k < 4; k++) d.f(.75 + k * 1.475, 1.9, .95, .22, ['#e7dcc2', '#d9c7a0', '#e7dcc2', '#c8b48c'][k]);
  d.f(6.9, 0, 1.05, 2.15, '#1a1715'); d.gl(7.02, 1.1, .81, .9, { c0: '#70685a', c1: '#2c2620', fr: '#15120f', lit: 'rgba(255,214,150,.7)' });
  d.f(8.25, .95, .85, 1.2, '#1d1b1a'); for (let q = 0; q < 6; q++) d.f(8.33, 1.08 + q * .17, .3 + d.R() * .38, .05, '#d8cfb8');
  d.f(0, 2.3, w, .09, '#7c2530'); d.t('EL PARISINO', w / 2, 2.66, .26, '#efe3c6', { mw: w - 1.2, wt: '900', lit: '#ffe9c0' }); d.g(0, 0, w, h, 'rgba(0,0,0,0)', 'rgba(0,0,0,.1)');
}
const pKioscoLado = puerta => function (d, w, h) {
  d.f(0, 0, w, h, KOSC); d.n(0, 0, w, h, 3, ['rgba(255,255,255,.04)', 'rgba(0,0,0,.1)'], .1, .4); d.f(0, 0, w, .12, '#1c1a19'); d.f(0, 2.3, w, .09, '#7c2530');
  if (puerta) { d.f(w / 2 - .5, 0, 1, 2.1, '#1a1715'); d.f(w / 2 + .32, 1, .06, .12, '#9a9488'); for (const x of [1.1, w - 2.5]) d.gl(x, 1.25, 1.4, .8, { c0: '#70685a', c1: '#2c2620', fr: '#15120f', lit: 'rgba(255,214,150,.6)' }); }
  else d.gl(w / 2 - 1.2, 1.1, 2.4, 1, { c0: '#70685a', c1: '#2c2620', m: 1.2, fr: '#15120f', lit: 'rgba(255,214,150,.7)' });
};

/* ───────── construcción ───────── */
export function buildEgoya() {
  if (!EGO.ready) return;
  const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y));   /* el suelo que de verdad se ve */
  const gp = (u, v) => { const p = PT(u, v); return gt(p[0], p[1]); };
  const TX = textures(), std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), dr = (f, u) => ({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: u });
  const M = { pasto: std(Object.assign({ map: TX.pasto, roughness: 1 }, dr(-1, -3))), adoq: std(Object.assign({ map: TX.adoq }, dr(-3, -8))), losa: std(Object.assign({ map: TX.losa }, dr(-4, -11))),
    reja: std({ map: TX.reja, alphaTest: .3, side: THREE.DoubleSide, roughness: .7 }), blanco: std({ color: 0xf1f0ea, roughness: .6 }), letra: std({ color: 0xf6f5f0, roughness: .7, emissive: 0xfff2d8, emissiveIntensity: 0 }),
    gris: std({ color: 0xa9a7a1 }), bord: std({ color: 0xbdb9af }), tierra: std({ color: 0x4a3a2c, roughness: 1 }), osc: std({ color: 0x302d2b, roughness: .8 }), caseta: std({ color: 0xa7aca4, roughness: .85 }), techoK: std({ color: 0x3b3a3c, roughness: .6, metalness: .2 }),
    azul: std({ color: 0x5c84a6, roughness: .6, metalness: .2 }), kiosco: std({ color: 0xdfe6ea, roughness: .7 }), vidrio: std({ color: 0x27323a, roughness: .25, metalness: .3 }), madera: std({ color: 0x6f4b2e, roughness: .8 }), hierro: std({ color: 0x3a3d40, roughness: .6, metalness: .5 }),
    poste: std({ color: 0x4d5a50, roughness: .5, metalness: .5 }), acero: std({ color: 0xc3c6c9, roughness: .45, metalness: .5 }), glow: std({ color: 0xeeeadf, roughness: .4, emissive: 0xffe3b4, emissiveIntensity: 0 }),
    toldo0: std({ color: 0xd3312a, side: THREE.DoubleSide }), toldo1: std({ color: 0x2f6fc0, side: THREE.DoubleSide }), toldo2: std({ color: 0xf0c22e, side: THREE.DoubleSide }), toldo3: std({ color: 0x2f9a58, side: THREE.DoubleSide }) };
  orthoPatch(M.pasto, 0, 1); M.glow.userData.night = 2.4; M.letra.userData.night = .55;
  const parts = new THREE.Group(), out = [], push = (B, mat, cast, ord) => { const m = B.mesh(mat, cast, ord); if (m) out.push(m); };
  const poli = Q => Q.map(p => PT(p[0], p[1])), uv4 = (x, y) => { const q = LOC(x, y); return [q[0] / 4, q[1] / 4]; };
  const put = (geo, mat, p, z, cast) => { const m = new THREE.Mesh(geo, mat); m.position.set(p[0], z, -p[1]); m.castShadow = cast !== false; m.receiveShadow = true; parts.add(m); return m; };
  const ang = d => Math.atan2(U[1] * d[0] + V[1] * d[1], U[0] * d[0] + V[0] * d[1]);   /* rumbo en el mapa de una dirección dada en (u, v) */

  /* 1. el suelo: prado, explanada, senderos y piso de la pérgola */
  { const B = new Buf(); drape(B, poli(BORDE), [], .13, (x, y) => [x / 9, y / 9], 4, gt); push(B, M.pasto, 0, 1); }
  { const B = new Buf(); drape(B, poli(ESPL), [], .19, uv4, 3.5, gt);
    for (const [a, b, hw] of SEND.slice(0, 5)) { const e = alTramo(a, a, b), nx = e.n[0] * hw, ny = e.n[1] * hw; drape(B, poli([[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]]), [], .19, uv4, 3, gt); }
    const disco = (c, r, n) => { const Q = []; for (let k = 0; k < n; k++) Q.push([c[0] + Math.cos(k / n * 6.2832) * r, c[1] + Math.sin(k / n * 6.2832) * r]); drape(B, poli(Q), [], .19, uv4, 3, gt); };
    disco(CODO, 2, 14); disco(RK, 3.5, 18);
    push(B, M.adoq, 0, 3); }
  { const B = new Buf(); drape(B, poli(PISO), [], .21, uv4, 3.5, gt); push(B, M.losa, 0, 4); }
  /* alcorques de los árboles que quedan sobre la explanada */
  for (const p of EGO.pits) { const z = gt(p[0], p[1]); box(parts, p, z, 1.6, 1.6, .3, U, M.bord, false); box(parts, p, z + .3, 1.3, 1.3, .03, U, M.tierra, false); }
  /* losetas sueltas sobre el prado, a la derecha de las letras */
  for (let k = 0; k < 7; k++) { const u = 68.2 + Math.sin(k * .5) * 1.6, v = -35.6 + k * 1.5; box(parts, PT(u, v), gp(u, v) + .12, 1, .55, .07, [U[0] + V[0] * .3 * (k % 2 ? 1 : -1), U[1] + V[1] * .3 * (k % 2 ? 1 : -1)], M.bord, false); }

  /* 2. las letras de «PEREIRA», de cara a la avenida: trazos de caja sobre un poyo */
  { const C = PT(LET[0], LET[1]), H = 2.1, s = .33, dp = .4, zb = gt(C[0], C[1]) + .55, L = [['P', 1.25], ['E', 1.2], ['R', 1.35], ['E', 1.2], ['I', .33], ['R', 1.35], ['A', 1.5]], gap = .32, tot = L.reduce((a, l) => a + l[1], 0) + gap * 6;
    const at = x => [C[0] + U[0] * (x - tot / 2), C[1] + U[1] * (x - tot / 2)], bar = (x0, x1, y0, y1) => box(parts, at((x0 + x1) / 2), zb + y0, x1 - x0, dp, y1 - y0, U, M.letra), dia = (xa, ya, xb, yb) => beam(parts, [...at(xa), zb + ya], [...at(xb), zb + yb], dp, s, M.letra);
    box(parts, C, zb - 1, tot + 1.2, 1.1, 1, U, M.gris);
    let x = 0; for (const [ch, w] of L) {
      if (ch === 'I') bar(x, x + s, 0, H);
      else if (ch === 'E') { bar(x, x + s, 0, H); bar(x, x + w, H - s, H); bar(x, x + w * .85, (H - s) / 2, (H + s) / 2); bar(x, x + w, 0, s); }
      else if (ch === 'A') { dia(x + s * .45, 0, x + w / 2, H - s * .3); dia(x + w - s * .45, 0, x + w / 2, H - s * .3); bar(x + w * .27, x + w * .73, H * .3, H * .3 + s * .8); }
      else { const ym = H * .46; bar(x, x + s, 0, H); bar(x, x + w, H - s, H); bar(x, x + w, ym, ym + s); bar(x + w - s, x + w, ym, H); if (ch === 'R') dia(x + w * .42, ym + s * .3, x + w - s * .5, s * .1); }
      x += w + gap; } }

  /* 3. la pérgola: celosía blanca a una sola cota sobre columnas que se abren en ramas */
  const zl = Math.max(gp(5.5, -38.6), gp(35.2, -17), gp(5.1, -17.3), gp(14, -25)) + 4.05, Q = [];
  { const B = new Buf(), P = TRI.map(p => [...PT(p[0], p[1]), zl + .13]); B.tri(P[0], P[1], P[2], [TRI[0][0] / 1.25, TRI[0][1] / 1.25, TRI[1][0] / 1.25, TRI[1][1] / 1.25, TRI[2][0] / 1.25, TRI[2][1] / 1.25]); push(B, M.reja, 1); }
  const viga = (a, b, w, h) => beam(parts, [...PT(a[0], a[1]), zl], [...PT(b[0], b[1]), zl], w, h, M.blanco);
  for (let k = 0; k < 3; k++) viga(TRI[k], TRI[(k + 1) % 3], .18, .32);
  for (const u of [10, 15, 20, 25, 30]) viga([u, -17.2], [u, hyp(u)], .12, .26);
  for (const v of [-22, -27, -32]) viga([5.3, v], [5.5 + (v + 38.6) / .7273, v], .12, .26);
  for (const [u, v] of [[10, -22], [10, -27], [10, -32], [15, -22], [15, -27], [20, -27], [7.6, -35.6], [14.5, -30.6], [22.3, -25.1], [28.4, -20.6], [32.6, -18.1], [6.6, -19.4], [28.3, -18.2]]) {
    const p = PT(u, v), zb = gt(p[0], p[1]) + .2; cyl(parts, p, zb, .12, .09, 2.3, M.blanco, 8); cyl(parts, p, zb, .26, .22, .16, M.gris, 8, false);
    for (const [du, dv] of [[1.45, 1.45], [-1.45, 1.45], [1.45, -1.45], [-1.45, -1.45]]) { const uu = u + du, vv = v + dv; if (vv > -17 || uu < 5.2 || vv < hyp(uu) - .1) continue; beam(parts, [...p, zb + 2.25], [...PT(uu, vv), zl - .1], .08, .08, M.blanco); } }
  /* el quiosco de café bajo la celosía */
  { const c = PT(KC[0], KC[1]), z = gt(c[0], c[1]) + .2, hu = KW / 2, hv = KD / 2, e = .04;
    box(parts, c, z - .5, KW, KD, KH + .5, U, M.osc); box(parts, c, z + KH, KW + .9, KD + .9, .16, U, M.techoK); box(parts, PT(KC[0] + 2.4, KC[1] + .6), z + KH + .16, 1.6, 1.1, .5, U, M.hierro, false);
    const cara = (a, b, paint) => Q.push({ p0: PT(a[0], a[1]), p1: PT(b[0], b[1]), z0: z, z1: z + KH, paint, below: 0, w: Math.hypot(b[0] - a[0], b[1] - a[1]), h: KH, k: 1 });
    cara([KC[0] - hu, KC[1] - hv - e], [KC[0] + hu, KC[1] - hv - e], pKioscoSur); cara([KC[0] + hu, KC[1] + hv + e], [KC[0] - hu, KC[1] + hv + e], pKioscoLado(true));
    cara([KC[0] - hu - e, KC[1] + hv], [KC[0] - hu - e, KC[1] - hv], pKioscoLado(false)); cara([KC[0] + hu + e, KC[1] - hv], [KC[0] + hu + e, KC[1] + hv], pKioscoLado(false)); }
  /* la caseta alargada del costado y el quiosco redondo */
  { const c = PT(4.2, -27.2), z = gt(c[0], c[1]) + .1; box(parts, c, z - .4, 9.2, 2.9, 3, V, M.caseta); box(parts, c, z + 2.6, 9.8, 3.5, .14, V, M.techoK); for (const dv of [-2.6, 0, 2.6]) box(parts, PT(4.2 - 1.47, -27.2 + dv), z + 1.25, 1.5, .06, .8, V, M.vidrio, false); }
  { const c = PT(RK[0], RK[1]), z = gt(c[0], c[1]) + .1; cyl(parts, c, z - .4, 2, 2, 3, M.kiosco, 20); cyl(parts, c, z + 1, 2.04, 2.04, 1, M.vidrio, 20, false); cyl(parts, c, z + 2.6, 2.75, .14, 1, M.azul, 20); cyl(parts, c, z + 2.52, 2.75, 2.75, .09, M.blanco, 20, false); }
  /* mesas y butacas bajo la celosía */
  for (const [u, v] of [[8.3, -24.5], [12.6, -24.3], [8.5, -29.3], [12.8, -29.8], [17.5, -28.6], [22, -25.9], [10.2, -19.6]]) { const p = PT(u, v), z = gt(p[0], p[1]) + .21; cyl(parts, p, z, .04, .04, .72, M.hierro, 6, false); cyl(parts, p, z + .72, .42, .42, .04, M.blanco, 12);
    for (let k = 0; k < 3; k++) { const a = u + k * 2.1; cyl(parts, [p[0] + Math.cos(a) * .78, p[1] + Math.sin(a) * .78], z, .17, .17, .45, M.madera, 8); } }

  /* 4. mobiliario: mojones de la calle 18, bancas, faroles y los carritos de la explanada */
  for (let v = -44; v < -9.5; v += 2.4) { if (Math.abs(v + 38.5) < 1.7) continue; const p = PT(-7.1, v); box(parts, p, gt(p[0], p[1]), .2, .2, 1.05, U, M.blanco); }
  const bench = (u, v, d) => { const p = PT(u, v), b = new THREE.Group(), z = gt(p[0], p[1]) + .19, add = (geo, mat, dx, dy, dz) => { const m = new THREE.Mesh(geo, mat); m.position.set(dx, dz, -dy); m.castShadow = true; m.receiveShadow = true; b.add(m); };
    add(new THREE.BoxGeometry(1.8, .07, .46), M.madera, 0, 0, .46); add(new THREE.BoxGeometry(1.8, .36, .06), M.madera, 0, -.24, .78); for (const dx of [-.72, .72]) add(new THREE.BoxGeometry(.08, .46, .42), M.hierro, dx, 0, .23); b.position.set(p[0], z, -p[1]); b.rotation.y = ang(d) - Math.PI / 2; parts.add(b); };
  for (const [u, v, d] of [[0, -44.7, [0, -1]], [7, -44.5, [0, -1]], [36, -42.4, [-.32, -.95]], [41.5, -40.5, [-.32, -.95]], [13.6, -40.2, [-.589, .808]], [24.9, -32, [-.589, .808]], [34.6, -24.8, [-.589, .808]], [55, -11.2, [0, -1]], [47.6, -30, [-1, 0]]]) bench(u, v, d);
  const lamps = [], lamp = (u, v, d) => { const p = PT(u, v), a = ang(d), z = gt(p[0], p[1]) + .15, c = Math.cos(a), s = Math.sin(a); put(new THREE.CylinderGeometry(.17, .19, .1, 10), M.poste, p, z + .05, false); put(new THREE.CylinderGeometry(.055, .09, 6.4, 8), M.poste, p, z + 3.2);
    put(new THREE.BoxGeometry(1.25, .08, .3), M.poste, [p[0] + c * .55, p[1] + s * .55], z + 6.42).rotation.y = a; put(new THREE.BoxGeometry(.6, .04, .22), M.glow, [p[0] + c * .85, p[1] + s * .85], z + 6.36, false).rotation.y = a; lamps.push([p[0] + c * .85, p[1] + s * .85, z]); };
  for (const [u, v, d] of [[4, -47, [1, 0]], [34, -46.6, [1, 0]], [50, -41, [1, 0]], [69, -42.5, [-1, 0]], [19.2, -35.8, [-.589, .808]], [30.5, -27.6, [-.589, .808]], [44.9, -13.2, [-1, -.3]], [60, -14.6, [0, 1]], [47.3, -24, [-1, 0]], [-3.6, -40.6, [0, 1]]]) lamp(u, v, d);
  [[33.5, -48.2], [38.6, -49.4], [47.5, -47.7], [-1.6, -49.2], [9.5, -41.3]].forEach(([u, v], k) => { const p = PT(u, v), z = gt(p[0], p[1]) + .19, mt = M['toldo' + (k % 4)], m = put(new THREE.ConeGeometry(1.55, .55, 8, 1, true), mt, p, z + 2.45); m.rotation.y = u;
    cyl(parts, p, z, .03, .03, 2.5, M.acero, 6, false); const q = PT(u + .25, v - .3); box(parts, q, z, 1.3, .65, .74, U, mt); box(parts, q, z + .74, 1.42, .77, .05, U, M.acero, false); });

  /* 5. de noche: el charco de luz de cada farol; y a escena */
  const AT = atlas(Q, 1024, 512), grp = mergeStatic(parts); grp.name = 'parque-egoya'; for (const m of out) grp.add(m); grp.add(AT.mesh);
  const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mPool = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffd9a0, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mPool.userData.night = .5;
  { const pg = new THREE.Group(); for (const q of lamps) { const m = new THREE.Mesh(new THREE.CircleGeometry(7.5, 20).rotateX(-Math.PI / 2), mPool); m.position.set(q[0], q[2] + .14, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); grp.add(pm); }
  TRK.nightMats = (TRK.nightMats || []).concat([AT.mat, M.glow, M.letra, mPool]); G.scene.add(grp); EGO.group = grp; EGO.scale = AT.scale;
}
