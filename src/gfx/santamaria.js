/* Edificio Santa María de Milán (Dosquebradas, diagonal 25F con transversal 21): la torre de la avenida de Milán, con su zócalo comercial,
   la terraza de la piscina, el parqueadero y los dos vecinos de atrás. Reemplaza la torre de fachada por estilo que levantaba milan.js.
   Medido: el contorno del zócalo es el del plano 1:1.000 del IGAC (construcción 20156) y el de la torre, el de OpenStreetMap (1552131730) corrido a ese
   plano; la altura (unos 75 m) sale de dos visuales a la cubierta desde la avenida.
   Visto (vista de calle de abril de 2024 y panorámica aérea de mayo de 2021):
   · la fachada de la avenida, columna por columna: el paño blanco con balcones hundidos, los balcones volados con sus cajones azules de dos pisos,
     el paño gris con balcones en punta y las franjas crema; el testero crema, la escalera de vidrio de la esquina y el marco azul del oriente;
   · el zócalo de ladrillo beis con la celosía perforada de palmas de puntos y las riostras negras; el alero blanco y los locales de abajo;
   · la cubierta de lámina blanca, la placa del tanque con su antena, la piscina de dos azules y la terraza redondeada con jacuzzi;
   · el parqueadero, las materas con lengua de suegra, los setos con crotos y, detrás, la estructura a medio hacer y el edificio de vidrio azul.
   Estimado: 24 pisos de 2,6 m, los patios de adentro, la fachada del norte, el dibujo exacto de las ventanas, los muebles y las cortinas.
   Los nombres de los locales van en letra corriente, sin logotipos. */
import * as THREE from 'three';
import { clamp } from '../util.js';
import { W } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { cyl, beam, box } from './victoria.js';
import { Obra, Mascara, caja, dentro, dlinea, rnd, suelo } from './bloques.js';
import { lado, Lienzo, PALO, CURSIVA } from './coomnes.js';
import { arbol } from './arboles.js';
import { poner } from './carros.js';

export const SMAR = { ready: false, tri: 0 };
export const SMAR_IDS = new Set([1552131730, 1552131728, 1552131727, 1552131726]);   /* lo que milan.js deja de levantar; el último es la piscina */

/* ───────── ejes del edificio: u metros al oriente por la avenida, v metros hacia adentro ───────── */
const O0 = [5080.9, 5135.4], U = [.9886, -.1506], V = [.1506, .9886];
const L = (u, v) => [O0[0] + u * U[0] + v * V[0], O0[1] + u * U[1] + v * V[1]];
const lu = (x, y) => { const a = x - O0[0], b = y - O0[1]; return [a * U[0] + b * U[1], a * V[0] + b * V[1]]; };
const fr = (a, b) => lado(L(a[0], a[1]), L(b[0], b[1]));
const Z0 = 1434.1, ZS = Z0 + 4.6, ZM0 = Z0 + 5.6, ZM1 = Z0 + 10.9, ZD = Z0 + 11.5, HP = 2.6, NP = 24, ZR = ZD + NP * HP, zk = k => ZD + k * HP;
const zLote = (u, v) => 1433.68 + (u - 25) * .012 + Math.max(0, v) * .026;
/* planta de la torre y del zócalo, antihorarias */
const TO = [[3.5, 3.5], [39.4, 3.5], [39.4, 8.6], [44, 8.6], [44, 12.7], [45, 12.7], [45, 35.3], [34.8, 35.3], [34.8, 23], [28.5, 23], [28.5, 16.5], [22.5, 16.5], [22.5, 23.5], [3.5, 23.5]];
const ZO = [[0, 0], [39.4, 0], [39.4, 8.6], [44, 8.6], [44, 12.7], [46.4, 12.7], [46.4, 41.6], [31, 41.6], [28, 41], [25.6, 39.4], [24.2, 37.2], [23.8, 34.4], [0, 34.4]];
const LOTE = [[-1.5, 2], [46, 2], [68, 1], [68, 66], [-1.5, 66]].map(p => L(...p));

/* ───────── el suelo: el lote y la transversal quedan a la pendiente del IGAC (el relieve traía ahí un lomo de 2 m) ───────── */
export function padSantaMaria() {
  const f = (x, y, z) => { const d = dentro(x, y, LOTE) ? 0 : dlinea(x, y, LOTE, true); if (d > 26) return z; const q = lu(x, y), v = zLote(clamp(q[0], -6, 68), Math.min(q[1], 66)); return clamp(z, v - d * .1, v + d * .1); };
  (W.pads = W.pads || []).push({ x0: 5050, y0: 5118, x1: 5185, y1: 5230, calles: true, top: f, cut: (x, y, z) => { const q = lu(x, y), v = f(x, y, z); return q[0] > 0 && q[0] < 58 && q[1] > 1 && q[1] < 64 ? v - .2 : v; } }); SMAR.pad = true;
}
export function prepSantaMaria() {
  if (!SMAR.pad) return;
  const m = new Mascara(5070, 5120, 5165, 5232, 1); m.poli(LOTE.map(p => p), 0); m.poli([L(-1, -2), L(58, -2), L(58, 96), L(-1, 96)], 0); m.aplica();
  /* el pasillo del parqueadero lo pavimenta este módulo */
  for (const Q of W.ways || []) if (Q.cls === 6) { let a = 0; for (let k = 0; k < Q.length; k += 2) if (Math.hypot(Q[k] - 5140, Q[k + 1] - 5166) < 3) a = 1; if (a) Q.park = 1; }
  /* la piscina del mapa, que quedaría pintada en el suelo: la de verdad está arriba, en la terraza */
  for (let z = 0; z < (W.nz || 0); z++) if (W.zT[z] === 8 && dentro(W.zCx[z], W.zCy[z], LOTE)) W.zN[z] = 0;
  SMAR.ready = true;
}

const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const BLA = C('#efede8'), HUE = C('#cfcdc6'), CRE = C('#d9c8ab'), GRI = C('#8f918d'), GRO = C('#a9abaa'), AZU = C('#2c5f9e'), AZO = C('#1f4675'), NEG = C('#34363a'), PIS = C('#b9b6ad'), HOR = C('#8f8c84'), SOM = C('#8e8b84'), UNO = [1, 1, 1], ROJ = C('#b8322f'), VER = C('#79bf2a');
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

/* ───────── calcas ───────── */
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(1552), LZ = ['#ffd9a0', '#ffe2b4', '#f6cf96', '#e9edf4'], CO = ['rgba(236,233,226,.94)', 'rgba(206,196,176,.93)', 'rgba(140,132,122,.9)', 'rgba(96,112,140,.85)'];
  const vid = (d, x, y, a, b, o) => { o = o || {}; d.grad(x, y, a, b, '#6d7f89', '#252f35'); d.c.save(); d.c.globalAlpha = .18; d.c.fillStyle = '#d3e2ea'; d.c.beginPath(); d.c.moveTo(d.X(x), d.Y(y + b)); d.c.lineTo(d.X(x + a * .6), d.Y(y + b)); d.c.lineTo(d.X(x), d.Y(y + b * .3)); d.c.fill(); d.c.restore();
    if (o.cor) { const w = a * o.cor; d.r(x, y, w, b, CO[o.c || 0]); for (let q = x + .05; q < x + w - .01; q += .09) d.r(q, y, .02, b, 'rgba(60,54,46,.2)'); } if (o.per) d.r(x, y + b * (1 - o.per), a, b * o.per, CO[o.c || 0]);
    if (o.luz) { d.luz(x, y, a, b, o.luz); if (o.cor) d.luz(x, y, a * o.cor, b, '#c39a66'); } };
  /* ventana corrediza de aluminio claro: w ancha (paño blanco), v chica */
  for (const [k, w, h, n] of [['w', 1.9, 1.35, 2], ['v', 1.15, 1.25, 2], ['c', .6, .7, 1]]) for (let j = 0; j < 4; j++) A.add(k + j, w, h, 76, d => { d.rr(0, 0, w, h, '#d5d8d8'); const g = .045, p = (w - g * (n + 1)) / n; for (let q = 0; q < n; q++) vid(d, g + q * (p + g), g, p, h - 2 * g, { cor: j === 1 ? 1 : j === 2 ? (q ? 0 : .8) : 0, per: j === 3 ? .45 : 0, c: (R() * 4) | 0, luz: j === 3 ? LZ[(R() * 3) | 0] : j === 2 && k !== 'c' ? LZ[3 * (R() < .4)] : 0 }); d.r(0, 0, w, .03, '#9b9d9b'); });
  /* puerta-ventana del balcón */
  for (let j = 0; j < 4; j++) A.add('b' + j, 2.8, 2.3, 60, d => { d.rr(0, 0, 2.8, 2.3, '#c9cbc9'); for (let q = 0; q < 3; q++) vid(d, .06 + q * .91, .05, .86, 2.18, { cor: (q + j) % 3 === 0 ? 1 : 0, c: j % 3, luz: j === 3 ? LZ[0] : j === 2 && q ? LZ[1] : 0 }); });
  /* baranda: tubos blancos con huecos */
  A.add('bar', 3, .62, 100, d => { const K = '#f4f3ef'; for (const y of [0, .56]) d.rr(0, y, 3, .055, K); d.rr(0, .3, 3, .03, K); for (let x = 0; x <= 2.96; x += .148) d.rr(x, 0, .034, .6, K); });
  A.add('barn', 3, .62, 100, d => { const K = '#3b3f44'; for (const y of [0, .56]) d.rr(0, y, 3, .05, K); for (let x = 0; x <= 2.96; x += .148) d.rr(x, 0, .03, .6, K); });
  /* escalera de vidrio: un piso de la esquina */
  for (let j = 0; j < 3; j++) A.add('t' + j, 3.2, HP, 76, d => { d.rr(0, 0, 3.2, HP, '#b9bcbb'); for (let i = 0; i < 2; i++) { d.grad(.07 + i * 1.57, .42, 1.5, 2.1, i ? '#64777f' : '#74868f', i ? '#2b373e' : '#36454d'); if (j) d.luz(.07 + i * 1.57, .42, 1.5, 2.1, j === 1 ? '#c9b689' : '#565247'); } d.linea(.1, .6, 1.5, 2.3, 'rgba(210,214,214,.28)', .12); d.linea(1.7, 2.3, 3.1, .6, 'rgba(210,214,214,.22)', .12); d.r(0, .3, 3.2, .1, '#e6e6e2'); });
  /* la celosía: paneles de fibrocemento con perforaciones y palmas hechas de puntos */
  A.add('cel', 32.6, 5.3, 62, d => { d.rr(0, 0, 32.6, 5.3, '#c3c6b8'); for (let k = 0; k < 900; k++) d.r(R() * 32.6, R() * 5.3, .1 + R() * .6, .03 + R() * .5, R() < .5 ? 'rgba(90,96,80,.035)' : 'rgba(245,247,236,.06)'); for (let y = 1.06; y < 5.2; y += 1.06) d.r(0, y, 32.6, .02, 'rgba(70,74,64,.45)'); for (let x = 2.44; x < 32.5; x += 2.44) d.r(x, 0, .02, 5.3, 'rgba(70,74,64,.4)');
    const pt = (x, y, r) => { for (const [k, c] of [[d.c, '#1c1f1e'], [d.e, '#6d6248']]) { k.fillStyle = c; k.beginPath(); k.arc(d.X(x), d.Y(y), r * d.sx, 0, 6.29); k.fill(); } };
    for (let i = 0; i < 260; i++) pt(.3 + R() * 32, .25 + R() * 4.8, .045 + R() * .05);
    /* cada palma: el tronco que se abre abajo y seis hojas en arco; al lado, medio corazón */
    for (let q = 0; q < 6; q++) { const cx = 2.8 + q * 5.45, cy = 3.35 + (q & 1) * .2; for (const s of [-1, 1]) { for (let h = 0; h < 4; h++) { const r = 1 + h * .34; for (let t = 0; t <= 1; t += .085 / r) pt(cx + s * r * (1 - Math.cos(t * 2.1)) * .95, cy + Math.sin(t * 2.5) * (1.25 - h * .16) - t * h * .28, .034); } for (let t = 0; t < 1; t += .045) pt(cx + s * (.12 + t * t * .55), cy - t * 3.1, .034); for (let t = 0; t < 1; t += .035) pt(cx + s * 2.2 * Math.sin(t * 2.75), cy - 3.1 + t * 3.3, .03); } } });
  /* — los locales — */
  const estante = (d, x, y, a, b, K, lz) => { d.grad(x, y, a, b, '#6b7576', '#2c3234'); d.luz(x, y, a, b, lz || '#756b52'); d.r(x, y + b - .5, a, .5, '#4a5150'); d.luz(x, y + b - .5, a, .5, '#5a523f');
    for (let j = .12; j < b - 1.05; j += .36) { for (let q = x + .03; q < x + a - .12;) { const w = .07 + R() * .2, h = .1 + R() * .17, c = K[(R() * K.length) | 0], n = 1 + ((R() * 4) | 0); for (let i = 0; i < n && q < x + a - w; i++, q += w + .012) { d.r(q, y + j, w, h, c); d.luz(q, y + j, w, h, c); d.r(q + w * .2, y + j + h * .3, w * .6, h * .3, 'rgba(250,248,240,.55)'); } q += R() * .16; } d.r(x, y + j - .03, a, .03, '#c4c7c4'); d.luz(x, y + j - .03, a, .03, '#a8a08a'); }
    for (const c of [d.c, d.e]) { c.save(); c.globalAlpha = c === d.c ? .5 : .34; c.fillStyle = '#263138'; c.fillRect(d.X(x), d.Y(y + b), a * d.sx, d.Y(y) - d.Y(y + b)); c.restore(); } d.c.save(); d.c.globalAlpha = .13; d.c.fillStyle = '#e2edf2'; d.c.beginPath(); d.c.moveTo(d.X(x), d.Y(y + b)); d.c.lineTo(d.X(x + a * .55), d.Y(y + b)); d.c.lineTo(d.X(x), d.Y(y + b * .2)); d.c.fill(); d.c.restore();
    for (let q = x + .2; q < x + a - .5; q += .8) { d.r(q, y + b - .3, .5, .05, '#f3f5f2'); d.luz(q, y + b - .3, .5, .05, '#ffffff'); } };
  const S1 = ['#c8443c', '#e2b53a', '#4a7fb8', '#e9e6de', '#58925a', '#d98236'], perfil = (d, x, y, a, b) => { for (const q of [x, x + a - .06]) d.rr(q, y, .06, b, '#aab0b2'); for (const q of [y, y + b - .06]) d.rr(x, q, a, .06, '#aab0b2'); };
  A.add('vit', 3.2, 3.1, 76, d => { estante(d, 0, 0, 3.2, 3.1, S1); perfil(d, 0, 0, 1.6, 3.1); perfil(d, 1.6, 0, 1.6, 3.1); d.rr(.5, 1.2, .8, 1.1, '#f2efe8'); d.r(.58, 1.75, .64, .45, '#c23a34'); });
  A.add('vit2', 3.2, 3.1, 76, d => { d.grad(0, 0, 3.2, 3.1, '#5d6d75', '#22292d'); d.luz(0, 0, 3.2, 3.1, '#a58f64'); for (let q = 0; q < 3; q++) { d.r(.25 + q, .1, .7, .7, '#3a2f28'); d.r(.35 + q, 2.2, .3, .3, '#e8c27a'); d.luz(.35 + q, 2.2, .3, .3, '#ffe2a6'); } perfil(d, 0, 0, 1.06, 3.1); perfil(d, 1.06, 0, 1.06, 3.1); perfil(d, 2.12, 0, 1.08, 3.1); });
  A.add('pue', 2.2, 3.1, 80, d => { estante(d, 0, 0, 2.2, 3.1, S1, '#8a7f64'); perfil(d, 0, 0, 1.1, 2.3); perfil(d, 1.1, 0, 1.1, 2.3); perfil(d, 0, 2.3, 2.2, .8); for (const x of [.55, 1.65]) { for (const k of [d.c, d.e]) { k.fillStyle = k === d.c ? '#8cc63f' : '#58802a'; k.beginPath(); k.arc(d.X(x), d.Y(1.55), .3 * d.sx, 0, 6.29); k.fill(); } d.r(x - .42, .95, .84, .14, '#c23a34'); } });
  A.add('lob', 3.2, 4.3, 70, d => { d.grad(0, 0, 3.2, 4.3, '#7a8b93', '#20282c'); d.luz(0, 0, 3.2, 4.3, '#d6bd8c'); d.r(.4, 0, 2.4, 1, '#4b4038'); d.luz(.4, 0, 2.4, 1, '#7a6248'); perfil(d, 0, 0, 1.6, 4.3); perfil(d, 1.6, 0, 1.6, 4.3); d.rr(0, 2.6, 3.2, .1, '#dcdedb'); for (const x of [1.42, 1.72]) d.rr(x, 1, .05, .8, '#e6e6e2'); });
  A.add('cor', 3.4, 3.3, 60, d => { d.rr(0, 0, 3.4, 3.3, '#bdb6a6'); for (let y = 0; y < 3.3; y += .11) { d.r(0, y, 3.4, .03, 'rgba(70,64,54,.35)'); d.r(0, y + .05, 3.4, .03, 'rgba(255,255,255,.2)'); } d.rr(0, 3.1, 3.4, .2, '#8d887c'); });
  const rot = (k, w, h, f, t, col, fam, est, al, sub) => A.add(k, w, h, 90, d => { d.r(0, 0, w, h, f); d.luz(0, 0, w, h, '#' + f.slice(1).match(/../g).map(q => Math.round(parseInt(q, 16) * .5).toString(16).padStart(2, '0')).join('')); for (const c of [d.c, d.e]) { const q = d.c; d.c = c; d.texto(t, w / 2, sub ? h * .42 : h * .3, al, col, est, fam); if (sub) d.texto(sub, w / 2, h * .14, h * .15, col, '600', PALO); d.c = q; } });
  rot('r1', 4.2, 1, '#1f3f8f', 'MICRO DROGAS', '#f3a63b', PALO, 'italic 900', .46); rot('r2', 3.4, 1.25, '#f1efea', 'DI BONO', '#4d4a48', PALO, '400', .46, 'café · pan · postres'); rot('r3', 5.6, 1.05, '#7cc22c', 'Dido', '#b3202c', CURSIVA, '700', .66, 'Veterinaria'); rot('r5', 5.2, .7, '#efede8', 'SANTA MARÍA DE MILÁN', '#3d4247', PALO, '700', .34); rot('r6', 3.6, .8, '#2b2d30', 'MORET', '#e9e4da', PALO, '700', .46);
  A.add('r4', 1.25, 1.6, 100, d => { d.rr(0, 0, 1.25, 1.6, '#c4242b'); d.luz(0, 0, 1.25, 1.6, '#a81f25'); d.r(.05, 0, 1.15, .2, '#f4f1ea'); for (const c of [d.c, d.e]) { const q = d.c; d.c = c; d.texto('Tiendas', .62, 1.33, .19, '#ffffff', '700', PALO); d.texto('D1', .62, .5, .82, '#ffffff', '900', PALO); d.texto('de todos', .62, .05, .15, '#1f3f8f', '700', PALO); d.c = q; } });
  /* vidrio azul del vecino del norte, piso de la terraza, malla de obra */
  for (let j = 0; j < 2; j++) A.add('az' + j, 3.2, 3.2, 60, d => { d.grad(0, 0, 3.2, 3.2, '#7d9dc0', '#33506f'); for (let q = 0; q < 6; q++) { d.c.globalAlpha = .13; d.r(R() * 2.4, R() * 2.6, .4 + R() * 1.4, .2 + R() * .5, '#e6eef6'); d.c.globalAlpha = 1; } d.luz(0, 0, 3.2, 3.2, j ? '#8d8a78' : '#23282d'); for (const x of [0, 1.58, 3.16]) d.rr(x, 0, .04, 3.2, '#35465a'); d.rr(0, 0, 3.2, .05, '#35465a'); });
  A.add('mal', 3, 2, 50, d => { d.rr(0, 0, 3, 2, '#2f8f74'); for (let q = 0; q < 160; q++) d.r(R() * 3, R() * 2, .02, .1 + R() * .7, R() < .5 ? 'rgba(255,255,255,.08)' : 'rgba(0,40,30,.14)'); });
  A.add('valla', 5, 2.5, 60, d => { d.rr(0, 0, 5, 2.5, '#5a4a44'); d.r(0, 0, 2.2, 2.5, '#e6dfd4'); d.c.fillStyle = '#4b3b36'; d.c.beginPath(); d.c.arc(d.X(1.1), d.Y(1.4), .7 * d.sx, 0, 6.29); d.c.fill(); d.texto('MORET', 3.6, 1.25, .5, '#f1ece2', '700', PALO); d.texto('Restaurantes · Parqueadero', 3.6, .75, .2, '#f1ece2', '500', PALO); });
  A.add('foco', .4, .4, 60, d => { d.r(0, 0, .4, .4, '#f3efe4'); d.luz(0, 0, .4, .4, '#ffe6b8'); });
  A.add('ray', .12, 5, 30, d => d.rr(0, 0, .12, 5, '#e9e7e0'));
  return A;
}

/* ───────── geometría: s a lo largo de la cara, e hacia afuera ───────── */
const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; }, uz = z => (z - ZD) / HP;
const pano = (B, F, s0, s1, e, z0, z1, c) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / HP, uz(z0), s1 / HP, uz(z0), s1 / HP, uz(z1), s0 / HP, uz(z1)], c);
const plano = (B, F, s0, s1, e0, e1, z, c) => B.quad(P3(F, s0, e1, z), P3(F, s1, e1, z), P3(F, s1, e0, z), P3(F, s0, e0, z), [s0 / 3, e1 / 3, s1 / 3, e1 / 3, s1 / 3, e0 / 3, s0 / 3, e0 / 3], c);
const canto = (B, F, s, ea, eb, z0, z1, c) => B.quad(P3(F, s, ea, z0), P3(F, s, eb, z0), P3(F, s, eb, z1), P3(F, s, ea, z1), [ea / HP, uz(z0), eb / HP, uz(z0), eb / HP, uz(z1), ea / HP, uz(z1)], c);
const caj = (B, F, s0, s1, e0, e1, z0, z1, c) => { pano(B, F, s0, s1, e1, z0, z1, c); canto(B, F, s0, e0, e1, z0, z1, c); canto(B, F, s1, e1, e0, z0, z1, c); plano(B, F, s0, s1, e0, e1, z1, c); plano(B, F, s1, s0, e0, e1, z0, c); };
const pon = (B, A, F, k, s0, s1, z0, z1, e) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), A.uv(k));

export function buildSantaMaria() {
  if (!SMAR.ready) return; const O = new Obra('santa-maria-milan'), A = calcas(), cal = A.mat(.95), D = O.buf(cal, false, 1), R = rnd(2526), DS = THREE.DoubleSide;
  TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  /* estuco: una vuelta es un piso, con su dilatación y chorreados suaves. Ladrillo beis: 34 hiladas por vuelta */
  const est = new THREE.MeshStandardMaterial({ side: DS, vertexColors: true, roughness: .93, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#faf9f6'; c.fillRect(0, 0, w, h); const r = rnd(77); for (let k = 0; k < 380; k++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.014)' : 'rgba(255,255,255,.05)'; c.fillRect(r() * w, r() * h, 2 + r() * 10, 3 + r() * 40); } for (let k = 0; k < 12; k++) { const x = r() * w, g = c.createLinearGradient(0, 4, 0, 90 + r() * 90); g.addColorStop(0, 'rgba(70,62,50,.075)'); g.addColorStop(1, 'rgba(70,62,50,0)'); c.fillStyle = g; c.fillRect(x, 4, 2 + r() * 6, 180); } c.fillStyle = 'rgba(60,58,54,.26)'; c.fillRect(0, h - 3, w, 2); })) });
  const lad = new THREE.MeshStandardMaterial({ side: DS, vertexColors: true, roughness: .95, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#a39781'; c.fillRect(0, 0, w, h); const r = rnd(31), K = ['#c4ac8b', '#bca382', '#cdb797', '#b59b7b', '#c9b08e', '#bfa88a'], n = 34, m = 10; for (let j = 0; j < n; j++) for (let i = -1; i < m; i++) { c.fillStyle = K[(r() * 6) | 0]; c.fillRect((i + (j & 1) * .5) * w / m + 1, j * h / n + 1.5, w / m - 2, h / n - 3); } })) });
  const osc = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: .55, metalness: .35 }), piso = new THREE.MeshStandardMaterial({ roughness: .96, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6d6c69'; c.fillRect(0, 0, w, h); const r = rnd(5); for (let k = 0; k < 5200; k++) { c.fillStyle = r() < .5 ? 'rgba(20,20,20,.12)' : 'rgba(225,222,212,.08)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(30,28,26,.07)'; c.beginPath(); c.arc(r() * w, r() * h, 8 + r() * 26, 0, 6.29); c.fill(); } })) });
  const mos = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, map: rep(tex(256, 256, (c, w, h) => { const r = rnd(12), K = ['#e9e6df', '#e1ded6', '#efece6', '#c9c6c0', '#a5a4a2']; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { c.fillStyle = K[r() < .72 ? (r() * 3) | 0 : 3 + ((r() * 2) | 0)]; c.fillRect(i * 32 + .7, j * 32 + .7, 30.6, 30.6); } })) });
  const B = O.buf(est), Q = O.buf(lad), M = O.M, dk = () => (R() < .24 ? 3 : (R() * 3) | 0);

  /* muro con vanos. cs: columnas [centro, ancho, alféizar, alto, tipo, fondo, k0, k1] */
  const paño = (F, a, b, e, z0, z1, col, cs) => { let s = a; for (const [c, w, al, h, t, f, k0, k1] of (cs || []).slice().sort((p, q) => p[0] - q[0])) { const s0 = c - w / 2, s1 = c + w / 2; pano(B, F, s, s0, e, z0, z1, col); let z = z0;
      for (let k = k0; k <= k1; k++) { const p = zk(k) + al, q = p + h, hon = f > .6; if (p > z + .001) pano(B, F, s0, s1, e, z, p, col); const ci = hon ? SOM : HUE; pon(D, A, F, t + dk(), hon ? s0 + .12 : s0, hon ? s1 - .12 : s1, p, hon ? p + 2.25 : q, e - f + .01); if (hon) pano(B, F, s0, s1, e - f, p, q, HUE); canto(B, F, s0, e, e - f, p, q, ci); canto(B, F, s1, e - f, e, p, q, ci); plano(B, F, s1, s0, e - f, e, q, SOM); plano(B, F, s0, s1, e - f, e, p, hon ? PIS : HUE);
        if (hon) { caj(B, F, s0, s1, e - .1, e, p, p + .4, BLA); pon(D, A, F, 'bar', s0, s1, p + .4, p + 1, e - .03); } else caj(B, F, s0 - .05, s1 + .05, e, e + .05, p - .08, p, HUE); z = q; }
      if (z < z1) pano(B, F, s0, s1, e, z, z1, col); s = s1; } pano(B, F, s, b, e, z0, z1, col); };
  /* la cara entera: tramos [a, b, e, color, columnas], con el canto donde cambia el resalto */
  const cara = (F, z0, z1, T) => { let p = null; for (const [a, b, e, col, cs] of T) { if (p !== null && Math.abs(p - e) > .001) canto(B, F, a, Math.min(p, e), Math.max(p, e), z0, z1, col); paño(F, a, b, e, z0, z1, col, cs); if (e > 0 || p > 0) plano(B, F, a, b, 0, Math.max(e, .01), z1, HUE); p = e; } if (T[0][2] > 0) canto(B, F, T[0][0], 0, T[0][2], z0, z1, T[0][3]); if (p > 0) canto(B, F, T[T.length - 1][1], 0, p, z0, z1, T[T.length - 1][3]); };
  /* balcón volado del piso k. punta: cuánto más sale el extremo izquierdo */
  const balcon = (F, s0, s1, e, p, k, col, punta) => { const z = zk(k), pt = punta || 0, a = e + p + pt, b = e + p, G = (ea, eb, z0, z1, c) => B.quad(P3(F, s0, ea, z0), P3(F, s1, eb, z0), P3(F, s1, eb, z1), P3(F, s0, ea, z1), [0, 0, 1, 0, 1, .2, 0, .2], c);
    G(a, b, z - .24, z + .42, col); G(a - .1, b - .1, z, z + .42, col); B.quad(P3(F, s0, a, z + .42), P3(F, s1, b, z + .42), P3(F, s1, b - .1, z + .42), P3(F, s0, a - .1, z + .42), null, col); for (const [s, q] of [[s0, a], [s1, b]]) canto(B, F, s, e, q, z - .24, z + .42, col);
    B.quad(P3(F, s0, a, z - .24), P3(F, s0, e, z - .24), P3(F, s1, e, z - .24), P3(F, s1, b, z - .24), null, col === AZU ? AZO : HUE); B.quad(P3(F, s0, a - .1, z + .01), P3(F, s1, b - .1, z + .01), P3(F, s1, e, z + .01), P3(F, s0, e, z + .01), null, PIS);
    D.quad(P3(F, s0, a - .04, z + .42), P3(F, s1, b - .04, z + .42), P3(F, s1, b - .04, z + 1.02), P3(F, s0, a - .04, z + 1.02), A.uv('bar')); const u = A.uv('bar'), m = (u[2] - u[0]) * .45; for (const [s, q] of [[s0 + .04, a], [s1 - .04, b]]) D.quad(P3(F, s, e, z + .42), P3(F, s, q, z + .42), P3(F, s, q, z + 1.02), P3(F, s, e, z + 1.02), [u[0], u[1], u[0] + m, u[1], u[0] + m, u[5], u[0], u[5]]);
    pon(D, A, F, 'b' + dk(), s0 + .15, s1 - .15, z + .02, z + 2.3, e + .03); };
  /* cajón azul que abraza dos balcones */
  const cajon = (F, s0, s1, e, p, k) => { const z0 = zk(k) - .3, z1 = zk(k + 2) - .3, q = e + p + .12; for (const s of [s0 - .14, s1]) caj(B, F, s, s + .14, e, q, z0, z1, AZU); caj(B, F, s0 - .14, s1 + .14, e, q, z1 - .02, z1 + .14, AZU); caj(B, F, s0 - .14, s1 + .14, e, q, z0 - .02, z0 + .1, AZU); pano(B, F, s0, s1, e + .02, z0, z1, AZO); };
  const columna = (F, s0, s1, e, p, k0, azules, punta) => { const az = new Set(); for (const k of azules) { if (k + 1 < NP + 1) cajon(F, s0, s1, e, p, k); az.add(k); az.add(k + 1); } for (let k = k0; k < NP; k++) balcon(F, s0, s1, e, p, k, az.has(k) ? AZU : BLA, punta); };
  const T1 = NP - 1, vn = (s, k0) => [s, 1.15, 1, 1.25, 'v', .14, k0 || 0, T1], wn = s => [s, 1.9, .9, 1.35, 'w', .14, 0, T1], hu = (s, w) => [s, w, .02, 2.4, 'b', 1.25, 0, T1], ch = s => [s, .6, 1.45, .7, 'c', .12, 0, T1];

  /* ── 1. la torre ── */
  const ZP = ZR + .9;
  { const F = fr(TO[0], TO[1]);                                /* la fachada de la avenida */
    cara(F, ZD, ZP, [[0, 2.4, 0, CRE], [2.4, 11.3, .6, BLA, [vn(3.5), hu(6.5, 2.4), wn(9.3)]], [11.3, 12.7, 0, CRE], [12.7, 20.7, 0, BLA, [vn(14), vn(15.6)]], [20.7, 24.6, 0, BLA, [ch(24.15)]], [24.6, 25, .7, BLA], [25, 34.5, .1, GRI, [vn(27), vn(28.9)]], [34.5, 35.9, .7, CRE]]);
    columna(F, 17.1, 20.3, 0, 1.2, 1, [2, 9, 16]); columna(F, 20.9, 23.7, 0, 1.7, 0, [5, 12, 19]); columna(F, 30.5, 34.4, .1, 1.05, 0, [], .75); caj(B, F, 0, F.L, -.1, .75, ZP - .12, ZP + .12, HUE);
    /* el testero que se ve por encima de la placa del tanque */
    const E = fr(TO[1], TO[2]); cara(E, Z0 - 1.5, ZP, [[0, E.L, 0, CRE]]); canto(B, E, 0, -.4, .02, Z0 + 5, ZP, CRE); }
  { const F = fr(TO[2], TO[3]), a = .25, b = 3.45, zl = Z0 + 4.45;   /* la escalera de vidrio de la esquina */
    pano(B, F, 0, a, 0, Z0 - 1.5, ZR + 1.6, GRO); pano(B, F, b, F.L, 0, Z0 - 1.5, ZR + 1.6, GRO); pano(B, F, a, b, 0, Z0 - 1.5, Z0 + .1, GRO); pon(D, A, F, 'lob', a, b, Z0 + .1, zl, -.12); let k = 0, z = zl; const n = Math.round((ZR - .3 - zl) / HP), h = (ZR - .3 - zl) / n; for (; k < n; k++, z += h) { pon(D, A, F, 't' + (k % 3 === 1 ? 1 : k % 3 ? 2 : 0), a, b, z, z + h, -.12); caj(B, F, a, b, -.12, .04, z + .28, z + .4, BLA); }
    pano(B, F, a, b, 0, ZR - .3, ZR + 1.6, GRO); caj(B, F, (a + b) / 2 - .05, (a + b) / 2 + .05, -.12, .05, Z0 + 2.7, ZR - .3, HUE); for (const s of [a, b]) canto(B, F, s, -.14, .02, Z0, ZR, HUE);
    const G2 = fr(TO[3], TO[4]); cara(G2, Z0 - 1.5, ZR + 1.6, [[0, G2.L, 0, GRO, [[2.6, .6, 1.2, .8, 'c', .12, 0, T1]]]]); for (let q = -3; q < NP; q++) caj(B, G2, 1.5, G2.L, 0, .75, zk(q) - .1, zk(q) + .06, BLA);   /* las repisas de los aires */
    caj(B, F, .1, 4.5, 0, 1.6, zl - .06, zl + .14, BLA); pon(D, A, F, 'r5', .3, 3.4, zl + .2, zl + .62, .06); }
  { const S = fr(TO[4], TO[5]); cara(S, ZD - .6, ZP, [[0, S.L, 0, AZU]]); const F = fr(TO[5], TO[6]);   /* el ala del oriente con su marco azul */
    cara(F, ZD, ZP, [[0, 1.3, .35, AZU], [1.3, 9.7, 0, BLA, [vn(3.5), vn(5)]], [9.7, 11.9, .8, GRO], [11.9, 19.6, 0, BLA, [wn(13.8), hu(16.7, 1.9), vn(18.9)]], [19.6, F.L, .2, CRE]]);
    columna(F, 6.3, 9.5, 0, 1.2, 1, [3, 7, 11, 15, 19]); caj(B, F, 0, 9.9, 0, 1.4, zk(1) - .55, zk(1) - .24, AZU); caj(B, F, 0, 9.6, 0, .5, ZP - .5, ZP + .14, AZU);
    const N = fr(TO[6], TO[7]); cara(N, ZD, ZP, [[0, 3, .15, CRE], [3, 7.4, 0, BLA, [vn(5.4)]], [7.4, N.L, 0, BLA, [ch(8.8)]]]);
    const I = fr(TO[7], TO[8]); cara(I, ZD, ZP, [[0, 1.4, .1, CRE], [1.4, I.L, 0, BLA, [vn(3), hu(5.8, 2.2), vn(8.4), vn(10.4)]]]); }
  { const c = (i, T) => cara(fr(TO[i], TO[i + 1]), ZD, ZP, T);     /* los patios de atrás y el poniente */
    c(8, [[0, 6.3, 0, BLA, [vn(1.6), hu(4.2, 2.2)]]]); c(9, [[0, 6.5, 0, GRO, [vn(3.2)]]]); c(10, [[0, 6, 0, GRI, [ch(1.6), ch(4.4)]]]); c(11, [[0, 7, 0, BLA, [vn(2.2), vn(4.8)]]]);
    const N = fr(TO[12], TO[13]); cara(N, ZD, ZP, [[0, 1.2, .3, CRE], [1.2, 9, .3, BLA, [wn(2.9), hu(5.6, 2.4), vn(7.9)]], [9, 10, 0, GRI], [10, 17.8, .3, BLA, [vn(11.1), hu(13.4, 2.4), wn(16.1)]], [17.8, 19, .3, CRE]]);
    const P = fr(TO[13], TO[0]); cara(P, ZD, ZP, [[0, 2, .12, CRE], [2, 17.4, 0, BLA, [ch(4.4), vn(6.2), vn(10.6), vn(15.4)]], [17.4, P.L, .12, CRE]]); }

  /* ── 2. la cubierta: tres fajas de lámina blanca, las limahoyas grises y la placa del tanque ── */
  { const q = (P, z, m, t, c) => { const X = P.map(p => L(...p)); O.tapa(X, null, z, m, t, caja(X), c); }, met = O.T.met, gris = O.T.gris;
    q([[3.6, 3.6], [39.3, 3.6], [39.3, 10.9], [3.6, 10.9]], ZR + .45, met, 2.4); q([[3.6, 15.8], [22.4, 15.8], [22.4, 23.4], [3.6, 23.4]], ZR + .45, met, 2.4); q([[34.9, 14], [44.9, 14], [44.9, 35.2], [34.9, 35.2]], ZR + .45, met, 2.4); q([[3.6, 10.9], [9, 10.9], [9, 15.8], [3.6, 15.8]], ZR + .45, met, 2.4);
    q([[9, 10.9], [32, 10.9], [32, 15.8], [28.5, 15.8], [28.5, 22.9], [34.8, 22.9], [34.8, 14], [32, 14], [32, 15.8], [22.5, 15.8], [9, 15.8]].slice(0, 3).concat([[9, 15.8]]), ZR + .2, gris, 3); q([[22.5, 15.8], [34.8, 15.8], [34.8, 22.9], [28.6, 22.9], [28.6, 16.6], [22.5, 16.6]], ZR + .2, gris, 3); q([[32, 8.7], [44, 8.7], [44, 14], [32, 14]], ZR - .1, O.T.losa, 8);
    const an = (a, b, z, c) => { const F = fr(a, b); pano(B, F, 0, F.L, 0, z - .8, z + .35, c || HUE); }; an([39.4, 10.9], [3.6, 10.9], ZR + .3); an([22.4, 15.8], [9, 15.8], ZR + .3); an([34.9, 35], [34.9, 14], ZR + .3); an([44, 14], [32, 14], ZR + .3); an([32, 14], [32, 10.9], ZR + .3);
    for (const [a, b] of [[[3.6, 7.2], [39.3, 7.2]], [[3.6, 19.8], [22.4, 19.8]], [[39.9, 14], [39.9, 35.2]]]) { const F = fr(a, b); caj(B, F, 0, F.L, -.18, .18, ZR + .46, ZR + .56, C('#dedfdd')); }
    for (const [i, j] of [[0, 1], [5, 6], [6, 7], [7, 8], [12, 13], [13, 0]]) { const F = fr(TO[j], TO[i]); pano(B, F, 0, F.L, .16, ZR, ZP, HUE); const H = fr(TO[i], TO[j]); plano(B, H, 0, H.L, -.16, .04, ZP + .005, HUE); }
    for (const [i, j] of [[2, 3], [3, 4]]) { const F = fr(TO[j], TO[i]); pano(B, F, 0, F.L, .16, ZR - .1, ZR + 1.6, HUE); }
    for (const [u, v] of [[8, 5.6], [12.5, 6], [17, 8.8], [24, 9], [30, 8.6], [8, 18], [11, 18.4], [16, 21.6], [38, 19], [42, 24], [38, 30]]) { const p = L(u, v); cyl(O.parts, p, ZR + .4, .09, .09, .55, osc, 6, false); cyl(O.parts, p, ZR + .95, .17, .17, .08, osc, 8, false); }
    const t = L(38.4, 11.2); cyl(O.parts, t, ZR - .1, 1.25, 1.1, 2.3, osc, 18); box(O.parts, L(34.2, 11.4), ZR - .1, 3.4, 3.8, 2.7, U, M.blanco); box(O.parts, L(34.2, 11.4), ZR + 2.6, 3.8, 4.2, .16, U, M.hormigon);
    /* la antena: tres montantes, travesaños en zigzag y la luz roja */
    const m = L(41.4, 10.6), H = 13, w = .28, pt = (i, h) => { const a = i * 2.094; return [m[0] + Math.cos(a) * w, m[1] + Math.sin(a) * w, ZR - .1 + h]; }; for (let i = 0; i < 3; i++) { beam(O.parts, pt(i, 0), pt(i, H), .06, .06, M.blanco, false); for (let h = 0; h < H - .5; h += 1) beam(O.parts, pt(i, h), pt(i + 1, h + 1), .035, .035, M.blanco, false); }
    const lz = new THREE.Mesh(new THREE.SphereGeometry(.24, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 1.6 })); lz.position.set(m[0], ZR + H + .15, -m[1]); lz.updateMatrix(); lz.matrixAutoUpdate = false; O.parts.add(lz); }

  /* ── 3. el zócalo ── */
  const celosia = (F, a, b, X) => { const u = A.uv('cel'), f = clamp((b - a) / 32.6, 0, 1), u1 = u[0] + (u[2] - u[0]) * f, e = -.16; D.quad(P3(F, a, e, ZM0), P3(F, b, e, ZM0), P3(F, b, e, ZM1), P3(F, a, e, ZM1), [u[0], u[1], u1, u[1], u1, u[5], u[0], u[5]]); canto(Q, F, a, e, 0, ZM0, ZM1, UNO); canto(Q, F, b, 0, e, ZM0, ZM1, UNO); plano(Q, F, a, b, e, 0, ZM0, UNO); plano(Q, F, b, a, e, 0, ZM1, UNO);
    const bz = t => ZM0 + (ZM1 - ZM0) * t; for (const [s0, t0, s1, t1] of X) beam(O.parts, P3(F, s0, -.02, bz(t0)), P3(F, s1, -.02, bz(t1)), .16, .3, osc); };
  /* antepecho de ladrillo que sube y baja en trapecios */
  const pretil = (F, X) => { for (let k = 1; k < X.length; k++) { const [a, za] = X[k - 1], [b, zb] = X[k]; for (const e of [0, -.28]) Q.quad(P3(F, a, e, ZM1), P3(F, b, e, ZM1), P3(F, b, e, Z0 + zb), P3(F, a, e, Z0 + za), [a / HP, uz(ZM1), b / HP, uz(ZM1), b / HP, uz(Z0 + zb), a / HP, uz(Z0 + za)], UNO); B.quad(P3(F, a, .05, Z0 + za), P3(F, b, .05, Z0 + zb), P3(F, b, -.33, Z0 + zb), P3(F, a, -.33, Z0 + za), null, HUE); }
    for (let k = 1; k < X.length; k++) { const [a, za] = X[k - 1], [b, zb] = X[k]; if (Math.min(za, zb) > 12.6) continue; const n = Math.max(1, Math.round((b - a) / 3)); for (let q = 0; q < n; q++) { const s0 = a + (b - a) * q / n, s1 = a + (b - a) * (q + 1) / n; pon(D, A, F, 'barn', s0, s1, Z0 + 12.35, Z0 + 12.95, -.2); } } };
  const FS = fr(ZO[0], ZO[1]), FO = fr(ZO[5], ZO[6]);
  { const F = FS, a = .9, b = 33.5, Lz = F.L; pano(Q, F, 0, Lz, 0, ZS, ZM0, UNO); pano(Q, F, 0, a, 0, ZM0, ZM1, UNO); pano(Q, F, b, Lz, 0, ZM0, ZM1, UNO);
    celosia(F, a, b, [[5, 0, 12.6, 1], [1, .55, 4.4, 1], [7.8, 1, 16, 0], [15.6, 0, 20.1, 1], [18.2, 1, 27.2, 0], [21.1, 0, 33, 1], [29.5, 1, 32, .5]]);
    pretil(F, [[0, 12.7], [5, 12.7], [6.2, 12.2], [11, 12.2], [12.2, 12.65], [16.4, 12.65], [17.6, 12.2], [22, 12.2], [23.2, 12.7], [28, 12.7], [29.2, 12.2], [32, 12.2], [34, 13.1], [36.8, 13.1], [Lz, 12.6]]);
    /* el alero blanco y su cielo raso con luces */
    caj(B, F, -.1, 34.4, -.05, .65, ZS - .4, ZS, BLA); plano(B, F, 34.4, 0, -1.6, .65, ZS - .4, C('#dcd9d1')); for (let s = 1.6; s < 34; s += 2.2) D.quad(P3(F, s + .2, -.7, ZS - .42), P3(F, s - .2, -.7, ZS - .42), P3(F, s - .2, -.3, ZS - .42), P3(F, s + .2, -.3, ZS - .42), A.uv('foco'));
    pano(Q, F, 34.4, Lz, 0, Z0 - 1.5, ZS, UNO); canto(Q, F, 34.4, -1.6, 0, Z0 - 1.5, ZS, UNO);
    { const E = fr(ZO[1], [39.4, 3.5]); pano(Q, E, 0, E.L, .01, Z0 - 1.5, Z0 + 12.6, UNO); }
    /* los locales, 1,6 m adentro: droguería, café, supermercado, vidriera y veterinaria */
    const e = -1.6, zt = Z0 + 3.1, za = ZS - .4; pano(B, F, 0, 34.4, e, Z0 - 1.5, za, C('#cfccc4')); canto(Q, F, 0, e, 0, Z0 - 1.5, ZS, UNO); caj(B, F, -.1, 34.5, e, .55, Z0 - 1.5, Z0, PIS);
    const pil = s => caj(Q, F, s, s + .85, e, e + .75, Z0, za, UNO), V1 = (k, a, b) => pon(D, A, F, k, a, b, Z0 + .02, zt, e + .03);
    pil(.15); V1('vit2', 1.1, 3.7); pil(3.8); V1('vit', 4.8, 7.6); V1('pue', 7.6, 9.4); caj(B, F, 4.75, 9.45, e, e + .25, zt, za, C('#1f3f8f')); pon(D, A, F, 'r1', 4.9, 9.3, zt + .06, za - .06, e + .28);
    pil(9.6); V1('vit2', 10.6, 14); caj(B, F, 10.5, 14.1, e, e + .3, zt - .1, za, C('#f1efea')); pon(D, A, F, 'r2', 10.7, 13.9, zt - .02, za - .03, e + .33);
    caj(B, F, 14.3, 15.3, e, e + .9, Z0, za, ROJ); caj(B, F, 26.3, 27.3, e, e + .9, Z0, za, ROJ); caj(B, F, 15.3, 26.3, e, e + .9, zt, za, ROJ); V1('vit', 15.4, 18.2); caj(Q, F, 18.2, 18.9, e, e + .3, Z0, zt, UNO); V1('vit', 18.9, 21); V1('pue', 21, 23.2); caj(Q, F, 23.2, 23.8, e, e + .3, Z0, zt, UNO); V1('vit', 23.8, 26.2); pon(D, A, F, 'r4', 20.2, 21.4, Z0 + 2.62, za - .02, e + .96); 
    V1('vit2', 27.4, 29.9); caj(B, F, 27.3, 30, e, e + .1, zt, za, VER); pil(29.9); caj(B, F, 30.8, 34.4, e, e + .35, zt, za, VER); pon(D, A, F, 'r3', 30.9, 34.3, zt + .05, za - .04, e + .38); caj(B, F, 30.8, 31.2, e, e + .35, Z0, zt, VER); caj(B, F, 34, 34.4, e, e + .35, Z0, zt, VER); V1('vit', 31.2, 32.6); V1('pue', 32.6, 34);
    /* mesas del café con sombrilla */
    const tela = new THREE.MeshStandardMaterial({ color: 0xc9a9a4, roughness: .9, side: DS }); for (const s of [11.2, 13.1]) { const p = F.pt(s, -.25); cyl(O.parts, p, Z0, .03, .03, 2.3, osc, 6, false); cyl(O.parts, p, Z0 + .7, .42, .42, .04, M.blanco, 14); const m = new THREE.Mesh(new THREE.ConeGeometry(.95, .4, 8, 1, true), tela); m.position.set(p[0], Z0 + 2.35, -p[1]); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); for (const g of [-.62, .62]) { box(O.parts, F.pt(s + g, -.25), Z0 + .42, .4, .4, .05, U, osc, false); box(O.parts, F.pt(s + g * 1.3, -.25), Z0 + .42, .05, .4, .45, U, osc, false); for (const h of [-.16, .16]) cyl(O.parts, F.pt(s + g + h, -.25), Z0, .02, .02, .44, osc, 5, false); } } }
  { const F = FO, a = 1.6, b = 27, Lz = F.L; pano(Q, F, 0, Lz, 0, ZS, ZM0, UNO); pano(Q, F, 0, a, 0, ZM0, ZM1, UNO); pano(Q, F, b, Lz, 0, ZM0, ZM1, UNO); celosia(F, a, b, [[1.7, .5, 6, 1], [2.4, 1, 7.6, 0], [6.2, 0, 11, 1], [9.4, 1, 19, 0], [13, 0, 25, 1], [21.6, 1, 26.6, .4]]);
    pretil(F, [[0, 12.2], [5, 12.2], [6.4, 12.7], [11.5, 12.7], [12.7, 12.2], [17, 12.2], [18.4, 12.7], [24, 12.7], [25.4, 12.4], [Lz, 12.4]]); const S = fr(ZO[4], ZO[5]); pano(Q, S, 0, S.L, 0, Z0 - 1.5, Z0 + 12.2, UNO);
    caj(B, F, -.6, Lz, -.05, 1, ZS - .4, ZS, BLA); plano(B, F, Lz, 0, -1.4, 1, ZS - .4, C('#dcd9d1')); for (let s = 1.6; s < Lz; s += 2.6) D.quad(P3(F, s + .2, -.2, ZS - .42), P3(F, s - .2, -.2, ZS - .42), P3(F, s - .2, .2, ZS - .42), P3(F, s + .2, .2, ZS - .42), A.uv('foco'));
    const e = -1.4; pano(B, F, 0, Lz, e, Z0 - 1.5, ZS, C('#c9c5bb')); canto(Q, F, 0, e, 0, Z0 - 1.5, ZS, UNO); canto(Q, F, Lz, e, 0, Z0 - 1.5, ZS, UNO); caj(B, F, 0, Lz, e, .5, Z0 - 1.5, Z0 + .35, PIS); const z = Z0 + .37; for (const s of [0, 4.2, 8.1, 12.1, 16.1, 20.1, 24.2, 28]) caj(Q, F, s, s + .55, e, e + .5, z, ZS - .4, UNO);
    pon(D, A, F, 'vit2', .7, 4.1, z, z + 3.1, e + .03); pon(D, A, F, 'vit2', 4.8, 8, z, z + 3.1, e + .03); for (const s of [8.75, 12.75, 16.75]) pon(D, A, F, 'cor', s, s + 3.3, z, z + 3.3, e + .03); pon(D, A, F, 'vit2', 20.8, 24.1, z, z + 3.1, e + .03); pon(D, A, F, 'pue', 24.9, 27.9, z, z + 3.1, e + .03); }
  /* el poniente y el norte del zócalo, lisos, y el resto del contorno */
  for (const [i, j] of [[6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 0]]) { const F = fr(ZO[i], ZO[j]); pano(B, F, 0, F.L, 0, Z0 - 1.5, ZD + (i === 12 ? 1.1 : .5), i === 12 ? CRE : BLA); if (i === 12) { pano(B, F, 0, F.L, -.25, ZD, ZD + 1.1, HUE); plano(B, F, 0, F.L, -.27, .02, ZD + 1.1, HUE); } else { const n = Math.max(1, Math.round(F.L / 3)); for (let q = 0; q < n; q++) pon(D, A, F, 'barn', F.L * q / n, F.L * (q + 1) / n, ZD + .5, ZD + 1.12, -.05); caj(B, F, 0, F.L, -.2, .05, ZD - .3, ZD + .5, BLA); }
    if (i === 6 || i === 11) for (let s = 2; s < F.L - 3; s += 5) for (const z of [Z0 + 2.4, Z0 + 5.6, Z0 + 8.8]) pon(D, A, F, 'cor', s, s + 3.2, z, z + .9, .03); }

  /* ── 4. la terraza: pérgola de la avenida, piscina, jacuzzi y sala exterior ── */
  const elipse = (c, a, b, n, g) => { const o = []; for (let k = 0; k < n; k++) { const t = k / n * 6.2832, r = 1 + g * Math.sin(2 * t + .6) + g * .6 * Math.cos(3 * t); o.push(L(c[0] + Math.cos(t) * a * r, c[1] + Math.sin(t) * b * r)); } return o; };
  const PO = elipse([14.6, 28.6], 5.7, 3.1, 30, .1), PN = elipse([5.9, 31.2], 1.5, 1.1, 16, .06), JZ = [L(30.4, 37.6), L(33.4, 37.6), L(33.4, 40), L(30.4, 40)];
  { const X = ZO.map(p => L(...p)); O.tapa(X, [PO, PN, JZ].map(P => P.slice().reverse()), ZD, mos, 2.6, caja(X), C('#d3d0ca')); const fondo = C('#6cc3cf');
    for (const [P, hz] of [[PO, .5], [PN, .3], [JZ, .5]]) { for (let k = 0; k < P.length; k++) { const F = lado(P[(k + 1) % P.length], P[k]); pano(B, F, 0, F.L, 0, ZD - hz, ZD + .02, fondo); const H = lado(P[k], P[(k + 1) % P.length]); plano(B, H, -.04, H.L + .04, 0, .36, ZD + .025, C('#efe8da')); } O.tapa(P, null, ZD - hz, est, 3, caja(P), fondo); O.tapa(P, null, ZD - .14, O.S.agua, 4, caja(P)); }
    { const P = elipse([15.2, 28.4], 3.6, 1.75, 26, .12); O.tapa(P, null, ZD - .05, new THREE.MeshStandardMaterial({ color: 0x1583b5, roughness: .12, metalness: .1, transparent: true, opacity: .55 }), 4, caja(P)); }   /* la parte honda */
    for (const [P, c] of [[[[25, 34.9], [34.4, 34.9], [34.4, 37.3], [33.9, 40.3], [31, 41.2], [28.1, 40.6], [26, 39.2], [24.7, 37]], '#d9bf98'], [[[27, 27], [30.4, 27], [30.4, 30.4], [27, 30.4]], '#dcc4a0'], [[[9, 32.4], [20, 32.4], [20, 34], [9, 34]], '#d9bf98']]) { const Y = P.map(p => L(...p)); O.tapa(Y, null, ZD + .035, est, 2, caja(Y), C(c)); }
    /* pérgola */
    const F = fr([12.6, .7], [24.4, .7]), z = ZD + 2.5; for (const s of [0, 3.9, 7.8, F.L - .2]) for (const e of [0, -2.4]) caj(B, F, s, s + .2, e - .1, e + .1, ZD, z, BLA); for (const e of [.1, -2.5]) caj(B, F, -.2, F.L + .2, e - .06, e + .06, z, z + .22, NEG); for (let s = 0; s < F.L; s += .42) caj(B, F, s, s + .07, -2.7, .35, z + .22, z + .38, NEG);
    const tela = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: .9, side: DS }), mad = new THREE.MeshStandardMaterial({ color: 0x8b6a4c, roughness: .8 });
    for (const [u, v] of [[10, 33.2], [12, 33.2], [14, 33.2], [16, 33.2], [18, 33.2], [26.6, 36], [28.2, 35.8]]) { const p = L(u, v); box(O.parts, p, ZD + .28, .62, 1.9, .07, U, tela); for (const t of [-.75, .75]) box(O.parts, L(u, v + t), ZD, .55, .06, .28, U, mad, false); beam(O.parts, [...L(u, v + .5), ZD + .34], [...L(u, v + 1), ZD + .85], .6, .06, tela, false); }
    for (const [u, v] of [[11, 33.6], [15, 33.6], [28.7, 28.7], [15.6, 1.6], [20, 1.6]]) { const p = L(u, v), alto = v > 5; cyl(O.parts, p, ZD + .7, .5, .5, .05, mad, 14); cyl(O.parts, p, ZD, .04, .04, alto ? 2.4 : .7, mad, 6, false); if (alto) { const m = new THREE.Mesh(new THREE.ConeGeometry(1.4, .5, 8, 1, true), tela); m.position.set(p[0], ZD + 2.5, -p[1]); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); } for (const g of [-.8, .8]) box(O.parts, L(u + g, v), ZD + .42, .42, .42, .06, U, mad, false); }
    box(O.parts, L(2.8, 28.6), ZD, 4, 5, 2.7, U, M.blanco); box(O.parts, L(2.8, 28.6), ZD + 2.7, 4.3, 5.3, .18, U, M.hormigon); for (const [u, v, h] of [[8, 25.4, 2.6], [21.6, 26, 3], [21.4, 32.6, 2.8], [24.9, 25, 2.2], [33.6, 24.6, 2.4], [5.2, 25.2, 2.4]]) arbol(...L(u, v), h, 'robelini', { z: ZD }); for (const [u, v] of [[25.6, 35.2], [27, 33.2], [32.8, 33.2], [23.2, 28], [1.6, 1.4], [3.4, 1.4], [30, 1.3], [33, 1.3]]) arbol(...L(u, v), .9, 'flor', { z: ZD }); }

  /* ── 5. el frente: setos con crotos y palmitas, la matera negra de la entrada y el parqueadero ── */
  const verde = new THREE.MeshStandardMaterial({ color: 0x5d8a34, roughness: .95 }), tierra = new THREE.MeshStandardMaterial({ color: 0x8d6d4c, roughness: 1 }), jar = new THREE.MeshStandardMaterial({ color: 0xb9b5aa, roughness: .92 });
  const hoja = (u, v, z, n, h, w) => { for (let i = 0; i < n; i++) { const g = R() * 6.28, l = h * (.65 + R() * .5), c = L(u + (R() - .5) * w, v + (R() - .5) * .35), a = [Math.cos(g) * .05, Math.sin(g) * .05], t = [c[0] + (R() - .5) * .25, c[1] + (R() - .5) * .25]; B.tri([c[0] - a[0], c[1] - a[1], z], [c[0] + a[0], c[1] + a[1], z], [t[0], t[1], z + l], null, i % 3 ? C('#7d9a55') : C('#c9c56a')); } };
  for (const [a, b] of [[3, 8.6], [9.8, 10.8], [15, 21.2], [23, 26.8], [28, 33.6]]) { const p = L((a + b) / 2, -1.45), z = suelo(...p); box(O.parts, p, z - .1, b - a, 1.05, .22, U, jar); for (let u = a + .3; u < b - .1; u += .55) arbol(...L(u, -1.75), .62 + R() * .14, 'duranta', { z: z + .08 }); for (let u = a + .7; u < b - .4; u += 1.45) arbol(...L(u, -1.2), .95 + R() * .3, 'flor', { z: z + .08 }); for (let u = a + 1.3; u < b - .8; u += 2.6) arbol(...L(u, -1.15), 1.9 + R() * .5, 'robelini', { z: z + .08 }); }
  { const z = Z0, F = fr(TO[2], TO[3]); caj(B, F, -.05, 5.5, 0, 6.2, z - 1.5, z - .03, C('#77777a')); for (let q = 1; q < 3; q++) caj(B, F, -.05, 5.5, 6.2, 6.2 + q * .35, z - 1.5, z - .03 - q * .15, C('#77777a')); const M1 = (s, e, w, d, h) => { caj(B, F, s, s + w, e, e + d, z - .05, z + h, C('#3c3e42')); box(O.parts, F.pt(s + w / 2, e + d / 2), z + h - .06, w - .16, d - .16, .08, U, tierra, false); };
    M1(.2, 3.6, 1.7, 1.5, 1.05); arbol(...F.pt(1.05, 4.35), 2.9, 'vela', { z: z + 1 }); for (const s of [2.4, 3.7]) { M1(s, 1.9, .7, .7, .5); arbol(...F.pt(s + .35, 2.25), 2.2, 'vela', { z: z + .45 }); } }
  { const zp = (x, y) => { const q = lu(x, y); return zLote(q[0], q[1]); }, PK = [[45, 1.4], [58.2, 1.4], [58.2, 41.6], [46.3, 41.6], [46.3, 12.6], [45, 12.6]].map(p => L(...p)); O.losa(PK, null, .07, piso, 4, null, 3);
    const raya = (u, v, w, l) => { const p = (a, b) => { const q = L(a, b); return [q[0], q[1], suelo(q[0], q[1]) + .1]; }; D.quad(p(u, v - w), p(u + l, v - w), p(u + l, v + w), p(u, v + w), (k => [k[2], k[1], k[2], k[5], k[0], k[5], k[0], k[1]])(A.uv('ray'))); };
    for (let v = 14; v < 41; v += 2.6) raya(47.5, v, .06, 4.8);
    for (let k = 0, v = 15.3; v < 40; v += 2.6, k++) if (k !== 4) { const p = L(49.9, v); poner(p, [-U[0], -U[1]], zp(...p) + .08); } for (const v of [10.6, 7.8]) { const p = L(48.6, v); poner(p, [-U[0], -U[1]], zp(...p) + .08); }
    /* el borde contra la transversal y la avenida: materas bajas con lengua de suegra */
    for (let v = 4; v < 41; v += 3.4) { if (v > 24 && v < 31) continue; const p = L(58.6, v), z = suelo(...p); box(O.parts, p, z - .15, .8, 2.5, .6, U, jar); box(O.parts, p, z + .42, .66, 2.36, .05, U, tierra, false); for (let q = -1; q <= 1; q += .28) hoja(58.6, v + q, z + .44, 4, .75, .3); }
    for (let u = 48.6; u < 57; u += 3.1) { const p = L(u, .9), z = suelo(...p); box(O.parts, p, z - .15, 2.4, .8, .6, U, jar); box(O.parts, p, z + .42, 2.26, .66, .05, U, tierra, false); for (let q = -1; q <= 1; q += .28) hoja(u + q, .9, z + .44, 4, .75, .3); }
    for (const v of [8, 38]) O.farola(L(58.4, v + 1.7), 6); }

  /* ── 6. detrás: la estructura de cuatro placas a medio hacer, con su cerramiento, y el edificio de vidrio azul ── */
  { const u0 = 10, u1 = 45.6, v0 = 43.4, v1 = 67, zb = 1434.9, nz = [4.6, 8.3, 12, 15.7], X = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => L(...p)); O.losa(X, null, .06, M.hormigon, 4, null, 5);
    for (let k = 0; k < 4; k++) { const z = zb + nz[k], F = [0, 1, 2, 3].map(i => lado(X[i], X[(i + 1) % 4])); O.tapa(X, null, z, est, 4, caja(X), HOR); for (const f of F) { pano(B, f, -.6, f.L + .6, .6, z - .42, z, HOR); plano(B, f, -.6, f.L + .6, -.1, .6, z, HOR); plano(B, f, f.L + .6, -.6, -.1, .6, z - .42, SOM); } B.quad([...X[0], z - .4], [...X[3], z - .4], [...X[2], z - .4], [...X[1], z - .4], null, SOM);
      if (k < 3) for (const f of [F[0], F[1]]) for (let s = 1; s < f.L - 3; s += 6.2) if (R() < .5) caj(B, f, s, s + 3.6, -.3, 0, z, z + 1.05, C('#bfbab0')); }
    for (let u = u0 + .6; u <= u1; u += 8.6) for (let v = v0 + .6; v <= v1; v += 7.4) { box(O.parts, L(u, v), zb - 1, .55, .9, nz[3] + 1.4, U, M.hormigon); for (const g of [-.2, .2]) for (const h of [-.32, .32]) cyl(O.parts, L(u + g, v + h), zb + nz[3], .018, .018, 1.4, osc, 4, false); }
    const F = lado(X[1], X[2]); pon(D, A, F, 'mal', 9, 14, zb + .4, zb + 3.6, .1); for (let s = 0; s < F.L; s += 2.4) { const p = F.pt(s, .5), q = F.pt(s, 1.6); for (const z of [0, nz[1], nz[2]]) cyl(O.parts, F.pt(s, .75), zb + z, .03, .03, 3.2, M.poste, 5, false); if (s > 12) { const a = F.pt(s, 3.4); cyl(O.parts, a, zb - .6, .05, .05, 2.8, M.poste, 5, false); } }
    for (const s of [12, 17.6]) { const z = Math.max(suelo(...F.pt(s, 3.5)), suelo(...F.pt(s + 5, 3.5))) + .12; pon(D, A, F, 'valla', s, s + 5, z, z + 2.5, 3.45); } O.losa([F.pt(-1, .1), F.pt(-1, 11.5), F.pt(F.L, 11.5), F.pt(F.L, .1)], null, .05, O.S.con, 4, null, 3); caj(B, F, 9.4, 12, 3.3, 3.4, zb - .8, zb + 2, C('#b9bcbd'));
    /* la caseta de comidas del andén: madera azul y zinc oxidado */
    const zc = zb - .15, oxi = O.buf(new THREE.MeshStandardMaterial({ map: O.T.met.map, vertexColors: true, roughness: .9, side: DS })); for (const s of [.4, 4.6, 8.8]) for (const e of [1, 5]) cyl(O.parts, F.pt(s, e), zc - .5, .07, .07, 3.1, osc, 6); { const p = (s, e, z) => P3(F, s, e, z); oxi.quad(p(0, 5.6, zc + 2.45), p(9.2, 5.6, zc + 2.45), p(9.2, .7, zc + 3), p(0, .7, zc + 3), [0, 0, 3.8, 0, 3.8, 2, 0, 2], C('#a4623f')); oxi.quad(p(0, .7, zc + 2.97), p(9.2, .7, zc + 2.97), p(9.2, 5.6, zc + 2.42), p(0, 5.6, zc + 2.42), [0, 0, 3.8, 0, 3.8, 2, 0, 2], C('#5d3a28')); }
    caj(B, F, .5, 8.8, .75, .9, zc - .5, zc + 2.7, C('#2b568c')); caj(B, F, .5, 6, 2.6, 2.9, zc - .4, zc + 1.05, C('#27538a')); for (const [s, e] of [[2, 4.2], [5, 4.2], [7.4, 3.8]]) { box(O.parts, F.pt(s, e), zc + .7, .8, .8, .05, U, M.blanco); for (const g of [-.6, .6]) box(O.parts, F.pt(s + g, e), zc + .42, .34, .34, .05, U, new THREE.MeshStandardMaterial({ color: 0x2456a6 }), false); } }
  { const P = [[5139, 5198.9], [5142.1, 5220.5], [5096.6, 5226.9], [5095.2, 5217.1], [5090.5, 5217.8], [5088.8, 5206]], n = P.length, zb = Math.min(...P.map(p => suelo(...p))), za = zb + 4.2, zc = zb + 12.6; O.tapa(P, null, zc - .2, O.T.met, 2.4, caja(P));
    for (let k = 0; k < n; k++) { const F = lado(P[k], P[(k + 1) % n]), vis = k === 0 || k === 1 || k === 5; pano(B, F, 0, F.L, -.8, zb - 1, za, NEG); pano(B, F, 0, F.L, 0, za, zc + .5, vis ? BLA : HUE); pano(B, lado(F.pt(F.L, -.2), F.pt(0, -.2)), 0, F.L, 0, zc - .2, zc + .5, HUE); plano(B, F, F.L, 0, -.85, 0, za, CRE); plano(B, F, 0, F.L, -.2, 0, zc + .5, HUE);
      if (vis) { const m = Math.max(1, Math.round((F.L - 1.6) / 3.2)), w = (F.L - 1.6) / m; for (let i = 0; i < m; i++) { for (let j = 0; j < 2; j++) pon(D, A, F, 'az' + ((i * 7 + j * 3) % 5 < 2 ? 1 : 0), .8 + i * w, .8 + (i + 1) * w, za + .7 + j * 3.55, za + .7 + (j + 1) * 3.55, .03); pon(D, A, F, i % 3 ? 'vit2' : 'lob', .8 + i * w + .1, .8 + (i + 1) * w - .1, zb + .1, za - .5, -.76); } for (const s of [0, F.L - .8]) caj(B, F, s, s + .8, -.1, .5, za, zc + .5, k ? BLA : CRE); caj(B, F, 0, F.L, -.1, .5, zc - .5, zc + .5, k ? BLA : CRE); caj(B, F, 0, F.L, -.8, .5, za - .1, za + .6, k ? BLA : CRE); } } }

  const g = O.fin(); G.scene.add(g); SMAR.group = g; SMAR.tri = O.tri; SMAR.hecho = true;
}
