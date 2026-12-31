/* Los puentes de la Transversal 21 sobre la quebrada La Víbora (Dosquebradas): por aquí se pasa de La Pradera a Milán. Son dos, uno por
   calzada, y salen de la glorieta de la carrera 21: el occidental, de dos carriles, baja hacia la glorieta; el oriental, curvo y de uno,
   sube a Milán. Entre los dos queda un triángulo de pasto con el cauce al fondo.

   De dónde sale cada cosa:
   · sardineles, orillas, baranda occidental y cotas (tablero 4 m por encima del lecho): cartografía 1:1.000 del IGAC;
   · rampa oriental, su andén y la baranda del borde de la glorieta: medidos en la foto aérea;
   · de Street View (marzo de 2024): las barandas amarillas y sus postes en cuña, la defensa baja del triángulo, el muro de contención
     manchado y pintado, las juntas, las flechas, los tachones con delineadores, la caseta verde, la de ladrillo con techo de zinc y su malla,
     la caña brava del cauce y los postes.
   Estimado: vigas y estribos (no se ven desde la calle), el dibujo del grafiti (es inventado), el sitio exacto de postes y matas, y la caseta
   verde, corrida unos metros al sur porque su lugar lo ocupa la reja de Coomnes.

   La calzada de la glorieta la pone transversal21.js; aquí van lo que vuela sobre la quebrada, el suelo fino del cauce y el empalme con la
   calle de Coomnes. Este módulo no importa transversal21.js (él sí importa a este): le deja su perfil en PVIB.Pz. */
import * as THREE from 'three';
import { clamp, lerp, hash2, vnoise } from '../util.js';
import { W, M as META, gz, groundColor } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { TERR } from './terrain.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { box, cyl, beam, drape } from './victoria.js';
import { Obra, Mascara, rnd, dentro, dlinea, bbox } from './bloques.js';
import { arbol } from './arboles.js';
import { kitCalle } from './pradera.js';
import { enCoomnes } from './coomnes.js';
import { aguaLejos } from './rios.js';

export const PVIB = { ready: false, listo: false, group: null, tri: 0, arboles: 0, sin: false, Pz: null };
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const tabla = (T, s) => { if (s <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (s <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };

/* ───────── líneas ───────── */
/* curva suave por los puntos dados, a pasos iguales de unos p metros */
function curva(P, p) {
  const F = []; for (let k = 0; k < P.length - 1; k++) { const a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)]; for (let i = 0; i < 12; i++) { const t = i / 12, u = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); F.push([u(0), u(1)]); } } F.push(P[P.length - 1]);
  return reparte(F, p);
}
function reparte(F, p) { const D = [0]; for (let k = 1; k < F.length; k++) D.push(D[k - 1] + Math.hypot(F[k][0] - F[k - 1][0], F[k][1] - F[k - 1][1])); const L = D[D.length - 1], n = Math.max(1, Math.round(L / p)), R = []; let k = 1; for (let i = 0; i <= n; i++) { const s = L * i / n; while (k < F.length - 1 && D[k] < s) k++; const t = (s - D[k - 1]) / (D[k] - D[k - 1] || 1); R.push([lerp(F[k - 1][0], F[k][0], t), lerp(F[k - 1][1], F[k][1], t)]); } return R; }
/* paralela a d metros, a la izquierda del recorrido */
const nor = (P, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
const lado = (P, d) => P.map((p, k) => { const n = nor(P, k); return [p[0] + n[0] * d, p[1] + n[1] * d]; });
const largo = P => { let l = 0; for (let k = 1; k < P.length; k++) l += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); return l; };

/* ───────── la planta (todas las líneas van de sur a norte) ───────── */
const OC_O = curva([[5101, 4924.5], [5103, 4931.5], [5105.5, 4939.1], [5108.1, 4947.5], [5110.5, 4955.1], [5113.4, 4963], [5116.4, 4969], [5117.2, 4971.6]], 1);   /* puente occidental: sardinel del andén */
const OC_E = curva([[5114.7, 4940.2], [5116.5, 4950], [5118.3, 4956.5], [5120.2, 4963], [5121.3, 4966.6]], 1);   /* y borde del triángulo */
const OR_O = curva([[5131.4, 4945.9], [5128.3, 4950.6], [5124.9, 4956], [5122.7, 4961], [5121.3, 4966.6]], 1);   /* rampa oriental: borde del triángulo */
const OR_E = curva([[5148.5, 4935.4], [5146.9, 4937], [5142.2, 4942.2], [5138, 4947], [5134.1, 4952], [5131, 4957], [5128.2, 4962.5], [5126.1, 4968], [5125.1, 4973], [5125, 4978]], 1);   /* y sardinel del andén */
const GLO = curva([[5131.4, 4945.9], [5126.6, 4945.4], [5122, 4944], [5118.2, 4942.2], [5114.7, 4940.2]], 1);   /* borde de la glorieta sobre el cauce, de oriente a occidente */
const AO = 1.75, AN_O = lado(OC_O, AO), AN_E = lado(OR_E, -AO);   /* bordes de fuera de los andenes */
const antihorario = P => { let a = 0; for (let k = 0; k < P.length; k++) { const q = P[(k + 1) % P.length]; a += P[k][0] * q[1] - q[0] * P[k][1]; } return a > 0 ? P : P.slice().reverse(); };
export const PUENTE = antihorario([[5112, 4917], [5114.6, 4931]].concat(OC_E, [[5122.4, 4971.6]], OC_O.slice().reverse()));
export const SALIDA = antihorario([[5130, 4940.5]].concat(OR_E, [[5123.2, 4978], [5122.4, 4971.6]], OR_O.slice().reverse()));
export const NORTE = antihorario([[5148.3, 4935.2], [5131.5, 4940], [5114.6, 4931]].concat(GLO.slice().reverse()));
const LOSAS = [PUENTE, SALIDA, NORTE, antihorario(OC_O.concat(AN_O.slice().reverse())), antihorario(OR_E.concat(AN_E.slice().reverse()))], CAJA = LOSAS.map(P => bbox(P, 0));
/* bordes de calzada, andenes y barandas que pone este módulo y no transversal21.js */
export const enPuentes = (x, y) => y > 4937 || (x > 5140 && y > 4934.9) || (y > 4926.6 && x < 5113);
const dLosas = (x, y, m) => { let d = m; for (let k = 0; k < LOSAS.length; k++) { const b = CAJA[k]; if (x < b[0] - d || x > b[2] + d || y < b[1] - d || y > b[3] + d) continue; if (dentro(x, y, LOSAS[k])) return 0; d = Math.min(d, dlinea(x, y, LOSAS[k], true)); } return d; };

/* ───────── cotas ───────── */
let TZ = null;
/* rasante de los puentes: la de la glorieta y, de ahí al norte, hasta la calle de Coomnes */
const Zd = y => { if (!TZ) TZ = [[4944, PVIB.Pz(4944) + .15], [4952, 1435.36], [4960, 1435.2], [4968, 1435.04], [4972, 1435.0], [4976, 1434.9], [4979, 1434.85]]; return y < 4944 ? PVIB.Pz(y) + .15 : tabla(TZ, y); };
/* La Víbora: eje medido entre las dos orillas del IGAC cerca de los puentes; más allá, por donde la lleva el mapa */
const EJE = [[5012, 4972], [5018, 4970], [5040, 4961.5], [5058, 4950.5], [5074, 4946], [5088, 4944.8], [5097, 4942.8], [5104, 4946.3], [5113, 4948.4], [5122, 4950], [5126, 4952.4], [5133, 4956], [5142, 4961], [5150, 4966], [5162, 4977], [5171, 4985], [5182, 4995], [5195, 5000], [5207, 5001.5]], LECHO = [[5012, 1430.75], [5058, 1430.95], [5104, 1431.1], [5125, 1431.25], [5150, 1431.45], [5180, 1431.45], [5207, 1431.0]];
const RIO = curva(EJE, 2), zLecho = x => tabla(LECHO, x);
/* distancia al eje de la quebrada: positiva al norte */
function dRio(x, y) { let bd = 1e9, s = 1; for (let k = 1; k < RIO.length; k++) { const a = RIO[k - 1], b = RIO[k], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), d = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); if (d < bd) { bd = d; s = dx * (y - a[1]) - dy * (x - a[0]) >= 0 ? 1 : -1; } } return bd * s; }
/* el muro de contención que sostiene la glorieta y las dos cabezas del sur; de occidente a oriente */
const MURO = [[5101.6, 4938.2], [5103.6, 4940.2], [5108, 4940.4]].concat(GLO.slice().reverse(), [[5136, 4947], [5140.4, 4948.4], [5143.6, 4948.2]]), yMuro = x => tabla(MURO, x);
const PAD = { x0: 5006, y0: 4920, x1: 5214, y1: 5016 };
/* suelo de diseño dado el que traen los demás módulos. En (5120, 4969) no cambia nada: de la cota de ese punto cuelga la calle de Coomnes */
function suelo(x, y, z) {
  const d = dRio(x, y), dl = y < 4990 ? dLosas(x, y, 9) : 9; if (Math.abs(d) > 9 && dl >= 9) return z;
  let s = z; const fn = (1 - sm((y - 4963.4) / 5)) * sm((y - 4921) / 6), co = enCoomnes(x, y);
  if (dl < 9 && fn > 0 && !co) { s = lerp(s, Zd(y) - .17, (1 - sm((dl - 2) / 6)) * fn); if (dl === 0) s -= .3 * fn; }
  if (Math.abs(d) < 9 && !(co && Math.abs(d) > 4)) { const zl = zLecho(x), a = Math.abs(d), nz = vnoise(x / 1.7, y / 1.7) * .35; let c = zl + (a < 1.5 ? -.12 * (1 - a / 1.5) : 0) + Math.max(0, a - 1.5) / (d > 0 ? 1.02 : 1.15) + nz * clamp(a / 3, .3, 1);
    if (d < 0 && x > 5100 && x < 5145) { const w = sm((x - 5100) / 3) * sm((5145 - x) / 3), atras = y < yMuro(x) - .85; c = lerp(c, atras ? 1e4 : zl + Math.min(.9, Math.max(0, a - 1.5) * .45) + nz * .7, w); }   /* al pie del muro, una repisa con caña */
    const f = sm((x - 5012) / 8) * sm((5207 - x) / 10); if (c < s) s = lerp(s, c, f); }
  return s;
}
/* cuánto lejos queda un punto de lo que cambia este módulo */
const lejos = (x, y) => Math.min(x > 5012 && x < 5207 ? Math.abs(dRio(x, y)) - 6.5 : 99, y < 4972 && y > 4920 ? dLosas(x, y, 40) - 7 : 99);
const RED = [[0, 0]]; for (const [r, m] of [[4.2, 8], [8.4, 12]]) for (let k = 0; k < m; k++) RED.push([Math.cos(k / m * 6.2832) * r, Math.sin(k / m * 6.2832) * r]);

export function padPuenteVibora() {
  if (!PVIB.Pz) return; const previo = (W.pads = W.pads || []).slice(), base = (x, y, z) => { for (const p of previo) if (x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1) z = p.top(x, y, z); return z; }, CORTE = new Map();
  /* el relieve del juego va en malla de 6 m: se baja hasta quedar por debajo del suelo fino, que lo pone este módulo */
  const cut = (x, y, z) => { const L = lejos(x, y); if (L > 4) return z; const k = Math.round(x * 4) * 65536 + Math.round(y * 4); let m = CORTE.get(k); if (m === undefined) { m = 1e9; for (const a of RED) m = Math.min(m, gz(x + a[0], y + a[1])); CORTE.set(k, m -= .45); } return Math.min(z, m); };
  const pad = { ...PAD, top: (x, y, z) => (PVIB.sin ? z : suelo(x, y, z)), cut, calles: true }; W.pads.push(pad); PVIB.pad = pad;
}

/* ───────── antes de levantar la ciudad ───────── */
export function prepPuenteVibora() {
  if (!PVIB.pad || !W.ways || !W.cellPT) return;
  /* el agua del mapa se corta en el tramo excavado: aquí la tiende este módulo */
  for (const Q of W.ways) { if (Q.cls !== 4) continue; let n = 0; for (let k = 0; k < Q.length; k += 2) if (Math.hypot(Q[k] - 5125, Q[k + 1] - 4947) < 4 || Math.hypot(Q[k] - 5146, Q[k + 1] - 4961) < 4) n++; if (n) { Q.sinAgua = (x, y) => x > 5014 && x < 5206 && y > 4920 && y < 5012; PVIB.rios = (PVIB.rios || 0) + 1; } }
  const m = new Mascara(5010, 4918, 5210, 5012, 2); m.linea(RIO, 5.5); m.linea(AN_O, 4); m.linea(AN_E, 3); for (const P of LOSAS) m.poli(P, 1); m.poli(antihorario(OC_E.concat(OR_O.slice().reverse(), GLO)), 0); m.poli([[5128, 4960], [5140, 4960], [5140, 4974], [5128, 4974]], 0); m.aplica();
  if (META.labels) META.labels.push(['Quebrada La Víbora', 5160, 4972, 2]);
  siembra(); PVIB.listo = true;
}
const TRIANG = antihorario(OC_E.concat(OR_O.slice().reverse(), GLO));
/* la maraña de las orillas: caña brava, guadua, plátano y matorral; en el triángulo, un par de arbustos */
function siembra() {
  const R = rnd(4949), puesto = []; const planta = (x, y, h, e) => { if (dLosas(x, y, 3) < (e === 'mata' || e === 'arbusto' ? .5 : 1.3) || puesto.some(q => Math.hypot(q[0] - x, q[1] - y) < (h > 4 ? 1.8 : .8))) return; puesto.push([x, y]); arbol(x, y, h, e, null); PVIB.arboles++; };
  for (const [x, y, h, e] of [
    [5117.4, 4946.2, 2.6, 'matorral'], [5119.4, 4947.2, 1.6, 'arbusto'], [5116.6, 4944.6, 1.5, 'arbusto'], [5121.3, 4959.2, .7, 'mata'],
    [5139.5, 4958.2, 8, 'guadua'], [5142, 4954.5, 10, 'guadua'], [5146, 4956.5, 12, 'guadua'], [5150.5, 4958, 13, 'guadua'], [5141.8, 4965, 9, 'guadua'], [5146, 4968.5, 11, 'guadua'], [5152, 4972, 12, 'guadua'], [5150, 4947.5, 9, 'mango'], [5155, 4952, 8, 'ficus'], [5146.8, 4950.8, 3.8, 'platano'], [5143.6, 4949.8, 3.2, 'platano'], [5137.8, 4952.4, 3.4, 'platano'], [5136.2, 4961.8, 3, 'matorral'], [5140, 4948.9, 2.6, 'matorral'], [5134.7, 4959.4, 2.4, 'matorral'], [5148.5, 4943.5, 2.8, 'matorral'], [5151.8, 4941.5, 4.2, 'areca'],
    [5100.2, 4950, 6.5, 'guadua'], [5095.5, 4949.8, 9, 'guadua'], [5091, 4939.5, 9, 'guadua'], [5085, 4951, 10, 'guadua'], [5097.2, 4937.2, 7, 'mango'], [5092, 4933.5, 8, 'ficus'], [5099.6, 4944.8, 3.2, 'platano'], [5101.2, 4934.8, 2.4, 'matorral'], [5098, 4931.6, 2.2, 'matorral'], [5101.8, 4941.2, 2.6, 'matorral'], [5103.4, 4949.6, 2.4, 'matorral'], [5080, 4941, 8, 'yarumo'], [5073, 4951.5, 9, 'guadua'], [5066, 4944.5, 8, 'guadua']]) planta(x, y, h, e);
  for (let k = 0; k < RIO.length; k++) for (const g of [1, -1]) { const p = RIO[k], n = nor(RIO, k); if (dentro(p[0], p[1], TRIANG)) continue; const d = 2.6 + R() * 3.6, x = p[0] + n[0] * d * g + (R() - .5), y = p[1] + n[1] * d * g + (R() - .5), u = R(); if (enCoomnes(x, y)) continue; if (u < .42) planta(x, y, 1.6 + R() * 1.4, 'matorral'); else if (u < .72) planta(x, y, .8 + R() * .8, 'arbusto'); else if (u < .8) planta(x, y, 2.8 + R() * 1.4, 'platano'); }
}

/* ───────── texturas propias ───────── */
/* el muro de la glorieta: concreto con chorreras negras, un derrame turquesa y letras de aerosol (un dibujo inventado) */
const tMuro = () => tex(2048, 512, (c, w, h) => { const R = rnd(77); c.fillStyle = '#a19a88'; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 9000; k++) { const v = R(); c.fillStyle = v < .5 ? 'rgba(40,38,32,.1)' : 'rgba(225,220,205,.09)'; c.fillRect(R() * w, R() * h, 2 + R() * 5, 1 + R() * 5); }
  for (let x = 0; x < w; x += 256) { c.fillStyle = 'rgba(30,28,24,.35)'; c.fillRect(x, 0, 3, h); } c.fillStyle = 'rgba(30,28,24,.2)'; c.fillRect(0, h * .5, w, 2);
  const chorro = (x, l, a, col) => { const g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.7, `rgba(${col},${a * .6})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x, 0, 3 + R() * 16, l); };
  for (let k = 0; k < 260; k++) chorro(R() * w, h * (.15 + R() * .7), .06 + R() * .2, '28,27,24'); for (let k = 0; k < 40; k++) chorro(R() * w, h * (.1 + R() * .4), .16, '215,212,200');
  for (let k = 0; k < 15; k++) chorro(w * .36 + R() * 120, h * (.35 + R() * .6), .3 + R() * .3, '62,190,176');
  const g = c.createLinearGradient(0, h * .72, 0, h); g.addColorStop(0, 'rgba(48,58,34,0)'); g.addColorStop(1, 'rgba(48,58,34,.75)'); c.fillStyle = g; c.fillRect(0, h * .72, w, h * .28);
  c.lineJoin = 'round'; c.textBaseline = 'middle'; const letras = (t, x, y, px, rell, bor, gi) => { c.save(); c.translate(x, y); c.rotate(gi); c.font = '900 italic ' + px + 'px Impact, "Arial Black", Arial, sans-serif'; c.lineWidth = px * .2; c.strokeStyle = bor; c.strokeText(t, 0, 0); c.lineWidth = px * .07; c.strokeStyle = '#efece2'; c.strokeText(t, 0, 0); const q = c.createLinearGradient(0, -px / 2, 0, px / 2); q.addColorStop(0, rell[0]); q.addColorStop(1, rell[1]); c.fillStyle = q; c.fillText(t, 0, 0); c.restore(); };
  letras('VÍBORA', w * .1, h * .44, 150, ['#f0803a', '#b8322a'], '#22336e', -.03); letras('DQ', w * .52, h * .46, 170, ['#d05aa8', '#6b3a9a'], '#1c1c22', .05); letras('MILÁN', w * .68, h * .47, 120, ['#7fc4d8', '#2f6fa8'], '#26221e', -.04); });
/* hojas largas de caña brava y pasto alto */
const tCana = () => tex(512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); const R = rnd(5); for (const [x0, n, alto] of [[0, 34, .97], [256, 60, .8]]) for (let k = 0; k < n; k++) { const x = x0 + 128 + (R() - .5) * 90, l = h * alto * (.55 + R() * .45), ab = (R() - .5) * 2, ex = x + ab * 95, ey = h - l * (1 - Math.abs(ab) * .35), mx = x + ab * 22, my = h - l * .75, a = 2.2 + R() * 3, v = R(); c.fillStyle = `rgb(${(96 + v * 92) | 0},${(132 + v * 72) | 0},${(56 + v * 46) | 0})`; c.beginPath(); c.moveTo(x - a, h); c.quadraticCurveTo(mx - a, my, clamp(ex, x0 + 3, x0 + 253), ey); c.quadraticCurveTo(mx + a, my + 6, x + a, h); c.fill(); } });
const tMalla = () => { const t = tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 3.4; for (let k = -4; k <= 8; k++) { c.beginPath(); c.moveTo(k * 32, 0); c.lineTo(k * 32 + 128, 128); c.moveTo(k * 32, 0); c.lineTo(k * 32 - 128, 128); c.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ───────── la obra ───────── */
export function buildPuenteVibora() {
  if (!PVIB.listo || PVIB.ready) return;
  const O = new Obra('puente-vibora'), { M } = kitCalle(), R = rnd(2121), DS = THREE.DoubleSide, LUCES = [];
  const mAm = new THREE.MeshStandardMaterial({ roughness: .5, metalness: .08, vertexColors: true, side: DS }), mCon = new THREE.MeshStandardMaterial({ map: M.con.map, roughness: .93, vertexColors: true, side: DS }), mMuro = new THREE.MeshStandardMaterial({ map: tMuro(), roughness: .95, vertexColors: true, side: DS });
  const mCana = new THREE.MeshStandardMaterial({ map: tCana(), roughness: .9, vertexColors: true, side: DS, alphaTest: .42 }), mViga = new THREE.MeshStandardMaterial({ color: 0x716e65, roughness: .95 }), mMalla = new THREE.MeshStandardMaterial({ map: tMalla(), roughness: .5, metalness: .4, vertexColors: true, side: DS, alphaTest: .4 });
  const Ba = O.buf(M.asf, false, 2), Bk = O.buf(mCon), Bn = O.buf(M.con, false, 2), Bp = O.buf(M.pint, false, 3), By = O.buf(mAm), Bm = O.buf(mMuro), Bv = O.buf(M.pas, false, 2), Bl = O.buf(M.liso), Bd = O.buf(M.lad), Bf = O.buf(M.fib), Bg = O.buf(mMalla, false);
  const AMA = C('#e8ad1c'), AMO = C('#b9801a'), OCRE = C('#c99a34'), BLA = C('#ecece6'), GRIS = C('#a9a69b'), GR2 = C('#8b887e'), GR3 = C('#6d6b63'), ACERA = C('#c2beb2'), NEGRO = C('#17181a'), U1 = [0, 0, 1, 0, 1, 1, 0, 1], v3 = (p, z) => [p[0], p[1], z];

  /* franja entre dos líneas con el mismo número de puntos, a dz de la rasante (o a la cota que dé zf) */
  const franja = (B, P, Q, dz, t, col, zf) => { const z = zf || ((x, y) => Zd(y) + dz); let s = 0; for (let k = 1; k < P.length; k++) { const l = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]), w = Math.hypot(P[k][0] - Q[k][0], P[k][1] - Q[k][1]) / t, f = p => v3(p, z(p[0], p[1])); B.quad(f(P[k - 1]), f(P[k]), f(Q[k]), f(Q[k - 1]), [s / t, 0, (s + l) / t, 0, (s + l) / t, w, s / t, w], typeof col === 'function' ? col(k) : col); s += l; } };
  /* cara vertical a lo largo de una línea */
  const canto = (B, P, a, b, t, col) => { let s = 0; for (let k = 1; k < P.length; k++) { const p = P[k - 1], q = P[k], l = Math.hypot(q[0] - p[0], q[1] - p[1]), zp = Zd(p[1]), zq = Zd(q[1]); B.quad(v3(p, zp + a), v3(q, zq + a), v3(q, zq + b), v3(p, zp + b), [s / t, a / t, (s + l) / t, a / t, (s + l) / t, b / t, s / t, b / t], col); s += l; } };

  /* ── 1. el suelo fino del cauce, con el material del relieve ── */
  { const PS = .8, nx = Math.ceil((PAD.x1 - PAD.x0) / PS), ny = Math.ceil((PAD.y1 - PAD.y0) / PS), id = new Map(), pos = [], col = [], idx = [], c3 = [0, 0, 0], lin = v => Math.pow(clamp(v, 0, 1), 2.2), VIVO = [.3, .42, .15], BARRO = [.33, .29, .21], LAMA = [.24, .27, .16];
    const nudo = (i, j) => { const k = j * 4096 + i; let q = id.get(k); if (q !== undefined) return q; const x = PAD.x0 + i * PS, y = PAD.y0 + j * PS, z = gz(x, y), d = Math.abs(dRio(x, y)), h = z - zLecho(x); groundColor(x, y, z, 0, c3); let c = c3.slice(); const pr = clamp(-lejos(x, y) / 3, 0, 1), n = vnoise(x / 1.3, y / 1.3); c = c.map((v, e) => lerp(v, VIVO[e] * (1 + n * .45), pr * .8)); if (d < 7) { const b = 1 - sm((h - .25) / .5), l = 1 - sm((h - .5) / 1.1); c = c.map((v, e) => lerp(lerp(v, LAMA[e] * (1 + n * .6), l), BARRO[e] * (1 + n * .5), b)); }
      q = pos.length / 3; id.set(k, q); pos.push(x, z + .015, -y); col.push(lin(c[0]), lin(c[1]), lin(c[2])); return q; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = PAD.x0 + (i + .5) * PS, y = PAD.y0 + (j + .5) * PS; if (lejos(x, y) > 13) continue; const a = nudo(i, j), b = nudo(i + 1, j), c = nudo(i + 1, j + 1), d = nudo(i, j + 1), zm = Math.abs(pos[a * 3 + 1] - pos[c * 3 + 1]) <= Math.abs(pos[b * 3 + 1] - pos[d * 3 + 1]); if (zm) idx.push(a, b, c, a, c, d); else idx.push(a, b, d, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, TERR.mat); m.name = 'suelo-vibora'; m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -8; m.userData.keep = true; m.userData.lejos = 0; O.extra.push(m); }
  /* el agua y las piedras */
  { const pos = [], uv = [], no = [], idx = []; let s = 0; for (let k = 0; k < RIO.length; k++) { const p = RIO[k], n = nor(RIO, k), hw = 1.45 + .35 * Math.sin(k * 1.3) + .2 * Math.sin(k * .47), z = zLecho(p[0]) + .2; if (k) s += Math.hypot(p[0] - RIO[k - 1][0], p[1] - RIO[k - 1][1]); for (const g of [1, -1]) { pos.push(p[0] + n[0] * hw * g, z, -(p[1] + n[1] * hw * g)); uv.push(g > 0 ? 0 : 1, s / 16); no.push(0, 1, 0); } if (k) { const o = k * 2; idx.push(o - 2, o - 1, o + 1, o - 2, o + 1, o); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setIndex(idx); const ma = aguaLejos().clone(); ma.side = DS; const m = new THREE.Mesh(g, ma); m.receiveShadow = true; m.renderOrder = 1; m.userData.sinChoque = 1; m.userData.lejos = 1500; O.extra.push(m);
    const ico = new THREE.IcosahedronGeometry(1, 1), P = ico.attributes.position, piedra = (x, y, z, r, a) => { const cl = [GR2, GR3, C('#7d7362')][(R() * 3) | 0].map(v => v * (.8 + R() * .35)), sx = r * (.8 + R() * .5), sy = r * (.7 + R() * .5), sz = r * (.45 + R() * .3), f = R() * 9, co = Math.cos(a), si = Math.sin(a), q = i => { const X = P.getX(i), Y = P.getZ(i), Z = P.getY(i), k = .85 + .3 * hash2(X * 3.1 + f, Y * 2.3 + Z * 1.7), u = X * sx * k, v = Y * sy * k; return [x + u * co - v * si, y + u * si + v * co, z + Z * sz * k]; }; for (let i = 0; i < P.count; i += 3) Bk.tri(q(i), q(i + 1), q(i + 2), [0, 0, .3, 0, .15, .3], cl); };
    for (let k = 0; k < 85; k++) { const i = 42 + ((R() * 30) | 0), p = RIO[Math.min(i, RIO.length - 1)], n = nor(RIO, Math.min(i, RIO.length - 1)), d = (R() < .5 ? -1 : 1) * (.5 + R() * 1.9), x = p[0] + n[0] * d + R() - .5, y = p[1] + n[1] * d + R() - .5, r = .13 + Math.pow(R(), 2.6) * .62; piedra(x, y, gz(x, y) + r * .2, r, R() * 6); } }

  /* ── 2. tableros, vigas y muros ── */
  for (const P of LOSAS.slice(0, 3)) { drape(Ba, P, [], 0, (x, y) => [x / 12, y / 12], 3, (x, y) => Zd(y) - (y > 4969 ? .03 : 0)); }
  /* hacia el norte se oscurece hasta el tono de la calle de Coomnes */
  for (let k = 0; k < Ba.c.length; k += 3) { const v = lerp(1, .6, sm((-Ba.p[k + 2] - 4948) / 20)); Ba.c[k] = Ba.c[k + 1] = Ba.c[k + 2] = v; }
  const cubre = (P, z) => drape(Bk, P.filter(p => p[1] > 4934 && p[1] < 4966), [], z, (x, y) => [x / 3, y / 3], 4, (x, y) => Zd(y)); const i0 = Bk.c.length; for (const P of LOSAS) cubre(P, -.62); for (let k = i0; k < Bk.c.length; k++) Bk.c[k] = .3;   /* la losa por debajo */
  /* bordes que vuelan: donde al pie hay cauce, la losa muestra su canto con goterón */
  const AN_E1 = AN_E.filter(p => p[1] < 4971.4); for (const P of [AN_O, AN_E1, OC_E, OR_O]) { canto(Bk, P, -.62, -.02, 2.4, GRIS); }
  canto(Bk, AN_O, -.3, .11, 2.4, GRIS); canto(Bk, AN_E1, -.3, .11, 2.4, GRIS);
  /* vigas longitudinales: van del muro del sur al estribo del norte, con dos riostras */
  const viga = (A, B, f) => { const L = []; for (let k = 0; k <= 20; k++) { const a = A[Math.round(k / 20 * (A.length - 1))], b = B[Math.round(k / 20 * (B.length - 1))], p = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)], d = dRio(p[0], p[1]); if (p[1] > yMuro(p[0]) - .3 && d < 3.7) L.push(p); } for (let k = 1; k < L.length; k++) beam(O.parts, v3(L[k - 1], Zd(L[k - 1][1]) - .95), v3(L[k], Zd(L[k][1]) - .95), .42, .7, mViga, false); return L; };
  for (const [A, B, F] of [[OC_O.filter(p => p[1] > 4938 && p[1] < 4962), OC_E.filter(p => p[1] < 4962), [-.12, .18, .5, .82, .98]], [OR_O.filter(p => p[1] < 4966), OR_E.filter(p => p[1] > 4944 && p[1] < 4966), [.04, .36, .68, 1.05]]]) { const V = F.map(f => viga(A, B, f)); for (const t of [.35, .7]) for (let i = 1; i < V.length; i++) { const a = V[i - 1][Math.round(t * (V[i - 1].length - 1))], b = V[i][Math.round(t * (V[i].length - 1))]; if (a && b) beam(O.parts, v3(a, Zd(a[1]) - .92), v3(b, Zd(b[1]) - .92), .3, .5, mViga, false); } }
  /* el muro de la glorieta y sus aletas, con la textura una sola vez de punta a punta */
  { const P = reparte(MURO, 1), L = largo(P); let s = 0; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), zt = p => Zd(p[1]) + (p[0] > 5114.6 && p[0] < 5131.5 ? .02 : -.55), zb = p => zLecho(p[0]) - .8, H = 5.2; Bm.quad(v3(a, zb(a)), v3(b, zb(b)), v3(b, zt(b)), v3(a, zt(a)), [1 - s / L, 0, 1 - (s + l) / L, 0, 1 - (s + l) / L, clamp((zt(b) - zb(b)) / H, 0, 1), 1 - s / L, clamp((zt(a) - zb(a)) / H, 0, 1)], [1, 1, 1]); s += l; }
    /* aletas en las dos puntas */
    for (const [p, q] of [[MURO[0], [5099.4, 4936.4]], [MURO[MURO.length - 1], [5146.8, 4946.2]]]) Bk.quad(v3(p, zLecho(p[0]) - .8), v3(q, zLecho(q[0]) - .8), v3(q, Zd(q[1]) - 1.7), v3(p, Zd(p[1]) - .55), [0, 0, 1, 0, 1, 1, 0, 1.3], GR2);
    /* tubos de drenaje que asoman del muro */
    for (const x of [5117.5, 5121, 5124.6, 5128.2]) { const y = yMuro(x), z = zLecho(x) + 1.5; beam(O.parts, [x, y - .1, z], [x - .1, y + .22, z - .03], .12, .12, M.galv, false); } }
  /* estribos del norte, al pie del talud */
  for (const [A, B] of [[AN_O, OC_E], [OR_O, AN_E]]) { const en = P => P.reduce((m, p) => { const d = Math.abs(dRio(p[0], p[1]) - 3.6); return p[1] > yMuro(p[0]) + 2 && d < m[0] ? [d, p] : m; }, [9, null])[1], a = en(A), b = en(B); if (a && b) Bk.wall(a, b, Zd(a[1]) - .6, Zd(b[1]) - .6, zLecho(a[0]) + .4, zLecho(b[0]) + .4, .5, 3, GR2); }

  /* ── 3. andenes, sardineles y pintura ── */
  /* el andén oriental acaba bajando al de Colmenares, que va más hondo que la calle */
  const zFin = gz(5126.5, 4978) + .06, zAnE = (x, y) => lerp(Zd(y) + .13, zFin, sm((y - 4970.8) / 6));
  for (const [P, Q, g] of [[OC_O, AN_O, 1], [OR_E, AN_E, -1]]) { const S1 = lado(P, .17 * g), n0 = P.findIndex(p => p[1] > 4926.4), fin = g > 0 ? P.findIndex(p => p[1] > 4964.4) : P.length, q = A => A.slice(g > 0 ? n0 : 0, fin), sc = q(S1), so = q(Q), pp = q(P);
    canto(Bk, pp, -.06, .15, 2, GR2); franja(Bk, pp, sc, .15, 2, GRIS); franja(Bn, sc, so, .13, 2.4, k => { const v = .9 + hash2(k * 1.7, g) * .12; return ACERA.map(c => c * v); }, g > 0 ? null : zAnE); if (g < 0) canto(Bk, sc.filter(p => p[1] > 4969), -.5, .15, 2, GR2);
    for (let k = 3; k < pp.length; k += 3) { if (pp[k][1] > 4970.6) break; const a = sc[k], b = so[k], u = [(pp[k][0] - pp[k - 1][0]) * .012, (pp[k][1] - pp[k - 1][1]) * .012]; Bl.quad(v3(a, Zd(a[1]) + .137), v3([a[0] + u[0], a[1] + u[1]], Zd(a[1]) + .137), v3([b[0] + u[0], b[1] + u[1]], Zd(b[1]) + .137), v3(b, Zd(b[1]) + .137), U1, GR3); } }
  /* al llegar a Coomnes, el andén se aparta del sardinel y deja una cuña de prado */
  { const n0 = OC_O.findIndex(p => p[1] > 4964.4) - 1, a = lado(OC_O, .17)[n0], b = AN_O[n0], P = curva([a, [5113.6, 4967], [5114.4, 4970.4]], 1), Q0 = curva([b, [5111.6, 4967], [5112.6, 4970.6]], 1), Q = reparte(Q0, largo(Q0) / (P.length - 1)); franja(Bn, P, Q, .12, 2.4, ACERA, (x, y) => lerp(Zd(y) + .13, gz(x, y) + .13, sm((y - 4966) / 4))); canto(Bk, Q.filter(p => p[1] < 4967.6), -.4, .12, 2, GRIS);
    const nf = OC_O.findIndex(p => p[1] > 4970), S = OC_O.slice(n0, nf), S1 = lado(OC_O, .17).slice(n0, nf); canto(Bk, S, -.06, .15, 2, GR2); franja(Bk, S, S1, .15, 2, GRIS); drape(Bv, antihorario(S1.concat(P.slice().reverse())), [], .1, (x, y) => [x / 4, y / 4], 3, (x, y) => Zd(y)); drape(Bv, antihorario([[5114.5, 4969.8], [5116.7, 4970.1], [5117.5, 4974.6], [5115.2, 4974.6]]), [], .12, (x, y) => [x / 4, y / 4], 1.2, (x, y) => gz(x, y)); }
  /* bordillos del triángulo: el alto de la rampa y de la glorieta, donde se paran las barandas, y el raso del puente occidental */
  for (const [P, h] of [[OR_O, .2], [GLO, .2]]) { const a = lado(P, P === OR_O ? -.4 : .4); canto(Bk, a, -.05, h, 2, GR2); franja(Bk, a, P, h, 2, GRIS); canto(Bk, P, -.62, h, 2, GR2); } franja(Bk, OC_E, lado(OC_E, .25), .05, 2, GR2);
  /* rayas: blanca junto a los andenes, amarilla junto al bordillo */
  const raya = (P, d, w, col, y0, y1) => { const F = P.filter(p => p[1] >= y0 && p[1] <= y1), a = lado(F, d), b = lado(F, d + w); franja(Bp, a, b, .014, 2, col); };
  raya(OC_O, -.42, .13, BLA, 4930, 4971); raya(OR_E, .34, .13, BLA, 4940, 4976.6); raya(OR_O, -.72, .13, OCRE, 4940, 4966.8); raya(OC_E, .5, .13, BLA, 4943, 4967);
  /* carriles del occidental: la raya de por medio, partida, y dos flechas que miran a la glorieta */
  { const n = OC_E.length, med = OC_E.map((b, k) => { const a = OC_O.reduce((m, p) => (Math.hypot(p[0] - b[0], p[1] - b[1]) < m[0] ? [Math.hypot(p[0] - b[0], p[1] - b[1]), p] : m), [99, null])[1]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }); for (let k = 3; k < n - 3; k += 5) { const T = med.slice(k, k + 4); franja(Bp, lado(T, -.06), lado(T, .06), .014, 2, BLA); }
    /* flecha plana: punta, asta y, si dobla, su gancho */
    const flecha = (p, d, dobla) => { const n = [-d[1], d[0]], q = (u, v) => { const x = p[0] + d[0] * u + n[0] * v, y = p[1] + d[1] * u + n[1] * v; return [x, y, Zd(y) + .016]; }; Bp.quad(q(-1.6, -.09), q(.9, -.09), q(.9, .09), q(-1.6, .09), U1, BLA); Bp.tri(q(.8, -.34), q(1.9, 0), q(.8, .34), [0, 0, 1, 0, .5, 1], BLA); if (dobla) { const g = dobla; Bp.quad(q(-1, 0), q(-.8, 0), q(-.35, g * .5), q(-.55, g * .5), U1, BLA); Bp.quad(q(-.55, g * .45), q(-.35, g * .45), q(-.35, g * .85), q(-.55, g * .85), U1, BLA); Bp.tri(q(-.8, g * .8), q(-.1, g * .8), q(-.45, g * 1.5), [0, 0, 1, 0, .5, 1], BLA); } };
    const en = (f, o) => { const k = Math.round(f * (n - 2)), a = med[k], b = med[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [-(b[0] - a[0]) / l, -(b[1] - a[1]) / l]; return [[a[0] - d[1] * o, a[1] + d[0] * o], d]; }; for (const f of [.3, .78]) { flecha(...en(f, 1.8), 1); flecha(...en(f, -1.8), 0); }
    const r = OR_O.length - 5, a = OR_O[r], b = OR_E[Math.round(OR_E.length * .74)], m = [lerp(a[0], b[0], .5), lerp(a[1], b[1], .5)]; flecha(m, [-.42, .907], 0); const m2 = [5135.6, 4946.4]; flecha(m2, [-.66, .75], 0); }
  /* juntas de dilatación: canal metálico entre dos labios de concreto, de borde a borde de la calzada */
  const junta = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], N = 6; for (let i = 0; i < N; i++) { const p = [lerp(a[0], b[0], i / N), lerp(a[1], b[1], i / N)], q = [lerp(a[0], b[0], (i + 1) / N), lerp(a[1], b[1], (i + 1) / N)], f = (e, w, dz) => { const x = e[0] + u[0] * w, y = e[1] + u[1] * w; return [x, y, Zd(y) + dz]; }; Bp.quad(f(p, -.2, .012), f(q, -.2, .012), f(q, .2, .012), f(p, .2, .012), U1, GR2); Bp.quad(f(p, -.035, .017), f(q, -.035, .017), f(q, .035, .017), f(p, .035, .017), U1, NEGRO); } };
  junta([5104.9, 4937.4], OC_E[0]); junta([5110.6, 4955.4], [5118.6, 4957.6]); junta([5131.2, 4946.2], [5138.3, 4946.7]); junta([5122.4, 4961.8], [5128.1, 4962.7]);
  /* tapa de alcantarilla y rejillas de aguas lluvias al pie del sardinel */
  { const p = [5114.6, 4959.4], z = Zd(p[1]); cyl(O.parts, p, z - .1, .36, .36, .115, M.galv, 18, false); cyl(O.parts, p, z - .1, .46, .46, .11, O.M.hormigon, 18, false); for (const [P, f, g] of [[OC_O, .45, -1], [OC_O, .72, -1], [OR_E, .3, 1], [OR_E, .62, 1]]) { const k = Math.round(f * (P.length - 1)), n = nor(P, k), p = [P[k][0] + n[0] * .2 * g, P[k][1] + n[1] * .2 * g]; box(O.parts, p, Zd(p[1]) - .08, .7, .3, .09, [n[1], -n[0]], M.negro, false); } }

  /* ── 4. barandas ── */
  /* tubo barrido por una lista de puntos [x, y, z] */
  const tubo = (P, r, col, lados) => { const n = lados || 8, base = []; for (let k = 0; k < P.length; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1; t[0] /= l; t[1] /= l; t[2] /= l; let u = Math.hypot(t[0], t[1]) > .05 ? [-t[1], t[0], 0] : [1, 0, 0]; const lu = Math.hypot(...u); u = u.map(v => v / lu); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], cl = col.map(v => v * (.9 + .16 * hash2(P[k][0] * 1.9, P[k][1] * 2.7))); base.push(By.p.length / 3); for (let i = 0; i < n; i++) { const g = i / n * 6.2832, c = Math.cos(g) * r, s = Math.sin(g) * r; By.v([P[k][0] + u[0] * c + w[0] * s, P[k][1] + u[1] * c + w[1] * s, P[k][2] + u[2] * c + w[2] * s], i / n, k, cl); } }
    for (let k = 1; k < P.length; k++) for (let i = 0; i < n; i++) { const a = base[k - 1] + i, b = base[k - 1] + (i + 1) % n, c = base[k] + (i + 1) % n, d = base[k] + i; By.i.push(a, b, c, a, c, d); }
    for (const [k, o] of [[0, 1], [P.length - 1, 0]]) { const q = By.v(P[k], .5, .5, col.map(v => v * .7)); for (let i = 0; i < n; i++) { const a = base[k] + i, b = base[k] + (i + 1) % n; if (o) By.i.push(q, b, a); else By.i.push(q, a, b); } } };
  const cota = (P, h) => P.map(p => [p[0], p[1], Zd(p[1]) + h]);
  /* poste en cuña: platina de w metros a lo largo de la baranda; el pie sale fp metros hacia la calzada y arriba queda en cabeza */
  const cuna = (p, n, z, H, w, fp, cb, col) => { const t = [-n[1], n[0]], q = (u, v, h) => [p[0] + t[0] * u + n[0] * v, p[1] + t[1] * u + n[1] * v, z + h], h2 = w / 2, S = [[-fp, 0], [cb, 0], [cb, H], [-cb, H]], f = (u) => S.map(s => q(u, s[0], s[1])), a = f(-h2), b = f(h2); By.quad(a[0], a[1], a[2], a[3], U1, col); By.quad(b[1], b[0], b[3], b[2], U1, col); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; By.quad(a[k], b[k], b[m], a[m], U1, k === 3 ? col.map(v => v * .92) : col); } const pie = q(0, (cb - fp) / 2, -.01); box(O.parts, [pie[0], pie[1]], z - .01, w + .12, fp + cb + .14, .03, t, M.galv, false); };
  /* P: línea; g: lado de la calzada; hs: alturas de los tubos gruesos; hp: pasamanos; dz: arranque; paso: entre postes */
  const baranda = (P, g, o) => { const L = largo(P), n = Math.max(1, Math.round(L / o.paso)), Q = reparte(P, L / n), F = reparte(P, .6), z0 = o.dz || 0; for (let k = 0; k <= n; k++) { const m = nor(Q, k); cuna(Q[k], [-m[0] * g, -m[1] * g], Zd(Q[k][1]) + z0, o.H, .2, .24, .05, AMA.map(v => v * (.86 + .14 * hash2(k, L)))); }
    const cola = (h0, h1) => { const e = F[F.length - 1], d = F[F.length - 2], l = Math.hypot(e[0] - d[0], e[1] - d[1]), u = [(e[0] - d[0]) / l, (e[1] - d[1]) / l], r = (h1 - h0) / 2, R2 = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI; R2.push([e[0] + u[0] * (.25 + Math.cos(a) * r), e[1] + u[1] * (.25 + Math.cos(a) * r), Zd(e[1]) + z0 + (h0 + h1) / 2 + Math.sin(a) * r]); } return R2; };
    if (o.vuelta) { const A = cota(F, z0 + o.hs[0]), B = cota(F, z0 + o.hs[1]); tubo(A.concat(cola(o.hs[0], o.hs[1]), B.reverse()), o.r, AMA); } else for (const h of o.hs) tubo(cota(F, z0 + h), o.r, AMA);
    if (o.hp) { const T = cota(F, z0 + o.hp), e = F[F.length - 1]; T.push([e[0], e[1], Zd(e[1]) + z0 + o.hs[1]]); tubo(T, .036, AMA, 6); const m = n * 2; const J = reparte(P, L / m); for (let k = 0; k <= m; k++) { const z = Zd(J[k][1]) + z0; tubo([[J[k][0], J[k][1], z + o.hs[1]], [J[k][0], J[k][1], z + o.hp]], .03, AMA, 5); } } };
  baranda(reparte(lado(OR_E, -AO + .2), 1).filter(p => p[1] < 4967.4), -1, { paso: 2.2, H: .74, hs: [.35, .7], r: .058, hp: 1.06, dz: .13, vuelta: true });
  baranda(lado(OR_O, -.2), 1, { paso: 2, H: .78, hs: [.4, .74], r: .068, dz: .2 });
  baranda(lado(GLO, .2), -1, { paso: 2, H: .78, hs: [.4, .74], r: .068, dz: .2 });
  /* occidental, sobre el andén: tubo sencillo de dos barras, más delgado y más viejo */
  { const P = reparte(lado(OC_O, AO - .15), 1).filter(p => p[1] > 4929 && p[1] < 4956), L = largo(P), Q = reparte(P, 1.8); for (const h of [.5, 1.0]) tubo(cota(P, .13 + h), .04, AMO, 7); for (const p of Q) tubo([[p[0], p[1], Zd(p[1]) + .1], [p[0], p[1], Zd(p[1]) + 1.13]], .04, AMO, 7); PVIB.baranda = L; }
  /* defensa baja del triángulo: dos tubos gruesos casi al ras, con bloque de platina cada seis metros */
  { const P = lado(OC_E, -.28).filter(p => p[1] > 4942.6), F = reparte(P, .8), n = Math.round(largo(P) / 5.6), Q = reparte(P, largo(P) / n); tubo(cota(F, .3), .07, AMA); tubo(cota(F, .47), .07, AMA.map(v => v * .94)); Q.forEach((p, k) => { const m = nor(Q, k), t = [m[1], -m[0]]; By.wall([p[0] - t[0] * .13 - m[0] * .08, p[1] - t[1] * .13 - m[1] * .08], [p[0] + t[0] * .13 - m[0] * .08, p[1] + t[1] * .13 - m[1] * .08], Zd(p[1]) + .62, Zd(p[1]) + .62, Zd(p[1]) - .5, Zd(p[1]) - .5, .1, 1, C('#e89a18')); }); }

  /* ── 5. tachones y delineadores ── */
  const BO = O.M.blanco, tachon = (p, u, k) => { const z = Zd(p[1]) + (p[1] > 4969 ? .055 : 0); box(O.parts, p, z, .42, .2, .11, u, BO, false); if (k % 2 === 0) { const q = [p[0] + u[0] * .45, p[1] + u[1] * .45], cl = hash2(k, 3) < .3; cyl(O.parts, q, z, .1, .09, .04, M.negro, 8, false); for (let i = 0; i < 4; i++) cyl(O.parts, q, z + .04 + i * .18, .045, .042, .18, i & 1 ? M.negro : cl ? BO : M.amar, 7, false); } };
  const hilera = (P, paso) => reparte(P, paso).forEach((p, k, Q) => { const n = nor(Q, k); tachon(p, [n[1], -n[0]], k); });
  hilera([[5121.5, 4967.6], [5122.3, 4976.2]], .95);   /* la punta del triángulo se prolonga hasta la cebra y aparta las dos calzadas */
  for (const [p, k] of reparte(lado(OC_E, .95).filter(p => p[1] > 4944 && p[1] < 4965), 2.6).map((p, k) => [p, k])) { const z = Zd(p[1]); cyl(O.parts, p, z, .09, .08, .04, M.negro, 8, false); cyl(O.parts, p, z + .04, .04, .036, .68, BO, 7, false); cyl(O.parts, p, z + .46, .043, .043, .1, k & 1 ? M.amar : M.naranja, 7, false); }

  /* ── 6. lo que hay a los lados ── */
  /* caseta verde del andén occidental: muros de pañete, puerta oscura y techo de lámina a un agua */
  const caja = (B, c, d, L2, An, z0, z1, col, t) => { const n = [-d[1], d[0]], q = (u, v) => [c[0] + d[0] * u + n[0] * v, c[1] + d[1] * u + n[1] * v], E = [q(-L2 / 2, -An / 2), q(L2 / 2, -An / 2), q(L2 / 2, An / 2), q(-L2 / 2, An / 2)]; for (let k = 0; k < 4; k++) { const a = E[k], b = E[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); B.quad(v3(a, z0), v3(b, z0), v3(b, z1), v3(a, z1), [0, z0 / t, l / t, z0 / t, l / t, z1 / t, 0, z1 / t], col); } B.quad(v3(E[0], z1), v3(E[1], z1), v3(E[2], z1), v3(E[3], z1), U1, col); return q; };
  { const d = [.2936, .9559], c = [5105.3, 4953.2], z = Zd(c[1]) + .12, VER = C('#7fa06c'), VEO = C('#4f7048'), q = caja(O.buf(M.mur), c, d, 2.7, 2.1, z - 3, z + 2.25, VER, 2); caja(Bk, c, d, 2.9, 2.3, z - 3.2, z + .1, GR2, 2);
    const cara = (B, u0, u1, h0, h1, col, o) => B.quad(v3(q(u0, -1.05 - o), z + h0), v3(q(u1, -1.05 - o), z + h0), v3(q(u1, -1.05 - o), z + h1), v3(q(u0, -1.05 - o), z + h1), U1, col); cara(Bl, -1.35, 1.35, .1, .4, VEO, .012); cara(Bl, -.95, .25, .1, 2.05, VEO, .015); cara(Bl, -.85, .15, .12, 1.97, C('#2b2f2c'), .025); for (let i = 0; i < 6; i++) cara(Bl, -.8 + i * .16, -.75 + i * .16, .2, 1.9, C('#40463f'), .032); cara(Bl, .62, 1.12, 1.25, 1.75, C('#30352f'), .015);
    const te = [v3(q(-1.75, -1.6), z + 2.3), v3(q(1.75, -1.6), z + 2.3), v3(q(1.75, 1.4), z + 2.75), v3(q(-1.75, 1.4), z + 2.75)]; Bf.quad(...te, [0, 0, 2, 0, 2, 2, 0, 2], [1.1, 1.15, 1.1]); Bk.quad(v3(q(-1.35, 1.05), z + 2.2), v3(q(1.35, 1.05), z + 2.2), v3(q(1.35, 1.05), z + 2.7), v3(q(-1.35, 1.05), z + 2.7), U1, VER); for (const u of [-1.35, 1.35]) Bk.quad(v3(q(u, -1.05), z + 2.2), v3(q(u, 1.05), z + 2.2), v3(q(u, 1.05), z + 2.69), v3(q(u, -1.05), z + 2.36), U1, VER); }
  /* cerca de estacas y guadua seca tras la baranda occidental */
  { const P = reparte(lado(OC_O, AO + .75), .33).filter(p => p[1] > 4930 && p[1] < 4950.5); let pv = null; P.forEach((p, k) => { const z = gz(p[0], p[1]), t = Zd(p[1]) + 1.1 + hash2(k, 8) * .9, i = (hash2(k, 5) - .5) * .25; if (hash2(k, 2) < .86) beam(O.parts, [p[0], p[1], Math.max(z, t - 3.4)], [p[0] + i, p[1] + i * .6, t], .045, .045, O.M.madera, false); if (pv) beam(O.parts, [pv[0], pv[1], Zd(pv[1]) + .75], [p[0], p[1], Zd(p[1]) + .75], .03, .03, M.galv, false); pv = p; }); }
  /* caseta de ladrillo con techo de zinc, detrás del andén oriental, y su muro bajo con malla y concertina */
  { const E = [[5130.5, 4967.8], [5134, 4965.1], [5137.1, 4969.1], [5133.6, 4971.8]], z = Zd(4968) - .35, LA = C('#c8704c'); for (let k = 0; k < 4; k++) { const a = E[k], b = E[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = p => z + 2.35 + (p === E[2] || p === E[3] ? .45 : 0); Bd.quad(v3(a, z - 2.4), v3(b, z - 2.4), v3(b, h(b)), v3(a, h(a)), [0, 0, l / 2, 0, l / 2, 2.4, 0, 2.4], LA); }
    Bk.quad(v3([5130.44, 4967.76], z + 2.05), v3([5133.98, 4965.03], z + 2.05), v3([5133.98, 4965.03], z + 2.25), v3([5130.44, 4967.76], z + 2.25), U1, GRIS); const te = [[5129.6, 4967.8], [5134.1, 4964.3], [5138, 4969.2], [5133.5, 4972.7]]; Bf.quad(v3(te[0], z + 2.32), v3(te[1], z + 2.32), v3(te[2], z + 2.9), v3(te[3], z + 2.9), [0, 0, 3, 0, 3, 3, 0, 3], [1.35, 1.38, 1.42]);
    const F = [[5128.7, 4971.6], [5129.3, 4966.9], [5133.7, 4963.5], [5138.2, 4968.6]]; for (let k = 1; k < F.length; k++) { const a = F[k - 1], b = F[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), zz = Zd(4968) + .1; Bd.wall(a, b, zz + .45, zz + .45, zz - 3, zz - 3, .16, 2, C('#c98a66')); Bk.wall(a, b, zz + .53, zz + .53, zz + .45, zz + .45, .22, 2, GRIS); Bg.quad(v3(a, zz + .5), v3(b, zz + .5), v3(b, zz + 2.4), v3(a, zz + 2.4), [0, 0, l / .42, 0, l / .42, 4.5, 0, 4.5], C('#b9bcbc')); const n = Math.round(l / 2.4); for (let i = 0; i <= n; i++) cyl(O.parts, [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], zz + .4, .035, .035, 2.15, M.galv, 6, false);
      const H = []; for (let i = 0; i <= l * 16; i++) { const t = i / (l * 16), g = i / 7 * 6.2832; H.push([lerp(a[0], b[0], t) + Math.cos(g) * .2 * -(b[1] - a[1]) / l, lerp(a[1], b[1], t) + Math.cos(g) * .2 * (b[0] - a[0]) / l, zz + 2.62 + Math.sin(g) * .2]); } tubo(H, .009, C('#a9adad'), 3); } }
  /* postes: luminarias de brazo a cada lado, el poste inclinado de la punta del andén y la señal de ceda el paso */
  const luz = (p, u, h) => { const z = Zd(p[1]) + .1, e = [p[0] + u[0] * 1.7, p[1] + u[1] * 1.7]; cyl(O.parts, p, z - .3, .1, .065, h + .3, M.galv, 8); cyl(O.parts, p, z, .17, .17, .05, M.galv, 8, false); beam(O.parts, [p[0], p[1], z + h - .1], [e[0], e[1], z + h + .32], .06, .06, M.galv, false); box(O.parts, e, z + h + .28, .62, .24, .1, u, M.galv, false); box(O.parts, e, z + h + .24, .5, .18, .05, u, O.M.luz, false); LUCES.push([p[0] + u[0] * 3, p[1] + u[1] * 3, z - .05, 8.5]); };
  luz([5107.7, 4950.6], [.956, -.294], 8.6); luz([5140.9, 4945.9], [-.76, -.65], 8.6); luz([5128.1, 4965.9], [-.93, -.36], 8.6);
  { const a = [5128.5, 4969.4], z = Zd(4969); beam(O.parts, [a[0], a[1], z - .4], [a[0] + .45, a[1] - .5, z + 9.4], .26, .26, O.M.hormigon); for (const [q, h] of [[[5131.2, 4971.2], 5.4]]) beam(O.parts, [q[0], q[1], z - .6], [a[0] + .3, a[1] - .3, z + h], .02, .02, M.galv, false); }
  { const p = [5114.3, 4941.6], z = Zd(p[1]), T = (s, o, col) => { const q = (u, h) => [p[0] + u, p[1] + o, z + 2.25 + h]; Bl.tri(q(-.42 * s, .24 * s), q(.42 * s, .24 * s), q(0, -.48 * s), [0, 0, 1, 0, .5, 1], col); }; cyl(O.parts, p, z - .3, .03, .03, 2.9, M.galv, 6, false); T(1, .04, C('#c22a24')); T(.62, .05, BLA); T(1, -.035, C('#8d9194')); }
  { const p = [5150.4, 4939.6], z = Zd(4938); cyl(O.parts, p, z - .6, .03, .03, 3.3, M.galv, 6, false); for (const h of [2.35, 1.7]) { const q = (u, v) => [p[0] - .04 + u * .3, p[1] - .04 - u * .3, z + h + v * .42]; Bl.quad(q(0, -1), q(1, 0), q(0, 1), q(-1, 0), U1, C('#e6b21e')); const r = (u, v) => [p[0] - .06 + u * .22, p[1] - .06 - u * .22, z + h + v * .05]; Bl.quad(r(-1, -1), r(1, -1), r(1, 1), r(-1, 1), U1, NEGRO); } }

  /* ── 7. caña brava y pasto alto ── */
  { const Bc = O.buf(mCana, false), i1 = Bc; const mata = (x, y, h, t, cl) => { const z = gz(x, y) - .05, a0 = R() * 3.14; for (let i = 0; i < 3; i++) { const a = a0 + i * 1.047, w = h * (t ? .62 : .55), dx = Math.cos(a) * w, dy = Math.sin(a) * w, ix = (R() - .5) * h * .3, iy = (R() - .5) * h * .3, u0 = t ? .5 : 0; Bc.quad([x - dx, y - dy, z], [x + dx, y + dy, z], [x + dx + ix, y + dy + iy, z + h], [x - dx + ix, y - dy + iy, z + h], [u0 + .01, 0, u0 + .49, 0, u0 + .49, .99, u0 + .01, .99], cl); } };
    const tono = (a, b) => { const v = a + R() * (b - a); return [v * (.66 + R() * .18), v * .84, v * .56]; };
    /* al pie del muro y junto al agua, macollas altas; en el resto del triángulo, pasto corto y disparejo */
    for (let k = 0, t = 0; k < 330 && t < 6000; t++) { const x = 5113 + R() * 19, y = 4941 + R() * 25; if (!dentro(x, y, TRIANG) || dlinea(x, y, TRIANG, true) < .45) continue; const d = dRio(x, y); if (Math.abs(d) < 1.3) continue; if (d < 0) { if (R() < .75) mata(x, y, (.8 + R() * .9) * (y > yMuro(x) + 2 ? 1.25 : .8), 0, tono(.55, .85)); } else if (d < 4.6) mata(x, y, .5 + R() * .9, R() < .4 ? 0 : 1, tono(.6, .95)); else if (R() < .7) mata(x, y, .18 + R() * .3, 1, tono(.75, 1.1)); k++; }
    for (let k = 0; k < RIO.length; k++) { const p = RIO[k], n = nor(RIO, k), cerca = p[0] > 5084 && p[0] < 5156; for (let i = 0; i < (cerca ? 13 : 3); i++) { const d = (R() < .5 ? -1 : 1) * (1.5 + R() * 5), x = p[0] + n[0] * d + (R() - .5) * 2, y = p[1] + n[1] * d + (R() - .5) * 2; if (dentro(x, y, TRIANG) || dLosas(x, y, 2) < .35 || enCoomnes(x, y) || Math.abs(dRio(x, y)) < 1.3) continue; mata(x, y, .9 + R() * 1.7, R() < .3 ? 1 : 0, tono(.5, .85)); } }
    for (const P of [lado(OC_O, AO + .5), lado(OR_E, -AO - .5)]) for (const p of reparte(P, .9)) if (p[1] > 4929 && p[1] < 4966 && Math.abs(dRio(p[0], p[1])) > 1.4 && !enCoomnes(p[0], p[1])) mata(p[0] + (R() - .5) * .5, p[1] + (R() - .5) * .5, .5 + R() * .8, R() < .5 ? 1 : 0, tono(.6, .95)); PVIB.cana = i1; }

  /* ── 8. de noche ── */
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mP = new THREE.MeshLambertMaterial({ color: 0, emissive: 0xffe6bc, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mP.userData.night = .26;
    const pg = new THREE.Group(); for (const q of LUCES) { const m = new THREE.Mesh(new THREE.CircleGeometry(q[3], 16).rotateX(-Math.PI / 2), mP); m.position.set(q[0], q[2] + .12, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); O.extra.push(pm); TRK.nightMats = (TRK.nightMats || []).concat([mP]); }

  const gr = O.fin(); gr.traverse(o => { if (!o.isMesh) return; if (o.material === mCana) { const n = o.geometry.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0); o.userData.sinChoque = 1; o.userData.lejos = 500; } else if (o.material === mMalla) o.userData.lejos = 500; });
  G.scene.add(gr); PVIB.group = gr; PVIB.tri = O.tri; let k = 0; gr.traverse(o => { if (o.isMesh) k++; }); PVIB.mallas = k; delete PVIB.cana; PVIB.ready = true;
}
