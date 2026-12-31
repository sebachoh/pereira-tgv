/* Edificio Invico (Pereira, avenida Circunvalar n.º 15-45, esquina de la calle 14), tal como era hasta el terremoto del 10 de agosto de 2026.
   Invico viene de «Inversiones, Vivienda y Comercio»: se construyó entre 1971 y 1973 (15 pisos, 27 apartamentos, 11 locales) y fue de los
   edificios más altos del Eje Cafetero. El sismo le aplastó un piso alto y se demolió con explosivos el 29 de noviembre de 2026; aquí sigue en pie.
   La planta es la de OpenStreetMap (vía 547107825). Lo demás, de Street View (julio de 2019, abril de 2024 y febrero de 2026):
   · dos cuerpos blancos corridos 6 m uno del otro y, entre los dos, el núcleo gris azulado de ascensores que asoma sobre las cubiertas;
   · en el frente, trece pisos de antepechos blancos corridos con ventanas de aluminio o balcones abiertos, el machón gris hundido y el
     canto gris del cuerpo saliente; en el cuerpo de atrás, un pilar gris y las ventanas de esquina en cajones que sobresalen;
   · los testeros ciegos con su franja oscura de arriba abajo y el remate inclinado; por detrás, ventanas pequeñas;
   · la plataforma de dos pisos con sus dos fajas gris azuladas, los locales bajo el voladizo con columnas blancas, el parqueadero en la
     esquina con su muro bajo y su jardín, y la escalinata del oriente que sube de la avenida al segundo piso.
   Estimado: las alturas (medidas a ojo sobre la foto de la calle 14: 2,88 m por piso, 7,2 m la plataforma, unos 45 m hasta la cubierta),
   la profundidad de los balcones, el tamaño de las ventanas de atrás y la cubierta. Los avisos llevan los nombres que se leían, en letra
   corriente y sin emblemas: Piso Cero, Maillot y Americana de Colchones, de 2026; Profamiliar, Deprisa y Avianca, de 2019. La figura de varilla del último piso no se
   ve en las fotos y no se puso. */
import * as THREE from 'three';
import { W } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { cyl } from './victoria.js';
import { Obra, Mascara, corrido, caja, dentro, rnd, suelo } from './bloques.js';
import { lado, Lienzo, CURSIVA, PALO, auto } from './coomnes.js';

export const INV = { ready: false, tri: 0, ocultos: 0 };

/* el marco: u a lo largo del frente (de la calle 14 al oriente) y v hacia la avenida, desde la esquina occidental de la torre */
const O0 = [3335.7, 2867.4], DU = [.7797, .6261], DV = [-.6261, .7797];
const xy = (u, v) => [O0[0] + DU[0] * u + DV[0] * v, O0[1] + DU[1] * u + DV[1] * v], XY = Q => Q.map(p => xy(p[0], p[1]));
/* un paño de muro entre dos puntos (u, v): s corre de izquierda a derecha visto desde afuera (contorno antihorario) y e sale del muro */
const FR = (a, b) => lado(xy(a[0], a[1]), xy(b[0], b[1]));
/* cotas: locales, techo del voladizo, segundo piso, cubierta de la plataforma, trece pisos de vivienda y el alero */
const Z0 = 1410.85, ZV = Z0 + 2.9, Z2 = Z0 + 3.9, Z3 = Z0 + 5.5, ZP = Z0 + 7.2, HP = 2.88, NP = 13, ZT = ZP + NP * HP, ZN = ZT + 4.4;
/* la plataforma (u, v), antihoraria; de la 11 en adelante, los frentes con locales */
const PL = [[-6.7, -4.8], [-.44, -10.9], [-.5, -15.5], [7.8, -15.5], [7.8, -13.8], [12, -13.8], [12, -17.5], [21.4, -17.5], [21.4, -20.1], [28.5, -20.1], [28.5, -13.7], [30.3, -13.7], [30.4, -5.7], [32.3, -3.4], [28.3, 1.2], [25.9, .5], [16.9, .5], [-.2, .5], [-1.8, -.3]], F0 = 13;
/* escalinata del oriente: descanso arriba y peldaños que bajan hacia la avenida */
const EU = [32.6, 35.7], EV = [-10.3, -6.2], NE = 17, HU = .28;
/* parqueadero de la esquina, en metros del mapa */
const LOTE = [[3328, 2860.4], [3332.2, 2860.2], [3332.9, 2867.2], [3354.9, 2885], [3356.2, 2888.6], [3346, 2892.6], [3335.6, 2895.6], [3332.4, 2894], [3329.7, 2875]];
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const BLA = C('#eceae6'), GAZ = C('#7b7f86'), FAJ = C('#888d95'), HUE = C('#c9c7c2'), SOM = C('#8b8a87'), PIE = C('#b9b4a8'), FIB = C('#9b9c99'), LOS = C('#a9a8a2');
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ───────── antes de levantar la ciudad: fuera los bloques genéricos, el sendero que cruzaba el lote y los árboles del mapa ───────── */
export function prepInvico() {
  if (!W.cellPT || !W.bHide) return; const P = XY(PL); let nh = 0;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x > 3325 && x < 3375 && y > 2850 && y < 2895 && dentro(x, y, P)) { W.bHide[b] = 1; nh++; } }
  const en = (x, y) => dentro(x, y, LOTE) || dentro(x, y, P);
  if (W.roads) W.roads.forEach(r => { if (r.cls < 5 || !r.P || r.a === undefined || r.P.invico) return; const Q = r.P; let toca = false; for (let k = r.a; k <= r.b && !toca; k++) toca = en(Q[k * 2], Q[k * 2 + 1]); if (!toca) return; Q.invico = 1; const prev = Q.sinCalzada; Q.sinCalzada = (x, y) => (prev && prev(x, y)) || en(x, y); });
  const m = new Mascara(3315, 2845, 3385, 2905, 2); m.poli(P, 1.5); m.poli(LOTE, 0); m.poli(XY([[30.3, EV[0]], [EU[1], EV[0]], [EU[1], 0], [30.3, 0]]), .5); m.aplica();
  INV.ocultos = nh; INV.ready = nh > 0;
}

/* ───────── calcas: ventanas, balcones, locales y avisos ───────── */
function calcas() {
  const A = new Lienzo(1024, 1024), R = rnd(1973), LZ = ['#ffd9a0', '#ffe2b4', '#f6cf96', '#e8ecf4'], AL = '#b9bcbc';
  const letras = (d, t, x, y, alto, col, fam, est, luz) => { for (const [c, k] of [[d.c, col], [d.e, luz === undefined ? col : luz]]) { if (!k) continue; c.fillStyle = k; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = (est || '700') + ' ' + Math.round(alto * d.sy) + 'px ' + (fam || PALO); c.fillText(t, d.X(x), d.Y(y)); } };
  const cortina = (d, x, y, a, b, enc) => { const cw = R() < .4 ? a : a * (.4 + R() * .4); d.r(x, y, cw, b, enc ? 'rgba(246,238,216,.95)' : 'rgba(226,223,214,.85)'); for (let p = x + .06; p < x + cw; p += .1) d.r(p, y, .02, b, 'rgba(70,64,52,.14)'); };
  /* ventanal corrido de aluminio, n paños; enc: qué parte se enciende de noche */
  const corrida = (k, w, h, n, enc) => A.add(k, w, h, 50, d => { d.rr(0, 0, w, h, AL); const pw = (w - .05 * (n + 1)) / n, luz = LZ[(R() * 4) | 0], i0 = (R() * n) | 0; for (let q = 0; q < n; q++) { const x = .05 + q * (pw + .05), on = enc && ((q - i0 + n) % n) < n * enc; d.grad(x, .05, pw, h - .1, '#6b7a80', '#2b363c'); if (on || R() < .5) cortina(d, x, .05, pw, h - .1, on); if (on) d.luz(x, .05, pw, h - .1, luz); d.r(x, h - .13, pw, .08, 'rgba(0,0,0,.3)'); } });
  corrida('g0', 5.1, 1.58, 6, 0); corrida('g1', 5.1, 1.58, 6, .5); corrida('g2', 5.1, 1.58, 7, 1); corrida('g3', 5.1, 1.58, 6, 0);
  corrida('p0', 5.6, 1.6, 6, 0); corrida('p1', 5.6, 1.6, 7, .4); corrida('e0', 1.8, 1.45, 2, 0); corrida('e1', 1.8, 1.45, 2, 1); corrida('t0', .9, 1.05, 2, 0); corrida('t1', .9, 1.05, 2, 1);
  /* el fondo de un balcón abierto: puerta-ventana corrediza y muro en sombra */
  const balcon = (k, w, enc) => A.add(k, w, 2.53, 50, d => { d.rr(0, 0, w, 2.53, '#a5a4a0'); d.r(0, 2.1, w, .43, '#8f8e8a'); const a = w * .72, x = w * .1; d.rr(x, 0, a, 2.1, '#3a3d3f'); for (let q = 0; q < 4; q++) { const px = x + .05 + q * (a / 4), pw = a / 4 - .08; d.grad(px, .05, pw, 1.98, '#4a565b', '#1b2226'); if (R() < .4) cortina(d, px, .05, pw, 1.98, enc); if (enc && q !== 1) d.luz(px, .05, pw, 1.98, LZ[q % 3]); } if (enc) d.luz(0, 0, x, 2.5, '#8f744c'); });
  balcon('b0', 5.1, 0); balcon('b1', 5.1, 1);
  /* locales a ras del andén (4,4 × 2,9 m) y sus avisos */
  const local = (k, fondo, n, puerta, luz) => A.add(k, 4.4, 2.9, 50, d => { d.rr(0, 0, 4.4, 2.9, '#e4e2dc'); d.rr(.2, 0, 4, 2.45, fondo); const pw = 3.9 / n; for (let q = 0; q < n; q++) { const x = .25 + q * pw; d.grad(x + .03, q === puerta ? .03 : .3, pw - .06, q === puerta ? 2.37 : 2.1, '#5b676c', '#20282c'); if (luz) d.luz(x + .03, q === puerta ? .03 : .3, pw - .06, q === puerta ? 2.37 : 2.1, luz); for (let i = 0; i < 4; i++) d.r(x + .1 + R() * (pw - .4), .35 + R() * 1.1, .15 + R() * .25, .2 + R() * .5, ['rgba(150,110,95,.4)', 'rgba(225,220,208,.35)', 'rgba(105,120,135,.4)', 'rgba(175,155,115,.35)'][i]); } });
  local('l0', '#2a2d30', 4, 1, '#a8916c'); local('l1', '#d8d8d4', 3, 1, '#a3a6a8'); local('l2', '#2a2d30', 4, 2, 0);
  A.add('cort', 4.4, 2.9, 50, d => { d.rr(0, 0, 4.4, 2.9, '#e4e2dc'); d.rr(.2, 0, 4, 2.45, '#9b9c9c'); for (let y = .05; y < 2.4; y += .11) d.r(.2, y, 4, .025, 'rgba(40,42,44,.4)'); });
  const aviso = (k, w, h, fondo, col, t, fam, est) => A.add(k, w, h, 64, d => { d.rr(0, 0, w, h, fondo); d.luz(0, 0, w, h, fondo); const n = t.length; letras(d, t, w / 2, h * .28, Math.min(h * .62, w / n * 1.45), col, fam, est); });
  aviso('maillot', 3.4, .95, '#1b1c1e', '#f4f2ee', 'Maillot', CURSIVA, 'italic 700'); aviso('cero', 1.9, .95, '#33363a', '#e6e4de', 'PISO CERO'); aviso('amer', 3.6, .75, '#2f6fc0', '#ffffff', 'AMERICANA DE COLCHONES');
  aviso('depr', 3, .85, '#e9e9ea', '#27357c', 'DEPRISA'); aviso('avia', 3, .85, '#d2232a', '#ffffff', 'Avianca'); aviso('drog', 3.6, .85, '#1f8f4e', '#ffffff', 'Profamiliar');
  A.add('hiper', 1.3, 1.3, 90, d => { d.rr(0, 0, 1.3, 1.3, '#f2c81e'); letras(d, 'PARQUEADERO', .65, 1.02, .155, '#1d3f94', PALO, '800', null); letras(d, 'HIPER', .65, .74, .24, '#c3272b', PALO, '900', null); letras(d, 'INVICO', .65, .46, .27, '#c3272b', PALO, '900', null); letras(d, 'Calle 14 Ed. Invico', .65, .27, .115, '#1d3f94', PALO, '700', null); letras(d, '24 HORAS', .65, .08, .14, '#1d3f94', PALO, '800', null); });
  return A;
}

/* ───────── geometría ───────── */
const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
const pano = (B, F, s0, s1, e, z0, z1, col) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / 3, z0 / 3 % 97, s1 / 3, z0 / 3 % 97, s1 / 3, z0 / 3 % 97 + (z1 - z0) / 3, s0 / 3, z0 / 3 % 97 + (z1 - z0) / 3], col);
/* piso o cielo raso entre dos profundidades */
const plano = (B, F, s0, s1, e0, e1, z, col) => B.quad(P3(F, s0, e1, z), P3(F, s1, e1, z), P3(F, s1, e0, z), P3(F, s0, e0, z), [s0 / 3, e1 / 3, s1 / 3, e1 / 3, s1 / 3, e0 / 3, s0 / 3, e0 / 3], col);
const caj = (B, F, s0, s1, e0, e1, z0, z1, col) => { pano(B, F, s0, s1, e1, z0, z1, col); for (const [s, a, b] of [[s0, e0, e1], [s1, e1, e0]]) B.quad(P3(F, s, a, z0), P3(F, s, b, z0), P3(F, s, b, z1), P3(F, s, a, z1), null, col); plano(B, F, s0, s1, e0, e1, z1, col); plano(B, F, s1, s0, e0, e1, z0, col); };
const pon = (B, A, F, k, s0, s1, z0, z1, e) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), A.uv(k));

export function buildInvico() {
  if (!INV.ready) return; const O = new Obra('invico'), A = calcas(), cal = A.mat(.9), D = O.buf(cal, false, 1), R = rnd(1571);
  TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const est = new THREE.MeshStandardMaterial({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f8f7f4'; c.fillRect(0, 0, w, h); const r = rnd(77); for (let k = 0; k < 240; k++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.018)' : 'rgba(255,255,255,.03)'; c.fillRect(r() * w, r() * h, 2 + r() * 8, 3 + r() * 26); } })), vertexColors: true, roughness: .88, side: THREE.DoubleSide }), B = O.buf(est);
  const verde = O.buf(new THREE.MeshStandardMaterial({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#4d7a2c'; c.fillRect(0, 0, w, h); const r = rnd(9), K = ['#6f9f3a', '#3c6624', '#8ab94a', '#2f5520']; for (let k = 0; k < 900; k++) { c.fillStyle = K[(r() * 4) | 0]; c.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); } })), vertexColors: true, roughness: .95 }));

  /* 1. los cuerpos. Cada uno remata en faldón: sube del frente a la cumbrera (vr) y baja un poco hacia atrás */
  const remate = (v0, vr, v1) => v => ZT + (v > vr ? .9 + 1.4 * (v0 - v) / (v0 - vr) : 2.3 - .4 * (vr - v) / (vr - v1)), T1 = remate(0, -10.5, -15.5), T2 = remate(-6, -16, -20.1);
  const muro = (a, b, z, top, vr, col) => { const F = FR(a, b), V = s => a[1] + (b[1] - a[1]) * s / F.L, cs = [0, F.L]; if ((a[1] - vr) * (b[1] - vr) < 0) cs.splice(1, 0, F.L * (vr - a[1]) / (b[1] - a[1])); for (let k = 1; k < cs.length; k++) { const s0 = cs[k - 1], s1 = cs[k]; B.quad(P3(F, s0, 0, z), P3(F, s1, 0, z), P3(F, s1, 0, top(V(s1))), P3(F, s0, 0, top(V(s0))), [s0 / 3, 0, s1 / 3, 0, s1 / 3, 13, s0 / 3, 13], col); } return F; };
  const zb = Z0 - 1.2, SO = muro([0, 0], [-.5, -15.5], zb, T1, -10.5, BLA), A1 = muro([-.5, -15.5], [7.8, -15.5], zb, T1, -10.5, BLA); muro([7.8, -15.5], [7.8, -13.8], zb, T1, -10.5, BLA); const A2 = muro([7.8, -13.8], [12, -13.8], zb, T1, -10.5, BLA);
  muro([16.9, -6], [16.9, 0], ZP - .3, T1, -10.5, GAZ);                                                             /* el canto gris del cuerpo saliente */
  const A3 = muro([21.4, -20.1], [28.5, -20.1], zb, T2, -16, BLA); muro([21.4, -17.5], [21.4, -20.1], zb, T2, -16, BLA); const E1 = muro([28.5, -20.1], [28.5, -13.7], zb, T2, -16, BLA); muro([28.5, -13.7], [30.3, -13.7], zb, T2, -16, BLA);
  const E2 = muro([30.3, -13.7], [30.3, -8.5], zb, T2, -16, BLA), E3 = muro([30.3, -8.5], [25.2, -8.5], ZP - .3, T2, -16, BLA); muro([25.2, -8.5], [25.2, -6], ZP - .3, T2, -16, GAZ);
  for (const [u0, u1, v0, v1, f] of [[-.3, 16.9, 0, -10.5, T1], [-.5, 16.9, -10.5, -13.8, T1], [-.5, 7.8, -13.8, -15.5, T1], [16.9, 25.2, -6, -8.5, T2], [16.9, 30.3, -8.5, -13.7, T2], [16.9, 28.5, -13.7, -16, T2], [21.4, 28.5, -16, -20.1, T2]]) { const q = (u, v) => { const p = xy(u, v); return [p[0], p[1], f(v)]; }; B.quad(q(u0, v1), q(u1, v1), q(u1, v0), q(u0, v0), [u0 / 3, v1 / 3, u1 / 3, v1 / 3, u1 / 3, v0 / 3, u0 / 3, v0 / 3], FIB); }
  /* el núcleo de ascensores, gris azulado, más alto que las cubiertas */
  const N = [[12, -17.5], [21.4, -17.5], [21.4, -10], [12, -10]], NX = XY(N); N.forEach((a, k) => pano(B, FR(a, N[(k + 1) % 4]), 0, Math.hypot(N[(k + 1) % 4][0] - a[0], N[(k + 1) % 4][1] - a[1]), 0, k ? ZT - .5 : zb, ZN, GAZ)); O.tapa(NX, null, ZN, est, 3, caja(NX), LOS);
  pano(B, FR([12, -13.8], [12, -17.5]), 0, 3.7, 0, zb, ZN, GAZ); pano(B, FR([21.4, -17.5], [21.4, -10]), 0, 7.5, 0, ZT - .5, ZN, GAZ);
  cyl(O.parts, xy(18.5, -12), ZN, .05, .03, 7, O.M.poste, 5, false);

  /* 2. los frentes. Un tramo son sus antepechos blancos corridos y, detrás, el ventanal (a) o el balcón abierto (b), de abajo arriba */
  const unidad = ks => ks[(R() * ks.length) | 0];
  const tramo = (F, s0, s1, pisos) => { const n = Math.max(1, Math.round((s1 - s0) / 4.6)), w = (s1 - s0) / n;
    for (let k = 0; k < NP; k++) { const zf = ZP + k * HP, zs = zf + HP - .35; caj(B, F, s0, s1, -.22, 0, zf - .35, zf + .95, BLA);
      if (pisos[k] === 'b') { for (let q = 0; q < n; q++) pon(D, A, F, unidad(['b0', 'b0', 'b1']), s0 + q * w, s0 + (q + 1) * w, zf, zs, -1.5); plano(B, F, s1, s0, -1.5, 0, zs, SOM); plano(B, F, s0, s1, -1.5, 0, zf, LOS); for (const s of [s0, s1]) B.quad(P3(F, s, -1.5, zf), P3(F, s, 0, zf), P3(F, s, 0, zs), P3(F, s, -1.5, zs), null, HUE); }
      else for (let q = 0; q < n; q++) pon(D, A, F, unidad(['g0', 'g1', 'g2', 'g3']), s0 + q * w, s0 + (q + 1) * w, zf + .95, zs, -.12); }
    caj(B, F, s0, s1, -.3, .03, ZT - .35, ZT + .92, GAZ); };
  const FA = FR([16.9, 0], [0, 0]), FB = FR([25.2, -6], [16.9, -6]);
  pano(B, FA, 0, .35, 0, ZP - .3, ZT + .9, GAZ); tramo(FA, .35, 10.3, 'aaaaaabbaabaa'); pano(B, FA, 10.3, 12.1, -.55, ZP - .3, ZT + .3, GAZ); caj(B, FA, 10.3, 12.1, -.6, .03, ZT - .35, ZT + .92, GAZ);
  for (const s of [10.3, 12.1]) B.quad(P3(FA, s, -.55, ZP), P3(FA, s, 0, ZP), P3(FA, s, 0, ZT), P3(FA, s, -.55, ZT), null, GAZ); tramo(FA, 12.1, 16.9, 'aaaaaaaaaaaaa');
  pano(B, FB, 0, .8, 0, ZP - .3, ZT + .9, GAZ); tramo(FB, .8, 8.3, 'aaababbaabbbb');
  /* las ventanas de esquina del cuerpo de atrás: un cajón blanco que sobresale por piso, con el vidrio a los dos lados */
  for (let k = 0; k < NP; k++) { const zf = ZP + k * HP, v = unidad(['e0', 'e0', 'e1']); caj(B, E3, 0, 1.7, 0, .3, zf - .35, zf + .95, BLA); caj(B, E2, 3, E2.L + .3, 0, .3, zf - .35, zf + .95, BLA); pon(D, A, E3, v, .02, 1.7, zf + .95, zf + 2.53, .03); pon(D, A, E2, v, 3, 5.18, zf + .95, zf + 2.53, .03); }
  /* las franjas oscuras de los testeros, con su ventana por piso */
  for (const [F, a, b] of [[SO, 8.9, 10.8], [E1, 4.7, 6.35]]) { pano(B, F, a, b, .03, ZP - .2, ZT - .2, GAZ); for (let k = 0; k < NP; k++) { const zf = ZP + k * HP; caj(B, F, a, b, 0, .07, zf - .28, zf - .1, HUE); pon(D, A, F, k % 5 === 2 ? 't1' : 't0', a + .1, a + .75, zf + 1.1, zf + 2.1, .06); } }
  pon(D, A, SO, 'e0', .4, 1.5, ZT - 1.9, ZT - .7, .03); pon(D, A, SO, 'p0', 2.5, 6, ZT - 1.7, ZT - .7, .03);
  /* las ventanas pequeñas de atrás */
  for (let k = 0; k < NP; k++) { const zf = ZP + k * HP; for (const [F, L] of [[A1, [1.2, 2.5, 6.2]], [A2, [1.6]], [A3, [1, 2.2, 5.2]]]) for (const s of L) pon(D, A, F, R() < .3 ? 't1' : 't0', s, s + .9, zf + 1, zf + 2.05, .03); }
  { const F = FR(N[0], N[1]); for (let k = 0; k < NP; k++) pon(D, A, F, 't0', 7.9, 8.4, ZP + k * HP + 1.2, ZP + k * HP + 1.8, .03); }

  /* 3. la plataforma: podio, columnas, locales metidos 2 m bajo el voladizo, las dos fajas y el segundo piso */
  const PX = XY(PL), PI = corrido(PX, -2), cj = caja(PX), n = PL.length;
  O.tapa(PX, null, Z0, est, 3, cj, PIE); O.tapa(PX, null, ZV, est, 3, cj, HUE); O.tapa(PX, null, ZP - .25, est, 3, cj, LOS);
  const AV = { 13: ['l2'], 14: ['l0'], 15: ['l0', 'l1'], 16: ['cort', 'l1', 'l0', 'l1'], 17: ['l1'], 18: ['l1', 'l2'] };
  for (let k = 0; k < n; k++) { const i = (k + 1) % n, F = lado(PX[k], PX[i]), L = F.L, fr = k >= F0;
    pano(B, F, 0, L, 0, zb - .6, fr ? Z0 : ZV, fr ? PIE : BLA);
    if (!fr) { pano(B, F, 0, L, 0, ZV, ZP, k === 0 || k === 12 ? FAJ : BLA); continue; }
    pano(B, F, 0, L, 0, ZV, ZP, FAJ); caj(B, F, 0, L, 0, .16, Z2 - .95, Z2 - .02, FAJ); caj(B, F, 0, L, 0, .16, Z3 + .05, ZP, FAJ);
    const g = lado(PI[k], PI[i]), ls = AV[k] || ['l0'], w = g.L / ls.length; ls.forEach((q, j) => pon(D, A, g, q, j * w, (j + 1) * w, Z0, ZV, 0));
    if (k === 15 || k === 14) pon(D, A, F, 'l1', .25, L - .25, Z2 - .1, Z3 + .1, .05); else { const m = Math.max(1, Math.round(L / 5.4)), a = (L - .5) / m; for (let q = 0; q < m; q++) pon(D, A, F, q % 2 ? 'p1' : 'p0', .25 + q * a, .25 + (q + 1) * a, Z2, Z3, .05); }
    const mc = Math.max(1, Math.round(L / 4.4)); for (let q = 0; q < mc; q++) { const p = F.pt(.3 + q * L / mc, -.35); cyl(O.parts, p, Z0, .17, .17, 2.9, O.M.blanco, 10); } }
  { const av = (k, key, s0, w, h, z) => { const F = lado(PX[k], PX[(k + 1) % n]); pon(D, A, F, key, s0, s0 + w, z, z + h, .19); }, zs = Z2 - .93;
    av(15, 'cero', .3, 1.9, .9, zs); av(15, 'maillot', 2.3, 3.4, .9, zs); av(15, 'amer', 4.6, 3.8, .8, Z3 + .5); av(16, 'drog', 10.4, 3.6, .85, zs); av(18, 'depr', .3, 3, .85, zs); av(18, 'avia', 3.4, 3, .85, zs);
    const azul = C('#2f6fc0'); for (const k of [14, 15]) { const F = lado(PX[k], PX[k + 1]); caj(B, F, 0, F.L, .16, .18, Z3 + .1, ZP - .05, azul); } }
  /* gradas corridas del frente: tres huellas hasta el parqueadero */
  for (const k of [15, 16, 17, 18]) { const F = lado(PX[k], PX[(k + 1) % n]); for (let q = 0; q < 3; q++) caj(B, F, k === 15 ? .3 : -.2, F.L + (k === 18 ? 0 : .2), q * .35, (q + 1) * .35, Z0 - 1.4, Z0 - .18 * (q + 1), PIE); }

  /* 4. la escalinata del oriente, de la avenida al segundo piso, entre dos muros gris azulados */
  { const zD = Z2 - .1, F = FR([EU[1], EV[1]], [EU[0], EV[1]]), w = EU[1] - EU[0], p = xy((EU[0] + EU[1]) / 2, EV[1] + NE * HU), z1 = suelo(p[0], p[1]), h = (zD - z1) / NE;
    { const D0 = FR([EU[1], EV[1]], [30.4, EV[1]]); caj(B, D0, 0, D0.L, EV[0] - EV[1], 0, zb - .6, zD, PIE); const Fd = FR([30.3, -10], [30.35, -6.4]); pon(D, A, Fd, 'l1', .2, 3.4, zD, zD + 2.2, .05); }
    for (let q = 0; q < NE; q++) caj(B, F, 0, w, q * HU, (q + 1) * HU, z1 - .8, zD - h * (q + 1) + (q === NE - 1 ? .03 : 0), PIE);
    const L = NE * HU; for (const s of [-.12, w + .12]) for (const [d, c] of [[-.12, FAJ], [.12, FAJ]]) B.quad(P3(F, s + d, 0, z1 - .8), P3(F, s + d, L, z1 - .8), P3(F, s + d, L, z1 + .75), P3(F, s + d, 0, zD + .8), null, c);
    for (const s of [-.12, w + .12]) { B.quad(P3(F, s - .12, L, z1 + .75), P3(F, s + .12, L, z1 + .75), P3(F, s + .12, 0, zD + .8), P3(F, s - .12, 0, zD + .8), null, FAJ); pano(B, F, s - .12, s + .12, L, z1 - .8, z1 + .75, FAJ); }
    const FO = FR([EU[1], EV[0]], [EU[1], EV[1]]); caj(B, FO, 0, FO.L, -.2, .02, zD, zD + .8, FAJ); const FS = FR([30.4, EV[0]], [EU[1], EV[0]]); caj(B, FS, 0, FS.L, -.2, 0, zD, zD + .8, FAJ); }

  /* 5. el parqueadero de la esquina: piso de concreto, muro bajo y jardín hacia la avenida, los carros y el aviso */
  O.losa(LOTE, null, .05, O.S.con, 3);
  { const muroB = (a, b) => { const F = lado(a, b), m = Math.ceil(F.L / 4); for (let q = 0; q < m; q++) { const s0 = F.L * q / m, s1 = F.L * (q + 1) / m, c = F.pt((s0 + s1) / 2, 0), z = suelo(c[0], c[1]); caj(B, F, s0, s1, -.15, .15, z - .6, z + .6, FAJ); } };
    muroB(LOTE[4], LOTE[5]); muroB(LOTE[5], LOTE[6]);
    const J = [[3348.2, 2891.2], [3347.2, 2888.6], [3353.4, 2885.9], [3355.6, 2888.4]], z = suelo(3351, 2888.5); for (let k = 0; k < 4; k++) { const F = lado(J[k], J[(k + 1) % 4]); pano(B, F, 0, F.L, 0, z - .5, z + .45, FAJ); pano(verde, F, .1, F.L - .1, -.12, z + .4, z + .95, [1, 1, 1]); } O.tapa(J, null, z + .93, O.S.pas, 3, caja(J));
    const F = lado(LOTE[5], LOTE[6]), al = [-F.n[0], -F.n[1]]; for (let q = 0; q < 4; q++) { if (q === 2) continue; const p = F.pt(1 + q * 2.8, -3.1); auto(O, null, p, [-al[0], -al[1]], q); }
    for (let q = 0; q < 5; q++) { if (q === 1) continue; auto(O, null, [3334.9 + q * .22, 2872.2 + q * 2.75], [-1, .08], q); }
    const p = [3332.4, 2869.6], g = suelo(p[0], p[1]); cyl(O.parts, p, g - .2, .05, .05, 3, O.M.poste, 6, false); for (const [a, b] of [[[p[0] - .08, p[1] + .65], [p[0] - .08, p[1] - .65]], [[p[0] + .08, p[1] - .65], [p[0] + .08, p[1] + .65]]]) pon(D, A, lado(a, b), 'hiper', 0, 1.3, g + 1.5, g + 2.8, 0); }

  const g = O.fin(); G.scene.add(g); INV.group = g; INV.tri = O.tri;
}
