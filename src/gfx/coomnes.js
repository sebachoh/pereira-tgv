/* Conjunto residencial Coomnes (barrio Milán, Dosquebradas), a mano sobre las plantas de OpenStreetMap.

   De dónde sale cada cosa:
   · plantas de las hileras, de los dos bloques y de las casas del fondo: OpenStreetMap (milandata.js). El nombre y el sitio, del
     rótulo de Google Maps («CR Coomnes»);
   · cómo es por fuera: la vista de calle desde la vía del oriente y desde el puente del sur. Casas en hilera de tres pisos, blancas,
     con franjas verdes en cada losa, pilastras verdes entre casa y casa y alero verde; carpintería oscura con rejas; cubiertas de
     fibrocemento con sus muros cortafuego. Detrás asoman dos bloques más altos, blancos y manchados por la lluvia, con marcos verdes.
     Al oriente, antejardín con palmas tras una reja negra sobre murete de ladrillo con machones verdes; el portón de dos hojas con
     arco, sus faroles, la puerta peatonal con su alero y la portería crema de puerta verde; árboles grandes en la zona verde de la
     calle y «DESPACIO» pintado en la calzada;
   · dónde van el parqueadero, el patio interior y la zona verde: la foto aérea (Esri World Imagery).
   La calle del frente: el mapa la trae como terraplén del puente de la quebrada, 1,4 m sobre el relieve y con pretil macizo; en la vista
   de calle va a ras del portón. Aquí baja en rampa desde el puente, pierde el pretil de este lado y el conjunto se enrasa con ella sobre
   una plataforma con muros de contención (el relieve de 30 m cae hacia el sur y el occidente más de lo que se ve en el sitio).
   Aproximado: todo lo que no se ve desde la calle (las fachadas que dan al parqueadero y al patio, los costados norte, occidente y
   sur del cerramiento, el salón, el quiosco, los cuartos útiles y la carpa del patio, de los que la foto aérea solo da la cubierta),
   las casas del fondo (se visten como las hileras, de dos y tres pisos), los pisos de los dos bloques (cinco, contados a ojo sobre las
   hileras), la altura de los muros de contención y el reparto de puertas y ventanas casa por casa. */
import * as THREE from 'three';
import { W, gz } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { box, cyl } from './victoria.js';
import { Obra, Mascara, caja, areaP, bbox, dentro, hash, rnd, suelo, siembra } from './bloques.js';
import { MILAN } from './milandata.js';

export const COO = { ready: false, tri: 0, carros: 0, casas: 0 };

/* ───────── qué planta es qué (número de OSM) ───────── */
/* hileras: n casas, f punto hacia el que mira el frente, fr y tr lienzos del frente y de la trasera, nor: el testero norte lleva balcones */
const HIL = {
  1552340674: { n: 8, f: [5140, 4990], fr: ['C', 'D'], tr: ['A', 'B'], nor: 1 },   /* la de la calle: antejardín al oriente, puertas al callejón */
  1552340678: { n: 8, f: [5092, 5085], fr: ['A', 'B'], tr: ['T1', 'T2'] },          /* la del norte */
  1552340677: { n: 8, f: [5088, 5020], fr: ['A', 'B'], tr: ['T1', 'T2'], and: .8 },          /* la del parqueadero */
  1552340670: { n: 3, f: [5085, 5000], fr: ['A', 'B'], tr: ['T1', 'T2'] }           /* la del patio */
};
const BLO = [1552340675, 1552340676];   /* los dos bloques altos, pegados uno al otro */
const CASAS = [1552340669, 1552340668, 1552340657, 1552340665, 1552340666, 1552340660, 1552340655, 1552340667, 1552340661, 1552340672, 1552340664, 1552340656, 1552340654, 1552340659, 1552340663, 1552340671, 1552340653, 1552340662, 1552340658];
const CUARTO = 1552340673;              /* el cuarto verde del rincón suroriental */
export const COO_IDS = new Set(Object.keys(HIL).map(Number).concat(BLO, CASAS, [CUARTO]));
export const COO_PARQ = 1452387827;

/* ───────── trazado ───────── */
const ZP = 1434.75;                                              /* cota del conjunto: la de la calle frente al portón */
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function lado(a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [d[1], -d[0]]; return { a, b, L, d, n, pt: (s, e) => [a[0] + d[0] * s + n[0] * (e || 0), a[1] + d[1] * s + n[1] * (e || 0)] }; }
const tira = (F, s0, s1, e0, e1) => [F.pt(s0, e0), F.pt(s0, e1), F.pt(s1, e1), F.pt(s1, e0)];
/* la reja del oriente: s metros hacia el norte desde la esquina de la hilera, e metros hacia la calle */
const FE = [.1568, .9876], FN = [.9876, -.1568], A0 = [5109.96, 4966.97];
const rj = (s, e) => [A0[0] + FE[0] * s + FN[0] * (e || 0), A0[1] + FE[1] * s + FN[1] * (e || 0)];
const S_SE = -11.95, S_NE = 87, PUERTA = [53.7, 60.3], PEATON = [60.55, 61.95], PORT = [62.1, 65.3];
const RJ = lado(rj(0), rj(10));
/* el parqueadero: e a lo largo (hacia el portón), n hacia la hilera del norte */
const PQ0 = [5061.8, 5029.9], EJ = [.9844, -.1755], NJ = [.1755, .9844];
const LT = (e, n) => [PQ0[0] + EJ[0] * e + NJ[0] * n, PQ0[1] + EJ[1] * e + NJ[1] * n];
const lt = (x, y) => [(x - PQ0[0]) * EJ[0] + (y - PQ0[1]) * EJ[1], (x - PQ0[0]) * NJ[0] + (y - PQ0[1]) * NJ[1]];
const N0 = -4.95, N1 = 9.3;   /* de bordillo a bordillo: dos filas de 4,45 m y la calle del medio */
const RL = (e0, e1, n0, n1) => [LT(e0, n0), LT(e1, n0), LT(e1, n1), LT(e0, n1)];
/* lindero (antihorario): reja al oriente; tapia al norte, contra el bloque vecino al occidente y por detrás de las casas al sur */
const PER = [rj(S_SE), rj(S_NE), [5053.6, 5064], [5045, 5015], [5055.5, 5013], [5048.7, 4970.1], [5093.6, 4963], [5094.5, 4957.4]];
const PERX = [rj(S_SE, 3), rj(S_NE, 3)].concat(PER.slice(2));
export const enCoomnes = (x, y) => dentro(x, y, PER);
const PATIO = [[5063.6, 4992.3], [5078.3, 4990.4], [5079.5, 5000.5], [5097.6, 4997.7], [5101.9, 5007.5], [5066.2, 5013], [5066.3, 5009.3]];
const CALLEJON = [[5099.1, 5007.9], [5101.9, 5007.5], [5103.4, 5018.2], [5100.5, 5018.6]];
const JARDIN = [[5064.4, 4993.4], [5070.9, 4992.5], [5072.2, 5002.6], [5066.1, 5003.4]], CARPA = [[5071.7, 4994.6], [5075.4, 4994.1], [5076.3, 5000.4], [5072.6, 5000.9]];
const PRADO_W = [[5045.7, 5015.5], [5055.6, 5013.6], [5062.7, 5013.8], [5063.9, 5024.9], [5047.6, 5027.6]], PRADO_S = [[5094.8, 4957.7], [5107.6, 4955.6], [5109.3, 4966.3], [5096.2, 4968.6]];
const SALON = [[5051.3, 5043.6], [5058.2, 5042.5], [5059.2, 5048.6], [5052.4, 5049.8]];
/* ───────── la calle del frente ─────────
   El mapa trae este tramo como terraplén del puente de la quebrada: 1,4 m sobre el relieve de punta a punta y con pretil macizo a los dos
   lados. En la vista de calle va a ras del portón, con andén y zona verde. Aquí se deja en rampa desde el puente hasta quedar a nivel
   (prepCoomnes), sin pretil del lado del conjunto, y la plataforma de Coomnes se enrasa con la calzada. */
const CN = [5135, 5051], CS = [5120, 4969], LC = Math.hypot(CS[0] - CN[0], CS[1] - CN[1]), DR = [(CS[0] - CN[0]) / LC, (CS[1] - CN[1]) / LC], WR = [DR[1], -DR[0]], SUBE = 1.4, HWC = 3.5, NQ = Math.ceil(LC / 10);
const tCalle = (x, y) => ((x - CN[0]) * DR[0] + (y - CN[1]) * DR[1]) / LC, oCalle = (x, y) => (x - CN[0]) * WR[0] + (y - CN[1]) * WR[1];   /* fracción de norte a sur y metros al occidente del eje */
const zNudo = q => { const f = q / NQ; return gz(CN[0] + (CS[0] - CN[0]) * f, CN[1] + (CS[1] - CN[1]) * f) + SUBE * f + .09; };
const zCalle = t => { const f = clamp(t, 0, 1) * NQ, q = Math.min(NQ - 1, f | 0); return lerp(zNudo(q), zNudo(q + 1), f - q); };   /* cota de la calzada, como la tiende city.js: plana entre puntos cada 10 m */
const S_PTE = 3.6, S_F0 = -5, S_F1 = S_NE + 4;   /* el frente: al sur de S_PTE ya es el puente; en las puntas el suelo vuelve al relieve */
/* metros de la reja al borde de la zona verde: la calzada (o el pretil del puente) queda 30 cm más allá */
const borde = s => { const p = rj(s); return Math.max(2.5, s >= S_PTE ? oCalle(p[0], p[1]) - HWC - .3 : (p[0] - CS[0]) * -.9683 + (p[1] - CS[1]) * .2499 - 4); };
/* la plataforma: plana dentro del lindero; en el frente va de la reja a la cota de la calzada */
function plataforma(x, y, z) {
  if (dentro(x, y, PER)) return ZP;
  const dx = x - A0[0], dy = y - A0[1], e = dx * FN[0] + dy * FN[1]; if (e < 0) return z; const s = dx * FE[0] + dy * FE[1]; if (s < S_F0 || s > S_F1) return z;
  const E = borde(s); if (e > E) return z;
  let h = lerp(ZP, zCalle(tCalle(x, y)) - .1, clamp((e - 1) / (E - 1), 0, 1));
  if (s < S_PTE) { const w = clamp((s - S_F0) / (S_PTE - S_F0), 0, 1); h = lerp(z, h, w * w * (3 - 2 * w)); } else if (s > S_NE) h = lerp(h, z, (s - S_NE) / 4);
  return h;
}

/* ───────── lienzos: color y luces de noche con el mismo trazado ───────── */
const VERDE = '#2f9558', CAL = '#f1efe6', MARCO = '#2b2724', VMARCO = '#2f6e49';
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
class Lienzo {
  constructor(w, h) { const mk = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }; this.w = w; this.h = h; this.cv = mk(); this.ce = mk(); this.c = this.cv.getContext('2d'); this.e = this.ce.getContext('2d'); this.c.fillStyle = CAL; this.c.fillRect(0, 0, w, h); this.e.fillStyle = '#000'; this.e.fillRect(0, 0, w, h); this.x = 2; this.y = 2; this.rh = 0; this.R = {}; }
  add(k, w, h, draw) { if (this.x + w + 2 > this.w) { this.x = 2; this.y += this.rh + 6; this.rh = 0; } for (const c of [this.c, this.e]) { c.save(); c.translate(this.x, this.y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); } draw(this.c, this.e, w, h); this.c.restore(); this.e.restore(); const ex = .6 / this.w, ey = .6 / this.h; this.R[k] = [this.x / this.w + ex, 1 - (this.y + h) / this.h + ey, (this.x + w) / this.w - ex, 1 - this.y / this.h - ey]; this.x += w + 6; this.rh = Math.max(this.rh, h); }
  uv(k, vuelta) { const r = this.R[k]; return vuelta ? [r[2], r[1], r[0], r[1], r[0], r[3], r[2], r[3]] : [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]]; }
  mat(noche) { const t = new THREE.CanvasTexture(this.cv), e = new THREE.CanvasTexture(this.ce); t.colorSpace = e.colorSpace = THREE.SRGBColorSpace; t.anisotropy = e.anisotropy = 16; const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 0, roughness: .9, metalness: 0, side: THREE.DoubleSide }); m.userData.night = noche; return m; }
}
/* pincel en metros sobre un paño de Wm × Hm (y desde el suelo): c color, e luces */
function pintor(c, e, w, h, Wm, Hm, R) {
  const sx = w / Wm, sy = h / Hm, r = (k, x, y, a, b, col) => { k.fillStyle = col; k.fillRect(x * sx, h - (y + b) * sy, a * sx, b * sy); };
  const P = {
    Wm, Hm, r: (x, y, a, b, col) => r(c, x, y, a, b, col),
    muro(col, sucio) { const s = sucio || 0; r(c, 0, 0, Wm, Hm, col || CAL); for (let k = 0; k < 220 + s * 600; k++) { c.fillStyle = R() < .55 ? 'rgba(80,80,70,' + (.03 + s * .05) + ')' : 'rgba(255,255,255,.06)'; c.fillRect(R() * w, R() * h, 2 + R() * 10, 6 + R() * 60); } r(c, 0, 0, Wm, .3, 'rgba(110,105,95,.22)'); },
    chorro(x, y, a, b, f) { const y0 = h - (y + b) * sy, g = c.createLinearGradient(0, y0, 0, y0 + b * sy); g.addColorStop(0, 'rgba(60,62,55,' + (f || .25) + ')'); g.addColorStop(1, 'rgba(60,62,55,0)'); c.fillStyle = g; c.fillRect(x * sx, y0, a * sx, b * sy); },
    banda(y, b, col) { r(c, 0, y, Wm, b, col || VERDE); r(c, 0, y, Wm, .035, 'rgba(0,0,0,.28)'); r(c, 0, y + b - .03, Wm, .03, 'rgba(255,255,255,.2)'); },
    pilar(x, a) { r(c, x, 0, a, Hm, VERDE); },
    vent(x, y, a, b, o) { o = o || {}; const m = o.marco || MARCO; r(c, x - .07, y - .09, a + .14, .09, '#cfccc0'); r(c, x, y, a, b, m); const y0 = h - (y + b - .06) * sy, g = c.createLinearGradient(0, y0, 0, y0 + (b - .12) * sy); g.addColorStop(0, '#303d46'); g.addColorStop(1, '#5d6d73'); c.fillStyle = g; c.fillRect((x + .06) * sx, y0, (a - .12) * sx, (b - .12) * sy);
      if (R() < .65) r(c, x + .06 + (R() < .5 ? 0 : (a - .12) * .55), y + .06, (a - .12) * .45, b - .12, 'rgba(232,226,210,.6)');   /* cortina */
      if (R() < (o.luz === undefined ? .4 : o.luz)) r(e, x + .06, y + .06, a - .12, b - .12, ['#ffd9a0', '#ffe2b4', '#ffcc88', '#dfe9ff'][(R() * 4) | 0]);
      const n = Math.max(1, Math.round(a / .7)); for (let k = 1; k < n; k++) { r(c, x + a * k / n - .025, y, .05, b, m); r(e, x + a * k / n - .025, y, .05, b, '#000'); }
      if (o.reja) { for (let q = x + .1; q < x + a - .05; q += .14) r(c, q, y, .022, b, 'rgba(12,12,12,.8)'); for (const f of [.3, .7]) r(c, x, y + b * f, a, .03, 'rgba(12,12,12,.85)'); }
      if (R() < .5) P.chorro(x, y - .95, a, .86, .16); },
    puerta(x, a, b, col) { r(c, x - .07, 0, a + .14, b + .07, '#cfccc0'); r(c, x, 0, a, b, col || '#5b3b25'); r(c, x + .1, b * .55, a - .2, b * .36, 'rgba(0,0,0,.2)'); r(c, x + .1, .14, a - .2, b * .33, 'rgba(0,0,0,.2)'); r(c, x + a - .17, b * .47, .07, .07, '#c9b27a'); r(c, x - .12, 0, a + .24, .1, '#8f8c82'); },
    vidriera(x, a, b, o) { r(c, x - .07, 0, a + .14, b + .07, '#cfccc0'); P.vent(x, .04, a, b - .04, Object.assign({ reja: true }, o)); },
    tubo(x) { r(c, x, 0, .07, Hm, 'rgba(120,122,120,.9)'); r(c, x + .07, 0, .03, Hm, 'rgba(0,0,0,.15)'); },
    foco(x, y) { r(c, x, y, .16, .2, '#2a2a2a'); r(e, x - .3, y - .6, .76, .9, '#30260f'); r(e, x, y, .16, .2, '#ffe0a0'); }
  };
  return P;
}
function fachadas() {
  const A = new Lienzo(2048, 2048), R = rnd(8642), HM = 8.25, WM = 6.1;
  const base = P => { P.muro(); P.banda(2.62, .28); P.banda(5.37, .28); P.banda(P.Hm - .26, .26); P.pilar(0, .17); P.pilar(P.Wm - .17, .17); };
  const casa = (k, f) => A.add(k, 384, 512, (c, e, w, h) => { const P = pintor(c, e, w, h, WM, HM, R); f(P); });
  /* frentes con puerta: los que dan al parqueadero, al callejón y al andén del norte */
  casa('A', P => { base(P); P.puerta(.55, .95, 2.1); P.foco(1.68, 2.08); P.vent(2.15, .95, 1.5, 1.25, { reja: true }); P.vent(4.1, .95, 1.45, 1.25, { reja: true }); P.vent(.6, 3.5, 2.1, 1.4, { reja: true }); P.vent(3.5, 3.5, 2, 1.4, { reja: true }); P.vent(.8, 6.25, 1.6, 1.25); P.vent(3.6, 6.25, 1.8, 1.25); P.tubo(5.78); });
  casa('B', P => { base(P); P.vent(.6, .95, 2.6, 1.3, { reja: true }); P.puerta(4.35, .95, 2.1); P.foco(3.95, 2.08); P.vent(.8, 2.92, 1.7, 2.15); P.vent(3.4, 3.5, 2, 1.4, { reja: true }); P.vent(1.2, 6.25, 3.6, 1.25); });
  /* frentes del antejardín: los de la calle */
  casa('C', P => { base(P); P.vidriera(.6, 2.3, 2.15); P.vent(3.6, .9, 1.9, 1.35, { reja: true }); P.vent(.7, 3.2, 1, 1.75, { reja: true }); P.vent(1.95, 3.2, 1, 1.75, { reja: true }); P.vent(3.7, 3.45, 1.8, 1.45, { reja: true }); P.vent(.7, 6.2, 2.25, 1.3); P.vent(3.7, 6.2, 1.8, 1.3); });
  casa('D', P => { base(P); P.vent(.6, .9, 1.9, 1.35, { reja: true }); P.vidriera(3.3, 2.2, 2.15); P.vent(.7, 3.45, 1.9, 1.45, { reja: true, marco: '#5e3d24' }); P.vent(3.5, 3.2, 1, 1.75, { reja: true }); P.vent(4.7, 3.2, 1, 1.75, { reja: true }); P.r(.5, 5.72, 3, 1.75, '#3a342c'); P.r(.5, 5.72, 3, .95, 'rgba(240,238,230,.5)'); for (let x = .55; x < 3.5; x += .16) P.r(x, 5.72, .03, .95, '#1a1a1a'); P.r(.5, 6.65, 3, .05, '#1a1a1a'); P.vent(3.95, 6.2, 1.6, 1.3); });
  /* traseras: patio de ropas, ventanas chicas y más mugre */
  casa('T1', P => { P.muro(CAL, .6); P.banda(P.Hm - .26, .26); P.r(0, 0, .03, P.Hm, 'rgba(0,0,0,.2)'); P.puerta(.7, .85, 2.05, '#6b6e70'); P.vent(2.3, 1.1, 1, 1, { reja: true }); P.r(3.9, .1, 1.5, 2, '#4a4640'); P.r(3.9, 1.5, 1.5, .05, '#8a8880'); P.vent(.9, 3.7, 1.1, 1.1); P.vent(3.2, 4.2, .55, .55); P.vent(4.3, 3.7, 1.1, 1.1); P.vent(1, 6.4, 1.1, 1.05); P.vent(4, 6.4, 1.3, 1.05); P.tubo(2.95); P.chorro(0, 6.2, 6.1, 1.8, .14); });
  casa('T2', P => { P.muro(CAL, .7); P.banda(P.Hm - .26, .26); P.r(0, 0, .03, P.Hm, 'rgba(0,0,0,.2)'); P.r(.5, .1, 1.7, 2.05, '#4a4640'); P.r(.5, 1.55, 1.7, .05, '#8a8880'); P.puerta(3.2, .85, 2.05, '#7a5a3a'); P.vent(4.6, 1.2, .9, .9, { reja: true }); P.vent(.8, 3.7, 1.3, 1.1); P.vent(3, 4.1, .55, .6); P.vent(4.2, 3.7, 1.1, 1.1); P.vent(1.4, 6.4, 1.2, 1.05); P.vent(4.3, 6.75, .6, .6); P.tubo(5.6); P.chorro(0, 5.9, 6.1, 2.1, .16); });
  /* testeros */
  A.add('L', 384, 512, (c, e, w, h) => { const P = pintor(c, e, w, h, 9, HM, R); P.muro(CAL, .3); P.banda(2.62, .28); P.banda(5.37, .28); P.banda(HM - .26, .26); P.vent(4, 1.2, .9, 1, { reja: true }); P.vent(1.2, 3.7, 1, 1.1); P.vent(6.6, 3.7, 1, 1.1); P.vent(4, 6.4, .9, 1); P.chorro(0, 6.3, 9, 1.7, .12); });
  A.add('LN', 384, 512, (c, e, w, h) => { const P = pintor(c, e, w, h, 10.8, HM, R); base(P); P.puerta(1.2, .95, 2.1); P.vent(3.2, .95, 1.6, 1.25, { reja: true }); P.vent(6.6, .95, 1.8, 1.25, { reja: true }); P.vent(1, 2.92, 1.8, 2.15); P.vent(3.4, 2.92, 1.8, 2.15); P.vent(6.6, 3.2, 1, 1.75, { reja: true }); P.vent(7.9, 3.2, 1, 1.75, { reja: true }); P.vent(1.4, 5.67, 2, 2); P.vent(6.6, 6, 1, 1.6, { reja: true }); P.vent(7.9, 6, 1, 1.6, { reja: true }); P.tubo(5.75); });
  A.add('Z', 64, 64, (c, e, w, h) => { c.fillStyle = CAL; c.fillRect(0, 0, w, h); });
  /* portería: crema, con ventana de cuadros y puerta verde */
  A.add('PV', 128, 128, (c, e, w, h) => { const P = pintor(c, e, w, h, 3.2, 2.9, R); P.muro('#efe6c9'); P.vent(.7, .95, 1.8, 1.2, { luz: 1, marco: '#e9e6da' }); P.r(.7, 1.52, 1.8, .05, '#e9e6da'); });
  A.add('PP', 128, 128, (c, e, w, h) => { const P = pintor(c, e, w, h, 3.2, 2.9, R); P.muro('#efe6c9'); P.puerta(1.15, .9, 2.05, VERDE); c.fillStyle = VERDE; c.beginPath(); c.arc(1.6 * w / 3.2, h - 2.05 * h / 2.9, .45 * w / 3.2, Math.PI, 0); c.fill(); P.foco(2.35, 2.1); });
  /* los bloques: cinco pisos de 2,75 m y pretil; al norte, ventanas chicas y la escalera; al sur, ventanas con antepecho verde */
  A.add('BN', 512, 448, (c, e, w, h) => { const P = pintor(c, e, w, h, 17, 14.65, R); P.muro('#eeece3', .5); for (let f = 0; f < 5; f++) for (let b = 0; b < 5; b++) { const x = b * 3.4, y = f * 2.75; if (b === 2) { if (f === 0) P.puerta(x + 1.2, 1, 2.1, '#3d5a48'); else P.vent(x + 1.25, y - .5, .9, 1.5, { luz: .7, marco: VMARCO }); continue; } P.vent(x + .5, y + 1.05, .95, 1.05, { marco: VMARCO }); P.vent(x + 2, y + 1.45, .5, .55, { marco: VMARCO }); }
    P.tubo(3.3); P.tubo(13.55); P.chorro(0, 11.6, 17, 2.15, .2); P.r(0, 13.75, 17, .06, 'rgba(0,0,0,.28)'); P.r(0, 14.53, 17, .12, '#c9c6ba'); });
  A.add('BS', 512, 448, (c, e, w, h) => { const P = pintor(c, e, w, h, 17, 14.65, R); P.muro('#e4e2d8', 1); for (let f = 0; f < 5; f++) for (let b = 0; b < 5; b++) { const x = b * 3.4, y = f * 2.75; if (R() < .6) P.r(x + .45, y + .25, 1.5, .64, '#3c8f5c'); P.vent(x + .45, y + .95, 1.5, 1.25, { marco: VMARCO }); P.vent(x + 2.3, y + .95, .8, 1.25, { marco: VMARCO }); }
    for (let k = 0; k < 9; k++) P.chorro(R() * 16, 9 + R() * 3, .6 + R() * 1.6, 2 + R() * 3.4, .18); P.chorro(0, 11, 17, 2.75, .26); P.r(0, 13.75, 17, .06, 'rgba(0,0,0,.28)'); P.r(0, 14.53, 17, .12, '#c9c6ba'); });
  A.add('BL', 256, 448, (c, e, w, h) => { const P = pintor(c, e, w, h, 8, 14.65, R); P.muro('#e6e4da', .9); for (let f = 0; f < 5; f++) P.vent(3.5, f * 2.75 + 1.05, 1, 1.1, { marco: VMARCO }); for (let k = 0; k < 5; k++) P.chorro(R() * 7, 8 + R() * 4, .5 + R() * 1.4, 2 + R() * 4, .2); P.chorro(0, 11.2, 8, 2.55, .24); P.r(0, 13.75, 8, .06, 'rgba(0,0,0,.28)'); P.r(0, 14.53, 8, .12, '#c9c6ba'); });
  return A;
}
function materiales(O) {
  const R = rnd(5151), std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), M = {};
  M.verde = std({ color: 0x2f9558, roughness: .7 }); M.cal = std({ color: 0xefede4, side: THREE.DoubleSide }); M.tanque = std({ color: 0x24272b, roughness: .6 }); M.zinc = std({ color: 0x9a9d9c, roughness: .5, metalness: .4 }); M.azul = std({ color: 0x1f5fae, roughness: .5 });
  M.hierro = std({ color: 0x17181a, roughness: .6, metalness: .3 }); M.teja = std({ color: 0x9a4a35, roughness: .85 }); M.moto = std({ color: 0x2b2e33, roughness: .4, metalness: .4 }); M.tierra = std({ color: 0x4a3b2c, roughness: 1 });
  M.conc = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#a9a69c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 700; k++) { c.fillStyle = R() < .6 ? 'rgba(60,62,55,.07)' : 'rgba(255,255,255,.07)'; c.fillRect(R() * w, R() * h, 2 + R() * 9, 4 + R() * 40); } c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, w, 2); })) });   /* muro de contención: una vuelta son 3 m */
  M.fib = O.T.fib.clone(); M.fib.vertexColors = true;
  /* ladrillo del murete: una vuelta son 1,6 × 0,8 m */
  M.lad = std({ map: rep(tex(256, 128, (c, w, h) => { c.fillStyle = '#8c8478'; c.fillRect(0, 0, w, h); const C = ['#a4553a', '#9b4d34', '#ad5d40', '#964a31', '#a8583c']; for (let j = 0; j < 10; j++) for (let i = -1; i < 8; i++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 12.8 + 1, 30, 10.8); } })) });
  M.tapia = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#e9e7de'; c.fillRect(0, 0, w, h); for (let k = 0; k < 500; k++) { c.fillStyle = R() < .5 ? 'rgba(80,80,70,.06)' : 'rgba(255,255,255,.08)'; c.fillRect(R() * w, R() * h, 2 + R() * 8, 4 + R() * 30); } })) });
  /* reja de barrotes con lanza: una vuelta es 1 m de largo por 1,7 de alto */
  const barras = col => std({ map: rep(tex(128, 256, (c, w, h) => { c.fillStyle = col; for (let x = 0; x < w; x += 16) { c.fillRect(x + 5, 10, 5, h - 10); c.beginPath(); c.moveTo(x + 2, 14); c.lineTo(x + 7.5, 0); c.lineTo(x + 13, 14); c.fill(); } c.fillRect(0, 30, w, 7); c.fillRect(0, h - 14, w, 8); })), transparent: true, alphaTest: .05, depthWrite: false, side: THREE.DoubleSide, roughness: .6, metalness: .3 });
  M.reja = barras('#141516'); M.rejaB = barras('#f3f2ea');   /* la blanca, para los balcones del testero de la calle */
  /* hoja del portón (3,1 × 2,55 m): barrotes hasta un arco que sube hacia el centro */
  M.porton = std({ map: tex(256, 256, (c, w, h) => { const alto = x => (2 + .5 * Math.sin(Math.PI / 2 * x / w)) / 2.55 * h; c.fillStyle = '#141516'; for (let x = 2; x < w; x += 10.2) c.fillRect(x, h - alto(x), 4, alto(x)); c.fillRect(0, h - alto(0), 7, alto(0)); c.fillRect(w - 7, h - alto(w), 7, alto(w)); c.fillRect(0, h - 12, w, 8); c.fillRect(0, h - 105, w, 6); c.strokeStyle = '#141516'; c.lineWidth = 8; c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, h - alto(x) + 4); c.stroke(); }), transparent: true, alphaTest: .05, depthWrite: false, side: THREE.DoubleSide, roughness: .6, metalness: .3 });
  M.calco = new THREE.MeshStandardMaterial({ map: tex(256, 512, (c, w, h) => { c.setTransform(.84, 0, 0, 7.6, w / 2, h / 2); c.font = '900 50px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(240,238,226,.86)'; c.fillText('DESPACIO', 0, 2); }), transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -18 });
  return M;
}

/* ───────── piezas ───────── */
/* muro con sus dos caras y su tapa: de a a b (exterior a la derecha), de z0 a z0 + h, grueso th */
function murete(O, a, b, z0, h, th, mat, tu, tv) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L * th / 2, -(b[0] - a[0]) / L * th / 2], B = O.buf(mat), uv = [0, 0, L / tu, 0, L / tu, h / tv, 0, h / tv], p = (q, s, z) => [q[0] + n[0] * s, q[1] + n[1] * s, z];
  B.quad(p(a, 1, z0), p(b, 1, z0), p(b, 1, z0 + h), p(a, 1, z0 + h), uv); B.quad(p(b, -1, z0), p(a, -1, z0), p(a, -1, z0 + h), p(b, -1, z0 + h), uv); B.quad(p(a, 1, z0 + h), p(b, 1, z0 + h), p(b, -1, z0 + h), p(a, -1, z0 + h), [0, 0, L / tu, 0, L / tu, th / tv, 0, th / tv]);
}
/* reja sobre murete de ladrillo, con machones verdes */
function cerca(O, M, a, b, z, fondo) {
  const F = lado(a, b), n = Math.max(1, Math.round(F.L / 3.2)); murete(O, a, b, z - .4, .9, .24, M.lad, 1.6, .8); if (fondo) murete(O, a, b, z - fondo, fondo - .4, .32, M.conc, 3, 3);
  O.buf(M.reja, false, 1).quad([a[0], a[1], z + .5], [b[0], b[1], z + .5], [b[0], b[1], z + 2.2], [a[0], a[1], z + 2.2], [0, 0, F.L, 0, F.L, 1, 0, 1]);
  for (let k = 0; k <= n; k++) box(O.parts, F.pt(F.L * k / n, 0), z - .3, .3, .3, 2.65, F.d, M.verde);
}
/* tapia blanca con albardilla verde */
function tapia(O, M, a, b, z) { const F = lado(a, b); murete(O, a, b, z - 3.6, 3.5, .3, M.conc, 3, 3); murete(O, a, b, z - .1, 2.4, .18, M.tapia, 3, 3); box(O.parts, F.pt(F.L / 2, 0), z + 2.3, F.L + .1, .26, .1, F.d, M.verde, false); }
/* balcón sobre un lado: losa, canto verde y baranda */
function balcon(O, M, F, s0, w, z, dp, blanca) {
  box(O.parts, F.pt(s0 + w / 2, dp / 2), z - .14, w, dp, .14, F.d, M.cal); box(O.parts, F.pt(s0 + w / 2, dp), z - .17, w + .04, .05, .2, F.d, M.verde, false);
  const B = O.buf(blanca ? M.rejaB : M.reja, false, 1), q = (a, b, l) => B.quad([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z + 1], [a[0], a[1], z + 1], [0, .4, l, .4, l, 1, 0, 1]);
  q(F.pt(s0, dp), F.pt(s0 + w, dp), w); q(F.pt(s0, 0), F.pt(s0, dp), dp); q(F.pt(s0 + w, dp), F.pt(s0 + w, 0), dp); box(O.parts, F.pt(s0 + w / 2, dp), z + 1, w, .05, .05, F.d, blanca ? M.cal : M.hierro, false);
}
function farol(O, M, p, z) { box(O.parts, p, z, .2, .2, .08, [1, 0], M.hierro, false); const m = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6), O.M.luz); m.position.set(p[0], z + .22, -p[1]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); box(O.parts, p, z + .36, .26, .26, .06, [1, 0], M.hierro, false); }

/* una hilera de casas de tres pisos sobre el rectángulo de su planta */
function hilera(O, M, A, P, sp, zG, sem) {
  const cj = caja(P), n = sp.n, wv = cj.L / n, L2 = cj.L / 2, W2 = cj.W / 2, Nv = [-cj.uy, cj.ux], sv = (sp.f[0] - cj.cx) * Nv[0] + (sp.f[1] - cj.cy) * Nv[1] > 0 ? 1 : -1, np = sp.pisos || 3, H = 2.75 * np, ze = zG + H, rise = W2 * .2, zr = ze + rise, vu = .45, B = O.buf(M.fach), Bt = O.buf(M.fib), Bc = O.buf(M.cal);
  const p3 = (u, v, z) => { const q = cj.pt(u, v); return [q[0], q[1], z]; }, zt = v => zr - Math.abs(v) / W2 * rise;
  const uvp = (k, vuelta) => { const u = A.uv(k, vuelta); if (np === 3) return u; const v1 = u[1] + (u[5] - u[1]) * np / 3; return [u[0], u[1], u[2], u[3], u[4], v1, u[6], v1]; };   /* las casas de dos pisos usan la parte baja del lienzo */
  const cara = s => s > 0 ? lado(cj.pt(L2, W2), cj.pt(-L2, W2)) : lado(cj.pt(-L2, -W2), cj.pt(L2, -W2)), F = cara(sv), T = cara(-sv);
  for (const [Fx, vars, q] of [[F, sp.fr, 0], [T, sp.tr, 9]]) {
    const noble = vars[0] !== 'T1';
    for (let i = 0; i < n; i++) { const a = Fx.pt(i * wv, 0), b = Fx.pt((i + 1) * wv, 0), k = vars[(hash(sem + i * 5.7 + q) * vars.length) | 0], vuelta = hash(sem * 1.7 + i * 3.13 + q) > .5;
      B.quad([a[0], a[1], zG - .7], [b[0], b[1], zG - .7], [b[0], b[1], zG], [a[0], a[1], zG], A.uv('Z')); B.quad([a[0], a[1], zG], [b[0], b[1], zG], [b[0], b[1], ze], [a[0], a[1], ze], uvp(k, vuelta));
      if (k === 'B') balcon(O, M, Fx, i * wv + (vuelta ? wv - 2.95 : .45), 2.5, zG + 2.9, .85); }
    if (noble) { for (let i = 0; i <= n; i++) box(O.parts, Fx.pt(i * wv, .05), zG - .3, .34, .12, H + .3, Fx.d, M.verde, false); O.losa(tira(Fx, 0, Fx.L, .03, vars[0] === 'A' ? sp.and || 1.05 : .5), null, .15, O.S.con, 2, null, 4); }
    box(O.parts, Fx.pt(Fx.L / 2, vu), ze - .22, Fx.L + .5, .08, .26, Fx.d, M.verde, false);
  }
  /* testeros, con su hastial */
  for (const su of [1, -1]) { const E = su > 0 ? lado(cj.pt(L2, -W2), cj.pt(L2, W2)) : lado(cj.pt(-L2, W2), cj.pt(-L2, -W2)), a = E.a, b = E.b, m = E.pt(E.L / 2, 0), nor = sp.nor && E.n[1] > .5, z = A.R.Z, zu = [z[0], z[1], z[2], z[1], (z[0] + z[2]) / 2, z[3]];
    B.quad([a[0], a[1], zG - .7], [b[0], b[1], zG - .7], [b[0], b[1], zG], [a[0], a[1], zG], A.uv('Z')); B.quad([a[0], a[1], zG], [b[0], b[1], zG], [b[0], b[1], ze], [a[0], a[1], ze], uvp(nor ? 'LN' : 'L')); B.tri([a[0], a[1], ze], [b[0], b[1], ze], [m[0], m[1], zr], zu);
    if (nor) { const k = E.L / 10.8; balcon(O, M, E, .7 * k, 4.8 * k, zG + 2.9, 1, true); balcon(O, M, E, .9 * k, 3 * k, zG + 5.65, 1, true); box(O.parts, E.pt(2.4 * k, .6), zG + 7.95, 3.4 * k, 1.5, .1, E.d, M.teja); for (let q = 0; q < 3; q++) box(O.parts, E.pt((.9 + q * 1.5) * k, .95), zG + 5.65, .09, .09, 2.3, E.d, M.cal, false); } }
  /* cubierta a dos aguas casa por casa, y los muros cortafuego entre una y otra */
  for (let i = 0; i < n; i++) { const u0 = -L2 + i * wv - (i ? 0 : .25), u1 = -L2 + (i + 1) * wv + (i === n - 1 ? .25 : 0), g = .74 + hash(sem + i * 9.1) * .26, col = hash(sem + i * 2.3) < .12 ? [1.25 * g, .78 * g, .62 * g] : [g, g, g * .98], va = W2 + vu, za = zt(va), T3 = 3;
    Bt.quad(p3(u0, 0, zr), p3(u1, 0, zr), p3(u1, va, za), p3(u0, va, za), [u0 / T3, 0, u1 / T3, 0, u1 / T3, va / T3, u0 / T3, va / T3], col); Bt.quad(p3(u1, 0, zr), p3(u0, 0, zr), p3(u0, -va, za), p3(u1, -va, za), [u1 / T3, 0, u0 / T3, 0, u0 / T3, va / T3, u1 / T3, va / T3], col);
    if (hash(sem + i * 4.9) < .45) { const q = cj.pt((u0 + u1) / 2 + (hash(sem + i) - .5) * 2, -sv * W2 * .5), z = zt(W2 * .5); box(O.parts, q, z - .3, 1.1, 1.1, .5, [cj.ux, cj.uy], O.M.hormigon); cyl(O.parts, q, z + .2, .5, .46, 1.05, M.tanque, 12); } }
  for (let i = 0; i <= n; i++) { const u = -L2 + i * wv, t = .1, al = .3; for (const s of [1, -1]) { const v1 = s * (W2 + .08);
      Bc.quad(p3(u - t, 0, zr + al), p3(u + t, 0, zr + al), p3(u + t, v1, ze + al), p3(u - t, v1, ze + al)); Bc.quad(p3(u + t, 0, zr - .1), p3(u + t, v1, ze - .1), p3(u + t, v1, ze + al), p3(u + t, 0, zr + al)); Bc.quad(p3(u - t, v1, ze - .1), p3(u - t, 0, zr - .1), p3(u - t, 0, zr + al), p3(u - t, v1, ze + al)); } }
  COO.casas += n; return { cj, F, T };
}
/* un bloque de cinco pisos con azotea, cuarto de escalera y tanques */
function bloque(O, M, A, P, zG, torre) {
  const cj = caja(P), L2 = cj.L / 2, W2 = cj.W / 2, H = 13.75, pp = .9, zT = zG + H, B = O.buf(M.fach), U = [cj.ux, cj.uy], Nv = [-cj.uy, cj.ux], sn = Nv[1] > 0 ? 1 : -1;
  const caras = [[lado(cj.pt(L2, W2), cj.pt(-L2, W2)), sn > 0 ? 'BN' : 'BS'], [lado(cj.pt(-L2, -W2), cj.pt(L2, -W2)), sn > 0 ? 'BS' : 'BN'], [lado(cj.pt(L2, -W2), cj.pt(L2, W2)), 'BL'], [lado(cj.pt(-L2, W2), cj.pt(-L2, -W2)), 'BL']];
  for (const [F, k] of caras) { const a = F.a, b = F.b; B.quad([a[0], a[1], zG - .7], [b[0], b[1], zG - .7], [b[0], b[1], zG], [a[0], a[1], zG], A.uv('Z')); B.quad([a[0], a[1], zG], [b[0], b[1], zG], [b[0], b[1], zT + pp], [a[0], a[1], zT + pp], A.uv(k)); box(O.parts, F.pt(F.L / 2, -.11), zT + pp - .02, F.L + .04, .26, .08, F.d, M.cal, false); if (k === 'BN') O.losa(tira(F, 0, F.L, .03, 1), null, .15, O.S.con, 2, null, 4); }
  O.tapa([cj.pt(-L2, -W2), cj.pt(L2, -W2), cj.pt(L2, W2), cj.pt(-L2, W2)], null, zT + .2, O.T.losa, 8, cj);
  if (torre) { const q = cj.pt(L2 * .35, sn * W2 * .2); box(O.parts, q, zT + .2, 4.4, 3.4, 2.7, U, M.cal); box(O.parts, q, zT + 2.9, 4.8, 3.8, .12, U, O.M.hormigon); for (const d of [-1, 1]) cyl(O.parts, [q[0] + U[0] * d * 1.05, q[1] + U[1] * d * 1.05], zT + 3.02, .72, .68, 1.3, M.tanque, 12); }
  else for (const d of [-.5, .1]) { const q = cj.pt(L2 * d, -sn * W2 * .3); box(O.parts, q, zT + .2, 1.2, 1.2, .5, U, O.M.hormigon); cyl(O.parts, q, zT + .7, .55, .5, 1.1, M.tanque, 12); }
}

/* ───────── explanada, vegetación y obra ───────── */
/* top es el suelo que se pisa; cut, el terreno que se dibuja: solo se rebaja. Donde la plataforma vuela sobre la ladera (al sur y al
   occidente, hasta 2,5 m) el relieve sigue debajo, intacto para los vecinos, y lo tapan los muros de contención */
export function padCoomnes() {
  const bb = bbox(PER.concat([rj(S_F0, 13), rj(S_F1, 13)]), 2), pad = { x0: bb[0], y0: bb[1], x1: bb[2], y1: bb[3], top: plataforma, cut: (x, y, z) => Math.min(z, plataforma(x, y, z)), calles: true };
  (W.pads = W.pads || []).push(pad); COO.pad = pad;
}

export function prepCoomnes() {
  if (!W.cellPT || !MILAN.edif.length) return;
  /* la calle del frente: en rampa desde el puente (el nudo del norte queda a nivel) y sin pretil del lado del conjunto */
  for (const P of W.ways || []) { if (!P.lift) continue; for (let k = 0; k < P.length / 2; k++) if (Math.abs(P[k * 2] - CN[0]) < 1 && Math.abs(P[k * 2 + 1] - CN[1]) < 1) P.lift[k] = 0; }
  /* las calles de servicio que el mapa trae dentro del conjunto las pinta este módulo (parqueadero, patio y callejón) */
  for (const P of W.ways || []) { let n = 0; for (let q = 0; q < P.length; q += 2) if (dentro(P[q], P[q + 1], PERX)) n++; if (n * 2 === P.length) P.park = 1; }
  { const prev = W.sinPretil; W.sinPretil = (x, y) => (prev && prev(x, y)) || (oCalle(x, y) > 2.4 && oCalle(x, y) < 5.4 && tCalle(x, y) > -.02 && tCalle(x, y) < 1.02); }
  const bb = bbox(PERX, 14), m = new Mascara(bb[0], bb[1], bb[2], bb[3], 1.5); m.poli(PERX, .5); m.poli([rj(S_F0, 0), rj(S_F0, 9), rj(S_F1, 11), rj(S_F1, 0)], 0); m.aplica();
  /* árboles grandes de la zona verde de la calle (menos frente al portón) y palmas del antejardín, tras la reja */
  for (let s = -7, k = 0; s < 86; s += 9.4, k++) { if (s > 49.5 && s < 67.5) continue; const p = rj(s, Math.min(5.4, borde(s) - 1.5)); siembra(p[0], p[1], 10.5 + hash(k * 3.3) * 3, 0); }
  for (let k = 0; k < 12; k++) { const p = rj(3 + k * 4.05 + (hash(k * 1.9) - .5), -1.35); siembra(p[0], p[1], 6.4 + hash(k * 7.7) * 1.8, 2); }
  for (const [s, e, h, sp] of [[62.8, .75, 1.5, 4], [64.5, .75, 1.3, 4], [72, -3.2, 7, 0], [80.5, -3.6, 6.5, 0], [-6, -3, 6, 0], [51.5, -1.4, 6.5, 2]]) { const p = rj(s, e); siembra(p[0], p[1], h, sp); }
  for (const [x, y, h, sp] of [[5061.6, 5044.2, 8, 0], [5050.4, 5020.3, 9, 0], [5057.8, 5019.2, 6.5, 0], [5053.2, 5025.6, 7, 0], [5067.4, 4996.3, 5.5, 0], [5069.3, 5001, 1.6, 4], [5066.2, 4999, 1.4, 4]]) siembra(x, y, h, sp);
  COO.ready = true;
}

export function buildCoomnes() {
  if (!COO.ready) return;
  const O = new Obra('coomnes'), S = O.S, M = materiales(O), A = fachadas(); M.fach = A.mat(.9); TRK.nightMats = (TRK.nightMats || []).concat([M.fach]);
  const zG = ZP + .1, EDI = new Map(MILAN.edif.map(o => [o.id, o])), ed = id => EDI.get(id), piso = (P, mat, dz, tile) => O.losa(P, null, dz, mat, tile, null, 6);

  /* 1. suelos: base de concreto, parqueadero pintado, callejón y patio de asfalto, prados y andenes */
  piso(PER, S.con, .03, 3);
  O.losa(RL(.5, 45.5, N0, N1), null, .12, S.par, [5, 16], null, 6, { uv: (x, y) => { const q = lt(x, y); return [q[0] - .5, (q[1] - N0) * 16 / (N1 - N0)]; } });
  piso(RL(-13.8, .5, N0, N1), S.asf, .12, 4); piso(RL(45.5, 57.1, N0, N1), S.asf, .12, 4); piso(PATIO, S.asf, .12, 4); piso(CALLEJON, S.asf, .12, 4);
  for (const Q of [tira(RJ, S_SE + .2, PUERTA[0] - .3, -3.3, -.15), tira(RJ, PORT[1] + .2, S_NE - .2, -6.3, -.15), PRADO_W, PRADO_S, JARDIN]) piso(Q, S.pas, .09, 6);
  { const ss = []; for (let s = S_PTE; s < S_NE; s += 4.6) ss.push(s); ss.push(S_NE); const franja = (e0, e1) => ss.map(s => rj(s, typeof e1 === 'function' ? e1(s) : e1)).concat(ss.slice().reverse().map(s => rj(s, e0)));
    piso(franja(.1, 1.25), S.pas, .09, 6); piso(franja(1.25, 2.9), S.con, .12, 2); piso(franja(2.9, borde), S.pas, .09, 6);
    piso(tira(RJ, S_F0, S_PTE, .1, borde(S_PTE - .1)), S.pas, .09, 6); piso(tira(RJ, S_NE, S_F1, 0, borde(S_NE)), S.pas, .09, 6);   /* las puntas, donde el suelo vuelve al relieve */
    piso(tira(RJ, PUERTA[0] - .3, PEATON[1] + .2, -.4, borde(57)), S.con, .16, 3);
    piso([rj(S_NE, 1.25), rj(S_NE, 2.9), [5132.34, 5056.46], [5130.47, 5056.76]], S.con, .12, 2);   /* empalme con el andén de la calle, que arranca al norte */
    /* sardinel, tendido a la cota de la calzada y rebajado frente al portón */
    const Bk = O.buf(O.M.hormigon), N = NQ * 4, at = (i, o, dz) => { const f = i / N; return [CN[0] + (CS[0] - CN[0]) * f + WR[0] * o, CN[1] + (CS[1] - CN[1]) * f + WR[1] * o, zCalle(f) + dz]; }, sDe = i => { const p = at(i, HWC, 0); return (p[0] - A0[0]) * FE[0] + (p[1] - A0[1]) * FE[1]; };
    for (let i = 0; i < N; i++) { const sm = (sDe(i) + sDe(i + 1)) / 2, h = sm > PUERTA[0] - .8 && sm < PEATON[1] + .6 ? .05 : .13;
      Bk.quad(at(i, HWC - .05, h), at(i, HWC + .5, h), at(i + 1, HWC + .5, h), at(i + 1, HWC - .05, h)); Bk.quad(at(i + 1, HWC - .05, -.35), at(i, HWC - .05, -.35), at(i, HWC - .05, h), at(i + 1, HWC - .05, h)); } }
  /* «DESPACIO» en el carril que baja, antes del portón */
  { const rd = [.1799, .9837], we = [-.9837, .1799], c0 = [5125.6, 5009], q = (a, b) => { const x = c0[0] + rd[0] * a + we[0] * b, y = c0[1] + rd[1] * a + we[1] * b; return [x, y, zCalle(tCalle(x, y)) + .05]; }; O.buf(M.calco, false, 3).quad(q(2.7, -1.2), q(2.7, 1.2), q(-2.7, 1.2), q(-2.7, -1.2)); }

  /* 2. hileras, bloques, casas del fondo y construcciones menores */
  for (const id in HIL) { const o = ed(+id); if (o) hilera(O, M, A, o.P, HIL[id], zG, (+id % 977) * .37); }
  for (const id of BLO) { const o = ed(id); if (o) bloque(O, M, A, o.P, zG, id === 1552340676); }
  /* casas del fondo: las de planta rectangular, pareadas y con el mismo traje que las hileras (dos o tres pisos; el frente, hacia donde
     hay sitio); las de planta irregular, por estilo */
  const PAL = [[1, 1, 1], [.97, .95, .88], [.95, .93, .85], [1, 1, 1], [.9, .93, .9], [.98, .9, .8], [1, 1, 1], [.93, .96, .9]];
  const libre = (cj, sv) => { let n = 0; for (const u of [-.3, 0, .3]) { const p = cj.pt(u * cj.L, sv * (cj.W / 2 + 4)); if (!dentro(p[0], p[1], PER)) continue; let oc = false; for (const id of COO_IDS) { const o = ed(id); if (o && dentro(p[0], p[1], o.P)) { oc = true; break; } } if (!oc) n++; } return n; };
  for (const id of CASAS) { const o = ed(id); if (!o) continue; const cj = caja(o.P), ar = Math.abs(areaP(o.P)), h = hash(id * .0173), h2 = hash(id * .031 + 2);
    if (ar < 30 || ar < .82 * cj.L * cj.W) { O.edificio(o.P, null, { n: ar < 16 ? 1 : 2, e: 'cas', r: h < .55 ? 'fib' : h < .8 ? 'losa' : 'teja', pp: h < .55 ? .3 : .8, col: PAL[(h2 * PAL.length) | 0], z0: zG }, id % 89); COO.casas++; continue; }
    const la = libre(cj, 1), lb = libre(cj, -1), sv = la === lb ? (h2 < .5 ? 1 : -1) : la > lb ? 1 : -1;
    hilera(O, M, A, o.P, { n: Math.max(1, Math.round(cj.L / 6.1)), f: cj.pt(0, sv * 40), fr: ['A', 'B'], tr: ['T1', 'T2'], pisos: h < .4 ? 3 : 2, and: .7 }, zG, (id % 977) * .37); }
  { const o = ed(CUARTO); if (o) O.edificio(o.P, null, { n: 1, e: 'bla', r: 'losa', pp: .25, col: [.42, .8, .52], z0: zG }, 5); }
  O.edificio(SALON, null, { n: 2, e: 'bla', r: 'dos', m: 'roja', z0: zG }, 11);                       /* salón, de cubierta rojiza */
  O.kiosco(RL(-6.6, -2.6, 7.7, 11.7), { m: 'verde', h: 2.6, madera: false });                        /* quiosco de cubierta verde azulada */
  for (const n of [1.6, 4.3, 9.4]) { const p = LT(-11.9, n); box(O.parts, p, ZP, 3.2, 2.5, 2.4, EJ, M.cal); box(O.parts, p, ZP + 2.4, 3.5, 2.8, .08, EJ, M.zinc); }   /* cuartos útiles contra el bloque vecino */
  O.cobertizo(CARPA, { m: 'met', h: 2.5, paso: 3.2, grueso: .05 });                                   /* carpa del patio */

  /* 3. cerramiento: reja al oriente y en la esquina del sur, tapia en lo demás */
  cerca(O, M, rj(S_SE), rj(S_PTE + .4), ZP, 3.6); cerca(O, M, rj(S_PTE + .4), rj(PUERTA[0] - .2), ZP); cerca(O, M, rj(PORT[1] + .15), rj(S_NE), ZP); cerca(O, M, PER[7], rj(S_SE), ZP, 3.6);
  for (let k = 1; k < 7; k++) tapia(O, M, PER[k], PER[k + 1], ZP);
  /* portón de dos hojas con su arco, machones con farol, puerta peatonal con alero y portería */
  { const g0 = PUERTA[0] + .1, g1 = PUERTA[1] - .1, gm = (g0 + g1) / 2, Bp = O.buf(M.porton, false, 1), hoja = (sa, sb, uv) => { const a = rj(sa), b = rj(sb); Bp.quad([a[0], a[1], ZP + .06], [b[0], b[1], ZP + .06], [b[0], b[1], ZP + 2.61], [a[0], a[1], ZP + 2.61], uv); };
    hoja(g0, gm, [0, 0, 1, 0, 1, 1, 0, 1]); hoja(gm, g1, [1, 0, 0, 0, 0, 1, 1, 1]);
    for (const s of [PUERTA[0] - .15, PUERTA[1] + .13]) { const p = rj(s); box(O.parts, p, ZP - .2, .42, .42, 2.8, FE, M.verde); farol(O, M, p, ZP + 2.6); }
    { const a = rj(PEATON[0]), b = rj(PEATON[1]); O.buf(M.reja, false, 1).quad([a[0], a[1], ZP + .05], [b[0], b[1], ZP + .05], [b[0], b[1], ZP + 2.1], [a[0], a[1], ZP + 2.1], [0, 0, 1.4, 0, 1.4, 1, 0, 1]); box(O.parts, rj(61.25, -.45), ZP + 2.3, 1.75, 2, .07, FE, O.M.oscuro); }
    const s0 = PORT[0], s1 = PORT[1], e0 = -3.05, e1 = .12, Hp = 2.9, q = [rj(s0, e0), rj(s0, e1), rj(s1, e1), rj(s1, e0)], B = O.buf(M.fach);
    for (const [a, b, k] of [[q[1], q[2], 'PV'], [q[2], q[3], 'PP'], [q[3], q[0], 'PV'], [q[0], q[1], 'PV']]) { B.quad([a[0], a[1], ZP - .4], [b[0], b[1], ZP - .4], [b[0], b[1], ZP + .05], [a[0], a[1], ZP + .05], A.uv('Z')); B.quad([a[0], a[1], ZP + .05], [b[0], b[1], ZP + .05], [b[0], b[1], ZP + Hp], [a[0], a[1], ZP + Hp], A.uv(k)); }
    box(O.parts, rj((s0 + s1) / 2, (e0 + e1) / 2), ZP + Hp, s1 - s0 + .7, e1 - e0 + .7, .16, FE, M.cal);
    box(O.parts, rj(63.7, .78), ZP, 3, 1.05, .32, FE, M.verde); box(O.parts, rj(63.7, .78), ZP + .32, 2.7, .8, .03, FE, M.tierra, false);   /* jardinera */
    box(O.parts, rj(66.4, .6), ZP, .6, .6, 1.15, FE, M.lad);                                                                             /* pilar de ladrillo de los contadores */
    { const p = rj(68.6, 3.4); cyl(O.parts, p, ZP - .2, .04, .04, 2.9, O.M.poste, 6, false); box(O.parts, p, ZP + 2.05, .55, .04, .55, FN, M.azul, false); box(O.parts, p, ZP + 2.17, .3, .06, .3, FN, O.M.blanco, false); } }   /* señal azul del andén */
  /* postes de alumbrado de la calle */
  for (const s of [6, 36, 73]) { const p = rj(s, borde(s) - .8), z = suelo(p[0], p[1]); cyl(O.parts, p, z - .3, .15, .1, 8.8, O.M.hormigon, 8); box(O.parts, [p[0] + FN[0] * .8, p[1] + FN[1] * .8], z + 8.3, 1.7, .1, .1, FN, O.M.poste, false); const m = new THREE.Mesh(new THREE.BoxGeometry(.6, .12, .26), O.M.luz); m.position.set(p[0] + FN[0] * 1.5, z + 8.22, -(p[1] + FN[1] * 1.5)); m.rotation.y = Math.atan2(FN[1], FN[0]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); }

  /* 4. carros, motos y faroles */
  let nc = 0; const car = (p, dir, k) => { O.carro(p, dir, k); nc++; }, sur = [-NJ[0], -NJ[1]];
  for (let i = 0; i < 18; i++) { const e = 1.75 + 2.5 * i, h = hash(i * 3.7 + 1), g = hash(i * 5.1 + 8); if (h < .72) car(LT(e, N1 - 2.25), NJ, (h * 97) | 0); if (g < .6 && !(e > 37.5 && e < 44)) car(LT(e, N0 + 2.25), sur, (g * 97) | 0); }
  for (let k = 0; k < 5; k++) { const h = hash(k * 6.3 + 4); if (h < .75) car([5083.6 + EJ[0] * 2.6 * k, 5002.9 + EJ[1] * 2.6 * k], sur, (h * 97) | 0); }
  car([5075.6, 5006.4], EJ, 3);
  const rueda = (p, dir) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .11, 12), M.hierro); m.position.set(p[0], ZP + .4, -p[1]); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(dir[1], dir[0]); m.rotation.x = Math.PI / 2; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); };
  for (let k = 0; k < 8; k++) { if (hash(k * 2.7) > .8) continue; const p = LT(-12.9 + k * .95, -3.3), at = d => [p[0] + NJ[0] * d, p[1] + NJ[1] * d], col = k % 3 ? M.moto : O.M.rojo;
    box(O.parts, at(-.05), ZP + .48, 1.05, .3, .34, NJ, col, false); box(O.parts, at(-.3), ZP + .82, .7, .28, .1, NJ, O.M.oscuro, false); box(O.parts, at(.42), ZP + .5, .1, .1, .62, NJ, M.hierro, false); box(O.parts, at(.42), ZP + 1.1, .08, .62, .06, NJ, M.hierro, false); rueda(at(.62), NJ); rueda(at(-.62), NJ); }
  for (const p of [LT(11, 9.75), LT(34, 10.7), LT(23, -5.5), LT(-1, -5.6), [5082, 5008.2], [5101, 5012.5], [5071.5, 5003.2], [5060.5, 5020.5]]) O.farola(p, 4.6);

  const g = O.fin(); G.scene.add(g); COO.group = g; COO.tri = O.tri; COO.carros = nc; COO.lienzo = A.cv;
}
