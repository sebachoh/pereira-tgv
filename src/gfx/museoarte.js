/* ───────── Museo de Arte de Pereira y Teatro Don Juan María Marulanda (avenida de las Américas n.º 19-88) ─────────
   Edificio de Willy Drews, abierto a finales de los años noventa; el teatro, pegado al oriente, es de comienzos de los dos mil. Se levanta como
   estaba en 2024, antes del sismo del 10 de agosto de 2026, que tumbó muros y cubiertas del ala occidental.

   · Planta y cotas de cubierta: cartografía 1:1.000 del IGAC (Construccion_R). · Fachada: Street View de marzo y abril de 2024. · Cubiertas: foto satelital.
   · Frente: faja amarilla corrida con las letras sueltas, ventana cinta remetida y segunda faja; debajo, el muro blanco remetido con las puertas
     de vidrio. Al oriente, el pórtico de granito del teatro y los dos cuerpos curvos amarillos ante el muro blanco de la sala.
   · Detrás: el abanico de las salas (radio 19,9 m) alrededor del cilindro, la torre y el ala occidental con su anexo.
   · Delante: gradas, terraza, rampa del teatro, andén, bahía de parqueo, materas con sus árboles y las palmas.
   La calzada no se toca (la avenida es de otro módulo). Estimado: la fachada de atrás y sus ventanas, el vestíbulo por dentro con sus cuadros
   (inventados), el mural del costado, los carteles y los carros. El vestíbulo se recorre a pie; las salas y el teatro, no. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { beam, box, cyl } from './victoria.js';
import { Obra, Mascara, dentro, bbox, rnd, suelo } from './bloques.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO } from './coomnes.js';
import { arbol } from './arboles.js';
import { poner } from './carros.js';

export const MUSA = { ready: false, group: null, tri: 0, carros: 0 };

/* ───────── ejes: u por la fachada, de occidente a oriente; v hacia adentro (la avenida queda en v < 0) ───────── */
const O0 = [2722.9, 2420.3], EU = [.76168, -.64795], EV = [.64795, .76168];
const P = (u, v) => [O0[0] + u * EU[0] + v * EV[0], O0[1] + u * EU[1] + v * EV[1]], PL = Q => Q.map(q => P(q[0], q[1]));
const uv = (x, y) => { const a = x - O0[0], b = y - O0[1]; return [a * EU[0] + b * EU[1], a * EV[0] + b * EV[1]]; };
const tabla = T => u => { if (u <= T[0][0]) return T[0][1]; const n = T.length - 1; if (u >= T[n][0]) return T[n][1]; let k = 0; while (T[k + 1][0] < u) k++; return lerp(T[k][1], T[k + 1][1], (u - T[k][0]) / (T[k + 1][0] - T[k][0])); };
const ZF = 1372.3, ZT = 1373, ZB = 1375.3, ZL = 1377.7, ZV = 1379.25, ZA = 1380.5;   /* vestíbulo, pórtico, bajo y alto de la faja, dintel de la cinta, remate */
/* la calle: cota junto a la calzada, borde de la calzada y borde de la bahía */
const zS = tabla([[-36, 1368.6], [-30, 1369], [-24, 1369.5], [-18, 1370], [-12, 1370.5], [-6, 1371], [0, 1371.4], [6, 1371.8], [12, 1372.25], [18, 1372.7], [24, 1373.25], [30, 1373.8], [36, 1374.3], [42, 1374.8]]);
const vb = u => -3.6 - .024 * u, ve = u => vb(u) - 3.9 - (u < -4 ? .3 : .6 * (1 - clamp((u - 16) / 14, 0, 1))), UO = -29, uE = v => 35.4 + (v + 9) * .649;
const VG = -1.6, U0 = -.6, U1 = 11.5;      /* borde del atrio y las gradas */
const FAJA = [[-1.5, 2.5], [-1.5, 1.3], [-1.3, .8], [-.9, .4], [-.4, .1], [0, 0]], CURVA = [[29, 0], [30.1, .15], [31.1, .5], [32, 1], [32.8, 1.6], [33.4, 2.2], [33.9, 2.9], [34.3, 3.6], [34.6, 4.4], [34.9, 5.4], [35.1, 6.5]];
const CU = 15.7, CV = 6.7, RA = 19.9;      /* centro y radio del abanico */
const arco = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, k) => { const a = lerp(a0, a1, k / n) * Math.PI / 180; return [CU + Math.cos(a) * r, CV + Math.sin(a) * r]; });
const SALA = [[16.4, 6.5], [40, 6.5], [39.8, 14], [36.9, 13.1], [35.2, 19.1], [33.1, 23.6], [31, 29.4], [29.4, 35], [16.8, 36]];
const LOTE = PL([[-29.5, -2.7], [40, -2.7], [41.5, 7], [40.2, 14.4], [36, 20], [30, 36], [16, 37], [-4, 28], [-16, 14], [-29, 12]]), BB = bbox(PL([[-31, -9], [38, -10], [43, 16], [30, 38], [-30, 14]]), 3);

/* ───────── el suelo: solo la franja del frente y el vestíbulo ───────── */
const zFrente = (u, v) => {   /* lo que se pisa entre la calzada y la fachada */
  const s = zS(u), a = vb(u);
  if (v < a) return s + .06;
  if (u >= U0 && u <= U1 && v > VG - 1.5) return v > VG ? ZF : lerp(Math.min(s + .17, ZF), ZF, (v - VG + 1.5) / 1.5);
  if (u > -3.4 && u < U0 && v > -2.4) return ZF;
  if (u > U1 && u < 24.2 && v > -1.7) return u < 15.5 ? lerp(ZF, ZT, (u - U1) / (15.5 - U1)) : ZT;
  if (u >= 24.2 && u < 25.8 && v > -2.2) return lerp(ZT, s + .17, clamp((u - 24.2) / 1.2, 0, 1));
  return s + .17;
};
function nivel(x, y, z, corte) {
  if (x < BB[0] || x > BB[2] || y < BB[1] || y > BB[3]) return z;
  const [u, v] = uv(x, y);
  if (u > -1.1 && u < 11.3 && v >= 0 && v < 9.2) return corte ? Math.min(z, ZF - 1) : ZF;
  if (u < UO || u > uE(v) || v < ve(u) || v > (u > U1 - .1 && u < 24.2 ? 1.6 : u > 24 ? 3 : 1.35)) return z;
  const h = zFrente(u, v); return corte ? Math.min(h - .3, z + .3) : h;
}
export function padMuseoArte() { const pad = { x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], calles: false, top: (x, y, z) => nivel(x, y, z, false), cut: (x, y, z) => nivel(x, y, z, true) }; (W.pads = W.pads || []).push(pad); MUSA.pad = pad; }

/* ───────── antes de levantar la ciudad ───────── */
const PALMAS = [[25.9, -1.1, 8.4], [26.7, -.9, 9.6], [28, -1.2, 9], [29.4, -.9, 10.2], [30.3, -1.3, 9.4], [31.3, -.9, 10.4], [33.2, -1.1, 9.2], [35.4, -.6, 10]];
export function prepMuseoArte() {
  if (!MUSA.pad || !W.ways || !W.bHide || !W.cellPT) return;
  MUSA.quitados = []; for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (!W.bHide[b] && x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3] && dentro(x, y, LOTE)) { W.bHide[b] = 1; MUSA.quitados.push(b); } }
  /* frente al lote, andén, postes y faroles los pone este módulo; la calzada queda como está */
  const frente = (x, y) => { const [u, v] = uv(x, y); return u > UO - .5 && u < 38 && v > -16 && v < 0; };
  for (const Q of W.ways) { if (Q.rio || !(Q.cls <= 2)) continue; let cerca = false; for (let k = 0; k < Q.length - 2; k += 2) { const a = uv(Q[k], Q[k + 1]), b = uv(Q[k + 2], Q[k + 3]); for (let t = 0; t <= 1; t += .1) { const u = lerp(a[0], b[0], t), v = lerp(a[1], b[1], t); if (u > UO && u < 36 && v > -15 && v < -6) cerca = true; } }
    if (cerca) for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) { const prev = Q[k]; Q[k] = (x, y) => (prev && prev(x, y)) || frente(x, y); }
    if (cerca) { const prev = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => (prev && prev(a, b, c, d)) || (frente(a, b) && !(uv(c, d)[0] < UO - 1)) || (frente(c, d) && !(uv(a, b)[0] < UO - 1)); } }
  /* el sendero del mapa que cruza la tapia del costado: aquí hay pasto */
  for (const Q of W.ways) { if (Q.rio || Q.cls !== 5) continue; const a = uv(Q[0], Q[1]), b = uv(Q[Q.length - 2], Q[Q.length - 1]); if (![a, b].some(q => q[0] > 36 && q[0] < 46 && q[1] > -9 && q[1] < 3)) continue; const f = (x, y) => { const [u, v] = uv(x, y); return u > 36 && u < 46 && v > -9 && v < 12; }; for (const k of ['sinCalzada', 'sinAnden', 'sinPoste', 'sinFarola']) { const prev = Q[k]; Q[k] = (x, y) => (prev && prev(x, y)) || f(x, y); } }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || (x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3] && dentro(x, y, LOTE)); }
  const m = new Mascara(BB[0], BB[1], BB[2], BB[3], 2); m.poli(LOTE, 1.5); m.poli(PL([[UO, -7.6], [35, -8.4], [39, -2], [UO, -2]]), 0); m.aplica();
  const pon = (u, v, h, e, o) => { const p = P(u, v); arbol(p[0], p[1], h, e, o); };
  for (const [u, v, h] of [[-6.3, -5.7, 11], [13, -5.8, 10], [20.6, -5.9, 13.5], [34.3, -6.1, 14.5], [-17, -5.9, 9]]) pon(u, v, h, 'urapan');
  for (const [u, v, h] of PALMAS) pon(u, v, h, 'plumosa', { ancho: 3.4 });
  pon(27, -1.5, 1.5, 'robelini'); pon(17.3, -1.15, 1.9, 'robelini'); pon(-14, -1, 2.2, 'arbusto'); pon(-20.5, -.8, 2.6, 'arbusto'); pon(-25.5, 0, 3, 'areca');
  for (const [u, v, h, e] of [[-8, 24, 8, 'mango'], [1, 31, 7, 'guayacan'], [10, 32, 5, 'areca']]) pon(u, v, h, e);
  MUSA.listo = true;
}

/* ───────── letras, carteles, señales y cuadros ───────── */
function calcas() {
  const A = new Lienzo(2048, 1024), R = rnd(1996), NE = '#3b352c', izq = (T, t, x, y, h, col, est) => { T.c.fillStyle = col; T.c.textAlign = 'left'; T.c.textBaseline = 'alphabetic'; T.c.font = est + ' ' + Math.round(h * T.sy) + 'px ' + PALO; T.c.fillText(t, T.X(x), T.Y(y)); };
  const ajusta = (T, t, x, y, a, h, col) => { T.c.save(); T.c.fillStyle = col; T.c.textAlign = 'left'; T.c.textBaseline = 'alphabetic'; T.c.font = '700 ' + Math.round(h / .72 * T.sy) + 'px ' + PALO; const w = T.c.measureText(t).width; T.c.translate(T.X(x), T.Y(y)); T.c.scale(a * T.sx / w, 1); T.c.fillText(t, 0, 0); T.c.restore(); };
  const forma = (T, Q, col) => { T.c.fillStyle = col; T.c.beginPath(); Q.forEach((q, i) => (i ? T.c.lineTo(T.X(q[0]), T.Y(q[1])) : T.c.moveTo(T.X(q[0]), T.Y(q[1])))); T.c.closePath(); T.c.fill(); };
  const disco = (T, x, y, r, col) => { T.c.fillStyle = col; T.c.beginPath(); T.c.arc(T.X(x), T.Y(y), r * T.sx, 0, 6.2832); T.c.fill(); };
  A.add('museo', 6.3, 1.4, 150, T => { disco(T, .56, .8, .52, NE); T.c.save(); T.c.globalCompositeOperation = 'destination-out'; for (const d of [0, .27]) forma(T, [[.17 + d * .55, .5], [.56, 1.13 - d], [.95 - d * .55, .5], [.84 - d * .55, .5], [.56, .95 - d], [.28 + d * .55, .5]], '#000'); T.c.restore(); ajusta(T, 'MUSEO DE ARTE', 1.3, .82, 4.9, .43, NE); ajusta(T, 'DE PEREIRA.', 2.55, .16, 3.3, .43, NE); });
  A.add('teatro', 7.4, .86, 130, T => { ajusta(T, 'TEATRO', .04, .5, 1.75, .3, '#6b4a2c'); ajusta(T, 'DON JUAN MARÍA MARULANDA', .5, .06, 6.8, .3, '#6b4a2c'); });
  A.add('dir', 2.4, .22, 110, T => ajusta(T, 'Avenida de las Américas N° 19-88', .04, .06, 2.3, .11, '#3d3f41'));
  A.add('cartelA', 1.75, 1.75, 150, T => { T.r(0, 0, 1.75, 1.75, '#eef0ec'); forma(T, [[.2, .75], [.75, 1.25], [1.6, 1.35], [1.45, .75], [.8, .55]], '#3f7a45'); forma(T, [[.75, 1.25], [1.6, 1.35], [1.2, .95]], '#7fb069'); forma(T, [[.2, .75], [.75, 1.25], [.8, .55]], '#24503a'); disco(T, 1.32, .72, .16, '#e4b23a'); izq(T, 'Exposición', .16, 1.48, .13, '#333', '700'); izq(T, 'Museo de Arte de Pereira', .16, .2, .09, '#444', '400'); for (let k = 0; k < 3; k++) T.r(.16, .4 - k * .06, .5 - k * .1, .02, '#8a8f8a'); });
  A.add('cartelB', 1.15, 1.75, 150, T => { T.r(0, 0, 1.15, 1.75, '#c42c33'); izq(T, 'Museo', .12, 1.42, .2, '#fff', '700'); izq(T, 'de Arte de Pereira', .12, 1.26, .1, '#fff', '400'); for (let k = 0; k < 9; k++) T.r(.12, 1.08 - k * .1, .5 + R() * .4, .028, 'rgba(255,255,255,.75)'); for (let k = 0; k < 3; k++) disco(T, .2 + k * .2, .1, .05, '#fff'); });
  A.add('cartelT', 1.9, 1.2, 150, T => { T.r(0, 0, 1.9, 1.2, '#1e1f21'); T.r(.07, .07, 1.76, 1.06, '#b62a34'); T.r(.07, .42, 1.76, .34, '#efe6dd'); izq(T, 'TEATRO', .2, .84, .24, '#fff', '700'); izq(T, 'Programación del mes', .2, .54, .13, '#7a1c24', '700'); T.r(.2, .2, 1, .05, '#f4c7c9'); });
  A.add('placa', .55, 1.15, 120, T => { T.r(0, 0, .55, 1.15, '#a08c62'); T.r(.03, .03, .49, 1.09, '#cdbb92'); for (let k = 0; k < 9; k++) T.r(.08, .95 - k * .1, .28 + (k * 7 % 4) * .03, .03, '#6b5b3b'); });
  A.add('silla', 1.7, 2, 90, T => { const w = '#f1f1ec', L = (a, b, g) => T.linea(a[0], a[1], b[0], b[1], w, g || .12); disco(T, .78, 1.8, .14, w); L([.78, 1.62], [.82, 1]); L([.8, 1.35], [1.25, 1.35], .1); L([.82, 1], [1.28, 1]); L([1.28, 1.02], [1.5, .5]); T.c.strokeStyle = w; T.c.lineWidth = .11 * T.sx; T.c.beginPath(); T.c.arc(T.X(.8), T.Y(.68), .52 * T.sx, -2.2, 1.0, true); T.c.stroke(); });
  /* mural del costado: retrato de colores planos (inventado) */
  A.add('mural', 5.2, 2.5, 90, T => { T.r(0, 0, 5.2, 2.5, '#e8e6e0'); for (let k = 0; k < 46; k++) { const x = .3 + R() * 4.6, y = .2 + R() * (1.2 + Math.sin(x) * .5), r = .08 + R() * .22; for (let j = 0; j < 5; j++) disco(T, x + Math.cos(j * 1.257) * r * .7, y + Math.sin(j * 1.257) * r * .7, r * .55, ['#d9828f', '#c23b46', '#e3a9ae', '#7d2530'][k % 4]); disco(T, x, y, r * .4, '#f3d9b0'); }
    disco(T, 2.6, 1.62, .74, '#1d1a1c'); disco(T, 2.15, 1.35, .42, '#1d1a1c'); disco(T, 3.05, 1.35, .42, '#1d1a1c'); T.c.fillStyle = '#c98d6b'; T.c.beginPath(); T.c.ellipse(T.X(2.6), T.Y(1.38), .42 * T.sx, .58 * T.sx, 0, 0, 6.3); T.c.fill(); forma(T, [[2.2, 1.55], [2.6, 1.98], [3, 1.55], [3.05, 2], [2.6, 2.25], [2.15, 2]], '#1d1a1c'); for (const x of [2.44, 2.78]) { T.r(x - .09, 1.5, .18, .035, '#1d1a1c'); disco(T, x, 1.42, .05, '#1d1a1c'); } T.linea(2.6, 1.4, 2.56, 1.2, '#8d5a42', .03); T.r(2.47, 1.04, .27, .07, '#a8323a'); });
  /* cuadros del vestíbulo: abstractos inventados */
  const GA = [['#e9dfc8', '#c4502f', '#2d4a5e', '#e0ad3f'], ['#24303a', '#d9d2c0', '#a8443a', '#6d8f8a'], ['#d8c7a0', '#4d6b3c', '#8e3b2f', '#22201d'], ['#eef0ee', '#1f5b8a', '#e2b33c', '#c33b35'], ['#5a3f33', '#dba45c', '#efe2c4', '#7f9a93']];
  GA.forEach((c, k) => A.add('q' + k, k % 2 ? 1.3 : 1.9, 1.3, 110, T => { const a = T.Wm; T.r(0, 0, a, 1.3, '#2a241f'); T.r(.04, .04, a - .08, 1.22, c[0]); T.c.save(); T.c.beginPath(); T.c.rect(T.X(.04), T.Y(1.26), (a - .08) * T.sx, 1.22 * T.sy); T.c.clip();
    if (k % 3 === 0) for (let j = 0; j < 9; j++) T.r(R() * a, R() * 1.1, .15 + R() * .6, .08 + R() * .5, c[1 + j % 3]); else if (k % 3 === 1) for (let j = 0; j < 8; j++) disco(T, R() * a, R() * 1.3, .1 + R() * .32, c[1 + j % 3]); else for (let j = 0; j < 14; j++) T.linea(R() * a, 0, R() * a, 1.3, c[1 + j % 3], .04 + R() * .12);
    for (let j = 0; j < 260; j++) T.r(R() * a, R() * 1.3, .01 + R() * .12, .008, 'rgba(255,255,255,.12)'); T.c.restore(); T.luz(.04, .04, a - .08, 1.22, '#3b372f'); }));
  return A;
}

/* ───────── la obra ───────── */
export function buildMuseoArte() {
  if (!MUSA.listo) return;
  const O = new Obra('museo-arte'), Om = new Obra('museo-arte-menudo'), K = kit(O), { p3, mix } = K, R = rnd(1988), DS = THREE.DoubleSide, SL = O.S, LUCES = [], NOCHE = [];
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, metalness: 0 }, o || {})), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, po = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k });
  const mota = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .55 ? `rgba(60,54,40,${a * R()})` : `rgba(255,255,250,${a * R()})`; c.fillRect(R() * w, R() * h, 1 + R() * 4, 1 + R() * 4); } };
  /* pañete liso con dilataciones en trabazón (una vuelta: 4,8 × 2,4 m) */
  const tPa = rep(tex(1024, 512, (c, w, h) => { c.fillStyle = '#f4f4f1'; c.fillRect(0, 0, w, h); for (let k = 0; k < 26; k++) { const x = R() * w, y = R() * h, r = 60 + R() * 150, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, R() < .5 ? 'rgba(90,80,55,.05)' : 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(70,62,44,${R() * .035})`; c.fillRect(R() * w, 0, 2 + R() * 9, h); } mota(c, w, h, 2600, .05);
    const j = (x, y, a, b) => { c.fillStyle = 'rgba(70,58,34,.42)'; c.fillRect(x, y, a, b); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x + (a < b ? 3 : 0), y + (a < b ? 0 : 3), a < b ? 1 : a, a < b ? b : 1); }; j(0, 0, w, 3); j(0, h / 2, w, 3); j(w * .1, 0, 3, h / 2); j(w * .6, h / 2, 3, h / 2); }));
  const mAma = std(0xffcb8e, { map: tPa, side: DS }), mBla = std(0xfbf8f0, { map: tPa, side: DS }), mLis = std(0xe9e8e3, { side: DS }), mRem = std(0x47433b, { roughness: .9, side: DS }), mNeg = std(0x1f2022, { roughness: .55, metalness: .2, side: DS }), mBro = std(0x3b2f26, { roughness: .5, metalness: .3 }), mAce = std(0xa8adb0, { roughness: .4, metalness: .5 }), mPie = std(0x4a4947, { side: DS }), mGrJ = std(0x9b9a95);
  const mGra = std(0xffffff, { side: DS, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8f8c84'; c.fillRect(0, 0, w, h); for (let k = 0; k < 12000; k++) { c.fillStyle = ['rgba(40,40,40,.35)', 'rgba(225,220,208,.35)', 'rgba(120,112,100,.4)'][(R() * 3) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } c.fillStyle = 'rgba(40,38,34,.4)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); })) });
  const mAnd = std(0xffffff, { roughness: .95, ...po(1), map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#a5a39b'; c.fillRect(0, 0, w, h); mota(c, w, h, 14000, .16); for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(50,48,40,${.03 + R() * .05})`; c.beginPath(); c.ellipse(R() * w, R() * h, 20 + R() * 70, 10 + R() * 40, R() * 3, 0, 6.3); c.fill(); } c.fillStyle = 'rgba(45,43,38,.45)'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); })) });
  const mBah = std(0xffffff, { roughness: .95, ...po(1), map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#7f7e79'; c.fillRect(0, 0, w, h); mota(c, w, h, 20000, .2); for (let k = 0; k < 8; k++) { c.strokeStyle = 'rgba(35,34,32,.4)'; c.lineWidth = 1 + R(); c.beginPath(); let x = R() * w, y = R() * h; c.moveTo(x, y); for (let j = 0; j < 8; j++) c.lineTo(x += (R() - .5) * 70, y += (R() - .4) * 60); c.stroke(); } for (let k = 0; k < 9; k++) { const x = R() * w, y = R() * h, r = 14 + R() * 34, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(25,24,22,.28)'); g.addColorStop(1, 'rgba(25,24,22,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } c.fillStyle = 'rgba(30,29,27,.5)'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); })) });
  const mPas = std(0xffffff, { roughness: 1, ...po(1), map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5c8a3e'; c.fillRect(0, 0, w, h); for (let k = 0; k < 9000; k++) { c.fillStyle = ['rgba(30,66,22,.3)', 'rgba(160,186,88,.22)', 'rgba(116,92,52,.14)'][(R() * 3) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * 2, 2 + R() * 4); } })) });
  const mBor = std(0xffffff, { side: DS, map: rep(tex(256, 32, (c, w, h) => { c.fillStyle = '#c79f2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2a29'; c.fillRect(0, 0, w / 2, h); mota(c, w, h, 900, .35); })) }), mBorC = std(0x9f9d95), mPin = std(0xe8e7df, po(4)), mPiA = std(0xd3a22d, po(4));
  const mBal = std(0xffffff, { roughness: .35, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b9b2a2'; c.fillRect(0, 0, w, h); mota(c, w, h, 3000, .12); c.fillStyle = 'rgba(70,64,52,.4)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); })) }), mInt = std(0xf1efe8, { side: DS, emissive: 0xffecd0, emissiveIntensity: .26 }), mBaI = mBal.clone(), mLuzI = std(0xffffff, { emissive: 0xfff3dc, emissiveIntensity: 1.1 }), mMad = std(0x8a6238, { roughness: .6 });
  const mCri = std(0x34444a, { roughness: .06, metalness: .45, transparent: true, opacity: .6, side: DS, depthWrite: false }), mNar = std(0xd9692b, { side: DS, roughness: .6 }), mCub = std(0xffffff, { side: DS, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#8f8d86'; c.fillRect(0, 0, w, h); mota(c, w, h, 12000, .16); for (let k = 0; k < 22; k++) { const x = R() * w, y = R() * h, r = 30 + R() * 90, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(48,46,40,${.08 + R() * .14})`); g.addColorStop(1, 'rgba(48,46,40,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } })) });
  const mTeja = std(0xffffff, { side: DS, roughness: .7, metalness: .15, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#85837c'; c.fillRect(0, 0, w, h); mota(c, w, h, 5000, .14); for (let y = 0; y < h; y += 16) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, y, w, 5); c.fillStyle = 'rgba(255,255,255,.09)'; c.fillRect(0, y + 7, w, 4); } })) }), mTras = std(0xc9d0d2, { roughness: .5 });
  /* ventana cinta (una vuelta: 2,2 m), con el reflejo de los árboles, y reja de los vanos sueltos (una vuelta: 1,1 m) */
  const cinta = n => rep(tex(512, 384, (c, w, h) => { if (n) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe9c2'); g.addColorStop(1, '#a98a5a'); c.fillStyle = g; c.fillRect(0, 0, w, h); } else { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a6b70'); g.addColorStop(.5, '#2c3a38'); g.addColorStop(1, '#161c1d'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { c.fillStyle = ['rgba(50,78,44,.35)', 'rgba(150,170,160,.12)', 'rgba(20,30,22,.35)'][k % 3]; c.beginPath(); c.ellipse(R() * w, h * (.25 + R() * .7), 8 + R() * 34, 6 + R() * 20, R() * 3, 0, 6.3); c.fill(); } }
    c.fillStyle = n ? '#000' : '#17181a'; for (const x of [0, w / 2]) c.fillRect(x, 0, 14, h); c.fillRect(0, 0, w, 12); c.fillRect(0, h - 14, w, 14); c.fillRect(0, h * .3, w, 7); c.fillStyle = n ? 'rgba(0,0,0,.85)' : 'rgba(18,18,19,.75)'; for (let x = 0; x < w; x += 42.67) c.fillRect(x, 0, 3, h); for (let y = 0; y < h; y += 48) c.fillRect(0, y, w, 3); }));
  const reja = n => rep(tex(128, 128, (c, w, h) => { c.fillStyle = n ? '#7a6238' : '#262e31'; c.fillRect(0, 0, w, h); if (!n) { c.fillStyle = 'rgba(150,165,170,.2)'; c.fillRect(0, 0, w, h * .4); } c.fillStyle = n ? '#000' : '#101112'; for (let x = 4; x < w; x += 20) c.fillRect(x, 0, 6, h); c.fillRect(0, h / 2 - 3, w, 6); c.fillRect(0, 0, w, 8); c.fillRect(0, h - 8, w, 8); }));
  const mCin = std(0xffffff, { map: cinta(false), emissiveMap: cinta(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .2, metalness: .3, side: DS }), mVen = std(0xffffff, { map: reja(false), emissiveMap: reja(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .4, side: DS }), mPers = std(0xffffff, { side: DS, map: rep(tex(32, 64, (c, w, h) => { c.fillStyle = '#17181a'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { c.fillStyle = '#5b6062'; c.fillRect(0, y, w, 6); } })) });
  mCin.userData.night = .7; mVen.userData.night = .35; mInt.userData.night = .3; mBaI.emissive.setHex(0xfff0dc); mBaI.emissiveMap = mBal.map; mBaI.userData.night = .22; NOCHE.push(mCin, mVen, mInt, mBaI);

  /* ── piezas ── */
  const zb = (u, v) => suelo(...P(u, v)) - 1.3, val = (f, u, v) => (typeof f === 'function' ? f(u, v) : f);
  /* muro por una quebrada (u, v), con lo de fuera a la derecha y la textura corrida */
  const mur = (mat, Q, z0, z1, t, cerr) => { const B = O.buf(mat), k = t || 4.8, L = cerr ? Q.concat([Q[0]]) : Q; let s = 0; for (let i = 0; i < L.length - 1; i++) { const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]); if (l < .01) continue; const n = typeof z0 === 'function' || typeof z1 === 'function' ? Math.ceil(l / 3) : 1; for (let j = 0; j < n; j++) { const a = mix(L[i], L[i + 1], j / n), b = mix(L[i], L[i + 1], (j + 1) / n), a0 = val(z0, ...a), b0 = val(z0, ...b), a1 = val(z1, ...a), b1 = val(z1, ...b), sb = s + l / n, y = z => (z - 1370.5) / (k / 2); B.quad(p3(P(...a), a0), p3(P(...b), b0), p3(P(...b), b1), p3(P(...a), a1), [s / k, y(a0), sb / k, y(b0), sb / k, y(b1), s / k, y(a1)]); s = sb; } } };
  const corre = (Q, d, cerr) => { const n = Q.length, N = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }; return Q.map((q, i) => { const a = i || cerr ? N(Q[(i + n - 1) % n], q) : null, b = i < n - 1 || cerr ? N(q, Q[(i + 1) % n]) : null, m = a && b ? [a[0] + b[0], a[1] + b[1]] : [2 * (a || b)[0], 2 * (a || b)[1]], k = a && b ? Math.max(.4, 1 + a[0] * b[0] + a[1] * b[1]) : 2; return [q[0] + m[0] / k * d, q[1] + m[1] / k * d]; }); };
  const plano = (mat, Q, zf, t, o) => { const B = (o && o.men ? Om : O).buf(mat, !(o && o.sin)), V = Q.map(q => new THREE.Vector2(q[0], q[1])), r = o && o.gira || 0, cr = Math.cos(r), sr = Math.sin(r); for (const f of THREE.ShapeUtils.triangulateShape(V, [])) { let q = f.map(i => Q[i]); if (((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0) !== !!(o && o.abajo)) q = [q[0], q[2], q[1]]; B.tri(...q.map(k => p3(P(...k), val(zf, ...k))), q.flatMap(k => [(k[0] * cr + k[1] * sr) / t, (k[1] * cr - k[0] * sr) / t])); } };
  /* remate oscuro de los muros: canto y tapa */
  const remate = (Q, z, cerr) => { const a = corre(Q, .07, cerr), b = corre(Q, -.2, cerr); mur(mRem, a, z - .06, z + .09, 3, cerr); mur(mRem, a, z - .06, z - .06, 3, cerr); const B = O.buf(mRem), n = cerr ? Q.length : Q.length - 1; for (let i = 0; i < n; i++) { const j = (i + 1) % Q.length; for (const [z1, s] of [[z + .09, 1], [z - .06, 0]]) { const q = [a[i], a[j], b[j], b[i]].map(k => p3(P(...k), z1)); B.quad(...(s ? q : q.reverse()), [0, 0, 1, 0, 1, .1, 0, .1]); } } mur(mRem, b.slice().reverse(), z - .45, z + .09, 3, cerr); };
  /* volumen: muros, remate y cubierta hundida tras el antepecho */
  const vol = (Q, z1, mat, z0, cub, t) => { mur(mat, Q, z0 === undefined ? zb : z0, z1, 0, true); remate(Q, z1, true); plano(cub || mCub, Q, z1 - .35, t || 6); };
  const caja = (mat, u, v, z, a, b, h, sombra, G2) => box((G2 || O).parts, P(u, v), z, a, b, h, EU, mat, sombra), poste = (mat, u, v, z, r, h, seg) => cyl(O.parts, P(u, v), z, r, r, h, mat, seg || 8);
  /* vano pegado a un muro, con su marco: centro en el muro, hacia fuera (nu, nv) */
  const vano = (mat, c, nr, a, z0, h, t, marco) => { const d = [-nr[1], nr[0]], p = (s, w) => [c[0] + d[0] * s + nr[0] * w, c[1] + d[1] * s + nr[1] * w], B = O.buf(mat, false), q = [p(-a / 2, .03), p(a / 2, .03)]; B.quad(p3(P(...q[0]), z0), p3(P(...q[1]), z0), p3(P(...q[1]), z0 + h), p3(P(...q[0]), z0 + h), [0, 0, a / t[0], 0, a / t[0], h / t[1], 0, h / t[1]]);
    if (marco) for (const [s, z, w, k] of [[0, z0 + h, a + .16, .08], [0, z0 - .08, a + .24, .08], [-a / 2 - .04, z0, .08, h], [a / 2 + .04, z0, .08, h]]) { const e = p(s, .05); box(O.parts, P(...e), z, w, .14, k, [d[0] * EU[0] + d[1] * EV[0], d[0] * EU[1] + d[1] * EV[1]], marco, false); } };

  /* ── 1. los volúmenes ── */
  vol([[-28.2, 2.5], [-3.6, 2.5], [-3.6, 13.1], [-16, 13.1], [-16.1, 10.9], [-28.1, 10.9]], 1381.3, mBla);
  vol([[-10.2, .35], [-3.6, .35], [-3.6, 2.5], [-10.2, 2.5]], 1377.5, mBla);
  vol([[-3.6, 2.5], [-1, 2.5], [-1, 7.3], [-3.6, 7.3]], 1382.6, mBla);
  vol([[-1, 2.52], [3.5, 2.52], [3.5, 7.3], [-1, 7.3]], 1386.5, mBla, 1375.8);
  vol([[3.5, 2.54], [12, 2.54], [12, 7.3], [3.5, 7.3]], 1381.2, mBla, 1375.8);
  { const Q = [...arco(RA, 88, 178, 30), [-4.2, 7.3], [15.7, 7.3]];   /* el abanico: el arco baja al jardín; la cuerda queda sobre el vestíbulo */
    const arc = Q.slice(0, 31); mur(mBla, arc.concat([[-4.2, 7.3]]), zb, 1385.1); mur(mBla, [[-4.2, 7.3], [15.7, 7.3]], 1375.8, 1385.1); remate(arc.concat([[-4.2, 7.3], [12, 7.3]]), 1385.1); plano(mCub, Q, 1384.75, 6);
    mur(mBla, arco(12, 178, 88, 20), 1384.7, 1385.25); mur(mBla, arco(11.8, 88, 178, 20), 1384.7, 1385.25); { const a = arco(12, 88, 178, 20), b = arco(11.8, 88, 178, 20), B = O.buf(mLis); for (let k = 0; k < 20; k++) B.quad(p3(P(...a[k]), 1385.25), p3(P(...a[k + 1]), 1385.25), p3(P(...b[k + 1]), 1385.25), p3(P(...b[k]), 1385.25), [0, 0, 1, 0, 1, .1, 0, .1]); }
    for (let a = 94; a < 176; a += 11.5) for (const [r0, r1, h] of [[12.1, RA - .25, .42], [4.8, 11.7, .28]]) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); beam(O.parts, p3(P(CU + c * r0, CV + s * r0), 1384.75 + h / 2), p3(P(CU + c * r1, CV + s * r1), 1384.75 + h / 2), .3, h, mGrJ); }
    plano(mCin, [[-3.4, 9.2], [.2, 9.2], [.2, 12.6], [-2.7, 12.6]], 1385.1, 2.2); }
  { const Q = arco(4.6, 0, 345, 23); mur(mBla, Q, 1376.8, 1385.9, 0, true); remate(Q, 1385.9, true); plano(mCub, Q, 1385.55, 6); }   /* el cilindro */
  vol(SALA, 1385.2, mBla, undefined, mTeja, 4);
  { const uR = tabla([[6.5, 39.6], [14, 36.8], [19.1, 34.9], [23.6, 32.8], [29.4, 30.7], [35, 29.1]]); for (let v = 8.2; v < 34.6; v += 1.45) if (v < 27 || v > 30.2) beam(O.parts, p3(P(v < 12 ? 20.6 : 16.9, v), 1385), p3(P(uR(v) - .3, v), 1385), .22, .3, mGrJ, false); plano(mTras, [[16.9, 27.6], [30.9, 27.6], [30.3, 29.8], [16.9, 29.8]], 1385.02, 4); for (const [u, v] of [[22, 15], [28, 20], [25, 32.5]]) caja(mAce, u, v, 1385, 1.8, 1.3, .9); }

  /* ── 2. fachada: faja, cinta, segunda faja ── */
  mur(mAma, [...FAJA, [15.9, 0]], ZB, ZL); mur(mAma, [[15.9, 0], [24.1, 0]], 1376.3, ZL); mur(mAma, [[24.1, 0], ...CURVA], zb, ZL);
  remate([...FAJA, ...CURVA], ZL); plano(mLis, [[-1.5, 1.32], [-1.3, .8], [-.9, .4], [-.4, .1], [0, 0], [15.9, 0], [15.9, 1.32]], ZB, 3, { abajo: true });
  plano(mCub, [[13, .1], ...CURVA.map(q => [q[0] - .15, q[1] + .1]), [13, 6.5]], ZL - .3, 6);
  mur(mAma, [...FAJA, [13, 0], [13, 2.6]], ZV, ZA); mur(mAma, [...FAJA, [-.3, .02]], ZL, ZV); mur(mAma, [[-.3, 0], [-.3, .5]], ZL, ZV); mur(mAma, [[11.5, .5], [11.5, 0], [13, 0], [13, 2.6]], ZL, ZV); plano(mLis, [[-.3, 0], [11.5, 0], [11.5, .5], [-.3, .5]], ZV, 3, { abajo: true }); plano(mRem, [[-.3, 0], [11.5, 0], [11.5, .5], [-.3, .5]], ZL + .02, 3);
  remate([...FAJA, [13, 0], [13, 2.6]], ZA); plano(mCub, [[-1.4, 2.5], [-1.4, 1.3], [-.8, .5], [0, .1], [12.9, .1], [12.9, 2.5]], ZA - .3, 6);
  { const B = O.buf(mCin, false); B.quad(p3(P(-.3, .5), ZL), p3(P(11.5, .5), ZL), p3(P(11.5, .5), ZV), p3(P(-.3, .5), ZV), [0, 0, 11.8 / 2.2, 0, 11.8 / 2.2, 1, 0, 1]); }
  /* el cuerpo alto del teatro */
  { const Q = [[18.4, 6.5], [18.4, 2.9], [28.8, 2.9], [29.7, 3.2], [30.4, 3.6], [31, 4.2], [31.5, 4.9], [31.8, 5.6], [32, 6.5]]; mur(mAma, Q, ZL - .4, 1380.8); remate(Q, 1380.8); plano(mCub, Q, 1380.5, 6); vano(mVen, [25, 2.9], [0, -1], 2, ZL + .05, 1.15, [1.1, 1.15], mNeg); poste(mNeg, 20.4, 2.75, ZL, .04, .7); }
  { const f = [[14.3, 1], [17.6, 1]]; for (const [u] of f) { const a = Math.acos((u - CU) / 4.6), n = [Math.cos(a), -Math.sin(a)]; vano(mPers, [CU + n[0] * 4.62, CV + n[1] * 4.62], n, 1.05, 1378.35, .55, [1, .28], mNeg); } }
  vano(mVen, [30.9, 6.5], [0, -1], .55, 1382, .6, [1.1, 1.15], mNeg); vano(mPers, [20.2, 6.5], [0, -1], 1, 1382.6, .5, [1, .28], mNeg);
  /* dibujo rojizo en lo alto del cilindro */
  { const B = O.buf(std(0xc4604a, { side: DS, roughness: .8 }), false), r = 4.66, q = (a, z) => p3(P(CU + Math.cos(a) * r, CV + Math.sin(a) * r), z); const T = [[-2.45, 1382.4, -2.2, 1384.9], [-2.2, 1384.9, -1.95, 1383], [-1.95, 1383, -1.7, 1385.2], [-1.7, 1385.2, -1.42, 1382.8], [-2.3, 1383.3, -1.55, 1384.1], [-2.4, 1382.2, -1.4, 1382.9]]; for (const [a, z, b, y] of T) for (let k = 0; k < 4; k++) { const a0 = lerp(a, b, k / 4), a1 = lerp(a, b, (k + 1) / 4), z0 = lerp(z, y, k / 4), z1 = lerp(z, y, (k + 1) / 4); B.quad(q(a0, z0 - .09), q(a1, z1 - .09), q(a1, z1 + .09), q(a0, z0 + .09), [0, 0, 1, 0, 1, 1, 0, 1]); } }

  /* ── 3. planta baja del museo: muro blanco remetido, puertas y ventana ── */
  const VM = 1.3, D0 = 1.9, D1 = 6.6, HD = 2.45; mur(mBla, [[-1.5, 2.5], [-1.5, VM], [D0, VM]], ZF - .6, ZB); mur(mBla, [[D0, VM], [D1, VM]], ZF + HD, ZB); mur(mBla, [[D1, VM], [12, VM]], ZF - .6, ZB); mur(mBla, [[12, VM], [13.1, VM]], ZF - .6, 1373.7); mur(mBla, [[12, VM], [13.1, VM]], 1375.05, ZB); mur(mBla, [[13.1, VM], [15.9, VM], [15.9, 0]], ZF - .6, ZB + 1);
  vano(mVen, [12.55, VM + .12], [0, -1], 1.1, 1373.7, 1.35, [1.1, 1.35]); for (const [u, a, z, h] of [[11.92, .16, 1373.6, 1.55], [13.18, .16, 1373.6, 1.55], [12.55, 1.42, 1373.54, .16], [12.55, 1.42, 1375.05, .16]]) caja(mGra, u, VM - .03, z, a, .3, h);
  { /* cinco hojas de perfil oscuro con sus franjas naranjas; la del medio, abierta */
    const w = (D1 - D0) / 5, B = Om.buf(mCri, false), Bn = Om.buf(mNar, false), hoja = (a, b) => { const e = [(b[0] - a[0]) / w, (b[1] - a[1]) / w], dir = [e[0] * EU[0] + e[1] * EV[0], e[0] * EU[1] + e[1] * EV[1]], q = (s, z) => p3(P(a[0] + e[0] * s, a[1] + e[1] * s), z), sg = (s, z, l, h) => box(O.parts, P(a[0] + e[0] * s, a[1] + e[1] * s), z, l, .06, h, dir, mBro, false); sg(.05, ZF, .09, HD); sg(w - .05, ZF, .09, HD); sg(w / 2, ZF, w, .2); sg(w / 2, ZF + 2.1, w, .08); sg(w / 2, ZF + HD - .09, w, .09); sg(w - .14, ZF + .95, .04, .5);
      B.quad(q(.09, ZF + .2), q(w - .09, ZF + .2), q(w - .09, ZF + HD - .09), q(.09, ZF + HD - .09), [0, 0, 1, 0, 1, 1, 0, 1]); for (const z of [1.02, 1.42]) Bn.quad(q(.09, ZF + z), q(w - .09, ZF + z), q(w - .09, ZF + z + .07), q(.09, ZF + z + .07), [0, 0, 1, 0, 1, 1, 0, 1]); };
    for (let k = 0; k < 5; k++) { const a = [D0 + k * w, VM + .05]; if (k === 2) hoja(a, [a[0] + w * .17, a[1] + w * .985]); else hoja(a, [a[0] + w, a[1]]); } caja(mBro, (D0 + D1) / 2, VM + .05, ZF + HD - .02, D1 - D0, .14, .1, false); }
  { /* el vestíbulo */
    const a = -.9, b = 11.1, f = 9, y = 1375.5; plano(mBaI, [[a, VM], [b, VM], [b, f], [a, f]], ZF + .015, 1.2, { sin: 1 }); plano(mBal, [[-1.5, VG], [U1, VG], [U1, VM], [-1.5, VM]], ZF + .015, 1.2, { sin: 1 }); plano(mInt, [[a, VM], [b, VM], [b, f], [a, f]], y, 3, { abajo: true });
    mur(mInt, [[a, VM + .04], [a, f], [b, f], [b, VM + .04]].reverse(), ZF, y); mur(mInt, [[b, VM + .04], [D1, VM + .04]], ZF, y); mur(mInt, [[D0, VM + .04], [a, VM + .04]], ZF, y); mur(mInt, [[D1, VM + .04], [D0, VM + .04]], ZF + HD, y);
    for (const u of [1.6, 5, 8.4]) for (const v of [3.4, 6.6]) caja(mLuzI, u, v, y - .05, 1.2, .3, .05, false, Om);
    caja(mMad, 8.7, 4.6, ZF, .7, 3, 1.05); caja(mNeg, 8.7, 4.6, ZF + 1.05, .85, 3.15, .05); caja(mNeg, 8.85, 4.1, ZF + 1.1, .06, .5, .38, false); for (const [u, v] of [[3.4, 5.4], [4.6, 5.4]]) { caja(mNeg, u, v, ZF + .4, 1.1, .5, .1); caja(mAce, u, v, ZF, .9, .08, .4, false); } for (const u of [.2, 10.3]) { cyl(O.parts, P(u, 8.2), ZF, .28, .34, .6, mPie, 14); } }

  /* ── 4. el pórtico del teatro ── */
  { const a = 15.9, b = 24.1, z1 = 1376.3, F = 1.25, m = .6; mur(mGra, [[a, 0], [a + m, 0], [a + m, F]], ZT - .8, z1 - m, 2.4); mur(mGra, [[b - m, F], [b - m, 0], [b, 0]], ZT - .8, z1 - m, 2.4); mur(mGra, [[a, 0], [b, 0]], z1 - m, z1, 2.4); plano(mGra, [[a + m, 0], [b - m, 0], [b - m, F], [a + m, F]], z1 - m, 1.2, { abajo: true }); mur(mGra, [[a - .03, .5], [a - .03, 0]], ZT - .8, z1, 2.4);
    mur(mBla, [[a + m, F], [b - m, F]], ZT - .5, z1 - m); plano(mAnd, [[a - .4, -1.6], [b + .1, -1.6], [b + .1, 0], [b - m, 0], [b - m, F], [a + m, F], [a + m, 0], [a - .4, 0]], ZT + .02, 1.6, { sin: 1 });
    /* puerta de vidrio entornada, al oriente */
    caja(mNeg, 22.55, F - .05, ZT, 1.5, .1, 2.35); caja(mLis, 22.25, F - .14, ZT + .05, .85, .06, 2.2, false); caja(mAce, 21.95, F - .19, ZT + 1, .04, .05, .4, false);
    /* murete de piedra oscura y rampa desde el atrio */
    const zM = u => (u < 15.5 ? lerp(ZF + .35, ZT + .5, (u - 11.8) / 3.7) : ZT + .5), B = O.buf(mPie); for (let u = 11.65; u < 23.4; u += 1.185) B.wall(P(u, -1.8), P(u + 1.185, -1.8), zM(u), zM(u + 1.185), zS(u) - .5, zS(u) - .5, .3, 2); mur(mPie, [[11.65, -1.65], [11.65, -1.95]], ZF - .8, ZF + .35);
    { const Q = [[U1, -1.65], [15.5, -1.65], [15.5, VM], [U1, VM]]; plano(mAnd, Q, u => lerp(ZF, ZT, (u - U1) / (15.5 - U1)) + .02, 1.6, { sin: 1 }); } plano(mAnd, [[24.2, -2.2], [25.4, -2.2], [25.4, -.1], [24.2, -.1]], (u, v) => zFrente(u, v) + .03, 1.6, { sin: 1 }); }

  /* ── 5. ala occidental y anexo: vanos y reja ── */
  for (const [u, a] of [[-4.75, 1.25], [-2.35, 1]]) vano(mVen, [u, 2.5], [0, -1], a, 1378.4, 1.2, [1.1, 1.2], mNeg); for (const [u, a] of [[-8.4, .95], [-4.6, .6]]) vano(mPers, [u, .35], [0, -1], a, 1375, .75, [1, .28], mNeg); vano(mPers, [-20, 2.5], [0, -1], 1, 1378.6, .75, [1, .28], mNeg);
  for (const u of [-9.4, -5.2]) { const p = P(u, .2); cyl(O.parts, p, 1377, .05, .05, .16, mAce, 8, false); }
  { const v = -2.6, h = u => zS(u) + .55; for (let u = UO; u < -3.5; u += 1.28) O.buf(mBla).wall(P(u, v), P(Math.min(-3.4, u + 1.28), v), h(u), h(u + 1.28), zS(u) - .6, zS(u) - .6, .18, 4.8); for (let u = UO + .1; u < -3.4; u += .17) caja(mNeg, u, v, h(u) - .05, .045, .045, 1.35, false); for (let u = UO; u < -3.6; u += 2.55) { const w = Math.min(-3.4, u + 2.55); for (const d of [.12, 1.15]) beam(O.parts, p3(P(u, v), h(u) + d), p3(P(w, v), h(w) + d), .04, .05, mNeg, false); }
    plano(mPas, [[UO, -2.5], [-3.4, -2.5], [-3.4, .4], [-10.2, .4], [-10.2, 2.5], [UO, 2.5]], (u, w) => Math.max(suelo(...P(u, w)), zS(u) - .1) + .05, 3, { sin: 1 });
    /* terraza con sus matas */
    mur(mBla, [[-3.4, 2.5], [-3.4, -2.4], [U0, -2.4], [U0, VG]], (u, w) => zS(u) - .6, ZF + .35); plano(mAnd, [[-3.4, -2.4], [U0, -2.4], [U0, VG], [-1.5, VG], [-1.5, 2.5], [-3.4, 2.5]], ZF + .02, 1.6, { sin: 1 }); for (let u = -3.3; u <= U0; u += .17) caja(mNeg, u, -2.4, ZF + .3, .04, .04, .75, false); beam(O.parts, p3(P(-3.4, -2.4), ZF + 1.05), p3(P(U0, -2.4), ZF + 1.05), .05, .05, mNeg); for (let w = -2.3; w < .3; w += .17) caja(mNeg, -3.4, w, ZF + .3, .04, .04, .75, false); beam(O.parts, p3(P(-3.4, -2.4), ZF + 1.05), p3(P(-3.4, .3), ZF + 1.05), .05, .05, mNeg);
    for (const [u, w] of [[-2.9, -1.8], [-2.1, -1.9], [-1.2, -1.9], [-2.8, .6]]) { cyl(O.parts, P(u, w), ZF, .18, .24, .42, std(0xa5573a), 12); for (let k = 0; k < 9; k++) { const a = k * .7 + u, p = P(u, w); beam(Om.parts, p3(p, ZF + .4), [p[0] + Math.cos(a) * .32, p[1] + Math.sin(a) * .32, ZF + .85 + (k % 3) * .16], .07, .015, std([0x4b7a33, 0x679a42, 0x3a642b][k % 3]), false); } } }

  /* ── 6. el frente: gradas, andén, bahía, materas ── */
  { caja(mAnd, (U0 + U1 + .15) / 2, VG + .15, ZF - 1.2, U1 - U0 + .15, .3, 1.2, false);
    for (let k = 0; k < 5; k++) { const z = ZF - .15 * (k + 1); caja(mAnd, (U0 + U1 + .15) / 2, VG - .15 - k * .3, z - 1, U1 - U0 + .15, .3, 1, false); caja(mBorC, (U0 + U1) / 2, VG - .29 - k * .3, z - .035, U1 - U0, .03, .04, false); }
    const faja = (mat, u0, u1, f0, f1, dz, t, o) => { const n = Math.ceil((u1 - u0) / 2.4), B = O.buf(mat, false, o || 0), h = dz; for (let k = 0; k < n; k++) { const a = lerp(u0, u1, k / n), b = lerp(u0, u1, (k + 1) / n), q = [[a, f0(a)], [b, f0(b)], [b, f1(b)], [a, f1(a)]]; B.quad(...q.map(w => p3(P(...w), zS(w[0]) + h)), q.flatMap(w => [w[0] / t, w[1] / t])); } };
    const borde = (Q, h, w, mat, base) => { for (let i = 0; i < Q.length - 1; i++) { const l = Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]), n = Math.ceil(l / 2.4); for (let k = 0; k < n; k++) { const a = mix(Q[i], Q[i + 1], k / n), b = mix(Q[i], Q[i + 1], (k + 1) / n); O.buf(mat || mBorC).wall(P(...a), P(...b), zS(a[0]) + h, zS(b[0]) + h, zS(a[0]) - .3, zS(b[0]) - .3, w || .16, 2); } } };
    const UB = -4.8, UF = 35.2, e = u => ve(u) - .05;
    faja(mBah, UB, UF, e, vb, .06, 3); if (!W.andenAmericas) { faja(mAnd, 35.4, 43.4, u => ve(u) + .05, u => ve(u) + 2, .17, 1.6); borde([[35.4, ve(35.4)], [43.4, ve(43.4)]], .19); }   /* empalme con el andén del barrio; sobra si otro módulo hace la avenida */
    faja(mAnd, UB, 38.5, vb, u => (u < U0 ? -2.4 : u < U1 ? VG - 1.4 : u < 25.4 ? -1.75 : vb(u) + 1.7), .17, 1.6); borde([[UB, vb(UB) + .05], [UF, vb(UF) + .05]], .19);
    /* al occidente: franja de pasto con su bordillo y andén contra la reja */
    faja(mPas, UO, UB, e, u => ve(u) + 1.7, .15, 3); faja(mAnd, UO, UB, u => ve(u) + 1.7, () => -2.55, .17, 1.6); borde([[UO, ve(UO)], [UB, ve(UB)], [UB, vb(UB)]], .19); borde([[UO, ve(UO) + 1.7], [UB, ve(UB) + 1.7]], .19, .1);
    /* al oriente: pasto de las palmas entre andén y muro curvo */
    { const Q = [[25.4, vb(25.4) + 1.7], [38.6, vb(38.6) + 1.7], [40.1, 2], [40.1, 6.6], [35.1, 6.6], ...CURVA.slice(0, -1).reverse(), [25.4, 0]]; plano(mPas, Q, (u, v) => Math.max(zS(u) + .24, v > 3 ? suelo(...P(u, v)) + .05 : 0), 3, { sin: 1 }); borde([[25.4, -.1], [25.4, vb(25.4) + 1.7], [38.6, vb(38.6) + 1.7], [40.1, 2], [40.1, 6.5]], .32, .22); }
    /* materas de la bahía, con bordillo amarillo y negro */
    for (const [a, b, d] of [[11.7, 14.2, .5], [19.2, 22, .1], [29.8, 32.4, .3], [33.2, 35.5, .1]]) { const s = .9, Q = [[a, vb(a)], [a + s, ve(a) + d], [b + s * .4, ve(b) + d], [b, vb(b)]]; borde(Q, .24, .2, mBor); plano(mPas, Q, u => zS(u) + .2, 3, { sin: 1 }); }
    /* rayas de los cupos, en diagonal, y el de movilidad reducida */
    const raya = (u, mat, w) => { const a = [u, vb(u) - .15], b = [u + 2.6, ve(u) + .7], d = .06 * (w || 1); O.buf(mat, false, 3).quad(...[[a[0] - d, a[1]], [b[0] - d, b[1]], [b[0] + d, b[1]], [a[0] + d, a[1]]].map(q => p3(P(...q), zS(q[0]) + .075)), [0, 0, 1, 0, 1, 1, 0, 1]); };
    for (const u of [-3.4, -.5, 2.4, 5.3, 8.2, 22.7, 25.5, 28.3]) raya(u, mPiA); for (const u of [14.5, 17.2]) raya(u, mPin, 1.6); MUSA.silla = true; }

  /* ── 7. costado oriental: portón y tapia con el mural; atrás, vanos del abanico y del ala (estimados) ── */
  { for (let u = 35.4; u < 39.8; u += .15) caja(mNeg, u, 6.2, zS(u) - .1, .05, .05, 2.35, false); caja(mNeg, 37.6, 6.42, 1374, 4.5, .1, 2.5); caja(mNeg, 37.6, 6.2, 1376.5, 4.5, .12, .12, false); mur(mBla, [[40, 6.55], [45.3, 6.9]], zb, 1377.4); remate([[40, 6.55], [45.3, 6.9]], 1377.4); }
  for (const z of [1382.2, 1378.4, 1374.6]) for (let k = 0; k < 9; k++) { if ((k + (z > 1380)) % 3 === 0) continue; const a = (99 + k * 9) * Math.PI / 180, n = [Math.cos(a), Math.sin(a)]; vano(z < 1376 && k % 2 ? mPers : mCin, [CU + n[0] * (RA - .02), CV + n[1] * (RA - .02)], n, 2.4, z, 1.25, z < 1376 && k % 2 ? [1, .28] : [2.2, 1.25], mNeg); }
  for (const [u, v, z] of [[-6.5, 13.1, 1378.2], [-10, 13.1, 1378.2], [-13.4, 13.1, 1378.2], [-6.5, 13.1, 1374.2], [-12, 13.1, 1374.2], [-19.5, 10.9, 1378.2], [-24, 10.9, 1378.2], [-22, 10.9, 1374.2]]) vano(mVen, [u, v], [0, 1], 1.6, z, 1.2, [1.1, 1.2], mNeg);

  /* ── 8. letras, carteles, cuadros, soportes de bicicletas, carros y luces ── */
  { const A = calcas(), m = A.mat(.9), B = Om.buf(m, false); NOCHE.push(m); const cal = (k, u, v, z, nr, s) => { const [a, h] = A.m[k], e = s || 1, n = nr || [0, -1], d = [-n[1], n[0]], p = t => P(u + d[0] * a * e * t, v + d[1] * a * e * t); B.quad(p3(p(-.5), z), p3(p(.5), z), p3(p(.5), z + h * e), p3(p(-.5), z + h * e), A.uv(k)); };
    for (const w of [.02, .045, .07]) { cal('museo', 4.5, -w, 1375.85); cal('teatro', 20.3, -w, 1376.52); } cal('dir', 4.3, VM - .02, ZF + HD + .12); cal('cartelA', -.35, VM - .03, ZF + .75); cal('cartelB', 1.2, VM - .03, ZF + .75, null, 1); cal('placa', 7.45, VM - .03, ZF + 1.1); cal('cartelT', 20, 1.21, ZT + .95); caja(mNeg, 20, 1.24, ZT + .9, 2, .05, 1.3, false); cal('cartelB', 17.4, 1.2, ZT + .7, null, .85); cal('mural', 42.65, 6.66, zS(42) + .1);
    [[1.3, 9], [4.2, 9], [7, 9]].forEach(([u, v], k) => cal('q' + k, u, v - .03, ZF + 1)); cal('q3', -.87, 5, ZF + 1, [1, 0]); cal('q4', 11.07, 6.6, ZF + 1, [-1, 0]);
    { const a = A.uv('silla'), q = [[15.55, -7.3], [17.05, -7.3], [17.05, -5.55], [15.55, -5.55]]; B.quad(...q.map(k => p3(P(k[0] + .3, k[1] + .35), zS(k[0]) + .085)), a); }
    for (let k = 0; k < 8; k++) { const g = new THREE.TorusGeometry(.3, .022, 6, 12, Math.PI), t = new THREE.Mesh(g, mNeg), p = P(-1.1 + k * .36, .85); t.position.set(p[0], ZF + .05, -p[1]); t.rotation.y = Math.atan2(EV[1], EV[0]); t.updateMatrix(); t.matrixAutoUpdate = false; Om.parts.add(t); } caja(mNeg, .2, 1.14, ZF, 2.9, .04, .06, false); }
  { const D = [-.77, .64], dir = [D[0] * EU[0] + D[1] * EV[0], D[0] * EU[1] + D[1] * EV[1]]; for (const u of [.6, 6.4, 9.3, 26.6]) { poner(P(u, (ve(u) + vb(u)) / 2 + .05), dir, zS(u) + .06); MUSA.carros++; } }
  for (const [u, v] of [[-5.6, -6.6], [18.9, -7.1], [32.8, -5.2]]) { const p = P(u, v), z = zS(u); K.luminaria(p, z, [-EV[0], -EV[1]], 8, 1.7, mAce); LUCES.push([p[0] - EV[0] * 1.7, p[1] - EV[1] * 1.7, z, 9]); }
  for (const u of [-.5, 9]) caja(O.M.luz, u, .7, ZB - .05, .5, .16, .05, false); for (const u of [18, 22]) caja(O.M.luz, u, .6, 1375.66, .5, .16, .05, false); for (const [u, v, r, z] of [[4.2, -.4, 5, ZF], [20, -.6, 4.5, ZT]]) { const p = P(u, v); LUCES.push([p[0], p[1], z - .2, r]); }
  K.charcos(LUCES); O.extra[O.extra.length - 1].traverse(o => { if (!o.isMesh) return; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = -q.getZ(i); if (uv(x, y)[1] < VG - 1.6) q.setY(i, suelo(x, y) + .5); } q.needsUpdate = true; });   /* los charcos de la calle siguen su pendiente */

  const gg = O.fin(), gm = Om.fin(), root = new THREE.Group(); root.name = 'museo-arte'; gg.traverse(o => { if (o.isMesh) o.userData.lejos = 3000; }); gm.traverse(o => { if (o.isMesh) { o.userData.lejos = 600; o.userData.sinChoque = true; } }); root.add(gg, gm);
  root.traverse(o => { if (o.isMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); MUSA.tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  TRK.nightMats = (TRK.nightMats || []).concat(NOCHE); G.scene.add(root); MUSA.group = root; MUSA.ready = true;
}
