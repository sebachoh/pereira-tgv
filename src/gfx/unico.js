/* ───────── Centro comercial Único, en Milán (Dosquebradas) ─────────
   Sobre la diagonal 25F con carrera 19. Antes era un bloque macizo con vitrinas pintadas; ahora se entra y se recorre a pie. Sus dos parqueaderos
   están en unicoparqueo.js.

   · Planta, accesos y sitio de los locales con nombre: OpenStreetMap (vía 318161613 y sus comercios). Cubierta: foto aérea (Esri World Imagery).
   · Por fuera: Street View. Ladrillo a la vista, franja de baldosas crema, durazno y azules, remate azul, toldos rojos y azules, setos en jardinera de
     ladrillo, sardinel amarillo y negro, marquesina oscura en el acceso del norte y acceso en rincón en el costado noroccidental.
   · Por dentro: fotos de visitantes en Google Maps. Un solo piso: corredores de tableta de gres con cenefa azul, muros altos blancos sobre las vitrinas,
     pilastras de ladrillo o blancas, cerchas metálicas blancas bajo cubierta oscura con franjas de luz, ductos redondos, pendones, palmas en materas
     negras, bancas de listones amarillos y la plazoleta de comidas de sillas verdes y mostradores naranja.

   Todo se mide en el marco F: u hacia el oriente y v hacia el norte, paralelos a la fachada de la diagonal. Los avisos llevan el nombre en letra corriente,
   no el logotipo. Aproximado: el trazado de los corredores (se dedujo de dónde quedan los locales conocidos), los locales sin nombre conocido, que llevan
   un aviso genérico, las medidas de vitrinas y las alturas. */
import * as THREE from 'three';
import { W, M as META } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex, ring } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, explanadas, caja, corrido, bbox, dentro, dlinea, hash, rnd, suelo, siembra } from './bloques.js';
import { Lienzo, PALO, lado } from './coomnes.js';
import { kit, rep, ruido } from './plazasol.js';
import { PQ1, PQ2, CALLE, siembraParqueos, viasParqueos, parqueos } from './unicoparqueo.js';

export const UNI = { ready: false, group: null, tri: 0, ocultos: 0, locales: 0 };
const P0 = [[4618, 5167], [4634, 5145], [4659, 5113], [4666, 5111], [4710, 5082], [4712, 5085], [4732, 5071], [4755, 5118], [4769, 5149], [4730, 5156], [4708, 5178], [4681, 5162], [4643, 5168], [4643, 5170], [4624, 5172]];
const UX = .98434, UY = -.17668, P = (u, v) => [4700 + UX * u - UY * v, 5130 + UY * u + UX * v], uv = (x, y) => [(x - 4700) * UX + (y - 5130) * UY, -(x - 4700) * UY + (y - 5130) * UX];
const SIDE = P0.map((a, k) => lado(a, P0[(k + 1) % P0.length]));   /* fuera queda a la derecha */
const [S_O1, S_O2, , S_SO, , S_S, S_E1, S_E2, S_N, S_NE, S_NO, S_NN] = SIDE;

/* ───────── terreno, mapa y siembra ───────── */
export function padUnico() { const p = explanadas([{ Q: [corrido(P0, 6), PQ1, PQ2, CALLE], b: 9 }], 9); (W.pads = W.pads || []).push(p); UNI.pad = p; }
export function prepUnico() {
  if (!UNI.pad || !W.cellPT || !W.bHide) return; const Z = [P0, PQ1, PQ2, CALLE], en = (x, y, m) => Z.some(Q => dentro(x, y, Q) || (m > 0 && dlinea(x, y, Q, true) < m));
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (W.bHide[b] || x < 4580 || x > 4900 || y < 5020 || y > 5210) continue; let q = en(x, y, 0); if (!q) { const R = ring(b); let k = 0; for (const p of R) if (en(p[0], p[1], 2)) k++; q = k > R.length * .6; } if (q) { W.bHide[b] = 1; UNI.ocultos++; } }
  const m = new Mascara(4600, 5030, 4870, 5200, 2); m.poli(corrido(P0, 8.5), 0); m.poli(PQ1, 1); m.poli(PQ2, 0); m.poli(CALLE, 1); m.aplica();
  for (const [F, s] of [[S_N, 4], [S_N, 7], [S_N, 17], [S_N, 20.5], [S_NE, 4], [S_NE, 16], [S_NE, 19], [S_NE, 28], [S_NO, 4]]) { const p = F.pt(s, 5.6); siembra(p[0], p[1], 7 + hash(s) * 3, 2); }
  siembraParqueos(); viasParqueos();
  if (META.labels && !META.labels.some(l => l[0] === 'Único Outlet')) META.labels.push(['Único Outlet', 4690, 5128, 2]);
  UNI.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(7731), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0, side: DS }, o || {})), mapa = (w, h, f, o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .88, metalness: 0, side: DS, map: rep(tex(w, h, f)) }, o || {}));
  const off = k => ({ side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k });
  /* lo de adentro tiene luz propia: las lámparas del centro están prendidas todo el día */
  const LUZ = M.LUZ = []; const adentro = (m, k) => { LUZ.push([m, k * .62, k * 1.5]); m.envMapIntensity = .3; m.emissive = new THREE.Color(0xfff4e2); m.emissiveMap = m.map; m.emissiveIntensity = k * .62; if (!m.map) m.emissive.multiply(m.color); return m; };
  const lad = (C, j) => (c, w, h) => { c.fillStyle = j; c.fillRect(0, 0, w, h); for (let y = 0; y < 40; y++) for (let x = -1; x < 12; x++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect((x + (y & 1) * .5) * w / 12 + 1, y * h / 40 + 1, w / 12 - 2, h / 40 - 2); } ruido(R, c, w, h, 1500, ['rgba(60,30,20,.08)', 'rgba(255,220,190,.07)'], 10); };
  M.lad = mapa(512, 512, lad(['#c4714b', '#bb6844', '#cd7b53', '#b45f3e', '#c87750', '#ae5a3c'], '#a78a76')); M.ladI = adentro(mapa(256, 256, lad(['#b4573a', '#a44d33', '#c06343', '#94432d', '#7c3a2a'], '#c0aa98')), .3);
  /* franja alta de baldosas de 1,2 × 0,5 m (una vuelta, 19,2 × 2 m): crema, durazno y blanco con azules salpicados; la azul del occidente, al revés */
  const banda = (A, B, k) => mapa(1024, 128, (c, w, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { const L = R() < k ? B : A; c.fillStyle = L[(R() * L.length) | 0]; c.fillRect(i * 64, j * 32, 64, 32); } c.fillStyle = 'rgba(120,110,100,.35)'; for (let i = 0; i <= 16; i++) c.fillRect(i * 64 - 1, 0, 2, h); for (let j = 0; j <= 4; j++) c.fillRect(0, j * 32 - 1, w, 2); }, { roughness: .5 });
  const CR = ['#e8c9a8', '#ebd6b8', '#e3b995', '#f0e4d0', '#e8c9a8'], AZ = ['#2f7fc0', '#5fa8d8', '#9fcde6', '#3f93cc', '#c4e0ea']; M.banda = banda(CR, AZ, .22); M.bandaA = banda(['#a9d3e2', '#6fb4d8', '#d9ead8', '#e6e9c8'], ['#2f7fc0', '#3f93cc'], .3);
  /* gres del corredor: tabletas de 40 × 20 trabadas (una vuelta, 2,4 m) */
  M.gres = adentro(mapa(512, 512, (c, w, h) => { c.fillStyle = '#5f4636'; c.fillRect(0, 0, w, h); const C = ['#c98f62', '#bd8156', '#d39b6d', '#b5784f', '#c78a5a', '#cfa076']; for (let j = 0; j < 12; j++) for (let i = -1; i < 6; i++) { c.fillStyle = C[(R() * 6) | 0]; c.fillRect((i + (j & 1) * .5) * w / 6 + 1.5, j * h / 12 + 1.5, w / 6 - 3, h / 12 - 3); } ruido(R, c, w, h, 1600, ['rgba(70,40,20,.07)', 'rgba(255,230,200,.07)'], 9); }, Object.assign({ roughness: .45 }, off(1))), .22);
  M.cenefa = adentro(liso(0x25305c, Object.assign({ roughness: .4 }, off(3))), .25);
  M.madP = adentro(mapa(256, 256, (c, w, h) => { for (let j = 0; j < 8; j++) { const q = (R() - .5) * 18; c.fillStyle = `rgb(${205 + q},${182 + q},${148 + q})`; c.fillRect(0, j * 32, w, 32); c.fillStyle = 'rgba(100,75,45,.35)'; c.fillRect(0, j * 32, w, 1.5); c.fillRect(R() * w, j * 32, 1.5, 32); } ruido(R, c, w, h, 500, ['rgba(110,80,45,.09)'], 14); }, off(2)), .35);
  M.cerP = adentro(mapa(256, 256, (c, w, h) => { c.fillStyle = '#d6d4ce'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 300, ['rgba(120,120,115,.05)'], 14); c.fillStyle = 'rgba(120,120,118,.4)'; for (let k = 0; k < 4; k++) { c.fillRect(k * 64, 0, 1.5, h); c.fillRect(0, k * 64, w, 1.5); } }, off(2)), .35);
  M.pared = adentro(liso(0xc4c0b6), .3); M.gris = adentro(liso(0xb9b6b0), .3); M.osc = liso(0x26282b, { roughness: .5 }); M.oscI = adentro(liso(0x2c2e32, { roughness: .5 }), .3);
  /* cielo del local, con sus lámparas (una vuelta, 2,4 m) */
  M.cielo = mapa(128, 128, (c, w, h) => { c.fillStyle = '#e4e3df'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(32, 32, 9, 0, 6.3); c.arc(96, 96, 9, 0, 6.3); c.fill(); }); M.cielo.envMapIntensity = .3; M.cielo.color.setScalar(.85); M.cielo.emissive = new THREE.Color(0xfffaf0); M.cielo.emissiveIntensity = .55; LUZ.push([M.cielo, .55, .7]); M.cielo.emissiveMap = rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#777'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.arc(16, 16, 6, 0, 6.3); c.arc(48, 48, 6, 0, 6.3); c.fill(); }));
  /* envés de la cubierta, y su franja de luz */
  M.enves = adentro(mapa(128, 128, (c, w, h) => { c.fillStyle = '#4b4e52'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, 0, 4, h); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x + 6, 0, 4, h); } }), .3); M.claro = liso(0xdfeaf2, { emissive: 0xe8f3ff, emissiveIntensity: .85 });
  M.cercha = adentro(liso(0xd9dcdc, { roughness: .5, metalness: .2 }), .22); M.ducto = adentro(liso(0x9da3a8, { roughness: .4, metalness: .5 }), .15); M.tubo = liso(0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.2 });
  M.vid = new THREE.MeshStandardMaterial({ color: 0xcfe3ea, roughness: .08, metalness: .2, transparent: true, opacity: .16, side: DS, depthWrite: false }); M.alu = adentro(liso(0xb9bec1, { roughness: .35, metalness: .5 }), .15);
  M.azul = liso(0x1f63b0, { roughness: .55 }); M.rojo = liso(0xc62f2a, { roughness: .65 }); M.lonaA = liso(0x2561ad, { roughness: .8 }); M.ama = liso(0xe9bd1f, { roughness: .6 }); M.amaI = adentro(liso(0xe0a92a, { roughness: .6 }), .25); M.nar = adentro(liso(0xe0632a, { roughness: .5 }), .3); M.verS = adentro(liso(0x6f9a35, { roughness: .5 }), .2); M.mad = adentro(liso(0xc99a62, { roughness: .6 }), .25); M.neg = liso(0x141517); M.blanco = liso(0xe9e8e3); M.mani = adentro(liso(0x3a3a3d, { roughness: .4 }), .1); M.hoja = adentro(liso(0x3f7a33), .15); M.tronco = adentro(liso(0x7b6a55), .15); M.inox = adentro(liso(0xb4b8ba, { roughness: .25, metalness: .7 }), .15);
  M.ropa = [0x9c2f3a, 0x2f4a7a, 0xe6e2da, 0x26282c, 0xd9a03a, 0x5f8a6a, 0xc66a86, 0x7aa3c9].map(c => adentro(liso(c, { roughness: .95 }), .3));
  M.seto = mapa(128, 128, (c, w, h) => { c.fillStyle = '#3f6b2a'; c.fillRect(0, 0, w, h); for (let k = 0; k < 1400; k++) { c.fillStyle = ['#5f8f35', '#4a7a2c', '#7aa845', '#2f5620', '#243f18'][(R() * 5) | 0]; c.beginPath(); c.ellipse(R() * w, R() * h, 2 + R() * 3, 1 + R() * 2, R() * 3, 0, 6.3); c.fill(); } }, { roughness: 1 });
  M.pasto = mapa(256, 256, (c, w, h) => { c.fillStyle = '#5f8c3f'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 7000, ['rgba(35,75,25,.22)', 'rgba(165,190,90,.16)', 'rgba(120,95,55,.08)'], 4); }, off(2));
  M.sard = mapa(64, 16, (c, w, h) => { c.fillStyle = '#e9bd1f'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1c1e'; c.fillRect(0, 0, w / 2, h); });
  /* adoquín de la entrada: cuadros grises y ladrillo (una vuelta, 2,4 m) */
  M.adoq = mapa(256, 256, (c, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const q = (R() - .5) * 16, r = (i + j) % 4 === 0; c.fillStyle = r ? `rgb(${160 + q},${98 + q},${76 + q})` : `rgb(${165 + q},${161 + q},${152 + q})`; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } ruido(R, c, w, h, 700, ['rgba(40,40,36,.09)', 'rgba(250,245,235,.07)'], 7); }, off(3));
  M.asf = mapa(512, 512, (c, w, h) => { c.fillStyle = '#4b4c4e'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 14000, ['rgba(20,20,20,.18)', 'rgba(200,200,190,.1)', 'rgba(110,110,105,.14)'], 3); for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(25,25,26,' + (.05 + R() * .1) + ')'; c.beginPath(); c.ellipse(R() * w, R() * h, 8 + R() * 30, 5 + R() * 16, R() * 3, 0, 6.3); c.fill(); } c.strokeStyle = 'rgba(28,28,29,.55)'; for (let k = 0; k < 7; k++) { let x = R() * w, y = R() * h, d = R() * 6.3; c.lineWidth = 1 + R(); c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 12; q++) { d += (R() - .5) * 1.1; x += Math.cos(d) * 13; y += Math.sin(d) * 13; c.lineTo(x, y); } c.stroke(); } }, off(2));
  M.conc = mapa(256, 256, (c, w, h) => { c.fillStyle = '#b9b5a9'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 5000, ['rgba(60,60,55,.09)', 'rgba(240,240,230,.1)'], 4); c.fillStyle = 'rgba(70,68,60,.45)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); }, off(3));
  M.pint = liso(0xe6e5dc, off(6)); M.pinA = liso(0xe2b524, off(6)); M.pinZ = liso(0x2a62b0, off(5));
  return M;
}

/* ───────── calcas: avisos, vitrinas, estanterías, pendones ───────── */
/* [nombre, fondo, letra, qué vende]: los que tienen nombre salen de OpenStreetMap y de las fotos */
const LOC = {
  bosi: ['BOSI', '#c0282c', '#fff', 'zapa'], velez: ['VÉLEZ', '#2b2320', '#e8dcc6', 'cosa'], tennis: ['tennis', '#1d1e20', '#f4f4f2', 'ropa'], bata: ['Bata', '#c9252b', '#fff', 'zapa'], pies: ['PIES', '#e9e6df', '#24408a', 'zapa'], feria: ['La Feria del Brasier', '#d5367c', '#fff', 'ropa'], studio: ['STUDIO F', '#17181a', '#f2efe8', 'ropa'], totto: ['TOTTO', '#e4e2dd', '#c5262a', 'cosa'], gino: ['Gino Passcalli', '#1c1c1e', '#f4f2ea', 'ropa'], mic: ['mic', '#2f6fc0', '#fff', 'ropa'], touche: ['Touché', '#6a2a5a', '#f4e6ee', 'ropa'], puma: ['PUMA', '#1b1c1e', '#fff', 'zapa'], calza: ['CALZATODO', '#c8272b', '#fff', 'zapa'], even: ['St. Even', '#e8e4da', '#25282c', 'ropa'], ann: ['Ann Chery', '#e5dcd6', '#8a2a4a', 'ropa'], price: ['PRICE SHOES', '#c8247a', '#fff', 'zapa'], nike: ['NIKE FACTORY STORE', '#141517', '#fff', 'zapa'], lili: ['Lili Pink', '#e85a9a', '#fff', 'ropa'], katz: ['KATZ', '#2b2f36', '#f0d070', 'zapa'], koaj: ['KOAJ', '#f0efec', '#1a1b1d', 'ropa'], rifle: ['RIFLE', '#5a4a3c', '#f6ecd8', 'ropa'], kuko: ["KUKO'S", '#22285a', '#f2d22a', 'zapa'], leo: ['LEONISA', '#4a4c54', '#f2f0ec', 'ropa'],
  g0: ['Jeans de fábrica', '#24406e', '#fff', 'ropa'], g1: ['Ropa deportiva', '#1f7a6a', '#fff', 'ropa'], g2: ['Todo a mitad de precio', '#d8a21e', '#241c10', 'ropa'], g3: ['Accesorios', '#f0ece4', '#6a4a8a', 'cosa'], g4: ['Bolsos y maletas', '#5a3222', '#f2e2c8', 'cosa'], g5: ['Moda infantil', '#38a0c8', '#fff', 'ropa'], g6: ['Camisas y corbatas', '#2a2d33', '#d8dce0', 'ropa'], g7: ['Perfumes', '#e6d9c2', '#4a3626', 'cosa'], g8: ['Hogar y lencería', '#f0eee8', '#2f7a50', 'cosa'], g9: ['Gafas y relojes', '#20242a', '#d8c890', 'cosa'], ga: ['Vestidos de baño', '#1fa0a0', '#fff', 'ropa'], gb: ['Calzado colombiano', '#7a3a22', '#fff', 'zapa'] };
const COMIDA = [['Almuerzos', '#c8432a'], ['Jugos y ensaladas', '#5f9a34'], ['Pollo y papas', '#d8941e'], ['Helados y café', '#7a4a86']];
function calcas() {
  const A = new Lienzo(2048, 4096), R = rnd(3319), VIV = ['#b8452f', '#d6a52a', '#3f7f54', '#3d64a0', '#e9e3d6', '#7a4a86', '#cf6f2a', '#2f3a44', '#d77f9a', '#1f2124', '#8fb4cf'], uno = () => VIV[(R() * VIV.length) | 0];
  const it = (d, x, y, a, b, col) => { d.r(x, y, a, b, col); d.luz(x, y, a, b, col); };
  const txt = (d, t, x, y, al, col, o) => { o = o || {}; for (const c of [d.c, d.e]) { c.save(); c.fillStyle = col; c.textAlign = o.al || 'center'; c.textBaseline = 'alphabetic'; c.translate(d.X(x), d.Y(y)); if (o.gira) c.rotate(o.gira); c.font = (o.peso || '700') + ' ' + Math.round(al * d.sy * 1.38) + 'px ' + PALO; c.fillText(t, 0, 0, (o.max || 99) * d.sx); c.restore(); } };
  const forma = (d, col, f) => { for (const c of [d.c, d.e]) { c.fillStyle = col; c.beginPath(); f(c); c.fill(); } };
  /* la mano amarilla con el índice arriba, dibujada de nuevo en trazo simple */
  const mano = (d, x, y, h) => { const X = a => d.X(x + a * h), Y = b => d.Y(y + b * h), o = (col, g) => { const rr = (a, b, w, t, r) => forma(d, col, c => c.roundRect(X(a - g), Y(b + t + g), (w + 2 * g) * h * d.sx, (t + 2 * g) * h * d.sy, (r + g) * h * d.sx)); rr(-.3, .02, .6, .42, .15); rr(-.3, .2, .19, .8, .095); for (const [a, t] of [[-.1, .3], [.05, .27], [.19, .22]]) rr(a, .32, .135, t, .066); }; o('#6a4c06', .032); o('#f8cf1c', 0);
    for (const c of [d.c, d.e]) { c.strokeStyle = '#a87f0c'; c.lineWidth = .02 * h * d.sx; for (const a of [-.108, .043, .185]) { c.beginPath(); c.moveTo(X(a), Y(.58)); c.lineTo(X(a), Y(.36)); c.stroke(); } } forma(d, '#6a4c06', c => c.roundRect(X(-.27), Y(.385), .43 * h * d.sx, .185 * h * d.sy, .09 * h * d.sx)); forma(d, '#fbdc4a', c => c.roundRect(X(-.29), Y(.37), .43 * h * d.sx, .155 * h * d.sy, .077 * h * d.sx)); forma(d, '#fdeeb0', c => c.roundRect(X(-.255), Y(.95), .1 * h * d.sx, .13 * h * d.sy, .045 * h * d.sx)); };
  /* estantería con mercancía: ropa colgada, zapatos en repisas o cosas menudas */
  const estante = (d, x, y, a, b, tipo) => { const n = tipo === 'ropa' ? 2 : tipo === 'zapa' ? 7 : 5, h = b / n;
    for (let s = 0; s < n; s++) { const z = y + s * h; it(d, x, z, a, .03, '#b9b2a4'); if (tipo === 'ropa') { it(d, x, z + h - .1, a, .025, '#8d9194'); for (let q = x + .04; q < x + a - .1; q += .085 + R() * .03) { const l = h * (.45 + R() * .28); it(d, q, z + h - .12 - l, .075, l, uno()); } } else if (tipo === 'zapa') { for (let q = x + .05; q < x + a - .2; q += .26) { const c = uno(); it(d, q, z + .03, .2, .055, c); it(d, q + .11, z + .06, .09, .06, c); it(d, q, z + .03, .2, .014, '#f2f0ea'); } } else for (let q = x + .06; q < x + a - .25; q += .18 + R() * .12) it(d, q, z + .03, .12 + R() * .1, h * (.4 + R() * .35), uno()); } };
  /* fondo de cada clase de local, 5,4 × 3,4 m */
  const fondo = (k, tipo, pared, marca) => A.add(k, 5.4, 3.4, 78, d => { it(d, 0, 0, 5.4, 3.4, pared); estante(d, .1, .3, 1.7, 2, tipo); estante(d, 3.6, .3, 1.7, 2, tipo); it(d, 1.95, 0, 1.5, 3.4, marca); it(d, 2.05, 0, 1.3, 1.02, '#e8e2d4'); it(d, 2.05, 1, 1.3, .05, '#8d8a82'); it(d, 2.4, 1.05, .3, .24, '#1d1f22'); for (const x of [.1, 3.6]) { it(d, x, 2.45, 1.7, .6, '#dcd6ca'); it(d, x + .1, 2.52, .7, .46, uno()); it(d, x + .95, 2.52, .6, .46, uno()); } for (let q = .5; q < 5.4; q += 1.1) it(d, q, 3.3, .5, .05, '#ffffff'); });
  fondo('fropa0', 'ropa', '#cfc9bd', '#9c2f34'); fondo('fropa1', 'ropa', '#e2ded4', '#2c2f34'); fondo('fropa2', 'ropa', '#d5d9dc', '#3f6fa8'); fondo('fzapa0', 'zapa', '#d9d4c8', '#c22c2c'); fondo('fzapa1', 'zapa', '#c9ccd0', '#26282c'); fondo('fcosa0', 'cosa', '#e4dccb', '#6a4a34'); fondo('fcosa1', 'cosa', '#dfe3e4', '#3a7a86');
  for (const t of ['ropa', 'zapa', 'cosa']) for (let k = 0; k < 2; k++) A.add('e' + t + k, 3.6, 2.3, 78, d => { it(d, 0, 0, 3.6, 2.3, k ? '#cfcac0' : '#e0dcd2'); estante(d, .05, .1, 3.5, 2.1, t); });
  /* ropa de un perchero, 1,5 × 1 m */
  for (let k = 0; k < 4; k++) A.add('perch' + k, 1.5, 1, 90, d => { it(d, 0, 0, 1.5, 1, '#3a3632'); const c = [uno(), uno(), uno()]; for (let q = 0; q < 1.5; q += .07) { const l = .62 + R() * .3; it(d, q, .97 - l, .062, l, c[(q * 2) | 0]); it(d, q + .05, .97 - l, .012, l, '#22201e'); } });
  /* avisos de los locales, 4 × 0,72 m */
  for (const k in LOC) { const [n, f, c] = LOC[k]; A.add('a_' + k, 4, .72, 100, d => { it(d, 0, 0, 4, .72, f); it(d, 0, 0, 4, .03, 'rgba(0,0,0,.25)'); txt(d, n, 2, .2, n.length > 12 ? .24 : .34, c, { peso: '900', max: 3.7 }); }); }
  COMIDA.forEach(([n, f], k) => { A.add('c' + k, 3.4, 3.3, 90, d => { it(d, 0, 0, 3.4, 3.3, '#d9cdb8'); it(d, 0, 2.55, 3.4, .75, f); txt(d, n, 1.7, 2.78, .27, '#fff', { peso: '900', max: 3.1 }); for (let q = 0; q < 3; q++) { it(d, .12 + q * 1.08, 1.8, 1, .62, '#1d1e20'); it(d, .17 + q * 1.08, 1.85, .4, .52, ['#d8a04a', '#c8643a', '#8ab04a'][(q + k) % 3]); for (let s = 0; s < 4; s++) it(d, .64 + q * 1.08, 1.9 + s * .12, .4, .04, '#e8e0cc'); } it(d, 0, 1.02, 3.4, .72, '#8d8f90'); for (let q = 0; q < 9; q++) it(d, .1 + q * .37, 1.1, .28, .3 + R() * .25, ['#b9bdbf', '#6a4a34', '#d8d4ca'][q % 3]); }); });
  A.add('comidas', 4, .7, 90, d => { it(d, 0, 0, 4, .7, '#e0632a'); txt(d, 'PLAZOLETA DE COMIDAS', 2, .22, .24, '#fff', { peso: '900', max: 3.7 }); });
  /* pendón «precios outlet», rebajas, afiches, señales */
  A.add('pend', .8, 2.4, 110, d => { forma(d, '#8c1238', c => { c.moveTo(d.X(0), d.Y(2.4)); c.lineTo(d.X(.8), d.Y(2.4)); c.lineTo(d.X(.8), d.Y(.3)); c.lineTo(d.X(.4), d.Y(0)); c.lineTo(d.X(0), d.Y(.3)); }); txt(d, 'PRECIOS OUTLET', .5, .42, .17, '#fff', { peso: '900', gira: -Math.PI / 2, al: 'left', max: 1.85 }); });
  for (const [k, t, f] of [['r50', '50%', '#c8262a'], ['r60', '60%', '#e0851e'], ['r30', '30%', '#1f7fa8']]) A.add(k, .7, 1.5, 110, d => { it(d, 0, 0, .7, 1.5, f); it(d, .05, .05, .6, .34, '#f6f2ea'); txt(d, 'REBAJAS', .35, 1.18, .1, '#fff', { max: .6 }); txt(d, t, .35, .7, .24, '#fff', { peso: '900', max: .62 }); txt(d, 'DE DESCUENTO', .35, .18, .06, '#22242a', { max: .55 }); });
  [['#e9d6c4', '#8a2f4a'], ['#c8d8e2', '#2f4a7a'], ['#e6e0c6', '#2f7a50'], ['#dcd2e2', '#4a3a6a']].forEach(([f, c], k) => A.add('af' + k, 1.6, 2.3, 80, d => { it(d, 0, 0, 1.6, 2.3, '#a7abad'); it(d, .06, .06, 1.48, 2.18, f); forma(d, '#5a3a2a', q => q.ellipse(d.X(.8), d.Y(1.72), .2 * d.sx, .24 * d.sy, 0, 0, 6.3)); forma(d, '#dcae8c', q => q.ellipse(d.X(.8), d.Y(1.7), .13 * d.sx, .18 * d.sy, 0, 0, 6.3)); forma(d, c, q => { q.moveTo(d.X(.36), d.Y(.42)); q.lineTo(d.X(.52), d.Y(1.4)); q.lineTo(d.X(1.08), d.Y(1.4)); q.lineTo(d.X(1.24), d.Y(.42)); }); txt(d, ['Moda', 'Jeans', 'Deporte', 'Estilo'][k], .8, .14, .18, c, { peso: '900' }); }));
  A.add('info', 1.8, .4, 100, d => { it(d, 0, 0, 1.8, .4, '#1f63b0'); txt(d, 'INFORMACIÓN', .9, .12, .16, '#fff', { max: 1.6 }); }); A.add('banos', 1.6, .4, 100, d => { it(d, 0, 0, 1.6, .4, '#1f3f8a'); txt(d, 'BAÑOS', .8, .12, .17, '#fff'); });
  A.add('salida', .9, .32, 100, d => { it(d, 0, 0, .9, .32, '#1f9a4a'); txt(d, 'SALIDA', .45, .09, .14, '#fff'); }); A.add('guia', 2.2, .5, 90, d => { it(d, 0, 0, 2.2, .5, '#1f3f8a'); txt(d, '◄ Diagonal 25F     Comidas ►', 1.1, .17, .13, '#fff', { max: 2 }); });
  /* por fuera: letrero, valla, vitrinas, tarjas */
  A.add('unico', 8, 2, 62, d => { it(d, 0, 0, 8, 2, '#f3f2ec'); mano(d, 1, .16, 1.65); txt(d, 'ÚNICO', 4.8, .78, .86, '#1f57a8', { peso: 'italic 900', max: 5.6 }); txt(d, 'C.C. OUTLET', 5, .24, .3, '#cc2a28', { peso: '900' }); });
  A.add('manoG', 3, 3.6, 62, d => { d.c.clearRect(0, 0, d.X(3), d.Y(0)); mano(d, 1.6, .15, 3.25); });
  A.add('valla', 12, 4.6, 42, d => { it(d, 0, 0, 12, 4.6, '#cf2a34'); it(d, 0, 0, 12, .25, '#8c1a26'); mano(d, 2.2, .5, 3.6); txt(d, 'ÚNICO', 7.6, 2.3, 1.3, '#f8cf1c', { peso: 'italic 900', max: 7.4 }); txt(d, 'CENTRO COMERCIAL OUTLET', 7.6, 1.55, .36, '#fff', { peso: '900', max: 7.2 }); txt(d, 'www.unico.com.co', 7.6, .6, .55, '#fff', { max: 7.2 }); });
  for (let k = 0; k < 4; k++) A.add('v' + k, 4.6, 2.5, 72, d => { d.rr(0, 0, 4.6, 2.5, '#2a2c2f'); it(d, .08, .08, 4.44, 2.34, ['#54493c', '#4a525a', '#5a4a4a', '#46524a'][k]); it(d, .08, .08, 4.44, .3, '#8a8478'); it(d, .08, 2, 4.44, .42, ['#c8262a', '#1f4a94', '#1b1c1e', '#d8941e'][k]); txt(d, ['REBAJAS', 'OUTLET', 'MODA', 'PRECIO DE FÁBRICA'][k], 2.3, 2.1, .2, '#fff', { peso: '900', max: 4 }); for (let q = 0; q < 6; q++) { const x = .5 + q * .7, c = uno(); if ((q + k) % 3 === 2) { it(d, x - .2, .45, .5, 1.15, ['#c8262a', '#e8b020'][k & 1]); txt(d, '50%', x + .05, .95, .16, '#fff', { peso: '900' }); continue; } it(d, x - .12, .95, .3, .55, c); it(d, x - .11, .38, .12, .6, '#23252a'); it(d, x + .05, .38, .12, .6, '#23252a'); forma(d, '#e0c0a4', w => w.ellipse(d.X(x + .03), d.Y(1.63), .075 * d.sx, .1 * d.sy, 0, 0, 6.3)); } for (const x of [0, 1.52, 3.04, 4.54]) d.rr(x, 0, .06, 2.5, '#2a2c2f'); });
  A.add('promo', 2.1, 3.4, 66, d => { it(d, 0, 0, 2.1, 3.4, '#22242c'); txt(d, 'OUTLET', 1.05, 2.85, .24, '#fff'); txt(d, '60', 1.05, 1.75, .8, '#fff', { peso: '900' }); txt(d, '% OFF', 1.05, 1.35, .22, '#f0b020'); it(d, .1, .5, 1.9, .5, '#c8262a'); txt(d, 'LOCAL 27', 1.05, .65, .2, '#fff'); });
  A.add('pers', 3.6, 3.8, 40, d => { d.r(0, 0, 3.6, 3.8, '#9a9d9f'); for (let y = 0; y < 3.8; y += .14) { d.r(0, y, 3.6, .03, 'rgba(0,0,0,.25)'); d.r(0, y + .03, 3.6, .03, 'rgba(255,255,255,.14)'); } d.r(0, 0, 3.6, .14, '#5f6366'); });
  A.add('pp', 1, 1.3, 90, d => { d.rr(0, 0, 1, 1.3, '#1f56a8'); d.rr(.04, .04, .92, 1.22, '#2a66be'); txt(d, 'P', .5, .42, .56, '#fff', { peso: '900' }); d.rr(.18, .12, .64, .16, '#fff'); });
  A.add('nopar', .7, .7, 90, d => { d.c.clearRect(0, 0, d.X(.7), d.Y(0)); forma(d, '#c8262a', c => c.arc(d.X(.35), d.Y(.35), .34 * d.sx, 0, 6.3)); forma(d, '#f4f4f0', c => c.arc(d.X(.35), d.Y(.35), .26 * d.sx, 0, 6.3)); txt(d, 'P', .35, .2, .22, '#17181a', { peso: '900' }); d.linea(.16, .54, .54, .16, '#c8262a', .06); });
  /* parqueaderos */
  A.add('dir', 2.4, 1.6, 80, d => { d.rr(0, 0, 2.4, 1.6, '#1f56a8'); d.rr(.05, .05, 2.3, 1.5, '#2460b8'); txt(d, '↑ ENTRADA', 1.2, 1.02, .24, '#fff', { max: 2.1 }); txt(d, 'MOTOS →', 1.2, .6, .22, '#fff', { max: 2.1 }); txt(d, 'SALIDA →', 1.2, .2, .22, '#fff', { max: 2.1 }); });
  A.add('tarifa', 1.2, 1.7, 90, d => { it(d, 0, 0, 1.2, 1.7, '#f0eee6'); it(d, 0, 1.3, 1.2, .4, '#1f56a8'); txt(d, 'PARQUEADERO', .6, 1.42, .13, '#fff', { max: 1.1 }); ['Carros', 'Motos', 'Bicicletas', 'Tiquete perdido'].forEach((t, k) => { txt(d, t, .08, 1.08 - k * .27, .09, '#22242a', { al: 'left', max: .8 }); d.rr(.95, 1.07 - k * .27, .18, .1, '#c8262a'); }); });
  A.add('zona', 2.2, .5, 90, d => { d.rr(0, 0, 2.2, .5, '#e9bd1f'); txt(d, 'ZONA DE MOTOS', 1.1, .15, .19, '#17181a', { peso: '900', max: 2 }); }); A.add('lote', 3, 1, 80, d => { d.rr(0, 0, 3, 1, '#f1efe8'); d.rr(0, .72, 3, .28, '#c8262a'); txt(d, 'ÚNICO', 1.5, .78, .15, '#fff', { peso: '900' }); txt(d, 'PARQUEADERO', 1.5, .38, .24, '#1f56a8', { peso: '900', max: 2.8 }); txt(d, 'ENTRADA Y SALIDA', 1.5, .12, .13, '#22242a'); });
  A.add('caset', 2.4, 1.2, 80, d => { d.rr(0, 0, 2.4, 1.2, '#d6d9d9'); for (let k = 0; k < 3; k++) { d.grad(.06 + k * .78, .06, .72, 1.08, '#2f3d45', '#6c828c'); d.luz(.06 + k * .78, .06, .72, 1.08, '#ffe2b0'); } }); A.add('puerta', .95, 2.1, 60, d => { d.r(0, 0, .95, 2.1, '#e6e4dc'); d.r(.06, 0, .83, 2.04, '#7c8890'); d.r(.74, 1, .07, .07, '#d8c890'); }); A.add('ventana', 1.6, 1, 60, d => { d.r(0, 0, 1.6, 1, '#e6e4dc'); d.grad(.06, .06, .7, .88, '#2f3d45', '#6c828c'); d.grad(.84, .06, .7, .88, '#2f3d45', '#6c828c'); d.luz(.06, .06, .7, .88, '#6a5a3a'); });
  A.add('minus', 2, 2, 60, d => { d.rr(0, 0, 2, 2, '#2a62b0'); for (const c of [d.c]) { c.strokeStyle = '#fff'; c.lineWidth = .14 * d.sx; c.lineCap = 'round'; c.beginPath(); c.arc(d.X(.95), d.Y(.72), .42 * d.sx, 0.2, 4.2); c.stroke(); c.beginPath(); c.moveTo(d.X(.9), d.Y(1.45)); c.lineTo(d.X(.95), d.Y(.85)); c.lineTo(d.X(1.35), d.Y(.85)); c.lineTo(d.X(1.55), d.Y(.4)); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(d.X(.88), d.Y(1.66), .13 * d.sx, 0, 6.3); c.fill(); } });
  A.add('flecha', 1.2, 3, 60, d => { d.c.clearRect(0, 0, d.X(1.2), d.Y(0)); d.r(.52, 0, .16, 1.9, '#e6e5dc'); forma(d, '#e6e5dc', c => { c.moveTo(d.X(.1), d.Y(1.8)); c.lineTo(d.X(.6), d.Y(2.95)); c.lineTo(d.X(1.1), d.Y(1.8)); }); d.e.fillStyle = '#000'; d.e.fillRect(0, 0, d.X(1.2), d.Y(0)); });
  return A;
}

/* ───────── los corredores (rectángulos u0, u1, v0, v1) y sus frentes ─────────
   Un frente va de (u0, v0) a (u1, v1) con el local a la izquierda y el corredor a la derecha, tal como se lee desde el corredor. L: locales, a lo ancho
   por igual; d: fondo. Sin L es muro con afiches */
const Va = 2.6, CORR = [[-55, 57.6, -Va, Va], [29.5, 35, Va, 30.9], [-24.9, 59, 12.5, 18], [-30.4, -24.9, Va, 28.1], [25, 30.5, -38, -Va], [6, 20, -19, -Va]];
const FR = [
  { a: [-55, Va], b: [-36.5, Va], d: 5.8, L: ['g0', 'g5', 'g8'] }, { a: [-36.5, Va], b: [-30.4, Va], k: 0 },
  { a: [-24.9, Va], b: [23.5, Va], d: 4.85, L: ['g6', 'katz', 'g3', 'gino', 'leo', 'touche', 'lili', 'g9'], l: 1 }, { a: [23.5, Va], b: [29.5, Va], k: 1 },
  { a: [35, Va], b: [35.6, Va] }, { a: [35.6, Va], b: [56.4, Va], d: 4.85, L: ['bata', 'pies', 'totto', 'g1'] }, { a: [56.4, Va], b: [57.35, Va] },
  { a: [56.05, -Va], b: [54, -Va] }, { a: [54, -Va], b: [30.5, -Va], d: 5.5, L: ['studio', 'koaj', 'g7', 'ga'] },
  { a: [25, -Va], b: [20, -Va], k: 2 }, { a: [6, -Va], b: [0, -Va], d: 5, L: ['mic'] }, { a: [0, -Va], b: [-54, -Va], d: 5.8, L: ['g4', 'g1', 'kuko', 'tennis', 'g2', 'g0', 'gb', 'g3', 'g8'], l: 1 }, { a: [-54, -Va], b: [-55, -Va] },
  { a: [-55, -Va], b: [-55, Va], d: 3.6, L: ['g2'] },
  { a: [29.5, Va], b: [29.5, 12.5], d: 6, L: ['tennis'] }, { a: [29.5, 18], b: [29.5, 30.9], d: 6, L: ['velez', 'g9'], l: 1 },
  { a: [35, 30.9], b: [35, 18], d: 6, L: ['g3', 'even'], l: 1 }, { a: [35, 12.5], b: [35, Va], k: 3 },
  { a: [-24.9, 18], b: [-19.9, 18], k: 1 }, { a: [-19.9, 18], b: [23.5, 18], d: 5.8, L: ['bosi', 'velez', 'g5', 'g6', 'gb', 'rifle', 'g1'], l: 1 }, { a: [23.5, 18], b: [29.5, 18], k: 0 }, { a: [35, 18], b: [41, 18], k: 2 }, { a: [41, 18], b: [59, 18], d: 5.8, L: ['g0', 'ann', 'even'] },
  { a: [59, 18], b: [59, 12.5], k: 1 }, { a: [59, 12.5], b: [58, 12.5] }, { a: [58, 12.5], b: [35, 12.5], d: 4.85, L: ['g4', 'feria', 'ga', 'g7'] }, { a: [29.5, 12.5], b: [23.5, 12.5], k: 3 }, { a: [23.5, 12.5], b: [-24.9, 12.5], d: 4.85, L: ['g2', 'g8', 'lili', 'g0', 'koaj', 'g9', 'katz', 'g5'], l: 1 },
  { a: [-30.4, Va], b: [-30.4, 27.9], d: 6, L: ['g1', 'tennis', 'g4', 'g6'], l: 1 }, { a: [-24.9, 28.05], b: [-24.9, 18], d: 5, L: ['g7', 'ga'], l: 1 }, { a: [-24.9, 12.5], b: [-24.9, Va], k: 2 },
  { a: [25, -38], b: [25, -19], d: 5.8, L: ['gb', 'g2', 'leo'], l: 1 }, { a: [25, -19], b: [25, -11], d: 4.9, L: ['rifle'], l: 1 }, { a: [25, -11], b: [25, -Va], k: 0 },
  { a: [30.5, -Va], b: [30.5, -8.2], k: 3 }, { a: [30.5, -8.2], b: [30.5, -38], d: 5.6, L: ['g5', 'g1', 'katz', 'g3', 'g0'], l: 1 }, { a: [30.5, -38], b: [25, -38], d: 5, L: ['nike'], l: 1 },
  { a: [6, -19], b: [6, -7.7], d: 4.9, L: ['calza', 'puma'], l: 1 }, { a: [6, -7.7], b: [6, -Va], k: 1 }, { a: [20, -Va], b: [20, -10.9], d: 4.9, L: ['price'], l: 1 }, { a: [20, -10.9], b: [20, -19], k: 2 }];

/* ───────── la obra ───────── */
export function buildUnico() {
  if (!UNI.ready) return; const O = new Obra('unico'), M = materiales(), A = calcas(), K = kit(O), { p3 } = K, R = rnd(4127), zG = suelo(4690, 5130), zF = zG + .17, H = 7.35, zC = zF + H;
  const cal = A.mat(.8), cin = cal.clone(); cin.envMapIntensity = .3; cin.color.setScalar(.82); cin.emissiveIntensity = .3; M.LUZ.push([cin, .3, .5]); const D = O.buf(cal, false, 1), DI = O.buf(cin, false, 1), B = m => O.buf(m, m !== M.vid); TRK.nightMats = (TRK.nightMats || []).concat([cal, { userData: { night: 1 }, set emissiveIntensity(v) { for (const [m, dia, noche] of M.LUZ) m.emissiveIntensity = dia + (noche - dia) * v; } }]);
  /* piezas: caja al buffer, paño horizontal, calca entre dos puntos */
  const cubo = (m, c, z0, w, dp, h, d, t, bajo) => { const x = d[0] * w / 2, y = d[1] * w / 2, a = -d[1] * dp / 2, b = d[0] * dp / 2, Q = [[c[0] - x - a, c[1] - y - b], [c[0] + x - a, c[1] + y - b], [c[0] + x + a, c[1] + y + b], [c[0] - x + a, c[1] - y + b]], k = t || 3.2, X = B(m); for (let i = 0; i < 4; i++) K.pano(X, Q[i], Q[(i + 1) & 3], z0, z0 + h, z0 + h, k); X.quad(p3(Q[0], z0 + h), p3(Q[1], z0 + h), p3(Q[2], z0 + h), p3(Q[3], z0 + h), [0, 0, w / k, 0, w / k, dp / k, 0, dp / k]); if (bajo) X.quad(p3(Q[3], z0), p3(Q[2], z0), p3(Q[1], z0), p3(Q[0], z0), [0, 0, w / k, 0, w / k, dp / k, 0, dp / k]); };
  const plano = (m, Q, z, t, ab) => { const L = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]) / t, l = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]) / t, q = Q.map(p => p3(p, z)); if (ab) B(m).quad(q[3], q[2], q[1], q[0], [0, l, L, l, L, 0, 0, 0]); else B(m).quad(...q, [0, 0, L, 0, L, l, 0, l]); };
  const pega = (X, k, a, b, z, h) => X.quad(p3(a, z), p3(b, z), p3(b, z + h), p3(a, z + h), A.uv(k));
  const dos = (X, k, c, d, w, z, h) => { const a = [c[0] - d[0] * w / 2, c[1] - d[1] * w / 2], b = [c[0] + d[0] * w / 2, c[1] + d[1] * w / 2], n = [d[1] * .02, -d[0] * .02]; pega(X, k, [a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], z, h); pega(X, k, [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]], z, h); };
  const DU = [UX, UY], DV = [-UY, UX], T = { O, M, A, K, B, D, DI, cubo, plano, pega, dos, zG, R, P };

  porFuera(T); T.zF = zF; T.zC = zC; T.H = H; T.DU = DU; T.DV = DV;
  porDentro(T);
  UNI.motos = parqueos(T, UNI);

  const g = O.fin(); G.scene.add(g); UNI.group = g; UNI.tri = O.tri;
}

/* ───────── por fuera ───────── */
function porFuera({ O, M, A, K, B, D, cubo, pega, zG, R }) {
  const zb = zG - 1.2, zB = zG + 6.2, zT = zB + 2.28, zR = zT - .7, HP = 3.75, cj = caja(P0), n = P0.length, hueco = { 6: [51.8, 52.4], 7: [0, 4.85], 8: [29.5, 35], 11: [.5, 6.05] };
  let s = 0; for (let k = 0; k < n; k++) { const F = SIDE[k], L = F.L, hu = hueco[k], pa = (m, s0, s1, z0, z1, tu, tv) => { if (s1 - s0 < .02) return; const a = F.pt(s0, 0), b = F.pt(s1, 0); B(m).quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [(s + s0) / tu, (z0 - zb) / tv, (s + s1) / tu, (z0 - zb) / tv, (s + s1) / tu, (z1 - zb) / tv, (s + s0) / tu, (z1 - zb) / tv]); };
    if (hu) { pa(M.lad, 0, hu[0], zb, zB, 3.2, 3.2); pa(M.lad, Math.min(L, hu[1]), L, zb, zB, 3.2, 3.2); pa(M.lad, hu[0], Math.min(L, hu[1]), zG + HP, zB, 3.2, 3.2); } else pa(M.lad, 0, L, zb, zB, 3.2, 3.2);
    { const a = F.pt(0, 0), b = F.pt(L, 0); B(k < 3 || k > 9 ? M.bandaA : M.banda).quad([a[0], a[1], zB], [b[0], b[1], zB], [b[0], b[1], zB + 2], [a[0], a[1], zB + 2], [s / 19.2, 0, (s + L) / 19.2, 0, (s + L) / 19.2, 1, s / 19.2, 1]); }
    pa(M.azul, 0, L, zB + 2, zT, 2, 2); const m = F.pt(L / 2, .04); cubo(M.azul, m, zB - .12, L, .1, .12, F.d); if (L > 8) for (let q = 5.5; q < L - 2; q += 11) if (!hu || q < hu[0] - .6 || q > hu[1] + .6) cubo(M.lad, F.pt(q, .1), zG - .1, .5, .22, 6.18, F.d); s += L; }
  /* remate, cubierta blanca con cumbrera, franjas de luz sobre los corredores, equipos de aire y sus ductos */
  { const Q = corrido(P0, -.35), X = B(M.azul); for (let k = 0; k < n; k++) { const j = (k + 1) % n; X.quad([...P0[k], zT], [...P0[j], zT], [...Q[j], zT], [...Q[k], zT]); X.quad([...Q[j], zR], [...Q[k], zR], [...Q[k], zT], [...Q[j], zT]); } O.tapa(corrido(P0, -.3), null, zR, O.T.met, 2.4, cj); }
  const cub = (u0, u1, v0, v1, h, m) => cubo(m, P((u0 + u1) / 2, (v0 + v1) / 2), zR, u1 - u0, v1 - v0, h, [UX, UY], 2.4);
  cub(-52, 54, -.55, .55, .4, M.blanco); for (const [a, b, v] of [[-22, 56, 15.2], [-30, 22, -14]]) cub(a, b, v - .12, v + .12, .22, M.blanco); for (const u of [-40, -20, 0, 22, 44]) cub(u - .1, u + .1, -13, 24, .2, M.blanco);
  for (const [u0, u1, v0, v1] of CORR) { const lg = u1 - u0 > v1 - v0, L = lg ? u1 - u0 : v1 - v0; for (let q = 5; q < L - 3; q += 8.25) { if (lg) cub(u0 + q, u0 + q + 1.2, v0 + .4, v1 - .4, .16, M.claroT || (M.claroT = new THREE.MeshStandardMaterial({ color: 0xa9c4d2, roughness: .25, metalness: .2 }))); else cub(u0 + .4, u1 - .4, v0 + q, v0 + q + 1.2, .16, M.claroT); } }
  for (const [u, v, w] of [[-72, 20, 4], [-42, 21, 3.4], [6, 32, 4.4], [-31, 9, 3], [-48, 4, 3.4], [3, 21, 3], [40, 22, 4.4], [-3, -18, 3.4], [47, -8, 3], [19, -31, 4], [49, 8, 3]]) { const c = P(u, v); cubo(M.ducto, c, zR + .25, w, 2.4, 1.5, [UX, UY], 2); cyl(O.parts, [c[0] + .6, c[1]], zR + 1.75, .55, .55, .14, M.neg, 12, false); cub(u + w / 2, u + w / 2 + 4, v - .3, v + .3, .7, M.blanco); }

  /* vitrinas con marco y toldo de lona, persianas de servicio, pendones */
  const vit = (F, s, k, lona) => { const a = F.pt(s - 2.3, .12), b = F.pt(s + 2.3, .12), z = zG + .75; cubo(M.osc, F.pt(s, .05), z - .1, 4.8, .1, 2.7, F.d, 3, 1); pega(D, 'v' + k, a, b, z, 2.5); if (!lona) return; const X = B(lona), p = [F.pt(s - 2.6, .02), F.pt(s + 2.6, .02), F.pt(s + 2.6, 1.15), F.pt(s - 2.6, 1.15)], z1 = zG + 4.15, z0 = zG + 3.4; X.quad(K.p3(p[3], z0), K.p3(p[2], z0), K.p3(p[1], z1), K.p3(p[0], z1)); X.quad(K.p3(p[3], z0 - .28), K.p3(p[2], z0 - .28), K.p3(p[2], z0), K.p3(p[3], z0)); X.tri(K.p3(p[0], z0), K.p3(p[3], z0), K.p3(p[0], z1)); X.tri(K.p3(p[2], z0), K.p3(p[1], z0), K.p3(p[1], z1)); };
  const calca = (F, k, s, z, w, h, e) => pega(D, k, F.pt(s - w / 2, e || .1), F.pt(s + w / 2, e || .1), z, h), pers = (F, s) => { cubo(M.lad, F.pt(s, .06), zG + 3.8, 4, .2, .3, F.d); calca(F, 'pers', s, zG, 3.6, 3.8, .05); };
  for (const [F, L, c] of [[S_N, [6, 14.5, 23], M.lonaA], [S_NE, [6, 14.5, 23], M.lonaA], [S_NO, [19, 26.5], M.rojo], [S_NN, [12.5, 20.5], M.rojo], [S_E2, [12, 19.5, 27], M.lonaA], [S_E1, [44.5, 37.5, 30.5], M.lonaA]]) L.forEach((s, i) => vit(F, s, (i + F.L | 0) % 4, c));
  for (const [F, L] of [[S_E1, [6, 14]], [S_SO, [10, 19, 40]], [S_NN, [28.5, 34]], [S_O2, [8, 20]], [S_S, [12]]]) for (const s of L) pers(F, s);
  calca(S_NO, 'promo', 12.8, zG + 2.2, 2.1, 3.4); calca(S_NN, 'promo', 24.5, zG + 2.2, 2.1, 3.4); calca(S_O1, 'promo', 9, zG + 2.2, 2.1, 3.4);

  /* accesos: puerta corrediza de vidrio, dintel azul, marquesina y letrero */
  const acceso = (F, s0, s1, vuelo, gran) => { const c = (s0 + s1) / 2, w = s1 - s0; for (const s of [s0, s1]) cubo(M.lad, F.pt(s + (s === s0 ? -.35 : .35), .15), zG, .8, .7, HP + .5, F.d); cubo(M.azul, F.pt(c, .12), zG + HP - .5, w, .5, .55, F.d, 3, 1);
    for (const [a, b] of [[s0 + .1, s0 + w * .27], [s1 - w * .27, s1 - .1]]) for (const e of [-.16, -.26]) { const p = F.pt(a, e), q = F.pt(b, e); K.pano(B(M.vid), p, q, zG + .2, zG + HP - .5, zG + HP - .5, 3); for (const x of [a, b]) cubo(M.alu, F.pt(x, e), zG + .17, .07, .06, HP - .7, F.d); } K.pano(B(M.vid), F.pt(s0, -.2), F.pt(s1, -.2), zG + 2.7, zG + HP - .5, zG + HP - .5, 3); cubo(M.alu, F.pt(c, -.2), zG + 2.62, w, .1, .1, F.d, 3, 1);
    if (vuelo) { cubo(M.osc, F.pt(c, vuelo / 2 + .1), zG + HP + .2, w + 4, vuelo, .32, F.d, 3, 1); cubo(M.azul, F.pt(c, vuelo + .12), zG + HP + .16, w + 4.04, .05, .4, F.d); for (const q of [-1, 1]) { const p = F.pt(c + q * (w / 2 + 1.6), vuelo - .35); cyl(O.parts, p, zG, .11, .11, HP + .2, M.osc, 10); cyl(O.parts, p, zG, .2, .2, .5, M.ama, 10); } for (const q of [-1.6, 0, 1.6]) cubo(O.M.luz, F.pt(c + q, vuelo / 2), zG + HP + .17, .5, .5, .03, F.d, 3, 1); }
    cubo(M.blanco, F.pt(c, .12), zB - .15, gran + .8, .25, 2.4, F.d, 3, 1); calca(F, 'unico', c, zB + .02, gran, gran / 4, .28); };
  acceso(S_N, 29.5, 35, 3.4, 8); acceso(S_NN, .5, 6.05, 0, 7); acceso(S_E2, .05, 4.85, 2.2, 7);
  { const F = S_N; calca(F, 'manoG', 26.6, zG + 4.6, 3, 3.6, .3); calca(F, 'valla', 7.5, zB + .1, 5, 1.8, .14); }
  /* voladizo blanco que une los dos paños del rincón del noroccidente */
  { const a = S_NO.pt(S_NO.L - 9, 0), b = S_NN.pt(11, 0), c = [4681, 5162], e = [(a[0] + b[0]) / 2 - 1.5, (a[1] + b[1]) / 2 + 3]; for (const z of [zG + 4.3, zG + 4.75]) B(M.blanco).quad(...[c, b, e, a].map(p => K.p3(p, z))); const Q = [c, b, e, a]; for (let k = 0; k < 4; k++) K.pano(B(M.azul), Q[(k + 1) % 4], Q[k], zG + 4.3, zG + 4.75, zG + 4.75, 2); cyl(O.parts, [e[0] + .5, e[1] - .8], zG, .14, .14, 4.3, M.osc, 10); }

  /* andén en todo el contorno; al norte, jardineras de ladrillo con seto, prado, sardinel pintado y bahía de asfalto */
  O.losa(corrido(P0, 3.2), [P0.slice().reverse()], .14, M.conc, 2.2, null, 6);
  const tira = (F, s0, s1, e0, e1) => [F.pt(s0, e0), F.pt(s0, e1), F.pt(s1, e1), F.pt(s1, e0)];
  for (const [F, s0, s1] of [[S_N, 1, 26], [S_NE, 2, 30], [S_NO, 1, 9]]) { O.losa(tira(F, s0, s1, 3.2, 7.6), null, .12, M.pasto, 5, null, 6); const L = s1 - s0, c = (s0 + s1) / 2; cubo(M.lad, F.pt(c, 1.5), zG, L, 1.1, .7, F.d); cubo(M.seto, F.pt(c, 1.5), zG + .7, L - .2, .9, .5, F.d, 1.6); cubo(M.seto, F.pt(c, 6.9), zG, L, .6, .5, F.d, 1.6); cubo(M.sard, F.pt(c, 7.75), zG - .1, L, .2, .36, F.d, 2); }
  for (const [F, s0, s1] of [[S_N, 26, S_N.L], [S_NE, 0, 2]]) O.losa(tira(F, s0, s1, 0, 7.6), null, .165, M.adoq, 2.4, null, 6); O.losa(tira(S_NO, 9, S_NO.L, .2, 6.5), null, .165, M.adoq, 2.4, null, 6); O.losa(tira(S_NN, 0, 22, .2, 6.5), null, .16, M.adoq, 2.4, null, 6); O.losa(tira(S_E2, 0, 5, .1, 3.2), null, .165, M.adoq, 2.4, null, 6);
  for (const F of [S_N, S_NE]) O.losa(tira(F, 0, F.L, 7.6, 13.5), null, .07, M.asf, 6, null, 6);
  cubo(M.sard, S_NO.pt((9 + S_NO.L - 6) / 2, 6.6), zG - .1, S_NO.L - 15, .22, .36, S_NO.d, 2); cubo(M.sard, S_NN.pt(14, 6.6), zG - .1, 16, .22, .36, S_NN.d, 2);
  /* resalto amarillo, bolardos rojos, señales, canecas y conos */
  for (let k = 0; k < 9; k++) cubo(M.pinA, S_NE.pt(3.5, 7.9 + k * .62), zG + .02, 1.1, .4, .1, S_NE.d);
  for (let k = 0; k < 7; k++) { const p = S_N.pt(27.5 + k * 1.7, 7.2); cyl(O.parts, p, zG, .07, .07, .85, M.rojo, 8); cyl(O.parts, p, zG + .6, .075, .075, .1, M.blanco, 8, false); }
  for (const [F, s, k, w, h] of [[S_NO, 9.8, 'pp', 1, 1.3], [S_N, 25.4, 'nopar', .7, .7], [S_NN, 11, 'nopar', .7, .7]]) { const p = F.pt(s, 6.1); cyl(O.parts, p, zG, .05, .05, 2.4 + h, M.osc, 8); const a = F.pt(s - w / 2, 6.17), b = F.pt(s + w / 2, 6.17), c = F.pt(s - w / 2, 6.03), d = F.pt(s + w / 2, 6.03); pega(D, k, a, b, zG + 2.3, h); pega(D, k, d, c, zG + 2.3, h); }
  for (const p of [S_N.pt(28.2, 1.2), S_NN.pt(7.6, 1.2), S_E2.pt(6.2, 1.2)]) { cyl(O.parts, p, zG + .14, .24, .24, .8, M.inox, 12); cyl(O.parts, p, zG + .94, .25, .18, .12, M.inox, 12, false); }
  /* motos arrimadas al costado occidental */
  { const L = []; for (let k = 0; k < 14; k++) L.push([S_NN.pt(13 + k * .95, 5.1), zG + .17, [S_NN.n[0] + .15 * (R() - .5), S_NN.n[1]]]); UNI.motosO = L; }
}

/* ───────── por dentro ───────── */
function porDentro({ O, M, A, K, B, DI, cubo, plano, pega, dos, zF, zC, H, R, DU, DV }) {
  const { p3 } = K, ZL = 3.42, rect = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], ej = { uv };
  O.tapa(corrido(P0, -.05), null, zF, M.gres, 2.4, ej);
  const CABEZA = new THREE.SphereGeometry(1, 8, 6);
  const maniqui = (p, z, d, i) => { const r = M.ropa[i % 8], q = M.ropa[(i * 3 + 1) % 8], n = [-d[1], d[0]]; cubo(M.gris, p, z, .5, .5, .12, d); for (const s of [-.09, .09]) cyl(O.parts, [p[0] + n[0] * s, p[1] + n[1] * s], z + .12, .055, .085, .8, q, 6, false); cyl(O.parts, p, z + .9, .15, .2, .56, r, 7, false); for (const s of [-.23, .23]) cyl(O.parts, [p[0] + n[0] * s, p[1] + n[1] * s], z + .82, .035, .05, .6, r, 5, false); cyl(O.parts, p, z + 1.46, .05, .05, .1, M.mani, 6, false); { const m = new THREE.Mesh(CABEZA, M.mani); m.scale.set(.092, .125, .1); m.position.set(p[0], z + 1.65, -p[1]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); } };
  const perchero = (p, z, d, i) => { const a = [p[0] - d[0] * .75, p[1] - d[1] * .75], b = [p[0] + d[0] * .75, p[1] + d[1] * .75]; for (const s of [-.17, .17]) { const n = [-d[1] * s, d[0] * s], x = [a[0] + n[0], a[1] + n[1]], y = [b[0] + n[0], b[1] + n[1]]; if (s < 0) pega(DI, 'perch' + i % 4, x, y, z + .45, .95); else pega(DI, 'perch' + (i + 1) % 4, y, x, z + .45, .95); } cubo(M.osc, p, z + 1.4, 1.6, .05, .05, d); for (const q of [a, b]) cubo(M.osc, q, z, .05, .5, .06, d), cubo(M.osc, q, z, .05, .05, 1.45, d); };
  const mesaV = (p, z, d, i) => { cubo(M.mad, p, z, 1.3, .7, .75, d); for (let k = 0; k < 4; k++) cubo(M.ropa[(i + k * 3) % 8], [p[0] + d[0] * (k - 1.5) * .3, p[1] + d[1] * (k - 1.5) * .3], z + .75, .24, .45, .06 + (k % 3) * .06, d); };

  /* un local: s a lo ancho del frente, e hacia el fondo */
  const local = (q, d, nr, s0, s1, fo, k, i, lad) => {
    const [, , , tipo] = LOC[k], w = s1 - s0, c = (s0 + s1) / 2, z = zF + .012, h = ZL, Q = [q(s0, 0), q(s1, 0), q(s1, fo), q(s0, fo)]; UNI.locales++;
    plano(i % 3 ? M.cerP : M.madP, Q, z, 2.4); plano(M.cielo, Q, zF + h, 2.4, 1);
    for (const [s, sg] of [[s0 + .04, 1], [s1 - .04, -1]]) { const a = q(s, 0), b = q(s, fo); K.pano(B(M.pared), sg > 0 ? b : a, sg > 0 ? a : b, zF, zF + h, zF + h, 3); const x = q(s + sg * .03, fo - .3), y = q(s + sg * .03, Math.max(1.3, fo - 3.9)); pega(DI, 'e' + tipo + i % 2, sg > 0 ? y : x, sg > 0 ? x : y, zF + .1, 2.3); }
    pega(DI, 'f' + tipo + i % (tipo === 'ropa' ? 3 : 2), q(s0, fo), q(s1, fo), zF, h);
    /* frente: aviso, zócalo, vidrios, puerta abierta y parales. Uno de cada cinco va del todo abierto */
    const wi = w - .5, ab = i % 5 === 4, lp = ab ? wi : 1.7, cp = ab ? c : i % 2 ? c : s0 + .25 + .6 + lp / 2 + (i % 4 ? 0 : wi - lp - 1.2), za = zF + 2.7, zs = .8;
    cubo(M.oscI, q(c, .02), za, wi, .24, zs, d, 3, 1); { const a = Math.min(wi - .1, 4.6), hs = a * .18; pega(DI, 'a_' + k, q(c - a / 2, -.12), q(c + a / 2, -.12), za + (zs - hs) / 2, hs); }
    for (const [a, b] of [[c - wi / 2, cp - lp / 2], [cp + lp / 2, c + wi / 2]]) { if (b - a < .15) continue; cubo(M.gris, q((a + b) / 2, .06), zF, b - a, .16, .16, d); K.pano(B(M.vid), q(a, .06), q(b, .06), zF + .16, za, za, 3); for (const x of [a, b]) cubo(M.alu, q(x, .06), zF, .06, .08, 2.7, d);
      const l = b - a; for (let m = 0, t = Math.floor(l / 1.05); m < t; m++) { const p = q(a + l * (m + .5) / t, .62); if ((m + i) % 3 === 2 && tipo !== 'zapa') dos(DI, ['r50', 'r60', 'r30'][(i + m) % 3], q(a + l * (m + .5) / t, .2), d, .55, zF + .9, 1.18); else if (tipo === 'ropa') maniqui(p, z, nr, i + m * 3); else mesaV(p, z, d, i + m); } }
    /* mercancía en el centro */
    if (fo > 4.5) { const e = fo * .56; if (tipo === 'ropa') for (let x = s0 + 1.35; x < s1 - 1; x += 2.1) perchero(q(x, e), z, d, i + (x | 0)); else for (let x = s0 + 1.35; x < s1 - 1; x += 2.1) mesaV(q(x, e), z, d, i + (x | 0)); }
  };
  /* los frentes, uno por uno */
  let nl = 0; for (const f of FR) {
    const a = P(f.a[0], f.a[1]), b = P(f.b[0], f.b[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nr = [d[1], -d[0]], q = (s, e) => [a[0] + d[0] * s - nr[0] * e, a[1] + d[1] * s - nr[1] * e];
    const pil = s => { cubo(f.l ? M.ladI : M.pared, q(s, .02), zF, .5, .34, 3.72, d, 1.6); if (!f.l) cubo(M.ladI, q(s, .02), zF, .54, .38, .42, d, 1.6); };
    K.pano(B(M.pared), a, b, zF + (f.L ? 3.45 : 0), zC, zC, 3); if (f.l) cubo(M.gris, q(L / 2, -.02), zF + 3.72, L, .12, .1, d, 3, 1);
    plano(M.cenefa, [q(.1, -.62), q(L - .1, -.62), q(L - .1, -.5), q(.1, -.5)], zF + .006, 2);
    if (f.L) { const n = f.L.length, w = L / n; for (let k = 0; k <= n; k++) if (k < n || !f.junto) pil(k === 0 ? .25 : k === n ? L - .25 : k * w); f.L.forEach((k, i) => local(q, d, nr, i * w, (i + 1) * w, f.d, k, nl++, f.l)); }
    else if (L > 4) { cubo(M.ladI, q(L / 2, -.07), zF, L - .1, .16, 1, d, 1.6); const n = Math.max(1, Math.floor(L / 2.6)); for (let i = 0; i < n; i++) { const c = L * (i + .5) / n; pega(DI, 'af' + (f.k + i) % 4, q(c - .72, -.08), q(c + .72, -.08), zF + 1.12, 2.07); } }
  }

  /* cubierta por dentro: lámina oscura, franjas de luz, cerchas blancas, correas, ducto y lámparas */
  const trecho = ([u0, u1, v0, v1]) => { const lg = u1 - u0 > v1 - v0, L = lg ? u1 - u0 : v1 - v0, w = lg ? v1 - v0 : u1 - u0, X = (l, t) => lg ? P(u0 + l, v0 + t) : P(u0 + t, v0 + l), dl = lg ? DU : DV, dt = lg ? DV : DU, zc = zC - .02, z0 = zF + 5.55, z1 = zC - .45;
    { const q = [X(0, 0), X(L, 0), X(L, w), X(0, w)].map(p => p3(p, zc)); B(M.enves).quad(q[0], q[3], q[2], q[1], [0, 0, 0, w / 2, L / 2, w / 2, L / 2, 0]); }
    for (let l = 5; l < L - 3; l += 8.25) cubo(M.claro, X(l + .6, w / 2), zc - .04, lg ? 1.2 : w - .8, lg ? w - .8 : 1.2, .02, DU, 3, 1);
    const n = Math.max(1, Math.round(L / 5.5)), m = w > 8 ? 8 : 4; for (let k = 0; k < n; k++) { const l = L * (k + .5) / n, bm = (t0, y0, t1, y1, g) => beam(O.parts, p3(X(l, t0), y0), p3(X(l, t1), y1), g, g, M.cercha, false); bm(0, z0, w, z0, .11); bm(0, z1, w, z1, .11); for (let j = 0; j < m; j++) bm(w * j / m, j & 1 ? z1 : z0, w * (j + 1) / m, j & 1 ? z0 : z1, .06);
      for (const t of w > 8 ? [w * .2, w * .5, w * .8] : [w * .5]) { const p = X(Math.min(L - 1, l + L / n / 2 - .4), t); cubo(M.tubo, p, zF + 5.05, 1.7, .1, .06, dl, 3, 1); for (const s of [-.7, .7]) beam(O.parts, p3([p[0] + dl[0] * s, p[1] + dl[1] * s], zF + 5.1), p3([p[0] + dl[0] * s, p[1] + dl[1] * s], z0), .015, .015, M.cercha, false); } }
    for (const t of [w * .25, w * .75]) beam(O.parts, p3(X(0, t), zC - .2), p3(X(L, t), zC - .2), .08, .14, M.cercha, false);
    if (L > 30) { const r = .34, N = 10, t0 = w * .22, zz = zF + 6.15, V = B(M.ducto), a = X(1, t0), b = X(L - 1, t0); for (let j = 0; j < N; j++) { const f = x => [Math.cos(x * 6.2832 / N) * r, Math.sin(x * 6.2832 / N) * r], p = f(j), q = f(j + 1), g = (o, c) => [o[0] + dt[0] * c[0], o[1] + dt[1] * c[0], zz + c[1]]; V.quad(g(a, p), g(b, p), g(b, q), g(a, q)); } for (let l = 4; l < L; l += 11) cubo(M.ducto, X(l, t0), zz - .62, .5, .5, .35, dl, 3, 1); } };
  CORR.forEach(trecho);

  /* pendones, palmas en matera, bancas, canecas, exhibidores, guías */
  const palma = (p, z, h) => { cyl(O.parts, p, z, .5, .62, .85, M.neg, 18); cyl(O.parts, p, z + .82, .56, .56, .04, M.tronco, 14, false); cyl(O.parts, p, z + .8, .13, .09, h, M.tronco, 8, false); const zz = z + .8 + h, X = B(M.hoja); for (let k = 0; k < 13; k++) { const a = k * 2.4, l = 1.25 + R() * .45, up = .55 - (k % 3) * .35, e = [Math.cos(a), Math.sin(a)], n = [-e[1], e[0]], pt = (t, s) => { const r = l * t, g = .24 * Math.sin(Math.min(1, t * 1.15) * 3.05) + .02; return [p[0] + e[0] * r + n[0] * g * s, p[1] + e[1] * r + n[1] * g * s, zz + up * t * 1.6 - 1.25 * t * t - Math.abs(s) * .07]; }; for (let j = 0; j < 5; j++) { const t0 = j / 5, t1 = (j + 1) / 5; for (const s of [-1, 1]) X.quad(pt(t0, 0), pt(t1, 0), pt(t1, s), pt(t0, s)); } } };
  const banca = (p, d) => { const n = [-d[1], d[0]]; for (let k = 0; k < 5; k++) cubo(M.amaI, [p[0] + n[0] * (k - 2) * .1, p[1] + n[1] * (k - 2) * .1], zF + .42, 1.8, .075, .04, d, 3, 1); for (let k = 0; k < 3; k++) cubo(M.amaI, [p[0] + n[0] * .27, p[1] + n[1] * .27], zF + .55 + k * .13, 1.8, .04, .09, d, 3, 1); for (const s of [-.75, .75]) cubo(M.osc, [p[0] + d[0] * s, p[1] + d[1] * s], zF, .06, .5, .42, d); };
  const caneca = p => { cyl(O.parts, p, zF, .2, .2, .75, M.inox, 12, false); cyl(O.parts, p, zF + .75, .2, .1, .14, M.inox, 12, false); };
  for (const [u0, u1, v] of [[-50, 52, 0], [-20, 56, 15.25]]) { let i = 0; for (let u = u0 + 3; u < u1; u += 8.6, i++) { if ((u > 27 && u < 37) || (v === 0 && u > 5 && u < 21 && i % 2)) continue; dos(DI, 'pend', P(u, v), DV, .8, zF + 3.35, 2.3); beam(O.parts, p3(P(u, v - .45), zF + 5.66), p3(P(u, v + .45), zF + 5.66), .03, .03, M.osc, false); const c = P(u + 4.3, v); if (i % 3 === 0) palma(c, zF, 2.3 + R() * .6); else if (i % 3 === 1) { banca(P(u + 4.3, v + .1), DU); caneca(P(u + 5.7, v)); } else { maniqui(P(u + 4, v), zF, DV, i * 3); maniqui(P(u + 4.75, v), zF, [-DV[0], -DV[1]], i * 5 + 1); dos(DI, ['r50', 'r30', 'r60'][i % 3], P(u + 5.6, v), DU, .7, zF + .25, 1.5); } } }
  for (const [u, v] of [[32.25, 21.5], [-27.65, 21], [-27.65, 9], [27.75, -13], [27.75, -29]]) { palma(P(u, v), zF, 2.5); banca(P(u, v + 2.4), DU); dos(DI, 'pend', P(u, v - 3), DU, .8, zF + 3.35, 2.3); }
  for (const [u, v, d, k, w] of [[32.25, 27.5, DU, 'guia', 2.2], [-27.65, 25, DU, 'guia', 2.2], [53, 0, DV, 'salida', .9], [32.25, 29.4, DU, 'salida', .9], [-27.65, 27, DU, 'salida', .9], [27.75, -22, DU, 'banos', 1.6]]) { const c = P(u, v); dos(DI, k, c, d, w, zF + 3.1, A.m[k][1] * w / A.m[k][0]); for (const s of [-.4, .4]) beam(O.parts, p3([c[0] + d[0] * w * s, c[1] + d[1] * w * s], zF + 3.4), p3([c[0] + d[0] * w * s, c[1] + d[1] * w * s], zF + 5.6), .015, .015, M.osc, false); }
  /* punto de información, frente a la plazoleta */
  { const c = P(23.8, .1); for (const [du, dv, w, d] of [[0, -.75, 2, DU], [0, .75, 2, DU], [-.95, 0, 1.5, DV]]) { const p = P(23.8 + du, .1 + dv); cubo(M.pared, p, zF, w, .12, 1, d); cubo(M.mad, p, zF + 1, w + .1, .4, .05, d, 3, 1); } cubo(M.azul, c, zF + 2.7, 2.2, 1.8, .45, DU, 3, 1); for (const [a, b] of [[-1, -.8], [1, -.8], [1, .8], [-1, .8]]) cubo(M.alu, P(23.8 + a, .1 + b), zF, .06, .06, 2.7, DU); for (const s of [-1, 1]) { const x = P(23.8 - s * -.9, .1 + s * .92), y = P(23.8 - s * .9, .1 + s * .92); pega(DI, 'info', x, y, zF + 2.72, .4); } }

  /* plazoleta de comidas: puestos al fondo con mostrador naranja, mesas de madera y sillas verdes, columnas de ladrillo */
  { const v = -19; COMIDA.forEach((c, k) => { const u0 = 20 - k * 3.5, u1 = u0 - 3.5, m = (u0 + u1) / 2; pega(DI, 'c' + k, P(u0 - .05, v - 2), P(u1 + .05, v - 2), zF, 3.4); for (const u of [u0, u1]) cubo(M.ladI, P(u, v - .95), zF, .3, 2.1, 3.5, DU, 1.6); cubo(M.nar, P(m, v - .1), zF, 3.2, .6, 1.02, DU); cubo(M.pared, P(m, v - .05), zF + 1.02, 3.2, .8, .06, DU, 3, 1); cubo(M.vid, P(m - .6, v - .15), zF + 1.08, 1.6, .5, .4, DU); for (let q = 0; q < 4; q++) cubo(M.ropa[(q * 2 + k) % 8], P(m - 1.1 + q * .32, v - .2), zF + 1.09, .22, .3, .1, DU); }); plano(M.cielo, [P(6, v - 2), P(20, v - 2), P(20, v), P(6, v)], zF + 3.5, 2.4, 1); K.pano(B(M.pared), P(20, v), P(6, v), zF + 3.5, zC, zC, 3); pega(DI, 'comidas', P(15.4, v + .06), P(10.6, v + .06), zF + 4, .84); }
  const silla = (p, d) => { cubo(M.verS, p, zF + .43, .42, .42, .05, d, 3, 1); const b = [p[0] - d[1] * .2, p[1] + d[0] * .2]; cubo(M.verS, b, zF + .55, .42, .04, .36, d); for (const [x, y] of [[-.18, -.18], [.18, -.18], [.18, .18], [-.18, .18]]) cubo(M.verS, [p[0] + d[0] * x - d[1] * y, p[1] + d[1] * x + d[0] * y], zF, .035, .035, .45, d); };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const u = 8.4 + i * 3.1, v = -16 + j * 3.4; cubo(M.mad, P(u, v), zF + .72, .8, .8, .05, DU, 3, 1); cyl(O.parts, P(u, v), zF, .05, .05, .72, M.osc, 7, false); cubo(M.osc, P(u, v), zF, .55, .55, .03, DU); silla(P(u, v + .68), DU); silla(P(u, v - .68), [-DU[0], -DU[1]]); if ((i + j) % 2) { silla(P(u + .68, v), [-DV[0], -DV[1]]); silla(P(u - .68, v), DV); } }
  for (const [u, v] of [[6.3, -Va], [13, -Va], [19.7, -Va]]) cubo(M.ladI, P(u, v), zF, .6, .6, H, DU, 1.6); for (const [u, v] of [[7, -4.2], [19, -4.2], [18.9, -17.6]]) palma(P(u, v), zF, 2.1);
}
