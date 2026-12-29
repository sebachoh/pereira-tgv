/* ───────── Molivento (Dosquebradas) ─────────
   La subida a Molivento y Villavento, al oriente de Dosquebradas: la avenida que arranca en la calle 35A, junto al puente de la quebrada,
   sube de 1.446 a 1.514 m entre los conjuntos, y el mirador de arriba, el parque en ladera que queda entre la avenida y las casas de
   Villavento, con sus rampas en abanico y su balcón hacia Pereira. El mapa traía aquí calles sueltas sobre un potrero con árboles.

   · Todo lo medido sale de moliventodata.js (tools/molivento.py): el suelo, de unas 25.000 cotas de la cartografía 1:1.000 del IGAC (bordes
     de vía, andenes y drenajes) en una malla de 6 m, la misma con que se dibuja el relieve; las calzadas y los senderos, de sus bordes; las
     hileras de casas y los edificios, de sus plantas con la cota de cada cubierta; los ejes, de OpenStreetMap.
   · Medido en la foto aérea de Esri (enero de 2020): las cuatro torres de Molivento, la hilera larga del costado norte de la avenida, las
     hileras del oriente (entonces en cimientos), las piscinas, los senderos, el parque de patinaje, la cancha cubierta y los árboles.
   · Visto en Google Maps (la panorámica de dron de agosto de 2021 sobre el mirador, en Street View, y las fotos a pie de cada lugar; la
     avenida, en el recorrido de coche de abril de 2024): los colores y la composición de las fachadas de Villavento, Molivento y El Zaguán, el separador de
     arriba, la marquesina de la portería, las barandas verdes, las farolas de cabeza roja, las mesas blancas y los grafitis.
   · Estimado: la planta de las hileras del sur (El Zaguán de Villavento), de las que solo están trazadas las calles; la altura exacta de barandas, mesas,
     bancas y farolas y dónde va cada una; los resaltos, los carros, y la especie y el sitio de cada árbol.

   El dibujo va fundido por material: las casas son una sola malla con un lienzo de fachadas. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { beam, box, cyl } from './victoria.js';
import { Obra, Mascara, cancha, dentro, dlinea, bbox, rnd } from './bloques.js';
import { arbol } from './arboles.js';
import { kit } from './plazasol.js';
import { auto } from './coomnes.js';
import { MOLD as D } from './moliventodata.js';

export const MOLI = { ready: false, listo: false, group: null, tri: 0, casas: 0, arboles: 0, vias: 0, ms: 0 };

/* ───────── el suelo ─────────
   La malla del IGAC es la misma del relieve dibujado (6 m, diagonal de suroeste a noreste): lo que se pisa es lo que se ve. */
const MA = D.malla, X1 = MA.x0 + (MA.nx - 1) * MA.p, Y1 = MA.y0 + (MA.ny - 1) * MA.p; let HZ = null, HW = null;
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function abre() { const u = bytes(MA.z), q = new Uint16Array(u.buffer); HZ = new Float32Array(q.length); for (let i = 0; i < q.length; i++) HZ[i] = MA.base + q[i] / MA.esc; HW = bytes(MA.w); }
function suelo(x, y, z) {
  const fx = (x - MA.x0) / MA.p, fy = (y - MA.y0) / MA.p, i = clamp(fx | 0, 0, MA.nx - 2), j = clamp(fy | 0, 0, MA.ny - 2), u = fx - i, v = fy - j, k = j * MA.nx + i, k1 = k + 1, kn = k + MA.nx, kd = kn + 1;
  const f = u >= v ? T => T[k] + (T[k1] - T[k]) * u + (T[kd] - T[k1]) * v : T => T[k] + (T[kd] - T[kn]) * u + (T[kn] - T[k]) * v, w = f(HW) / 255;
  return w <= 0 ? z : lerp(z, f(HZ), w);
}
export function padMolivento() { abre(); const pad = { x0: MA.x0, y0: MA.y0, x1: X1, y1: Y1, top: suelo, cut: suelo, calles: true }; (W.pads = W.pads || []).push(pad); MOLI.pad = pad; }

/* ───────── marcos ───────── */
const BB = bbox(D.sector, 0), enSector = (x, y) => x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3] && dentro(x, y, D.sector);
const CZ = D.calz.map(P => ({ P, bb: bbox(P[0], 0) })), enCalz = (x, y, m) => CZ.some(q => x > q.bb[0] - m && x < q.bb[2] + m && y > q.bb[1] - m && y < q.bb[3] + m && ((dentro(x, y, q.P[0]) && !q.P.slice(1).some(h => dentro(x, y, h))) || (m > 0 && q.P.some(r => dlinea(x, y, r, true) < m))));
const enSenda = (x, y, m) => D.sendas.some(P => (dentro(x, y, P[0]) && !P.slice(1).some(h => dentro(x, y, h))) || P.some(r => dlinea(x, y, r, true) < m));
/* eje de avenida: punto a la distancia s y desvío o (positivo: a la izquierda) */
function hazEje(A) { const S = [0]; for (let k = 1; k < A.length; k++) S.push(S[k - 1] + Math.hypot(A[k][0] - A[k - 1][0], A[k][1] - A[k - 1][1])); const L = S[S.length - 1];
  const at = s => { s = clamp(s, 0, L); let k = 1; while (k < S.length - 1 && S[k] < s) k++; const t = (s - S[k - 1]) / (S[k] - S[k - 1] || 1), a = A[k - 1], b = A[k], l = S[k] - S[k - 1] || 1; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), (b[0] - a[0]) / l, (b[1] - a[1]) / l, Math.min(a[2], b[2])]; };
  return { L, at, pt: (s, o) => { const q = at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; } }; }
const OE = hazEje(D.oeste), AL = hazEje(D.alto);
/* las hileras: marco de cada una */
const FI = D.filas.map(f => { const [cx, cy, ux, uy, st, T] = f, L = st * T.length; return { cx, cy, ux, uy, st, T, L, pt: (u, v) => [cx + ux * u - uy * v, cy + uy * u + ux * v] }; });
const JARDIN = f => f.cx > 5845 && f.cx < 6045 && f.cy > 5214, ZAGUAN = f => f.cy < 4980, MOLIV = f => f.cx > 6380 && (f.cy > 5130 || f.cx > 6590), NORTE = f => f.cy < 5236 && f.cy > 5220 && f.cx < 6110;
const TORRES = [[6593, 5160], [6601.5, 5136], [6613, 5105], [6620, 5082]], TU = [.92, .39];
const rect = (c, u, a, b) => { const v = [-u[1], u[0]]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [c[0] + u[0] * s * a / 2 + v[0] * t * b / 2, c[1] + u[1] * s * a / 2 + v[1] * t * b / 2]); };
const PISC1 = [[6256, 5150], [6258.5, 5142], [6263, 5136], [6268.5, 5133.5], [6272, 5136], [6272, 5142], [6268.5, 5147.5], [6263.5, 5151.5], [6259, 5153.5]];
const PISC2 = [[[6532, 5136], [6549, 5143.5], [6550, 5138], [6543.5, 5131], [6543.5, 5121], [6535, 5123]], [[6543.5, 5126], [6551.5, 5131.5], [6554, 5121], [6553.5, 5116.5], [6549, 5115], [6543.5, 5117.5]]];
const DECK2 = [[6518, 5132.5], [6548, 5146.5], [6552, 5145], [6558.5, 5114], [6549, 5112], [6530, 5120.5], [6520.5, 5127]];
/* el mirador: el balcón donde se juntan las rampas, las dos losas del parque de patinaje y la cancha cubierta */
const BALCON = [[6424.6, 5158.6], [6428.4, 5154.4], [6438.4, 5160.2], [6434.6, 5166.8]];
const PATIN = [[6473, 5043], [6481.6, 5045.6], [6484.2, 5052], [6483, 5057.4], [6479.4, 5061.2], [6474, 5062.8], [6473, 5062]];
const PATIN2 = [[6477, 5043.4], [6481.6, 5043.4], [6486, 5030], [6489.6, 5021.4], [6482.4, 5015.6], [6476, 5018], [6473.6, 5027.4], [6476.4, 5033.6]];
const CANCHA = [[6431.5, 5015.5], [6455.5, 5026], [6469.5, 4998], [6444.5, 4987.5]], CANCHITA = [[6520.5, 5094], [6530, 5099.5], [6537, 5086], [6527.5, 5081.5]];
/* las franjas sembradas que siguen a los senderos ladera abajo */
const FRANJAS = [[4, [6430, 5201], [6438, 5170], [6446, 5150], [6459.5, 5122], [6468, 5106]], [3, [6393.5, 5207], [6405, 5187.5], [6412, 5175.5]], [2.6, [6432, 5130], [6439.6, 5112], [6445.6, 5097]], [2.4, [6421, 5160], [6426, 5148]]];
/* barandas del parque: los quiebres oscuros que se ven en la foto aérea entre un sendero y el siguiente */
const BARANDAS = [[[6430.2, 5213], [6430, 5201.5], [6434.4, 5189], [6443, 5166.3], [6451.4, 5143.5], [6458.4, 5131], [6463.4, 5119.6], [6477, 5100.3]], [[6413.5, 5226.6], [6416.4, 5210.7], [6419.6, 5199.3], [6424.4, 5182]], [[6438, 5145], [6447.3, 5131.6], [6452.6, 5118.5], [6460, 5097.7], [6464, 5082], [6470.6, 5072.6], [6486.6, 5064], [6487.6, 5046], [6490.4, 5026]],
  [[6340.5, 5289], [6361, 5251], [6377, 5221.6]], [[6381, 5215.6], [6414, 5152]], [[6418.6, 5137], [6431, 5112.6], [6446.6, 5081], [6462.6, 5051], [6464.6, 5036]]];
const PARQUE = D.parque;

/* ───────── antes de levantar la ciudad: las calles del mapa que rehace este módulo y el monte que sobra ───────── */
export function prepMolivento() {
  if (!MOLI.pad || !W.ways || !W.cellPT) return;
  const si = () => true, gancho = (Q, k, f) => { const p = Q[k]; Q[k] = (x, y) => (p && p(x, y)) || f(x, y); };
  for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || Q.cls === 3 || Q.cls === 4) continue; let d = 0, toca = 0;
    for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (x < BB[0] - 20 || x > BB[2] || y < BB[1] || y > BB[3]) continue; if (enSector(x, y)) toca++; if (enSector(x, y) || dlinea(x, y, D.sector, true) < 9) d++; }
    if (toca && d === n) { Q.park = 1; MOLI.vias++; for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = si; if (Q.lift) Q.lift.fill(0); }
    else if (toca) for (const k of ['sinAnden', 'sinPoste', 'sinFarola', 'sinCalzada']) gancho(Q, k, (x, y) => enSector(x, y)); }
  if (W.junc) for (const J of W.junc) if (enSector(J.x, J.y)) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const p = W.sinZona; W.sinZona = (x, y) => (p && p(x, y)) || enSector(x, y); } { const p = W.sinSenal; W.sinSenal = (x, y) => (p && p(x, y)) || enSector(x, y); }
  const m = new Mascara(BB[0] - 12, BB[1] - 12, BB[2] + 12, BB[3] + 12, 3);
  for (const P of D.calz) m.poli(P[0], 0);
  for (const f of FI) m.poli([f.pt(-f.L / 2, -14), f.pt(f.L / 2, -14), f.pt(f.L / 2, 14), f.pt(-f.L / 2, 14)], 2);
  for (const b of D.bloques) m.poli(b[0], 6); for (const b of D.otros) m.poli(b[0], 3); for (const k in D.mall) m.poli(D.mall[k], 5);
  for (const c of TORRES) m.poli(rect(c, TU, 26, 22), 8); m.poli(PARQUE, 3); m.poli(CANCHA, 8); m.poli([[5870, 5136], [5906, 5136], [5906, 5160], [5870, 5160]], 3); m.poli([[6462, 5050], [6494, 5062], [6494, 5008], [6466, 5012]], 0); m.poli(DECK2, 6); m.poli([[6505, 5110], [6600, 5120], [6590, 5030], [6512, 5030]], 0);
  m.poli([[6400, 4862], [6560, 4862], [6735, 4920], [6700, 5020], [6500, 5000], [6400, 4945]], 0); m.poli([[6120, 5365], [6200, 5365], [6200, 5290], [6150, 5290]], 0);
  m.aplica(); MOLI.mask = m;
  if (META.labels) META.labels.push(['Molivento', 6540, 5200, 1], ['Mirador de Molivento', 6452, 5130, 2], ['Villavento', 6250, 5190, 1]);
  siembra(); MOLI.listo = true;
}
function siembra() {
  const R = rnd(2617), pon = (x, y, h, e, o) => { arbol(x, y, h, e, o); MOLI.arboles++; }, libre = (x, y, m) => !enCalz(x, y, m) && !enSenda(x, y, m) && !dentro(x, y, BALCON) && !dentro(x, y, PATIN) && !dentro(x, y, PATIN2);
  /* el separador de la avenida, cada 11 m, y los dos andenes */
  for (let s = 14, k = 0; s < OE.L - 6; s += 11, k++) { const p = OE.pt(s, 0), q = OE.at(s); if (cruce(s)) continue; pon(p[0], p[1], k % 3 === 1 ? 1.6 + R() * .6 : 4 + R() * 1.6, k % 3 === 1 ? 'arbusto' : 'plumosa'); }
  for (let s = 16, k = 0; s < AL.L - 70; s += 12, k++) if (!cruceA(s)) { const p = AL.pt(s, 0); pon(p[0], p[1], k & 1 ? 1.5 + R() * .6 : 3.4 + R() * 1.4, k & 1 ? 'arbusto' : 'plumosa'); }
  for (const sd of [-1, 1]) for (let s = 8; s < OE.L - 4; s += 12.5) { const w = OE.at(s)[4], p = OE.pt(s + R() * 3, sd * (w + 2.9)); if (p[0] > 5690 && !enCalz(p[0], p[1], 1.6) && !enCasa(p[0], p[1], 2.6)) pon(p[0], p[1], 5 + R() * 2.5, ['almendro', 'guayacan', 'ficus', 'rosado'][(R() * 4) | 0]); }
  /* el parque: arbolitos jóvenes en la ladera, más tupidos en la cuña del norte */
  for (let k = 0, t = 0; k < 64 && t < 1500; t++) { const x = 6340 + R() * 152, y = 5018 + R() * 280; if (!dentro(x, y, PARQUE) || dlinea(x, y, PARQUE, true) < 2 || !libre(x, y, 1.3)) continue; const alto = y > 5235; if (!alto && R() < .25) continue; k++; pon(x, y, alto ? 4.5 + R() * 2.5 : 2.2 + R() * 2, alto ? ['mango', 'ficus', 'guayacan'][k % 3] : ['guayacan', 'almendro', 'rosado', 'arbusto', 'arbusto'][k % 5]); }
  for (const [x, y, h] of [[6319, 5325.5, 3.4], [6328.5, 5318.4, 3], [6325.6, 5327, 2.6]]) pon(x, y, h, 'guayacan');
  for (const [x, y] of [[6524, 5134], [6556, 5120], [6530, 5118], [6254, 5147], [6262, 5157]]) pon(x, y, 5.5, 'plumosa');
  for (const [x, y] of [[6530, 5075], [6545, 5088], [6562, 5060], [6538, 5062], [6572, 5046], [6516, 5112], [6555, 5078]]) pon(x, y, 5 + R() * 3, R() < .5 ? 'guayacan' : 'mango');
}
const cruce = s => { const q = OE.at(s); return [[5841, 9], [5916, 5], [5955, 5], [5990, 5], [6024.5, 5], [6057, 6], [6092, 8], [6131, 7], [6201, 13], [6250, 0]].some(c => Math.abs(q[0] - c[0]) < c[1]); };
const cruceA = s => { if (s < 9) return true; const q = AL.at(s); return [[6449, 5217, 9], [6475, 5170, 8], [6528, 4958, 13]].some(c => Math.hypot(q[0] - c[0], q[1] - c[1]) < c[2]); };
const enCasa = (x, y, m) => FI.some(f => { const dx = x - f.cx, dy = y - f.cy, u = dx * f.ux + dy * f.uy, v = -dx * f.uy + dy * f.ux, i = Math.floor((u + f.L / 2) / f.st), t = f.T[i]; return !!t && v > t[0] - m && v < t[1] + m; });

/* ───────── texturas ─────────
   Lienzo de fachadas de 4 × 6 celdas. Filas: 0 Villavento, 1 Molivento y 2 Jardín Colonial (casas de dos pisos, 6 × 6 m); 3 piso de las torres
   de Molivento (media fachada de 8,5 m, culata, unión y ladrillo pintado); 4 El Zaguán (tres pisos, 6 × 8,7 m); 5 piso de los bloques de Villavento */
const FILAS = 6, ALTO = [6, 6, 6, 2.9, 8.7, 2.6];
function fachadas() {
  const N = 1024, C = N / 4, mk = () => { const c = document.createElement('canvas'); c.width = N; c.height = C * FILAS; return c; }, cv = mk(), ce = mk(), c = cv.getContext('2d'), e = ce.getContext('2d'), R = rnd(515); e.fillStyle = '#000'; e.fillRect(0, 0, N, C * FILAS);
  const luces = ['#ffd9a0', '#ffe6bd', '#ffcf8c', '#000', '#000', '#000'];
  for (let j = 0; j < FILAS; j++) for (let i = 0; i < 4; i++) { const Hm = ALTO[j], An = j === 3 && i === 0 ? 8.5 : 6, k = C / An, q = C / Hm; for (const g of [c, e]) { g.save(); g.beginPath(); g.rect(i * C, j * C, C, C); g.clip(); }
    const r = (x, y, a, b, col, g) => { (g || c).fillStyle = col; (g || c).fillRect(i * C + x * k, (j + 1) * C - (y + b) * q, a * k, b * q); };
    const vid = (x, y, a, b, marco) => { r(x - .07, y - .07, a + .14, b + .14, marco); r(x, y, a, b, '#2b3a43'); r(x, y + b * .55, a, b * .45, 'rgba(150,180,195,.28)'); r(x + a / 2 - .03, y, .06, b, marco); const l = luces[(R() * 6) | 0]; if (l !== '#000') r(x, y, a, b, l, e); };
    const mancha = (col, n) => { for (let m = 0; m < n; m++) r(R() * An, R() * Hm * .97, .05 + R() * .3, .03 + R() * .1, col); }, reja = (x, y, a, b) => { r(x, y + b - .05, a, .05, '#26282a'); for (let b_ = 0; b_ * .16 < a; b_++) r(x + b_ * .16, y, .025, b, '#26282a'); };
    if (j === 0) { /* Villavento: planta baja blanca y arriba el cajón de color, con el balcón de antepecho curvo; entre casa y casa, el machón gris */
      const ac = ['#c9803a', '#b4623c', '#c67a36', '#a85a3a'][i], os = ['#a9672b', '#8f4a2b', '#a5632a', '#85442a'][i]; r(0, 0, 6, 6, '#eceae4'); mancha('rgba(90,80,60,.05)', 60); r(0, 0, 6, .3, '#a19c92');
      r(0, 0, .55, 6, '#6f6d68'); for (let y = .5; y < 5.4; y += .28) r(.12, y, .3, .05, 'rgba(30,30,30,.35)');
      r(.85, .3, 1, 2.1, '#dcdad4'); r(.93, .35, .84, 1.98, '#8c8a84'); vid(2.3, .85, 1.6, 1.4, '#f4f3ef'); vid(4.5, .85, .9, 1.4, '#f4f3ef');
      r(.55, 2.62, 5.45, .06, 'rgba(0,0,0,.35)'); r(.55, 4.72, 5.45, 1.28, ac); r(.55, 4.66, 5.45, .06, os); r(.55, 5.9, 5.45, .1, '#e8e4da');
      r(.55, 2.7, 5.45, 1.96, '#d9d6cd'); vid(1, 2.95, 1.9, 1.7, '#3b3c3d'); vid(3.6, 3.3, 1.7, 1.3, '#3b3c3d'); r(.7, 2.68, 3, .95, ac); r(.7, 2.68, 3, .1, os); c.fillStyle = ac; r(3.7, 2.68, .25, .7, ac); reja(.75, 3.62, 2.95, .32); r(3.95, 2.68, 2.05, .3, ac); }
    else if (j === 1) { /* Molivento: casas blancas de remate recto, con un paño tostado o marrón */
      const ac = ['#a98d70', '#74432f', '#8b8780', '#a98d70'][i]; r(0, 0, 6, 6, '#efeeea'); mancha('rgba(90,80,60,.05)', 60); r(0, 0, 6, .35, '#a19c92'); r(0, 0, .12, 6, 'rgba(60,55,45,.18)'); r(0, 5.5, 6, .06, 'rgba(0,0,0,.16)'); r(0, 5.56, 6, .44, '#f5f4f1');
      r(4.4, 2.85, 1.4, 2.6, ac); r(0, 2.75, 6, .12, '#cfcfca'); r(.5, .35, 1.05, 2.15, '#4a3525'); r(.62, 1.35, .8, .95, 'rgba(210,190,150,.18)'); vid(2.05, .7, 2.6, 1.75, '#3b3e41'); vid(.7, 3.2, 1.5, 1.9, '#3b3e41'); vid(2.7, 3.2, 1.4, 1.9, '#3b3e41'); reja(.6, 3.1, 1.7, .95); reja(2.6, 3.1, 1.6, .95); }
    else if (j === 2) { r(0, 0, 6, 6, '#a65b41'); for (let y = 0; y < 6; y += .15) r(0, y, 6, .025, 'rgba(70,35,25,.28)'); mancha('rgba(70,30,20,.12)', 220); mancha('rgba(225,150,120,.12)', 160); r(0, 0, 6, .3, '#8e8a80'); r(0, 2.72, 6, .24, '#d8cfbd'); r(0, 0, .14, 6, 'rgba(50,25,18,.3)');
      r(.6, .3, 1, 2.15, i & 1 ? '#e7e1d2' : '#4b3526'); vid(2.2, .95, 1.5, 1.35, '#efeade'); vid(4.3, .95, 1.1, 1.35, '#efeade'); vid(.8, 3.8, 1.5, 1.4, '#efeade'); vid(3.4, 3.2, 1.9, 2.05, '#efeade'); for (let b = 0; b < 14; b++) r(3.2 + b * .17, 3.05, .07, .85, '#efeade'); r(3.15, 3.9, 2.35, .09, '#efeade'); }
    else if (j === 3) { const LA = '#6e3527';
      if (i === 0) { r(0, 0, 8.5, 2.9, '#ebeae5'); r(0, 0, 1.7, 2.9, LA); for (const x of [1.85, 2.75]) vid(x, .5, .75, 2.2, '#f3f3f0'); r(1.7, 0, 1.9, .42, '#dcdbd6'); r(3.8, .15, 2.6, 2.6, '#8d8c88'); vid(4.1, .25, 1.9, 2.2, '#d9d9d5'); r(3.6, 0, 3, .22, '#f7f6f3'); r(3.65, .22, 2.9, .85, 'rgba(120,160,180,.62)'); r(3.65, 1.05, 2.9, .06, '#e9eef0'); r(6.6, 0, 1.9, 2.9, '#77767a'); vid(6.95, 1, .9, 1.2, '#e6e6e2'); }
      else if (i === 1) { r(0, 0, 6, 2.9, '#ebeae5'); vid(2.5, .5, 1, 2.1, '#8f918f'); r(2.4, 0, 1.2, .42, '#cfcec9'); r(0, 0, 6, .05, 'rgba(0,0,0,.08)'); }
      else if (i === 2) { r(0, 0, 6, 2.9, '#e4e3de'); r(1.6, 0, 2.8, 2.9, '#55565a'); for (const y of [.5, 1.4]) r(1.8, y, 2.4, .5, '#2f3b42'); }
      else { r(0, 0, 6, 2.9, LA); mancha('rgba(30,10,5,.1)', 60); r(0, 0, 6, .04, 'rgba(0,0,0,.2)'); } }
    else if (j === 4) { /* El Zaguán: tres pisos blancos, la planta baja y una faja de ladrillo naranja, un paño vinotinto en los altos y balcones de baranda blanca */
      const LN = '#b95a35', VT = '#54291f', m = i & 1, bx = (x, a) => m ? 6 - x - a : x; r(0, 0, 6, 8.7, '#ecebe6'); mancha('rgba(90,80,60,.05)', 60); r(0, 0, 6, 2.75, LN); r(bx(5.1, .9), 2.75, .9, 5.6, LN); for (let y = 0; y < 8.3; y += .2) r(y < 2.75 ? 0 : bx(5.1, .9), y, y < 2.75 ? 6 : .9, .03, 'rgba(80,30,18,.28)');
      r(0, 0, 6, .3, '#a19c92'); r(0, 2.7, 6, .16, '#e4e2db'); r(bx(2.3, 1.1), 2.86, 1.1, 5.2, VT); r(0, 8.45, 6, .25, '#6d6f70'); r(bx(.4, 1), .3, 1, 2.1, '#5b4433'); vid(bx(2, 1.5), 1, 1.5, 1.35, '#efeeea'); vid(bx(4.2, 1.2), 1, 1.2, 1.35, '#efeeea');
      for (const y of [2.95, 5.75]) { vid(bx(.35, 1.6), y + .1, 1.6, 2.1, '#f4f4f1'); r(bx(.2, 1.9), y - .05, 1.9, .1, '#d5d3cc'); r(bx(.2, 1.9), y + .95, 1.9, .07, '#fbfbf9'); for (let q = 0; q < 13; q++) r(bx(.2 + q * .155, .03), y, .03, .95, '#fbfbf9'); vid(bx(3.7, 1.1), y + .75, 1.1, 1.35, '#f4f4f1'); } }
    else { const OL = '#77746a'; r(0, 0, 6, 2.6, '#edebe6'); if (i === 2) { r(0, 0, 6, 2.6, OL); mancha('rgba(20,20,15,.06)', 40); }
      else if (i === 0) { r(.4, .1, 2.9, 2.4, '#8d8a80'); vid(.8, .2, 2, 2.1, '#f1f0ec'); r(.25, 0, 3.2, .85, '#a9553a'); r(.25, .85, 3.2, .06, '#3a3a3a'); vid(4.2, .9, 1.1, 1.2, '#f1f0ec'); }
      else if (i === 1) { vid(.6, .9, 1.3, 1.2, '#f1f0ec'); r(2.5, .1, 2.9, 2.4, '#8d8a80'); vid(2.9, .2, 2, 2.1, '#f1f0ec'); r(2.35, 0, 3.2, .85, '#a9553a'); r(2.35, .85, 3.2, .06, '#3a3a3a'); }
      else { vid(2.6, 1, .7, .8, '#8d9092'); } r(0, 0, 6, .04, 'rgba(0,0,0,.12)'); }
    c.restore(); e.restore(); }
  const t = new THREE.CanvasTexture(cv), te = new THREE.CanvasTexture(ce); t.colorSpace = te.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; te.anisotropy = 2;
  const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: te, emissive: 0xffffff, emissiveIntensity: 0, roughness: .88, metalness: 0, side: THREE.DoubleSide }); m.userData.night = .95; TRK.nightMats = (TRK.nightMats || []).concat(m); return m;
}
/* celda (i, j) del lienzo, de la fracción v0 a la v1 de su alto y u0 a u1 de su ancho (u0 > u1: en espejo) */
const celda = (i, j, u0 = 0, u1 = 1, v0 = 0, v1 = 1) => { const e = .004, U = u => (i + clamp(u, e, 1 - e)) / 4, V = v => 1 - (j + 1 - clamp(v, e, 1 - e)) / FILAS, a = U(u0), b = U(u1), y0 = V(v0), y1 = V(v1); return [a, y0, b, y0, b, y1, a, y1]; };
/* reja de barrotes (una vuelta cada 2 m) y grafitis del parque de patinaje */
function rejas(col) { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = col; for (let k = 0; k < 16; k++) c.fillRect(k * 8, 6, 2, 56); c.fillRect(0, 2, 128, 5); c.fillRect(0, 56, 128, 4); c.fillRect(0, 0, 5, 64); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, alphaTest: .35, roughness: .6, metalness: .2, side: THREE.DoubleSide }); }
function grafiti() { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const c = cv.getContext('2d'), R = rnd(77), C = ['#2f8fb0', '#e2574c', '#f0b23c', '#6b4fa0', '#e98fb4', '#3e9b6b', '#f4f2ea', '#262628']; c.fillStyle = '#a9a69d'; c.fillRect(0, 0, 1024, 128); c.lineCap = c.lineJoin = 'round';
  for (let k = 0; k < 13; k++) { const x = k * 79 + R() * 20, a = C[(R() * 6) | 0], b = C[6 + ((R() * 2) | 0)]; const tz = () => { c.beginPath(); c.moveTo(x, 40 + R() * 50); for (let q = 0; q < 5; q++) c.bezierCurveTo(x + R() * 90, 14 + R() * 30, x + R() * 90, 84 + R() * 36, x + 8 + q * 17, 24 + R() * 84); }; tz(); c.strokeStyle = a; c.lineWidth = 17; c.stroke(); c.strokeStyle = b; c.lineWidth = 4; c.stroke(); tz(); c.strokeStyle = C[(R() * 6) | 0]; c.lineWidth = 6; c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: .85, side: THREE.DoubleSide }); }

/* tiende un polígono con huecos sobre el suelo: parte siempre el lado más largo, así no se abren rendijas ni se disparan los triángulos */
function tiende(B, P, dz, tile, maxL, col) {
  const V = p => new THREE.Vector2(p[0], p[1]), hs = P.slice(1), all = P[0].concat(...hs), m2 = maxL * maxL, ix = new Map();
  const v = p => { const k = p[0] * 131072 + p[1]; let i = ix.get(k); if (i === undefined) { i = B.v([p[0], p[1], gz(p[0], p[1]) + dz], p[0] / tile, p[1] / tile, col); ix.set(k, i); } return i; }, d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const pila = THREE.ShapeUtils.triangulateShape(P[0].map(V), hs.map(h => h.map(V))).map(f => f.map(i => all[i]));
  while (pila.length) { const [a, b, c] = pila.pop(), ab = d2(a, b), bc = d2(b, c), ca = d2(c, a), mx = Math.max(ab, bc, ca);
    if (mx > m2) { if (mx === ab) { const m = mid(a, b); pila.push([a, m, c], [m, b, c]); } else if (mx === bc) { const m = mid(b, c); pila.push([a, b, m], [a, m, c]); } else { const m = mid(c, a); pila.push([a, b, m], [m, b, c]); } continue; }
    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) B.i.push(v(a), v(b), v(c)); else B.i.push(v(a), v(c), v(b)); }
}

/* ───────── la obra ───────── */
const ZC = .1, ZA = .24;
export function buildMolivento() {
  if (!MOLI.listo) return; const t0 = performance.now();
  const O = new Obra('molivento'), F = new Obra('molivento-detalle'), K = kit(F), S = O.S, T = O.T, p3 = K.p3, R = rnd(909), LUCES = [], std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .8, metalness: 0 }, o || {}));
  const mFac = fachadas(), mMuro = std(0xffffff, { vertexColors: true, roughness: .9, side: THREE.DoubleSide }), mPint = std(0xffffff, { vertexColors: true, roughness: .75, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), mBar = std(0x3d4246, { roughness: .5, metalness: .4 }), mRojo = std(0xa8322a), mAma = std(0xd9a21f), mClara = rejas('#b4b7b5'), mSeto = std(0x5f8a2e, { roughness: 1 }), mReja = rejas('#2c3032'), mVerde = rejas('#2c5a46'), mGraf = grafiti(), mCon = std(0xb9b5ab), mBanco = std(0xd9d6cd), mSiembra = std(0x56742f, { roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), mPintura = std(0xffffff, { vertexColors: true, roughness: .35, metalness: .3 });
  const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

  /* 1. calzadas, andenes con su bordillo y senderos */
  { const Bc = O.bs(S.asf), Ba = O.bs(S.con), Bs = O.bs(S.con), Bk = O.bs(mMuro), GR = lin('#a8a59c');
    for (const P of D.calz) { tiende(Bc, P, ZC, 5, 5); for (const r of P) for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let i = 0; i < n; i++) { const p = K.mix(a, b, i / n), q = K.mix(a, b, (i + 1) / n), zp = gz(p[0], p[1]), zq = gz(q[0], q[1]); Bk.quad(p3(q, zq - .1), p3(p, zp - .1), p3(p, zp + ZA), p3(q, zq + ZA), null, GR); } } }
    for (const P of D.andenes) tiende(Ba, P, ZA, 2.4, 5); for (const P of D.sendas) tiende(Bs, P, .16, 2.4, 4); }

  /* 2. la avenida: dos calzadas con su separador sembrado, abajo y arriba, y las líneas de carril */
  { const Bp = F.bs(mPint), Bm = O.bs(mMuro), Bv = O.bs(S.pas), BL = lin('#e9e7df'), AM = lin('#d9a82a'), GR = lin('#b5b2a8');
    const franja = (B, E, s0, s1, o0, o1, dz, col, paso) => { const n = Math.max(1, Math.ceil((s1 - s0) / (paso || 4))); for (let i = 0; i < n; i++) { const a = lerp(s0, s1, i / n), b = lerp(s0, s1, (i + 1) / n), q = [E.pt(a, o0), E.pt(b, o0), E.pt(b, o1), E.pt(a, o1)].map(p => [p[0], p[1], gz(p[0], p[1]) + dz]); B.quad(q[0], q[1], q[2], q[3], [0, a / 3, 0, b / 3, 1, b / 3, 1, a / 3], col); } };
    const separador = (E, a, z, corte) => { let ini = null; for (let s = a; s <= z; s += 1) { const c = corte(s) || s > z - 1; if (!c && ini === null) ini = s; if (c && ini !== null) { if (s - ini > 5) { const h = .28; for (const sd of [-1, 1]) { franja(Bm, E, ini, s, sd > 0 ? .55 : -.8, sd > 0 ? .8 : -.55, h, GR); const n = Math.ceil((s - ini) / 5); for (let i = 0; i < n; i++) { const a = E.pt(lerp(ini, s, i / n), sd * .8), b = E.pt(lerp(ini, s, (i + 1) / n), sd * .8); Bm.quad(p3(a, gz(a[0], a[1])), p3(b, gz(b[0], b[1])), p3(b, gz(b[0], b[1]) + h), p3(a, gz(a[0], a[1]) + h), null, GR); } } franja(Bv, E, ini, s, -.55, .55, h - .02); } ini = null; } } };
    separador(OE, 6, OE.L - 6, cruce); separador(AL, 9, AL.L - 60, cruceA);
    for (let s = 4; s < OE.L - 8; s += 7) if (!cruce(s + 1.5)) for (const sd of [-1, 1]) { const o = sd * (.8 + Math.min(OE.at(s)[4], 8.2)) / 2; franja(Bp, OE, s, s + 3, o - .06, o + .06, ZC + .05, BL); }
    for (let s = 3; s < AL.L - 4; s += 7) for (const sd of [-1, 1]) { const o = sd * Math.min(AL.at(s)[4], 9) / 2; franja(Bp, AL, s, s + 3, o - .06, o + .06, ZC + .05, BL); }
    /* cebras: en los accesos y arriba, frente al mirador */
    const cebra = (E, s) => { const w = Math.min(E.at(s)[4], 9) - .5; for (let o = -w; o < w; o += 1) if (Math.abs(o + .25) > .9) franja(Bp, E, s - 1.6, s + 1.6, o, o + .5, ZC + .045, BL); };
    for (const s of [150, 262, 318, 506]) cebra(OE, s); for (const s of [14, 92, 178]) cebra(AL, s);
    /* resaltos: los seis que puso la Alcaldía en 2026 en el corredor (plataformas ocre, como las de las fotos de 2024; su sitio exacto, estimado) */
    for (const [E, s] of [[OE, 60], [OE, 215], [OE, 400], [AL, 60], [AL, 130], [AL, 215]]) { const w = Math.min(E.at(s)[4], 9) - .3; for (const sd of [-1, 1]) { const a = sd > 0 ? 1 : -w, b = sd > 0 ? w : -1; franja(Bp, E, s - 1.7, s + 1.7, a, b, ZC + .1, lin('#b99a55'), 1.7); } } }

  /* 3. las casas en hilera: dos frentes por hilera, cubierta a dos aguas escalonada con la cuesta */
  { const ze_ = h => h.ze - .02, Bf = O.buf(mFac), Bm = O.buf(mMuro), Bt = { fib: O.buf(T.fib), gris: O.buf(T.losa), met: O.buf(T.met), teja: O.buf(T.teja) }, Bd = O.bs(S.con), COL = { 0: lin('#e6e3da'), 1: lin('#e9e8e4'), 2: lin('#9c573f'), 4: lin('#e6e4dd') }, OSC = lin('#54575a'), PA = { 0: lin('#c67a36'), 1: lin('#a98d70'), 4: lin('#b8573a'), 5: lin('#b4623c') }; let nf = 0;
    for (const f of FI) { nf++; const zg3 = ZAGUAN(f), j = JARDIN(f) ? 2 : zg3 ? 4 : MOLIV(f) || NORTE(f) ? 1 : 0, mt = j === 2 ? 'teja' : zg3 || NORTE(f) ? 'met' : j ? 'gris' : 'fib', Hc = ALTO[j], col = COL[j], n = f.T.length;
      const H = f.T.map((t, k) => { if (!t) return null; const u = -f.L / 2 + (k + .5) * f.st, a = f.pt(u, t[0]), b = f.pt(u, t[1]), za = gz(a[0], a[1]), zb = gz(b[0], b[1]), g = Math.max(za, zb), ze = zg3 ? g + 8.7 : clamp(t[2] - .4, g + 5.4, g + 7.2); return { ze, zr: ze + Math.min(1.5, (t[1] - t[0]) * .065) + (j === 2 ? .7 : 0), za, zb }; });
      for (let k = 0; k < n; k++) { const t = f.T[k], h = H[k]; if (!t) continue; MOLI.casas++; const u0 = -f.L / 2 + k * f.st, u1 = u0 + f.st, vm = (t[0] + t[1]) / 2;
        for (const sd of [0, 1]) { const v = t[sd], a = sd ? f.pt(u1, v) : f.pt(u0, v), b = sd ? f.pt(u0, v) : f.pt(u1, v), zg = Math.min(gz(a[0], a[1]), gz(b[0], b[1])) - .3, zb = h.ze - Hc, va = ((nf * 5 + k * 3 + sd * 2 + (k >> 2)) % 4);
          Bf.quad(p3(a, zb), p3(b, zb), p3(b, h.ze), p3(a, h.ze), celda(va, j)); if (zg < zb) Bm.quad(p3(a, zg), p3(b, zg), p3(b, zb), p3(a, zb), null, [.42, .4, .36]);
          /* el antejardín: su placa de concreto hasta el andén y, en muchas, el tejadillo del carro */
          const s0 = sd ? 1 : -1, q = [f.pt(u0 + .4, v), f.pt(u1 - .4, v), f.pt(u1 - .4, v + s0 * 4), f.pt(u0 + .4, v + s0 * 4)], c = f.pt((u0 + u1) / 2, v + s0 * 3); if (!enCalz(c[0], c[1], 0) && !enCasa(c[0], c[1], 0)) { const z = q.map(p => p3(p, gz(p[0], p[1]) + .1)); if (sd) Bd.quad(z[0], z[1], z[2], z[3], [0, 0, 2, 0, 2, 2, 0, 2]); else Bd.quad(z[1], z[0], z[3], z[2], [0, 0, 2, 0, 2, 2, 0, 2]);
            const r = R(); if (r < .22 && j < 2) { const zt = (sd ? h.zb : h.za) + 2.75, e = [f.pt(u0 + .3, v), f.pt(u1 - 2.6, v), f.pt(u1 - 2.6, v + s0 * 3.6), f.pt(u0 + .3, v + s0 * 3.6)], w = r < .14 ? [.8, .8, .78] : r < .18 ? lin('#9c4a38') : lin('#77736a'); Bm.quad(p3(e[0], zt + .25), p3(e[1], zt + .25), p3(e[2], zt), p3(e[3], zt), null, w); }
            else if (r < .55 && c[0] > 6120) O.carro(f.pt((u0 + u1) / 2 + .6, v + s0 * 2.4), [-f.uy, f.ux], (R() * 6) | 0); } }
        /* cubierta, con 35 cm de alero, y el patio de ropas junto al caballete */
        { const Br = Bt[mt], e = .35, tl = 2.6, ea = h.ze - .05, L0 = (vm - t[0] + e) / tl, q = (u, v, z) => p3(f.pt(u, v), z); Br.quad(q(u0, t[0] - e, ea), q(u1, t[0] - e, ea), q(u1, vm, h.zr), q(u0, vm, h.zr), [u0 / tl, 0, u1 / tl, 0, u1 / tl, L0, u0 / tl, L0]); Br.quad(q(u1, t[1] + e, ea), q(u0, t[1] + e, ea), q(u0, vm, h.zr), q(u1, vm, h.zr), [u1 / tl, 0, u0 / tl, 0, u0 / tl, L0, u1 / tl, L0]);
          if (j < 2 && t[1] - t[0] > 14 && (k & 1)) { const zz = h.zr + .04; Bm.quad(q(u0 - 1, vm - .8, zz), q(u0 + 1, vm - .8, zz), q(u0 + 1, vm + .8, zz), q(u0 - 1, vm + .8, zz), null, OSC); } }
        /* el murete blanco que separa una cubierta de otra */
        if (j < 2) for (const [v, z] of [[t[0], ze_(h)], [t[1], ze_(h)]]) Bm.quad(p3(f.pt(u0, v), z), p3(f.pt(u0, vm), h.zr), p3(f.pt(u0, vm), h.zr + .3), p3(f.pt(u0, v), z + .3), null, [.86, .85, .81]);
        /* medianeras: asoman donde la casa vecina queda más baja o no hay */
        for (const [u, o] of [[u0, k - 1], [u1, k + 1]]) { const w = H[o]; if (w && w.ze > h.ze - .04) continue; const zl = w ? w.ze - .3 : Math.min(h.za, h.zb) - 1, a = f.pt(u, t[0]), b = f.pt(u, t[1]), m = f.pt(u, vm); Bm.quad(p3(a, zl), p3(b, zl), p3(b, h.ze), p3(a, h.ze), null, col); Bm.tri(p3(a, h.ze), p3(b, h.ze), p3(m, h.zr), null, col);
          /* las culatas libres llevan su paño de color en la esquina y una ventana pequeña */
          if (!w && j !== 2) { const s = o < k ? -1 : 1, W = t[1] - t[0], z0 = Math.min(h.za, h.zb), g = (v0, v1, z1, z2, c, d) => { const A = f.pt(u + s * d, t[0] + v0), B = f.pt(u + s * d, t[0] + v1); Bm.quad(p3(A, z1), p3(B, z1), p3(B, z2), p3(A, z2), null, c); }, c = j === 4 ? PA[4] : j ? PA[1] : PA[nf & 1 ? 0 : 5], zt = h.ze - .25; g(.3, 2.6, z0, zt, c, .05); g(W - 2.6, W - .3, z0, zt, c, .05); for (const v of [W * .32, W * .64]) for (let y = z0 + 3.9; y < zt - .8; y += 2.8) { g(v - .5, v + .5, y - .05, y + 1.05, [.9, .9, .88], .05); g(v - .42, v + .42, y + .03, y + .97, [.03, .05, .07], .07); } } } } } }

  /* 4. edificios: bloques de Villavento con su planta del IGAC, las cuatro torres de Molivento, lo suelto y los locales */
  { const Bf = O.buf(mFac), Bm = O.buf(mMuro), GR = lin('#c9c7c0');
    /* cada lado se parte en vanos [desde, hasta, celda, en espejo]; pisos de alto hp */
    const torre = (P, zT, zG, hp, fila, vanos) => { const n = P.length, np = Math.max(1, Math.round((zT - zG) / hp)), h = (zT - zG) / np;
      for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .2) continue; for (const [f0, f1, i, esp] of vanos(k, L)) { const p = K.mix(a, b, f0), q = K.mix(a, b, f1), uv = esp ? celda(i, fila, 1, 0) : celda(i, fila); for (let s = 0; s < np; s++) Bf.quad(p3(p, zG + s * h), p3(q, zG + s * h), p3(q, zG + (s + 1) * h), p3(p, zG + (s + 1) * h), uv); }
        K.pano(Bm, a, b, zT, zT + .9, zT + .9, 3, GR); K.pano(Bm, a, b, zG - 3, zG, zG, 3, [.5, .49, .46]); }
      const x0 = P[0]; O.tapa(P, null, zT + .15, T.losa, 6, { uv: (x, y) => [x - x0[0], y - x0[1]] }); }, alta = P => { let z = -1e9; for (const p of P) z = Math.max(z, gz(p[0], p[1])); return z; };
    for (const [P, h, z] of D.bloques) torre(P, z, alta(P), 2.6, 5, (k, L) => L > 7 ? [[0, .5, 0], [.5, 1, 1]] : L > 4.3 ? [[0, .55, 2], [.55, 1, 3]] : [[0, 1, 2]]);
    /* las torres de Molivento van de a dos, unidas por el punto fijo: frentes al parqueadero y a la ladera, culatas con su cinta de ventanas */
    const V = [-TU[1], TU[0]], zt = [];
    for (const c of TORRES) { const P = rect(c, TU, 24, 17), zg = alta(P), zT = zg + 26.4; zt.push([zg, zT]); torre(P, zT, zg, 2.9, 3, k => k & 1 ? [[0, .5, 0], [.5, 1, 0, 1]] : [[0, .07, 3], [.07, .5, 1], [.5, .93, 1], [.93, 1, 3]]);
      for (const o of [-6, 1, 7]) box(O.parts, [c[0] + TU[0] * o, c[1] + TU[1] * o], zT, 3.4, 4, o === 1 ? 3 : 1.4, TU, O.M.blanco);
      LUCES.push([c[0] - TU[0] * 15, c[1] - TU[1] * 15, gz(c[0] - TU[0] * 15, c[1] - TU[1] * 15), 9]); }
    for (const [i, k] of [[0, 1], [2, 3]]) { const a = TORRES[i], b = TORRES[k], c = K.mix(a, b, .5), P = rect(c, TU, 12, Math.max(4, Math.hypot(a[0] - b[0], a[1] - b[1]) - 15)); torre(P, Math.min(zt[i][1], zt[k][1]) - .3, Math.max(zt[i][0], zt[k][0]), 2.9, 3, () => [[0, 1, 2]]); }
    for (const [P, h] of D.otros) { const c = [0, 1].map(i => P.reduce((s, p) => s + p[i], 0) / P.length); if (Math.hypot(c[0] - 6453, c[1] - 5238) < 6 || (c[0] > 5870 && c[0] < 5906 && c[1] < 5162)) continue;
      const jc = c[0] > 5845 && c[0] < 6050 && c[1] > 5230; O.edificio(P, null, { n: clamp(Math.round(h / 3.3), 1, 4), e: jc ? 'lad' : 'bla', r: jc && h < 10 ? 'cua' : 'losa', m: jc ? 'teja' : undefined, pp: .4 }, 3); }
    /* la portería de Molivento: la caseta y su marquesina blanca, un plano plegado que sube hacia la avenida */
    { const zg = gz(6451, 5243), al = (p, h) => p3(p, zg + h), A = [6448.6, 5243], B = [6452, 5242], C = [6462.3, 5224], E = [6459.4, 5220.4], M = [6449.6, 5231], BL = [.93, .93, .91], G2 = [.62, .62, .6];
      O.edificio([[6446.2, 5243.6], [6451.4, 5243.6], [6453.2, 5255], [6446.4, 5255]], null, { n: 1, e: 'bla', r: 'losa', pp: .3, col: [.8, .74, .66] }, 9);
      const T1 = [al(A, 3.2), al(M, 5.4), al(B, 4)], T2 = [al(M, 5.4), al(C, 4.2), al(B, 4)], T3 = [al(M, 5.4), al(E, 6.6), al(C, 4.2)]; for (const t of [T1, T2, T3]) { Bm.tri(t[0], t[1], t[2], null, BL); const q = t.map(p => [p[0], p[1], p[2] - .5]); Bm.tri(q[2], q[1], q[0], null, G2); }
      const bd = [al(A, 3.2), al(M, 5.4), al(E, 6.6), al(C, 4.2), al(B, 4)]; for (let k = 0; k < 5; k++) { const p = bd[k], q = bd[(k + 1) % 5]; Bm.quad([p[0], p[1], p[2] - .5], [q[0], q[1], q[2] - .5], q, p, null, BL); }
      for (const [p, h] of [[[6451, 5232], 4.8], [[6459.6, 5223], 5.2], [[6455.6, 5227.4], 4.6]]) cyl(O.parts, p, gz(p[0], p[1]) - .3, .16, .16, zg + h - gz(p[0], p[1]) + .1, O.M.blanco, 8); LUCES.push([6455, 5229, gz(6455, 5229), 9]); }
    /* los locales, por las fotos de coche de 2024: en la glorieta, la tienda naranja de cubierta gris a dos aguas y el centro comercial gris y blanco
       (plantas de OpenStreetMap); al arranque, la tienda blanca de marco rojo y los dos locales bajos de al lado (plantas de la foto aérea). Sin letreros */
    const base = P => { const q = P[0]; return Math.min(alta(P), gz(q[0], q[1]) + 1.2); };
    O.edificio(D.mall.ara, null, { n: 1, e: 'bla', r: 'dos', m: 'gris', z0: base(D.mall.ara), col: [1, .36, .1] }, 5); O.edificio(D.mall.mall, null, { n: 1, e: 'bla', r: 'losa', z0: base(D.mall.mall), pp: 1.6, col: [.42, .43, .45] }, 6);
    for (const [P, pp, col] of [[[[5890.4, 5137], [5903.6, 5137], [5903.6, 5157], [5890.4, 5157]], .9, [1, 1, 1]], [[[5881.6, 5141], [5890, 5141], [5890, 5157], [5881.6, 5157]], .3, [1, 1, 1]], [[[5872.4, 5141], [5881.2, 5141], [5881.2, 5156], [5872.4, 5156]], .4, [.5, .49, .48]]]) O.edificio(P, null, { n: 1, e: 'bla', r: 'losa', pp, col }, 4);
    tiende(O.bs(S.asf), [[[5871, 5157.6], [5906, 5157.6], [5906, 5166.8], [5871, 5166.8]]], .27, 5, 5); for (const [x, k] of [[5893, 0], [5896.2, 3], [5884, 5]]) O.carro([x, 5162], [0, -1], k);   /* parqueo en batería delante */
    F.cinta([[6337, 5330], [6350, 5339], [6362, 5344.5], [6376, 5344.6], [6390, 5346.5]], 3.4, .16, S.asf, 5);   /* y la entrada desde la glorieta; su trazado, estimado */
    { const zg = gz(5897, 5157), RJ = std(0xb3262e); box(O.parts, [5897, 5157.4], zg + 3.6, 14, .9, 1.1, [1, 0], RJ); for (const x of [5890.6, 5903.4]) box(O.parts, [x, 5157.4], zg - .5, 1, .9, 5.2, [1, 0], RJ); box(O.parts, [5898.4, 5157.2], zg + 4.7, 1.8, 1.2, 2, [1, 0], RJ); LUCES.push([5897, 5161, gz(5897, 5161), 8]); } }

  /* 5. piscinas y zonas comunes */
  tiende(O.bs(S.ado), [DECK2], .1, 2, 5); for (const P of PISC2) tiende(O.bs(S.agua), [P], .2, 4, 6); tiende(O.bs(S.agua), [PISC1], .2, 4, 6);
  O.edificio([[6516.5, 5111.5], [6520.5, 5119.6], [6534, 5113], [6531, 5105]], null, { n: 1, e: 'bla', r: 'met', pp: .5 }, 5);   /* el salón y la cubierta blanca */
  O.cobertizo([[6546, 5108], [6557.4, 5111], [6562.4, 5092.6], [6551, 5090]], { h: 3.6, m: 'met', paso: 6 });
  { const mC = cancha('multi'), u = [6537 - 6530, 5086 - 5099.5], l = Math.hypot(u[0], u[1]), ej = P => { const c = K.mix(P[0], P[2], .5), a = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]), b = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), d = [(P[2][0] - P[1][0]) / a, (P[2][1] - P[1][1]) / a]; return { L: a, W: b, uv: (x, y) => [(x - c[0]) * d[0] + (y - c[1]) * d[1], -(x - c[0]) * d[1] + (y - c[1]) * d[0]] }; };
    F.losa(CANCHITA, null, .16, mC, null, ej(CANCHITA)); for (const P of [[[6546, 5111], [6551, 5090], [6555, 5063], [6556, 5054], [6552.4, 5047], [6558, 5037], [6567, 5026]], [[6556, 5053], [6564, 5048.6]]]) F.cinta(P, .9, .14, S.con, 2.4);
    /* la cancha cubierta: losa, postes y bóveda blanca con los costados abiertos */
    const P = CANCHA, zc = Math.max(...P.map(p => gz(p[0], p[1]))) + .1, z1 = zc + 6.5, N = 8, Bv = O.buf(T.met), Bm = O.buf(mMuro), q = (u, v) => K.mix(K.mix(P[0], P[1], u), K.mix(P[3], P[2], u), v), al = u => z1 + 2.6 * Math.sin(Math.PI * u);
    O.tapa(P, null, zc, mC, null, ej(P)); for (let k = 0; k < 4; k++) K.pano(Bm, P[k], P[(k + 1) % 4], zc - 5, zc, zc, 3, [.6, .59, .56]);
    for (let k = 0; k < N; k++) { const a = k / N, b = (k + 1) / N; Bv.quad(p3(q(a, 0), al(a)), p3(q(a, 1), al(a)), p3(q(b, 1), al(b)), p3(q(b, 0), al(b)), [0, a * 9, 10, a * 9, 10, b * 9, 0, b * 9]); for (const v of [0, 1]) Bm.quad(p3(q(a, v), z1 - .5), p3(q(b, v), z1 - .5), p3(q(b, v), al(b)), p3(q(a, v), al(a)), null, [.9, .9, .88]); }
    for (let k = 0; k <= 5; k++) for (const u of [0, 1]) { const p = q(u, k / 5); cyl(O.parts, p, zc, .14, .14, z1 - zc, O.M.blanco, 8); if (k) { const o = q(u, (k - 1) / 5); beam(O.parts, p3(o, z1 - .1), p3(p, z1 - .1), .2, .3, O.M.blanco, false); } }
    K.valla(F.buf(mReja), [P[0], P[1], P[2], P[3], P[0]], 1.4, 2, () => zc); LUCES.push([6450, 5007, zc, 13]); }

  /* 6. el mirador */
  { const Bh = F.buf(mCon), Bl = F.bs(S.ado), Bg = F.bs(S.con);
    const Bb = F.buf(mVerde), baranda = (P, zf, h) => { for (let k = 0; k < P.length - 1; k++) { const n = Math.max(1, Math.ceil(Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]) / 4)); for (let i = 0; i < n; i++) { const a = K.mix(P[k], P[k + 1], i / n), b = K.mix(P[k], P[k + 1], (i + 1) / n); if (!enCalz(a[0], a[1], .4) && !enCalz(b[0], b[1], .4)) K.valla(Bb, [a, b], h, 2, zf); } } };
    const zs = p => gz(p[0], p[1]);
    /* el balcón: losa a nivel sobre un muro, volada hacia Pereira, con baranda en los tres lados que caen */
    const zb = Math.max(...BALCON.map(zs)) + .22; F.tapa(BALCON, null, zb, S.ado, 2, { uv: (x, y) => [x, y] }); for (let k = 0; k < 4; k++) { const a = BALCON[k], b = BALCON[(k + 1) % 4]; Bh.wall(a, b, zb, zb, zs(a) - .6, zs(b) - .6, .3, 2); }
    baranda([BALCON[3], BALCON[0], BALCON[1]], () => zb, 1.1); for (const q of [[6430.5, 5162], [6433, 5157.8]]) box(F.parts, q, zb, 2.2, .5, .45, [.86, .5], mBanco);
    LUCES.push([6431.5, 5160.5, zb, 8]);
    for (const [w, ...P] of FRANJAS) F.cinta(P, w / 2, .1, mSiembra, 3); for (const P of BARANDAS) baranda(P, p => zs(p) - .05, 1.1);
    /* el parque de patinaje: dos losas, la rampa curva con sus grafitis, el cajón y el plano inclinado de abajo */
    tiende(Bg, [PATIN], .2, 2.4, 4); tiende(Bg, [PATIN2], .18, 2.4, 4);
    { const Bq = F.buf(mGraf), N = 14, M = 5, c = [6474, 5052.6], zc = Math.max(zs([6480, 5054]), zs([6476, 5060])) + .2, pt = (i, m) => { const a = 1.75 - i / N * 1.95, t = m / M, r = 7.7 + 2 * Math.sin(t * 1.35), h = 2 * (1 - Math.cos(t * 1.35)); return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, zc - .05 + h]; };
      for (let i = 0; i < N; i++) { for (let m = 0; m < M; m++) Bq.quad(pt(i, m), pt(i + 1, m), pt(i + 1, m + 1), pt(i, m + 1), [i / N, m / M, (i + 1) / N, m / M, (i + 1) / N, (m + 1) / M, i / N, (m + 1) / M]); const a = pt(i, M), b = pt(i + 1, M), f = (p, r, z) => [c[0] + (p[0] - c[0]) * r, c[1] + (p[1] - c[1]) * r, z]; Bh.quad(a, b, f(b, 1.05, b[2]), f(a, 1.05, a[2])); Bh.quad(f(a, 1.05, a[2]), f(b, 1.05, b[2]), f(b, 1.05, zc - 1), f(a, 1.05, zc - 1)); }
      const caj = (p, u, l, w, h) => { const P = rect(p, u, l, w), z = Math.max(...P.map(zs)) + .2; for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 12; Bq.quad(p3(a, z - 1), p3(b, z - 1), p3(b, z + h), p3(a, z + h), [0, 0, L, 0, L, 1, 0, 1]); } F.tapa(P, null, z + h, S.con, 2.4, { uv: (x, y) => [x, y] }); };
      caj([6475.2, 5051.6], [.1, 1], 6.5, .5, .5); caj([6481.4, 5031], [.36, -.93], 5.5, .6, .6); { const P = rect([6477.4, 5028], [.34, -.94], 7, 4.6), z = Math.max(...P.map(zs)) + .2; Bq.quad(p3(P[0], z), p3(P[1], z), p3(P[2], z + 1.1), p3(P[3], z + 1.1), [0, 0, .6, 0, .6, 1, 0, 1]); for (const [a, b] of [[1, 2], [3, 0]]) { const lo = a === 1 ? P[1] : P[0], hi = a === 1 ? P[2] : P[3]; Bh.tri(p3(lo, z), p3(hi, z), p3(hi, z + 1.1)); } K.pano(Bh, P[2], P[3], z - .8, z + 1.1, z + 1.1, 3); }
      baranda([[6470, 5043.6], [6476.6, 5044]], p => zs(p) + .2, 1.05); LUCES.push([6478, 5053, zc, 11]); }
    /* mesas blancas con sus bancas, regadas por el prado junto al paseo */
    for (const [x, y] of [[6451.5, 5181], [6453.6, 5172], [6457, 5164], [6458.6, 5155], [6463.4, 5147.4], [6464.6, 5138.6], [6467.4, 5128.4], [6470.6, 5120.6], [6409.5, 5232], [6411.4, 5222], [6408, 5214], [6392, 5232], [6394, 5221], [6426.4, 5222], [6412.6, 5204]]) { const z = zs([x, y]) + .04; cyl(F.parts, [x, y], z - .1, .16, .12, .8, mCon, 8); cyl(F.parts, [x, y], z + .7, .55, .55, .08, mBanco, 14); for (let k = 0; k < 4; k++) { const a = k * 1.571 + .5; cyl(F.parts, [x + Math.cos(a) * .95, y + Math.sin(a) * .95], z - .1, .17, .19, .55, mBanco, 8); } }
    /* farolas de sendero: poste gris y cabeza roja; y el mástil de reflectores del parque de patinaje */
    for (const p of [[6394.6, 5256], [6402.6, 5232], [6406.4, 5213], [6416, 5193.6], [6420, 5229], [6428.6, 5196], [6394.6, 5205.6], [6410.6, 5186.6], [6417, 5150], [6440, 5146.4], [6446.6, 5135.6], [6448, 5112], [6456.6, 5099], [6460.6, 5113.6], [6466, 5068], [6472.8, 5086], [6437.4, 5196], [6450.6, 5152.6], [6466, 5117]]) { const z = zs(p); cyl(F.parts, p, z - .3, .07, .05, 5.3, F.M.poste, 6); cyl(F.parts, p, z + 5, .24, .17, .16, mRojo, 8); cyl(F.parts, p, z + 4.93, .15, .15, .07, F.M.luz, 8); LUCES.push([p[0], p[1], z, 6]); }
    { const p = [6469.4, 5043], z = zs(p); cyl(F.parts, p, z - .3, .14, .08, 12.3, F.M.poste, 8); for (const [a, b] of [[-.7, 0], [0, .1], [.7, 0]]) box(F.parts, [p[0] + a, p[1] + b], z + 11.8, .5, .3, .4, [1, 0], F.M.oscuro); }
    /* bancas en las rampas */
    for (const [x, y, dx, dy] of [[6395.6, 5243.4, .3, .95], [6423.4, 5214, .2, .98], [6436, 5177, .2, .98], [6447.6, 5137, .5, -.87], [6461, 5108, .3, -.95], [6466.6, 5082, .5, -.87]]) { const z = zs([x, y]) + .15; box(F.parts, [x, y], z, 1.9, .5, .45, [dx, dy], mBanco); } }

  /* 7. muros del IGAC: contención en el parque, cerramiento de reja en los conjuntos */
  { const Bh = O.buf(mCon); for (const P of D.muros) { const c = P[P.length >> 1], parque = dentro(c[0], c[1], PARQUE); for (let k = 0; k < P.length - 1; k++) { const L = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]), n = Math.max(1, Math.ceil(L / 6)); for (let i = 0; i < n; i++) { const a = K.mix(P[k], P[k + 1], i / n), b = K.mix(P[k], P[k + 1], (i + 1) / n), m = K.mix(a, b, .5); if (enCalz(m[0], m[1], 0)) continue; const za = gz(a[0], a[1]), zb = gz(b[0], b[1]), h = parque ? .45 : .7; Bh.wall(a, b, za + h, zb + h, za - .5, zb - .5, .2, 2);
      if (!parque) K.valla(O.buf(mClara), [a, b], 1.5, 2, p => gz(p[0], p[1]) + .65); } } } }

  /* 8. farolas de la avenida y carros */
  for (const [E, a, z, corte] of [[OE, 20, OE.L - 6, cruce], [AL, 22, AL.L - 62, cruceA]]) for (let s = a; s < z; s += 30) { let t = s; while (corte(t) && t < s + 24) t += 4; const q = E.at(t), p = [q[0], q[1]], z0 = gz(p[0], p[1]); for (const sd of [-1, 1]) K.luminaria(p, z0, [-q[3] * sd, q[2] * sd], 8.5, 2.2, F.M.poste); for (let b = 0; b < 4; b++) cyl(F.parts, p, z0 + .1 + b * .32, .125, .125, .32, b & 1 ? mAma : mBar, 8); LUCES.push([p[0], p[1], z0, 13]); }   /* de dos brazos, en el separador */
  { const M = { pintura: mPintura }; let k = 0; for (const [E, a, b, paso] of [[OE, 30, OE.L - 20, 47], [AL, 24, AL.L - 60, 38]]) for (let s = a; s < b; s += paso, k++) { const sd = k & 1 ? 1 : -1, q = E.at(s), w = Math.min(q[4], 9), p = E.pt(s, sd * w * (k % 3 ? .3 : .72)); auto(F, M, p, [q[2] * -sd, q[3] * -sd], k * 5 + 1, gz(p[0], p[1]) + ZC); }
    for (const s of [104, 111, 118, 131, 139, 152]) { const q = AL.at(s), p = AL.pt(s, -(Math.min(q[4], 11) - 1.3)); auto(F, M, p, [q[2], q[3]], (s * 3) % 8, gz(p[0], p[1]) + ZC); } }   /* los que paran a mirar */
  /* setos entre el andén y las casas, de media subida a la glorieta */
  { const Bs = F.buf(mSeto); for (const sd of [-1, 1]) for (let s = 270; s < OE.L - 20; s += 4) { const q = OE.at(s), a = OE.pt(s, sd * (q[4] + 2.5)), b = OE.pt(s + 3.9, sd * (OE.at(s + 3.9)[4] + 2.5)), m = K.mix(a, b, .5); if ([a, b, m].some(p => enCalz(p[0], p[1], 1.95) || enCasa(p[0], p[1], .5))) continue; Bs.wall(a, b, gz(a[0], a[1]) + .85, gz(b[0], b[1]) + .85, gz(a[0], a[1]) - .1, gz(b[0], b[1]) - .1, .7, 2); } }
  K.charcos(LUCES);

  const g = new THREE.Group(); g.name = 'molivento'; const a = O.fin(), b = F.fin(); a.traverse(o => { if (o.isMesh) o.userData.lejos = 5200; }); b.traverse(o => { if (o.isMesh) o.userData.lejos = 1300; }); g.add(a, b); g.updateMatrixWorld(true); g.matrixWorldAutoUpdate = false;
  G.scene.add(g); MOLI.group = g; MOLI.tri = O.tri + F.tri; MOLI.luces = LUCES.length; MOLI.ms = Math.round(performance.now() - t0); MOLI.ready = true;
}
