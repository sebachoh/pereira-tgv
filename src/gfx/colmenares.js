/* Unidad Residencial Colmenares (transversal 21 n.º 26-62, Dosquebradas), frente al conjunto Coomnes: 76 casas de dos pisos en cinco
   hileras de casas espalda con espalda, entre la transversal 21, la diagonal 25F y el monte de la quebrada La Víbora.

   De dónde sale cada cosa:
   · medido (colmenaresdata.js, de tools/colmenares.py): el rectángulo de las cinco hileras, la cota de sus cubiertas, los parqueaderos, la
     cancha, el kiosco y la portería, del IGAC 1:1.000; cuántas casas da cada hilera a cada lado, de OpenStreetMap; en la foto aérea de
     Esri, los patios de luz, los senderos, el borde curvo del jardín, los tanques, las palmas y los carros;
   · visto en Street View (transversal 21, abril de 2024; diagonal 25F, marzo de 2024): las casas de ladrillo de la transversal, con
     pilastras, fajas y marcos amarillos y un piñón por casa; las blancas de la diagonal, de cuerpos salientes que rematan en piñón, en
     arco o a nivel, con paneles ocre sobre y bajo las ventanas; la portería ocre de teja de barro con su rótulo, el portón de volutas,
     «PARE» y las rayas azules y blancas, la reja color bronce con concertina sobre murete de ladrillo, y la placa del sur con sus
     líneas curvas y su tablero de baloncesto;
   · estimado: todo el interior, que no sale en ninguna foto de calle (las dos hileras de adentro van como la de la diagonal, y los
     frentes que dan al parqueadero, como los de la calle), la forma del kiosco, los testeros que no se ven, el reparto de cortinas y
     carros y la especie de los árboles.
   La transversal 21 del juego corre unos 3 m al oriente de la de verdad, así que el conjunto va corrido lo mismo y el prado de ese frente
   queda más angosto. El suelo es una plataforma a la cota de la calle: el relieve del juego se hunde aquí hacia la quebrada. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { beam, box, cyl } from './victoria.js';
import { Obra, Mascara, bbox, dentro, dlinea, dseg, hash, rnd, suelo } from './bloques.js';
import { arbol } from './arboles.js';
import { AVM } from './avmilan.js';
import { Lienzo, PALO, auto, lado } from './coomnes.js';
import { COLD as D } from './colmenaresdata.js';

export const COLM = { ready: false, listo: false, group: null, tri: 0, casas: 0, carros: 0, ms: 0 };
export const COLM_IDS = new Set(D.casas.concat([690343922, 1552340649]));   /* con la portería y el kiosco */

/* ───────── trazado ─────────
   Lindero, antihorario desde la esquina de la diagonal: reja de la transversal, portón, reja del sur, cancha, borde del jardín, oriente. */
const A = [5149, 5102.05], B1 = [5143.5, 5064.25], B2 = [5142.6, 5058.5], CP = [5142.1, 5053.2], DS = [5128.6, 4973.6], ES = [5143.4, 4971.4], HN = [5250.6, 5086.8];
const PER = [A, B1, B2, CP, DS, ES, [5146.2, 4989.7], ...D.muro, [5220.5, 5026], [5232.5, 5034], [5234.5, 5047.2], [5236.6, 5067.6], [5249.4, 5076], HN];
const FRENTE = new Set([0, 1, 2, 3, PER.length - 1]);   /* los lados que dan a una calle */
const BB = bbox(PER, 14);
/* para milan.js: el lindero y la boca del portón */
export const enColmenares = (x, y) => (x > 5135 && x < 5144 && y > 5057 && y < 5066) || x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3] && dentro(x, y, PER);
const ZP = 1434.2, zp = x => ZP + clamp((x - 5178) / 70, 0, 1) * .8;   /* la cota del conjunto: sube 80 cm hacia el oriente, como en el IGAC */

/* ───────── las tres calles del frente: desvío desde el borde y cota ───────── */
const CN = [5135, 5051], CS = [5120, 4969], GA = [5154, 5110], GB = [5261, 5094], eje = (a, b, x, y) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [((x - a[0]) * dx + (y - a[1]) * dy) / (l * l), ((x - a[0]) * -dy + (y - a[1]) * dx) / l]; };
const T1 = 62.4, tKE = t => lerp(3.5, 3, clamp((t - 48) / 8.8, 0, 1));
/* [metros desde el borde de la calle, su cota (función)] de la calle más cercana */
function calle(x, y) {
  let r = null; const pon = (d, z) => { if (!r || d < r[0]) r = [d, z]; }, q = AVM.TV && AVM.TV.st(x, y, 30);
  if (q && q[0] > 2 && q[0] < T1 && q[1] > 0) pon(q[1] - tKE(q[0]) - 2.02, () => AVM.Pt(q[0]) + .16);
  const s = eje(CN, CS, x, y); if (s[0] > -.02 && s[0] < 1.02) pon(s[1] - 3.75, () => { const t = clamp(s[0], 0, 1); return gz(CN[0] + (CS[0] - CN[0]) * t, CN[1] + (CS[1] - CN[1]) * t) + 1.4 * t - .02; });
  const g = eje(GA, GB, x, y); if (g[0] > 0 && g[0] < 1) pon(-g[1] - 3.25, () => gz(GA[0] + (GB[0] - GA[0]) * g[0], GA[1] + (GB[1] - GA[1]) * g[0]));
  return r;
}
function plano(x, y, z, hondo) {
  if (dentro(x, y, PER)) return zp(x) - hondo;
  let d = 1e9, k = 0; const n = PER.length; for (let i = 0; i < n; i++) { const e = dseg(x, y, PER[i], PER[(i + 1) % n]); if (e < d) { d = e; k = i; } } if (d > 13) return z;
  if (FRENTE.has(k)) { const c = calle(x, y); if (c) { if (c[0] <= 0) return z; return lerp(c[1](), zp(x), c[0] / (c[0] + d)) - hondo * .6; } }
  if (d > 10) return z; const w = 1 - d / 10; return z + (zp(x) - hondo - z) * w * w * (3 - 2 * w);
}
export function padColmenares() { const pad = { x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], top: (x, y, z) => plano(x, y, z, 0), cut: (x, y, z) => plano(x, y, z, .16), calles: true }; (W.pads = W.pads || []).push(pad); COLM.pad = pad; }

/* ───────── marcos de las hileras ─────────
   Cada una: S y N, sus dos frentes (s a lo largo, e hacia fuera), w el ancho de casa, y pt(u, v) desde la esquina */
const HIL = D.hileras.map((h, k) => { const [ux, uy] = h.d, pt = (u, v) => [h.o[0] + ux * u - uy * v, h.o[1] + uy * u + ux * v], w = h.L / Math.max(...h.n);
  return { k, lad: k < 2, L: h.L, W: h.W, n: h.n, w, pt, S: lado(pt(0, 0), pt(h.n[0] * w, 0)), N: lado(pt(h.n[1] * w, h.W), pt(0, h.W)), z: u => { const p = pt(u, h.W / 2); return zp(p[0]) + .12; } }; });
/* las casas de una hilera van de cuatro en cuatro alrededor de un patio de luz: en qué medianeras cae */
const POZO = [[2, 4], [1, 3, 5, 7], [1, 3, 5, 7, 9], [1, 3, 5, 7], [1, 3, 5, 7]];
const CASAS = HIL.map(h => [h.pt(0, 0), h.pt(h.L, 0), h.pt(h.L, h.W), h.pt(0, h.W)]);
/* suelos, en el marco del juego: el asfalto del parqueadero con la entrada, y los senderos de concreto */
const mv = P => P.map(p => [p[0] + 3, p[1] - 1.25]);
const ASF = mv([[5154, 5015.7], [5166.9, 5013.9], [5179.7, 5096], [5166.3, 5097.9], [5161, 5063.6], [5140, 5066.2], [5139, 5059.3], [5146.6, 5058.6], [5146.3, 5053.6], [5159.2, 5052]]);
const SEND = [[[5176.6, 5078], [5204, 5073.6], [5232, 5069.2]], [[5173.2, 5056.6], [5201, 5052.2], [5229, 5047.9]], [[5168.6, 5024.6], [5170, 5035.3], [5193, 5031.6], [5216.5, 5028.1], [5227.4, 5035], [5229, 5047.9], [5232, 5069.2], [5237, 5070.4], [5246, 5077]], [[5153, 5015.8], [5150, 4995.6], [5142.8, 4991.2]], [[5168.6, 5024.6], [5174.2, 5023.2]]].map(mv);

export function prepColmenares() {
  if (!W.cellPT || !COLM.pad) return;
  /* el andén y el pretil de este costado los pone este módulo */
  const mio = (x, y) => { const s = eje(CN, CS, x, y), g = eje(GA, GB, x, y); return (s[0] > -.05 && s[0] < .97 && s[1] > 1 && s[1] < 8) || (g[0] > -.02 && g[0] < .92 && g[1] < -1 && g[1] > -9); };
  /* city.js pregunta por el andén en el eje de la calle y quita los dos: el de enfrente lo repone buildColmenares */
  const ejes = (x, y) => [[CN, CS], [GA, GB]].some(([a, b]) => { const s = eje(a, b, x, y); return s[0] > .02 && s[0] < .97 && Math.abs(s[1]) < 3; });
  const gancho = (Q, k, f) => { const prev = Q[k]; Q[k] = (x, y) => (prev && prev(x, y)) || f(x, y); };
  for (const Q of W.ways || []) { const n = Q.length / 2, es = (a, b) => [0, n - 1].some(i => Math.hypot(Q[i * 2] - a[0], Q[i * 2 + 1] - a[1]) < 1) && [0, n - 1].some(i => Math.hypot(Q[i * 2] - b[0], Q[i * 2 + 1] - b[1]) < 1); if (es(CN, CS) || es(GA, GB)) { gancho(Q, 'sinAnden', ejes); gancho(Q, 'sinPoste', mio); gancho(Q, 'sinFarola', mio); } }
  { const prev = W.sinPretil; W.sinPretil = (x, y) => (prev && prev(x, y)) || mio(x, y); }
  const m = new Mascara(BB[0], BB[1], BB[2], BB[3], 1.5); m.poli(PER, 1); m.linea([CN, CS], 7.5); m.linea([GA, [5250, 5095.6]], 9); m.aplica();
  if (META.labels && !META.labels.some(l => l[0] === 'Colmenares')) META.labels.push(['Colmenares', 5190, 5058, 2]);
  /* palmas de la franja de prado, una cada 8 m, como en la foto aérea */
  const palma = (x, y, h, z) => arbol(x, y, h, 'plumosa', z === undefined ? null : { z });
  for (let k = 0; k < 9; k++) { const t = .1 + k * .092, x = CN[0] + (CS[0] - CN[0]) * t, y = CN[1] + (CS[1] - CN[1]) * t; palma(x + .983 * 4.45, y - .18 * 4.45, 4 + hash(k * 3.3) * 1.2); }
  for (let k = 0; k < 11; k++) { const t = .075 + k * .078, x = GA[0] + (GB[0] - GA[0]) * t, y = GA[1] + (GB[1] - GA[1]) * t; palma(x - .148 * 5.3, y - .989 * 5.3, 4.2 + hash(k * 5.1) * 1.6); }
  /* jardín del sur: la palma grande y las tres del rincón del parqueadero */
  palma(5198.5, 5024.8, 7); for (const [x, y] of [[5161, 5013.2], [5164.6, 5012.4], [5168.2, 5011]]) palma(x, y, 5);
  /* el monte de la quebrada: guadua junto al borde y árboles grandes detrás */
  const R = rnd(2662), MONTE = [[5147, 4986], [5160, 4990], [5167, 5003], [5184, 5009.5], [5206, 5013], [5222, 5023], [5237, 5033], [5240, 5066], [5253, 5073], [5262, 5078], [5268, 5040], [5252, 5012], [5224, 4996], [5200, 4988], [5180, 4980], [5160, 4975], [5147, 4974]];
  const agua = (W.ways || []).filter(Q => Q.cls === 3 || Q.cls === 4), H = []; const rio = (x, y) => agua.some(Q => { for (let k = 0; k < Q.length / 2 - 1; k++) if (dseg(x, y, [Q[k * 2], Q[k * 2 + 1]], [Q[k * 2 + 2], Q[k * 2 + 3]]) < 3.4) return true; return false; });
  for (let i = 0; i < 900 && H.length < 58; i++) { const x = 5146 + R() * 122, y = 4974 + R() * 105; if (!dentro(x, y, MONTE) || rio(x, y) || H.some(p => Math.hypot(p[0] - x, p[1] - y) < 6)) continue; H.push([x, y]); const c = dlinea(x, y, PER, true) < 9, q = R(); if (c || q < .4) arbol(x, y, 9 + R() * 5, 'guadua'); else arbol(x, y, 8 + R() * 5, q < .6 ? 'mango' : q < .8 ? 'saman' : 'yarumo'); }
  COLM.arboles = H.length; COLM.listo = true;
}

/* ───────── colores, materiales y calcas ───────── */
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, por = (c, k) => c.map(v => v * k);
const C = { amar: rgb('#e2a043'), ocre: rgb('#e39a30'), ocreP: rgb('#dfa246'), blanco: rgb('#f1e3c4'), crema: rgb('#e8d9b8'), salmon: [1.08, .98, .84], rojo: [.94, .76, .66], filo: rgb('#4a4643'), gris: rgb('#b9b6ac'), anden: rgb('#d2cec2'), techo: [.78, .78, .8], claro: [1.35, 1.35, 1.34], sombra: rgb('#6d675c') };
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function materiales(O) {
  const R = rnd(2162), M = {}, DS2 = THREE.DoubleSide, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), of = f => ({ polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f });
  const ruido = (c, w, h, n, cols, a, b) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * a, 1 + R() * (b || a)); } };
  /* ladrillo grande a la vista: piezas de 30 × 12 cm, una vuelta son 2,4 × 1,44 m; el tono lo da cada paño */
  M.lad = std({ vertexColors: true, side: DS2, map: rep(tex(512, 256, (c, w, h) => { c.fillStyle = '#a8765a'; c.fillRect(0, 0, w, h); const K = ['#cc8a68', '#c58260', '#d2926f', '#bd7a5a', '#c98864', '#d59a78'], bw = w / 8, bh = h / 12; for (let j = 0; j < 12; j++) for (let i = -1; i < 9; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * bw + 1.5, j * bh + 1.5, bw - 3, bh - 3); } ruido(c, w, h, 900, ['rgba(70,30,20,.1)', 'rgba(255,225,200,.09)'], 14, 5); })) });
  M.est = std({ vertexColors: true, side: DS2, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f8f6f1'; c.fillRect(0, 0, w, h); for (let k = 0; k < 420; k++) { c.fillStyle = R() < .6 ? 'rgba(70,68,55,.035)' : 'rgba(255,255,255,.08)'; c.fillRect(R() * w, R() * h, 2 + R() * 7, 8 + R() * 60); } })) });
  M.fib = O.T.fib.clone(); M.fib.vertexColors = true; M.teja = O.T.teja;
  /* murete de ladrillo hueco y albardilla de concreto */
  M.mur = std({ side: DS2, map: rep(tex(256, 128, (c, w, h) => { c.fillStyle = '#8f8378'; c.fillRect(0, 0, w, h); const K = ['#b06a4c', '#a66146', '#ba7556', '#9e5a40']; for (let j = 0; j < 4; j++) for (let i = -1; i < 5; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * 64 + 2, j * 32 + 2, 60, 28); } ruido(c, w, h, 260, ['rgba(40,50,30,.16)'], 16, 6); })) });
  M.conc = std({ side: DS2, vertexColors: true, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#c4c0b5'; c.fillRect(0, 0, w, h); ruido(c, w, h, 900, ['rgba(60,62,55,.1)', 'rgba(255,255,250,.1)'], 8, 5); })) });
  /* reja de barrotes color bronce (1 m por vuelta, 2 m de alto) y su concertina */
  const cala = { alphaTest: .42, side: DS2, roughness: .6, metalness: .25 };
  M.reja = std(Object.assign({ map: rep(tex(128, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#86684a'; for (let x = 4; x < w; x += 16) c.fillRect(x, 0, 4.4, h); for (const y of [.1, .86]) c.fillRect(0, h * y, w, 7); })) }, cala));
  M.conce = std(Object.assign({ map: rep(tex(128, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#a9acac'; c.lineWidth = 3; for (let x = -32; x < w + 32; x += 32) { c.beginPath(); c.ellipse(x + 16, h / 2, 21, h / 2 - 3, 0, 0, 6.3); c.stroke(); } })) }, cala)); M.conce.metalness = .4;
  /* una hoja del portón: barrotes, volutas y copete que sube hacia el centro (2,7 × 3 m) */
  M.hoja = std(Object.assign({ map: tex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#80603f'; const top = x => h * (.32 - .2 * Math.sin(x / w * 1.5)); for (let x = 5; x < w; x += 15) c.fillRect(x, top(x), 4.6, h - top(x)); c.lineWidth = 8; c.beginPath(); for (let x = 0; x <= w; x += 6) c.lineTo(x, top(x)); c.stroke(); for (const y of [.62, .72, .95]) c.fillRect(0, h * y, w, 6); c.fillRect(0, top(0), 8, h); c.fillRect(w - 8, top(w), 8, h);
    c.lineWidth = 3.6; for (let x = 20; x < w; x += 30) { c.beginPath(); c.arc(x, h * .67, 9, 0, 6.3); c.stroke(); } for (let x = 26; x < w - 10; x += 38) for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 8, top(x) - 9, 7, 0, 5); c.stroke(); } }) }, cala));
  M.bronce = std({ color: 0x7c5e40, roughness: .55, metalness: .3 }); M.ocre = std({ color: 0xd9a43c }); M.negro = std({ color: 0x1b1d1f, roughness: .6 }); M.tanque = std({ color: 0x202326, roughness: .6 }); M.galv = std({ color: 0x9a9fa2, roughness: .5, metalness: .5 }); M.carton = std({ color: 0xf2f1ec, roughness: .7 });
  M.roja = std({ color: 0x94452f }); M.verde = std({ color: 0x4d7030 }); M.pintura = std({ vertexColors: true, roughness: .42, metalness: .3, side: DS2 });
  /* suelos */
  M.raya = std(Object.assign({ color: 0xe9e7dd, side: DS2 }, of(4))); M.azul = std(Object.assign({ color: 0x4a78a8, side: DS2 }, of(4)));
  M.pare = std(Object.assign({ transparent: true, depthWrite: false, map: tex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(238,237,228,.92)'; c.font = '900 92px ' + PALO; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PARE', w / 2, h / 2 + 4); }) }, of(5)));
  /* la placa del sur: asfalto con tres óvalos de pista, blancos y amarillos (10 × 20 m) */
  M.cancha = std(Object.assign({ map: tex(512, 1024, (c, w, h) => { c.fillStyle = '#67686a'; c.fillRect(0, 0, w, h); ruido(c, w, h, 9000, ['rgba(30,30,32,.16)', 'rgba(190,190,185,.1)'], 5); const o = (cx, cy, rx, ry, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.ellipse(cx * w, cy * h, rx * w, ry * h, 0, 0, 6.3); c.stroke(); };
    for (const cy of [.18, .5, .82]) { o(.5, cy, .42, .13, 'rgba(240,239,232,.9)', 6); o(.5, cy, .3, .088, 'rgba(228,186,48,.95)', 5); o(.5, cy, .15, .045, 'rgba(240,239,232,.9)', 6); } c.strokeStyle = 'rgba(240,239,232,.85)'; c.lineWidth = 6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w * (.5 + s * .1), h * .27); c.bezierCurveTo(w * (.5 + s * .5), h * .34, w * (.5 - s * .4), h * .4, w * (.5 + s * .3), h * .45); c.stroke(); } }) }, of(2)));
  return M;
}
function calcas() {
  const L = new Lienzo(1024, 1024), R = rnd(777), Q = 100, CORT = ['rgba(226,222,210,.92)', 'rgba(196,176,140,.92)', 'rgba(120,112,104,.9)', 'rgba(170,186,196,.9)'], LZ = '#ffdba4';
  const vid = (P, x, y, a, b, k, luz) => { P.grad(x, y, a, b, '#1f282e', '#4a5960'); if (k >= 0) { const w = a * (.35 + R() * .6), x0 = R() < .5 ? x : x + a - w; P.r(x0, y, w, b, CORT[k]); for (let q = x0 + .05; q < x0 + w; q += .1) P.r(q, y, .025, b, 'rgba(50,46,38,.18)'); } if (luz) P.luz(x, y, a, b, LZ); P.r(x, y + b - .06, a, .06, 'rgba(0,0,0,.35)'); };
  const rejilla = (P, x, y, a, b, nx, ny) => { for (let i = 0; i <= nx; i++) P.rr(x + (a - .025) * i / nx, y, .025, b, '#1c1b1a'); for (let j = 0; j <= ny; j++) P.rr(x, y + (b - .025) * j / ny, a, .025, '#1c1b1a'); };
  /* casas de ladrillo: ventana alta de cuadrícula, ventana baja con reja, ventana angosta de testero; todas con su marco amarillo */
  const AM = '#e0a043'; for (let k = 0; k < 4; k++) L.add('la' + k, 1.8, 1.5, Q, P => { P.r(0, 0, 1.8, 1.5, AM); vid(P, .12, .12, 1.56, 1.26, k - 1, k & 1); rejilla(P, .12, .12, 1.56, 1.26, 4, 3); });
  for (let k = 0; k < 3; k++) L.add('lb' + k, 1.8, 1.45, Q, P => { P.r(0, 0, 1.8, 1.45, AM); vid(P, .12, .12, 1.56, 1.21, k, k === 1); rejilla(P, .12, .12, 1.56, 1.21, 12, 2); });
  L.add('ln', .62, 1.5, Q, P => { P.r(0, 0, .62, 1.5, AM); vid(P, .1, .1, .42, 1.3, -1, 0); rejilla(P, .1, .1, .42, 1.3, 1, 4); });
  L.add('pu', 1.05, 2.2, Q, P => { P.r(0, 0, 1.05, 2.2, '#1d1712'); P.r(.12, .1, .8, 1.95, '#3a2a1e'); rejilla(P, .03, 0, .99, 2.18, 8, 4); P.r(.86, 1, .07, .1, '#b99b58'); });
  /* casas blancas: ventana corrediza con cortina, ventana baja y ventana de persiana de los testeros */
  for (let k = 0; k < 4; k++) L.add('ba' + k, 1.42, 1.25, Q, P => { P.r(0, 0, 1.42, 1.25, '#2a2c2e'); vid(P, .05, .05, 1.32, 1.15, k ? k - 1 : 3, k & 1); P.rr(.69, .05, .04, 1.15, '#2a2c2e'); });
  for (let k = 0; k < 3; k++) L.add('bb' + k, 1.42, 1.4, Q, P => { P.r(0, 0, 1.42, 1.4, '#2a2c2e'); vid(P, .05, .05, 1.32, 1.3, k, k === 2); rejilla(P, .05, .05, 1.32, 1.3, 9, 2); });
  L.add('bp', 1.25, 1.05, Q, P => { P.r(0, 0, 1.25, 1.05, '#3b3d3f'); for (let y = .08; y < 1; y += .16) P.r(.06, y, 1.13, .1, '#b9bdbd'); });
  L.add('cont', .4, .5, Q, P => { P.r(0, 0, .4, .5, '#d8d5c8'); P.r(.06, .08, .28, .32, '#8e918f'); });
  /* el rótulo de la portería, tal como se lee: letras negras gastadas sobre el ocre */
  L.add('rot', 2, 1.15, 150, P => { P.r(0, 0, 2, 1.15, '#d9a43c'); P.texto('UNIDAD RESIDENCIAL', 1, .88, .15, '#2b2418', '700', PALO); P.texto('COLMENARES', 1, .47, .3, '#2b2418', '700', PALO); P.texto('TRV-21  26-62', 1, .16, .17, '#2b2418', '700', PALO); });
  L.add('gar', 1.7, 1.15, Q, P => { P.r(0, 0, 1.7, 1.15, '#15171a'); P.luz(.1, .1, 1.5, .95, '#ffe6b8'); P.r(.1, .1, .5, .6, '#3b3a36'); });
  return L;
}

/* ───────── geometría sobre un marco: s a lo largo, e hacia fuera, z ───────── */
const p3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
/* paño vertical con coronación recta entre dos cotas */
const pano = (B, F, s0, s1, e, z0, zt0, col, zt1, tu, tv) => { const a = tu || 3, b = tv || 3, z1 = zt1 === undefined ? zt0 : zt1; B.quad(p3(F, s0, e, z0), p3(F, s1, e, z0), p3(F, s1, e, z1), p3(F, s0, e, zt0), [s0 / a, (z0 - ZP) / b, s1 / a, (z0 - ZP) / b, s1 / a, (z1 - ZP) / b, s0 / a, (zt0 - ZP) / b], col); };
/* faja saliente: cara, canto de arriba y canto de abajo (y los costados si se piden) */
function faja(B, F, s0, s1, e0, e1, z0, z1, col, lados) { const t = [0, 0, (s1 - s0) / 3, 0, (s1 - s0) / 3, .1, 0, .1]; B.quad(p3(F, s0, e1, z0), p3(F, s1, e1, z0), p3(F, s1, e1, z1), p3(F, s0, e1, z1), t, col); B.quad(p3(F, s0, e1, z1), p3(F, s1, e1, z1), p3(F, s1, e0, z1), p3(F, s0, e0, z1), t, col); B.quad(p3(F, s0, e0, z0), p3(F, s1, e0, z0), p3(F, s1, e1, z0), p3(F, s0, e1, z0), t, col);
  if (lados) { B.quad(p3(F, s1, e1, z0), p3(F, s1, e0, z0), p3(F, s1, e0, z1), p3(F, s1, e1, z1), t, col); B.quad(p3(F, s0, e0, z0), p3(F, s0, e1, z0), p3(F, s0, e1, z1), p3(F, s0, e0, z1), t, col); } }
/* cinta que va de costado a costado (pared entre dos profundidades) y tejadillo oscuro sobre una coronación */
const canto = (B, F, s, e0, e1, z0, z1, col) => B.quad(p3(F, s, e0, z0), p3(F, s, e1, z0), p3(F, s, e1, z1), p3(F, s, e0, z1), [0, 0, (e1 - e0) / 3, 0, (e1 - e0) / 3, (z1 - z0) / 3, 0, (z1 - z0) / 3], col);
function filo(B, F, s0, z0, s1, z1, e0, e1) { const h = .09, u = [0, 0, .3, 0, .3, .1, 0, .1]; B.quad(p3(F, s0, e1, z0 - .02), p3(F, s1, e1, z1 - .02), p3(F, s1, e1, z1 + h), p3(F, s0, e1, z0 + h), u, C.filo); B.quad(p3(F, s0, e1, z0 + h), p3(F, s1, e1, z1 + h), p3(F, s1, e0, z1 + h), p3(F, s0, e0, z0 + h), u, C.filo); B.quad(p3(F, s1, e0, z1 - .02), p3(F, s0, e0, z0 - .02), p3(F, s0, e0, z0 + h), p3(F, s1, e0, z1 + h), u, C.filo); }
const calca = (B, L, F, k, s, z, e, esc) => { const m = L.m[k], w = m[0] / 2 * (esc || 1), h = m[1]; B.quad(p3(F, s - w, e, z), p3(F, s + w, e, z), p3(F, s + w, e, z + h), p3(F, s - w, e, z + h), L.uv(k)); };

const H1 = 2.55, ZT = 5.45, ZR = 6.05, VUE = .4;   /* faja de entrepiso, coronación baja, cumbrera y vuelo del segundo piso */
/* una casa de ladrillo: de s0 a s0 + w, z la cota de su piso */
function casaLadrillo(T, F, s0, w, z, col, sem) {
  const { Bl, Be, Bd, L } = T, c = s0 + w / 2, s1 = s0 + w, tu = 2.4, tv = 1.44, g = VUE, h = q => hash(sem + q);
  pano(Bl, F, s0, s1, -g, z - .8, z + H1, col, undefined, tu, tv); Be.quad(p3(F, s0, -g, z + H1), p3(F, s1, -g, z + H1), p3(F, s1, 0, z + H1), p3(F, s0, 0, z + H1), null, C.sombra);
  /* coronación: alta en la medianera, baja, piñón en el centro, baja y alta */
  const X = [[s0, 5.72], [s0 + 1.05, 5.72], [s0 + 1.05, ZT], [c - 1.35, ZT], [c - 1.35, 5.78], [c, 6.5], [c + 1.35, 5.78], [c + 1.35, ZT], [s1 - 1.05, ZT], [s1 - 1.05, 5.72], [s1, 5.72]];
  for (let k = 0; k < X.length - 1; k++) { const a = X[k], b = X[k + 1]; if (b[0] - a[0] < .01) continue; pano(Bl, F, a[0], b[0], 0, z + H1, z + a[1], col, z + b[1], tu, tv); filo(Be, F, a[0] - (k === 4 ? .12 : 0), z + a[1] - (k === 4 ? .06 : 0), b[0] + (k === 6 ? .12 : 0), z + b[1] - (k === 6 ? .06 : 0), -.26, .13); }
  faja(Be, F, s0, s1, 0, .09, z + H1, z + H1 + .3, C.amar); faja(Be, F, s0, s1, 0, .05, z + 5.06, z + 5.2, C.amar); faja(Be, F, c - .1, c + .1, 0, .07, z + H1 + .3, z + 6.32, C.amar, 1);
  for (const x of [c - .72, c + .72]) faja(Be, F, x - .09, x + .09, -g, -g + .08, z, z + H1, C.amar, 1); faja(Be, F, s0 - .1, s0 + .1, -g, -g + .08, z, z + H1, C.amar, 1);
  calca(Bd, L, F, 'la' + ((h(1) * 4) | 0), c - 1.72, z + 3.52, .03); calca(Bd, L, F, 'la' + ((h(2) * 4) | 0), c + 1.72, z + 3.52, .03);
  calca(Bd, L, F, 'lb' + ((h(3) * 3) | 0), c - 1.98, z + .92, -g + .03); calca(Bd, L, F, 'lb' + ((h(4) * 3) | 0), c + 1.98, z + .92, -g + .03); calca(Bd, L, F, 'pu', c, z + .02, -g + .03); calca(Bd, L, F, 'cont', c + .96, z + 1.4, -g + .035, .6);
}
/* una casa blanca: cuerpos salientes (el del centro remata en piñón o en arco; el de la medianera, a nivel) y, entre ellos, la franja de
   la ventana con sus paneles ocre */
function casaBlanca(T, F, s0, w, z, i, sem) {
  const { Be, Bd, L } = T, c = s0 + w / 2, s1 = s0 + w, g = .35, r = -.22, hc = 1.03, hf = w / 2 - 2.47, h = q => hash(sem + q), arco = i & 1, zt = 5.42, zs = 5.2, zq = 6;
  pano(Be, F, s0, s1, -g - .1, z - .8, z + H1, C.crema); Be.quad(p3(F, s0, -g - .1, z + H1 - .1), p3(F, s1, -g - .1, z + H1 - .1), p3(F, s1, 0, z + H1 - .1), p3(F, s0, 0, z + H1 - .1), null, C.sombra);
  /* cuerpos */
  for (const [a, b] of [[s0, s0 + hf], [s1 - hf, s1]]) { pano(Be, F, a, b, 0, z + H1 - .1, z + zt, C.blanco); filo(Be, F, a, z + zt, b, z + zt, -.5, .1); }
  const N = arco ? 6 : 2, top = u => zt + (zq - zt) * (arco ? 1 - (2 * u - 1) ** 2 : 1 - Math.abs(2 * u - 1)); for (let k = 0; k < N; k++) { const u0 = k / N, u1 = (k + 1) / N, a = c - hc + 2 * hc * u0, b = c - hc + 2 * hc * u1; pano(Be, F, a, b, 0, z + H1 - .1, z + top(u0), C.blanco, z + top(u1)); filo(Be, F, a, z + top(u0), b, z + top(u1), -.5, .1); }
  /* franjas */
  for (const [a, b, q] of [[s0 + hf, c - hc, 1], [c + hc, s1 - hf, 2]]) { const m = (a + b) / 2; pano(Be, F, a, b, r, z + H1 - .1, z + zs, C.ocre); filo(Be, F, a, z + zs, b, z + zs, -.6, r + .08); for (const s of [a, b]) canto(Be, F, s, r, 0, z + H1 - .1, z + zt, C.blanco); calca(Bd, L, F, 'ba' + ((h(q) * 4) | 0), m, z + 3.35, r + .03);
    pano(Be, F, a, b, -g - .07, z, z + .9, C.ocre); calca(Bd, L, F, 'bb' + ((h(q + 4) * 3) | 0), m, z + .92, -g - .06); }
  calca(Bd, L, F, 'pu', c + (arco ? .5 : -.5), z + .02, -g - .06); calca(Bd, L, F, 'cont', c + (arco ? -.5 : .5), z + .5, -g - .06, .8);
}
/* testero: el hastial tendido entre los dos frentes. F va de un frente al otro; W0 el fondo hasta el que llega */
function testero(T, F, z, lad, col, o) {
  const { Bl, Be, Bd, L } = T, Wd = F.L, zr = s => lerp(ZT + .1, ZR + .2, 1 - Math.abs(2 * s / Wd - 1)), B = lad ? Bl : Be, tu = lad ? 2.4 : 3, tv = lad ? 1.44 : 3, m = Wd / 2, base = (o && o.base) || .9;
  if (o && o.plano) { pano(B, F, 0, Wd, 0, z - base, z + ZT + .1, col, undefined, tu, tv); filo(Be, F, 0, z + ZT + .1, Wd, z + ZT + .1, -.3, .12); return; }
  for (const [a, b] of [[0, m], [m, Wd]]) { pano(B, F, a, b, 0, z - base, z + zr(a), col, z + zr(b), tu, tv); filo(Be, F, a, z + zr(a), b, z + zr(b), -.3, .12); }
  if (lad) { faja(Be, F, 0, Wd, 0, .06, z + H1, z + H1 + .3, C.amar); for (const [a, b] of [[0, m], [m, Wd]]) for (let k = 0; k < 3; k++) { const s0 = lerp(a, b, k / 3), s1 = lerp(a, b, (k + 1) / 3); faja(Be, F, s0, s1, 0, .04, z + 5.06, z + 5.2, C.amar); }
    for (const s of [.14, Wd * .27, m, Wd * .73, Wd - .14]) faja(Be, F, s - .12, s + .12, 0, .07, z, z + zr(clamp(s, .2, Wd - .2)) - .05, C.amar, 1);
    for (const [s, k] of [[Wd * .13, 'la2'], [Wd * .33, 'ln'], [Wd * .385, 'ln'], [Wd * .615, 'la0'], [Wd * .82, 'ln'], [Wd * .875, 'ln']]) calca(Bd, L, F, k, s, z + 3.45, .03); for (const [s, k] of [[Wd * .15, 'lb1'], [Wd * .86, 'lb0']]) calca(Bd, L, F, k, s, z + .95, .03); }
  else { for (const s of [Wd * .3, Wd * .7]) { pano(Be, F, s - .8, s + .8, .03, z + H1, z + zr(s) - .15, C.ocre); for (const d of [-.38, .38]) calca(Bd, L, F, 'ln', s + d, z + 3.4, .05, .8); } for (const s of [Wd * .14, Wd * .44, Wd * .86]) calca(Bd, L, F, 'bp', s, z + 3.5, .03); }
}
function hilera(T, H) {
  const { Bf, Be, O, M } = T, { w, W: Wd } = H, cr = H.lad ? (H.k ? C.rojo : C.salmon) : C.blanco;
  [H.S, H.N].forEach((F, q) => { const n = H.n[q]; for (let i = 0; i < n; i++) { const s0 = i * w, u = q ? n * w - s0 - w / 2 : s0 + w / 2, z = H.z(u), sem = H.k * 41 + q * 17 + i * 3.7; if (H.lad) casaLadrillo(T, F, s0, w, z, por(cr, .95 + hash(sem) * .08), sem); else casaBlanca(T, F, s0, w, z, i, sem); COLM.casas++; } });
  /* cubierta: dos faldones muy tendidos por casa, con el patio de luz abierto en su medianera */
  const m = Wd / 2, hu = 1.15, hv = 2.1, n = Math.max(...H.n), P = (u, v, z) => { const p = H.pt(u, v); return [p[0], p[1], z]; }, zv = (z, v) => z + lerp(ZT - .2, ZR, 1 - Math.abs(v - m) / m), pz = POZO[H.k];
  const pa = (u0, u1, v0, v1, z, col) => { if (u1 - u0 > .02) Bf.quad(P(u0, v0, zv(z, v0)), P(u1, v0, zv(z, v0)), P(u1, v1, zv(z, v1)), P(u0, v1, zv(z, v1)), [u0 / 3, v0 / 3, u1 / 3, v0 / 3, u1 / 3, v1 / 3, u0 / 3, v1 / 3], col); };
  for (let i = 0; i < n; i++) { const u0 = i * w, u1 = u0 + w, z = H.z(u0 + w / 2);
    for (const q of [0, 1]) { if (i >= H.n[q]) continue; const h = hash(H.k * 7.7 + i * 2.3 + q * 5.1), col = h > .93 ? C.claro : por(C.techo, .8 + h * .4), vb = q ? Wd - .2 : .2, a = pz.includes(i) ? u0 + hu : u0, b = pz.includes(i + 1) ? u1 - hu : u1, vp = q ? m + hv : m - hv; const f = (x0, x1, s, t) => pa(x0, x1, Math.min(s, t), Math.max(s, t), z, col);
      f(a, b, m, vb); f(u0, a, vp, vb); f(b, u1, vp, vb);
      if (h < .5) { const t = H.pt(u0 + w * (.3 + h * .8), q ? Wd * .72 : Wd * .28); cyl(O.parts, t, z + 5.55, .52, .58, 1, M.tanque, 10); } } }
  for (const j of pz) { if (j * w > H.L - .5) continue; const z = H.z(j * w), a = j * w - hu, b = j * w + hu, v0 = m - hv, v1 = m + hv, F1 = lado(H.pt(a, v0), H.pt(b, v0)), F2 = lado(H.pt(b, v0), H.pt(b, v1)), F3 = lado(H.pt(b, v1), H.pt(a, v1)), F4 = lado(H.pt(a, v1), H.pt(a, v0)); for (const F of [F1, F2, F3, F4]) pano(Be, F, 0, F.L, 0, z + 2.6, z + ZR + .1, C.gris); Be.quad(P(a, v0, z + 2.6), P(b, v0, z + 2.6), P(b, v1, z + 2.6), P(a, v1, z + 2.6), null, C.sombra); }
  /* testeros; donde un lado tiene una casa menos, el escalón */
  const u0 = 0, zA = H.z(0), zB = H.z(H.L); testero(T, lado(H.pt(u0, Wd), H.pt(u0, 0)), zA, H.lad, cr);
  if (H.n[0] === H.n[1]) testero(T, lado(H.pt(H.L, 0), H.pt(H.L, Wd)), zB, H.lad, cr);
  else { const ue = H.n[0] * w; testero(T, lado(H.pt(ue, 0), H.pt(ue, m)), H.z(ue), 0, cr, { plano: 1 }); testero(T, lado(H.pt(H.L, m), H.pt(H.L, Wd)), zB, 0, cr, { plano: 1, base: 1.6 }); testero(T, lado(H.pt(ue, m), H.pt(H.L, m)), zB, 0, cr, { plano: 1, base: 1.6 }); }
}

export function buildColmenares() {
  if (!COLM.listo) return; const t0 = performance.now();
  const O = new Obra('colmenares'), Q = new Obra('colmenares-detalle'), S = O.S, M = materiales(O), L = calcas(), mc = L.mat(.9); TRK.nightMats = (TRK.nightMats || []).concat([mc]);
  const T = { O, M, L, Bl: O.buf(M.lad), Be: O.buf(M.est), Bd: O.buf(mc, false), Bf: O.buf(M.fib) }, Bj = Q.buf(M.reja, false, 1), Bg = Q.buf(M.conce, false, 1), Bm = O.buf(M.mur), Bc = O.buf(M.conc, false), paso = (n, f) => { try { f(); } catch (e) { console.error('colmenares · ' + n, e); } };
  const zs = p => suelo(p[0], p[1]);

  paso('suelos', () => {
    O.losa(PER, null, .02, S.pas, 6, null, 4); O.losa(ASF, null, .1, S.asf, 6, null, 4); for (const P of SEND) O.cinta(P, .72, .12, S.con, 2);
    /* andén de concreto alrededor de las hileras de ladrillo, hacia el parqueadero */
    for (const h of HIL.slice(0, 2)) O.losa([h.S.pt(-.3, -.35), h.S.pt(-.3, 1.5), h.S.pt(h.S.L + .3, 1.5), h.S.pt(h.S.L + .3, -.35)].reverse(), null, .15, S.con, 2, null, 4);
    O.losa(D.cancha.slice().reverse(), null, .11, M.cancha, 0, (() => { const [a, b, c, d] = D.cancha, F = lado(c, d), Wc = Math.hypot(b[0] - c[0], b[1] - c[1]); return { L: 1, W: 1, uv: (x, y) => [((x - c[0]) * F.n[0] + (y - c[1]) * F.n[1]) / Wc - .5, ((x - c[0]) * F.d[0] + (y - c[1]) * F.d[1]) / F.L - .5] }; })(), 5);
    /* fuera de la reja: andén y prado, en rampa hasta la calle */
    const franja = (a, b, v, w0, w1, n, mat, tile, dz) => { const P = [], P2 = []; for (let k = 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), y = lerp(a[1], b[1], k / n); P.push([x + v[0] * w0(k / n), y + v[1] * w0(k / n)]); P2.push([x + v[0] * w1(k / n), y + v[1] * w1(k / n)]); } for (let k = 0; k < n; k++) O.losa([P[k], P[k + 1], P2[k + 1], P2[k]], null, dz, mat, tile, null, 3); };
    const NO = [-.9866, .163], NN = [.148, .989], bS = f => { const x = lerp(CP[0], DS[0], f), y = lerp(CP[1], DS[1], f); return Math.max(1.75, eje(CN, CS, x, y)[1] - 3.62); }, bN = f => { const x = lerp(HN[0], A[0], f), y = lerp(HN[1], A[1], f); return Math.max(1.8, -eje(GA, GB, x, y)[1] - 3.12); };
    franja(CP, DS, NO, () => .1, () => 1.6, 16, S.con, 2, .08); franja(CP, DS, NO, () => 1.6, bS, 16, S.pas, 4, .06); franja(HN, A, NN, () => .1, () => 1.7, 20, S.con, 2, .08); franja(HN, A, NN, () => 1.7, bN, 20, S.pas, 4, .06);
    /* sardinel de las dos calles y el andén de la acera de enfrente, que se va con el genérico */
    const zT = f => { const t = clamp(f, 0, 1); return gz(lerp(CN[0], CS[0], t), lerp(CN[1], CS[1], t)) + 1.4 * t + .05; }, zG = f => gz(lerp(GA[0], GB[0], f), lerp(GA[1], GB[1], f)) + .05;
    for (const [a, b, zf, g, hw, f0, f1] of [[CN, CS, zT, 1, 3.5, .03, .97], [GA, GB, zG, -1, 3, .03, .97]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, pt = (f, o) => [lerp(a[0], b[0], f) + nx * o, lerp(a[1], b[1], f) + ny * o], N = 24;
      for (let k = 0; k < N; k++) { const u = lerp(f0, f1, k / N), v = lerp(f0, f1, (k + 1) / N), zu = zf(u) + .15, zv = zf(v) + .15; Bc.wall(pt(u, g * (hw + .06)), pt(v, g * (hw + .06)), zu, zv, zu - .35, zv - .35, .16, 3, C.gris); if (g < 0) Bc.wall(pt(u, -g * (hw + .98)), pt(v, -g * (hw + .98)), zu, zv, zu - .9, zv - .9, 1.9, 2, C.anden); } }
    /* sardineles del parqueadero */
    for (let k = 0; k < ASF.length; k++) { if (k === 5) continue; const a = ASF[k], b = ASF[(k + 1) % ASF.length]; Bc.wall(a, b, zs(a) + .2, zs(b) + .2, zs(a) - .1, zs(b) - .1, .15, 3, C.gris); }
  });

  paso('hileras', () => { for (const h of HIL) hilera(T, h); });

  paso('reja', () => {
    /* murete de ladrillo con albardilla, barrotes color bronce, postes cada 3 m y concertina; por fuera baja hasta donde llegue el andén */
    const reja = (a, b) => { const F = lado(a, b), n = Math.max(1, Math.round(F.L / 3)); for (let k = 0; k < n; k++) { const s0 = F.L * k / n, s1 = F.L * (k + 1) / n, p = F.pt(s0, 0), q = F.pt(s1, 0), z0 = Math.max(zp(p[0]), zs(F.pt(s0, .6))) + .03, z1 = Math.max(zp(q[0]), zs(F.pt(s1, .6))) + .03;
      Bm.wall(p, q, z0 + .5, z1 + .5, z0 - 1.3, z1 - 1.3, .2, 1, null); Bc.wall(p, q, z0 + .58, z1 + .58, z0 + .5, z1 + .5, .28, 3, C.gris);
      Bj.quad([p[0], p[1], z0 + .55], [q[0], q[1], z1 + .55], [q[0], q[1], z1 + 2.45], [p[0], p[1], z0 + 2.45], [s0, 0, s1, 0, s1, 1, s0, 1]); const o1 = F.pt(s0, .16), o2 = F.pt(s1, .16); Bg.quad([o1[0], o1[1], z0 + 2.35], [o2[0], o2[1], z1 + 2.35], [q[0], q[1], z1 + 2.8], [p[0], p[1], z0 + 2.8], [s0, 0, s1, 0, s1, 1, s0, 1]); box(Q.parts, p, z0 + .5, .07, .07, 2.05, F.d, M.bronce, false); } };
    reja(A, B1); reja(lado(B1, B2).pt(lado(B1, B2).L + 1.5, 0), CP); reja(CP, DS); reja(DS, ES); reja(ES, PER[6]); reja(PER[6], PER[7]); reja(HN, A);
    /* el borde curvo del jardín: murete bajo de concreto */
    for (let k = 7; k < PER.length - 2; k++) Bc.wall(PER[k], PER[k + 1], zp(PER[k][0]) + .45, zp(PER[k + 1][0]) + .45, ZP - 3, ZP - 3, .22, 3, C.gris);
  });

  paso('portería', () => {
    /* caseta ocre de esquinas en chaflán, con el rótulo hacia la calle, la ventana hacia el portón y su techo de teja a ocho aguas */
    const c = D.porteria, z = zs(c) + .06, r = 2.05, n = 8, a0 = Math.PI / 8 + .15, V = R => [...Array(n)].map((_, k) => [c[0] + Math.cos(a0 + k * Math.PI / 4) * R, c[1] + Math.sin(a0 + k * Math.PI / 4) * R]), P = V(r), E = V(r + .85), Bt = O.buf(M.teja), za = z + 4;
    let mejor = [0, -9], vent = [0, -9]; const caras = P.map((p, k) => lado(p, P[(k + 1) % n]));
    caras.forEach((F, k) => { pano(T.Be, F, 0, F.L, 0, z - .8, z + 2.5, C.ocreP); const e = E[k], f = E[(k + 1) % n], l = Math.hypot(e[0] - f[0], e[1] - f[1]) / 2.4; Bt.tri([e[0], e[1], z + 2.42], [f[0], f[1], z + 2.42], [c[0], c[1], za], [0, 0, l, 0, l / 2, 1.35]); beam(O.parts, [e[0], e[1], z + 2.46], [c[0], c[1], za + .04], .14, .1, M.roja, false); const q = F.n[0] * -.94 + F.n[1] * -.34, v = F.n[0] * -.75 + F.n[1] * .66; if (q > mejor[1]) mejor = [k, q]; if (v > vent[1]) vent = [k, v]; });
    calca(T.Bd, L, caras[mejor[0]], 'rot', caras[mejor[0]].L / 2, z + 1.05, .03, .76); calca(T.Bd, L, caras[vent[0]], 'gar', caras[vent[0]].L / 2, z + 1, .03, .85); calca(T.Bd, L, caras[(vent[0] + 7) % n], 'gar', .8, z + 1, .03, .85); calca(T.Bd, L, caras[(vent[0] + 6) % n], 'pu', .8, z, .03);
    /* portón de dos hojas abiertas hacia adentro, machones con farol y puerta peatonal junto a la caseta */
    const F = lado(B1, B2), Bh = Q.buf(M.hoja, true, 1), zg = zs(F.pt(F.L / 2, -.4)) + .06, hoja = (p, d, inv) => { const l = 2.75, q = [p[0] + d[0] * l, p[1] + d[1] * l]; Bh.quad([p[0], p[1], zg], [q[0], q[1], zg], [q[0], q[1], zg + 3], [p[0], p[1], zg + 3], inv ? [1, 0, 0, 0, 0, 1, 1, 1] : [0, 0, 1, 0, 1, 1, 0, 1]); };
    const dentroD = (s, k) => { const x = -F.n[0] * .96 + F.d[0] * k, y = -F.n[1] * .96 + F.d[1] * k, l = Math.hypot(x, y); return [x / l, y / l]; }; hoja(F.pt(.2, 0), dentroD(0, .26)); hoja(F.pt(F.L - .2, 0), dentroD(0, -.26));
    for (const s of [0, F.L]) { const p = F.pt(s, 0); box(O.parts, p, zg - .4, .42, .42, 2.75, F.d, M.ocre); box(O.parts, p, zg + 2.35, .52, .52, .08, F.d, M.bronce, false); box(O.parts, p, zg + 2.43, .12, .12, .16, F.d, M.negro, false); box(O.parts, p, zg + 2.59, .22, .22, .3, F.d, O.M.luz, false); cyl(O.parts, p, zg + 2.89, .2, .03, .16, M.negro, 6, false); }
    { const a = F.pt(F.L + .25, 0), b = F.pt(F.L + 1.45, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]); Bj.quad([a[0], a[1], zg], [b[0], b[1], zg], [b[0], b[1], zg + 2.2], [a[0], a[1], zg + 2.2], [0, 0, l, 0, l, 1, 0, 1]); }
    /* la entrada: asfalto hasta la calle, rayas azules y blancas y el «PARE» de cara a quien sale */
    const Re = (s0, s1, e0, e1) => [F.pt(s0, e0), F.pt(s1, e0), F.pt(s1, e1), F.pt(s0, e1)].reverse(); O.losa(Re(-.1, F.L + 1.7, -1.6, .62), null, .11, S.asf, 6, null, 2);
    const nr = 14, z3 = (s, e) => { const p = F.pt(s, e); return [p[0], p[1], Math.max(zs(p), AVM.TV ? AVM.Pt(52) + .1 : 0) + .05]; }; for (let k = 0; k < nr; k++) O.buf(k & 1 ? M.raya : M.azul, false, 4).quad(z3(F.L * k / nr, .5), z3(F.L * (k + 1) / nr, .5), z3(F.L * (k + 1) / nr, 2.3), z3(F.L * k / nr, 2.3));
    const y3 = (s, e) => { const p = F.pt(s, e); return [p[0], p[1], zs(p) + .14]; }; O.buf(M.pare, false, 5).quad(y3(1.2, -.5), y3(F.L - 1.2, -.5), y3(F.L - 1.2, -2.4), y3(1.2, -2.4), [1, 0, 0, 0, 0, 1, 1, 1]);
  });

  paso('zonas comunes', () => {
    /* kiosco: octógono de teja sobre ocho postes, con piso de concreto y banca corrida */
    const c = D.kiosco, z = zs(c) + .05, V = (R, dz) => [...Array(8)].map((_, k) => [c[0] + Math.cos(k * Math.PI / 4 + .24) * R, c[1] + Math.sin(k * Math.PI / 4 + .24) * R, z + dz]), E = V(4.4, 2.6), P = V(3.6, 0), Bt = O.buf(M.teja); O.losa(V(3.9, 0).map(p => [p[0], p[1]]), null, .12, S.con, 2, null, 4);
    for (let k = 0; k < 8; k++) { const a = E[k], b = E[(k + 1) % 8]; Bt.tri(a, b, [c[0], c[1], z + 4.5], [0, 0, 1.4, 0, .7, 2]); beam(O.parts, a, [c[0], c[1], z + 4.55], .14, .1, M.roja, false); cyl(O.parts, P[k], z, .1, .1, 2.75, O.M.madera, 8); if (k !== 2 && k !== 6) { const q = P[(k + 1) % 8]; beam(Q.parts, [P[k][0], P[k][1], z + .5], [q[0], q[1], z + .5], .35, .08, O.M.madera, false); } }
    /* tablero de baloncesto junto a la última casa */
    const F = lado(D.cancha[2], D.cancha[3]), p = F.pt(F.L - .5, -2.6), zc = zs(p), d = F.d; cyl(O.parts, p, zc, .08, .08, 3.6, M.galv, 8); box(O.parts, [p[0] - d[0] * .5, p[1] - d[1] * .5], zc + 2.8, 1.8, .06, 1.1, F.n, M.carton); beam(O.parts, [p[0], p[1], zc + 3.3], [p[0] - d[0] * .5, p[1] - d[1] * .5, zc + 3.3], .07, .07, M.galv, false);
    { const m = new THREE.Mesh(new THREE.TorusGeometry(.23, .02, 5, 14).rotateX(Math.PI / 2), M.roja); m.position.set(p[0] - d[0] * .8, zc + 3.02, -(p[1] - d[1] * .8)); m.updateMatrix(); m.matrixAutoUpdate = false; Q.parts.add(m); }
    /* matas del antejardín: rojizas y verdes, dos por casa hacia las calles y una hacia los senderos; y el alerito claro de cada puerta de adentro */
    const geo = new THREE.IcosahedronGeometry(1, 1), mata = (q, r, mat) => { const m = new THREE.Mesh(geo, mat); m.position.set(q[0], zs(q) + r * .55, -q[1]); m.scale.set(r, r * .8, r); m.rotation.y = q[0]; m.castShadow = true; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; Q.parts.add(m); };
    for (const h of HIL) [h.S, h.N].forEach((F, q) => { const calleF = h.lad ? q === 1 : h.k === 2 && q === 1; for (let i = 0; i < h.n[q]; i++) { const s = i * h.w; if (calleF) { mata(F.pt(s + 1.5, .85), .5 + hash(s) * .15, M.roja); mata(F.pt(s + 2.4, 1), .3, M.verde); mata(F.pt(s + 5.3, .9), .36, M.verde); } else if (!h.lad) { mata(F.pt(s + 1.2, .5), .32, hash(s + q) < .4 ? M.roja : M.verde); if (q === 0) box(Q.parts, F.pt(s + h.w / 2, .45), h.z(s) + 2.3, 1.3, .9, .06, F.d, M.carton, false); } } });
    /* farolas de los senderos y del parqueadero, y las de brazo de la calle */
    for (const p of [[5180, 5074.6], [5208, 5070.2], [5178, 5053.4], [5206, 5049], [5195, 5028.4], [5172.6, 5030], [5166.8, 5088], [5160.6, 5046]]) Q.farola(p, 3.6);
    for (const t of [.2, .52, .84]) { const x = lerp(CN[0], CS[0], t), y = lerp(CN[1], CS[1], t), p = [x + .983 * 4, y - .18 * 4], z = zs(p); cyl(O.parts, p, z - .2, .1, .06, 8.2, M.galv, 8); beam(O.parts, [p[0], p[1], z + 7.9], [x + .983 * 2, y - .36, z + 8.4], .07, .07, M.galv, false); box(O.parts, [x + .983 * 1.8, y - .32], z + 8.36, .7, .26, .1, [.983, -.18], O.M.luz, false); }
  });

  paso('carros', () => {
    /* bahías en batería a los dos lados del carril, con sus rayas; ocupadas más o menos como en la foto aérea */
    const oc = lado([5157, 5014.45], [5163, 5053.2]), oc2 = lado([5164, 5062.35], [5169.3, 5096.65]), or = lado([5182.7, 5094.75], [5169.9, 5012.65]), Br = O.buf(M.raya, false, 4), mete = (F, ll) => { for (let s = 1.3, k = 0; s < F.L - 1; s += 2.6, k++) { const r = (a, b, e0, e1) => { const v = (x, e) => { const p = F.pt(x, e); return [p[0], p[1], zs(p) + .13]; }; Br.quad(v(a, e0), v(b, e0), v(b, e1), v(a, e1)); }; r(s - 1.35, s - 1.25, .2, 4.7); if (hash(F.a[0] * 1.3 + k * 4.9) < ll) { const h = hash(F.a[1] + k * 8.3), g = h < .7 ? 1 : -1; auto(Q, M, F.pt(s, 2.55), [-F.n[0] * g, -F.n[1] * g], ((h * 97) | 0) % 7, zs(F.pt(s, 2.55)) + .1); COLM.carros++; } } };
    mete(oc, .6); mete(oc2, .55); mete(or, .42);
  });

  const g = new THREE.Group(); g.name = 'colmenares'; const a = O.fin(), b = Q.fin(); b.traverse(o => { if (o.isMesh) o.userData.lejos = 700; }); g.add(a, b); g.updateMatrixWorld(true); g.matrixWorldAutoUpdate = false; G.scene.add(g);
  COLM.group = g; COLM.tri = O.tri + Q.tri; COLM.ready = true; COLM.ms = Math.round(performance.now() - t0);
}
