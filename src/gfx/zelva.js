/* OKO Tower con la terraza de Zelva, y la calle 8 inclinada (Pereira): la esquina de la calle 8 con carrera 16 Bis, en Pinares.

   · Dónde: carrera 16 Bis n.º 8-11. Planta y ejes, de OpenStreetMap; el aspecto, de Street View (calle 8, abril y febrero de 2024; carrera 16 Bis,
     2019) y de las fotos del local. El mapa le daba 22 pisos: en las fotos son un zócalo de tres y cuatro de vidrio, con la terraza encima.
   · La torre: zócalo de lámina negra calada con octágonos de todos los tamaños (al sur, un panal de acero abierto, con la torre volada encima);
     cuatro pisos de vidrio con parteluces negros y jardineras voladas; en la esquina, el tótem de avisos y el muro inclinado de OKO TOWER.
   · Zelva: la terraza con su cortaviento de vidrio, toldos, pérgola, barra, piso de damero, muebles, neones y el árbol de hojas rojas.
   · La calle 8, de la avenida Pinares a la carrera 15 Bis: baja hasta la 16 Bis, toca fondo frente a la torre y vuelve a subir. Placas de concreto
     abajo y asfalto agrietado arriba, doble línea amarilla, andenes, árboles en su alcorque, postes, farolas negras, el muro de los carros pintados
     con su armazón de acero, el muro de ladrillo con alambre y la bahía del D1.

   Medido sobre las fotos, con un error de un metro o así: las alturas (techo del zócalo, losa de la terraza y remate del vidrio). A ojo: el dibujo
   exacto de los calados y las jardineras, el reparto de la terraza y las cubiertas. Los avisos van en letra corriente, no con el logotipo. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { cyl, beam } from './victoria.js';
import { poner } from './carros.js';
import { arbol } from './arboles.js';
import { Obra, Mascara, bbox, dentro, dlinea, hash, rnd, suelo } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { rep, ruido, tinte as C } from './plazasol.js';
import { ALPES, charcos } from './losalpes.js';
import { ALP } from './losalpesdata.js';

export const ZEL = { ready: false, group: null, tri: 0, arboles: 0, carros: 0, matas: 0 };

/* ───────── cotas y plantas ───────── */
const XO = 3871.4, XE = 3893, YS = 2466.6, YN = 2490, XP = 3864.5, YR = 2468.5;   /* torre; oriente del mapa a la derecha. XP: el zócalo sale al occidente; YR: su cara sur, metida */
const Z1 = 1430.35, ZE = 1430.95, ZB = 1441.9, ZP = 1443.5, HP = 4.02, NP = 4, ZT = ZP + NP * HP, ZV = ZT + 3.4;   /* piso del D1, vestíbulo, faja de avisos, techo del zócalo, pisos, losa de la terraza y remate del cortaviento */
const R4 = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const SITIO = [[3863.6, 2464.2], [3886, 2461.9], [3899.4, 2463], [3903.4, 2497.5], [3903.2, 2519], [3893, 2527], [3866, 2524], [3863.6, 2492]];

/* ───────── la calle 8 por abscisas: s crece hacia el sur, desde la carrera 15 Bis; o > 0 es el costado oriental ───────── */
const EJE = ALP.ejes.find(e => e[0] === 'cl8')[3], SE = [0]; for (let k = 1; k < EJE.length; k++) SE.push(SE[k - 1] + Math.hypot(EJE[k][0] - EJE[k - 1][0], EJE[k][1] - EJE[k - 1][1]));
const LE = SE[SE.length - 1];
const en = s => { let k = 1; while (k < EJE.length - 1 && SE[k] < s) k++; const a = EJE[k - 1], b = EJE[k], l = SE[k] - SE[k - 1], t = (s - SE[k - 1]) / l; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const dirS = s => { const a = en(Math.max(0, s - 2)), b = en(Math.min(LE, s + 2)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
const pt = (s, o) => { const q = en(s), d = dirS(s); return [q[0] - d[1] * o, q[1] + d[0] * o]; };
const sY = y => { let a = 0, b = LE; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (en(m)[1] > y) a = m; else b = m; } return a; };   /* abscisa de una ordenada del mapa */
const HW = 3.9, ZC = .21, ZA = .36, S0 = sY(2664), S1 = sY(2614), S2 = sY(2604), S3 = sY(2467.6), S4 = sY(2453.5), S5 = sY(2396);   /* tramos de calzada, entre bocacalles */
const FRANJA = (() => { const I = [], D = []; for (let s = 0; s <= LE; s += 6) { I.push(pt(s, 7)); D.push(pt(s, -7.4)); } return I.concat(D.reverse()); })(), BF = bbox(FRANJA, 1);
/* la 16 Bis en su cruce: q metros desde el eje de la calle 8 (hacia el occidente, negativos), y o hacia el norte */
const cruz = (q, o) => { const d = q < 0 ? [.9948, .1021] : [.9942, -.1072]; return [3903 + d[0] * q - d[1] * o, 2461 + d[1] * q + d[0] * o]; }, HB = 3.3;
const enBoca = (x, y) => { if (y < 2450 || y > 2472 || x < 3862 || x > 3918) return false; const q = x - 3903, o = y - 2461 - q * (q < 0 ? .1026 : -.1078); return Math.abs(o) < HB + 1.6; };
const mia = (x, y) => x > BF[0] - 45 && x < BF[2] && y > BF[1] && y < BF[3] && (dentro(x, y, FRANJA) || dentro(x, y, SITIO) || enBoca(x, y));

/* ───────── antes de levantar la ciudad ───────── */
export function prepZelva() {
  if (!W.cellPT || !W.bHide) return;
  ALPES.fuera.push(mia);   /* Los Alpes no pone aquí árboles, postes, carros ni su torre */
  ALPES.bocas.push(enBoca, (x, y) => Math.abs(x - 3903) < 8 && Math.abs(y - 2461) < 9);
  const m = new Mascara(3850, 2386, 3930, 2676, 1); m.poli(SITIO, 0); m.poli(FRANJA, 0); m.poli([cruz(-39, -6), cruz(-3, -6), cruz(-3, 6), cruz(-39, 6)], 0); m.aplica();
  if (W.ways) for (const Q of W.ways) if (Q.cls < 5 && !Q.rio) for (const [h, f] of [['sinPoste', mia], ['sinFarola', mia], ['sinCalzada', enBoca], ['sinAnden', enBoca]]) { const pv = Q[h]; Q[h] = (x, y) => (pv && pv(x, y)) || f(x, y); }
  if (W.junc) for (const J of W.junc) if (enBoca(J.x, J.y)) { J.sinAnden = true; J.lift = -3; }
  { const pv = W.sinSenal; W.sinSenal = (x, y) => (pv && pv(x, y)) || mia(x, y); }
  ZEL.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(8111), DS = THREE.DoubleSide, M = {}, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, side: DS, vertexColors: true }, o));
  const piso = o => std(Object.assign({ roughness: .93, polygonOffset: true, polygonOffsetFactor: -2.6, polygonOffsetUnits: -5 }, o));
  const grieta = (c, x, y, n, p, q, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < n; k++) { x += (R() - .5) * p; y += q * (.4 + R()); c.lineTo(x, y); } c.stroke(); };
  /* lámina negra: juntas cada 3 m, algo de polvo y chorreado */
  M.lam = std({ roughness: .62, metalness: .08, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#e9ecee'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 2600, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.07)'], 9); for (let k = 0; k < 26; k++) { const x = R() * w, a = 60 + R() * 260, g = c.createLinearGradient(0, 0, 0, a); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, R() * h, 2 + R() * 9, a); } c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, h / 2, w, 2); })) });
  M.neg = std({ roughness: .6, metalness: .08 });   /* acero pintado: parteluces, bandejas, barandas */
  M.mue = std({ roughness: .75 });                 /* muebles de la terraza */
  M.cris = new THREE.MeshStandardMaterial({ color: 0xb8d2da, transparent: true, opacity: .2, roughness: .06, metalness: .3, depthWrite: false, side: DS });
  M.tol = std({ transparent: true, opacity: .82, roughness: .9 });
  /* placas de concreto: una vuelta, 7,8 × 14 m, con la junta del eje, las de cada 3,5 m, manchas de aceite, parches y grietas */
  M.pla = piso({ map: rep(tex(1024, 1024, (c, w, h) => { c.fillStyle = '#8b8981'; c.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { c.fillStyle = ['rgba(255,255,240,.07)', 'rgba(0,0,0,.05)', 'rgba(90,80,60,.07)', 'rgba(0,0,0,0)'][(R() * 4) | 0]; c.fillRect(i * w / 2, j * h / 4, w / 2, h / 4); } ruido(R, c, w, h, 26000, ['rgba(40,40,36,.12)', 'rgba(240,238,225,.1)'], 3);
    for (const x of [.13, .37, .63, .87]) { const g = c.createLinearGradient((x - .07) * w, 0, (x + .07) * w, 0); g.addColorStop(0, 'rgba(40,38,34,0)'); g.addColorStop(.5, 'rgba(40,38,34,.16)'); g.addColorStop(1, 'rgba(40,38,34,0)'); c.fillStyle = g; c.fillRect((x - .07) * w, 0, .14 * w, h); }
    for (let k = 0; k < 16; k++) { const x = R() * w, y = R() * h, a = 8 + R() * 34, g = c.createRadialGradient(x, y, 0, x, y, a); g.addColorStop(0, 'rgba(24,22,20,.3)'); g.addColorStop(1, 'rgba(24,22,20,0)'); c.fillStyle = g; c.fillRect(x - a, y - a, a * 2, a * 2); }
    c.fillStyle = 'rgba(70,69,64,.7)'; c.fillRect(w * .55, h * .31, w * .2, h * .12); for (let k = 0; k < 7; k++) grieta(c, R() * w, R() * h, 6, 60, 34, 'rgba(26,25,22,.6)', 1.8);
    c.fillStyle = 'rgba(28,27,25,.8)'; c.fillRect(w / 2 - 2, 0, 4, h); for (let j = 0; j < 4; j++) c.fillRect(0, j * h / 4, w, 4); })) });
  /* asfalto viejo, cuarteado a lo largo */
  M.asf = piso({ map: rep(tex(1024, 1024, (c, w, h) => { c.fillStyle = '#5f5f60'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 30000, ['rgba(20,20,22,.2)', 'rgba(200,200,198,.12)'], 3); for (let k = 0; k < 6; k++) { c.fillStyle = k & 1 ? 'rgba(34,34,36,.35)' : 'rgba(130,130,128,.2)'; c.fillRect(R() * w * .8, R() * h, 60 + R() * 170, 60 + R() * 240); }
    for (const x of [.24, .3, .5, .72]) for (let y = 0; y < h; y += 200) { grieta(c, x * w + (R() - .5) * 30, y, 8, 36, 26, 'rgba(18,18,19,.8)', 2.4); if (R() < .7) grieta(c, x * w, y + 40, 5, 120, 12, 'rgba(18,18,19,.65)', 1.6); } })) });
  /* andén de concreto con mugre y juntas (3 m), prado y ladrillo viejo del muro (2,4 m) */
  M.and = piso({ map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#aaa79d'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 9000, ['rgba(50,50,44,.13)', 'rgba(245,244,235,.1)'], 4); for (let k = 0; k < 12; k++) { const x = R() * w, y = R() * h, a = 30 + R() * 90, g = c.createRadialGradient(x, y, 0, x, y, a); g.addColorStop(0, 'rgba(60,62,48,.2)'); g.addColorStop(1, 'rgba(60,62,48,0)'); c.fillStyle = g; c.fillRect(x - a, y - a, a * 2, a * 2); } c.fillStyle = 'rgba(38,40,32,.55)'; for (const v of [0, .5]) { c.fillRect(0, v * h, w, 3); c.fillRect(v * w, 0, 3, h); } })) });
  M.pra = piso({ map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#5b8a3c'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 24000, ['rgba(26,64,20,.25)', 'rgba(170,200,90,.18)', 'rgba(120,96,56,.12)'], 5); })) });
  M.lad = std({ map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#93887a'; c.fillRect(0, 0, w, h); const K = ['#9c5a41', '#8d4f39', '#a8654a', '#7f4735', '#b0705a', '#94573f'], n = 26, m = 9; for (let j = 0; j < n; j++) for (let i = -1; i < m; i++) { c.fillStyle = K[(R() * 6) | 0]; c.fillRect((i + (j & 1) * .5) * w / m + 2, j * h / n + 2, w / m - 4, h / n - 4.5); } ruido(R, c, w, h, 5000, ['rgba(30,24,18,.16)', 'rgba(230,215,195,.1)'], 7); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(30,34,24,.4)'); g.addColorStop(.4, 'rgba(30,34,24,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); })) });
  M.pos = new THREE.MeshStandardMaterial({ color: 0x5b4a39, roughness: .95 });   /* poste de madera, curtido */
  M.con = std({ map: M.and.map, roughness: .92 });
  /* follaje de las jardineras: helecho, mata colgante, palmita y hoja ancha (cuatro cuadros de un lienzo) */
  M.hoj = std({ alphaTest: .42, roughness: .8, map: tex(1024, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); const q = 512, V = ['#4f7f2c', '#5f9433', '#3f6d26', '#78a63f', '#8db84c', '#35601f'];
    const pluma = (x, y, a, l, cae, an) => { const n = 26; let px = x, py = y, t = a; c.lineCap = 'round'; for (let k = 0; k < n; k++) { const s = l / n; t += cae / n; const nx = px + Math.cos(t) * s, ny = py + Math.sin(t) * s; c.strokeStyle = '#4c6a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); const b = an * Math.sin(Math.PI * (k + 1.5) / (n + 2)); c.lineWidth = 6; for (const g of [1, -1]) { c.strokeStyle = V[(R() * 6) | 0]; c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx + Math.cos(t + g * 1.05) * b, ny + Math.sin(t + g * 1.05) * b); c.stroke(); } px = nx; py = ny; } };
    const celda = (i, j, f) => { c.save(); c.beginPath(); c.rect(i * q + 4, j * q + 4, q - 8, q - 8); c.clip(); c.translate(i * q, j * q); f(); c.restore(); };
    celda(0, 0, () => { for (let k = 0; k < 19; k++) { const a = -Math.PI / 2 + (k / 18 - .5) * 2.7; pluma(256, 480, a, 250 + R() * 130, Math.sign(a + Math.PI / 2 || 1) * (.7 + R() * .8), 44); } });
    celda(1, 0, () => { for (let k = 0; k < 54; k++) { let x = 14 + R() * 484, y = 6, l = 130 + R() * 330; c.strokeStyle = '#46612c'; c.lineWidth = 2; for (let s = 0; s < l; s += 11) { const nx = x + (R() - .5) * 9; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, y + 11); c.stroke(); x = nx; y += 11; for (const g of [1, -1]) { c.fillStyle = V[(R() * 6) | 0]; c.beginPath(); c.ellipse(x + g * 7, y + 3, 8.5, 5, g * .7, 0, 6.3); c.fill(); } } } });
    celda(0, 1, () => { for (let k = 0; k < 13; k++) { const a = -Math.PI / 2 + (k / 12 - .5) * 2.9; pluma(256, 440, a, 330 + R() * 100, Math.sign(a + Math.PI / 2 || 1) * 1.1, 78); } });
    celda(1, 1, () => { for (let k = 0; k < 17; k++) { const a = -Math.PI / 2 + (R() - .5) * 2.6, l = 130 + R() * 250, x = 256 + Math.cos(a) * l, y = 490 + Math.sin(a) * l; c.strokeStyle = '#55752f'; c.lineWidth = 6; c.beginPath(); c.moveTo(256, 495); c.quadraticCurveTo(256 + Math.cos(a) * l * .3, 490 + Math.sin(a) * l * .8, x, y); c.stroke(); c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2 + (R() - .5)); c.fillStyle = V[(R() * 5) | 0]; c.beginPath(); c.moveTo(0, 40); c.bezierCurveTo(74, 34, 62, -40, 0, -74); c.bezierCurveTo(-62, -40, -74, 34, 0, 40); c.fill(); c.strokeStyle = 'rgba(210,228,150,.5)'; c.lineWidth = 3; for (let q = -2; q < 3; q++) { c.beginPath(); c.moveTo(0, 34); c.lineTo(q * 21, -28 + Math.abs(q) * 9); c.stroke(); } c.restore(); } }); }) });
  /* alambre de concertina y malla eslabonada */
  M.ala = std({ alphaTest: .35, metalness: .4, roughness: .5, map: rep(tex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#9a9d9e'; c.lineWidth = 4; for (let k = -1; k < 6; k++) { c.beginPath(); c.ellipse(k * 51 + 25, h / 2, 40, h * .44, 0, 0, 6.3); c.stroke(); } c.lineWidth = 3; for (let k = 0; k < 40; k++) { const x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.stroke(); } })) });
  M.mal = std({ alphaTest: .3, metalness: .5, roughness: .5, map: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#8d9296'; c.lineWidth = 7; for (let k = -1; k < 3; k++) for (const g of [1, -1]) { c.beginPath(); c.moveTo(k * 64, g > 0 ? 0 : h); c.lineTo(k * 64 + 128, g > 0 ? h : 0); c.stroke(); } })) });
  return M;
}

/* ───────── los vidrios: un vano de cinco paños por un piso, en cuatro versiones, y el del zócalo; con su mapa de luces ───────── */
function vidrios() {
  const LZ = ['#ffdca0', '#ffe9c4', '#e6eeff', '#ffd089'];
  const pinta = noche => tex(noche ? 512 : 1024, noche ? 512 : 1024, (c, w, h) => { const R = rnd(977), F = (x, y, a, b, k) => { c.fillStyle = k; c.fillRect(x, y, a, b); }, q = h / 5; F(0, 0, w, h, noche ? '#000' : '#12171b');
    for (let r = 0; r < 5; r++) for (let p = 0; p < 5; p++) { const x = p * w / 5, y = r * q, a = w / 5, on = R() < (r < 4 ? .46 : .75), l = LZ[(R() * 4) | 0], cor = R(), ca = .15 + R() * .5, tono = R(), nub = R(), sill = R();
      if (noche) { if (on) { const g = c.createLinearGradient(0, y, 0, y + q); g.addColorStop(0, l); g.addColorStop(1, '#5c4526'); c.fillStyle = g; c.fillRect(x, y, a, q); if (cor < .3) F(x, y, a, q * ca, 'rgba(90,66,36,.55)'); F(x + a * .2, y + q * .72, a * .5, q * .28, 'rgba(10,8,5,.6)'); } continue; }
      const g = c.createLinearGradient(0, y, 0, y + q), T = tono < .45 ? ['#b9c6cb', '#93a5ad', '#4d5a60'] : tono < .7 ? ['#8b9da5', '#6b7d85', '#353f44'] : ['#dde4e5', '#b5c3c8', '#66757b']; g.addColorStop(0, T[0]); g.addColorStop(.5, T[1]); g.addColorStop(1, T[2]); c.fillStyle = r < 4 ? g : '#1c262d'; c.fillRect(x, y, a, q);
      if (r < 4) { F(x, y, a, q * .06, 'rgba(12,16,20,.55)'); c.fillStyle = 'rgba(240,246,250,.16)'; c.beginPath(); c.ellipse(x + a * nub, y + q * (.2 + .3 * nub), a * .6, q * .1, .2, 0, 6.3); c.fill(); if (cor < .3) F(x, y, a, q * ca, 'rgba(208,206,196,.42)'); F(x + a * .15, y + q * (.8 - sill * .1), a * .6, q * .2, 'rgba(14,20,26,.35)'); }
      else { c.fillStyle = 'rgba(120,150,165,.28)'; c.beginPath(); c.moveTo(x + a * .1, y); c.lineTo(x + a * .5, y); c.lineTo(x + a * .9, y + q); c.lineTo(x + a * .5, y + q); c.fill(); F(x + a * .1, y + q * .55, a * .7, q * .05, 'rgba(200,190,160,.25)'); }
    } if (!noche) { c.fillStyle = 'rgba(8,10,12,.0)'; } });
  const a = pinta(false), b = pinta(true); a.wrapS = b.wrapS = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: a, emissiveMap: b, emissive: 0xffffff, emissiveIntensity: 0, roughness: .16, metalness: .12, side: THREE.DoubleSide, vertexColors: true }); m.userData.night = .75; return m;
}

/* ───────── calcas: avisos, puertas, el mural y el piso de la terraza ───────── */
const GORDA = '"Arial Black", "Helvetica Neue", Arial, sans-serif', FINA = '"Helvetica Neue", "Segoe UI", Arial, sans-serif', SERIF = 'Didot, "Bodoni MT", "Playfair Display", Georgia, serif', MANO = '"Segoe Script", "Brush Script MT", "Comic Sans MS", cursive';
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(616);
  const letra = (d, t, x, y, an, al, col, o) => { o = o || {}; for (const [c, k] of [[d.c, col], [d.e, o.luz === undefined ? col : o.luz]]) { if (!k) continue; c.save(); c.font = (o.est || '700') + ' 200px ' + (o.fam || PALO); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const m = c.measureText(t); c.translate(d.X(x), d.Y(y)); c.scale(an * d.sx / m.width, al * d.sy / (m.actualBoundingBoxAscent || 145)); if (o.hilo && c === d.c) { c.lineWidth = o.hilo; c.lineJoin = 'round'; c.strokeStyle = o.bor || k; c.strokeText(t, 0, 0); } c.fillStyle = k; c.fillText(t, 0, 0); c.restore(); } };
  const pol = (d, P, col, luz) => { for (const [c, k] of [[d.c, col], [d.e, luz === undefined ? col : luz]]) { if (!k) continue; c.fillStyle = k; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(d.X(p[0]), d.Y(p[1])) : c.moveTo(d.X(p[0]), d.Y(p[1])))); c.closePath(); c.fill(); } };
  const cheb = (d, x, y, a) => pol(d, [[x + a, y + a], [x + a * .45, y + a], [x, y + a * .5], [x + a * .45, y], [x + a, y], [x + a * .5, y + a * .5]], '#f7c51e');
  /* tótem de la esquina, 2,3 m de ancho */
  A.add('hol', 2.3, .8, 110, d => { d.rr(0, 0, 2.3, .8, '#23262a'); letra(d, 'Holdings', .5, .4, 1.3, .22, '#c9ccce', { fam: FINA, est: '400', luz: '#8a8c8e' }); letra(d, 'B P O', .8, .14, .7, .15, '#c9ccce', { fam: FINA, est: '400', luz: '#8a8c8e' }); });
  A.add('cols', 2.3, 2.1, 130, d => { d.grad(0, 0, 2.3, 2.1, '#1f5fb8', '#174c9b'); d.luz(0, 0, 2.3, 2.1, '#1c4f9c'); cheb(d, .8, 1.02, .72); letra(d, 'Colsubsidio', .2, .5, 1.9, .3, '#ffffff'); });
  const d1 = (d, x, y, a, b) => { d.r(x, y, a, b, '#f3f2ee'); d.luz(x, y, a, b, '#c9c6bd'); d.r(x + a * .06, y + b * .16, a * .88, b * .78, '#d8262c'); d.luz(x + a * .06, y + b * .16, a * .88, b * .78, '#b01c20'); letra(d, 'Tiendas', x + a * .24, y + b * .8, a * .5, b * .08, '#ffffff'); letra(d, 'D', x + a * .2, y + b * .26, a * .5, b * .47, '#ffffff', { fam: GORDA }); for (const c of [d.c, d.e]) { c.fillStyle = '#f7c51e'; c.beginPath(); c.arc(d.X(x + a * .64), d.Y(y + b * .57), a * .15 * d.sx, 0, 6.3); c.fill(); } letra(d, '1', x + a * .59, y + b * .5, a * .09, b * .14, '#1b3f8c', { fam: GORDA }); letra(d, 'de todos!', x + a * .22, y + b * .045, a * .58, b * .075, '#1b3f8c', { fam: GORDA, luz: '#1b3f8c' }); };
  A.add('d1', 1.8, 2.3, 140, d => d1(d, 0, 0, 1.8, 2.3));
  A.add('zel', 2.3, 2.9, 140, d => { d.rr(0, 0, 2.3, 2.9, '#4a4e51'); d.luz(0, 0, 2.3, 2.9, '#1a1c1d'); const c = d.c; c.save(); c.globalAlpha = .55; for (const [x, y, a0] of [[0, 2.9, -.5], [2.3, 2.7, -2.3], [0, .1, .6], [2.3, .2, 2.5], [1.2, 2.95, -1.4]]) for (let k = 0; k < 7; k++) { const a = a0 + (k - 3) * .3, l = .62 + R() * .4; c.strokeStyle = '#8d9396'; c.lineWidth = .022 * d.sx; c.beginPath(); c.moveTo(d.X(x), d.Y(y)); c.lineTo(d.X(x + Math.cos(a) * l), d.Y(y + Math.sin(a) * l)); c.stroke(); for (let s = .25; s < 1; s += .09) for (const g of [1, -1]) { const px = x + Math.cos(a) * l * s, py = y + Math.sin(a) * l * s; c.lineWidth = .03 * d.sx; c.beginPath(); c.moveTo(d.X(px), d.Y(py)); c.lineTo(d.X(px + Math.cos(a + g * .8) * .15), d.Y(py + Math.sin(a + g * .8) * .15)); c.stroke(); } } c.restore(); d.r(.2, 1.02, 1.9, .82, 'rgba(66,70,73,.8)'); letra(d, 'ZELVA', .28, 1.2, 1.74, .5, '#e9e9e4', { fam: FINA, est: '300', luz: '#fff6e0' }); letra(d, 'ROOFTOP', .78, .88, .74, .1, '#d5d6d2', { fam: FINA, est: '400', luz: '#c8c4b4' }); d.r(1.05, 2.18, .2, .02, '#d5d6d2'); d.r(1.14, 2.08, .02, .22, '#d5d6d2'); });
  A.add('sup', 2.3, 1.1, 130, d => { d.rr(0, 0, 2.3, 1.1, '#3a3d40'); letra(d, 'SuperPagos.', .15, .48, 2, .34, '#f0b41c', { est: 'italic 900' }); letra(d, 'Fintech', 1.5, .24, .55, .13, '#e8e8e4', { luz: '#b0b0a8' }); });
  /* fajas de avisos sobre la lámina, y el muro de la esquina */
  const suelta = (k, t, an, al, col, o) => A.add(k, an, al * 1.45, 90, d => letra(d, t, an * .01, al * .32, an * .98, al, col, o));
  suelta('eps', 'EPS sura', 4, .62, '#cfd2d3', { luz: '#ffffff' }); suelta('csb', 'Colsubsidio Centro Médico', 7.6, .55, '#e3e4e2', { luz: '#ffffff' }); A.add('che', .8, .8, 90, d => cheb(d, .04, .04, .72));
  A.add('oko', 4.6, 1.7, 150, d => { letra(d, 'OKO', .45, .52, 3.5, .86, '#c9cbca', { fam: SERIF, est: '400', luz: '#fff2d8' }); letra(d, 'TOWER', 2.85, .2, 1.12, .2, '#c9cbca', { fam: SERIF, est: '400', luz: '#e8dcc0' }); });
  /* el D1: puerta corrediza con el local detrás, y los carritos */
  A.add('pd1', 3.4, 3.2, 110, d => { d.rr(0, 0, 3.4, 3.2, '#1b1d1f'); d.grad(.08, .06, 3.24, 3.06, '#cfd6d4', '#8c9391'); d.luz(.08, .06, 3.24, 3.06, '#e9efe9'); for (let k = 0; k < 5; k++) { d.r(.12, .3 + k * .42, 3.16, .06, '#f2f2ee'); for (let x = .15; x < 3.2; x += .13) { const q = ['#d8262c', '#f0b41c', '#2a6fc0', '#3c9a4c', '#f3efe4', '#8a4a2a'][(R() * 6) | 0]; d.r(x, .36 + k * .42, .1, .16 + R() * .16, q); } } d.r(.08, 2.7, 3.24, .42, '#f4f4f0'); for (const x of [.5, 1.6, 2.7]) { d.r(x, 2.85, .5, .1, '#ffffff'); d.luz(x, 2.85, .5, .1, '#ffffff'); } for (const x of [0, .82, 1.66, 2.5, 3.32]) d.rr(x, 0, .08, 3.2, '#1b1d1f'); d.rr(0, 2.45, 3.4, .07, '#1b1d1f'); d.r(1.15, 1.15, .36, .5, '#f0c030'); d.r(1.95, 1.15, .36, .5, '#d8262c'); });
  A.add('carr', 4, 1.1, 90, d => { const c = d.c; c.strokeStyle = '#b9bdbf'; for (let k = 0; k < 13; k++) { const x = .1 + k * .28; c.lineWidth = 2.4; c.strokeRect(d.X(x), d.Y(.95), .7 * d.sx, .45 * d.sy); for (let q = 1; q < 6; q++) d.linea(x + q * .115, .5, x + q * .115, .95, '#a7abad', .014); d.linea(x + .1, .5, x + .04, .12, '#b9bdbf', .025); d.linea(x + .6, .5, x + .66, .12, '#b9bdbf', .025); d.r(x - .05, .93, .1, .1, '#d8262c'); d.r(x, .04, .1, .1, '#222'); } });
  A.add('ves', 5, 3.5, 80, d => { d.rr(0, 0, 5, 3.5, '#131517'); d.grad(.08, .06, 4.84, 3.36, '#4a4238', '#26221e'); d.luz(.08, .06, 4.84, 3.36, '#c79a5c'); d.r(1.6, .1, 1.9, .95, '#5a4630'); d.r(1.6, 1.02, 1.9, .06, '#c8b088'); letra(d, 'OKO', 1.95, 1.9, 1.2, .4, '#e8dcc0', { fam: SERIF, est: '400' }); for (const x of [0, 1.22, 2.46, 3.7, 4.92]) d.rr(x, 0, .08, 3.5, '#131517'); d.rr(0, 2.4, 5, .07, '#131517'); });
  /* el mural de los carros: líneas blancas sobre gris, 15 × 3 m */
  A.add('mur', 15, 3, 88, d => { d.rr(0, 0, 15, 3, '#4d4f50'); const c = d.c, L = (P, w, cur) => { c.lineWidth = w * d.sx; c.beginPath(); P.forEach((p, i) => (i ? (cur && i < P.length - 1 ? c.quadraticCurveTo(d.X(p[0]), d.Y(p[1]), d.X((p[0] + P[i + 1][0]) / 2), d.Y((p[1] + P[i + 1][1]) / 2)) : c.lineTo(d.X(p[0]), d.Y(p[1]))) : c.moveTo(d.X(p[0]), d.Y(p[1])))); c.stroke(); };
    for (let k = 0; k < 90; k++) { const x = R() * 15, a = .3 + R() * 1.6; d.r(x, 3 - a, .03 + R() * .12, a, 'rgba(20,20,20,.08)'); d.r(R() * 15, R() * .5, .4 + R(), .1 + R() * .3, 'rgba(160,150,130,.07)'); } c.strokeStyle = '#e9eae7'; c.lineCap = 'round';
    /* de frente: techo, parabrisas, capó, farolas y parrilla. t: rojo de las luces traseras */
    const frente = (x, y, s, t) => { const p = (a, b) => [x + a * s, y + b * s]; L([p(-.95, .1), p(-1.05, .5), p(-.95, .78), p(-.7, .88), p(-.52, 1.3), p(-.3, 1.38), p(.3, 1.38), p(.52, 1.3), p(.7, .88), p(.95, .78), p(1.05, .5), p(.95, .1)], .045, 1); L([p(-.66, .9), p(.66, .9)], .03); L([p(-.95, .1), p(-.7, .02), p(.7, .02), p(.95, .1)], .035); L([p(-.4, .34), p(.4, .34)], .03); L([p(-.4, .2), p(.4, .2)], .03); for (const g of [1, -1]) { L([p(.88 * g, .66), p(.55 * g, .6), p(.6 * g, .48), p(.9 * g, .52), p(.88 * g, .66)], .035); if (t) { pol(d, [p(.86 * g, .64), p(.58 * g, .59), p(.62 * g, .5), p(.87 * g, .53)], '#cf2a2a', '#000'); } L([p(.98 * g, .1), p(.96 * g, -.06), p(.72 * g, -.06)], .06); } };
    const lado = (x, y, s) => { const p = (a, b) => [x + a * s, y + b * s]; L([p(-2, .3), p(-1.95, .62), p(-1.1, .74), p(-.5, 1.16), p(.5, 1.18), p(1.2, .78), p(1.95, .66), p(2, .3)], .045, 1); L([p(-1, .74), p(1.1, .76)], .028); L([p(0, .74), p(0, 1.14)], .028); L([p(-.85, .22), p(.8, .22)], .035); for (const a of [-1.25, 1.2]) { d.aro(...p(a, .24), .33 * s, '#e9eae7', .045); d.aro(...p(a, .24), .17 * s, '#e9eae7', .03); } };
    frente(2, .75, 1.15, 1); frente(5.3, .8, 1.15, 0); lado(11.9, .7, 1.25);
    d.aro(8.3, 1.75, 1.02, '#e9eae7', .07); d.aro(8.3, 1.75, .9, '#e9eae7', .03); letra(d, 'PINAR', 7.55, 1.78, 1.5, .42, '#f2f2ee', { fam: GORDA, est: 'italic 900', luz: null }); letra(d, 'AUTOS', 7.65, 1.3, 1.3, .34, '#f2f2ee', { fam: GORDA, est: 'italic 900', luz: null }); d.r(7.5, 1.7, 1.6, .035, '#f2f2ee'); letra(d, 'Clasicos y deportivos', .4, 2.6, 1.7, .16, '#c9cbc8', { fam: MANO, est: 'italic 400', luz: null }); });
  A.add('vis', 4.4, 1.7, 90, d => { d.rr(0, 0, 4.4, 1.7, '#26282a'); for (let k = 0; k < 34; k++) letra(d, 'VIS', .1 + (k % 9) * .38 + (R() - .5) * .1, .15 + ((k / 9) | 0) * .4 + R() * .1, .2, .1, 'rgba(196,170,110,.65)', { luz: null }); d.r(3.55, .06, .7, 1.58, '#202224'); const c = d.c; c.save(); c.translate(d.X(4.08), d.Y(.18)); c.rotate(-Math.PI / 2); c.fillStyle = '#cbb27a'; c.font = '700 ' + Math.round(.4 * d.sy) + 'px ' + PALO; c.fillText('TOWER', 0, 0); c.restore(); });
  /* grafitos del muro de ladrillo (fondo transparente) */
  A.add('gra', 7, 2, 80, d => { const c = d.c; for (let k = 0; k < 9; k++) { c.strokeStyle = ['#c32a34', '#1c1d20', '#e7e5de', '#27406e'][k % 4]; c.lineWidth = (.05 + R() * .06) * d.sx; c.lineJoin = c.lineCap = 'round'; c.beginPath(); let x = .4 + k * .7, y = .9 + R() * .4; c.moveTo(d.X(x), d.Y(y)); for (let i = 0; i < 7; i++) { const a = x + (R() - .35) * .7, b = clamp(y + (R() - .5) * 1.4, .15, 1.8); c.quadraticCurveTo(d.X(x + R() * .4), d.Y(b), d.X(a), d.Y((y + b) / 2)); x = a; y = b; } c.stroke(); } });
  /* la terraza: damero, neones, botellero y tela del toldo */
  A.add('dam', 6, 6, 64, d => { for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) { const q = (i + j) & 1; d.r(i * .3, j * .3, .3, .3, q ? '#e6e4dd' : '#1f2123'); d.luz(i * .3, j * .3, .3, .3, q ? '#6b5434' : '#120e08'); } });
  const neon = (k, L, w, h, col, luz) => A.add(k, w, h, 110, d => { L.forEach(([t, y, an, al, fam], i) => letra(d, t, (w - an) / 2, y, an, al, col, { fam, est: 'italic 700', luz })); });
  neon('nvd', [['SAVE WATER', .98, 2.1, .26, FINA], ['DRINK', .6, 1.1, .24, FINA], ['Champagne', .12, 2.3, .4, MANO]], 2.6, 1.4, '#49f08a', '#5dff9a'); neon('nzl', [['ZELVA', .15, 4.4, .95, FINA]], 4.6, 1.3, '#f3f3ec', '#fff2d2');
  A.add('bar', 6, 2.5, 80, d => { d.rr(0, 0, 6, 2.5, '#2a211a'); d.luz(0, 0, 6, 2.5, '#4a2f16'); for (let j = 0; j < 4; j++) { d.r(.1, .25 + j * .56, 5.8, .05, '#a87c48'); d.luz(.1, .3 + j * .56, 5.8, .4, '#d99a4a'); for (let x = .16; x < 5.8; x += .115) { const h = .22 + R() * .16; d.r(x, .3 + j * .56, .075, h, ['#4c7a3c', '#8a3a22', '#c98a2a', '#d8d4c4', '#35506a', '#5a3a1e'][(R() * 6) | 0]); d.r(x - .003, .3 + j * .56 + h * .62, .028, h * .4, '#3a2a1c'); d.r(x + .05, .3 + j * .56 + h * .62, .028, h * .4, '#3a2a1c'); d.luz(x, .3 + j * .56, .075, h * .62, '#5a3214'); } } });
  return A;
}

/* ───────── construcción ───────── */
const NEG = C('#45413b'), ACE = C('#2e2b28'), LAM = C('#625c54'), LAC = C('#706a62'), TIN = [1, 1, 1], GRI = C('#cfccc2'), AMA = C('#e0ad1e'), BLA = C('#e9e8e2'), ROJ = C('#c23a2c'), MAD = C('#8b6238'), OSC = C('#201f1f');
export function buildZelva() {
  if (!ZEL.ready || ZEL.group) return;
  const O = new Obra('zelva'), M = materiales(), A = calcas(), cal = A.mat(.95), vid = vidrios(), R = rnd(1608), LUCES = [];
  TRK.nightMats = (TRK.nightMats || []).concat([cal, vid]);
  const K = { O, M, A, R, LUCES, D: O.buf(cal, false, 1), V: O.buf(vid, false), L: O.buf(M.lam), N: O.buf(M.neg), Q: O.buf(M.mue), H: O.buf(M.hoj, true, 0), X: O.buf(M.cris, false, 3), T: O.buf(M.tol, true, 3), Bm: O.buf(M.con), Bl: O.buf(M.lad), Bp: O.buf(M.pla, false, 3), Bs: O.buf(M.asf, false, 3), Ba: O.buf(M.and, false, 3), Bv: O.buf(M.pra, false, 3) };
  zocalo(K); torre(K); terraza(K); entorno(K); calle(K); muros(K); charcos(O, LUCES);
  const g = O.fin(), lejos = new Map([[M.mue, 500], [M.ala, 700], [M.mal, 700], [M.cris, 1500], [M.tol, 1500], [M.hoj, 1600]]); g.traverse(o => { if (o.isMesh && lejos.has(o.material)) o.userData.lejos = lejos.get(o.material); });
  G.scene.add(g); ZEL.group = g; ZEL.tri = O.tri;
}
/* caja derecha entre dos esquinas; t: 0 sin tapas, 1 arriba, 2 las dos */
function caj(B, x0, y0, x1, y1, z0, z1, col, t, k) {
  const s = k || 3, q = (a, b) => [a / s, z0 / s, b / s, z0 / s, b / s, z1 / s, a / s, z1 / s], P = (x, y, z) => [x, y, z];
  B.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), q(x0, x1), col); B.quad(P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), q(-x1, -x0), col);
  B.quad(P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1), q(y0, y1), col); B.quad(P(x0, y1, z0), P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), q(-y1, -y0), col);
  const U = [x0 / s, y0 / s, x1 / s, y0 / s, x1 / s, y1 / s, x0 / s, y1 / s]; if (t) B.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), U, col); if (t === 2) B.quad(P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z0), U, col);
}
/* una cara: o, su esquina izquierda vista desde fuera; n, hacia dónde mira; L, su largo. p(s, e, z): e hacia fuera */
const cara = (x, y, nx, ny, L) => { const d = [-ny, nx]; return { L, n: [nx, ny], d, p: (s, e, z) => [x + d[0] * s + nx * e, y + d[1] * s + ny * e, z] }; };
const FS = cara(XO, YS, 0, -1, XE - XO), FE = cara(XE, YS, 1, 0, YN - YS), FN = cara(XE, YN, 0, 1, XE - XO), FO = cara(XO, YN, -1, 0, YN - YS);
/* caja apoyada en una cara */
function cu(B, F, s0, s1, e0, e1, z0, z1, col) { const a = F.p(s0, e0, 0), b = F.p(s1, e1, 0); caj(B, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), z0, z1, col, 2); }
/* una calca sobre una cara: c, centro; e, resalto; z, pie */
function pega(K, F, k, c, e, z, w, h) { const m = K.A.m[k], a = w || m[0], b = h || m[1] * a / m[0]; K.D.quad(F.p(c - a / 2, e, z), F.p(c + a / 2, e, z), F.p(c + a / 2, e, z + b), F.p(c - a / 2, e, z + b), K.A.uv(k)); }

/* mata de la jardinera: tres hojas cruzadas. k: 0 helecho, 1 colgante, 2 palmita, 3 hoja ancha */
function mata(K, x, y, z, r, h, k, col) { const u = k & 1 ? .5 : 0, v = k > 1 ? 0 : .5, a0 = K.R() * 3.14, U = [u, v, u + .5, v, u + .5, v + .5, u, v + .5]; for (let q = 0; q < 3; q++) { const a = a0 + q * 1.047, c = Math.cos(a) * r, s = Math.sin(a) * r, i = Math.cos(a + 1.57) * r * .22, j = Math.sin(a + 1.57) * r * .22; K.H.quad([x - c, y - s, z - h * .05], [x + c, y + s, z - h * .05], [x + c + i, y + s + j, z + h * .95], [x - c + i, y - s + j, z + h * .95], U, col); } ZEL.matas++; }
function cuelga(K, F, s0, s1, e, z, h, col) { const U = [.5, .5, .5 + .5 * Math.min(1, (s1 - s0) / 3), .5, .5 + .5 * Math.min(1, (s1 - s0) / 3), 1, .5, 1]; K.H.quad(F.p(s0, e + .12, z - h), F.p(s1, e + .12, z - h), F.p(s1, e, z), F.p(s0, e, z), U, col); }
const VER = [[.82, .8, .8], [.7, .74, .66], [.92, .86, .7], [.6, .66, .6]];
/* verde a lo largo de una bandeja */
function siembra(K, F, s0, s1, e, z, den) { const R = K.R; for (let s = s0 + .3; s < s1 - .15; s += (.55 + R() * .5) / (den || 1)) { const p = F.p(s, e + (R() - .5) * .35, z), t = R(), k = t < .62 ? 0 : t < .8 ? 2 : 3, h = (k === 0 ? .75 : k === 2 ? 1.25 : .85) * (.75 + R() * .6); mata(K, p[0], p[1], p[2], h * .62, h, k, VER[(R() * 4) | 0]); } for (let s = s0; s < s1 - .5; s += 1.4) if (R() < .5) cuelga(K, F, s, Math.min(s1, s + 1.1 + R() * 1.2), e + .46, z + .06, .5 + R() * 1, VER[(R() * 4) | 0]); }

/* ───────── la lámina calada: una placa con huecos de bordes hondos ───────── */
function calada(K, F, z0, z1, H, prof, col, corte) {
  const V = p => new THREE.Vector2(p[0], p[1]), P = [[0, z0], [F.L, z0], [F.L, z1], [0, z1]], all = P.concat(...H), T = THREE.ShapeUtils.triangulateShape(P.map(V), H.map(h => h.map(V)));
  for (const f of T) { const a = all[f[0]]; let b = all[f[1]], c = all[f[2]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) { const t = b; b = c; c = t; } K.L.tri(F.p(a[0], 0, a[1]), F.p(b[0], 0, b[1]), F.p(c[0], 0, c[1]), [a[0] / 3, a[1] / 3, b[0] / 3, b[1] / 3, c[0] / 3, c[1] / 3], col); }
  for (const h of H) { let cx = 0, cz = 0; for (const p of h) { cx += p[0] / h.length; cz += p[1] / h.length; } const k = corte || .88, q = p => [cx + (p[0] - cx) * k, cz + (p[1] - cz) * k]; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], c = q(b), d = q(a), l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3, sh = .62 + .3 * Math.max(0, (b[0] - a[0]) / (l * 3 || 1)); K.L.quad(F.p(a[0], 0, a[1]), F.p(b[0], 0, b[1]), F.p(c[0], -prof, c[1]), F.p(d[0], -prof, d[1]), [0, .1, l, .1, l, .3, 0, .3], [col[0] * sh, col[1] * sh, col[2] * sh]); } }
}
/* octágonos de tres tamaños, sin tocarse, más grandes abajo */
function octagonos(L, z0, z1, sem, vetos) {
  const R = rnd(sem), Q = [], H = [], cabe = (x, z, a, b) => x - a > .35 && x + a < L - .35 && z - b > z0 + .3 && z + b < z1 - .25 && !vetos.some(v => x + a > v[0] - .25 && x - a < v[1] + .25 && z + b > v[2] - .25 && z - b < v[3] + .25) && !Q.some(q => { const u = Math.abs(x - q[0]) / (a + q[2] + .17), w = Math.abs(z - q[1]) / (b + q[3] + .17); return Math.max(u, w, (u + w) / 1.46) < 1; });
  const echa = (n, a0, a1, zl) => { for (let k = 0; k < n; k++) { const a = a0 + R() * (a1 - a0), b = a * (.85 + R() * .45), x = R() * L, z = lerp(z0, zl, R()); if (cabe(x, z, a, b)) Q.push([x, z, a, b]); } };
  echa(500, 1.25, 1.6, z0 + (z1 - z0) * .5); echa(2200, .85, 1.15, z1); echa(5000, .5, .75, z1); echa(6000, .28, .42, z1);
  for (const [x, z, a, b] of Q) { const c = .36 + R() * .14, d = .36 + R() * .14; H.push([[x - a * (1 - c), z - b], [x + a * (1 - d), z - b], [x + a, z - b * (1 - c)], [x + a, z + b * (1 - d)], [x + a * (1 - c), z + b], [x - a * (1 - d), z + b], [x - a, z + b * (1 - c)], [x - a, z - b * (1 - d)]]); }
  return H;
}
/* panal de vértices movidos: cada celda, metida un nervio */
function panal(L, z0, z1, paso, sem, vetos) {
  const R = rnd(sem), H = [], r = paso / Math.sqrt(3), alto = r * 1.5, V = new Map(), vert = (x, z) => { const k = Math.round(x * 4) + '_' + Math.round(z * 4); let p = V.get(k); if (!p) { const m = paso * .17; p = [clamp(x + (R() - .5) * 2 * m, .16, L - .16), clamp(z + (R() - .5) * 2 * m, z0 + .16, z1 - .16)]; V.set(k, p); } return p; };
  for (let j = 0, z = z0 + r * .4; z < z1 + r; j++, z += alto) for (let i = -1; i <= L / paso + 1; i++) { const x = (i + (j & 1) * .5) * paso, P = []; for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; P.push(vert(x + Math.cos(a) * r, z + Math.sin(a) * r)); } let ar = 0; const c = [0, 0]; for (let k = 0; k < 6; k++) { const a = P[k], b = P[(k + 1) % 6]; ar += a[0] * b[1] - b[0] * a[1]; c[0] += a[0] / 6; c[1] += a[1] / 6; } if (ar < paso * paso * .7) continue; if (vetos.some(v => P.some(p => p[0] > v[0] - .1 && p[0] < v[1] + .1 && p[1] > v[2] - .1 && p[1] < v[3] + .1) || (c[0] > v[0] && c[0] < v[1] && c[1] > v[2] && c[1] < v[3]))) continue;
    const g = .095; H.push(P.map(p => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] + (c[0] - p[0]) * g / d * 1.15, p[1] + (c[1] - p[1]) * g / d * 1.15]; })); }
  return H;
}

function zocalo(K) {
  const { L, N, V, Q, O, M } = K;
  /* caras del zócalo: al oriente a plomo con la torre, al norte y occidente saliendo hasta XP, y al sur metido bajo el vuelo */
  const E = cara(XE, YR - .1, 1, 0, YN - YR + .1), Nn = cara(XE, YN, 0, 1, XE - XP), Oo = cara(XP, YN, -1, 0, YN - YR), S = cara(XP, YR, 0, -1, XE - XP - 2.2);
  const dD = [9.7, 14.5, Z1 - 1, Z1 + 4.1], carr = [4.4, 9.3, Z1 - 1, Z1 + 2.75];   /* puerta del D1 y el hueco de los carritos */
  const rect = v => [[v[0], v[2]], [v[1], v[2]], [v[1], v[3]], [v[0], v[3]]], ent = [12.6, 17.6, ZE, ZE + 3.7];
  const HE = octagonos(E.L, Z1, ZB, 41, [dD, carr]); HE.push(rect([carr[0], carr[1], Z1 + .02, carr[3]]), rect([dD[0], dD[1], Z1 + .02, dD[3]]));
  calada(K, E, Z1, ZB, HE, .55, LAM); calada(K, Nn, 1429.4, ZP, octagonos(Nn.L, 1429.4, ZP, 57, []), .55, LAM); calada(K, Oo, 1428.6, ZP, octagonos(Oo.L, 1428.6, ZP, 73, []), .55, LAM);
  { const H = panal(S.L, ZE, ZB, 2.15, 19, [ent]); H.push(rect([ent[0], ent[1], ZE + .02, ent[3]])); calada(K, S, ZE, ZB, H, .85, C('#514c45'), .97); }
  /* zócalo macizo hasta el terreno */
  caj(L, XP, YR, XE, YN, 1426, 1428.6, NEG, 0); for (const [F, z] of [[E, Z1], [Nn, 1429.4], [S, ZE]]) L.quad(F.p(0, 0, 1427), F.p(F.L, 0, 1427), F.p(F.L, 0, z), F.p(0, 0, z), [0, 0, F.L / 3, 0, F.L / 3, 1, 0, 1], NEG);
  /* el vidrio de atrás: paños de piso a piso con sus montantes, y las losas que se ven por los huecos */
  const fondo = (F, e, z0, s0, s1) => { const hp = (ZB - z0) / 3, n = Math.round((s1 - s0) / 6); for (let f = 0; f < 3; f++) for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n), u = (K.R() * 5 | 0) / 5; V.quad(F.p(a, e, z0 + f * hp), F.p(b, e, z0 + f * hp), F.p(b, e, z0 + (f + 1) * hp), F.p(a, e, z0 + (f + 1) * hp), [u, .005, u + 1, .005, u + 1, .195, u, .195], TIN); } for (let f = 1; f < 3; f++) cu(N, F, s0, s1, e, e + .12, z0 + f * hp - .22, z0 + f * hp + .22, ACE); for (let s = s0; s <= s1 + .01; s += (s1 - s0) / Math.round((s1 - s0) / 1.55)) cu(N, F, s - .04, s + .04, e, e + .09, z0, ZB, ACE); };
  fondo(E, -.62, Z1, 0, E.L); fondo(Nn, -.62, 1429.4, 0, Nn.L); fondo(Oo, -.62, 1428.6, 0, Oo.L); fondo(S, -2.1, ZE, 0, XE - XP);
  /* pasillo tras el panal: piso, y los puntales que lo amarran */
  caj(N, XP, YR, XE, YR + 2.1, ZE - .3, ZE, C('#6f7072'), 1); for (let k = 0; k < 9; k++) { const s = 1.6 + k * 2.9; if (s > ent[0] - .4 && s < ent[1] + .4) continue; for (const [a, b, c, d] of [[s, s + .7, ZE + .1, ZE + 3.6], [s + .7, s - .2, ZE + 3.6, ZE + 7.2], [s - .2, s + .5, ZE + 7.2, ZB]]) beam(O.parts, S.p(a, -.95, c), S.p(b, -2, d), .16, .16, O.M.oscuro); }
  pega(K, S, 'ves', 15.1, -1.95, ZE, 5, 3.5); cu(N, S, ent[0] - .15, ent[1] + .15, -.9, .9, ent[3], ent[3] + .16, ACE);
  for (const x of [13.4, 15.1, 16.8]) { const p = S.p(x, -.9, 0); caj(K.N, p[0] - .12, p[1] - .12, p[0] + .12, p[1] + .12, ent[3] - .06, ent[3], BLA, 2); }
  /* faja de avisos al oriente y al sur; cielo raso del vuelo, de listones oscuros */
  caj(L, XE - .6, YS, XE + .12, YN, ZB, ZP, NEG, 2); caj(L, XP, YR - .12, XE, YR + .5, ZB, ZP, NEG, 2);
  for (const [F, e] of [[E, .16]]) { pega(K, F, 'eps', 4.3, e, ZB + .36, 3.6); pega(K, F, 'che', 7.9, e, ZB + .4, .8); pega(K, F, 'csb', 12.6, e, ZB + .4, 7.6); }
  pega(K, S, 'eps', 11.2, .16, ZB + .36, 3.6); pega(K, S, 'che', 14.6, .16, ZB + .4, .8); pega(K, S, 'csb', 19.4, .16, ZB + .4, 7.6);
  caj(N, XO, YS, XE, YR, ZP - .02, ZP + .04, ACE, 2); for (let y = YS + .15; y < YR - .15; y += .28) caj(N, XO, y, XE, y + .12, ZP - .16, ZP, OSC, 2);
  /* terraza del zócalo al occidente */
  caj(L, XP, YR, XO + .2, YN, ZP - .3, ZP + .02, C('#7c7d7c'), 1); for (const F of [cara(XP, YN, -1, 0, YN - YR)]) { cu(L, F, 0, F.L, -.3, 0, ZP, ZP + .7, NEG); siembra(K, F, .4, F.L - .4, -.65, ZP + .35); }
  /* el portal rojo del D1, sus puertas, el aviso y los carritos */
  { const F = E, c = 12.1; for (const [a, b] of [[9.7, 10.3], [13.9, 14.5]]) cu(N, F, a, b, -.6, .75, Z1 - .8, Z1 + 3.35, ROJ); cu(N, F, 9.7, 14.5, -.6, .75, Z1 + 3.35, Z1 + 4.1, ROJ); pega(K, F, 'pd1', c, -.45, Z1, 3.6, 3.35); pega(K, F, 'd1', c, .82, Z1 + 2.95, 1.75); cu(N, F, c - .9, c + .9, .75, .81, Z1 + 2.93, Z1 + 5.3, BLA); for (const z of [.55, 1.05]) cu(N, F, c + .9, c + 1.9, .7, .76, Z1 + z, Z1 + z + .05, AMA); for (const s of [.9, 1.9]) cu(N, F, c + s - .03, c + s + .03, .7, .76, Z1, Z1 + 1.1, AMA);
    pega(K, F, 'carr', 6.8, -.3, Z1 + .02, 4.2); cu(L, F, .2, 4.1, .02, .5, Z1 - 1, Z1 + 1.5, C('#2c2f32')); }
  /* el tótem de la esquina */
  { const s0 = XE - XP - 2.42, F = cara(XP, YS - .12, 0, -1, 30), c = s0 + 1.21; cu(L, F, s0, s0 + 2.42, -1.9, 0, 1428.6, ZP + 1.3, LAC); for (const s of [s0, s0 + 2.34]) cu(N, F, s, s + .08, 0, .1, 1429.4, ZP + 1.3, C('#6d7276')); let z = ZP + .45; for (const [k, h] of [['hol', .8], ['cols', 2.1], ['d1', 2.3], ['zel', 2.9], ['sup', 1.1]]) { z -= k === 'hol' ? 0 : h + .12; pega(K, F, k, c, k === 'd1' ? .24 : .05, z, k === 'd1' ? 1.8 : 2.24, h); if (k === 'd1') cu(N, F, c - .92, c + .92, 0, .22, z - .02, z + h + .02, BLA); }
    const FF = cara(XE + .12, YS - .1, 1, 0, 2); pega(K, FF, 'zel', .95, .05, 1436.5, 1.75, 2.2); }
}

function torre(K) {
  const { L, N, V } = K, R = rnd(4242), CR = [FS, FE, FN, FO];
  CR.forEach((F, i) => { const nb = 3, np = 15;
    for (let f = 0; f < NP; f++) { const z = ZP + f * HP; for (let b = 0; b < nb; b++) { const a = F.L * b / nb, c = F.L * (b + 1) / nb, r = (R() * 4) | 0, u = ((R() * 5) | 0) / 5, v0 = (4 - r) / 5, q = .94 + R() * .14, t = [q * 1.14, q * 1.05, q * .9]; V.quad(F.p(a, -.05, z + .3), F.p(c, -.05, z + .3), F.p(c, -.05, z + HP - .2), F.p(a, -.05, z + HP - .2), [u, v0 + .004, u + 1, v0 + .004, u + 1, v0 + .196, u, v0 + .196], t); }
      cu(N, F, 0, F.L, -.1, .1, z - .22, z + .3, ACE); for (const h of [1.25, 3.05]) cu(N, F, 0, F.L, -.05, .04, z + h - .035, z + h + .035, OSC); }
    cu(N, F, 0, F.L, -.1, .22, ZT - .3, ZT + .3, ACE);
    for (let k = 0; k <= np; k++) { const s = F.L * k / np, g = k % 5 === 0; cu(N, F, clamp(s - (g ? .12 : .035), 0, F.L), clamp(s + (g ? .12 : .035), 0, F.L), -.05, g ? .16 : .09, ZP, ZT, g ? NEG : OSC); }
    /* bandejas voladas, a tresbolillo de un piso a otro */
    for (let f = 0; f < NP; f++) { const z = ZP + f * HP - .12, L0 = f === 0 && i === 3 ? [] : [[(f * 5.1 + i * 3.7) % 9, 5 + R() * 2.4], [11.5 + (f * 3.3 + i * 2.1) % 5.5, 4 + R() * 2]]; if (f === 0 && i !== 0) L0.length = Math.min(1, L0.length); for (const [s, l] of L0) { const a = Math.max(-.6, s - .6), b = Math.min(F.L + .6, s + l); bandeja(K, F, a, b, z, i === 0 && f === 0 ? .7 : 1); } } });
  /* esquinas: la bandeja de la SE da la vuelta */
  caj(N, XE, YS - .95, XE + .95, YS, ZP + HP - .12, ZP + HP + .26, ACE, 2); mata(K, XE + .4, YS - .4, ZP + HP + .1, .8, 1.3, 2, TIN);
  caj(L, XO, YS, XE, YN, ZT - .3, ZT + .02, C('#8a8a86'), 1);
}
function bandeja(K, F, a, b, z, ex) { const N = K.N; cu(N, F, a, b, .1, ex, z, z + .06, ACE); cu(N, F, a, b, ex - .06, ex, z, z + .38, ACE); for (const s of [a, b - .06]) cu(N, F, s, s + .06, .1, ex, z, z + .38, ACE); for (let s = a + .6; s < b; s += 1.45) cu(N, F, s, s + .06, .1, ex, z - .14, z, OSC); siembra(K, F, a, b, ex * .52, z + .2); }

/* ───────── Zelva ───────── */
function terraza(K) {
  const { O, L, N, X, T, Q, D, A } = K, R = rnd(2022), z = ZT + .04, cx = (x, y, w, d, z0, z1, col) => caj(Q, x - w / 2, y - d / 2, x + w / 2, y + d / 2, z + z0, z + z1, col, 1);
  /* damero */
  for (let x = XO + .9; x < XE - .95; x += 6) for (let y = YS + .9; y < YN - .95; y += 6) { const a = Math.min(XE - .9, x + 6), b = Math.min(YN - .9, y + 6), r = A.R.dam, u = r[0] + (r[2] - r[0]) * (a - x) / 6, v = r[1] + (r[3] - r[1]) * (b - y) / 6; D.quad([x, y, z], [a, y, z], [a, b, z], [x, b, z], [r[0], r[1], u, r[1], u, v, r[0], v]); }
  /* jardinera corrida, cortaviento de vidrio con su marco y la baranda */
  for (const F of [FS, FE, FN, FO]) { cu(N, F, 0, F.L, -.75, .55, ZT, ZT + .42, ACE); siembra(K, F, 0, F.L, .15, ZT + .36, 1.35); const n = 14; for (let k = 0; k <= n; k++) cu(N, F, clamp(F.L * k / n - .035, 0, F.L), clamp(F.L * k / n + .035, 0, F.L), -.8, -.72, ZT, k % 2 ? ZT + 2.5 : ZV, NEG); for (const h of [.95, 2.5]) cu(N, F, .7, F.L - .7, -.79, -.73, ZT + h - .03, ZT + h + .03, NEG); cu(N, F, 0, F.L, -.82, -.7, ZV - .08, ZV + .04, NEG); X.quad(F.p(.75, -.76, ZT + .42), F.p(F.L - .75, -.76, ZT + .42), F.p(F.L - .75, -.76, ZT + 2.5), F.p(.75, -.76, ZT + 2.5)); }
  /* cocina, baños y ascensor al fondo, con el neón; la barra y su botellero */
  const x0 = 3874, x1 = 3883.4, y0 = 2481.6, y1 = 2488.4; caj(L, x0, y0, x1, y1, ZT, ZT + 3.7, NEG, 1); caj(L, 3875, 2483.4, 3879, 2487.6, ZT + 3.7, ZT + 5.6, LAM, 1); caj(N, 3880, 2484, 3882.2, 2486.2, ZT + 3.7, ZT + 4.7, C('#9a9d9f'), 1); cyl(O.parts, [3876, 2484.4], ZT + 5.6, .05, .02, 4.4, O.M.poste, 5, false); cyl(O.parts, [3878, 2486.6], ZT + 5.6, .04, .02, 2.6, O.M.poste, 5, false);
  const FB = cara(x0, y0, 0, -1, x1 - x0); pega(K, FB, 'bar', 4.7, .05, z + .75, 6.4, 2.4); pega(K, FB, 'nzl', 4.7, .3, ZT + 3.85, 4.6); cu(N, FB, 2.4, 7, .2, .26, ZT + 3.7, ZT + 3.85, OSC);
  { const FX = cara(x1, y0, 1, 0, y1 - y0); pega(K, FX, 'nvd', 3.4, .05, z + 1.5, 2.6); }
  cx(3878.7, 2479.4, 6.8, .7, 0, 1.08, C('#2b2d2f')); cx(3878.7, 2479.35, 7.1, .9, 1.08, 1.15, C('#d9d6ce')); for (let k = 0; k < 7; k++) { const x = 3875.9 + k * .93; cyl(O.parts, [x, 2478.5], z, .2, .03, .74, O.M.oscuro, 6, false); cyl(O.parts, [x, 2478.5], z + .74, .19, .19, .07, O.M.rojo, 8, false); }
  /* pérgola negra al sur y al oriente, con toldos corredizos a medio abrir y bombillos colgantes */
  const px0 = XO + 1.6, px1 = XE - 1.6, py0 = YS + 1.6, py1 = 2478, zp = ZT + 3.35; for (const x of [px0, 3876.6, 3882.2, 3887.4, px1]) { for (const y of [py0, 2473, py1]) caj(N, x - .06, y - .06, x + .06, y + .06, ZT, zp, OSC, 0); caj(N, x - .06, py0 - .3, x + .06, py1 + .3, zp, zp + .2, OSC, 2); } for (let y = py0; y <= py1 + .1; y += 1.36) caj(N, px0 - .2, y - .04, px1 + .2, y + .04, zp + .2, zp + .3, OSC, 2);
  for (const [a, b, c, col] of [[px0, 3876.6, py1 - .4, '#d8d5cb'], [3876.6, 3882.2, 2475.4, '#c9c6bc'], [3882.2, 3887.4, py1 - .2, '#d8d5cb'], [3887.4, px1, 2474.2, '#c9c6bc']]) { const n = 7, L0 = c - py0; for (let k = 0; k < n; k++) { const ya = py0 + L0 * k / n, yb = py0 + L0 * (k + 1) / n, ym = (ya + yb) / 2, t = C(col); T.quad([a + .1, ya, zp + .34], [b - .1, ya, zp + .34], [b - .1, ym, zp + .24], [a + .1, ym, zp + .24], null, t); T.quad([a + .1, ym, zp + .24], [b - .1, ym, zp + .24], [b - .1, yb, zp + .34], [a + .1, yb, zp + .34], null, t); } }
  for (let x = px0 + 1.4; x < px1; x += 2.5) for (const y of [2470.4, 2474.6]) { const h = 2.35 + R() * .3; cyl(O.parts, [x, y], z + h, .012, .012, zp - z - h, O.M.oscuro, 3, false); cyl(O.parts, [x, y], z + h - .28, .26, .1, .3, O.M.madera, 8, false); cyl(O.parts, [x, y], z + h - .34, .09, .09, .1, O.M.luz, 6, false); }
  /* hiedra que cae de la pérgola */
  for (const [F, e] of [[cara(px0, py0, 0, -1, px1 - px0), .1], [cara(px1, py0, 1, 0, py1 - py0), .1]]) for (let s = 0; s < F.L - 1; s += 1.7) if (R() < .75) cuelga(K, F, s, s + 1.8, e, zp + .24, .7 + R() * .8, VER[(R() * 4) | 0]);
  /* mesas de mármol y sillas de colores; dos salas bajas */
  const SI = [C('#3c7fae'), C('#d58a9c'), C('#3f8f86'), C('#c9a24a')], MAR = C('#e9e7e2'), silla = (x, y, dx, dy, col) => { cx(x, y, .44, .44, .4, .48, col); cx(x + dx * .2, y + dy * .2, dx ? .06 : .44, dy ? .06 : .44, .48, .88, col); for (const [a, b] of [[-.18, -.18], [.18, .18], [-.18, .18], [.18, -.18]]) cx(x + a, y + b, .035, .035, 0, .4, OSC); };
  const mesa = (x, y, n, col) => { cx(x, y, .82, .82, .72, .76, MAR); cx(x, y, .08, .08, .04, .72, OSC); cx(x, y, .46, .46, 0, .04, OSC); [[0, 1], [0, -1], [1, 0], [-1, 0]].slice(0, n).forEach(([a, b]) => silla(x + a * .68, y + b * .68, a, b, col)); cx(x + .1, y - .1, .07, .07, .76, .98, C('#b7d3c2')); };
  for (let x = 3874.6, k = 0; x < 3891; x += 2.75, k++) { mesa(x, 2469.9, 4, SI[k % 4]); if (Math.abs(x - 3885.6) > 1.6) mesa(x + .4, 2473.3, k % 2 ? 4 : 2, SI[(k + 1) % 4]); if (k > 3) mesa(x, 2476.6, 2, SI[(k + 2) % 4]); }
  const sofa = (x, y, w, d, col) => { cx(x, y, w, d, .06, .42, col); if (w > d) cx(x, y + d / 2 - .09, w, .18, .42, .82, col); else cx(x + w / 2 - .09, y, .18, d, .42, .82, col); }; for (const y of [2481, 2485.6]) { sofa(3890.4, y, .85, 2.6, C('#c46f86')); sofa(3887.2, y + 1.1, 2, .8, C('#3c6f94')); cx(3888.4, y - .2, .9, .9, 0, .4, MAR); }
  /* el árbol de hojas rojas en su matera, y matas grandes en los rincones */
  { const x = 3885.6, y = 2473.4; cyl(O.parts, [x, y], z, .7, .8, .55, O.M.oscuro, 12); cyl(O.parts, [x, y], z + .5, .09, .06, 1.8, O.M.madera, 7); for (let k = 0; k < 6; k++) { const a = k * 1.05; beam(O.parts, [x, y, z + 1.9], [x + Math.cos(a) * .9, y + Math.sin(a) * .9, z + 2.6 + (k % 2) * .3], .05, .05, O.M.madera); } for (let k = 0; k < 17; k++) { const a = R() * 6.28, q = R() * 1.15; mata(K, x + Math.cos(a) * q, y + Math.sin(a) * q, z + 2.05 + R() * .7, .55, .75, 3, [2.5 + R() * .6, .26 + R() * .12, .5]); } }
  for (const [x, y] of [[3873, 2479.8], [3873, 2468.2], [3891.4, 2468.2], [3891.4, 2478.6], [3884.6, 2488], [3891.2, 2488.2], [3884.2, 2481]]) { cyl(O.parts, [x, y], z, .3, .38, .5, O.M.hormigon, 10, false); mata(K, x, y, z + .45, 1.05, 1.9, 2, TIN); mata(K, x, y, z + .45, .7, .9, 3, TIN); }
}

/* losa pegada al suelo, en cuadros de paso p, recortada por una planta convexa cualquiera */
function tiende(B, P, dz, t, col, p) { const V = P.map(q => new THREE.Vector2(q[0], q[1])), T = THREE.ShapeUtils.triangulateShape(V, []), z3 = q => [q[0], q[1], suelo(q[0], q[1]) + dz], m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const sub = (a, b, c, n) => { const x = l(a, b), y = l(b, c), w = l(c, a), M = Math.max(x, y, w); if (M > (p || 2) && n < 12) { if (M === x) { const q = m(a, b); sub(a, q, c, n + 1); sub(q, b, c, n + 1); } else if (M === y) { const q = m(b, c); sub(a, b, q, n + 1); sub(a, q, c, n + 1); } else { const q = m(a, c); sub(a, b, q, n + 1); sub(q, b, c, n + 1); } return; } if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) { const q = b; b = c; c = q; } B.tri(z3(a), z3(b), z3(c), [a[0] / t, a[1] / t, b[0] / t, b[1] / t, c[0] / t, c[1] / t], col); };
  for (const f of T) sub(P[f[0]], P[f[1]], P[f[2]], 0); }
const siembraA = (x, y, h, e, z) => { arbol(x, y, h, e, { z: (z === undefined ? suelo(x, y) : z) }); ZEL.arboles++; };
const parquea = (p, d, o, dz) => { poner(p, d, suelo(p[0], p[1]) + (dz || ZC + .02), o || { taxi: false }); ZEL.carros++; };

/* ───────── al pie de la torre: rampa, muro de OKO, jardín, bahía del D1 y prado del norte ───────── */
function entorno(K) {
  const { O, L, N, Q, D, A, Ba, Bv, Bm, R } = K;
  /* bahía de parqueo al oriente, entre la fachada y el andén */
  const B0 = []; for (let y = 2466; y <= 2497; y += 3.1) B0.push(pt(sY(y), -6.35)); tiende(Ba, [[XE, 2464.6], ...B0, [XE - .1, 2497.4]], .37, 3, C('#c9c6bc'));
  for (let k = 0; k < 6; k++) { const y = 2483.2 + k * 2.75, p = [3895.9 + k * .18, y]; if (k < 5) parquea(p, [-.86, .5 * (k % 2 ? 1 : .8)], null, .38); }
  for (let k = 0; k < 6; k++) { const y = 2482 + k * 2.75, a = [XE + .35, y + 1.7], b = [3898.2 + k * .2, y - .9], n = [.05, .09], z = q => [q[0], q[1], suelo(q[0], q[1]) + .4]; K.O.buf(K.M.pin || (K.M.pin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -9 })), false, 4).quad(z(a), z(b), z([b[0] + n[0], b[1] + n[1]]), z([a[0] + n[0], a[1] + n[1]]), null, BLA); }
  /* rampa de la 16 Bis a la puerta, con baranda negra a los dos lados */
  { const a = [3885.3, 2462.6], b = [3880.2, YR - 1.2], za = suelo(...a) + .36, zb = ZE, d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), n = [-d[1] / l * .85, d[0] / l * .85], n6 = 8; for (let k = 0; k < n6; k++) { const t = k / n6, u = (k + 1) / n6, P = (q, g) => [lerp(a[0], b[0], q) + n[0] * g, lerp(a[1], b[1], q) + n[1] * g, lerp(za, zb, q)]; Bm.quad(P(t, 1), P(u, 1), P(u, -1), P(t, -1), [0, t * 3, 0, u * 3, .6, u * 3, .6, t * 3], C('#d4d1c8')); for (const g of [1, -1]) { const p = P(t, g), q = P(u, g); L.quad([p[0], p[1], p[2] - 2.4], [q[0], q[1], q[2] - 2.4], q, p, null, NEG); if (g > 0 && k > 5) continue; for (const h of [.5, .75, 1]) beam(O.parts, [p[0], p[1], p[2] + h], [q[0], q[1], q[2] + h], .045, .045, O.M.oscuro); cyl(O.parts, p, p[2] - .1, .03, .03, 1.12, O.M.oscuro, 5, false); } }
    caj(Bm, 3876.4, YR - 1.6, 3882.4, YR + .1, ZE - 3, ZE, C('#d4d1c8'), 1); }
  /* prado en talud, muro inclinado con el nombre y las matas */
  tiende(Bv, [[3864.6, 2464.4], [3876.4, 2464.4], [3889.4, 2463.5], [3893, 2464.6], [3893, 2466.6], [3864.6, 2468.5]], .4, 3, TIN, 1.5);
  { const a = [3886.6, 2463.7], b = [3891.4, 2463.95], z = suelo(...b) + .25, d = 4.8, F = cara(a[0], a[1], .052, -.9986, d), t = .32; const P = (s, e, h) => F.p(s, e, z + h); L.quad(P(0, t, 0), P(d, t, 0), P(d, t, 1.42), P(0, t, 1.75), [0, 0, 1.6, 0, 1.6, .5, 0, .6], C('#55595d')); L.quad(P(d, -.1, 0), P(0, -.1, 0), P(0, -.1, 1.75), P(d, -.1, 1.42), null, NEG); L.quad(P(0, t, 1.75), P(d, t, 1.42), P(d, -.1, 1.42), P(0, -.1, 1.75), null, LAC); for (const s of [0, d]) L.quad(P(s, -.1, 0), P(s, t, 0), P(s, t, s ? 1.42 : 1.75), P(s, -.1, s ? 1.42 : 1.75), null, NEG); L.quad(P(0, t, -1.2), P(d, t, -1.2), P(d, t, 0), P(0, t, 0), null, NEG); const r = A.uv('oko'); D.quad(P(.1, t + .03, .02), P(4.7, t + .03, -.02), P(4.7, t + .03, 1.5), P(.1, t + .03, 1.62), r); }
  for (const [x, y, h, k] of [[3892.4, 2464.4, 1.5, 3], [3893.3, 2464.9, 1.8, 3], [3891.8, 2465.1, 1.6, 2], [3893.4, 2465.9, 1.3, 3], [3890.2, 2465, 1.4, 0], [3888.2, 2465.4, 1.9, 2], [3886.9, 2466.2, 1.6, 2], [3885, 2464.2, 1.3, 0], [3878.8, 2465.2, 1.8, 2], [3874.6, 2466, 1.9, 2], [3871.2, 2465.8, 1.5, 0], [3868.2, 2466.2, 1.8, 2]]) for (let q = 0; q < 2; q++) mata(K, x + R() * .6, y + (R() - .5) * .5, suelo(x, y) + .35, h * .62, h * (.8 + R() * .4), k, VER[(R() * 4) | 0]);
  siembraA(3876.2, 2465.8, 3.4, 'areca'); siembraA(3869.6, 2466.4, 3.8, 'areca'); siembraA(3887.6, 2466.4, 2.9, 'robelini');
  /* al norte: muro de contención de la bahía, prado con palmas y arbolitos, malla */
  { const a = [XE + .3, 2497.7], b = pt(sY(2497.7), -6.9), za = suelo(...a), zb = suelo(...b); Bm.wall(a, b, za + 1.25, zb + 1.15, za - .5, zb - .5, .25, 3, C('#77767a')); Bm.wall([XE + .3, YN + .1], a, 1431.4, za + 1.25, 1429.6, za - .5, .25, 3, C('#77767a')); }
  tiende(Bv, [[3870, 2491], [XE + .1, 2491], [XE + .2, 2498], [3898, 2498.4], [3896.6, 2512], [3895.2, 2525], [3870, 2522]], .16, 4, C('#dadcd2'), 3);
  for (const [x, y, h, e] of [[3894.6, 2500.4, 3.6, 'robelini'], [3896.6, 2499.6, 3, 'manila'], [3891.4, 2503.5, 4.6, 'saman'], [3886.5, 2498.5, 4, 'arrayan'], [3880.5, 2501, 5.6, 'saman'], [3873.6, 2498.6, 5.2, 'mango'], [3889.5, 2511, 6.4, 'areca'], [3885.2, 2513.6, 6.8, 'areca'], [3893.2, 2514.6, 5.4, 'areca'], [3879, 2511.5, 6, 'casco'], [3873, 2508, 6.6, 'ficus'], [3891.8, 2519.5, 5, 'casco'], [3876, 2517.5, 6.5, 'saman']]) siembraA(x, y, h, e);
  for (let k = 0; k < 22; k++) { const x = 3872 + R() * 21, y = 2493 + R() * 28; mata(K, x, y, suelo(x, y) + .12, .5 + R() * .4, .7 + R() * .6, R() < .5 ? 0 : 3, VER[(R() * 4) | 0]); }
  { const B = O.buf(K.M.mal, false), P = [[3870.5, 2521.6], [3882.6, 2521.2]]; malla(K, B, P, 1.9); }
  /* el volumen gris oscuro de la entrada al conjunto de ladrillo, con su franja de vidrio */
  { const x0 = 3883.4, x1 = 3894.6, y0 = 2521, y1 = 2526.4, z = suelo(3889, 2523), zt = z + 8.4; caj(L, x0, y0, x1, y1, z - 2, zt, C('#5b5f64'), 1); caj(N, x0 + 1.6, y0 - .05, x1 - 1.4, y0, zt - 2.3, zt - 1.45, C('#a9b8b4'), 2); for (let x = x0 + 1.6; x < x1 - 1.4; x += .42) caj(N, x, y0 - .08, x + .04, y0, zt - 2.3, zt - 1.45, OSC, 0); caj(N, x1, y0 + .7, x1 + .05, y1 - .8, z + .2, z + 3.3, OSC, 2); for (let y = y0 + .8; y < y1 - .8; y += .18) caj(N, x1 + .05, y, x1 + .1, y + .05, z + .2, z + 3.3, C('#4a4e52'), 0); }
}
function malla(K, B, P, h) { for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 2.5); for (let i = 0; i <= n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], z = suelo(...p); cyl(K.O.parts, p, z - .2, .035, .035, h + .25, K.O.M.poste, 5, false); if (i === n) break; const q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], y = suelo(...q), w = l / n / .5; B.quad([...p, z], [...q, y], [...q, y + h], [...p, z + h], [0, 0, w, 0, w, h / .5, 0, h / .5], TIN); } } }

/* ───────── la calle inclinada ───────── */
function calle(K) {
  const { O, M, Bp, Bs, Ba, Bv, N, LUCES, R } = K, z3 = (s, o, dz) => { const p = pt(s, o); return [p[0], p[1], suelo(p[0], p[1]) + dz]; };
  /* franja entre dos distancias al eje, en paños de 2 m */
  const franja = (B, s0, s1, o0, o1, dz, um, vm, col, no) => { const n = Math.ceil((s1 - s0) / 2), m = Math.ceil(Math.abs(o1 - o0) / 2); for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n); if (no && no((a + b) / 2)) continue; for (let j = 0; j < m; j++) { const p = lerp(o0, o1, j / m), q = lerp(o0, o1, (j + 1) / m), u = p / um + .5, v = q / um + .5; B.quad(z3(a, p, dz), z3(b, p, dz), z3(b, q, dz), z3(a, q, dz), [u, -a / vm, u, -b / vm, v, -b / vm, v, -a / vm], col); } } };
  franja(Bp, S0, S1, -HW + .06, HW - .06, ZC, 7.8, 14, TIN); franja(Bp, S2, S3, -HW + .06, HW - .06, ZC, 7.8, 14, TIN); franja(Bs, S4, S5, -HW + .06, HW - .06, ZC, 7.8, 14, TIN);
  /* pintura: doble amarilla continua cerca de las esquinas y a trazos en la mitad de la cuesta */
  const Bt = O.buf(M.pin, false, 4), raya = (s0, s1, o, w, col, t, h) => { for (let s = s0; s < s1; s += (t || 2) + (h || 0)) { const e = Math.min(s1, s + (t || 2)); Bt.quad(z3(s, o, ZC + .03), z3(e, o, ZC + .03), z3(e, o + w, ZC + .03), z3(s, o + w, ZC + .03), null, col); } }, cebra = s => { for (let o = -HW + .5; o < HW - .5; o += .95) Bt.quad(z3(s, o, ZC + .03), z3(s + 2.6, o, ZC + .03), z3(s + 2.6, o + .48, ZC + .03), z3(s, o + .48, ZC + .03), null, BLA); };
  for (const o of [.07, -.19]) { raya(S0 + 3, S1 - 2, o, .11, AMA); raya(S2 + 4, S2 + 40, o, .11, AMA); raya(S2 + 42, S3 - 46, o, .11, AMA, 2, 1.6); raya(S3 - 44, S3 - 5, o, .11, AMA); raya(S4 + 5, S5 - 5, o, .11, AMA); } cebra(S3 - 3.4); cebra(S4 + .8); for (const [s, a, b] of [[S3 - 4.2, -HW + .3, -.3], [S4 + 4, .3, HW - .3]]) Bt.quad(z3(s, a, ZC + .03), z3(s + .35, a, ZC + .03), z3(s + .35, b, ZC + .03), z3(s, b, ZC + .03), null, BLA);
  /* andenes y sardinel; al norte de la torre el del oriente lleva una franja de tierra con los árboles */
  const anden = (s0, s1, g, w) => { franja(Ba, s0, s1, g > 0 ? HW + .16 : -HW - .16 - w, g > 0 ? HW + .16 + w : -HW - .16, ZA, 3, 3, C('#d2cfc5')); const n = Math.ceil((s1 - s0) / 2); for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n), i = g * (HW - .02), e = g * (HW + .17), U = [0, 0, .66, 0, .66, .1, 0, .1], T = [z3(a, i, ZA + .02), z3(b, i, ZA + .02), z3(b, e, ZA + .02), z3(a, e, ZA + .02)], c = k % 9 === 4 ? C('#a7a498') : GRI; K.Bm.quad(z3(a, i, ZC - .1), z3(b, i, ZC - .1), T[1], T[0], U, c); K.Bm.quad(...T, U, c); } };
  const pozo = sY(2527), sal = sY(2521);
  anden(S0 + 3, S1 - 3, 1, 2.3); anden(S0 + 3, S1 - 3, -1, 2.2); anden(S2 + 3, S3 + 2.2, 1, 2.6); anden(S2 + 3, sal - 7, -1, 2.3); anden(sal, S3 + 2.2, -1, 2.6); anden(S4 - 3, sY(2424), 1, 2.4); anden(S4 - 3, sY(2424), -1, 2.4);
  /* la 16 Bis: su calzada llega hasta la calle 8 por los dos lados, con andén a la vuelta de cada esquina */
  { const Z = (q, o, dz) => { const p = cruz(q, o); return [p[0], p[1], suelo(p[0], p[1]) + dz]; }, tira = (B, q0, q1, o0, o1, dz, um, vm, col) => { const n = Math.ceil((q1 - q0) / 2), m = Math.ceil((o1 - o0) / 2); for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const a = lerp(q0, q1, k / n), b = lerp(q0, q1, (k + 1) / n), c = lerp(o0, o1, j / m), d = lerp(o0, o1, (j + 1) / m); B.quad(Z(a, c, dz), Z(b, c, dz), Z(b, d, dz), Z(a, d, dz), [c / um + .5, a / vm, c / um + .5, b / vm, d / um + .5, b / vm, d / um + .5, a / vm], col); } };
    tira(Bs, -39, -3.4, -HB, HB, ZC + .01, 7.8, 14, C('#d8d6d0')); tira(Bs, 3.4, 15, -HB, HB, ZC + .01, 7.8, 14, C('#d8d6d0'));
    for (const [q0, q1, g, w] of [[-39, -4.6, 1, 2.3], [-39, -4.9, -1, 2.3], [4.2, 15, 1, 2.6], [4.4, 15, -1, 2.3]]) { tira(Ba, q0, q1, g > 0 ? HB : -HB - w, g > 0 ? HB + w : -HB, ZA + .01, 3, 3, C('#d2cfc5')); const n = Math.ceil((q1 - q0) / 2); for (let k = 0; k < n; k++) { const a = lerp(q0, q1, k / n), b = lerp(q0, q1, (k + 1) / n), T = [Z(a, g * HB, ZA + .025), Z(b, g * HB, ZA + .025), Z(b, g * (HB + .18), ZA + .025), Z(a, g * (HB + .18), ZA + .025)]; K.Bm.quad(Z(a, g * HB, ZC - .1), Z(b, g * HB, ZC - .1), T[1], T[0], [0, 0, .66, 0, .66, .1, 0, .1], GRI); K.Bm.quad(...T, null, GRI); } }
    for (const P of [[[-9, HB + .1], [-4.12, HB + .1], [-3.6, 9.5], [-9, 9.5]], [[4.3, -HB - .1], [3.2, -9.5], [8, -9.5], [8, -HB - .1]]]) tiende(Ba, P.map(q => cruz(...q)), ZA + .02, 3, C('#d2cfc5'), 1.5);   /* esquinas */
    /* el empalme con el tramo del mapa, que allí dobla */
    { const a = [3860.5, 2460.6], b = [3859.6, 2454.7], c = cruz(-38.8, -HB), d = cruz(-38.8, HB); tiende(Bs, [a, b, c, d], ZC + .015, 7.8, C('#d8d6d0'), 1.5); tiende(Ba, [a, d, cruz(-38.8, HB + 2.3), [3860.9, 2462.7]], ZA + .01, 3, C('#d2cfc5'), 1.5); tiende(Ba, [b, c, cruz(-38.8, -HB - 2.3), [3859.2, 2452.6]], ZA + .01, 3, C('#d2cfc5'), 1.5); }
    for (const [q, g] of [[-7.6, 1], [5, -1]]) for (let o = -HB + .4; o < HB - .5; o += .95) Bt.quad(Z(q, o, ZC + .045), Z(q + 2.4, o, ZC + .045), Z(q + 2.4, o + .48, ZC + .045), Z(q, o + .48, ZC + .045), null, BLA); }
  /* rampa amarilla y negra de la entrada de carros */
  for (let k = 0; k < 10; k++) { const a = sal - 7 + k * .7, c = k % 2 ? AMA : OSC; Bt.quad(z3(a, -HW - 1.5, ZA + .04), z3(a + .7, -HW - 1.5, ZA + .04), z3(a + .7, -HW + .1, ZC + .05), z3(a, -HW + .1, ZC + .05), null, c); } franja(Ba, sal - 7, sal, -HW - 2.8, -HW - 1.5, ZA, 3, 3, C('#c2bfb5'));
  /* alcorques y árboles. [ordenada, costado, alto, especie, separación del eje] */
  const libre = (p) => dlinea(p[0], p[1], R4(XO, YS, XE, YN), true) > .8;
  for (const [y, g, h, e, o] of [[2473.5, -1, 8.4, 'saman', 6], [2478.4, -1, 9, 'arrayan', 6.2], [2484.6, -1, 8.4, 'saman', 6], [2491.2, -1, 8.6, 'arrayan', 6], [2505.5, -1, 6, 'saman', 5.6], [2513, -1, 5.4, 'arrayan', 5.6], [2478.5, 1, 6.6, 'arrayan', 5.1], [2490.5, 1, 6, 'saman', 5.1], [2501, 1, 6.4, 'arrayan', 5.1], [2512, 1, 5.6, 'saman', 5.1], [2523.5, 1, 5.2, 'arrayan', 5.1], [2536, 1, 4.6, 'saman', 5.1], [2548, 1, 5, 'saman', 5.1], [2559, 1, 4.4, 'arrayan', 5.1], [2571, 1, 4.8, 'saman', 5.1], [2583, 1, 4.6, 'saman', 5.1], [2594, 1, 5, 'arrayan', 5.1], [2550.5, -1, 6.4, 'ficus', 7.2], [2622, 1, 5.6, 'saman', 5.2], [2634, 1, 5, 'arrayan', 5.2], [2646, 1, 5.8, 'saman', 5.2], [2626, -1, 7, 'mango', 5.6], [2652, -1, 6, 'ficus', 5.6],
    [2447, 1, 8.4, 'mango', 5.9], [2438.5, 1, 9.4, 'mango', 6], [2430, 1, 9.8, 'mango', 6], [2449, -1, 5.4, 'areca', 5.3], [2443, -1, 6, 'saman', 5.2], [2437, -1, 4.8, 'areca', 5.2], [2431.5, -1, 3.8, 'robelini', 5.1], [2427, -1, 6.4, 'araucaria', 5.4]]) { const s = sY(y), p = pt(s, g * o); if (!libre(p)) continue; siembraA(p[0], p[1], h, e, suelo(...p) + ZA - .1); const w = .62; Bt.quad(z3(s - w, g * o - w, ZA + .035), z3(s + w, g * o - w, ZA + .035), z3(s + w, g * o + w, ZA + .035), z3(s - w, g * o + w, ZA + .035), null, C('#5a4631')); }
  /* farolas negras, al oriente */
  for (const y of [2656, 2628, 2598, 2570, 2542, 2514, 2487.5, 2441]) { const s = sY(y), p = pt(s, HW + .62), d = pt(s, 0), l = Math.hypot(d[0] - p[0], d[1] - p[1]), n = [(d[0] - p[0]) / l, (d[1] - p[1]) / l], z = suelo(...p) + ZA; cyl(O.parts, p, z - .4, .11, .07, 8.3, O.M.oscuro, 8); let q = [p[0], p[1], z + 7.9]; for (let k = 1; k <= 5; k++) { const t = k / 5, w = [p[0] + n[0] * 1.9 * t, p[1] + n[1] * 1.9 * t, z + 7.9 + .75 * Math.sin(t * 1.9)]; beam(O.parts, q, w, .07, .07, O.M.oscuro); q = w; } beam(O.parts, [q[0], q[1], q[2]], [q[0] + n[0] * .75, q[1] + n[1] * .75, q[2] - .04], .26, .12, O.M.oscuro); beam(O.parts, [q[0] + n[0] * .1, q[1] + n[1] * .1, q[2] - .08], [q[0] + n[0] * .68, q[1] + n[1] * .68, q[2] - .11], .2, .05, O.M.luz, false); LUCES.push([p[0] + n[0] * 3.4, p[1] + n[1] * 3.4, 12]); }
  /* postes de la red: madera y concreto en la esquina, transformador y la maraña de cables */
  const Bc = O.buf(new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: .7, side: THREE.DoubleSide }), false), PO = []; for (const [y, o, t] of [[2656, -4.6, 0], [2627, -4.6, 0], [2598, -4.6, 0], [2568, -4.6, 0], [2543, -4.6, 0], [2519, -4.7, 0], [2493.5, -4.6, 0], [2465.4, -5, 1], [2437.5, -4.7, 1], [2412, -4.8, 0]]) { const p = pt(sY(y), o), z = suelo(...p) + ZA, d = dirS(sY(y)); cyl(O.parts, p, z - .4, .17, .11, 10.8, t ? M.pos : O.M.hormigon, 8); for (const h of [10, 8.7]) beam(O.parts, [p[0] - d[1] * -.95, p[1] - d[0] * .95, z + h], [p[0] - d[1] * .95, p[1] + d[0] * .95, z + h], .1, .1, M.pos); PO.push([p, z, d]); if (y === 2465.4 || y === 2568) cyl(O.parts, [p[0] - d[1] * .45, p[1] + d[0] * .45], z + 7.2, .3, .3, .95, O.M.poste, 10); if (y === 2465.4) for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(.42 - k * .06, .02, 4, 14), O.M.oscuro); m.position.set(p[0] + .2, z + 6.6 - k * .5, -p[1]); m.rotation.y = k; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); } }
  const hilo = (a, b, fl, w) => { const v = (t, d) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - Math.sin(Math.PI * t) * fl + d]; for (let i = 0; i < 6; i++) Bc.quad(v(i / 6, 0), v((i + 1) / 6, 0), v((i + 1) / 6, w), v(i / 6, w)); }; for (let k = 1; k < PO.length; k++) { const [a, za, da] = PO[k - 1], [b, zb, db] = PO[k]; for (const [o, h, f] of [[-.85, 10.1, .5], [0, 10.1, .5], [.85, 10.1, .5], [-.5, 8.8, .7], [.5, 8.8, .7], [.1, 7.1, .8], [.16, 6.8, .95], [-.12, 6.6, 1.1]]) hilo([a[0] - da[1] * o, a[1] + da[0] * o, za + h], [b[0] - db[1] * o, b[1] + db[0] * o, zb + h], f, h < 8 ? .06 : .03); }
  { const [p, z] = PO[7]; for (let k = 0; k < 4; k++) hilo([p[0], p[1], z + 8 - k * .3], [XE + .1, YS + .2 + k * .3, ZP + .4 + k * 1.2], .8, .03); for (let k = 0; k < 3; k++) hilo([p[0], p[1], z + 7.4 - k * .3], [3909.4, 2468 + k * 5, 1438 - k], .7, .03); }
  /* hidrante, señal de 30 y PARE */
  { const p = pt(sY(2493.2), HW + .75), z = suelo(...p) + ZA; cyl(O.parts, p, z, .13, .11, .62, O.M.rojo, 9); cyl(O.parts, p, z + .62, .15, .05, .16, O.M.rojo, 9); cyl(O.parts, p, z + .34, .2, .2, .12, O.M.rojo, 8); }
  const Bd = O.buf(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .5, alphaTest: .5, map: tex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#c8202a'; c.beginPath(); c.arc(64, 64, 60, 0, 6.3); c.fill(); c.fillStyle = '#f5f5f0'; c.beginPath(); c.arc(64, 64, 45, 0, 6.3); c.fill(); c.fillStyle = '#15161a'; c.font = '700 58px Arial'; c.textAlign = 'center'; c.fillText('30', 64, 85); c.fillStyle = '#c8202a'; c.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; c.lineTo(192 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); } c.fill(); c.fillStyle = '#f5f5f0'; c.font = '700 38px Arial'; c.fillText('PARE', 192, 78); }) }), false);
  for (const [y, o, k, g] of [[2520, HW + .6, 0, 1], [2574, -HW - .7, 0, -1], [2470, -HW - .6, 1, -1], [2451.4, HW + .6, 1, 1]]) { const s = sY(y), p = pt(s, o), d = dirS(s), z = suelo(...p) + ZA, a = [p[0] - d[1] * .34 * g, p[1] + d[0] * .34 * g], b = [p[0] + d[1] * .34 * g, p[1] - d[0] * .34 * g]; cyl(O.parts, p, z - .2, .03, .03, 2.9, O.M.poste, 6, false); const f = [d[0] * -.05 * g, d[1] * -.05 * g]; Bd.quad([b[0] + f[0], b[1] + f[1], z + 2.05], [a[0] + f[0], a[1] + f[1], z + 2.05], [a[0] + f[0], a[1] + f[1], z + 2.73], [b[0] + f[0], b[1] + f[1], z + 2.73], k ? [1, 0, .5, 0, .5, 1, 1, 1] : [.5, 0, 0, 0, 0, 1, .5, 1]); }
  /* tapas de alcantarilla y sumideros */
  for (const y of [2645, 2590, 2556, 2521, 2486, 2436]) { const s = sY(y), p = pt(s, .95), z = suelo(...p) + ZC + .035; for (let k = 0; k < 12; k++) { const a = k * .5236, b = a + .5236; Bt.tri([p[0], p[1], z], [p[0] + Math.cos(a) * .36, p[1] + Math.sin(a) * .36, z], [p[0] + Math.cos(b) * .36, p[1] + Math.sin(b) * .36, z], null, C('#4b4945')); } Bt.quad(z3(s, HW - .5, ZC + .035), z3(s + 1, HW - .5, ZC + .035), z3(s + 1, HW - .08, ZC + .035), z3(s, HW - .08, ZC + .035), null, C('#2c2b2a')); }
  /* carros: por la derecha, uno que baja, un taxi que sube y varios a la orilla */
  const pone = (y, o, g, op) => { const s = sY(y), d = dirS(s); parquea(pt(s, o), [d[0] * g, d[1] * g], op); };
  pone(2508, -1.9, 1); pone(2476.5, 2, -1, { taxi: true }); pone(2553, -1.9, 1); pone(2588, 2, -1); pone(2532, 2.85, -1); pone(2538.5, 2.85, -1); pone(2566, 2.85, -1); pone(2640, -1.9, 1); pone(2440, -1.9, 1); pone(2434, 2.8, -1); pone(2428, 2.8, -1); pone(2577, 2.85, -1, { taxi: true });
}

/* ───────── los muros de la cuesta ───────── */
function muros(K) {
  const { O, M, N, L, Bl, Bm, D, A, R } = K, OM = 6.75;
  /* al oriente, de sur a norte: el mural gris de los carros, los tramos negros escalonados y el portón */
  const tramo = (B, y0, y1, zt, col, o, t) => { const s0 = sY(y0), s1 = sY(y1), n = Math.max(1, Math.round(Math.abs(s1 - s0) / 3)); for (let k = 0; k < n; k++) { const a = pt(lerp(s0, s1, k / n), o), b = pt(lerp(s0, s1, (k + 1) / n), o); B.wall(a, b, zt, zt, suelo(...a) - .3, suelo(...b) - .3, t || .25, 3, col); } };
  tramo(Bm, 2466.6, 2481, 1434.4, C('#6d6f70'), OM); tramo(L, 2481, 2487.4, 1432.5, NEG, OM); tramo(L, 2487.4, 2492.4, 1431.9, NEG, OM);
  { const s0 = sY(2481), s1 = sY(2466.9), n = 7, r = A.R.mur; for (let k = 0; k < n; k++) { const a = pt(lerp(s0, s1, k / n), OM - .16), b = pt(lerp(s0, s1, (k + 1) / n), OM - .16), u = lerp(r[0], r[2], k / n), v = lerp(r[0], r[2], (k + 1) / n); D.quad([...a, 1431.35], [...b, 1431.35], [...b, 1434.38], [...a, 1434.38], [u, r[1], v, r[1], v, r[3], u, r[3]]); } }
  { const s = sY(2494.7), d = dirS(s), F = cara(...pt(sY(2496.9), OM), d[1], -d[0], 4.4), z = suelo(...pt(s, OM)) + .2; pega(K, { ...F, p: F.p }, 'vis', 2.2, .06, z, 4.4, 1.7); cu3(L, F, 0, 4.4, -.06, .04, z, z + 1.7, OSC); for (const q of [0, 4.4]) { const p = F.p(q, 0, 0); cyl(O.parts, p, z - .5, .07, .07, 2.4, O.M.oscuro, 6); } }
  /* armazón de acero por encima del mural: columnas, cerchas y tela */
  { const X = [3911.6, 3917.4, 3923.4], Y = [2467.4, 2473.6, 2480], zb = suelo(3914, 2473) - .5, z1 = 1436.6, z2 = 1440.6, ac = O.M.oscuro, br = (a, b, w) => beam(O.parts, a, b, w || .16, w || .16, ac); for (const x of X) for (const y of Y) { if (x === X[2] && y === Y[2]) continue; const top = y === Y[2] ? z1 : z2; br([x, y, zb], [x, y, top], .24); } for (const [z, Yy] of [[z1, Y], [z2, Y.slice(0, 2)]]) { for (const y of Yy) br([X[0], y, z], [X[2] - (y === Y[2] ? 6 : 0), y, z], .2); for (const x of X) br([x, Yy[0], z], [x, x === X[2] ? Y[1] : Yy[Yy.length - 1], z], .2); }
    for (const y of [Y[0], Y[1]]) for (let k = 0; k < 2; k++) { br([X[k], y, z1], [X[k + 1], y, z2], .11); br([X[k], y, z1 - 3.6], [X[k + 1], y, z1], .11); } for (const x of [X[0], X[1]]) br([x, Y[0], z1], [x, Y[1], z2], .11); br([X[0], Y[1], z1 - 3], [X[0], Y[2], z1], .11);
    const tl = O.buf(new THREE.MeshStandardMaterial({ color: 0x2b2e2f, transparent: true, opacity: .62, roughness: 1, side: THREE.DoubleSide }), true, 3), a = pt(sY(2481), OM + .15), b = pt(sY(2467), OM + .15); tl.quad([...a, 1434.4], [...b, 1434.4], [...b, 1436.5], [...a, 1436.1]); }
  /* al occidente, subiendo: ladrillo viejo entre machones, concertina, plátanos por encima y grafitos */
  { const o = -6.75, Bw = O.buf(M.ala, false), s0 = sY(2586), s1 = sY(2547), n = 13; for (let k = 0; k < n; k++) { const sa = lerp(s0, s1, k / n), sb = lerp(s0, s1, (k + 1) / n), a = pt(sa, o), b = pt(sb, o), z = Math.max(suelo(...a), suelo(...b)) + 2.5; Bl.wall(a, b, z, z, suelo(...a) - .4, suelo(...b) - .4, .16, 2.4, TIN); caj(Bm, a[0] - .17, a[1] - .17, a[0] + .17, a[1] + .17, suelo(...a) - .4, z + .12, C('#b1aea3'), 1); Bw.quad([...a, z], [...b, z], [...b, z + .55], [...a, z + .55], [0, 0, 2.6, 0, 2.6, 1, 0, 1], TIN); if (k % 3 !== 1) siembraA(a[0] - 1.8 - R(), a[1] + R() * 2, 3.4 + R() * 1.4, k % 3 ? 'arrayan' : 'platano'); if (k === 3 || k === 8) { const d = dirS(sb), F = cara(...pt(sa, o + .1), -d[1], d[0], 7), P = (s, h) => { const q = pt(sa + s, o + .1); return [q[0], q[1], suelo(...q) + h]; }; D.quad(P(6.2, .35), P(.2, .35), P(.2, 2.1), P(6.2, 2.1), A.uv('gra')); } } }
}
/* caja apoyada en una cara torcida */
function cu3(B, F, s0, s1, e0, e1, z0, z1, col) { const p = F.p; B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), null, col); B.quad(p(s1, e0, z0), p(s0, e0, z0), p(s0, e0, z1), p(s1, e0, z1), null, col); B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), null, col); }
