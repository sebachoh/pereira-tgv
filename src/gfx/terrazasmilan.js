/* Conjunto Residencial Terrazas de Milán (diagonal 25F con transversal 21, Dosquebradas): 24 casas de dos pisos y terraza con un tercer piso retirado, en tres
   hileras, con la portería y el portón en la esquina. Antes eran tres bloques genéricos de milan.js y una portada inventada en avmilan.js.

   De dónde sale cada cosa:
   · las plantas de las hileras, la portería y el cuarto de basuras, de OpenStreetMap (milandata.js);
   · la fachada (cajón de piedra beis con ventana cuadriculada, balcón blanco hundido, terraza con baranda y tapias en rampa), las culatas de remate escalonado con el
     disco y los tres cuadritos, la reja sobre murete de ladrillo, el portón, el aviso, la caseta de teja, los setos y las palmas, de Street View (abril de 2024) y de
     una foto de la entrada (2020); hacia dónde mira cada hilera, los patios y las cubiertas, de la foto aérea.
   Medido sobre las vistas: ocho casas por hilera, a unos 4,5 m cada una; entrepisos de 2,5 m.
   Aproximado: el costado de atrás de las casas y la callecita del medio no se ven desde la calle; la numeración sigue la de las casas 3 a 6, que sí se leen, y lo demás
   (terrazas cubiertas, cortinas, matas, carros) se reparte al azar. El suelo sube 1,2 % al sur porque el relieve del juego deja más alto a Coomnes. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { Buf, drape } from './victoria.js';
import { Mascara, rnd, dentro, dlinea, techos } from './bloques.js';
import { arbol } from './arboles.js';
import { caja, barra, tubo, rgb } from './calle.js';
import { poner } from './carros.js';
import { AVM } from './avmilan.js';

export const TERM_IDS = new Set([1550519858, 1550519860, 1552131725, 1550519861, 1550519859]);   /* sus plantas en milandata.js: milan.js no las levanta */
export const TEMI = { ready: false, listo: false, group: null, casas: 0, tri: 0 };
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };
const FM = (a, b) => { const [tx, ty, L] = dir(a, b); return { a, tx, ty, nx: ty, ny: -tx, L }; }, en = (f, u, o, z) => [f.a[0] + f.tx * u + f.nx * o, f.a[1] + f.ty * u + f.ny * o, z];

/* ───────── trazado ───────── */
/* hileras: frente de punta a punta (la fachada queda a la derecha del avance), fondo, si el cajón de piedra va al final o al principio de cada casa y primer número */
const HILERAS = [{ p: [5109.9, 5057.4], q: [5115.7, 5092.9], D: 9.4, sur: 1, n0: 1, patio: .95 }, { p: [5093.5, 5096.5], q: [5087.8, 5061], D: 10.8, sur: 0, n0: 9, patio: .95 }, { p: [5079.9, 5061.9], q: [5085.6, 5097.7], D: 10.5, sur: 1, n0: 17, patio: 3 }];
const NC = 8;
/* tapia del oriente (transversal 21), del costado de la caseta a la reja de Coomnes, y la del occidente */
const TO = [[5126.4, 5094.6], [5119.6, 5053.7]], TW = [[5066.4, 5062.1], [5071.6, 5108.6]];
const S0 = 448.5, SG0 = 495.4, SG1 = 500.7, SC0 = 502.1, SC1 = 505.6, OG = 4.6;   /* abscisas de la avenida: arranque de la reja, portón y caseta; desvío del portón */
const oR = s => -lerp(6.2, OG, sm((s - 480) / 12)), pA = (s, o) => { const A = AVM.AV; return A.pt(s, A.col(s, 2) + o); };
const zLote = (x, y) => AVM.Pz(clamp(498 - (5121 - x) * 1.01, 432, 502)) + .1 + .012 * clamp((5102 - y) * .988 + (5120 - x) * .157, 0, 48);
let LOTE = null; const lote = () => { if (LOTE) return LOTE; const P = []; for (let s = S0; s < SG1; s += 5) P.push(pA(s, oR(s))); P.push(pA(SG1, -OG), pA(SC0, -OG - 1), pA(SC1, -OG - 1), TO[0], TO[1], TW[0]); return (LOTE = P.reverse()); };

export function padTerrazasMilan() {
  if (!AVM.AV) return; const P = lote();
  const top = (x, y, z) => { const d = dentro(x, y, P) ? 0 : dlinea(x, y, P, true); return d > 5 ? z : lerp(zLote(x, y), z, sm(d / 5)); };
  (W.pads = W.pads || []).push({ x0: 5058, y0: 5048, x1: 5134, y1: 5116, top, cut: (x, y, z) => (dentro(x, y, P) ? Math.min(z, zLote(x, y) - .3) : top(x, y, z)), calles: true });
}
export function prepTerrazasMilan() {
  if (!AVM.listo) return; const m = new Mascara(5055, 5045, 5140, 5118, 2); m.poli(lote(), 2); m.poli([[5061, 5111], [5072, 5109], [5066, 5062], [5055, 5063]], 1); m.aplica(); siembra(); TEMI.listo = true;
}
/* jardines: dos setos de duranta a los lados del andén, ixoras rojas al pie de la reja, carboneros junto al sardinel y palmas manila adentro */
function siembra() {
  const R = rnd(925), pon = (p, h, e, dz) => arbol(p[0], p[1], h, e, { z: gz(p[0], p[1]) + (dz === undefined ? .05 : dz) });
  for (let s = S0 - 2; s < SG0 - 1; s += .78) { pon(pA(s, -2.15), .72 + R() * .08, 'duranta', .2); pon(pA(s, -4.75), .72 + R() * .08, 'duranta', .2); if (R() < .85) pon(pA(s + .3, oR(s) + .55), .62 + R() * .25, R() < .7 ? 'flor' : 'mata', .2); }
  for (let s = SG1 + 1; s < SC1 + 2; s += .95) pon(pA(s, -2.15), .7, 'duranta', .2);
  for (const o of [-2.6, -3.2, -3.9, -4.5]) pon(pA(SG0 - 1, o), .7, 'duranta', .2);
  for (const [s, h] of [[449, 5], [458, 5.6], [468.5, 4.4]]) pon(pA(s, -1.2), h, 'acacia', .2);
  for (const [s, h] of [[463, 5], [475, 5.4], [487, 5.8]]) pon(pA(s, oR(s) - .9), h, 'manila');
  /* prado de la transversal 21: árboles de hoja fina, palmas y una manila pequeña al pie del murete */
  const w = FM(TO[0], TO[1]), q = (u, o) => en(w, u, -o, 0);
  for (const [u, o, h, e] of [[4, 4, 6, 'acacia'], [10.5, 5, 5.2, 'acacia'], [17, 4.2, 5.6, 'acacia'], [30.5, 4.5, 6.2, 'acacia'], [37, 3.6, 5.4, 'acacia'], [24.6, 1.6, 5.6, 'plumosa'], [25.8, 1.2, 4.8, 'plumosa'], [19.8, 1.3, 1.9, 'robelini'], [14, 1.4, 5, 'areca'], [33.5, 1.2, 4.6, 'areca'], [39, 1.6, 4, 'areca']]) pon(q(u, o), h, e);
  /* dentro: franja verde contra Coomnes y materas de las casas; en el lote vacío, rastrojo */
  for (let k = 0; k < 13; k++) { const t = (k + .5) / 13, p = [lerp(5068, 5118.6, t), lerp(5062.6, 5054.8, t)]; pon(p, .8 + R() * 1.6, ['arbusto', 'matorral', 'duranta', 'mata'][(R() * 4) | 0]); }
  for (let k = 0; k < 16; k++) pon([5061.5 + R() * 5 - k * .3, 5106 - k * 2.7], 1 + R() * 1.8, R() < .6 ? 'matorral' : 'arbusto');
}

/* ───────── los dibujos: ventanas, puertas, avisos y números, en metros sobre un solo lienzo ───────── */
const A = 1024, PX = 100;
const Z = { v0: [4, 4, 140, 155], v1: [152, 4, 140, 155], v2: [300, 4, 140, 155], pb: [448, 4, 160, 212], pn: [616, 4, 160, 212], pu: [784, 4, 100, 215], vc: [892, 4, 60, 80], va: [892, 92, 110, 130], ro: [4, 168, 110, 110], ci: [122, 168, 110, 110], let: [4, 290, 520, 220], avi: [532, 290, 260, 160], num: [4, 520, 1000, 180] };
function atlas() {
  const cv = document.createElement('canvas'), ce = document.createElement('canvas'); cv.width = cv.height = A; ce.width = ce.height = A / 2; const c = cv.getContext('2d'), e = ce.getContext('2d'), R = rnd(31); c.fillStyle = '#f1efe9'; c.fillRect(0, 0, A, A); e.fillStyle = '#000'; e.fillRect(0, 0, A / 2, A / 2); e.scale(.5, .5);
  const f = (x, y, w, h, col, lz) => { c.fillStyle = col; c.fillRect(x, y, w, h); if (lz) { e.fillStyle = lz; e.fillRect(x, y, w, h); } }, LZ = '#ffd998';
  /* hojas de vidrio con marco y cuadrícula blancos: nx × ny cuadros por hoja; abre: qué hoja está corrida y deja ver el cuarto */
  const hoja = ([X, Y, w, h], n, nx, ny, abre, tela, lz) => { f(X, Y, w, h, '#fbfaf6'); const b = 6, g = (w - b * 2) / n; for (let k = 0; k < n; k++) { const x = X + b + g * k, osc = k === abre; f(x + 3, Y + b, g - 6, h - b * 2, osc ? '#1f262b' : '#74868f', lz); if (!osc) { c.fillStyle = tela; for (let q = 0; q < g - 8; q += 7) c.fillRect(x + 4 + q, Y + b, 4, h - b * 2); } c.fillStyle = 'rgba(205,225,236,.2)'; c.fillRect(x + 4, Y + b, g * .35, h * .45);
      c.fillStyle = '#fbfaf6'; e.fillStyle = '#33281a'; for (let i = 1; i < nx; i++) { c.fillRect(x + g * i / nx - 1.5, Y + b, 3, h - b * 2); if (lz) e.fillRect(x + g * i / nx - 1.5, Y + b, 3, h - b * 2); } for (let i = 1; i < ny; i++) { c.fillRect(x, Y + b + (h - b * 2) * i / ny - 1.5, g, 3); if (lz) e.fillRect(x, Y + b + (h - b * 2) * i / ny - 1.5, g, 3); } } };
  hoja(Z.v0, 2, 2, 4, 1, 'rgba(236,232,222,.75)', LZ); hoja(Z.v1, 2, 2, 4, -1, 'rgba(225,233,236,.85)'); hoja(Z.v2, 2, 2, 4, 0, 'rgba(206,196,178,.7)', '#ffe9c4');
  hoja(Z.pb, 2, 2, 5, 1, 'rgba(238,236,230,.8)', LZ); hoja(Z.pn, 2, 1, 1, 0, 'rgba(238,236,230,.85)'); hoja(Z.vc, 1, 1, 1, 0, '#000', '#ffeccb'); hoja(Z.va, 2, 1, 2, -1, 'rgba(228,226,216,.8)', LZ);
  { const [X, Y, w, h] = Z.pu; f(X, Y, w, h, '#e6e2d8'); f(X + 6, Y + 6, w - 12, h - 6, '#7a4324'); for (let k = 0; k < 40; k++) f(X + 8 + R() * (w - 18), Y + 8 + R() * 150, 1, 30 + R() * 30, R() < .5 ? 'rgba(50,22,8,.3)' : 'rgba(210,140,80,.18)'); for (const y of [16, 82, 148]) { c.strokeStyle = 'rgba(40,18,8,.6)'; c.lineWidth = 2; c.strokeRect(X + 17, Y + y, w - 34, 54); } f(X + w - 20, Y + 112, 6, 14, '#d5c08a'); }
  /* ventana redonda en cruz, sobre la piedra; y disco blanco de las culatas */
  { const [X, Y, w, h] = Z.ro; f(X, Y, w, h, '#cdb083'); for (let y = 0; y < h; y += 28) f(X, Y + y, w, 1.5, 'rgba(110,84,50,.35)'); const o = (r, col, k) => { (k || c).fillStyle = col; (k || c).beginPath(); (k || c).arc(X + w / 2, Y + h / 2, r, 0, 6.2832); (k || c).fill(); }; o(48, '#f8f6ef'); o(41, '#4b5a62'); o(41, LZ, e); for (const d of [-14, 14]) { f(X + w / 2 + d - 2, Y + 14, 4, h - 28, '#f8f6ef'); f(X + 14, Y + h / 2 + d - 2, w - 28, 4, '#f8f6ef'); } }
  { const [X, Y, w, h] = Z.let; f(X, Y, w, h, '#cdb68e'); for (let k = 0; k < 500; k++) f(X + R() * w, Y + R() * h, 4 + R() * 14, 2 + R() * 3, R() < .5 ? 'rgba(120,92,54,.12)' : 'rgba(255,240,210,.14)'); f(X + 44, Y + 34, w - 88, h - 62, '#e9e6dc'); c.fillStyle = '#26241f'; c.textAlign = 'center'; c.textBaseline = 'middle'; e.textAlign = 'center'; e.textBaseline = 'middle'; for (const [t, y, s] of [['CONJUNTO RESIDENCIAL', 78, 48], ['TERRAZAS DE MILÁN', 142, 60]]) { c.font = `900 ${s}px Impact,"Arial Narrow",Arial,sans-serif`; c.fillText(t, X + w / 2, Y + y, w - 116); } e.fillStyle = 'rgba(255,240,210,.32)'; e.fillRect(X + 44, Y + 34, w - 88, h - 62); }
  { const [X, Y, w, h] = Z.avi; f(X, Y, w, h, '#f0bb16'); c.strokeStyle = '#17181a'; c.lineWidth = 4; c.strokeRect(X + 6, Y + 6, w - 12, h - 12); c.fillStyle = '#17181a'; c.textAlign = 'center'; for (const [t, y] of [['DISMINUYA LA VELOCIDAD', 42], ['NIÑOS EN LA VÍA', 84], ['PUEDEN SER SUS HIJOS', 126]]) { c.font = '800 25px Arial,sans-serif'; c.fillText(t, X + w / 2, Y + y, w - 26); } }
  { const [X, Y] = Z.num; c.font = '700 40px Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4c4943'; for (let k = 0; k < 24; k++) c.fillText(String(k + 1), X + (k % 12) * 80 + 40, Y + ((k / 12) | 0) * 80 + 42); }
  const T = [cv, ce].map(q => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }); return T;
}
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function materiales() {
  const DS = THREE.DoubleSide, R = rnd(58), M = {}, [t, u] = atlas(), std = o => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .88, side: DS }, o)), sue = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const mancha = (c, w, h, n, cols, a, b) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, a + R() * a, b + R() * b); } };
  M.dib = std({ map: t, emissive: 0xffffff, emissiveMap: u, emissiveIntensity: 0 }); M.dib.userData.night = .95; M.luz = std({ emissive: 0xffe2ac, emissiveIntensity: 0 }); M.luz.userData.night = 4; TRK.nightMats = (TRK.nightMats || []).concat([M.dib, M.luz]);
  M.obj = std({ roughness: .8 });
  /* piedra beis en hiladas de 28 cm; ladrillo a la vista del murete */
  M.pie = std({ map: rep(tex(256, 256, (c, w, h) => { const C = ['#d2b688', '#cbad7d', '#d8be93', '#c6a777', '#d5ba8c']; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const x = (i + (j % 3) * .33) * 64, y = j * 32; c.fillStyle = C[(R() * 5) | 0]; c.fillRect(x, y, 64, 32); c.fillStyle = 'rgba(104,78,44,.38)'; c.fillRect(x, y, 64, 1.5); c.fillRect(x, y, 1.5, 32); } mancha(c, w, h, 900, ['rgba(120,90,50,.1)', 'rgba(255,238,205,.12)'], 4, 1.5); })) });
  M.lad = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#a99a88'; c.fillRect(0, 0, w, h); for (let j = 0; j < 10; j++) for (let i = -1; i < 5; i++) { c.fillStyle = ['#b4582f', '#a94f2a', '#bd6236', '#b05530', '#a24a28'][(R() * 5) | 0]; c.fillRect((i + (j & 1) * .5) * 64 + 2, j * 25.6 + 2, 60, 22); } mancha(c, w, h, 700, ['rgba(60,25,12,.14)', 'rgba(255,200,160,.1)'], 3, 2); })) });
  M.con = std(Object.assign({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#a7a294'; c.fillRect(0, 0, w, h); mancha(c, w, h, 5000, ['rgba(60,58,50,.12)', 'rgba(232,226,208,.14)', 'rgba(110,104,90,.14)'], 1.5, 1.5); c.fillStyle = 'rgba(58,55,48,.5)'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); })) }, sue));
  M.pasto = std(Object.assign({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5f8439'; c.fillRect(0, 0, w, h); mancha(c, w, h, 9000, ['rgba(40,70,22,.35)', 'rgba(140,170,80,.28)', 'rgba(150,130,80,.12)'], 1.2, 1.4); })) }, sue));
  M.reja = std({ map: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#17181a'; for (let x = 4; x < w; x += 16) c.fillRect(x, 0, 5, h); c.fillRect(0, 10, w, 6); c.fillRect(0, h - 14, w, 7); })), alphaTest: .4, roughness: .6 });
  M.fib = techos().fib.clone(); M.fib.vertexColors = true; M.teja = techos().teja.clone(); M.teja.vertexColors = true;
  M.pint = std(Object.assign({}, sue, { polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); return M;
}

/* ───────── la obra ───────── */
const LEJOS = { reja: 500, pint: 500, luz: 1400, dib: 1600 };
export function buildTerrazasMilan() {
  if (!TEMI.listo || TEMI.ready) return;
  const M = materiales(), BB = new Map(), g = new THREE.Group(), R = rnd(2024), b = k => BB.get(k) || BB.set(k, new Buf()).get(k), O = b('obj'), D = b('dib'), P = b('pie'), L = b('lad'); g.name = 'terrazas-de-milan';
  const BLA = rgb('#e8e5dc'), BL2 = rgb('#e2dfd6'), BEI = rgb('#c9a877'), GRI = rgb('#8f8d86'), NEG = rgb('#1b1c1e'), MET = rgb('#e9eaea'), AMA = rgb('#dca51c'), TIN = [[1.05, 1, .95], [.92, .88, .84], [.98, .96, .94]];
  const zuv = (k, i) => { let [X, Y, w, h] = Z[k]; if (k === 'num') { X += (i % 12) * 80; Y += ((i / 12) | 0) * 80; w = h = 80; } const u0 = (X + 1) / A, u1 = (X + w - 1) / A, v0 = 1 - (Y + h - 1) / A, v1 = 1 - (Y + 1) / A; return [u0, v0, u1, v0, u1, v1, u0, v1]; };
  const dib = (f, k, u0, u1, o, z0, z1, i) => D.quad(en(f, u0, o, z0), en(f, u1, o, z0), en(f, u1, o, z1), en(f, u0, o, z1), zuv(k, i), null);
  /* cajón con textura en metros (piedra o ladrillo) */
  const cajon = (B, f, u0, u1, o0, o1, z0, z1, s) => { const c = (a, d, l) => B.quad([...a, z0], [...d, z0], [...d, z1], [...a, z1], [0, z0 / s, l / s, z0 / s, l / s, z1 / s, 0, z1 / s], null), q = (u, o) => en(f, u, o, 0).slice(0, 2); c(q(u0, o1), q(u1, o1), u1 - u0); c(q(u1, o0), q(u0, o0), u1 - u0); c(q(u0, o0), q(u0, o1), o1 - o0); c(q(u1, o1), q(u1, o0), o1 - o0); B.quad([...q(u0, o1), z1], [...q(u1, o1), z1], [...q(u1, o0), z1], [...q(u0, o0), z1], [0, 0, (u1 - u0) / s, 0, (u1 - u0) / s, (o1 - o0) / s, 0, (o1 - o0) / s], null); };
  /* baranda blanca de tubo por una línea a cota z */
  const baranda = (pts, z, h) => { for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]], l = dir(p, q)[2], n = Math.max(1, Math.round(l / .95)); for (const v of [.3, .55, .78, 1]) barra(O, [p[0], p[1], z + h * v], [q[0], q[1], z + h * v], v === 1 ? .032 : .018, MET); for (let k = i ? 1 : 0; k <= n; k++) { const x = lerp(p[0], q[0], k / n), y = lerp(p[1], q[1], k / n); barra(O, [x, y, z], [x, y, z + h], .025, MET); } } };
  const teja = (B, a, c, d, e, col, s) => { const l = dir(a, c)[2] / s, h = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]) / s; B.quad(a, c, d, e, [0, 0, l, 0, l, h, 0, h], col); };
  const disco = (f, o, zc, r, u) => { for (let k = 0; k < 20; k++) { const a = k / 20 * 6.2832, c = (k + 1) / 20 * 6.2832; O.tri(en(f, u, o, zc), en(f, u, o + Math.cos(a) * r, zc + Math.sin(a) * r), en(f, u, o + Math.cos(c) * r, zc + Math.sin(c) * r), null, BLA); } };

  /* ── las tres hileras ── */
  const H1 = 2.5, H2 = 2.85, H3 = 5.35, H4 = 7.9, XB = 1.85, OT = -2.9;   /* cielo del primero, piso del segundo, terraza y alero; ancho del balcón; línea del tercer piso */
  HILERAS.forEach((h, hi) => {
    const f = FM(h.p, h.q), w = f.L / NC, De = -h.D, zc = (u, o) => { const p = en(f, u, o, 0); return zLote(p[0], p[1]) + .16; };
    for (let i = 0; i < NC; i++) {
      const z = zc((i + .5) * w, De / 2), X = (a, c) => (h.sur ? [i * w + a, i * w + c] : [(i + 1) * w - c, (i + 1) * w - a]), C = (B, a, c, o0, o1, z0, z1, col) => { const [u0, u1] = X(a, c); caja(B, f, u0, u1, o0, o1, z + z0, z + z1, col); }, Q = (k, a, c, o, z0, z1, n) => { const [u0, u1] = X(a, c); dib(f, k, u0, u1, o, z + z0, z + z1, n); }, num = h.sur ? h.n0 + i : h.n0 + NC - 1 - i, v = (R() * 3) | 0;
      /* zócalo, primer piso: medianeras, muro con ventana bajo el balcón y porche con la puerta */
      C(O, 0, w, De, .25, -.9, .02, BL2); C(O, 0, .14, De, -.05, 0, H1, BLA); C(O, w - .14, w, De, -.05, 0, H1, BLA); C(O, .14, XB, De, -.75, 0, H1, BLA); C(O, XB, w - .14, De, -3, 0, H1, BLA); C(O, XB - .1, XB + .16, -.3, -.02, 0, H1, BLA);
      Q('v' + v, .36, XB - .24, -.73, .8, 2.2); Q('pu', XB + .16, XB + 1.06, -2.98, .02, 2.12); Q('v' + ((v + 1) % 3), XB + 1.24, w - .24, -2.98, .85, 2.1); Q('num', XB - .24, XB + .1, -.005, 2.08, 2.42, num - 1);
      /* faja beis del entrepiso, cajón de piedra y balcón blanco hundido */
      C(O, 0, w, De, .22, H1, H2, BEI); { const [u0, u1] = X(XB, w); cajon(P, f, u0, u1, OT, 0, z + H2, z + H3, 2.24); } Q('v' + ((v + 2) % 3), XB + .62, XB + 2.0, .02, 3.55, 5.05); C(O, XB + .55, XB + 2.07, 0, .07, 3.45, 3.55, BLA);
      C(O, 0, XB, OT, -1.25, H2, H3, BLA); Q(R() < .6 ? 'pn' : 'pb', .62, XB - .12, -1.23, H2 + .02, H2 + 2.12); Q('vc', .12, .5, -1.23, 4.3, 4.72); C(O, 0, .1, -1.25, 0, H2, H3, BLA); { const [u0, u1] = X(.06, XB); baranda([en(f, u0, .12, 0), en(f, u1, .12, 0)], z + H2, .92); }
      /* terraza: antepecho blanco sobre el balcón, baranda sobre la piedra y tapia en rampa con el vecino */
      C(O, 0, XB, OT, .06, H3 - .12, H3 + .06, BL2); C(O, 0, XB + .04, -.1, .08, H3 - .15, H3 + 1, BLA); C(O, 0, XB + .06, -.13, .11, H3 + 1, H3 + 1.07, BL2); C(O, XB, w, -.16, .05, H3, H3 + .14, BL2); { const [u0, u1] = X(XB, w - .05); baranda([en(f, u0, -.06, 0), en(f, u1, -.06, 0)], z + H3 + .14, .84); }
      for (const u of i ? [i * w] : [.07, f.L - .07]) { const a = (o, y, s) => en(f, u + s * .07, o, z + y); for (const s of [-1, 1]) O.quad(a(0, H3 - .1, s), a(OT, H3 - .1, s), a(OT, H3 + 2.45, s), a(0, H3 + 1.02, s), null, BLA); O.quad(a(.05, H3 + 1.02, -1.5), a(.05, H3 + 1.02, 1.5), a(OT, H3 + 2.5, 1.5), a(OT, H3 + 2.5, -1.5), null, GRI); O.quad(a(0, H3 - .1, -1), a(0, H3 - .1, 1), a(0, H3 + 1.02, 1), a(0, H3 + 1.02, -1), null, BLA); }
      /* tercer piso retirado */
      Q('pb', .3, 1.9, OT + .02, H3 + .06, H3 + 2.1); if (R() < .5) { const [u0, u1] = X(XB + .35, w - .1), q = (u, y) => en(f, u, OT + .015, z + y); P.quad(q(u0, H3), q(u1, H3), q(u1, H4), q(u0, H4), [0, 0, (u1 - u0) / 2.24, 0, (u1 - u0) / 2.24, 1.14, 0, 1.14], null); Q('ro', XB + .8, XB + 1.9, OT + .03, H3 + .85, H3 + 1.95); } else Q('v0', XB + .7, XB + 1.95, OT + .02, H3 + .8, H3 + 2.05);
      const punta = h.sur ? i === NC - 1 : i === 0;
      if ((hi === 0 && punta) || R() < .3) { const [u0, u1] = X(punta ? .1 : XB - .1, w - (punta ? -.5 : .1)); if (punta) caja(O, f, Math.min(u0, u1), Math.max(u0, u1), OT, -.5, z + H3 + 2.1, z + H3 + 2.28, BLA); else teja(b('fib'), en(f, u0, -.35, z + H3 + 1.95), en(f, u1, -.35, z + H3 + 1.95), en(f, u1, OT, z + H3 + 2.42), en(f, u0, OT, z + H3 + 2.42), [1.3, 1.3, 1.3], 3); for (const u of [u0 + .1, u1 - .1]) { const p = en(f, clamp(u, .1, f.L - .1), -.45, 0); barra(O, [p[0], p[1], z + H3], [p[0], p[1], z + H3 + 2.1], .035, NEG); } }
      if (R() < .55) { const [u0] = X(XB + .5, w), p = en(f, u0, -.9, 0); tubo(O, p[0], p[1], z + H3 + .02, z + H3 + .4, .16, .22, rgb('#a4563a'), 8); arbol(p[0], p[1], .7 + R() * .4, 'mata', { z: z + H3 + .35 }); }
      for (const x of [XB + .5, w - .5]) if (R() < .4) { const [u0] = X(x, w), p = en(f, u0, -.45, 0); tubo(O, p[0], p[1], z, z + .34, .14, .2, rgb(R() < .5 ? '#a4563a' : '#d8d4c8'), 8); arbol(p[0], p[1], .55 + R() * .4, 'mata', { z: z + .3 }); }
      /* atrás: ventanas del segundo y el tercero, aire acondicionado y tejadillo del patio */
      { const at = (k, a, c, z0, z1) => { const [u0, u1] = X(a, c); D.quad(en(f, u1, De - .02, z + z0), en(f, u0, De - .02, z + z0), en(f, u0, De - .02, z + z1), en(f, u1, De - .02, z + z1), zuv(k), null); }; at('va', .5, 1.45, 3.6, 4.75); at('va', 2.7, 3.6, 3.6, 4.75); at('va', .5, 1.45, 6.1, 7.2); at('vc', 2.9, 3.35, 6.4, 7); at('pn', 1.6, 2.9, .02, 2.1); if (R() < .4) C(O, 1.75, 2.5, De - .32, De, 3.7, 4.2, BL2);
        const [u0, u1] = X(0, w), pt = h.patio, za = z + 2.75, zb = z + (pt > 2 ? 2.3 : 2.62); if (pt > 2) { caja(O, f, u0, u1, De - pt - .14, De - pt, z - 1.2, z + 2.25, BLA); caja(O, f, h.sur ? u0 : u1 - .12, h.sur ? u0 + .12 : u1, De - pt, De, z - .4, z + 2.3, BLA); } if (pt < 2 || R() < .72) teja(b('fib'), en(f, u1, De - pt - (pt > 2 ? .2 : 0), zb), en(f, u0, De - pt - (pt > 2 ? .2 : 0), zb), en(f, u0, De, za), en(f, u1, De, za), R() < .5 ? [1.9, 1.95, 2] : [1.35, 1.35, 1.35], 3); }
      TEMI.casas++;
    }
    /* cuerpo de los pisos altos por tramos (la hilera baja con el suelo), balcones de las puntas y cubierta */
    const zA = zc(0, De / 2), zB = zc(f.L, De / 2), zt = Math.max(zA, zB), zb = Math.min(zA, zB), e = 1.2, on = OT - 1.65;
    caja(O, f, e, f.L - e, De, OT, zb + H2, zt + H3, BLA); caja(O, f, 0, e, De, on, zb + H2, zt + H3, BLA); caja(O, f, f.L - e, f.L, De, on, zb + H2, zt + H3, BLA); caja(O, f, 0, f.L, De, OT, zt + H3 - .1, zt + H4, BLA);
    const or = De * .62, zr = zt + 8.72, t1 = TIN[hi]; teja(b('fib'), en(f, .1, OT + .4, zt + H4 - .06), en(f, f.L - .1, OT + .4, zt + H4 - .06), en(f, f.L - .1, or, zr), en(f, .1, or, zr), t1, 3); teja(b('fib'), en(f, f.L - .1, De - .4, zt + H4 - .16), en(f, .1, De - .4, zt + H4 - .16), en(f, .1, or, zr), en(f, f.L - .1, or, zr), t1, 3); caja(O, f, 0, f.L, OT + .34, OT + .42, zt + H4 - .22, zt + H4 - .02, BL2);
    for (const s of [0, 1]) { const u = s ? f.L : 0, k = s ? 1 : -1, z = s ? zB : zA, c = (a, d, o0, o1, z0, z1, col) => caja(O, f, Math.min(u + k * a, u + k * d), Math.max(u + k * a, u + k * d), o0, o1, z0, z1, col), piedra = h.sur ? s === 1 : s === 0;
      /* remate escalonado, fajas beis y los tres cuadritos */
      c(-.16, .03, De, De * .8, zt + H4 - .3, zt + 8.35, BLA); c(-.16, .03, De * .8, De * .42, zt + H4 - .3, zt + 8.85, BLA); c(-.16, .03, De * .42, OT, zt + H4 - .3, zt + 8.35, BLA); c(-.2, .08, De - .04, De * .8, zt + 8.35, zt + 8.42, GRI); c(-.2, .08, De * .8 - .04, De * .42 + .04, zt + 8.85, zt + 8.92, GRI); c(-.2, .08, De * .42, OT + .05, zt + 8.35, zt + 8.42, GRI);
      c(0, .06, De, OT, z + H3 + .02, z + H3 + .2, BEI); c(0, .06, De, OT, zt + H4 - .22, zt + H4 - .05, BEI); for (const t of [.88, .64, .4]) c(0, .05, De * t - .16, De * t + .16, z + 6.45, z + 6.77, BEI);
      /* primer piso de la culata: faja, ventanas; balcón hundido con su puerta; disco sobre la piedra */
      c(0, .22, De, .22, z + H1, z + H2, BEI); { const F = s ? FM(en(f, f.L, 0, 0), en(f, f.L, De, 0)) : FM(en(f, 0, De, 0), en(f, 0, 0, 0)), pos = o => (s ? -o : o - De), vn = (kk, o0, o1, d, z0, z1) => { const a = pos(o0), q = pos(o1); dib(F, kk, Math.min(a, q), Math.max(a, q), d, z + z0, z + z1); };
        vn('v1', -1.2, -2.7, .025, .75, 2.2); vn('v2', -4.6, -6.1, .025, .75, 2.2); vn('pb', OT - .05, on + .05, -e + .02, H2 + .02, H2 + 2.12); baranda([en(F, pos(OT), .1, 0), en(F, pos(on), .1, 0)], z + H2, .92); if (hi !== 2) vn('vc', De + 1.9, De + 1.3, .03, 3.7, 4.5); caja(O, F, Math.min(pos(OT), pos(on)), Math.max(pos(OT), pos(on)), -e, .1, z + H2 - .02, z + H2 + .03, BL2); }
      if (piedra) disco(f, -1.45, z + 4.15, .58, u + k * .03);
      else { const p0 = en(f, u + k * .0, 0, 0); barra(O, [p0[0], p0[1], z + H2], [p0[0], p0[1], z + H3], .05, BLA); }
      if (h.patio < 2) { if (hi === 0) c(-.12, .02, De - 1.95, De, z - .6, z + 2.62, BLA); }
      else c(-.12, .02, De - h.patio - .1, De, z - .8, z + 2.35, BLA); }
  });

  /* ── suelo: losas de concreto, andén de las casas, franja verde contra Coomnes y raya amarilla ── */
  const u3 = (x, y) => [(x * .988 - y * .157) / 3, (x * .157 + y * .988) / 3], u4 = (x, y) => [x / 4, y / 4];
  drape(b('con'), lote(), [], .07, u3, 4); drape(b('pasto'), [[5067, 5062.7], [5119.4, 5054.4], [5119.6, 5055.4], [5107, 5057.4], [5067.2, 5063.8]], [], .12, u4, 4);
  const raya = (a, c, an, dz) => { const [dx, dy, l] = dir(a, c), n = Math.ceil(l / 3); for (let k = 0; k < n; k++) { const p = [a[0] + dx * l * k / n, a[1] + dy * l * k / n], q = [a[0] + dx * l * (k + 1) / n, a[1] + dy * l * (k + 1) / n], o = an / 2, P4 = (r, s) => { const x = r[0] - dy * o * s, y = r[1] + dx * o * s; return [x, y, gz(x, y) + dz]; }; b('pint').quad(P4(p, -1), P4(q, -1), P4(q, 1), P4(p, 1), null, AMA); } };
  { const f = FM([5116.9, 5097], [5111.4, 5059]); for (let u = 0; u < f.L - 1.6; u += 3.4) raya(en(f, u, -2.6, 0), en(f, u + 1.7, -2.6, 0), .13, .1); }
  for (let s = 0; s < 4; s++) { const p = pA(498, -.8 - s * 2.1), q = pA(498, -2.1 - s * 2.1); raya(p, q, .13, .13); }
  for (const x of [5117.4, 5091.6]) { const a = [x, 5100.4], f = FM(a, [a[0] - 12, a[1] + 1.85]); for (let u = 0; u < 12; u += 3.4) raya(en(f, u, 0, 0), en(f, u + 1.7, 0, 0), .13, .1); }

  /* ── cerramiento: murete de ladrillo con tapa gris y reja negra ── */
  const reja = (a, c, za, zc, h) => { const [dx, dy, l] = dir(a, c), n = Math.max(1, Math.round(l / 2.5)); for (let k = 0; k < n; k++) { const p = t => [a[0] + dx * l * t, a[1] + dy * l * t, lerp(za, zc, t)], p0 = p(k / n), p1 = p((k + 1) / n), w = l / n / 1.05; b('reja').quad(p0, p1, [p1[0], p1[1], p1[2] + h], [p0[0], p0[1], p0[2] + h], [0, 0, w, 0, w, 1, 0, 1], null); barra(O, p0, [p0[0], p0[1], p0[2] + h + .12], .04, NEG); for (const y of [.12, .9]) barra(O, [p0[0], p0[1], p0[2] + h * y], [p1[0], p1[1], p1[2] + h * y], .025, NEG); } const q = [c[0], c[1], zc]; barra(O, q, [q[0], q[1], zc + h + .12], .04, NEG); };
  const murete = (pts, zf) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, c] = [pts[i], pts[i + 1]], za = zf(a), zd = zf(c), z = (za + zd) / 2, f = FM(a, c); cajon(L, f, 0, f.L, -.11, .11, z - .9, z + .62, 1.6); caja(O, f, 0, f.L, -.16, .16, z + .62, z + .7, GRI); reja(a, c, z + .7, z + .7, 1.55); } };
  { const Q = []; for (let s = S0; s < SG0 - .5; s += 4.6) Q.push(pA(s, oR(s))); Q.push(pA(SG0 - .5, -OG)); murete(Q, p => zLote(p[0], p[1])); }
  { const f = FM(TO[0], TO[1]), Q = []; for (let k = 0; k <= 9; k++) Q.push(en(f, f.L * k / 9, 0, 0)); murete(Q.map(p => [p[0], p[1]]), p => zLote(p[0], p[1])); }
  { const a = [5072.1, 5100.6], c = pA(S0, oR(S0)); murete([a, c], p => zLote(p[0], p[1])); }

  /* ── portería: portón corredizo, puerta peatonal abierta, caseta de teja y aviso ── */
  { const q = AVM.AV.at(500), e = [-q[2], -q[3]], cen = pA(SC1, -OG), f = { a: cen, tx: e[0], ty: e[1], nx: e[1], ny: -e[0] }, s2 = s => SC1 - s, z = zLote(cen[0], cen[1]) + .05;   /* u crece hacia el occidente; la normal mira a la avenida */
    if ((f.nx * (pA(500, 0)[0] - cen[0]) + f.ny * (pA(500, 0)[1] - cen[1])) < 0) { f.nx = -f.nx; f.ny = -f.ny; }
    for (const s of [SG0 - .3, SG1 + .2]) { const u = s2(s); cajon(L, f, u - .22, u + .22, -.22, .22, z - .5, z + 2.75, 1.6); caja(O, f, u - .27, u + .27, -.27, .27, z + 2.75, z + 2.85, GRI); }
    /* la hoja del portón: marco, dos travesaños y barrotes; queda cerrada, como en las fotos: a pie se entra por la puerta de al lado */
    { const u0 = s2(SG1), u1 = s2(SG0 - .05), o = -.02; for (const y of [.12, .95, 1.75, 2.6]) barra(O, en(f, u0, o, z + y), en(f, u1, o, z + y), .035, NEG); for (let k = 0; k <= 4; k++) barra(O, en(f, lerp(u0, u1, k / 4), o, z + .1), en(f, lerp(u0, u1, k / 4), o, z + 2.62), .035, NEG); const l = (u1 - u0) / 1.05; b('reja').quad(en(f, u0, o, z + .12), en(f, u1, o, z + .12), en(f, u1, o, z + 2.6), en(f, u0, o, z + 2.6), [0, .1, l, .1, l, .92, 0, .92], null); const m = (u0 + u1) / 2; dib(f, 'avi', m - .55, m + .55, .06, z + 1.25, z + 1.9); caja(O, f, u0, u1, -.2, .2, z - .06, z + .015, rgb('#3a3b3c')); }
    /* puerta peatonal: abierta hacia adentro */
    { const u0 = s2(SC0), u1 = s2(SG1 + .42); for (const u of [u0, u1]) barra(O, en(f, u, 0, z), en(f, u, 0, z + 2.6), .04, NEG); barra(O, en(f, u0, 0, z + 2.6), en(f, u1, 0, z + 2.6), .04, NEG); b('reja').quad(en(f, u0 + .05, -.05, z + .08), en(f, u0 + .05, -.85, z + .08), en(f, u0 + .05, -.85, z + 2.3), en(f, u0 + .05, -.05, z + 2.3), [0, 0, .8, 0, .8, 1, 0, 1], null); }
    /* caseta: blanca, con el costado del portón en piedra, ventanas cuadriculadas y cubierta de teja a cuatro aguas */
    const cu0 = 0, cu1 = s2(SC0), co0 = -5.6, co1 = -1, h = 2.65; caja(O, f, cu0, cu1, co0, co1, z - .8, z + h, BLA); cajon(P, f, cu1 - .04, cu1 + .05, co0, co1 + .03, z - .3, z + h, 2.24); cajon(P, f, cu1 - .75, cu1 + .05, co1 - .04, co1 + .05, z - .3, z + h, 2.24);
    const lado = (k, o0, o1, z0, z1) => D.quad(en(f, cu1 + .07, o0, z + z0), en(f, cu1 + .07, o1, z + z0), en(f, cu1 + .07, o1, z + z1), en(f, cu1 + .07, o0, z + z1), zuv(k), null); lado('v0', -1.35, -2.75, 1, 2.1); lado('pu', -3.4, -4.3, .02, 2.12);
    { const v = .85, B = b('teja'), za = z + h - .04, zt = z + h + 1.15, um = (cu0 + cu1) / 2, k = (cu1 - cu0) / 2 + v, r0 = co0 - v + k, r1 = co1 + v - k, a = [cu0 - v, co0 - v], c = [cu1 + v, co0 - v], d = [cu1 + v, co1 + v], g4 = [cu0 - v, co1 + v], q3 = (p, y) => en(f, p[0], p[1], y), T1 = [um, r0], T2 = [um, r1], s = 2.4, sl = Math.hypot(k, 1.2) / s, tl = (p, t, m, n) => { const l = Math.hypot(t[0] - p[0], t[1] - p[1]) / s; B.quad(q3(p, za), q3(t, za), q3(m, zt), q3(n, zt), [0, 0, l, 0, l * .6, sl, l * .4, sl], null); };
      tl(d, c, T1, T2); tl(a, g4, T2, T1); tl(g4, d, T2, T2); tl(c, a, T1, T1); caja(O, f, cu0 - v + .06, cu1 + v - .06, co0 - v + .06, co1 + v - .06, za - .1, za - .02, BL2); const cab = (p, t, y0, y1) => barra(O, q3(p, y0), q3(t, y1), .09, rgb('#8f4630')); for (const [p, t] of [[a, T1], [c, T1], [d, T2], [g4, T2]]) cab(p, t, za + .05, zt + .05); cab(T1, T2, zt + .05, zt + .05); }
    /* el aviso: muro de piedra con tapa gris, sobre piedra blanca, delante de la caseta */
    { const o = .15, u0 = -1.9, u1 = .85, zs = gz(...en(f, 0, o, 0).slice(0, 2)) + .2; cajon(P, f, u0, u1, o - .16, o + .16, zs - .4, zs + 1.12, 2.24); dib(f, 'let', u0 + .06, u1 - .06, o + .175, zs + .02, zs + 1.1); caja(O, f, u0 - .08, u1 + .08, o - .24, o + .24, zs + 1.12, zs + 1.23, GRI); caja(O, f, u0 - .2, u1 + .25, o + .2, o + .95, zs - .4, zs + .1, rgb('#e6e2d8')); caja(O, f, u0 - .3, u1 + .35, o + .95, o + 1.07, zs - .4, zs + .16, rgb('#a9a69c')); } }

  /* ── cuarto de basuras, de ladrillo y teja, junto a la reja de la avenida ── */
  { const f = FM([5080.3, 5104.9], [5086.1, 5104]), z = zLote(5083, 5102), w = f.L; f.nx = -f.nx; f.ny = -f.ny; cajon(L, f, 0, w, -5, 0, z - .6, z + 2.35, 1.6); caja(O, f, -.1, w + .1, -5.1, .1, z + 2.35, z + 2.55, BLA); for (const u of [1, 3.1]) caja(O, f, u, u + 1.5, -5.06, -4.98, z, z + 2, rgb('#5d6468')); const B = b('teja'), v = .45, y = z + 2.55, p = (u, o, h) => en(f, u, o, y + h), m = w / 2, r = 1.15, E = [[-v, v], [w + v, v], [w + v, -5 - v], [-v, -5 - v]], c = [m, -2.5]; for (let k = 0; k < 4; k++) { const a = E[k], d = E[(k + 1) % 4], l = Math.hypot(d[0] - a[0], d[1] - a[1]) / 2.4; B.tri(p(...a, 0), p(...d, 0), p(...c, r), [0, 0, l, 0, l / 2, 1.3], null); } }

  /* ── casita de juegos de colores, faroles y carros ── */
  { const f = FM([5119.4, 5078], [5120, 5081.6]), p = en(f, 0, 0, 0), z = zLote(p[0], p[1]) + .08, AZ = rgb('#1f4fb0'), AM = rgb('#f0b81c'), RO = rgb('#c8302a'); for (const [u, o] of [[0, 0], [1.3, 0], [0, -1.2], [1.3, -1.2]]) { const q = en(f, u, o, 0); barra(O, [q[0], q[1], z], [q[0], q[1], z + 2.1], .05, RO); } caja(O, f, -.05, 1.35, -1.25, .05, z + .95, z + 1.03, AM); for (const o of [.03, -1.23]) caja(O, f, 0, 1.3, o - .02, o + .02, z + 1.03, z + 1.45, AZ);
    for (let k = 0; k < 5; k++) for (const s of [0, 1]) { const o0 = s ? -1.4 : .2, om = -.6, t0 = k / 5, t1 = (k + 1) / 5; O.quad(en(f, -.2, lerp(o0, om, t0), z + 2.05 + .6 * t0), en(f, 1.5, lerp(o0, om, t0), z + 2.05 + .6 * t0), en(f, 1.5, lerp(o0, om, t1), z + 2.05 + .6 * t1), en(f, -.2, lerp(o0, om, t1), z + 2.05 + .6 * t1), null, [AZ, AM, RO][(k + s) % 3]); }
    O.quad(en(f, 1.35, -.9, z + 1), en(f, 1.35, -.3, z + 1), en(f, 3.3, -.3, z + .12), en(f, 3.3, -.9, z + .12), null, AM); for (const o of [-.92, -.28]) barra(O, en(f, 1.35, o, z + 1.1), en(f, 3.3, o, z + .22), .05, AZ); for (let k = 0; k < 4; k++) barra(O, en(f, -.35 + k * .1, -1, z + .15 + k * .25), en(f, -.35 + k * .1, -.2, z + .15 + k * .25), .03, RO); }
  const farol = p => { const z = zLote(p[0], p[1]); tubo(O, p[0], p[1], z - .3, z + 3.3, .05, .04, GRI, 6); tubo(b('luz'), p[0], p[1], z + 3.3, z + 3.55, .1, .17, [.96, .94, .86], 8); tubo(O, p[0], p[1], z + 3.55, z + 3.7, .34, .1, GRI, 8); };
  for (const s of [456, 470, 484, 493]) farol(pA(s, oR(s) - .5)); { const f = FM(TO[0], TO[1]); for (const u of [9, 22, 35]) farol(en(f, u, .45, 0)); } for (const y of [5068, 5082]) farol([5093.05 - (5096.5 - y) * .16, y]);
  { const c = (f, u, o, d) => { const p = en(f, u, o, 0); poner([p[0], p[1]], d, gz(p[0], p[1]) + .09, { corto: 1 }); }; HILERAS.forEach((h, i) => { const f = FM(h.p, h.q), w = f.L / NC; for (const k of [[6, 7, 3, 1], [2, 5], [1, 4, 6]][i]) c(f, h.sur ? (k + .5) * w + .85 : (k + .5) * w - .85, i ? .55 : 1.3, [f.nx, f.ny]); });
    const t = FM(TO[0], TO[1]); for (const u of [8.5, 20.8, 28, 33.6]) c(t, u, 1.45, [t.tx, t.ty]); c(FM([5100, 5101.5], [5088, 5103.4]), 3, 0, [-.988, .157]); }

  /* ── prado de la transversal 21, lote vacío del occidente y su tela verde ── */
  { const T = AVM.TV, k = [], n = []; for (let t = 9; t <= 58; t += 7) k.push(T.pt(t, T.col(t, 2) - 1.9)); for (let j = 9; j >= 0; j--) n.push([lerp(TO[0][0], TO[1][0], j / 9), lerp(TO[0][1], TO[1][1], j / 9)]); drape(b('pasto'), k.concat(n, [pA(SC1, -OG - 1), pA(SC1, -6.1), pA(506.6, -6.1)]), [], .1, u4, 3); drape(b('pasto'), [[5062, 5109.8], [5055, 5064.8], [5066, 5063], [5068, 5075], [5071.4, 5108.4]], [], .08, u4, 4);
    const a = pA(437.5, -6.35), c = pA(S0, oR(S0)), l = 5; for (let i = 0; i < l; i++) { const p = q => [lerp(a[0], c[0], q), lerp(a[1], c[1], q)], p0 = p(i / l), p1 = p((i + 1) / l), z0 = gz(...p0), z1 = gz(...p1); O.quad([...p0, z0 - .1], [...p1, z1 - .1], [...p1, z1 + 1.9 - (i & 1) * .12], [...p0, z0 + 1.9 - ((i + 1) & 1) * .12], null, rgb('#2fa58c')); barra(O, [...p0, z0 - .2], [...p0, z0 + 2.05], .04, rgb('#8a6a44')); } }

  for (const [k, B] of BB) { const m = B.mesh(M[k], !['con', 'pasto', 'pint'].includes(k), { pasto: 2, con: 1, pint: 4 }[k] || 0); if (!m) continue; m.name = 'terrazas-' + k; if (LEJOS[k]) m.userData.lejos = LEJOS[k]; const n = m.geometry.attributes.normal; for (let i = 0; i < n.count; i++) if (!(Math.abs(n.getX(i)) + Math.abs(n.getY(i)) + Math.abs(n.getZ(i)) > .01)) n.setXYZ(i, 0, 1, 0);
    m.geometry.computeBoundingSphere(); TEMI.tri += m.geometry.index.count / 3; g.add(m); }
  G.scene.add(g); TEMI.group = g; TEMI.ready = true;
}
