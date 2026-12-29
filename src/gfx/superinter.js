/* Super Inter de Playa Rica (Dosquebradas, avenida del Ferrocarril con calle 34) y las bodegas que comparten su nave, frente a la
   estación Dosquebradas del tren.
   · Planta, alero, pie del muro y muro de la avenida: IGAC 1:1.000 y OpenStreetMap (superinterdata.js, de tools/superinter.py).
   · Fachadas: Street View de marzo de 2026 (avenida), mayo de 2024 (esquina) y marzo de 2024 (calle 34 y calle de atrás). El aviso es el
     de 2026: placa blanca con «INTER» en azul. En 2024 era el óvalo «Super INTER Vecino».
   · La tienda: muro rojo con franja azul, verde y amarilla que dobla por la calle 34, hastiales de ventana ojival, cortinas metálicas
     entre pilares, marquesina de lámina, chaflán y aleta alta con su hueco ovalado; al lado, el local «Todo Llaves».
   · Las bodegas: marcos lila con portón verde, hastiales blancos, cajas ocre, cuerpos de vidrio oscuro y el aviso «MERCATALLER».
   · El frente: la calle de servicio y el parqueadero van más bajos que la avenida, tras un muro con baranda amarilla. En el juego la vía
     del tren ocupa el separador y corre la calzada unos 4 m al occidente, así que esa franja es 4 m más angosta que la real.
   Estimado: el reparto de las bodegas pasado Mercataller y por la calle de atrás, el norte de la nave, carros, motos y matas. */
import * as THREE from 'three';
import { lerp, clamp, smooth } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { beam, box, cyl, drape } from './victoria.js';
import { Obra, Mascara, dentro, bbox, caja, rnd, suelo } from './bloques.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO, auto } from './coomnes.js';
import { arbol } from './arboles.js';
import { SINTER as D } from './superinterdata.js';

export const SINT = { ready: false, group: null, tri: 0, mallas: 0, arboles: 0, carros: 0, motos: 0, ocultos: 0, vias: 0 };

/* ───────── ejes: u de atrás hacia la avenida, v al nororiente; w: metros por delante de la fachada ───────── */
const M0 = D.marco, UX = M0.ux, UY = M0.uy, DU = [UX, UY], DV = [-UY, UX];
const P = (u, v) => [M0.x + u * UX - v * UY, M0.y + u * UY + v * UX], uv = (x, y) => [(x - M0.x) * UX + (y - M0.y) * UY, -(x - M0.x) * UY + (y - M0.y) * UX];
const V0 = D.tienda[2][1], VT = D.tienda[3][1], U0 = D.tienda[2][0], SES = (D.tienda[3][0] - U0) / (VT - V0), VN = 133, VF = D.fondo - .8;
const uF = v => U0 + (v - V0) * SES, F = (v, w) => P(uF(v) + w, v), DF = (() => { const a = F(0, 0), b = F(100, 0); return [(b[0] - a[0]) / 100, (b[1] - a[1]) / 100].map(q => q / Math.hypot(b[0] - a[0], b[1] - a[1]) * 100); })(), NF = [DF[1], -DF[0]];
const E1 = [57, .7], NAVE = [[0, 0], E1, [U0, V0], [uF(VN), VN], [uF(VN) - 5, VN + 5.8], [0, VF]].map(q => P(q[0], q[1]));
const WL = 12.3, WA = 15.1;                                     /* el muro de la calle de servicio y el borde de la avenida */
const HP = 7.6, ZS = 1429.4;                                    /* alto del muro (alero del IGAC menos suelo) y piso de la tienda */
const p3 = (p, z) => [p[0], p[1], z], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/* ───────── el suelo ───────── */
const zl = v => 1429.25 + Math.max(0, v - 30) * .0115, piso = v => (v < VT ? ZS : zl(v) + .12), atras = v => 1424.6 + v * .0186, pie = u => lerp(1426.2, 1429.25, clamp(u / 57, 0, 1));
function alto(x, y, z) {
  const [u, v] = uv(x, y), w = u - uF(v);
  if (w > WL + .2) return z;
  if (u >= 0 && v >= 0 && v <= VF && w <= 0) return lerp(atras(v), zl(v), clamp(u / 58, 0, 1));
  if (u > 40 && w > -30 && v > -13 && v < 158 && (w > 0 || v < 0 && u > 57 || v > VF - 9 && u > 50)) { const k = smooth(-12, -1, v) * (1 - smooth(142, 157, v)); return lerp(z, zl(v), k); }
  if (v < 0 && v > -9 && u >= -6) return lerp(z, Math.max(z, pie(u)), smooth(-6.4, -.6, v) * smooth(-6, 2, u));
  if (u < 0 && u > -44 && v > -14 && v < 158) return lerp(z, Math.max(z, atras(v)), (1 - smooth(16, 42, -u)) * smooth(-12, 4, v) * (1 - smooth(140, 156, v)));
  return z;
}
const enFrente = (x, y, a, b) => { const q = uv(x, y), w = q[0] - uF(q[1]); return q[1] > a && q[1] < b && w > 0 && w < WA; };
const dentroMuro = (x, y) => { const q = uv(x, y), w = q[0] - uF(q[1]); return q[1] > 3 && q[1] < 141 && w > WL - 4 && w < WL + 1.6; };
const PADP = [P(-46, -16), P(96, -16), P(96, 162), P(-46, 162)], BB = bbox(PADP, 0);
export function padSuperInter() {
  const pad = { x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], calles: true, top: alto, cut: (x, y, z) => { const t = alto(x, y, z); return dentro(x, y, NAVE) ? t - .7 : enFrente(x, y, -1, 146) ? (dentroMuro(x, y) ? Math.min(t, zl(uv(x, y)[1])) - 1.1 : t - .5) : t; } };
  (W.pads = W.pads || []).push(pad); SINT.pad = pad;
}

/* ───────── antes de levantar la ciudad ───────── */
export function prepSuperInter() {
  if (!SINT.pad || !W.ways || !W.bHide || !W.cellPT) return;
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && W.bCx[b] > BB[0] && W.bCx[b] < BB[2] && dentro(W.bCx[b], W.bCy[b], NAVE)) { W.bHide[b] = 1; SINT.ocultos++; }
  /* la carrera 10 (la calle de servicio) se tiende aquí con su muro: el mapa la deja pegada a la avenida */
  const mia = (x, y) => enFrente(x, y, -2, 146), gancho = (Q, k) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || mia(x, y); };
  for (const Q of W.ways) { if (Q.rio || Q.cls !== 2) continue; const n = Q.length / 2; let t = 0; for (let k = 0; k < n && !t; k++) if (enFrente(Q[k * 2], Q[k * 2 + 1], 0, 146)) t = 1; if (!t) continue; SINT.vias++; for (const k of ['sinCalzada', 'sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k); if (Q.lift) for (let k = 0; k < n; k++) if (mia(Q[k * 2], Q[k * 2 + 1])) Q.lift[k] = 0; }
  const m = new Mascara(BB[0], BB[1], BB[2], BB[3], 2); m.poli([P(-2, -8.5), P(59, -8.5), P(uF(0) + WA, -7), P(uF(146) + WA, 146), P(-2, 146)], .5); m.aplica();
  const pon = (u, v, h, e) => { const p = P(u, v); arbol(p[0], p[1], h, e); SINT.arboles++; };
  for (const [u, v, h, e] of [[9, -4.6, 6, 'almendro'], [21, -5, 5.6, 'mango'], [33, -4.8, 6.2, 'almendro'], [41, -5.2, 5.4, 'mango'], [61.8, -5.4, 6.2, 'almendro'], [uF(62.5) + 1.2, 62.5, 8.5, 'real'], [uF(128) + 3, 143.5, 6, 'mango'], [52, 146, 7, 'mango'], [20, 148, 7, 'ficus'], [-4, -5, 7, 'mango']]) pon(u, v, h, e);
  SINT.listo = true;
}

/* ───────── calcas ───────── */
const ROJ = '#c23a36', ROS = '#a92e2b', LZ = ['#d9b583', '#a9b0c4', '#d9b583'], rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const TIPOS = { vid: 4, gri: 5.6, por: 6.5, gab: 6, oc: 4.5, bl: 3, mer: 6.5 }, HG = HP + 1.15;
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(3434);
  const poli = (T, Q, col) => { T.c.fillStyle = col; T.c.beginPath(); Q.forEach((q, k) => (k ? T.c.lineTo(T.X(q[0]), T.Y(q[1])) : T.c.moveTo(T.X(q[0]), T.Y(q[1])))); T.c.closePath(); T.c.fill(); };
  /* las letras van también en negro sobre la capa de luz, para que el aviso encendido se siga leyendo */
  const letra = (T, t, x, y, alto, col, peso, fam) => { T.texto(t, x, y, alto, col, peso, fam); const e = T.e; e.fillStyle = '#000'; e.textAlign = 'center'; e.textBaseline = 'alphabetic'; e.font = T.c.font; e.fillText(t, T.X(x), T.Y(y)); };
  const sucio = (T, x, y, a, b, n) => { for (let k = 0; k < n; k++) { const h = b * (.2 + R() * .8); T.r(x + R() * a, y + b - h, .04 + R() * .12, h, 'rgba(40,20,18,' + (.02 + R() * .05).toFixed(3) + ')'); } };
  const cortina = (T, x, y, a, b) => { T.r(x, y, a, b, '#b4b7b6'); for (let q = y; q < y + b; q += .1) T.r(x, q, a, .032, 'rgba(50,55,58,.34)'); const n = Math.max(1, Math.round(a / 1.7)); for (let k = 1; k < n; k++) T.r(x + a * k / n, y, .05, b, 'rgba(225,228,228,.75)'); T.r(x, y + b - .06, a, .06, 'rgba(0,0,0,.35)'); sucio(T, x, y, a, b, 26); };
  const franja = (T, x, y, a) => { T.r(x, y, a, .42, '#27499b'); T.r(x, y + .42, a, .05, '#d9c23a'); T.r(x, y + .47, a, .1, '#3c9152'); };
  const ojiva = (T, x, y, a, b, hueco) => { poli(T, [[x - .08, y - .06], [x + a + .08, y - .06], [x + a + .08, y + b * .74], [x + a / 2, y + b + .1], [x - .08, y + b * .74]], '#8d2027'); poli(T, [[x, y], [x + a, y], [x + a, y + b * .74], [x + a / 2, y + b], [x, y + b * .74]], hueco || '#4a2d25'); if (!hueco) for (let k = 1; k < 6; k++) { T.r(x + a * k / 6, y, .025, b * .76, '#2b1813'); T.r(x, y + b * k / 7, a, .025, '#6b4636'); } };
  const vidrio = (T, x, y, a, b, luz) => { T.grad(x, y, a, b, '#1a2024', '#4c5a61'); if (luz) T.luz(x, y, a, b, luz); };
  const reja = (T, x, y, a, b, n) => { for (let k = 0; k <= n; k++) T.rr(x + (a - .05) * k / n, y, .05, b, '#9a9d9c'); for (const f of [0, .55, 1]) T.rr(x, y + (b - .05) * f, a, .05, '#9a9d9c'); };
  const tienda = (T, x, y, a, b) => { T.grad(x, y, a, b, '#17120f', '#3b2f26'); T.luz(x, y, a, b, '#caa878'); T.r(x, y + b * .8, a, .06, '#e8dcc0'); for (let q = x + .15; q < x + a - .5; q += .62) { const h = b * (.35 + R() * .3); for (let j = 0; j < 4; j++) T.r(q, y + .15 + j * h / 4, .5, h / 5, ['#a8562f', '#c9b04a', '#8a3a34', '#4d7a54', '#c8c2b2'][(R() * 5) | 0]); } };
  const carritos = (T, x, n) => { for (let k = 0; k < n; k++) { const q = x + k * .62; T.rr(q, .55, .78, .5, '#c9252c'); for (let j = 1; j < 5; j++) T.r(q + j * .15, .57, .02, .46, 'rgba(90,10,14,.7)'); T.rr(q + .1, .12, .05, .45, '#8f9294'); T.rr(q + .62, .12, .05, .45, '#8f9294'); T.rr(q, .28, .72, .04, '#8f9294'); } };
  const cuadros = (T, xs, y) => { for (const x of xs) { T.r(x - .05, y - .05, .95, .85, ROS); T.r(x + .05, y + .02, .78, .7, '#cc3e46'); } };
  const muro = (T, a, y, b) => { T.r(0, y, a, b, ROJ); for (let k = 0; k < a * 9; k++) T.r(R() * a, y + R() * b, .1 + R() * .7, .05 + R() * .3, R() < .5 ? 'rgba(80,8,14,.05)' : 'rgba(255,150,140,.045)'); sucio(T, 0, y, a, b, a * 3 | 0); };
  const hastial = (T, x0, x1, y, zp, col) => poli(T, [[x0, y - .05], [x1, y - .05], [x1, y], [(x0 + x1) / 2, zp], [x0, y]], col);
  const Lf = dist(F(V0, 0), F(VT, 0)), Lc = dist(P(...E1), P(U0, V0));
  /* frente de la avenida, de sur a norte */
  A.add('frente', Lf, HG, 44, T => { muro(T, Lf, 0, HP); hastial(T, 0, 6.5, HP, HG, ROJ); hastial(T, 18.7, 25.3, HP, HG, ROJ);
    ojiva(T, 2.65, 6.1, 1.2, 1.75); ojiva(T, 21.4, 6.1, 1.2, 1.75); cuadros(T, [7.7, 9.3, 16, 17.3], 6.2);
    for (const [a, b] of [[.45, 6.2], [6.9, 13.05], [13.65, 18.65], [19.3, 24.8]]) cortina(T, a, 3.65, b - a, 1.72);
    franja(T, 0, 5.4, Lf); T.r(0, 3.4, 25.3, .12, ROS); for (const x of [6.35, 13.2, 18.85, 25]) T.r(x, 0, .04, HP, 'rgba(60,5,10,.35)');
    vidrio(T, .45, .1, 5.75, 2.9, '#a98f66'); reja(T, .45, .1, 5.75, 2.9, 5); carritos(T, .7, 5); tienda(T, 6.9, 0, 6.15, 3); T.rr(9.95, 0, .06, 3, '#b9bbb8');
    vidrio(T, 13.65, .1, 5, 2.9, '#a98f66'); reja(T, 13.65, .1, 5, 2.9, 4); carritos(T, 13.8, 3); T.rr(17.4, .1, .55, 1.5, '#e9edf2'); cortina(T, 19.3, .02, 5.5, 3);
    /* el local de al lado */
    T.r(26.9, 3.95, 2.4, 1.45, '#8e2028'); vidrio(T, 27, 4.02, 2.2, 1.35, LZ[1]); T.r(28.05, 4.02, .06, 1.35, '#c9cccb'); vidrio(T, 30, 4.4, .65, .8, 0); reja(T, 30, 4.4, .65, .8, 4); T.grad(26.2, 0, 4.2, 2.55, '#120f0e', '#2c2622'); T.luz(26.2, .3, 4.2, 2, '#b99a6a'); for (let k = 0; k < 14; k++) T.r(26.4 + R() * 3.7, .5 + R() * 1.4, .15, .3, ['#c9a23a', '#8f9599', '#7a4a34'][k % 3]);
    T.r(26.4, 6.05, 2.9, 1.35, '#eceae4'); letra(T, 'SE ARRIENDA', 27.85, 6.85, .42, '#c43a3a', '800', PALO); letra(T, 'BODEGA', 27.85, 6.3, .42, '#33363a', '800', PALO); });
  A.add('chaflan', Lc, HP, 44, T => { muro(T, Lc, 0, HP); cortina(T, .5, 3.65, Lc - .9, 1.72); franja(T, 0, 5.4, Lc); T.r(0, 3.4, Lc, .12, ROS); tienda(T, .5, 0, 5.6, 3); T.rr(3.2, 0, .06, 3, '#b9bbb8'); vidrio(T, 6.6, .1, Lc - 7, 2.9, '#a98f66'); reja(T, 6.6, .1, Lc - 7, 2.9, 3); });
  /* calle 34: el muro ciego, con 3,3 m más por debajo del piso de la tienda */
  { const q = 3.3; A.add('calle34', 57, HG + q, 35.5, T => { muro(T, 57, 0, HP + q); for (const [a, b] of [[7.6, 14.6], [28.8, 35.8], [49.2, 55]]) { hastial(T, a, b, HP + q, HG + q, ROJ); ojiva(T, (a + b) / 2 - .5, 6.15 + q, 1, 1.5, '#9fb3bd'); }
      const lama = (a, b) => { T.r(a, 4.45 + q, b - a, .9, ROS); for (let y = 0; y < .9; y += .13) T.r(a, 4.45 + q + y, b - a, .045, 'rgba(60,6,10,.5)'); };
      lama(.4, 7.2); lama(15, 21.6); lama(22, 28.4); lama(36.2, 42.4); lama(42.8, 48.9); cuadros(T, [36.9, 38.1, 39.3, 40.5, 43.4, 44.6, 45.8, 47], 6.3 + q); cuadros(T, [16, 17.2, 18.4, 19.6, 22.6, 23.8, 25, 26.2], 6.3 + q);
      for (const x of [7.4, 14.8, 21.8, 28.6, 36, 42.6, 49.05]) { T.r(x, 0, .3, 5.4 + q, '#b5332f'); T.r(x + .3, 0, .05, 5.4 + q, 'rgba(60,5,10,.4)'); } for (const x of [10, 17, 23.6]) { T.r(x, 1.6 + q, 1.1, .75, ROS); T.r(x, 1.52 + q, 1.2, .1, '#d25058'); }
      franja(T, 0, 5.4 + q, 57); cortina(T, 49.7, 3.65 + q, 5.1, 1.72); cortina(T, 49.7, q, 2.9, 2.6); vidrio(T, 52.9, q + .9, 1.9, 1.7, LZ[0]); reja(T, 52.9, q + .9, 1.9, 1.7, 5); }); }
  /* las fachadas de las bodegas */
  const BLA = '#e9e6da', LIL = '#b9a3c4', VER = '#4c5a45', ocre = '#c98a2e', pint = (T, a, b, col) => { T.r(0, 0, a, b, col); sucio(T, 0, 0, a, b, a * 4 | 0); }, ventana = (T, x, y, a, b, l) => { T.r(x - .06, y - .06, a + .12, b + .12, '#cfcabb'); vidrio(T, x, y, a, b, l); reja(T, x, y, a, b, Math.max(2, Math.round(a / .3))); };
  const arco = (T, x, y, a, b) => { poli(T, [[x, y], [x + a, y], [x + a, y + b * .8], [x + a / 2, y + b], [x, y + b * .8]], '#2c3134'); for (let k = 1; k < 7; k++) T.r(x + a * k / 7, y, .03, b * .82, '#14181a'); T.r(x - .08, y - .1, a + .16, .1, '#b9b4a5'); };
  A.add('vid', TIPOS.vid, HP, 46, T => { T.r(0, 0, 4, HP, '#3a3f42'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) vidrio(T, .06 + i, 2.9 + j * 1.14, .9, 1.06, (i + j * 3) % 5 === 1 ? LZ[1] : 0); T.grad(.2, 0, 3.6, 2.6, '#15171a', '#30343a'); T.luz(.2, 0, 3.6, 2.6, '#7d745c'); T.r(0, 2.6, 4, .24, '#23272a'); });
  A.add('gri', TIPOS.gri, HG, 46, T => { pint(T, 5.6, HP, '#9b9ea2'); hastial(T, 0, 5.6, HP, HG, '#9b9ea2'); arco(T, 2.2, 5.6, 1.25, 1.5); ventana(T, .7, 3.6, 1, .9, 0); T.r(1.6, 0, 2.6, 2.6, '#6e7275'); for (let y = 0; y < 2.6; y += .16) T.r(1.6, y, 2.6, .04, 'rgba(0,0,0,.25)'); });
  A.add('por', TIPOS.por, HP, 46, T => { pint(T, 6.5, HP, LIL); T.r(.75, 5.2, 5, 1.85, '#efe5cf'); for (let k = 0; k < 4; k++) { T.r(1 + k * 1.17, 5.65, .95, .95, '#c98a5e'); T.r(1.12 + k * 1.17, 5.77, .71, .71, '#eec9a8'); } T.r(.75, 0, 5, 5, VER); for (let k = 0; k < 15; k++) T.r(.75 + k * .345, 0, .05, 5, 'rgba(15,22,14,.5)'); for (let k = 0; k < 14; k++) T.r(.85 + k * .35, 4.35, .22, .6, '#161b18'); T.r(3.22, 0, .08, 4.3, '#232b22'); T.r(.75, 2.2, 5, .07, 'rgba(15,22,14,.5)'); });
  A.add('gab', TIPOS.gab, HG, 46, T => { pint(T, 6, HP, BLA); hastial(T, 0, 6, HP, HG, BLA); arco(T, 2.2, 5.5, 1.5, 1.6); T.r(4.9, .7, .35, .55, '#5b5148'); T.r(0, 0, 6, .35, '#a9a698'); });
  A.add('gan', TIPOS.gab, HG, 46, T => { pint(T, 6, HP, BLA); hastial(T, 0, 6, HP, HG, BLA); arco(T, 2.2, 5.7, 1.5, 1.4); T.r(.3, 3, 5.5, 2, '#17181a'); T.r(3, 3, 2.8, .9, '#a8272f'); for (let k = 0; k < 2; k++) T.aro(1.15, 3.55 + k * .9, .3, '#d8dadb', .06); T.r(0, 0, 6, .35, '#a9a698'); });
  A.add('oc', TIPOS.oc, 4.4, 46, T => { pint(T, 4.5, 4.4, ocre); ventana(T, 1.35, 1.5, 1.7, 1.55, LZ[0]); });
  A.add('ocb', TIPOS.oc, HP, 46, T => { pint(T, 4.5, HP, BLA); vidrio(T, .3, .1, 3.9, 2.4, LZ[1]); reja(T, .3, .1, 3.9, 2.4, 4); T.r(1.7, .1, 1, 2.1, '#1d2022'); });
  A.add('bl', TIPOS.bl, HP, 46, T => { pint(T, 3, HP, BLA); ventana(T, .45, 4.8, .7, .7, 0); ventana(T, 1.9, 4.8, .7, .7, LZ[0]); ventana(T, .45, 1.6, .7, .8, LZ[1]); ventana(T, 1.9, 1.6, .7, .8, 0); T.r(.35, .35, .5, .5, '#3c8f56'); });
  A.add('mer', TIPOS.mer, HP, 46, T => { pint(T, 6.5, HP, LIL); T.r(.55, 0, 5.4, 5.1, '#6d4336'); for (let y = 0; y < 5.1; y += .2) T.r(.55, y, 5.4, .03, 'rgba(210,180,160,.25)'); T.grad(.9, 0, 4.7, 3, '#121212', '#2e2826'); T.luz(.9, 0, 4.7, 3, '#8f7a5a'); T.r(.2, 5.2, 6.1, 1.95, '#141416'); T.luz(.2, 5.2, 6.1, 1.95, '#2a2a2c'); letra(T, 'MERCA', 1.72, 5.95, .84, '#e9e9e6', '900', PALO); letra(T, 'TALLER', 4.55, 5.95, .84, '#cf2f33', '900', PALO); });
  A.add('fondo', 7, HP, 46, T => { pint(T, 7, HP, BLA); T.r(0, 5.9, 7, .1, 'rgba(90,85,75,.4)'); for (let k = 0; k < 4; k++) ventana(T, .5 + k * 1.65, 4.6, 1.15, .75, k % 3 ? 0 : LZ[1]); T.r(1.2, 0, 4.4, 3.9, '#70777a'); for (let y = 0; y < 3.9; y += .17) T.r(1.2, y, 4.4, .05, 'rgba(0,0,0,.24)'); });
  /* avisos, baranda y varios */
  const inter = (T, a, b, h) => { T.r(0, 0, a, b, '#f1f2f0'); T.luz(0, 0, a, b, '#7c8088'); letra(T, 'INTER', a / 2, b * .42, h, '#1f3f7d', 'italic 900', PALO); T.r(a * .3, b * .16, a * .4, b * .045, '#5a76ab'); };
  A.add('inter', 4.5, 2.3, 90, T => inter(T, 4.5, 2.3, .82)); A.add('interc', 3.2, 2.1, 90, T => inter(T, 3.2, 2.1, .62));
  A.add('llaves', 4.6, 1.35, 90, T => { T.r(0, 0, 4.6, 1.35, '#17171a'); T.luz(0, 0, 4.6, 1.35, '#5a4c1c'); T.r(0, 0, 4.6, .3, '#e2bc2f'); T.r(0, 0, .95, 1.35, '#e2bc2f'); T.aro(.47, .85, .2, '#2a2620', .08); T.r(.43, .3, .09, .4, '#2a2620'); letra(T, 'Todo Llaves', 2.35, .68, .4, '#f2cf3d', '900', PALO); T.c.fillStyle = '#f2ecd8'; T.c.beginPath(); T.c.arc(T.X(4.05), T.Y(.68), .44 * T.sx, 0, 6.3); T.c.fill(); letra(T, '24', 4.05, .5, .5, '#17171a', '900', PALO); });
  A.add('tri', 1.8, 1.8, 90, T => { T.r(0, 0, 1.8, 1.8, '#17181a'); poli(T, [[.25, .35], [1.55, .35], [.9, 1.5]], '#e8e8e4'); poli(T, [[.6, .35], [1.2, .35], [.9, .95]], '#d9772b'); });
  A.add('bar', 3.3, 1.08, 90, T => { const c = T.c, X = T.X, Y = T.Y, s = T.sx; c.strokeStyle = '#e0a02c'; c.lineWidth = .075 * s; c.beginPath(); c.roundRect(X(.06), Y(1.03), 3.18 * s, .8 * s, .2 * s); c.stroke(); for (const x of [.32, 1.13, 1.94, 2.8]) T.rr(x, 0, .075, 1.03, '#d8982a'); T.rr(.06, .6, 3.18, .06, '#e0a02c'); });
  A.add('pasa', 3, 1, 70, T => { for (const y of [.5, .92]) T.rr(0, y, 3, .06, '#e0a02c'); for (const x of [0, 1.45, 2.94]) T.rr(x, 0, .06, .95, '#3a3a38'); });
  return { A, Lf, Lc };
}

/* ───────── la obra ───────── */
export function buildSuperInter() {
  if (!SINT.listo) return;
  const O = new Obra('super-inter'), Om = new Obra('super-inter-muebles'), K = kit(O), LUCES = [], { A, Lf } = calcas(), mA = A.mat(.85), Bf = O.buf(mA), Bm = Om.buf(mA), DS = THREE.DoubleSide; TRK.nightMats = (TRK.nightMats || []).concat([mA]);
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, metalness: 0 }, o || {})), po = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -2 * n });
  const mRoj = std(0xbb3833), mBla = std(0xe3e0d4), mOcr = std(0xc4862c), mLil = std(0xb29cbd), mPar = std(0x5a3a36), mGrB = std(0xc9c6bf), mAma = std(0xd9992a), mNeg = std(0x1b1c1e), mPint = std(0xe9e6dc, po(4)), mPinA = std(0xd9a52c, po(4)), mPos = std(0x9b9a92), mCab = std(0x202224);
  const mota = (c, w, h, R, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * a, 1 + R() * a); } };
  const teja = (base, sem) => std(0xffffff, { roughness: .9, map: rep(tex(256, 256, (c, w, h) => { const R = rnd(sem); c.fillStyle = base; c.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { c.fillStyle = R() < .5 ? 'rgba(40,40,36,.12)' : 'rgba(190,188,176,.12)'; c.fillRect(R() * w, R() * h, 14 + R() * 50, 20 + R() * 70); } for (let x = 0; x < w; x += 6) { c.fillStyle = 'rgba(25,25,22,.26)'; c.fillRect(x, 0, 2, h); } for (const y of [0, 128]) { c.fillStyle = 'rgba(25,25,22,.35)'; c.fillRect(0, y, w, 2); } })) });
  const mTej = teja('#8c8b82', 5), mTeO = teja('#6b6b66', 6), mLam = std(0xffffff, { roughness: .7, side: DS, map: rep(tex(256, 128, (c, w, h) => { const R = rnd(9); c.fillStyle = '#d5d3c8'; c.fillRect(0, 0, w, h); for (let k = 0; k < 26; k++) { c.fillStyle = ['rgba(90,80,64,.2)', 'rgba(250,250,245,.3)', 'rgba(60,54,46,.16)'][k % 3]; c.fillRect(R() * w, 0, 6 + R() * 22, h); } for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(40,38,34,.32)'; c.fillRect(x, 0, 3, h); } })) });
  const losas = (base, sem) => std(0xffffff, Object.assign({ roughness: .95, map: rep(tex(256, 256, (c, w, h) => { const R = rnd(sem); c.fillStyle = base; c.fillRect(0, 0, w, h); mota(c, w, h, R, 5200, ['rgba(40,38,34,.12)', 'rgba(220,215,204,.1)'], 4); for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(28,26,24,.09)'; c.beginPath(); c.ellipse(R() * w, R() * h, 8 + R() * 26, 6 + R() * 14, R() * 3, 0, 6.3); c.fill(); } c.fillStyle = 'rgba(35,33,30,.45)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); })) }, po(1)));
  const mLos = losas('#8d8a82', 3), mAnd = losas('#a5a299', 4);
  const cal = (k, a, b, za, zb, h, sal, B) => { const L = dist(a, b), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], e = sal === undefined ? .05 : sal, o = q => [q[0] + n[0] * e, q[1] + n[1] * e]; (B || Bf).quad(p3(o(a), za), p3(o(b), zb), p3(o(b), zb + h), p3(o(a), za + h), A.uv(k)); };
  const pared = (a, b, z0, za, zb, m) => K.pano(O.buf(m), a, b, z0, za, zb === undefined ? za : zb, 3);
  const zs = suelo, zp = p => zs(p[0], p[1]);
  /* remate de un hastial: dos albardillas con el espesor del muro; da y db, metros desde a sobre la línea a→b */
  const hast = (a, b, da, db, z0, m) => { const L = dist(a, b), p = mix(a, b, da / L), q = mix(a, b, db / L), c = mix(p, q, .5), z1 = z0 + HG - HP, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], e = r => [r[0] - d[1] * .16, r[1] + d[0] * .16], B = O.buf(m); B.wall(e(p), e(c), z0, z1, z0 - .1, z0 - .1, .26, 3); B.wall(e(c), e(q), z1, z0, z0 - .1, z0 - .1, .26, 3); beam(O.parts, p3(p, z0 + .04), p3(c, z1 + .06), .42, .1, mPar); beam(O.parts, p3(c, z1 + .06), p3(q, z0 + .04), .42, .1, mPar); };
  const albar = (a, b, za, zb) => beam(O.parts, p3(a, za + .04), p3(b, zb + .04), .4, .1, mPar);

  /* 1. suelos: calle de servicio y parqueadero, andén de la avenida, atrio del chaflán, talud y senda de la calle 34 */
  const faja = (w0, w1, v0, v1, mat, dz, zf, paso) => { const B = O.bs(mat), n = Math.ceil((v1 - v0) / (paso || 5)); for (let i = 0; i < n; i++) { const a = lerp(v0, v1, i / n), b = lerp(v0, v1, (i + 1) / n), q = [F(a, w0), F(a, w1), F(b, w1), F(b, w0)], z = [[a, w0], [a, w1], [b, w1], [b, w0]].map(([v, w]) => zf(v, w) + dz); B.quad(p3(q[0], z[0]), p3(q[1], z[1]), p3(q[2], z[2]), p3(q[3], z[3]), [w0 / 3.5, a / 3.5, w1 / 3.5, a / 3.5, w1 / 3.5, b / 3.5, w0 / 3.5, b / 3.5]); } };
  const zg = (v, w) => zp(F(v, w)), zav = v => suelo(...F(v, WA));
  faja(1.5, WL - .1, V0, 146, mLos, .06, zg); faja(0, 1.5, V0, VN, mAnd, .18, (v) => Math.max(piso(v) - .16, zl(v)));
  { const B = O.buf(mGrB); for (let v = V0; v < VN - 1; v += 8) { const b = Math.min(VN, v + 8), z = q => Math.max(piso(q) - .16, zl(q)) + .18; B.wall(F(v, 1.5), F(b, 1.5), z(v), z(b), z(v) - .5, z(b) - .5, .16, 2); } }
  faja(WL + .1, WA, -2, 150, mAnd, .13, (v) => zav(v));
  { const B = O.bs(std(0x3a3c40)); for (let v = -2; v < 150; v += 5) { const q = [[v, WA], [v, WA + .8], [v + 5, WA + .8], [v + 5, WA]].map(([a, w]) => p3(F(a, w), zav(a) + .015)); B.quad(...q); } }   /* el borde de la calzada no es una recta: esta cinta tapa la rendija */
  /* el muro entre la calle de servicio y el andén, con el bordillo del andén a cada lado */
  { const B = O.buf(mGrB); for (let v = -2; v < 150; v += 4) { const a = F(v, WL), b = F(v + 4, WL), z = q => zav(q) + .24; B.wall(a, b, z(v), z(v + 4), Math.min(zg(v, WL - 1), zav(v)) - .6, Math.min(zg(v + 4, WL - 1), zav(v + 4)) - .6, .26, 3); const c = F(v, WA), e = F(v + 4, WA); B.wall(c, e, zav(v) + .15, zav(v + 4) + .15, zav(v) - .4, zav(v + 4) - .4, .18, 3); } }
  { const Q = [P(...E1), P(U0, V0), F(V0, WL - .1), F(-3, WL - .1), P(68, -8.2), P(60, -8.4), P(57, -5.6)]; drape(O.bs(mAnd), Q, [], .1, (x, y) => { const q = uv(x, y); return [q[0] / 2.4, q[1] / 2.4]; }, 3, zs); }
  { const pas = [P(-3, -8.6), P(57, -8.6), P(57, 0), P(0, 0), P(-1, -.2)]; drape(O.bs(O.S.pas), pas, [], .06, (x, y) => [x / 5, y / 5], 3, zs); const cin = (v0, v1, u0, u1, m, dz) => { const B = O.bs(m), n = Math.ceil((u1 - u0) / 4); for (let i = 0; i < n; i++) { const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n), q = [P(a, v0), P(b, v0), P(b, v1), P(a, v1)]; B.quad(...q.map(p => p3(p, zp(p) + dz)), [a / 3, v0 / 3, b / 3, v0 / 3, b / 3, v1 / 3, a / 3, v1 / 3]); } }; cin(-5.3, -4, -3, 57, mAnd, .12); cin(-8.7, -6.4, 6, 56, mLos, .1);
    /* baranda de la rampa, en la parte alta */ for (const v of [-5.45, -3.9]) for (let u = 42; u < 57; u += 3) { const a = P(u, v), b = P(u + 3, v); Bm.quad(p3(a, zp(a) + .1), p3(b, zp(b) + .1), p3(b, zp(b) + 1.1), p3(a, zp(a) + 1.1), A.uv('pasa')); } }

  /* 2. la tienda */
  const zt = ZS + HP, a0 = P(0, 0), b0 = P(...E1), c0 = P(U0, V0), d0 = F(VT, 0);
  pared(a0, b0, 1424, zt, zt, mRoj); pared(b0, c0, ZS - 1, zt, zt, mRoj); pared(c0, d0, ZS - 1, zt, zt, mRoj);
  cal('calle34', a0, b0, ZS - 3.3, ZS - 3.3, HG + 3.3); cal('chaflan', b0, c0, ZS, ZS, HP); cal('frente', c0, d0, ZS, ZS, HG);
  for (const [a, b] of [[7.6, 14.6], [28.8, 35.8], [49.2, 55]]) hast(a0, b0, a, b, zt, mRoj); hast(c0, d0, 0, 6.5, zt, mRoj); hast(c0, d0, 18.7, 25.3, zt, mRoj);
  albar(b0, c0, zt, zt); { const t = (a, b, x) => mix(a, b, x / dist(a, b)); for (const [a, b, x0, x1] of [[a0, b0, 0, 7.6], [a0, b0, 14.6, 28.8], [a0, b0, 35.8, 49.2], [c0, d0, 6.5, 18.7], [c0, d0, 25.3, Lf]]) albar(t(a, b, x0), t(a, b, x1), zt, zt);
    /* pilares y cuerpo saliente del local de al lado */
    for (const x of [.2, 6.62, 13.35, 19, 25.05]) box(O.parts, F(V0 + x, .1), ZS - .3, .5, .32, 5.65, DF, mRoj); for (const x of [.25, 6.3]) { const p = t(b0, c0, x); box(O.parts, p, ZS - .3, .45, .4, 5.65, [(c0[0] - b0[0]) / 10.4, (c0[1] - b0[1]) / 10.4], mRoj); }
    cal('inter', F(V0 + 11, 0), F(V0 + 15.5, 0), ZS + 5.45, ZS + 5.45, 2.3, .22); box(O.parts, F(V0 + 13.25, .08), ZS + 5.45, 4.5, .2, 2.3, DF, O.M.blanco); cal('interc', t(b0, c0, 3.6), t(b0, c0, 6.8), ZS + 5.4, ZS + 5.4, 2.1, .2);
    cal('llaves', F(V0 + 25.9, 0), F(V0 + 30.5, 0), ZS + 2.55, ZS + 2.55, 1.35, .3); box(O.parts, F(V0 + 28.2, .13), ZS + 2.55, 4.6, .26, 1.35, DF, mNeg);
    /* la sombrilla del local */ { const p = F(V0 + 28.6, 2.6), z = ZS; cyl(Om.parts, p, z, .03, .03, 2.3, O.M.poste, 6); const B = Om.buf(std(0xb9c93c, { side: DS })); for (let k = 0; k < 8; k++) { const q = i => [p[0] + Math.cos(i / 8 * 6.2832) * 1.5, p[1] + Math.sin(i / 8 * 6.2832) * 1.5]; B.tri(p3(q(k), z + 2), p3(q(k + 1), z + 2), p3(p, z + 2.5)); } }
    /* marquesina de lámina, del costado de la calle 34 a la última cortina */
    { const L = [t(a0, b0, 49), b0, c0, F(V0 + 25.3, 0)], nn = L.slice(1).map((b, k) => { const a = L[k], l = dist(a, b); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), sale = k => { const m = nn[Math.max(0, k - 1)], n = nn[Math.min(nn.length - 1, k)], q = 1 + m[0] * n[0] + m[1] * n[1]; return [L[k][0] + (m[0] + n[0]) / q * 2.5, L[k][1] + (m[1] + n[1]) / q * 2.5]; }, B = O.buf(mLam); let s = 0;
      for (let k = 0; k < 3; k++) { const l = dist(L[k], L[k + 1]), e0 = sale(k), e1 = sale(k + 1); B.quad(p3(e0, ZS + 2.85), p3(e1, ZS + 2.85), p3(L[k + 1], ZS + 3.42), p3(L[k], ZS + 3.42), [s / 4, 0, (s + l) / 4, 0, (s + l) / 4, 1, s / 4, 1]); beam(O.parts, p3(e0, ZS + 2.8), p3(e1, ZS + 2.8), .06, .12, O.M.poste); const m = Math.round(l / 5); for (let i = 0; i < m; i++) { const p = mix(mix(L[k], L[k + 1], (i + .5) / m), mix(e0, e1, (i + .5) / m), .5); LUCES.push([p[0], p[1], ZS - .15, 4.5]); } s += l; } }
    /* la aleta: en el plano de la calle 34, alta por dentro, con el hueco ovalado de verdad */
    { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(2.3, 0); s.lineTo(2.3, 2); s.lineTo(0, 2.9); s.closePath(); const h = new THREE.Path(); h.absellipse(1.25, 1.35, .24, .46, 0, Math.PI * 2); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: false, curveSegments: 10 }), m = new THREE.Mesh(g, [mRoj, mRoj]), p = t(a0, b0, 54.9); const mm = new THREE.Mesh(g, mRoj); mm.position.set(p[0], zt - .3, -p[1]); mm.rotation.y = Math.atan2(UY, UX); mm.castShadow = mm.receiveShadow = true; mm.updateMatrix(); mm.matrixAutoUpdate = false; O.parts.add(mm); }
    /* la antena parabólica y las tres astas del atrio */
    { const p = F(V0 + 28, -4), z = zt - .6; cyl(O.parts, p, z, .06, .06, 1.6, O.M.poste, 6); const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 5, 0, 6.2832, 0, .95), std(0xc9cac4, { side: DS })); m.position.set(p[0], z + 1.7, -p[1]); m.rotation.set(1.9, .5, 0); m.scale.set(1, .6, 1); m.updateMatrix(); m.matrixAutoUpdate = false; m.castShadow = true; O.parts.add(m); }
    for (const [u, v] of [[58.6, -6.4], [60, -5.2], [61.4, -4]]) { const p = P(u, v); cyl(O.parts, p, zp(p) - .2, .06, .045, 8.4, mNeg, 7); } }

  /* 3. las bodegas: la fila de la avenida y la de atrás */
  const fila = (lista, pt, n, largo, sentido) => { let s = 0; for (const it of lista) { const [k, an] = it, a = pt(s), b = pt(s + an), ya = pt(s, 1), yb = pt(s + an, 1), h = k === 'gri' || k === 'gab' || k === 'gan' ? HG : HP; cal(k === 'oc' ? 'ocb' : k, a, b, ya, yb, h);
      if (h === HG) { const m = k === 'gri' ? O.M.piedra : mBla, c = mix(a, b, .5), e = r => [r[0] - n[0] * .16, r[1] - n[1] * .16], zc = (ya + yb) / 2 + HG, B = O.buf(m); B.wall(e(a), e(c), ya + HP, zc, ya + HP - .1, ya + HP - .1, .26, 3); B.wall(e(c), e(b), zc, yb + HP, yb + HP - .1, yb + HP - .1, .26, 3); beam(O.parts, p3(a, ya + HP + .04), p3(c, zc + .05), .4, .1, mPar); beam(O.parts, p3(c, zc + .05), p3(b, yb + HP + .04), .4, .1, mPar); } else albar(a, b, ya + HP, yb + HP);
      if (k === 'oc') { const c = mix(a, b, .5), z = (ya + yb) / 2 + 2.65, q = r => [r[0] + n[0] * .9, r[1] + n[1] * .9]; box(O.parts, [c[0] + n[0] * .45, c[1] + n[1] * .45], z, an - .1, .9, 4.4, sentido, mOcr); cal('oc', q(a), q(b), z, z, 4.4, .03); }
      if (k === 'por' || k === 'mer') for (const r of [.3, an - .3]) { const c = mix(a, b, r / an); box(O.parts, [c[0] + n[0] * .12, c[1] + n[1] * .12], Math.min(ya, yb) - .3, .6, .3, HP + .4, sentido, mLil); }
      s += an; } };
  const LISTA = [['vid', 4], ['gri', 5.6], ['vid', 5.3], ['por', 6.5], ['gab', 6], ['oc', 4.5], ['bl', 3], ['oc', 4.5], ['gab', 6], ['por', 7], ['mer', 6.5], ['gan', 6], ['oc', 4.5], ['bl', 3], ['oc', 4.5], ['gab', 6], ['por', 7]], tot = LISTA.reduce((s, q) => s + q[1], 0), esc = (VN - VT) / tot;
  pared(d0, F(VN, 0), 1428.4, piso(VT + .01) + HP, piso(VN) + HP, mBla); fila(LISTA.map(([k, a]) => [k, a * esc]), (s, z) => (z ? piso(VT + s + .01) : F(VT + s, 0)), NF, tot, DF);
  cal('tri', F(VT + 1.1, 0), F(VT + 2.9, 0), piso(VT + 1) + 4.2, piso(VT + 1) + 4.2, 1.8, .2);
  /* por detrás, el muro rojo de la tienda y las bodegas, con el piso siguiendo la calle */
  { const zA = v => atras(v) + .15, top = v => piso(v) + HP, VR = 27, pf = P(0, VF), pr = P(0, VR), n = [-UX, -UY]; pared(pr, a0, 1423, ZS + HP, ZS + HP, mRoj); albar(pr, a0, ZS + HP, ZS + HP); pared(pf, pr, 1423, top(VF), top(VR + 14), mBla); albar(pf, pr, top(VF), top(VR + 14));
    { const B = O.buf(std(0x27499b, po(2))), e = q => [q[0] + n[0] * .06, q[1] + n[1] * .06]; K.pano(B, e(pr), e(a0), ZS + 5.4, ZS + 5.95, ZS + 5.95, 3); }
    const S = ['fondo', 'por', 'gab', 'oc', 'bl', 'oc', 'gab', 'por', 'fondo', 'fondo', 'por', 'gab', 'oc', 'bl', 'oc', 'gab', 'por', 'fondo', 'fondo'], an = S.map(k => TIPOS[k] || 7), t = an.reduce((a, b) => a + b, 0), q = (VF - VR) / t; let s = 0; S.forEach((k, i) => { const w = an[i] * q, va = VF - s, vb = va - w, a = P(0, va), b = P(0, vb), za = top(va) - HP, zb = top(vb) - HP; s += w; if (k === 'gab') cal('gab', a, b, za, zb, HG); else cal(k === 'oc' ? 'ocb' : k, a, b, k === 'fondo' || k === 'por' ? zA(va) : za, k === 'fondo' || k === 'por' ? zA(vb) : zb, k === 'fondo' || k === 'por' ? HP : HP); if (k === 'oc') { const c = P(-.45, (va + vb) / 2); box(O.parts, c, za + 2.65, w - .1, .9, 4.4, DV, mOcr); cal('oc', P(-.9, va), P(-.9, vb), za + 2.65, za + 2.65, 4.4, .03); } }); }
  { const a = F(VN, 0), b = P(uF(VN) - 5, VN + 5.8), c = P(0, VF), z = piso(VN) + HP; pared(a, b, 1427, z, z, mBla); pared(b, c, 1424, z, z, mBla); albar(a, b, z, z); albar(b, c, z, z); for (let k = 0; k < 7; k++) { const p = mix(b, c, .06 + k * .13), q = mix(b, c, .06 + k * .13 + .06); cal('bl', p, q, z - HP, z - HP, HP); } }

  /* 4. la cubierta: dientes a dos aguas de fibrocemento tras el pretil, oscuros sobre la tienda, con sus tejas claras */
  { const R = rnd(77), cl = O.buf(std(0xd9dcd6, { roughness: .5 })), S = [V0, 18, 27, VT, 52, 64, 76, 88, 100, 112, 124], caras = [[P(0, 0), P(...E1), P(U0, V0), P(0, V0)], [P(0, 124), F(124, 0), F(VN, 0), P(uF(VN) - 5, VN + 5.8), P(0, VF)]]; O.tapa(caras[0], null, zt - 1.1, mTeO, 4, caja(caras[0])); O.tapa(caras[1], null, piso(124) + HP - 1.2, mTej, 4, caja(caras[1]));
    for (let k = 0; k < S.length - 1; k++) { const a = S[k], b = S[k + 1], c = (a + b) / 2, B = O.buf(b <= 27 ? mTeO : mTej), ze = piso(c) + HP - 1.35, zc = ze + .85, h = (b - a) / 2, lad = (v0, v1, z0, z1) => B.quad(p3(P(.1, v0), z0), p3(F(v0, -.2), z0), p3(F(v1, -.2), z1), p3(P(.1, v1), z1), [0, 0, 15, 0, 15, h / 4, 0, h / 4]); lad(a, c, ze, zc); lad(c, b, zc, ze);
      for (let i = 0; i < 9; i++) { const u = 4 + R() * 54, t = .15 + R() * .6, v = a + h * t, z = lerp(ze, zc, t) + .05, dz = .85 / h * 1.7; cl.quad(p3(P(u, v), z), p3(P(u + 1, v), z), p3(P(u + 1, v + 1.7), z + dz), p3(P(u, v + 1.7), z + dz)); } } 
    for (const [u, v] of [[20, 45], [38, 58], [30, 82], [48, 96], [14, 104], [40, 120]]) cyl(O.parts, P(u, v), piso(v) + HP - 1.3, .45, .45, 1.5, O.M.poste, 10); }

  /* 5. baranda amarilla, pintura, carros, motos, matas y postes */
  for (let v = 4; v < 146; v += 3.45) { if (v > 141) break; const a = F(v, WL + .35), b = F(v + 3.3, WL + .35); Bf.quad(p3(a, zav(v) + .14), p3(b, zav(v + 3.3) + .14), p3(b, zav(v + 3.3) + 1.22), p3(a, zav(v) + 1.22), A.uv('bar')); }
  { const raya = (m, a, b, g, dz) => { const L = dist(a, b), n = [-(b[1] - a[1]) / L * g / 2, (b[0] - a[0]) / L * g / 2]; O.bs(m).quad(p3([a[0] + n[0], a[1] + n[1]], zp(a) + dz), p3([a[0] - n[0], a[1] - n[1]], zp(a) + dz), p3([b[0] - n[0], b[1] - n[1]], zp(b) + dz), p3([b[0] + n[0], b[1] + n[1]], zp(b) + dz)); }, R = rnd(6095), M = { pintura: std(0xffffff, { vertexColors: true, roughness: .35, metalness: .25, side: DS }) };
    for (let v = V0 + 4; v < 128; v += 2.7) raya(mPint, F(v, 1.7), F(v + 1.6, 6.1), .1, .09); for (let v = 20; v < 140; v += 9) raya(mPinA, F(v, 9), F(v + 3, 9), .12, .09); for (let k = 0; k < 5; k++) raya(mPinA, P(60.4 + k * .9, -2.4), P(63 + k * .9, .8), .35, .13);
    for (let v = V0 + 4; v < 128; v += 2.7) if (R() < (v < 45 ? .5 : .42) && Math.abs(v + 1.35 - V0 - 10) > 2.5) { const d = [NF[0] * .94 + DF[0] * .34, NF[1] * .94 + DF[1] * .34], p = F(v + 2.2, 3.95); auto(Om, M, p, R() < .7 ? [-d[0], -d[1]] : d, (R() * 7) | 0, zp(p) + .08); SINT.carros++; }
    for (const u of [12, 27, 47]) { const p = P(u, -7.6); auto(Om, M, p, DU, (R() * 7) | 0, zp(p) + .11); SINT.carros++; }
    for (const v of [66, 118]) { const p = F(v, 10.4); auto(Om, M, p, DF, 5, zp(p) + .08); SINT.carros++; }
    /* motos: dos ruedas, tanque, sillín, horquilla y manubrio */
    const Bp = Om.buf(M.pintura), moto = (p, d, z, col) => { const l = [-d[1], d[0]], q = (x, y, h) => [p[0] + d[0] * x + l[0] * y, p[1] + d[1] * x + l[1] * y, z + h], cj = (x0, x1, y, h0, h1, h2, c) => { for (const s of [-1, 1]) Bp.quad(q(x0, s * y, h0), q(x1, s * y, h0), q(x1, s * y, h2), q(x0, s * y, h1), null, c); Bp.quad(q(x0, -y, h1), q(x1, -y, h2), q(x1, y, h2), q(x0, y, h1), null, c); }, ne = [.03, .03, .035];
      for (const x of [-.62, .64]) for (const y of [-.05, .05]) for (let i = 0; i < 8; i++) { const a = i * .7854, b = a + .7854; Bp.tri(q(x, y, .3), q(x + Math.cos(a) * .3, y, .3 + Math.sin(a) * .3), q(x + Math.cos(b) * .3, y, .3 + Math.sin(b) * .3), null, i % 2 ? ne : [.06, .06, .07]); }
      cj(-.35, .3, .11, .3, .62, .62, [.16, .16, .17]); cj(-.05, .42, .13, .62, .86, .96, col); cj(-.8, -.02, .12, .66, .84, .8, ne); cj(.42, .62, .05, .3, .98, 1.02, [.4, .41, .42]); cj(.36, .44, .34, .98, 1.02, 1.04, ne); SINT.motos++; };
    const CM = [[.5, .03, .04], [.04, .05, .07], [.05, .12, .4], [.35, .36, .38], [.55, .3, .02]]; for (let k = 0; k < 9; k++) { const p = mix(P(59.2, -1.2), P(66, 7.4), k / 8), n = [NF[0] * .5 - DF[0] * .86, NF[1] * .5 - DF[1] * .86]; moto(p, n, zp(p) + .11, CM[(R() * 5) | 0]); } for (const v of [18.4, 19.4, 26.6, 28, 33.5, 34.4, 46, 47]) { const p = F(v, 2.6); moto(p, NF, zp(p) + .08, CM[(R() * 5) | 0]); }
    /* el seto ante la casa gris y matas del talud */
    const mM = [0x39602c, 0x4d7a35].map(c => std(c)); for (let k = 0; k < 5; k++) { const p = F(46 + k * .95, 2.3); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.95, 1), mM[k % 2]); m.position.set(p[0], zp(p) + 1, -p[1]); m.scale.set(1, 1.15 + R() * .3, 1); m.updateMatrix(); m.matrixAutoUpdate = false; m.castShadow = true; Om.parts.add(m); } for (let k = 0; k < 9; k++) { const p = P(1 + R() * 7, -7.4 + R() * 1.6), m = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 1), mM[k % 2]); m.position.set(p[0], zp(p) + .3, -p[1]); m.updateMatrix(); m.matrixAutoUpdate = false; Om.parts.add(m); }
    /* postes de concreto con cruceta, transformador y tres cables; luminarias del andén */
    const PO = [2, 36, 70, 104, 138].map(v => F(v, WL + 1)), zz = PO.map((p, i) => zav(2 + i * 34)); PO.forEach((p, i) => { cyl(O.parts, p, zz[i] - .3, .17, .1, 9.8, mPos, 8); beam(O.parts, p3([p[0] - NF[0] * .9, p[1] - NF[1] * .9], zz[i] + 9.1), p3([p[0] + NF[0] * .9, p[1] + NF[1] * .9], zz[i] + 9.1), .1, .1, mPar); if (i === 1 || i === 3) cyl(O.parts, [p[0] - NF[0] * .45, p[1] - NF[1] * .45], zz[i] + 7, .28, .28, .9, O.M.poste, 10);
      if (i) for (const o of [-.8, 0, .8]) for (let j = 0; j < 4; j++) { const g = t => { const q = mix(PO[i - 1], p, t); return [q[0] + NF[0] * o, q[1] + NF[1] * o, lerp(zz[i - 1], zz[i], t) + 9.2 - 2.4 * t * (1 - t)]; }; beam(Om.parts, g(j / 4), g((j + 1) / 4), .03, .03, mCab, false); } });
    for (const v of [19, 53, 87, 121]) { const p = F(v, WL + 1.2), z = zav(v) + .1; K.luminaria(p, z, NF, 8.6, 1.9, O.M.poste); LUCES.push([p[0] + NF[0] * 1.9, p[1] + NF[1] * 1.9, z, 9]); LUCES.push([...F(v, 6), zg(v, 6), 9]); } }
  K.charcos(LUCES);

  const g = O.fin(), gm = Om.fin(), root = new THREE.Group(); root.name = 'super-inter';
  g.traverse(o => { if (o.isMesh) o.userData.lejos = 3000; }); gm.traverse(o => { if (o.isMesh) o.userData.lejos = 700; });
  root.add(g); root.add(gm); root.traverse(o => { if (o.isMesh) { SINT.mallas++; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } });
  G.scene.add(root); SINT.group = root; SINT.tri = O.tri + Om.tri; SINT.ready = true;
}
