/* Los dos centros comerciales de Dosquebradas, hechos a mano: Único (outlet, en Milán, sobre la diagonal 25F) y El Progreso
   (avenida Simón Bolívar con calle 43, junto al intercambiador de Megabús).

   De dónde sale cada cosa:
   · plantas, parqueaderos y qué hay dentro: OpenStreetMap (vías 318161613 Único; 318161601 El Progreso, 318161611 Metro y 318161612
     Olímpica), pasadas a metros del mapa del juego;
   · cubiertas (cumbrera, lucernarios, equipos de aire, carpas del parqueadero): la foto aérea (Esri World Imagery);
   · fachadas, alturas, colores y rótulos: Street View. Único es de ladrillo a la vista con una franja de damero azul y blanco bajo un
     remate azul, vitrinas con cenefa azul, marquesina oscura sobre los accesos, el letrero «ÚNICO C.C. OUTLET» sobre paño blanco, el
     aviso amarillo de la esquina y la valla roja «unico.com.co» del parqueadero. El Progreso es blanco, con la bóveda rebajada de la
     entrada sobre columnas verdes en forma de árbol, los rótulos de la fachada (SaludTotal, Happylandia, Royal Films, Metro, Bodytech,
     CFA y el del propio centro), la portada amarilla del parqueadero, la plazoleta de losetas con su prado, palmas y árboles
     recortados, y el ala de la avenida, gris carbón, con el gran rótulo de Metro y la marquesina de la bahía.
   Aproximado: lo que no se ve desde la calle (el costado oriental de Único y su acceso desde el parqueadero, los costados de servicio,
   el almacén Metro por detrás y la Olímpica), las alturas (medidas a ojo contra carros y personas: 8,5 m Único, 8 m El Progreso,
   11,5 m el ala) y los rótulos, que son letras corrientes con los colores de cada marca, no sus logotipos. */
import * as THREE from 'three';
import { W, M as META } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex, ring } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, explanadas, caja, corrido, centro, bbox, dentro, dlinea, hash, rnd, suelo, siembra } from './bloques.js';
import { MILAN } from './milandata.js';

export const CCS = { ready: false, tri: 0, ocultos: 0, carros: 0 };

/* ───────── plantas (antihorarias, en metros del mapa) ───────── */
const UNICO = [[4618, 5167], [4634, 5145], [4659, 5113], [4666, 5111], [4710, 5082], [4712, 5085], [4732, 5071], [4755, 5118], [4769, 5149], [4730, 5156], [4708, 5178], [4681, 5162], [4643, 5168], [4643, 5170], [4624, 5172]];
const U_PQ1 = [[4801, 5148], [4794, 5149], [4789, 5150], [4772, 5152], [4756, 5118], [4738, 5083], [4766, 5070], [4784, 5106]];   /* parqueadero pegado al costado oriental */
const U_PQ2 = [[4815, 5152], [4795, 5102], [4793, 5099], [4767, 5049], [4846, 5038], [4860, 5144]];                             /* lote de parqueo del otro lado de la calle */
const U_CARPAS = [[4788.5, 5126.5, .37, .93, 2.5, 6.2], [4782.7, 5114, .37, .93, 2.6, 5.6], [4766, 5108.5, -.894, .447, 1.9, 4.6]], U_VALLA = [4787.5, 5142], U_CASETA = [4781, 5148.5];   /* carpas y caseta: las plantas que trae OpenStreetMap dentro del parqueadero */
const PG = [[5722, 5944], [5716, 5944], [5710, 5934], [5714, 5933], [5693, 5908], [5673, 5907], [5648, 5918], [5618, 5889], [5621, 5886], [5611, 5876], [5633, 5855], [5640, 5850], [5650, 5858], [5686, 5828], [5687, 5830], [5709, 5812], [5711, 5815], [5713, 5814], [5723, 5826], [5721, 5828], [5731, 5842], [5744, 5858], [5750, 5867], [5746, 5871], [5743, 5879], [5744, 5888], [5751, 5901], [5756, 5908], [5757, 5915], [5755, 5922], [5750, 5928], [5736, 5936], [5735, 5934]];
const P_ALA = [[5611, 5876], [5633, 5855], [5670, 5893], [5648, 5918], [5618, 5889], [5621, 5886]];                              /* el ala de la avenida (Metro abajo, Bodytech arriba) */
const P_METRO = [[5650, 5858], [5640, 5850], [5616, 5825], [5619, 5823], [5611, 5797], [5653, 5764], [5669, 5784], [5675, 5779], [5665, 5766], [5670, 5762], [5690, 5788], [5692, 5787], [5713, 5814], [5711, 5815], [5709, 5812], [5687, 5830], [5686, 5828]];
const P_OLI = [[5638, 5848], [5620, 5866], [5605, 5851], [5600, 5855], [5596, 5851], [5600, 5846], [5587, 5833], [5606, 5815]];
const P_NAVE = [[5669, 5905], [5674, 5846], [5698, 5850], [5695, 5906]];                                                        /* la nave central, más alta, con su lucernario */
const P_LUC = [[[5678.5, 5902], [5682.5, 5851], [5689.5, 5851.5], [5685.5, 5902.3]], [[5699.7, 5910.9], [5704.3, 5907.1], [5724.3, 5931.1], [5719.7, 5934.9]], [[5702.9, 5894.1], [5707.1, 5889.9], [5735.1, 5917.9], [5730.9, 5922.1]]];
const P_PLAZA = [[5646, 5921], [5648, 5918], [5673, 5907], [5693, 5908], [5712, 5932], [5708, 5936], [5713, 5946], [5694, 5969]];   /* la plazoleta de la entrada */
const P_PRADO = [[5654.6, 5929.3], [5660.9, 5922.9], [5696, 5958.3], [5689.7, 5964.8]];                                          /* su prado, del lado de la avenida */

/* un lado de una planta: a → b en sentido antihorario, de modo que el exterior queda a la derecha y, visto desde fuera, a está a la izquierda */
function lado(a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [d[1], -d[0]]; return { a, b, L, d, n, pt: (s, e) => [a[0] + d[0] * s + n[0] * (e || 0), a[1] + d[1] * s + n[1] * (e || 0)] }; }
const UF = { n: lado([4769, 5149], [4730, 5156]), ne: lado([4730, 5156], [4708, 5178]), nw: lado([4708, 5178], [4681, 5162]), nn: lado([4681, 5162], [4643, 5168]), e2: lado([4755, 5118], [4769, 5149]), e1: lado([4732, 5071], [4755, 5118]), sw: lado([4666, 5111], [4710, 5082]) };
const PF = { tip: lado([5716, 5944], [5710, 5934]), rot: lado([5714, 5933], [5693, 5908]), boca: lado([5693, 5908], [5673, 5907]), prog: lado([5673, 5907], [5648, 5918]), av: lado([5648, 5918], [5618, 5889]), met: lado([5621, 5886], [5611, 5876]), so: lado([5611, 5876], [5633, 5855]), oli: lado([5600, 5846], [5587, 5833]) };
const BOCA = { c: PF.boca.pt(PF.boca.L / 2, 0), e: PF.boca.n, hw: 15, v0: -8, v1: 14 };   /* la bóveda de la entrada */
const tira = (F, s0, s1, e0, e1) => [F.pt(s0, e0), F.pt(s0, e1), F.pt(s1, e1), F.pt(s1, e0)];

/* ───────── materiales ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const txt = (c, s, x, y, px, col, f, al) => { c.font = (f || 'bold') + ' ' + px + 'px Arial, Helvetica, sans-serif'; c.fillStyle = col; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };
class Atlas {
  constructor(n) { this.n = n; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = n; this.c = this.cv.getContext('2d'); this.c.fillStyle = '#fff'; this.c.fillRect(0, 0, n, n); this.x = 2; this.y = 2; this.rh = 0; this.R = {}; }
  add(k, w, h, draw) { if (this.x + w + 2 > this.n) { this.x = 2; this.y += this.rh + 6; this.rh = 0; } const c = this.c; c.save(); c.translate(this.x, this.y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(c, w, h); c.restore(); const e = .6 / this.n; this.R[k] = [this.x / this.n + e, 1 - (this.y + h) / this.n + e, (this.x + w) / this.n - e, 1 - this.y / this.n - e]; this.x += w + 6; this.rh = Math.max(this.rh, h); }
  uv(k) { const r = this.R[k]; return [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]]; }
}
function rotulos() {
  const A = new Atlas(2048), bl = (c, w, h, col) => { c.fillStyle = col || '#f4f3ee'; c.fillRect(0, 0, w, h); };
  const mano = (c, x, y, r) => { c.fillStyle = '#f6c81e'; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); c.fillStyle = '#e0a800'; c.beginPath(); c.arc(x, y, r * .62, 0, 6.2832); c.fill(); c.fillStyle = '#fbe37a'; c.fillRect(x - r * .12, y - r * .62, r * .3, r * .7); c.fillRect(x - r * .42, y - r * .08, r * .84, r * .5); };
  const metro = (c, x, y, r, sub) => { c.fillStyle = '#f7c600'; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); txt(c, 'Metro', x, y - r * .06, r * .58, '#d6231c', 'bold'); if (sub) txt(c, 'cencosud', x, y + r * .42, r * .2, '#1b4fa0', 'bold'); };
  /* Único */
  A.add('unico', 512, 128, (c, w, h) => { bl(c, w, h); mano(c, 70, 62, 48); txt(c, 'ÚNICO', 300, 50, 86, '#1e4fa8', 'italic 900'); txt(c, 'C.C. OUTLET', 330, 106, 30, '#d8261c', 'bold'); });
  A.add('komprar', 576, 96, (c, w, h) => { bl(c, w, h, '#f5c400'); c.fillStyle = '#d6231c'; c.beginPath(); c.moveTo(60, 14); c.lineTo(82, 14); c.lineTo(58, 84); c.lineTo(36, 84); c.fill(); txt(c, 'komprar', 320, 50, 78, '#d6231c', 'italic 900'); });
  A.add('valla', 512, 192, (c, w, h) => { bl(c, w, h, '#d9382a'); mano(c, 78, 96, 54); txt(c, 'unico.com.co', 305, 96, 62, '#ffffff', 'italic 900'); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, h - 6, w, 6); });
  A.add('pe', 96, 96, (c, w, h) => { bl(c, w, h, '#1f5fae'); txt(c, 'P', w / 2, h / 2 + 4, 78, '#ffffff', '900'); });
  /* El Progreso */
  A.add('progreso', 704, 144, (c, w, h) => { bl(c, w, h); const C = ['#e8452c', '#f4b61a', '#3aa655', '#3b6fc4', '#8a3fa0', '#f08a1c', '#2fa7b8', '#c9367a'], x0 = 14, y0 = 20, s = 104; for (let k = 0; k < 8; k++) { const a0 = k * Math.PI / 4, a1 = a0 + Math.PI / 4; c.fillStyle = C[k]; c.beginPath(); c.moveTo(x0 + s / 2, y0 + s / 2); c.lineTo(x0 + s / 2 + Math.cos(a0) * s * .7, y0 + s / 2 + Math.sin(a0) * s * .7); c.lineTo(x0 + s / 2 + Math.cos(a1) * s * .7, y0 + s / 2 + Math.sin(a1) * s * .7); c.fill(); } c.clearRect(0, 0, 0, 0); c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, w, y0); c.fillRect(0, y0 + s, w, h); c.fillRect(0, 0, x0, h); c.fillRect(x0 + s, 0, 6, h);
    txt(c, 'El Progreso', 385, 74, 92, '#2f5fb5', 'bold'); c.strokeStyle = '#2f5fb5'; c.lineWidth = 9; c.beginPath(); c.arc(660, 72, 26, 0, 6.2832); c.stroke(); c.fillStyle = '#2f5fb5'; c.beginPath(); c.arc(660, 72, 9, 0, 6.2832); c.fill(); });
  A.add('cfa', 160, 80, (c, w, h) => { bl(c, w, h); c.fillStyle = '#2a5caa'; c.fillRect(6, 6, w - 12, h - 12); txt(c, 'CFA', w / 2, h / 2 + 2, 52, '#ffffff', '900'); });
  A.add('royal', 320, 128, (c, w, h) => { bl(c, w, h); txt(c, 'ROYAL', w / 2, 36, 58, '#1d2f7a', '900'); txt(c, 'FILMS', w / 2, 94, 58, '#1d2f7a', '900'); });
  A.add('happy', 448, 64, (c, w, h) => { bl(c, w, h); txt(c, 'HAPPYLANDIA', w / 2, h / 2 + 2, 52, '#2a55b8', '900'); });
  A.add('salud', 320, 64, (c, w, h) => { bl(c, w, h); txt(c, 'SaludTotal', w / 2, h / 2 + 2, 48, '#1b3a7a', 'italic bold'); c.fillStyle = '#f2a900'; c.fillRect(40, h - 9, w - 80, 4); });
  A.add('metro', 192, 192, (c, w, h) => { bl(c, w, h); metro(c, w / 2, h / 2, 88, true); });
  A.add('metroG', 384, 320, (c, w, h) => { bl(c, w, h); metro(c, w / 2, h / 2 - 6, 136, true); });
  A.add('body', 640, 64, (c, w, h) => { bl(c, w, h, '#2b2e33'); txt(c, 'B O D Y T E C H', w / 2, h / 2 + 2, 46, '#f2f2f0', '900'); });
  A.add('bodyV', 64, 256, (c, w, h) => { bl(c, w, h, '#16181b'); c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); txt(c, 'BODYTECH', 0, 2, 38, '#f2f2f0', '900'); c.restore(); });
  A.add('entrada', 448, 56, (c, w, h) => { bl(c, w, h, '#f2b90f'); txt(c, 'ENTRADA', w / 2, h / 2 + 2, 42, '#20242a', '900'); });
  A.add('entra2', 256, 40, (c, w, h) => { bl(c, w, h, '#20242a'); txt(c, 'ENTRADA', w / 2, h / 2 + 2, 30, '#f2f2f0', 'bold'); });
  A.add('olimpica', 448, 88, (c, w, h) => { bl(c, w, h, '#d4202a'); txt(c, 'Olímpica', w / 2, h / 2 + 2, 66, '#ffffff', 'italic 900'); });
  A.add('prog2', 448, 72, (c, w, h) => { bl(c, w, h, '#2b2e33'); txt(c, 'El Progreso', w / 2, h / 2 + 2, 56, '#6fb0ff', 'bold'); });
  A.add('promo', 128, 256, (c, w, h) => { bl(c, w, h, '#d6231c'); c.fillStyle = '#f7c600'; c.beginPath(); c.arc(w / 2, 70, 44, 0, 6.2832); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; for (let k = 0; k < 4; k++) c.fillRect(18, 140 + k * 26, w - 36 - (k % 2) * 24, 12); });
  const t = new THREE.CanvasTexture(A.cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  A.mat = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); A.mat.userData.night = .75;
  return A;
}
function materiales() {
  const R = rnd(909), std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), noche = (m, k) => { m.userData.night = k; return m; }, off = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const ruido = (c, w, h, n, cols, s) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (s || 6), 1 + R() * (s || 6)); } };
  const M = {};
  /* ladrillo a la vista claro, a soga: una vuelta son 3,2 m (12 ladrillos de 26 cm por 40 hiladas de 8 cm) */
  M.lad = std({ map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#a08a78'; c.fillRect(0, 0, w, h); const C = ['#c17a50', '#b96f47', '#c98558', '#b2673f', '#c58057', '#bd7449']; for (let j = 0; j < 40; j++) for (let i = -1; i < 12; i++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect((i + (j & 1) * .5) * w / 12 + 1, j * h / 40 + 1, w / 12 - 2, h / 40 - 2); } ruido(c, w, h, 1400, ['rgba(60,30,20,.08)', 'rgba(255,220,190,.07)'], 10); })) });
  /* damero de la franja alta: baldosas de 1,2 × 0,5 m en azules y blanco (9,6 × 2 m por vuelta) */
  M.dam = std({ roughness: .6, map: rep(tex(512, 128, (c, w, h) => { const C = ['#2f6db5', '#4f8fd0', '#86b6e2', '#c9ddef', '#eef2f5', '#3b7cc4', '#a9cbea', '#e6edf3']; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect(i * 64, j * 32, 64, 32); } c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i <= 8; i++) c.fillRect(i * 64 - 1, 0, 2, h); for (let j = 0; j <= 4; j++) c.fillRect(0, j * 32 - 1, w, 2); })) });
  M.bla = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#ecebe6'; c.fillRect(0, 0, w, h); ruido(c, w, h, 900, ['rgba(90,90,80,.05)', 'rgba(255,255,255,.12)'], 14); c.fillStyle = 'rgba(0,0,0,.05)'; c.fillRect(0, 0, w, 2); })) });
  M.carb = std({ roughness: .55, metalness: .2, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#303338'; c.fillRect(0, 0, w, h); ruido(c, w, h, 700, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.04)'], 16); c.fillStyle = 'rgba(0,0,0,.4)'; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(255,255,255,.06)'; for (let y = 2; y < h; y += 32) c.fillRect(0, y, w, 2); for (let x = 0; x < w; x += 128) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, 0, 2, h); } })) });
  /* vitrina: marco blanco, vidrio, afiches y maniquíes; de noche queda encendida */
  { const t = tex(256, 160, (c, w, h) => { c.fillStyle = '#e9e9e4'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 6, 0, h - 6); g.addColorStop(0, '#7f9fb2'); g.addColorStop(1, '#b9c9cf'); c.fillStyle = g; c.fillRect(6, 6, w - 12, h - 12); c.fillStyle = '#d6231c'; c.fillRect(16, 16, 70, 96); c.fillStyle = '#fff'; c.fillRect(26, 30, 50, 10); c.fillRect(26, 50, 36, 8); c.fillStyle = '#f4d9c0'; c.fillRect(170, 14, 66, 104); c.fillStyle = '#3a4a66'; c.fillRect(180, 50, 46, 68);
      c.fillStyle = '#2b2f3a'; for (const x of [104, 138]) { c.beginPath(); c.arc(x, 44, 9, 0, 6.2832); c.fill(); c.fillRect(x - 11, 54, 22, 52); c.fillRect(x - 9, 106, 7, 40); c.fillRect(x + 2, 106, 7, 40); } c.fillStyle = '#e9e9e4'; c.fillRect(w / 2 - 2, 0, 4, h); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(10, 10, 40, h - 20); });
    M.vit = noche(std(Object.assign({ map: t, emissiveMap: t, emissive: 0xfff0d0, emissiveIntensity: 0, roughness: .35 }, off)), .7); }
  /* muro cortina: una vuelta son 4 × 3,5 m */
  { const t = rep(tex(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6f93a6'); g.addColorStop(1, '#3f5c6c'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(8, 0, 22, h); c.fillRect(136, 0, 14, h); c.fillStyle = '#dfe2e2'; for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 4, h); c.fillRect(0, 84, w, 5); c.fillRect(0, 0, w, 5); c.fillStyle = '#b9bdbd'; c.fillRect(0, h - 8, w, 8); }));
    M.cris = noche(std(Object.assign({ map: t, emissiveMap: t, emissive: 0xfff2d6, emissiveIntensity: 0, roughness: .25, metalness: .2 }, off)), .55); }
  M.pers = std(Object.assign({ roughness: .6, metalness: .3, map: tex(64, 128, (c, w, h) => { c.fillStyle = '#9a9d9f'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(0, y + 2, w, 2); } c.fillStyle = '#6d7073'; c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h); c.fillRect(0, h - 6, w, 6); }) }, off));
  /* losetas de la plazoleta: 40 cm, una vuelta son 3,2 m */
  M.los = std(Object.assign({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6f695f'; c.fillRect(0, 0, w, h); const C = ['#9a9285', '#90887b', '#a1998b', '#8b8376', '#958b7b', '#9e9180']; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { c.fillStyle = (i + j) % 8 === 0 ? '#8a6f60' : C[(R() * C.length) | 0]; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } ruido(c, w, h, 500, ['rgba(40,40,36,.08)', 'rgba(250,245,235,.07)'], 8); })) }, off));
  M.sard = std(Object.assign({ map: rep(tex(16, 64, (c, w, h) => { c.fillStyle = '#f0c419'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d1e20'; c.fillRect(0, 0, w, h / 2); })) }, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  M.lote = std({ polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -18, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#7d8a55'; c.fillRect(0, 0, w, h); ruido(c, w, h, 2600, ['rgba(120,105,80,.35)', 'rgba(70,110,50,.3)', 'rgba(150,140,110,.25)', 'rgba(60,90,40,.25)'], 14); })) });
  M.piedra = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#6f6a62'; c.fillRect(0, 0, w, h); const C = ['#8f8980', '#9a9388', '#847e75', '#a39c90']; for (let j = 0; j < 6; j++) for (let i = -1; i < 5; i++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect((i + (j & 1) * .5) * 28 + 2 + R() * 3, j * 21.3 + 2, 22 + R() * 3, 17); } })) });
  M.azul = std({ color: 0x1f5fae, roughness: .6 }); M.verde = std({ color: 0x2f9a57, roughness: .55, metalness: .2 }); M.amar = std({ color: 0xf2b90f, roughness: .6 }); M.oscuro = std({ color: 0x2a2d31, roughness: .5, metalness: .3 }); M.negro = std(Object.assign({ color: 0x0d0e10, roughness: 1 }, off));
  M.seto = std({ color: 0x3f7a35, roughness: 1 }); M.equipo = std({ color: 0x9ea2a4, roughness: .5, metalness: .4 }); M.rojo = std({ color: 0xd9382a, roughness: .6 }); M.cumb = std({ color: 0xf2f3f1, roughness: .5, metalness: .2 });
  M.lona = std({ color: 0xf3f3ef, roughness: .7, side: THREE.DoubleSide }); M.bovT = std({ color: 0xc9cfc8, roughness: .45, metalness: .3, side: THREE.DoubleSide }); M.bovB = std({ color: 0x4a4f50, roughness: .8, side: THREE.DoubleSide }); M.arbol = std({ color: 0x4fae48, roughness: .5, metalness: .2 });
  return M;
}

/* ───────── piezas ───────── */
/* muro de a a b por franjas [alto, material, metros por vuelta a lo largo, metros por vuelta en alto], apiladas desde zb */
function muro(O, a, b, zb, capas, s0) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); let z = zb; for (const [h, mat, tu, tv] of capas) { O.buf(mat).quad([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z + h], [a[0], a[1], z + h], [s0 / tu, 0, (s0 + L) / tu, 0, (s0 + L) / tu, h / tv, s0 / tu, h / tv]); z += h; } }
function cerco(O, P, zb, capas, salta) { let s = 0; const n = P.length; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n]; if (!salta || !salta(k)) muro(O, a, b, zb, typeof capas === 'function' ? capas(k) : capas, s); s += Math.hypot(b[0] - a[0], b[1] - a[1]); } }
/* remate del pretil: tapa de ancho th y cara interior hasta la cubierta (zr) */
function corona(O, P, z, th, mat, zr) { const Q = corrido(P, -th), B = O.buf(mat), n = P.length; for (let k = 0; k < n; k++) { const j = (k + 1) % n; B.quad([P[k][0], P[k][1], z], [P[j][0], P[j][1], z], [Q[j][0], Q[j][1], z], [Q[k][0], Q[k][1], z]); B.quad([Q[j][0], Q[j][1], zr], [Q[k][0], Q[k][1], zr], [Q[k][0], Q[k][1], z], [Q[j][0], Q[j][1], z]); } }
/* paño vertical sobre un lado: centro a s metros de a, ancho w, de z0 a z0 + h, separado e del muro */
function panel(O, mat, F, s, w, z0, h, e, uv) { const p = F.pt(s - w / 2, e), q = F.pt(s + w / 2, e); O.buf(mat, false).quad([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z0 + h], [p[0], p[1], z0 + h], uv || [0, 0, 1, 0, 1, 1, 0, 1]); }
const vueltas = (w, h, tu, tv) => [0, 0, w / tu, 0, w / tu, h / tv, 0, h / tv];
/* lámina curva: eje e, ancho 2·hw, de v0 a v1; cota zs + f·(1 − u²) + dz·k (u de −1 a 1 a lo ancho, k de 0 a 1 a lo largo). th: canto y cara inferior */
function boveda(O, c, e, hw, v0, v1, zs, f, dz, mT, mB, th) {
  const t = [e[1], -e[0]], NU = 16, NV = 6, P = (u, k, o) => { const v = v0 + (v1 - v0) * k; return [c[0] + t[0] * u * hw + e[0] * v, c[1] + t[1] * u * hw + e[1] * v, zs + f * (1 - u * u) + dz * k + o]; }, T = O.buf(mT), Bm = th ? O.buf(mB) : null;
  for (let i = 0; i < NU; i++) { const u0 = -1 + 2 * i / NU, u1 = -1 + 2 * (i + 1) / NU;
    for (let j = 0; j < NV; j++) { const k0 = j / NV, k1 = (j + 1) / NV; T.quad(P(u0, k0, 0), P(u1, k0, 0), P(u1, k1, 0), P(u0, k1, 0)); if (th) Bm.quad(P(u1, k0, -th), P(u0, k0, -th), P(u0, k1, -th), P(u1, k1, -th)); }
    if (th) { Bm.quad(P(u1, 1, -th), P(u0, 1, -th), P(u0, 1, 0), P(u1, 1, 0)); Bm.quad(P(u0, 0, -th), P(u1, 0, -th), P(u1, 0, 0), P(u0, 0, 0)); } }
  return (u, k) => P(u, k, -(th || 0));
}
/* parqueadero con sus carros; evita(p): dónde no van */
function estac(O, Q, suelta, id, dens, evita) {
  const cj = caja(Q), dv = [-cj.uy, cj.ux]; let n = 0; if (suelta) O.losa(Q, null, .1, suelta, 6, null, 6); else O.losa(Q, null, .06, O.S.par, [5, 16], null, 6, cj);
  for (let j = Math.floor(-cj.W / 2 / 16) - 1; j <= Math.ceil(cj.W / 2 / 16); j++) for (const [of, sg] of [[2.5, 1], [13.5, -1]]) for (let i = Math.floor(-cj.L / 2 / 2.5) - 1; i <= Math.ceil(cj.L / 2 / 2.5); i++) { const p = cj.pt(i * 2.5 + 1.25, j * 16 + of), h = hash(id * .01 + i * 7.3 + j * 3.1 + of); if (h > dens || !dentro(p[0], p[1], Q) || dlinea(p[0], p[1], Q, true) < 2.4 || (evita && evita(p))) continue; O.carro(p, [dv[0] * sg, dv[1] * sg], Math.floor(h * 97)); n++; }
  return n;
}
/* farola alta de parqueadero */
function luminaria(O, p, h) { const z = suelo(p[0], p[1]); cyl(O.parts, p, z - .2, .11, .07, h + .2, O.M.poste, 6, false); box(O.parts, p, z + h, 1.9, .3, .12, [1, 0], O.M.poste, false); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.55, .1, .28), O.M.luz); m.position.set(p[0] + s * .8, z + h - .06, -p[1]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); } }
const sobre = (P, pts, z, w, d, h, dir, mat, O) => { for (const p of pts) if (dentro(p[0], p[1], P)) box(O.parts, p, z, w, d, h, dir, mat); };

/* ───────── Único ───────── */
function unico(O, M, A) {
  const P = UNICO, zG = suelo(4690, 5130), zb = zG - 1.2, cj = caja(P), zB = zG + 6.2, zT = zB + 2.28, zR = zT - .7;
  cerco(O, P, zb, [[zB - zb, M.lad, 3.2, 3.2], [2, M.dam, 9.6, 2], [.28, M.azul, 1, 1]]);
  corona(O, P, zT, .35, M.azul, zR); O.tapa(corrido(P, -.3), null, zR, O.T.met, 2.4, cj);
  /* cubierta: la cumbrera ancha que la cruza de occidente a oriente, el lucernario del sur y los equipos de aire, donde los muestra la foto aérea */
  const dc = [.986, -.164]; box(O.parts, [4700, 5132.5], zR, 100, 2.6, .45, dc, M.cumb); O.tapa([[4700.6, 5104.1], [4699.4, 5097.1], [4731.4, 5091.9], [4732.6, 5098.9]], null, zR + .3, O.T.vid, 1.6, cj);
  sobre(P, [[4632, 5166], [4664, 5161], [4712, 5161], [4670, 5145], [4652, 5135], [4705, 5140], [4740, 5134], [4694, 5111], [4738, 5115], [4717, 5097]], zR, 4.2, 3, 1.5, dc, M.equipo, O);
  /* vitrina con su cenefa azul, acceso con marquesina y letrero, persiana de servicio */
  const vit = (F, s, w) => { panel(O, M.vit, F, s, w, zG + .5, 2.75, .06); box(O.parts, F.pt(s, .3), zG + 3.3, w + .5, .6, .72, F.d, M.azul, false); };
  const letrero = (F, s) => { panel(O, M.bla, F, s, 13, zB - .1, 2.4, .1, vueltas(13, 2.4, 6, 6)); panel(O, A.mat, F, s, 8, zB + .1, 2, .16, A.uv('unico')); };
  const acceso = (F, s, w) => { panel(O, M.cris, F, s, w, zG, 3.5, .06, vueltas(w, 3.5, 4, 3.5)); box(O.parts, F.pt(s, 1.5), zG + 3.72, w + 3.4, 3, .2, F.d, M.oscuro); for (const q of [-1, 1]) box(O.parts, F.pt(s + q * (w / 2 + .55), .3), zG, 1.1, .6, 3.72, F.d, O.M.blanco); letrero(F, s); };
  const pers = (F, s) => panel(O, M.pers, F, s, 3.6, zG, 4.2, .06);
  const marq = (F, s0, s1) => { box(O.parts, F.pt((s0 + s1) / 2, 1.2), zG + 3.6, s1 - s0, 2.4, .14, F.d, M.oscuro); for (let s = s0 + .5; s < s1; s += 3.2) beam(O.parts, [...F.pt(s, 0), zG + 4.5], [...F.pt(s, 2.2), zG + 3.7], .07, .07, M.oscuro, false); };
  /* costado norte: el acceso principal en el rincón, vitrinas y el aviso amarillo de la esquina */
  acceso(UF.n, 32.6, 8); vit(UF.n, 14.5, 4.6); vit(UF.n, 21.5, 4.6); panel(O, A.mat, UF.n, 7.4, 9.6, zB + .2, 1.6, .1, A.uv('komprar'));
  for (const s of [6, 14, 22]) vit(UF.ne, s, 4.6);
  panel(O, M.bla, UF.nw, 5.5, 10, zB - .1, 2.4, .1, vueltas(10, 2.4, 6, 6)); panel(O, A.mat, UF.nw, 5.5, 8, zB + .1, 2, .16, A.uv('unico')); marq(UF.nw, 10.5, 31); for (const s of [13, 18, 23, 28]) vit(UF.nw, s, 2.6);
  marq(UF.nn, 0, 19); for (const s of [4, 10, 16]) vit(UF.nn, s, 2.6); pers(UF.nn, 26); pers(UF.nn, 32);
  /* costado del parqueadero */
  acceso(UF.e2, 7, 8); vit(UF.e2, 18, 4.6); vit(UF.e2, 25.5, 4.6); for (const s of [47, 39.5, 32]) vit(UF.e1, s, 4.6); pers(UF.e1, 16); pers(UF.e1, 9);
  for (const s of [10, 18, 38]) pers(UF.sw, s);
  /* andén, prado, setos y sardinel pintado del frente */
  O.losa(corrido(P, 3.2), [P.slice().reverse()], .14, O.S.con, 2.2, null, 6);
  for (const [F, s0, s1] of [[UF.n, 1, 26.5], [UF.ne, 3, 30], [UF.nw, 1, 9]]) { O.losa(tira(F, s0, s1, 3.2, 7.6), null, .1, O.S.pas, 6, null, 6); box(O.parts, F.pt((s0 + s1) / 2, 6.6), zG, s1 - s0, 1.3, .85, F.d, M.seto, false); box(O.parts, F.pt((s0 + s1) / 2, 4.2), zG, s1 - s0, 1, .6, F.d, M.seto, false); O.cinta([F.pt(s0, 7.9), F.pt(s1, 7.9)], .22, .2, M.sard, 2); }
  O.losa(tira(UF.n, 26.5, UF.n.L, 0, 7.6), null, .17, M.los, 3.2, null, 6); O.losa(tira(UF.ne, 0, 3, 0, 7.6), null, .17, M.los, 3.2, null, 6); for (const F of [UF.n, UF.ne]) O.losa(tira(F, 0, F.L, 7.6, 15.5), null, .07, O.S.asf, 4, null, 6);   /* losetas ante la puerta y bahía de asfalto */
  /* parqueaderos: el de asfalto con sus dos carpas, la valla, la caseta y las luminarias; el lote de enfrente, en tierra */
  const lejos = p => U_CARPAS.some(c => Math.hypot(p[0] - c[0], p[1] - c[1]) < c[5] + 2.6) || Math.hypot(p[0] - U_VALLA[0], p[1] - U_VALLA[1]) < 4 || Math.hypot(p[0] - U_CASETA[0], p[1] - U_CASETA[1]) < 5, casas = MILAN.edif.filter(o => { const c = centro(o.P); return dentro(c[0], c[1], U_PQ2); });
  let nc = estac(O, U_PQ1, false, 5405, .72, lejos) + estac(O, U_PQ2, M.lote, 5406, .5, p => casas.some(o => dentro(p[0], p[1], o.P) || dlinea(p[0], p[1], o.P, true) < 3.2));
  for (const c of U_CARPAS) { const ec = [c[2], c[3]], hw = c[4], hl = c[5]; boveda(O, c, ec, hw, -hl, hl, zG + 2.6, 1.3, 0, M.lona); for (const u of [-1, 1]) for (let k = 0; k <= 3; k++) { const v = -hl + k * hl * 2 / 3; cyl(O.parts, [c[0] + ec[1] * u * hw + ec[0] * v, c[1] - ec[0] * u * hw + ec[1] * v], zG, .06, .06, 2.65, O.M.poste, 6, false); } }
  cyl(O.parts, U_VALLA, zG - .5, .5, .42, 15.5, O.M.poste, 12); box(O.parts, U_VALLA, zG + 14.6, 12.4, .7, 5, [.707, -.707], M.oscuro); { const F = lado([U_VALLA[0] - .707 * 6, U_VALLA[1] + .707 * 6], [U_VALLA[0] + .707 * 6, U_VALLA[1] - .707 * 6]), Fb = lado(F.b, F.a); panel(O, A.mat, F, 6, 12, zG + 14.8, 4.6, .37, A.uv('valla')); panel(O, A.mat, Fb, 6, 12, zG + 14.8, 4.6, .37, A.uv('valla')); }
  box(O.parts, U_CASETA, zG, 4.6, 3, 2.6, [.986, -.164], O.M.blanco); box(O.parts, U_CASETA, zG + 2.6, 5.4, 3.8, .18, [.986, -.164], M.azul); { const F = lado([U_CASETA[0] + 1.75, U_CASETA[1] + 1.25], [U_CASETA[0] - 1.2, U_CASETA[1] + 1.74]); panel(O, A.mat, F, 1.5, 1.2, zG + 1.1, 1.2, 0, A.uv('pe')); }
  for (const p of [[4777, 5140], [4768, 5108], [4756, 5084], [4826, 5128], [4812, 5088], [4838, 5062]]) luminaria(O, p, 9);
  return nc;
}

/* ───────── El Progreso ───────── */
function progreso(O, M, A) {
  const zG = suelo(5700, 5880), zb = zG - 1.5, H1 = 8, H2 = 11.5, HM = 9, zR = zG + H1 - .5, cj = caja(PG);
  /* cuerpo blanco: sin muro en la boca de la entrada ni donde se le adosan el ala y el Metro; fascia verde en el remate redondo del oriente */
  const blanco = [[H1 + 1.5, M.bla, 6, 6]], verde = [[H1, M.bla, 6, 6], [1.5, M.verde, 1, 1]];
  cerco(O, PG, zb, k => k >= 26 ? verde : blanco, k => k === 4 || (k >= 6 && k <= 9) || (k >= 11 && k <= 16));
  corona(O, PG, zG + H1, .3, O.M.blanco, zR); O.tapa(PG, null, zR, O.T.met, 2.4, cj);
  /* nave central y lucernarios */
  cerco(O, P_NAVE, zR, [[2.7, M.bla, 6, 6]]); O.tapa(P_NAVE, null, zR + 2.5, O.T.met, 2.4, caja(P_NAVE)); P_LUC.forEach((Q, k) => O.tapa(Q, null, zR + (k ? .55 : 2.75), O.T.vid, 1.6, caja(Q)));
  for (const Q of P_LUC.slice(1)) cerco(O, Q, zR, [[.55, M.bla, 6, 6]]);
  sobre(PG, [[5712, 5868], [5725, 5878], [5731, 5858], [5706, 5842], [5718, 5850], [5738, 5897], [5744, 5912], [5726, 5903]], zR, 3.6, 2.6, 1.4, [cj.ux, cj.uy], M.equipo, O);
  /* el ala de la avenida, gris carbón y más alta */
  cerco(O, P_ALA, zb, [[H2 + 1.5, M.carb, 4, 4]]); corona(O, P_ALA, zG + H2, .3, M.oscuro, zG + H2 - .5); O.tapa(P_ALA, null, zG + H2 - .5, O.T.met, 2.4, caja(P_ALA)); sobre(P_ALA, [[5630, 5878], [5645, 5893], [5652, 5880]], zG + H2 - .5, 3.6, 2.6, 1.4, [.72, .695], M.equipo, O);
  /* Metro (el almacén, detrás) y la Olímpica */
  cerco(O, P_METRO, zb, [[HM + 1.5, M.bla, 6, 6]]); corona(O, P_METRO, zG + HM, .3, O.M.blanco, zG + HM - .5); O.tapa(P_METRO, null, zG + HM - .5, O.T.met, 2.4, caja(P_METRO)); sobre(P_METRO, [[5650, 5800], [5665, 5815], [5680, 5795], [5640, 5815], [5690, 5810], [5632, 5800]], zG + HM - .5, 3.6, 2.6, 1.4, [.79, -.61], M.equipo, O);
  for (const s of [3, 8]) panel(O, M.pers, lado(P_METRO[5], P_METRO[6]), 6 + s * 1.2, 3.6, zG, 4.2, .06);
  O.edificio(P_OLI, null, { n: 2, e: 'bla', r: 'losa', z0: zG }, 5); panel(O, A.mat, PF.oli, PF.oli.L / 2, 8, zG + 4.9, 1.6, .12, A.uv('olimpica'));
  /* la boca: muro cortina, dintel, letrero y la bóveda sobre sus cuatro árboles */
  const B = BOCA, zV = zG + H1 + .15, fV = 3.4, dV = 1.2;
  panel(O, M.cris, PF.boca, PF.boca.L / 2, PF.boca.L, zG, H1, 0, vueltas(PF.boca.L, H1, 4, 3.5)); box(O.parts, PF.boca.pt(PF.boca.L / 2, .9), zG + 3.3, 9, 1.8, .16, PF.boca.d, M.oscuro); panel(O, A.mat, PF.boca, PF.boca.L / 2, 4.5, zG + 3.5, .7, .12, A.uv('entra2'));
  const bajo = boveda(O, B.c, B.e, B.hw, B.v0, B.v1, zV, fV, dV, M.bovT, M.bovB, .3), tB = [B.e[1], -B.e[0]], kv = v => (v - B.v0) / (B.v1 - B.v0);
  for (const [u, v] of [[-7.5, 11], [7.5, 11], [-7.5, 3.5], [7.5, 3.5]]) { const p = [B.c[0] + tB[0] * u + B.e[0] * v, B.c[1] + tB[1] * u + B.e[1] * v], zt = zG + 4.6; cyl(O.parts, p, zG - .3, .34, .26, 4.9, M.arbol, 10); for (const [du, dv] of [[-3.6, -2.4], [3.6, -2.4], [-3.6, 2.4], [3.6, 2.4], [0, 0]]) { const q = bajo((u + du) / B.hw, kv(v + dv)); beam(O.parts, [p[0], p[1], zt], [q[0], q[1], q[2] + .1], .2, .2, M.arbol); } }
  /* fachada de los rótulos (costado de la plazoleta) y muro del letrero */
  const zs = zG + 4.9; panel(O, A.mat, PF.rot, 4.6, 5, zs - .5, 1, .1, A.uv('salud')); panel(O, A.mat, PF.rot, 11.6, 7, zs - .5, 1, .1, A.uv('happy')); panel(O, A.mat, PF.rot, 18.8, 5, zs - 1, 2, .1, A.uv('royal')); panel(O, A.mat, PF.rot, 24.4, 3.2, zs - 1.6, 3.2, .1, A.uv('metro')); box(O.parts, PF.rot.pt(28.6, .25), zG + .2, 1.3, .5, 4.8, PF.rot.d, M.negro, false); panel(O, A.mat, PF.rot, 28.6, 1.1, zG + .4, 4.4, .52, A.uv('bodyV'));
  panel(O, A.mat, PF.prog, 3.4, 2.4, zG + 3.5, 1.2, .1, A.uv('cfa')); panel(O, A.mat, PF.prog, 14.6, 11, zG + 3.6, 2.25, .1, A.uv('progreso'));
  for (const [F, s0, s1] of [[PF.rot, 1, 26.5], [PF.prog, 2, 25]]) { box(O.parts, F.pt((s0 + s1) / 2, 1.3), zG, s1 - s0, 1.4, .8, F.d, M.seto, false); O.losa(tira(F, s0 - .5, s1 + .5, .2, 3.4), null, .12, O.S.pas, 6, null, 6); }
  /* portada del parqueadero en la punta norte */
  { const F = PF.tip; panel(O, M.negro, F, F.L / 2, 8.4, zG, 3.6, .05); box(O.parts, F.pt(F.L / 2, 1.3), zG + 3.6, 10.6, 2.6, 1.1, F.d, M.amar); panel(O, A.mat, F, F.L / 2, 8, zG + 3.65, 1, 2.62, A.uv('entrada')); for (const q of [-1, 1]) cyl(O.parts, F.pt(F.L / 2 + q * 4.9, 2.3), zG, .16, .16, 3.6, M.amar, 8); }
  /* frente del ala sobre la avenida: vidrio abajo, marquesina de la bahía, el rótulo grande de Metro y las letras de Bodytech */
  { const F = PF.av; panel(O, M.cris, F, 18, 30, zG, 3.6, .08, vueltas(30, 3.6, 4, 3.5)); box(O.parts, F.pt(18, 2.7), zG + 4, 32, 5.4, .3, F.d, M.oscuro); for (let s = 3; s <= 33; s += 6) cyl(O.parts, F.pt(s, 5), zG, .15, .15, 4, O.M.poste, 8); panel(O, A.mat, F, 11, 7, zG + 4.35, 1.1, 5.2, A.uv('prog2')); panel(O, A.mat, F, 33, 10, zG + H2 - 1.5, 1, .1, A.uv('body')); }
  panel(O, M.bla, PF.met, 7, 10.4, zG + 1.2, 8.6, .1, vueltas(10.4, 8.6, 6, 6)); panel(O, A.mat, PF.met, 7, 9, zG + 1.9, 7.5, .16, A.uv('metroG'));
  for (const s of [3.5, 7]) panel(O, A.mat, PF.so, s, 2.4, zG + 3.2, 4.8, .1, A.uv('promo'));
  /* plazoleta: losetas, prado, jardineras hacia la puerta, murete de piedra con baranda y luminarias */
  O.losa(P_PLAZA, null, .07, M.los, 3.2, null, 6); O.losa(P_PRADO, null, .13, O.S.pas, 6, null, 6);
  for (let k = 0; k < 5; k++) { const p = PF.prog.pt(2.5 + k * 2.8, 7.5); box(O.parts, p, zG, 2.2, 1.1, .55, PF.prog.d, O.M.hormigon); box(O.parts, p, zG + .55, 1.8, .7, .5, PF.prog.d, M.seto, false); }
  { const F = PF.prog, a = F.pt(15, 5.2), b = F.pt(26, 5.2); box(O.parts, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], zG - .4, 11, .5, 1.3, F.d, M.piedra); beam(O.parts, [a[0], a[1], zG + 1.8], [b[0], b[1], zG + 1.8], .06, .06, O.M.poste, false); for (let s = 15; s <= 26; s += 2.2) { const q = F.pt(s, 5.2); cyl(O.parts, q, zG + .9, .03, .03, .9, O.M.poste, 5, false); } }
  for (const p of [[5668, 5937], [5686, 5955], [5700, 5940], [5682, 5922]]) luminaria(O, p, 8);
}

/* ───────── terrazas, lo que se quita del mapa y lo que se siembra ───────── */
export function padComercios() {
  const pu = explanadas([{ Q: [corrido(UNICO, 6), U_PQ1, U_PQ2], b: 9 }], 9), pp = explanadas([{ Q: [corrido(PG, 3), P_METRO, P_OLI, P_PLAZA], b: 6 }], 6);
  (W.pads = W.pads || []).push(pu, pp); CCS.pads = [pu, pp];
}
export function prepComercios() {
  if (!W.cellPT || !W.bHide) return;
  const TODO = [PG, P_ALA, P_METRO, P_OLI, UNICO], BB = TODO.map(P => bbox(P, 0)), en = (x, y, m) => { for (let k = 0; k < TODO.length; k++) { const b = BB[k]; if (x < b[0] - m || x > b[2] + m || y < b[1] - m || y > b[3] + m) continue; if (dentro(x, y, TODO[k]) || (m > 0 && dlinea(x, y, TODO[k], true) < m)) return true; } return false; };
  let nh = 0; for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (W.bHide[b] || x < 4580 || x > 5800 || y < 5020 || y > 5990 || (x > 4900 && x < 5560)) continue; let dn = en(x, y, 0); if (!dn) { const R = ring(b); let k = 0; for (const p of R) if (en(p[0], p[1], 2)) k++; dn = k > R.length * .6; } if (dn) { W.bHide[b] = 1; nh++; } }
  const mu = new Mascara(4600, 5030, 4870, 5200, 2); mu.poli(corrido(UNICO, 8.5), 0); mu.poli(U_PQ1, 1); mu.poli(U_PQ2, 0); mu.aplica();
  const mp = new Mascara(5570, 5750, 5770, 5980, 2); mp.poli(corrido(PG, 2.5), 0); mp.poli(P_METRO, 2); mp.poli(P_OLI, 2); mp.poli(P_PLAZA, 1.5); mp.aplica();
  /* palmas del frente de Único; palmas, árboles recortados y matas de la plazoleta de El Progreso */
  for (const [F, s] of [[UF.n, 5], [UF.n, 18.5], [UF.ne, 4], [UF.ne, 17], [UF.ne, 28], [UF.nw, 4]]) { const p = F.pt(s, 5.4); siembra(p[0], p[1], 9.5 + hash(s) * 2.5, 2); }
  for (const s of [3, 9.5, 15.5, 22]) { const p = PF.rot.pt(s, 3.2); siembra(p[0], p[1], 11 + hash(s * 3) * 4, 2); }
  for (const t of [.12, .38, .64, .9]) { const a = P_PRADO[0], b = P_PRADO[3], p = [a[0] + (b[0] - a[0]) * t + 3.2, a[1] + (b[1] - a[1]) * t - 3.3]; siembra(p[0], p[1], 4.6, 0); }
  for (const p of [[5659, 5927], [5692, 5959]]) siembra(p[0], p[1], 15, 2);
  for (const s of [5, 11, 19]) { const p = PF.prog.pt(s, 2.6); siembra(p[0], p[1], 2.2, 4); }
  if (META.labels) { const L = META.labels, pon = (n, x, y) => { if (!L.some(l => l[0] === n)) L.push([n, x, y, 2]); }; pon('Único Outlet', 4690, 5128); pon('El Progreso', 5705, 5880); }
  CCS.ocultos = nh; CCS.ready = true;
}
export function buildComercios() {
  if (!CCS.ready) return;
  const O = new Obra('comercios'), M = materiales(), A = rotulos();
  TRK.nightMats = (TRK.nightMats || []).concat([A.mat, M.vit, M.cris]);
  CCS.carros = unico(O, M, A); progreso(O, M, A);
  const g = O.fin(); G.scene.add(g); CCS.group = g; CCS.tri = O.tri; CCS.canvas = A.cv;
}
