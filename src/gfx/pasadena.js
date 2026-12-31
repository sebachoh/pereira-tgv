/* Multifamiliares Pasadena (Dosquebradas, carrera 15 Bis, zona industrial).
   Medido: las dos plantas, los patios, la portería, los cobertizos de los carros, las vías internas y los jardines salen del plano 1:1.000 del IGAC
   (construcciones 19166, 19144 y 20138) y la altura, de sus cotas (cubierta a 1.436,5 m, unos 11,3 m sobre el patio: cuatro pisos).
   Visto (Street View de 2024 desde la calle y de 2019 y 2021 desde la portería, y dos fotos del patio):
   · estuco blanco, paneles crema y los marcos gris pizarra en arco de punta, de a dos en los frentes y de a uno en los testeros;
   · los balcones de antepecho en chaflán con tres tubos negros y, encima, el remate blanco con el mismo quiebre;
   · las escaleras del patio, con su arco angosto y su hastial en punta; las columnas de persianas de vidrio y los bajantes;
   · la portería con el nombre, la aleta gótica, las pilas de ladrillo con globo, la reja negra de volutas, la marquesina de arco, el aviso de
     velocidad, el prado con sus arcos de microfútbol, las materas y las palmas; el seto tupido de la calle, la hojarasca y el andén angosto.
   Estimado: las caras de los patios que no se ven desde la calle, el testero del suroccidente (en espejo del otro), los jardines del patio, y el
   color de la portería: en 2021 todavía era roja, como los paneles de entonces; aquí va con los colores de 2024. */
import * as THREE from 'three';
import { clamp, smooth } from '../util.js';
import { W } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { cyl, beam, box } from './victoria.js';
import { Obra, Mascara, caja, dentro, dlinea, rnd, suelo } from './bloques.js';
import { lado, Lienzo } from './coomnes.js';
import { arbol } from './arboles.js';
import { poner } from './carros.js';

export const PASA = { ready: false, tri: 0, ocultos: 0 };

/* ───────── ejes del conjunto: u hacia el nororiente, a lo largo de la calle; v hacia la calle ───────── */
const OX = 4643.1, OY = 5372.9, CU = .7417, SU = .6708;
const w2 = (u, v) => [OX + u * CU - v * SU, OY + u * SU + v * CU], uv2 = (x, y) => [(x - OX) * CU + (y - OY) * SU, -(x - OX) * SU + (y - OY) * CU];
const FL = (a, b) => lado(w2(a[0], a[1]), w2(b[0], b[1]));
/* el edificio en peine y el bloque del suroccidente, antihorarios */
const P1 = [[55.2, -16.7], [55.2, 0], [49.2, 0], [49.2, -1.1], [46.2, -1.1], [46.2, 1.5], [31.9, 1.5], [31.9, -1.6], [29.1, -1.6], [29.1, -.5], [23.1, -.5], [23.1, 1.9], [8.8, 1.9], [8.8, -1], [5.9, -1], [5.9, 0], [0, 0], [0, -16.7], [6.2, -16.7], [6.2, -15.6], [9.1, -15.6], [9.1, -7], [11.8, -7], [11.8, -8.4], [15.2, -8.4], [15.2, -7.9], [17.2, -7.9], [17.2, -8.4], [20.4, -8.4], [20.4, -6.7], [23.4, -6.7], [23.4, -17.3], [29.3, -17.3], [29.3, -16.2], [32.2, -16.2], [32.2, -7.5], [34.9, -7.5], [34.9, -9.1], [38.4, -9.1], [38.4, -8.6], [40.4, -8.6], [40.4, -9.1], [43.5, -9.1], [43.5, -7.4], [46.2, -7.4], [46.2, -16], [49.4, -16], [49.4, -16.7]];
const P2 = [[8.7, -21.6], [.3, -21.6], [.3, -36.1], [9, -36.1], [9, -33.1], [10.6, -33.1], [10.6, -30], [10, -30], [10, -27.9], [10.6, -27.9], [10.6, -24.6], [8.7, -24.6]];
const G0 = [4709.9, 5384.4], G1 = [4717.4, 5380.5];                     /* la línea de la reja de entrada */
const LOTE = [[4640.4, 5375.2], [4670.9, 5345.9], [4709.6, 5383.2], G1, [4713.9, 5410.5], [4705, 5410.9], [4703.8, 5427], [4693.1, 5424.4]];
const SETO = [[4640.4, 5375.2], [4667.2, 5400.2], [4693.1, 5424.4], [4703.4, 5427.2]];
/* cobertizos: u0, u1, v0, v1, eje de la bóveda, y hacia dónde miran los carros */
const COB = [[13.3, 49.8, -38.3, -33.3, 'u', [0, -1]], [13.3, 38.5, -28.8, -24.3, 'u', [0, 1]], [38.4, 42.9, -21, -16.8, 'u', [0, 1]], [43, 54.5, -28, -21, 'u', [0, 1]], [57.8, 62.6, -12.7, 3.7, 'v', [-1, 0]], [67.9, 72.3, -10, 3.5, 'v', [1, 0]]];
const VIA = [[12.8, -38.6], [50, -38.6], [50, -32.9], [57.2, -32.9], [57.26, -36.3], [59, -41.1], [62.2, -33], [64.6, -26], [68, -16], [68.4, -10.4], [72.7, -10.4], [72.7, 3.8], [57.5, 3.9], [57.5, -13], [56, -20.7], [43, -20.7], [43, -16.7], [38.3, -16.7], [38.3, -20.9], [33.7, -20.9], [33.7, -24], [12.8, -24]];
const PRADO = [[59.1, -41.2], [60.1, -43.9], [77.3, -19.8], [71.5, -13.6], [72.9, -10.6], [68.6, -10.6], [68.2, -16], [64.8, -26], [62.4, -33]];
/* la entrada, de la reja a la vía de servicio */
const BOCA = [[56.4, -38.5], [55.4, -42], [56, -48.4], [60.6, -48.2], [59.9, -43], [57.4, -36.7]];
const loc = P => P.map(p => w2(p[0], p[1]));

/* ───────── cotas: el patio al nivel de la calle, y la vía que sube a la reja y al costado del oriente ───────── */
const Z0 = 1426.6, HP = 2.55, ZF = Z0 + .25, ZR = Z0 + 11.35, NP = 4, zk = k => ZF + k * HP, ALF = .85, DIN = 2.15, ZE = zk(3) + DIN;
const zl = (x, y) => { const q = uv2(x, y); return Z0 + Math.max(1.9 * (1 - smooth(3, 25, Math.hypot(x - 4713, y - 5382.8))), 1.3 * smooth(63, 77, q[0]) * smooth(6, -12, q[1])); };
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const BLA = C('#f3f2ee'), CRE = C('#e4d29d'), PIZ = C('#5d646c'), SOM = C('#a7a49d'), HUE = C('#d9d6ce'), CON = C('#a7a297'), LAD = C('#ffffff');
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export function padPasadena() {
  const f = (x, y, z) => { const d = dentro(x, y, LOTE) ? 0 : dlinea(x, y, LOTE, true); if (d > 12) return z; const v = zl(x, y); return clamp(z, v - d * .3, v + d * .5); };
  (W.pads = W.pads || []).push({ x0: 4629, y0: 5334, x1: 4730, y1: 5440, calles: true, top: f, cut: (x, y, z) => { const v = f(x, y, z); return dentro(x, y, LOTE) ? v - .22 : v; } }); PASA.pad = true;
}

export function prepPasadena() {
  if (!PASA.pad) return;
  /* el bloque genérico que ocupaba el lote */
  const n = W.bCx ? W.bCx.length : 0; for (let b = 0; b < n; b++) { const q = uv2(W.bCx[b], W.bCy[b]); if (q[0] > -2 && q[0] < 57 && q[1] > -38 && q[1] < 3 && dentro(W.bCx[b], W.bCy[b], LOTE)) { W.bHide[b] = 1; PASA.ocultos++; } }
  const m = new Mascara(4628, 5334, 4732, 5444, 1); m.poli(LOTE, 1.5); m.linea(SETO, 5); m.aplica();
  /* las vías internas las tiende este módulo, y en el andén del seto no va el poste genérico */
  const BO = loc(BOCA), en = (x, y) => dentro(x, y, LOTE) || dentro(x, y, BO), anden = (x, y) => { const q = uv2(x, y); return q[0] > -3 && q[0] < 84 && q[1] > 2 && q[1] < 9.5; };
  const calle = (x, y) => { const q = uv2(x, y); return q[0] > -6.5 && q[0] < 67.5 && q[1] > 8 && q[1] < 16; };   /* el tramo del frente va en losas (6) */
  for (const { P: Q } of W.roads || []) { let c = false; for (let k = 2; k < Q.length && !c; k += 2) c = dlinea(4678, 5388, [[Q[k - 2], Q[k - 1]], [Q[k], Q[k + 1]]]) < 70; if (!c) continue;
    for (const h of ['sinCalzada', 'sinAnden']) { const pv = Q[h]; Q[h] = (x, y) => (pv && pv(x, y)) || en(x, y) || calle(x, y); }
    for (const h of ['sinPoste', 'sinFarola']) { const pv = Q[h]; Q[h] = (x, y) => (pv && pv(x, y)) || en(x, y) || anden(x, y); } }
  if (W.junc) for (const J of W.junc) if (dentro(J.x, J.y, LOTE)) { J.sinAnden = true; J.plano = true; J.lift = -10; } else if (dlinea(J.x, J.y, BO, true) < 3 || dentro(J.x, J.y, BO)) J.sinAnden = true;   /* el cruce interno queda bajo la vía; el de la entrada, sin andén de esquina */
  PASA.ready = true;
}

/* ───────── calcas ───────── */
function calcas() {
  const A = new Lienzo(2048, 1024), R = rnd(1519), NEG = '#23262a', LZ = ['#ffdca6', '#ffe6bf', '#f8cf94', '#e6ecf4'];
  /* telas: blanca, crema, azul, roja, persiana gris */
  const TEL = [['rgba(240,239,234,.94)', 'rgba(120,118,112,.25)'], ['rgba(214,203,178,.94)', 'rgba(110,96,70,.25)'], ['rgba(96,116,158,.94)', 'rgba(30,40,70,.3)'], ['rgba(150,62,66,.94)', 'rgba(70,16,20,.3)']];
  const vid = (d, x, y, a, b) => { d.grad(x, y, a, b, '#6f828d', '#20282d'); d.c.save(); d.c.beginPath(); d.c.rect(d.X(x), d.Y(y + b), a * d.sx, b * d.sy); d.c.clip(); d.c.globalAlpha = .18; d.c.fillStyle = '#d6e6ee'; d.c.beginPath(); d.c.moveTo(d.X(x), d.Y(y + b)); d.c.lineTo(d.X(x + a * .8), d.Y(y + b)); d.c.lineTo(d.X(x), d.Y(y + b * .3)); d.c.fill(); d.c.restore(); };
  const tela = (d, x, y, a, b, t, forma) => { const [col, pl] = TEL[t]; d.c.save(); d.c.beginPath(); if (forma === 'v') { d.c.moveTo(d.X(x), d.Y(y + b)); d.c.lineTo(d.X(x + a), d.Y(y + b)); d.c.lineTo(d.X(x + a * .56), d.Y(y + b * .12)); d.c.lineTo(d.X(x + a * .44), d.Y(y + b * .12)); } else d.c.rect(d.X(x), d.Y(y + b), a * d.sx, b * d.sy); d.c.clip(); d.r(x, y, a, b, col); for (let q = x + .04; q < x + a; q += .085) d.r(q, y, .025, b, pl); d.c.restore(); };
  /* ventana de dos hojas con marco negro. t: tela o -1 · f: forma · lz: luz */
  const vent = (k, w, h, t, f, lz, reja) => A.add(k, w, h, 110, d => { d.rr(0, 0, w, h, NEG); const g = .035, a = (w - g * 3) / 2; for (let q = 0; q < 2; q++) { const x = g + q * (a + g); vid(d, x, g, a, h - g * 2); if (t >= 0 && f !== 'v') tela(d, x, g, f === 'm' && q ? a * .45 : a, h - g * 2, t); if (lz) d.luz(x, g, a, h - g * 2, lz); } if (t >= 0 && f === 'v') { tela(d, g, g, w - g * 2, h - g * 2, t, 'v'); d.r(w / 2 - g / 2, 0, g, h, NEG); }
    if (reja) { for (let x = .06; x < w; x += .115) { d.rr(x, 0, .022, h, '#16181a'); } for (const y of [.02, h / 2, h - .05]) d.rr(0, y, w, .03, '#16181a'); } });
  [[-1, 0, 0], [0, 0, LZ[0]], [0, 'v', 0], [1, 'm', LZ[1]], [2, 0, 0], [1, 0, 0], [0, 'm', LZ[3]]].forEach((o, i) => vent('w' + i, 1.1, 1.3, ...o));
  [[-1, 0, 0], [0, 0, LZ[2]], [1, 0, 0]].forEach((o, i) => { vent('n' + i, .8, 1.3, ...o); vent('r' + i, 1.1, 1.3, o[0], o[1], o[2], 1); });
  /* persiana de vidrio de las cocinas y los baños */
  for (let v = 0; v < 3; v++) A.add('l' + v, .78, 1.2, 110, d => { d.rr(0, 0, .78, 1.2, NEG); d.grad(.04, .04, .7, 1.12, '#39434a', '#1a2024'); if (v) d.luz(.04, .04, .7, 1.12, v === 1 ? '#c9b48a' : '#e9f0e6'); for (let y = .05; y < 1.12; y += .1) { d.r(.04, y + .035, .7, .055, v === 2 ? '#a9b7bb' : '#7d8c93'); d.r(.04, y + .035, .7, .012, '#c4d0d4'); d.luz(.04, y, .7, .03, '#000'); } });
  A.add('s', .24, .95, 90, d => { d.rr(0, 0, .24, .95, '#34383c'); for (let y = .04; y < .9; y += .12) d.r(.03, y, .18, .06, '#6e777c'); });
  /* puerta-ventana del balcón: cuatro hojas de piso a techo */
  [[0, LZ[0]], [1, 0], [3, 0], [0, 0], [-1, LZ[1]], [2, 0]].forEach(([t, lz], v) => A.add('b' + v, 2.7, 2.25, 80, d => { d.rr(0, 0, 2.7, 2.25, NEG); const a = (2.7 - .2) / 4; for (let q = 0; q < 4; q++) { const x = .04 + q * (a + .04); vid(d, x, .04, a, 1.72); vid(d, x, 1.8, a, .41); if (t >= 0 && !(v % 2 && q === 1)) tela(d, x, .04, a, 1.72, t); if (lz) { d.luz(x, .04, a, 1.72, lz); d.luz(x, 1.8, a, .41, lz); } } }));
  A.add('pta', 1.5, 2.2, 90, d => { d.rr(0, 0, 1.5, 2.2, '#2b2f33'); for (const x of [.06, .78]) { vid(d, x, .06, .66, 2.08); d.luz(x, .06, .66, 2.08, '#f4d9a4'); for (let y = .3; y < 2.1; y += .36) d.rr(x, y, .66, .03, '#2b2f33'); d.rr(x + .32, .06, .025, 2.08, '#2b2f33'); } d.rr(.7, .95, .03, .3, '#c9c6bd'); });
  /* el nombre: capitales con serifa, abiertas, como en el muro */
  const SERIF = 'Georgia, "Times New Roman", serif';
  A.add('nom', 4.4, .95, 130, d => { d.rr(0, 0, 4.4, .95, '#efeee9'); const T = (s, y, h, esp) => { const f = Math.round(h * d.sy); d.c.font = '700 ' + f + 'px ' + SERIF; d.c.fillStyle = '#4b4a4d'; d.c.textBaseline = 'alphabetic'; d.c.textAlign = 'center'; const an = [...s].map(c => d.c.measureText(c).width + esp * d.sx), L = an.reduce((a, b) => a + b, 0); let x = d.X(2.2) - L / 2; [...s].forEach((c, i) => { d.c.fillText(c, x + an[i] / 2, d.Y(y)); x += an[i]; }); }; T('MULTIFAMILIARES', .6, .25, .05); T('PASADENA', .15, .36, .13); d.luz(0, 0, 4.4, .95, '#3a372f'); });
  /* el aviso de la reja */
  A.add('vel', 1.05, .72, 150, d => { d.rr(0, 0, 1.05, .72, '#f3f3ef'); d.c.strokeStyle = '#333'; d.c.lineWidth = 2; d.c.strokeRect(3, 3, d.X(1.05) - 6, d.Y(0) - 6); d.c.save(); d.c.translate(d.X(.17), d.Y(.52)); d.c.rotate(.785); d.c.fillStyle = '#e8b51c'; d.c.fillRect(-10, -10, 20, 20); d.c.restore(); d.aro(.17, .2, .09, '#c22b2b', .025); d.texto('5', .17, .15, .13, '#222', '700', 'Arial, sans-serif'); ['DESPACIO NIÑOS', 'EN LA VÍA PUEDE', 'SER SU HIJO'].forEach((t, i) => d.texto(t, .65, .57 - i * .11, .085, '#26344f', '700', 'Arial, sans-serif')); d.texto('MÁXIMA VELOCIDAD', .65, .16, .07, '#26344f', '700', 'Arial, sans-serif'); });
  /* reja forjada: barrotes, faja de volutas abajo y corazones en la mitad */
  const voluta = (d, x, y, r, s) => { d.c.strokeStyle = '#17191b'; d.c.lineWidth = Math.max(1.5, .022 * d.sx); d.c.beginPath(); for (let q = 0; q <= 26; q++) { const a = q / 26 * 9, k = r * (1 - q / 32), X = d.X(x + s * Math.cos(a) * k), Y = d.Y(y + Math.sin(a) * k); q ? d.c.lineTo(X, Y) : d.c.moveTo(X, Y); } d.c.stroke(); };
  const forja = (k, w, h, alto) => A.add(k, w, h, 100, d => { const H = x => h - .05 - (alto ? .42 * Math.pow(Math.abs(alto === 1 ? 1 - x / w : 2 * x / w - 1), 1.6) : 0); for (let x = .04; x < w; x += .135) d.r(x, 0, .024, H(x), '#17191b'); for (const y of [.04, .42, 1.02]) d.r(0, y, w, .035, '#17191b'); for (let x = .16; x < w - .08; x += .27) { voluta(d, x, .23, .1, 1); voluta(d, x + .1, .3, .06, -1); } for (let x = .3; x < w - .1; x += .54) { voluta(d, x - .08, 1.24, .09, 1); voluta(d, x + .08, 1.24, .09, -1); } d.c.strokeStyle = '#17191b'; d.c.lineWidth = .045 * d.sx; d.c.beginPath(); for (let q = 0; q <= 24; q++) { const x = w * q / 24; q ? d.c.lineTo(d.X(x), d.Y(H(x))) : d.c.moveTo(d.X(x), d.Y(H(x))); } d.c.stroke(); });
  forja('f0', 1.13, 2.1, 1); forja('f1', 1.5, 2.1, 1); forja('f2', 2.95, 1.75, 0);
  A.add('bar', 2.4, .95, 80, d => { for (let x = .03; x < 2.4; x += .12) d.r(x, 0, .026, .95, '#1b1d20'); for (const y of [.06, .8]) d.r(0, y, 2.4, .035, '#1b1d20'); });
  A.add('red', 2, 1.1, 64, d => { d.c.strokeStyle = 'rgba(240,240,236,1)'; d.c.lineWidth = 1.6; for (let x = 0; x <= 2; x += .16) { d.linea(x, 0, x, 1.1, '#eceae4', .016); } for (let y = 0; y <= 1.1; y += .16) d.linea(0, y, 2, y, '#eceae4', .016); });
  A.add('tope', 3.2, .3, 40, d => { for (let q = 0; q < 8; q++) d.rr(q * .4, 0, .4, .3, q % 2 ? '#26262a' : '#e3b21f'); });
  return A;
}

/* ───────── geometría sobre una cara F: s a lo largo, e hacia fuera, z ───────── */
const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; }, uz = z => (z - Z0) / HP;
const pano = (B, F, s0, s1, e, z0, z1, col) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / HP, uz(z0), s1 / HP, uz(z0), s1 / HP, uz(z1), s0 / HP, uz(z1)], col);
const plano = (B, F, s0, s1, e0, e1, z, col) => B.quad(P3(F, s0, e1, z), P3(F, s1, e1, z), P3(F, s1, e0, z), P3(F, s0, e0, z), [s0 / 3, e1 / 3 + .3, s1 / 3, e1 / 3 + .3, s1 / 3, e0 / 3 + .3, s0 / 3, e0 / 3 + .3], col);
const canto = (B, F, s, ea, eb, z0, z1, col) => B.quad(P3(F, s, ea, z0), P3(F, s, eb, z0), P3(F, s, eb, z1), P3(F, s, ea, z1), [ea / HP, uz(z0), eb / HP, uz(z0), eb / HP, uz(z1), ea / HP, uz(z1)], col);
const caj = (B, F, s0, s1, e0, e1, z0, z1, col) => { pano(B, F, s0, s1, e1, z0, z1, col); canto(B, F, s0, e0, e1, z0, z1, col); canto(B, F, s1, e1, e0, z0, z1, col); plano(B, F, s0, s1, e0, e1, z1, col); plano(B, F, s1, s0, e0, e1, z0, col); };
const pon = (B, A, F, k, s0, s1, z0, z1, e) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), A.uv(k));
/* prisma de un cuadrilátero dibujado en la fachada (s, z), antihorario visto de frente, entre e0 y e1 */
const barra = (B, F, Q, e0, e1, col) => { B.quad(...Q.map(q => P3(F, q[0], e1, q[1])), null, col); for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4]; B.quad(P3(F, a[0], e0, a[1]), P3(F, b[0], e0, b[1]), P3(F, b[0], e1, b[1]), P3(F, a[0], e1, a[1]), null, col); } };
/* prisma de una planta (s, e) que sale del muro: el primero y el último punto tocan la pared */
const vuelo = (B, F, Q, z0, z1, col, tapa) => { for (let k = 1; k < Q.length; k++) { const a = Q[k - 1], b = Q[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / HP; B.quad(P3(F, a[0], a[1], z0), P3(F, b[0], b[1], z0), P3(F, b[0], b[1], z1), P3(F, a[0], a[1], z1), [0, uz(z0), l, uz(z0), l, uz(z1), 0, uz(z1)], col); }
  for (let k = 1; k < Q.length - 2; k++) for (const [z, up] of [[z1, 1], [z0, 0]]) { const T = [Q[0], Q[k], Q[k + 1]].map(q => P3(F, q[0], q[1], z)); if (!up) T.reverse(); B.tri(T[0], T[1], T[2], null, tapa || col); } { const k = Q.length - 2; for (const [z, up] of [[z1, 1], [z0, 0]]) { const T = [Q[0], Q[k], Q[k + 1]].map(q => P3(F, q[0], q[1], z)); if (!up) T.reverse(); B.tri(T[0], T[1], T[2], null, tapa || col); } } };

export function buildPasadena() {
  if (!PASA.ready) return; const O = new Obra('pasadena'), A = calcas(), cal = A.mat(.95), D = O.buf(cal, false, 1), R = rnd(1520), std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {}));
  TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const est = new THREE.MeshStandardMaterial({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#fbfaf7'; c.fillRect(0, 0, w, h); const r = rnd(31); for (let k = 0; k < 420; k++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.014)' : 'rgba(255,255,255,.05)'; c.fillRect(r() * w, r() * h, 2 + r() * 12, 3 + r() * 30); } for (let k = 0; k < 9; k++) { const x = r() * w, a = 20 + r() * 80, y = r() * h, g = c.createLinearGradient(0, y, 0, y + a); g.addColorStop(0, 'rgba(90,86,76,.05)'); g.addColorStop(1, 'rgba(90,86,76,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + r() * 4, a); } })), vertexColors: true, roughness: .9, side: THREE.DoubleSide }), B = O.buf(est);
  /* hoja menuda y brillante, para el seto */
  const hoja = rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#1d3512'; c.fillRect(0, 0, w, h); const r = rnd(8), K = ['#2f5a1c', '#3f7424', '#4f8a2a', '#64a035', '#7fb544', '#a0cb5c']; for (let k = 0; k < 5200; k++) { const x = r() * w, y = r() * h, l = 6 + r() * 7, a = r() * 6.28, q = Math.min(5, (k / 5200 * 4.2 + r() * 2) | 0); for (const dx of [0, w]) for (const dy of [0, h]) { const X = x > w - 16 ? x - dx : x, Y = y > h - 16 ? y - dy : y; if (dx && x <= w - 16 || dy && y <= h - 16) continue; c.fillStyle = K[q]; c.beginPath(); c.ellipse(X, Y, l, l * .46, a, 0, 6.29); c.fill(); c.strokeStyle = 'rgba(210,235,150,.22)'; c.lineWidth = 1; c.beginPath(); c.moveTo(X - Math.cos(a) * l * .8, Y - Math.sin(a) * l * .8); c.lineTo(X + Math.cos(a) * l * .8, Y + Math.sin(a) * l * .8); c.stroke(); } } }));
  const verde = O.buf(new THREE.MeshStandardMaterial({ map: hoja, vertexColors: true, roughness: .8, side: THREE.DoubleSide }));
  const ladr = O.buf(new THREE.MeshStandardMaterial({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#c9a48f'; c.fillRect(0, 0, w, h); const r = rnd(4), K = ['#b5563a', '#a84d33', '#bf6243', '#a2482f']; for (let j = 0; j < 16; j++) for (let i = -1; i < 5; i++) { c.fillStyle = K[(r() * 4) | 0]; c.fillRect(i * 64 + (j % 2) * 32 + 1.5, j * 16 + 1.5, 61, 13); } })), vertexColors: true, roughness: .9, side: THREE.DoubleSide }));
  const suelom = (f) => new THREE.MeshStandardMaterial({ map: rep(tex(256, 256, f)), roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const hojas = suelom((c, w, h) => { c.fillStyle = '#8d6f49'; c.fillRect(0, 0, w, h); const r = rnd(12), K = ['#b98a52', '#a8743c', '#cfa468', '#7d5a34', '#6b7a3c', '#d4b27c']; for (let k = 0; k < 1500; k++) { c.fillStyle = K[(r() * 6) | 0]; c.beginPath(); c.ellipse(r() * w, r() * h, 2 + r() * 4, 1 + r() * 2, r() * 6, 0, 6.29); c.fill(); } });
  const ande = suelom((c, w, h) => { c.fillStyle = '#8f8b80'; c.fillRect(0, 0, w, h); const r = rnd(5); for (let k = 0; k < 3600; k++) { c.fillStyle = r() < .5 ? 'rgba(50,50,44,.12)' : 'rgba(225,222,208,.1)'; c.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4); } c.strokeStyle = 'rgba(40,42,34,.55)'; for (let k = 0; k < 4; k++) { c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let q = 0; q < 7; q++) c.lineTo(x += (r() - .5) * 50, y += (r() - .3) * 34); c.stroke(); } c.fillStyle = 'rgba(40,40,36,.6)'; c.fillRect(0, 0, w, 3); });
  const neg = std(0x1c1f22, { roughness: .45, metalness: .3 }), gris = std(0x596067, { roughness: .5, metalness: .25 });
  const TEJ = { w: [0, 1, 1, 2, 3, 3, 5, 5, 6, 6, 2, 0, 4], b: [0, 0, 1, 1, 3, 3, 4, 4, 2, 1, 5], n: [0, 1, 2, 2], r: [0, 1, 1, 2], l: [0, 0, 1, 2] }, al = p => p + TEJ[p][(R() * TEJ[p].length) | 0], zbase = Z0 - 1;

  /* ── 1. muros con vanos: [s0, s1, [[z0, z1, calca, fondo]…], color del panel, hasta qué cota] ── */
  const vano = (F, s0, s1, a, b, key, d, col) => { pon(D, A, F, key, s0, s1, a, b, -d); canto(B, F, s0, 0, -d, a, b, col); canto(B, F, s1, -d, 0, a, b, col); plano(B, F, s1, s0, -d, 0, b, SOM); plano(B, F, s0, s1, -d, 0, a, col); };
  const muro = (F, z0, z1, vs, col) => { const L = (vs || []).slice().sort((a, b) => a[0] - b[0]); let s = 0; col = col || BLA;
    for (const [s0, s1, L0, cp, zp] of L) { if (s0 > s + .001) pano(B, F, s, s0, 0, z0, z1, col); const tope = cp ? zp : z1; let z = z0; for (const [a, b, key, d] of L0) { if (a > z + .001) pano(B, F, s0, s1, 0, z, a, cp || col); vano(F, s0, s1, a, b, key, d, cp && d < .3 ? cp : HUE); z = b; } if (z < tope - .001) pano(B, F, s0, s1, 0, z, tope, cp || col); if (tope < z1) pano(B, F, s0, s1, 0, Math.max(z, tope), z1, col); s = s1; }
    if (s < F.L) pano(B, F, s, F.L, 0, z0, z1, col); };
  const coro = (F, z, col) => { caj(B, F, -.06, F.L + .06, -.17, .07, z, z + .13, col || PIZ); const q = lado(F.pt(F.L, -.15), F.pt(0, -.15)); pano(B, q, 0, q.L, 0, ZR - .7, z, HUE); };

  /* el arco de punta: marco pizarra de abajo arriba, con hombros, y el triángulo del remate. Devuelve su columna de vanos */
  const arco = (F, sc, o) => { const w = (o && o.w) || 1.1, k0 = (o && o.k0) || 0, k1 = o && o.k1 !== undefined ? o.k1 : 3, dz = (o && o.dz) || 0, pc = (o && o.pan) || CRE, a = sc - w / 2, b = sc + w / 2, zE = zk(k1) + DIN + dz, t = .16, g = .13, alto = w * .62, zb = o && o.zb !== undefined ? o.zb : zbase;
    for (const [x, y] of [[a - t, a], [b, b + t]]) caj(B, F, x, y, 0, g, zb, zE + .02, PIZ);
    const zi = zE + .02, zT = zi + alto, h = .1;                              /* dintel del hombro y faldones */
    caj(B, F, a - t - h, a, 0, g + .02, zi, zi + .16, PIZ); caj(B, F, b, b + t + h, 0, g + .02, zi, zi + .16, PIZ);
    barra(B, F, [[a - t - h, zi + .16], [a + .02, zi + .1], [sc, zT], [sc, zT + .24]], 0, g + .02, PIZ); barra(B, F, [[b - .02, zi + .1], [b + t + h, zi + .16], [sc, zT + .24], [sc, zT]], 0, g + .02, PIZ);
    B.tri(P3(F, a, .02, zi - .02), P3(F, b, .02, zi - .02), P3(F, sc, .02, zT + .04), null, pc);
    const v = []; for (let k = k0; k <= k1; k++) { const z = zk(k) + dz; if (o && o.ran && k % 2 === 0) continue; v.push([z + ALF, z + DIN, w < 1 ? al('n') : k === 0 ? al('r') : al('w'), .1]); } return [a, b, v, pc, zE + .02]; };
  const doble = (F, sc, o) => [arco(F, sc - .79, o), arco(F, sc + .79, o)];
  /* columna de persianas, con sus paneles crema */
  const pers = (sc, w) => [sc - (w || .78) / 2, sc + (w || .78) / 2, [0, 1, 2, 3].map(k => [zk(k) + .95, zk(k) + DIN, al('l'), .1]), CRE, ZE];
  const bajante = (F, s) => { caj(B, F, s - .06, s + .06, 0, .12, zbase, ZR - .2, BLA); for (let z = Z0 + 1.6; z < ZR; z += 2.4) caj(B, F, s - .085, s + .085, 0, .135, z, z + .07, HUE); };
  /* la pila de balcones: Q es la planta del antepecho en chaflán; fo, lo que se hunde el vidrio */
  const tubos = (F, Q, z) => { for (const h of [.14, .27, .4]) for (let k = 1; k < Q.length; k++) beam(O.parts, P3(F, Q[k - 1][0], Q[k - 1][1], z + h), P3(F, Q[k][0], Q[k][1], z + h), .032, .032, neg, false); for (const q of Q.slice(1, -1)) { const p = F.pt(q[0], q[1]); cyl(O.parts, p, z, .02, .02, .42, neg, 5, false); } };
  const dent = (Q, d) => Q.map((q, i) => [clamp(q[0], Q[0][0] + (i ? d : 0), Q[Q.length - 1][0] - (i < Q.length - 1 ? d : 0)), Math.max(0, q[1] - d)]);
  const balcon = (F, s0, s1, Q, fo, zt) => { const v = []; for (let k = 0; k < NP; k++) { const z = zk(k); v.push([z + .04, z + 2.29, al('b'), fo]);
      if (k) { vuelo(B, F, Q, z - .16, z + .5, CRE, SOM); vuelo(B, F, Q.map((q, i) => [q[0], q[1] + (i && i < Q.length - 1 ? .05 : 0)]), z + .5, z + .57, CON); tubos(F, dent(Q, .07), z + .57); const m = F.pt((s0 + s1) / 2, Math.min(.35, Q[1][1] * .5)); cyl(O.parts, m, z - .2, .1, .1, .045, O.M.luz, 8, false); }
      else { vuelo(B, F, Q, zbase, z + .28, HUE, CON); tubos(F, dent(Q, .07), z + .28); } }
    /* el remate blanco con el mismo quiebre, y su albardilla */
    vuelo(B, F, Q, zk(3) + 2.36, zt - .001, BLA, SOM); vuelo(B, F, Q.map((q, i) => [q[0], q[1] + (i && i < Q.length - 1 ? .06 : 0)]), zt, zt + .13, PIZ); return [s0, s1, v]; };
  const chaf = (F, hondo) => { const L = F.L, a = .95, b = .16; return hondo ? [[0, 0], [0, b], [L * .42, b], [L * .62, a], [L, a], [L, 0]] : [[0, 0], [0, a], [L * .38, a], [L * .58, b], [L, b], [L, 0]]; };
  const trap = L => [[.12, 0], [.12, .12], [.5, .42], [L - .5, .42], [L - .12, .12], [L - .12, 0]];

  /* el núcleo de la escalera: puerta, arco angosto más bajo y hastial en punta */
  const nucleo = F => { const c = F.L / 2, ar = arco(F, c, { w: .8, k0: 1, k1: 2, dz: .55, zb: zk(1) + .35 }); muro(F, zbase, ZR, [[ar[0], ar[1], [[ZF, ZF + 2.15, 'pta', .25], [zk(1) + .35, zk(1) + .36, 'n0', .02], ...ar[2]], CRE, ar[4]]]);
    const zt = ZR + 1.15; B.tri(P3(F, 0, 0, ZR), P3(F, F.L, 0, ZR), P3(F, c, 0, zt), null, BLA); B.tri(P3(F, F.L, -2.6, ZR), P3(F, 0, -2.6, ZR), P3(F, c, -2.6, zt), null, BLA);
    for (const [a, b] of [[-.14, c], [F.L + .14, c]]) { const za = ZR - .12; B.quad(P3(F, a, .12, za), P3(F, b, .12, zt + .02), P3(F, b, -2.7, zt + .02), P3(F, a, -2.7, za), null, PIZ); B.quad(P3(F, a, .12, za - .14), P3(F, b, .12, zt - .14), P3(F, b, .12, zt + .02), P3(F, a, .12, za), null, PIZ); }
    /* el tejadillo de la puerta y su peldaño */
    barra(B, F, [[c - .95, ZF + 2.22], [c, ZF + 2.75], [c, ZF + 2.87], [c - .95, ZF + 2.34]], 0, .85, PIZ); barra(B, F, [[c, ZF + 2.75], [c + .95, ZF + 2.22], [c + .95, ZF + 2.34], [c, ZF + 2.87]], 0, .85, PIZ); caj(B, F, c - .9, c + .9, 0, .9, Z0 - .3, ZF - .02, CON); };

  const liso = (F, zt, vs) => { muro(F, zbase, zt, vs); coro(F, zt); };
  const ed = (P, usos) => { const n = P.length; for (let i = 0; i < n; i++) { const F = FL(P[i], P[(i + 1) % n]); (usos[i] || (f => liso(f, ZR)))(F); }
    O.tapa(loc(P), null, ZR - .62, O.T.fib, 3, caja(loc(P))); };
  const ZB = ZR - .45;
  const fA = o => F => liso(F, ZR, doble(F, F.L / 2, o));
  const fBal = hondo => F => { const c = balcon(F, .14, F.L - .14, chaf(F, hondo), .3, ZB); muro(F, zbase, ZB, [c]); };
  const fLog = F => { const c = balcon(F, .3, F.L - .3, trap(F.L), 1, ZR); muro(F, zbase, ZR, [c]); coro(F, ZR); };
  const fUno = F => liso(F, ZR, [arco(F, F.L / 2)]);
  const fB = F => { bajante(F, 7.15); liso(F, ZR, [...doble(F, 2.9), pers(5.9), pers(8.4), ...doble(F, 11.4)]); };
  const fPat = F => { const m = F.L / 2; liso(F, ZR, [pers(m - 1.7), pers(m + 1.7)]); bajante(F, m); };
  const fTes = F => { const c = F.L / 2, d = [4.05, 1.2, -1.2, -4.05]; muro(F, zbase, ZR, d.map((x, i) => arco(F, c - x, { w: i % 3 ? .8 : 1.05 }))); coro(F, ZR); caj(B, F, c - 2.4, c + 2.4, -.17, .02, ZR, ZR + .42, BLA); caj(B, F, c - 2.46, c + 2.46, -.2, .08, ZR + .42, ZR + .55, PIZ); };
  const blp = { pan: BLA };
  ed(P1, { 0: fTes, 1: fA(blp), 3: fBal(true), 5: fB, 7: fBal(false), 9: fA(), 11: fB, 13: fBal(false), 15: fA(blp), 16: fTes, 17: fA(), 19: fBal(false), 20: fPat, 21: fUno, 23: fLog, 25: nucleo, 27: fLog, 29: fUno, 30: fPat, 31: fA(), 33: fBal(false), 34: fPat, 35: fUno, 37: fLog, 39: nucleo, 41: fLog, 43: fUno, 44: fPat, 45: fBal(true), 47: fA() });
  ed(P2, { 0: fPat, 1: F => liso(F, ZR, [pers(4), pers(10.4)]), 2: fPat, 3: fUno, 5: fLog, 7: nucleo, 9: fLog, 11: fUno });
  /* la cubierta: patios de ventilación, cámaras y antenas */
  for (const [u, v] of [[39, -3.4], [16, -3.2], [52.4, -8.4], [26.3, -9.4], [3.2, -8.2], [5, -28.9]]) { const F = FL([u - 1.1, v - .6], [u + 1.1, v - .6]); caj(B, F, 0, 2.2, -1.2, 0, ZR - .7, ZR - .2, HUE); O.tapa(loc([[u - .95, v - .45], [u + .95, v - .45], [u + .95, v + .45], [u - .95, v + .45]]), null, ZR - .17, O.M.oscuro, 2, caja(loc([[0, 0], [2, 0], [2, 1], [0, 1]]))); }
  for (const [u, v, h] of [[44.6, -1.5, 2.6], [20.8, -2, 2.2], [6.8, -27, 2.4]]) { const p = w2(u, v); cyl(O.parts, p, ZR - .6, .025, .02, h, O.M.poste, 5, false); for (const q of [.3, .55, .8]) beam(O.parts, [p[0] - .4 * CU, p[1] - .4 * SU, ZR - .6 + h - q], [p[0] + .4 * CU, p[1] + .4 * SU, ZR - .6 + h - q], .02, .02, O.M.poste, false); }
  for (const [u, v] of [[46.1, 1.6], [8.9, 2], [55.2, 0], [55.2, -16.7], [23.3, 1.9]]) { const p = w2(u, v), q = w2(u + .5, v + .5); box(O.parts, q, ZR - .32, .16, .3, .14, [CU, SU], O.M.blanco, false); beam(O.parts, [p[0], p[1], ZR - .1], [q[0], q[1], ZR - .15], .04, .04, O.M.poste, false); }

  /* ── 2. pisos: vía interna, prado, patios y andenes ── */
  O.losa(loc(VIA), null, .05, O.S.asf, 5, null, 2); O.losa(loc(BOCA), null, .07, O.S.asf, 5, null, 2); O.losa(loc(PRADO), null, .05, O.S.pas, 5, null, 2);
  const eje = [w2(0, 0), CU, SU], losa = (Q, dz, m, t) => O.losa(loc(Q), null, dz, m, t || 2, null, 2.5), R4 = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
  for (const [u0, u1, um, vf] of [[9.2, 23.3, 16.2, -6.6], [32.3, 46.1, 39.4, -7.4]]) { const v0 = u0 < 20 ? -24 : -20.8; losa(R4(u0, u1, v0, vf), .04, O.S.pas, 5); losa(R4(u0, u1, -11, vf - .4), .07, O.S.con, 2); losa(R4(um - .8, um + .8, v0, -11), .07, O.S.con, 2); losa(R4(u0, u0 + 1, v0, -11), .07, O.S.con, 2);
    for (const [a, b] of [[u0 + 1.2, um - 1], [um + 1, u1 - .2]]) if (b - a > 1) { const v1 = v0 + .6; for (let u = a + .3; u < b; u += .62) { const p = w2(u, -11.5); arbol(p[0], p[1], .55 + R() * .2, R() < .3 ? 'flor' : 'duranta', { z: Z0 }); } for (let k = 0; k < 7; k++) { const p = w2(a + R() * (b - a), v1 + R() * (-12.4 - v1)); arbol(p[0], p[1], .6 + R() * .7, ['mata', 'flor', 'arbusto', 'mata'][(R() * 4) | 0], { z: Z0 }); } const p = w2((a + b) / 2, (v0 - 12) / 2); arbol(p[0], p[1], 3.6 + R(), R() < .5 ? 'areca' : 'manila', { z: Z0 }); } }
  losa(R4(-1, 56.4, 1.9, 2.9), .05, O.S.pas, 5); losa([[55.3, -20.6], [55.9, -20.6], [57.4, -13], [57.4, 3.6], [55.3, 3.6]], .05, O.S.pas, 5); losa(R4(9.4, 12.7, -37, -21), .06, O.S.con, 2); losa(R4(0, 9, -21.5, -16.8), .05, O.S.con, 2);
  /* bordillo amarillo y negro de la vía de entrada */
  { const bor = (L) => { for (let k = 1; k < L.length; k++) { const F = FL(L[k - 1], L[k]), m = Math.max(1, Math.ceil(F.L / 3.2)); for (let q = 0; q < m; q++) { const s0 = F.L * q / m, s1 = F.L * (q + 1) / m, z = s => suelo(...F.pt(s, 0)); const a = z(s0), b = z(s1), U = A.uv('tope'), h = .2; for (const e of [.08, -.08]) D.quad(P3(F, s0, e, a - .05), P3(F, s1, e, b - .05), P3(F, s1, e, b + h), P3(F, s0, e, a + h), U); D.quad(P3(F, s0, .08, a + h), P3(F, s1, .08, b + h), P3(F, s1, -.08, b + h), P3(F, s0, -.08, a + h), U); } } };
    bor([[68.4, -10.4], [68, -16], [64.6, -26], [62.2, -33], [59.3, -40.4]]); bor([[57.5, 3.5], [57.5, -13], [56, -20.7]]); }

  /* ── 3. cobertizos de los carros: bóvedas de policarbonato oscuro sobre cerchas de tubo ── */
  const poli = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: .3, metalness: .1, transparent: true, opacity: .86, side: THREE.DoubleSide }), V = O.buf(poli, true, 3);
  COB.forEach(([u0, u1, v0, v1, ej, mira], j) => { const lu = ej === 'u', La = lu ? u1 - u0 : v1 - v0, An = lu ? v1 - v0 : u1 - u0, m = Math.round(La / 2.6), p = (a, t) => (lu ? w2(u0 + a, v0 + t * An) : w2(u0 + t * An, v0 + a)), NS = 6, arc = t => 2.25 + .62 * Math.sin(Math.PI * (.08 + .84 * t));
    for (let i = 0; i <= m; i++) { const a = La * i / m, c = p(a, .5), zb = suelo(...c); /* cercha */ let u = null; for (let q = 0; q <= NS; q++) { const w = p(a, q / NS), z = [w[0], w[1], zb + arc(q / NS) - .04]; if (u) beam(O.parts, u, z, .05, .07, gris, false); u = z; } const e0 = p(a, 0), e1 = p(a, 1); beam(O.parts, [e0[0], e0[1], zb + arc(0) - .06], [e1[0], e1[1], zb + arc(1) - .06], .04, .04, gris, false); for (const t of [.06, .94]) { const w = p(a, t), z = suelo(...w); if (i % 2 === 0 || i === m) cyl(O.parts, w, z - .2, .045, .045, zb + arc(t) - z + .15, gris, 6, false); }
      if (i === m) break; const b = La * (i + 1) / m, zm = suelo(...p((a + b) / 2, .5)); for (let q = 0; q < NS; q++) { const A0 = p(a + .03, q / NS), A1 = p(b - .03, q / NS), B1 = p(b - .03, (q + 1) / NS), B0 = p(a + .03, (q + 1) / NS), z = zz => (zb + zm) / 2 + arc(zz); V.quad([...A0, z(q / NS)], [...A1, z(q / NS)], [...B1, z((q + 1) / NS)], [...B0, z((q + 1) / NS)]); }
      if (R() < .68) { const c2 = p((a + b) / 2, .5), k = R() < .5 ? 1 : -1; poner(c2, [(mira[0] * CU - mira[1] * SU) * k, (mira[0] * SU + mira[1] * CU) * k], suelo(...c2) + .06); } }
    for (const t of [.06, .94]) { let u = null; for (let i = 0; i <= m; i++) { const w = p(La * i / m, t), z = [w[0], w[1], suelo(...p(La * i / m, .5)) + arc(t) - .05]; if (u) beam(O.parts, u, z, .05, .08, gris, false); u = z; } } });

  /* ── 4. la portería ── */
  { const K = [[50.3, -37.7], [57.1, -37.7], [57.1, -33.1], [50.3, -33.1]], zs = Math.max(...K.map(p => suelo(...w2(...p)))) + .1, zb = zs - 2.2, zt = zs + 3.05;
    K.forEach((a, i) => { const F = FL(a, K[(i + 1) % 4]), vs = i === 0 ? [[1.1, 2.2, [[zs + .95, zs + 1.85, 'r1', .1]]], [4.7, 5.8, [[zs + .95, zs + 1.85, 'r0', .1]]]] : i === 1 ? [[.6, 1.7, [[zs + .9, zs + 1.95, 'w0', .1]]], [2.5, 3.6, [[zs, zs + 2.1, 'pta', .12]]]] : i === 2 ? [[1.2, 2.3, [[zs + .9, zs + 1.95, 'w5', .1]]], [4, 5.1, [[zs, zs + 2.1, 'pta', .12]]]] : [];
      muro(F, zb, zt, vs, CRE); caj(B, F, -.1, F.L + .1, 0, .14, zs + 2.05, zt + .05, BLA); caj(B, F, -.14, F.L + .14, -.18, .19, zt + .05, zt + .17, PIZ); caj(B, F, 0, F.L, 0, .05, zb, zs + .25, PIZ);
      if (i === 0) pon(D, A, F, 'nom', .55, 5.05, zs + 2.09, zt + .01, .16);
      if (i === 0) { /* la aleta gótica de la esquina */ const c = F.L - .55, h = zs + 4.15; for (const [a, b] of [[c - .5, c - .32], [c + .32, c + .5]]) caj(B, F, a, b, .14, .42, zb, zs + 3, BLA); barra(B, F, [[c - .5, zs + 3], [c - .32, zs + 3], [c, h - .42], [c, h]], .14, .42, BLA); barra(B, F, [[c + .32, zs + 3], [c + .5, zs + 3], [c, h], [c, h - .42]], .14, .42, BLA); B.quad(P3(F, c - .32, .2, zb), P3(F, c + .32, .2, zb), P3(F, c + .32, .2, zs + 3), P3(F, c - .32, .2, zs + 3), null, CRE); B.tri(P3(F, c - .32, .2, zs + 3), P3(F, c + .32, .2, zs + 3), P3(F, c, .2, h - .42), null, CRE);
        for (const q of [-1, 1]) { const Q = [[c + q * .56, zs + 2.98], [c, h + .02], [c, h + .13], [c + q * .56, zs + 3.12]]; barra(B, F, q < 0 ? [Q[0], Q[1], Q[2], Q[3]] : [Q[1], Q[0], Q[3], Q[2]], .08, .48, PIZ); }
        /* el piquito del remate, detrás del nombre */ const m = 2.8; B.tri(P3(F, m - .6, -.15, zt + .17), P3(F, m + .6, -.15, zt + .17), P3(F, m, -.15, zt + .85), null, CRE); barra(B, F, [[m - .75, zt + .17], [m - .5, zt + .17], [m, zt + .72], [m, zt + 1]], -.3, 0, BLA); barra(B, F, [[m + .5, zt + .17], [m + .75, zt + .17], [m, zt + 1], [m, zt + .72]], -.3, 0, BLA); } });
    O.tapa(loc(K), null, zt - .1, O.T.fib, 3, caja(loc(K)));
    /* las matas del frente: cayenos y crotos */
    for (let s = .4; s < 5; s += .55) { const p = w2(50.4 + s, -38.35); arbol(p[0], p[1], .9 + R() * .5, ['flor', 'arbusto', 'duranta'][(R() * 3) | 0], { z: suelo(...p) }); } }
  /* la reja: pilas de ladrillo con globo, puerta peatonal, dos hojas para los carros y el paño fijo */
  { const F = lado(G0, G1), pil = [.2, 1.75, 5.15, F.L - .1], z = s => suelo(...F.pt(s, 0)), globo = (p, zz) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.21, 14, 10), O.M.luz); m.position.set(p[0], zz, -p[1]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); };
    const pila = (Fq, s, z0, h) => { const c = .22, q = (e, s0, s1) => 0; const X = [[s - c, c], [s + c, c], [s + c, -c], [s - c, -c]]; for (let k = 0; k < 4; k++) { const a = X[k], b = X[(k + 1) % 4]; ladr.quad(P3(Fq, a[0], a[1], z0 - .6), P3(Fq, b[0], b[1], z0 - .6), P3(Fq, b[0], b[1], z0 + h), P3(Fq, a[0], a[1], z0 + h), [k * .44, 0, k * .44 + .44, 0, k * .44 + .44, h + .6, k * .44, h + .6], LAD); } caj(B, Fq, s - c - .05, s + c + .05, -c - .05, c + .05, z0 + h, z0 + h + .1, CON); globo(Fq.pt(s, 0), z0 + h + .28); };
    PASA.pila = pil.length; for (const s of pil) pila(F, s, z(s), 1.95);
    const hoja2 = (k, s0, s1, vuelta) => { const z0 = Math.max(z(s0), z(s1)) + .08, h = A.m[k][1]; D.quad(P3(F, s0, 0, z0), P3(F, s1, 0, z0), P3(F, s1, 0, z0 + h), P3(F, s0, 0, z0 + h), A.uv(k, vuelta)); for (const s of [s0, s1]) cyl(O.parts, F.pt(s, 0), z0 - .05, .03, .03, vuelta === (s === s0) ? h - .42 : h, neg, 6, false); };
    hoja2('f0', .46, 1.49, false); hoja2('f1', 2.01, 3.42, false); hoja2('f1', 3.48, 4.89, true);
    /* el aviso */ { const zz = z(2.7) + .8; D.quad(P3(F, 2.2, .06, zz), P3(F, 3.25, .06, zz), P3(F, 3.25, .06, zz + .72), P3(F, 2.2, .06, zz + .72), A.uv('vel')); }
    { const a = 5.38, b = F.L - .34, z0 = z((a + b) / 2); ladr.wall(F.pt(a, 0), F.pt(b, 0), z0 + .42, z0 + .42, z0 - .7, z0 - .7, .2, 1, LAD); D.quad(P3(F, a, 0, z0 + .42), P3(F, b, 0, z0 + .42), P3(F, b, 0, z0 + 2.1), P3(F, a, 0, z0 + 2.1), A.uv('f2')); }
    /* murito de ladrillo con baranda por el oriente, y la malla que cierra hasta el seto */
    const L = [G1, [4713.9, 5410.5], [4705, 5410.9], [4703.8, 5426.6]]; for (let k = 1; k < L.length; k++) { const Fq = lado(L[k - 1], L[k]), m = Math.max(1, Math.round(Fq.L / 2.4)), y = s => suelo(...Fq.pt(s, -.3)) + (k === 1 ? .1 : 0); for (let q = 0; q < m; q++) { const s0 = Fq.L * q / m, s1 = Fq.L * (q + 1) / m, a = y(s0), b = y(s1); ladr.wall(Fq.pt(s0, 0), Fq.pt(s1, 0), a + .8, b + .8, a - 1.2, b - 1.2, .2, 1, LAD); D.quad(P3(Fq, s0, 0, a + .8), P3(Fq, s1, 0, b + .8), P3(Fq, s1, 0, b + 1.75), P3(Fq, s0, 0, a + 1.75), A.uv('bar')); cyl(O.parts, Fq.pt(s0, 0), a + .7, .03, .03, 1.1, neg, 5, false); beam(O.parts, P3(Fq, s0, 0, a + 1.75), P3(Fq, s1, 0, b + 1.75), .04, .04, neg, false); } if (k === 1) pila(Fq, Fq.L, y(Fq.L), 1.9); }
    /* la marquesina de arco, detrás de la puerta peatonal */
    const mq = O.buf(new THREE.MeshStandardMaterial({ color: 0x545d66, roughness: .45, metalness: .3, side: THREE.DoubleSide })), zm = z(2) + 2.35, N = 8, ar = t => [-.75 - 1.5 * t, zm + .5 * Math.sin(Math.PI * t)]; for (let q = 0; q < N; q++) { const a = ar(q / N), b = ar((q + 1) / N); mq.quad(P3(F, 5, a[0], a[1]), P3(F, .1, a[0], a[1]), P3(F, .1, b[0], b[1]), P3(F, 5, b[0], b[1])); for (const s of [.1, 1.1, 2.1, 3.1, 4.1, 5]) beam(O.parts, P3(F, s, a[0], a[1] + .02), P3(F, s, b[0], b[1] + .02), .07, .06, gris, false); } for (const e of [-.78, -2.22]) { beam(O.parts, P3(F, .1, e, zm), P3(F, 5, e, zm), .07, .1, neg, false); for (const s of [.2, 1.75, 4.95]) { const p = F.pt(s, e); cyl(O.parts, p, suelo(...p) - .2, .045, .045, zm - suelo(...p) + .2, neg, 6, false); } }
    /* rejilla y bordillo de la entrada */ D.quad(P3(F, 2, .34, z(3) + .09), P3(F, 5, .34, z(4) + .09), P3(F, 5, .1, z(4) + .09), P3(F, 2, .1, z(3) + .09), A.uv('tope')); }

  /* ── 5. el prado: arcos de microfútbol, jardineras de ladrillo, materas y luces ── */
  { const arcoF = (p, d) => { const n = [-d[1], d[0]], z = suelo(...p) + .05, q = (a, b, h) => [p[0] + n[0] * a + d[0] * b, p[1] + n[1] * a + d[1] * b, z + h]; for (const s of [-1, 1]) { beam(O.parts, q(s, 0, 0), q(s, 0, 1.2), .06, .06, O.M.blanco); beam(O.parts, q(s, 0, 1.2), q(s, -.7, 0), .04, .04, O.M.blanco, false); beam(O.parts, q(s, 0, .03), q(s, -.7, .03), .04, .04, O.M.blanco, false); } beam(O.parts, q(-1.03, 0, 1.2), q(1.03, 0, 1.2), .06, .06, O.M.blanco); D.quad(q(-1, -.7, 0), q(1, -.7, 0), q(1, 0, 1.17), q(-1, 0, 1.17), A.uv('red')); };
    arcoF([4711.2, 5407.6], [.05, -1]); arcoF([4713.6, 5389.5], [-.05, 1]);
    const jard = (c, l, a, d) => { const q = (s, e) => [c[0] + d[0] * s - d[1] * e, c[1] + d[1] * s + d[0] * e], Q = [q(-l, -a), q(l, -a), q(l, a), q(-l, a)], z = suelo(...c); Q.forEach((p, i) => { const r = Q[(i + 1) % 4]; ladr.wall(p, r, z + .42, z + .42, z - .5, z - .5, .16, 1, LAD); }); O.tapa(Q, null, z + .3, hojas, 2, caja(Q)); for (let s = -l + .35; s < l; s += .5) for (const e of [-a * .45, a * .45]) { const p = q(s, e); arbol(p[0], p[1], .6 + R() * .2, R() < .22 ? 'flor' : 'duranta', { z: z + .28 }); } };
    jard(w2(62.9, -27.5), 2, .65, [CU * .3 - SU * .95, SU * .3 + CU * .95]); jard(w2(66.8, -15.2), 1.7, .6, [-SU, CU]); jard(w2(56.4, -26.5), 1.6, .55, [-SU, CU]); jard(w2(71.8, -12.1), 1, .5, [CU, SU]);
    const barro = std(0x9e3b30, { roughness: .7 }); for (const [u, v] of [[63.8, -30.4], [65.9, -24.2], [57.9, -30.6], [69.6, -13.6], [12, -22.6], [31.2, -19.4]]) { const p = w2(u, v), z = suelo(...p); cyl(O.parts, p, z, .26, .4, .62, barro, 14); cyl(O.parts, p, z + .6, .44, .44, .08, barro, 14, false); arbol(p[0], p[1], 1.1 + R() * .4, R() < .5 ? 'arbusto' : 'mata', { z: z + .55 }); }
    for (const [u, v] of [[64.6, -20.6], [57, -21.8], [73.6, -18.6], [31, -21.6], [66.9, 5], [11.2, -20.6]]) O.farola(w2(u, v), 3.4);
    /* palmas delante del testero del nororiente y del seto */
    for (const [u, v, h, e] of [[56.4, -15.2, 4.6, 'manila'], [56.3, -11.6, 5.2, 'manila'], [56.4, -7.4, 4.4, 'areca'], [56.4, -2.6, 4.8, 'manila'], [47.8, 2.9, 5.6, 'areca'], [30.4, 2.6, 4.6, 'areca'], [7.3, 2.6, 4.2, 'areca'], [74.6, -15, 5.6, 'manila'], [70.6, -24.6, 5, 'manila'], [77.6, .6, 6.5, 'ficus'], [-1.6, 1.6, 7.5, 'mango']]) { const p = w2(u, v); arbol(p[0], p[1], h, e, { z: suelo(...p) }); } }

  /* ── 6. la calle: el seto tupido, la hojarasca, el andén angosto y los postes de franjas ── */
  { const H = 2.7, S = []; let acc = 0; for (let k = 1; k < SETO.length; k++) { const F = lado(SETO[k - 1], SETO[k]), m = Math.ceil(F.L / .55); for (let q = k > 1 ? 1 : 0; q <= m; q++) { const s = F.L * q / m; S.push({ p: F.pt(s, 0), n: [-F.n[0], -F.n[1]], s: acc + s }); } acc += F.L; }
    const onda = (a, b) => .5 * Math.sin(a * 1.7 + b) + .3 * Math.sin(a * 3.9 + b * 2.3) + .2 * Math.sin(a * 7.3 + b * 5.1);
    /* perfil de la calle al patio: pie, panza, hombro, lomo, hombro, pie */
    const PE = [[.42, 0], [.56, .5], [.6, 1.2], [.56, 2], [.44, 2.55], [.14, 2.74], [-.2, 2.72], [-.46, 2.5], [-.55, 1.6], [-.5, .7], [-.42, 0]], fil = S.map(o => { const zz = suelo(o.p[0] + o.n[0] * .5, o.p[1] + o.n[1] * .5); return PE.map(([e, h], i) => { const r = e + .09 * onda(o.s, i * 1.3) * Math.sign(e || 1), p = [o.p[0] + o.n[0] * r, o.p[1] + o.n[1] * r]; return [p[0], p[1], zz + h / 2.74 * (H + .1 * onda(o.s * .5, 9)) + (i > 0 && i < 10 ? .05 * onda(o.s * 1.4, i) : -.15)]; }); }), lar = [0]; for (let i = 1; i < PE.length; i++) lar.push(lar[i - 1] + Math.hypot(PE[i][0] - PE[i - 1][0], PE[i][1] - PE[i - 1][1]));
    const ton = (s, i) => { const v = .6 + .13 * onda(s * .8, i * 1.7) + (i > 3 && i < 8 ? .16 : 0) - (i < 2 || i === 10 ? .2 : 0); return [v, v * .98, v * .9]; };
    for (let j = 1; j < S.length; j++) for (let i = 1; i < PE.length; i++) { const a = fil[j][i - 1], b = fil[j - 1][i - 1], c = fil[j - 1][i], d = fil[j][i], T = 1.9; verde.quad(a, b, c, d, [S[j].s / T, lar[i - 1] / T, S[j - 1].s / T, lar[i - 1] / T, S[j - 1].s / T, lar[i] / T, S[j].s / T, lar[i] / T], ton(S[j].s, i)); }
    for (const j of [0, S.length - 1]) for (let i = 1; i < 5; i++) { const f = fil[j]; verde.quad(f[i - 1], f[11 - i], f[10 - i], f[i], [0, 0, .7, 0, .7, .4, 0, .4], [.7, .7, .65]); }
    /* ramitas que se salen del corte */
    for (let k = 0; k < 2600; k++) { const j = 1 + ((R() * (S.length - 1)) | 0), i = 1 + ((R() * 8) | 0), t = R(), q = R(), a = fil[j][i - 1], b = fil[j - 1][i - 1], c = fil[j - 1][i], g = [0, 1, 2].map(x => (a[x] * t + b[x] * (1 - t)) * (1 - q) + (c[x] + (a[x] - b[x]) * t) * q), sg = i < 5 ? 1 : i < 7 ? 0 : -1, n = [S[j].n[0] * sg, S[j].n[1] * sg], l = .04 + R() * .07, w = .035, an = R() * 6.28, d = [Math.cos(an) * l * .7 + n[0] * l, Math.sin(an) * l * .7 + n[1] * l, (R() - .1) * l + (sg ? 0 : l)], v = .62 + R() * .4, x = R(), y = R(); verde.tri([g[0] - d[1] * .5, g[1] + d[0] * .5, g[2] - w], [g[0] + d[1] * .5, g[1] - d[0] * .5, g[2] + w], [g[0] + d[0], g[1] + d[1], g[2] + d[2]], [x, y, x + .06, y, x + .03, y + .07], [v, v, v * .8]); }
    const banda = (e0, e1, m, t, dz) => { const M = O.bs(m); for (let j = 1; j < S.length; j++) { const p = (o, e) => { const x = o.p[0] + o.n[0] * e, y = o.p[1] + o.n[1] * e; return [x, y, suelo(x, y) + dz]; }; const a = S[j - 1], b = S[j]; M.quad(p(b, e1), p(a, e1), p(a, e0), p(b, e0), [b.s / t, e1 / t, a.s / t, e1 / t, a.s / t, e0 / t, b.s / t, e0 / t]); } };
    banda(-.7, 1.05, hojas, 1.6, .05); banda(1.05, 2.2, ande, 1.5, .09); banda(2.2, 3.3, O.S.pas, 4, .06);
    /* la calle: losas de concreto de siete metros largos, del bordillo del seto al otro lado de la vía del mapa, que se angostan en las puntas */
    { const losas = new THREE.MeshStandardMaterial({ map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#98958c'; c.fillRect(0, 0, w, h); const r = rnd(15); for (let k = 0; k < 9000; k++) { c.fillStyle = r() < .55 ? 'rgba(46,46,42,.09)' : 'rgba(232,230,218,.09)'; c.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4); } for (let k = 0; k < 9; k++) { const x = r() * w, y = r() * h, q = 20 + r() * 60, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(40,38,34,.16)'); g.addColorStop(1, 'rgba(40,38,34,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } c.fillStyle = 'rgba(38,38,34,.75)'; for (const q of [0, 256]) { c.fillRect(q, 0, 4, h); c.fillRect(0, q, w, 4); } c.strokeStyle = 'rgba(36,36,32,.6)'; for (let k = 0; k < 3; k++) { let x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 9; q++) c.lineTo(x += (r() - .5) * 40, y += r() * 30); c.stroke(); } })), roughness: .93, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), M = O.bs(losas), ej = u => 11 + .0169 * u, U0 = -8, U1 = 69, sur = u => ej(u) - 1.85 - 2.15 * smooth(U0, U0 + 9, u) * (1 - smooth(U1 - 9, U1, u)), pt = (u, v) => { const p = w2(u, v); return [p[0], p[1], suelo(p[0], p[1]) + .13]; };
      for (let u = U0; u < U1; u += 1) for (let q = 0; q < 4; q++) { const V = (x, t) => sur(x) + (ej(x) + 1.9 - sur(x)) * t, a = V(u, q / 4), b = V(u + 1, q / 4), c = V(u + 1, (q + 1) / 4), d = V(u, (q + 1) / 4); M.quad(pt(u, a), pt(u + 1, b), pt(u + 1, c), pt(u, d), [u / 7, a / 7, (u + 1) / 7, b / 7, (u + 1) / 7, c / 7, u / 7, d / 7]); }
      for (let u = U0 + 1; u < U1 - 1; u += 2) { const a = pt(u, sur(u) - .08), b = pt(u + 2, sur(u + 2) - .08); beam(O.parts, a, b, .17, .24, O.M.hormigon, false); }
      const d = [CU - .0169 * SU, SU + .0169 * CU]; for (const u of [6, 12.4, 33, 47.5, 53.6]) { const p = pt(u, sur(u) + 1.15); poner(p, u > 40 ? d : [-d[0], -d[1]], p[2]); } }
    /* postes con franjas amarillas y azules y luminaria */
    const ama = std(0xe0a11c), azu = std(0x2a3a5e); for (const s of [9, 35, 60]) { const o = S.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a)), p = [o.p[0] + o.n[0] * 2.6, o.p[1] + o.n[1] * 2.6], z = suelo(...p); cyl(O.parts, p, z - .3, .13, .09, 8.3, O.M.hormigon, 10); [[0, azu], [.45, ama], [.95, azu], [1.35, ama]].forEach(([h, m]) => cyl(O.parts, p, z + h, .142, .14, .44, m, 10, false)); const q = [p[0] + o.n[0] * 1.7, p[1] + o.n[1] * 1.7]; beam(O.parts, [...p, z + 7.6], [...q, z + 8.3], .06, .06, O.M.poste, false); box(O.parts, q, z + 8.22, .24, .62, .13, [-o.n[1], o.n[0]], O.M.poste, false); box(O.parts, q, z + 8.18, .18, .46, .05, [-o.n[1], o.n[0]], O.M.luz, false); } }

  const g = O.fin(); G.scene.add(g); PASA.group = g; PASA.tri = O.tri; PASA.ready = true;
}
