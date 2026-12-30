/* Centro Cultural Lucy Tejada (carrera 10 entre calles 16 y 17, frente a la Plaza Cívica Ciudad Victoria): la casa de la
   Secretaría de Cultura, la Biblioteca Pública Ramón Correa Mejía, el auditorio y el Museo Lucy Tejada, inaugurada en 2005.
   El mapa solo traía un bloque genérico de 26 m y, al norte, otro de 6 m donde en realidad está la plazoleta de la carrera 9.
   La planta es la de la cartografía 1:1000 del IGAC (66 × 45 m, casi la misma de OpenStreetMap) y de ahí salen también las
   cotas: la carrera 10 a 1 407,4 m, la plazoleta del norte a 1 414 m, la marquesina de la entrada del museo a 1 418,8 m y
   una cubierta de una sola agua que sube de 1 433 m al sur a 1 437 m al norte. Tal como se ve en Street View (2024-2026)
   desde las cuatro calles y desde la plaza, y en la foto aérea de Esri:
   · al sur, sobre la carrera 10: el zócalo claro de los locales, la franja de vidrio oscuro del segundo nivel y, volando
     sobre ellos, el gran marco de piedra con sus tres pisos de vidrio y quiebrasoles; a su izquierda la caja de vidrio azul
     sobre el vacío de la escalinata, que sube de la acera al pasaje del segundo nivel, y el pilón del mural con los
     letreros «CENTRO CULTURAL LUCY TEJADA» y «SECRETARÍA DE CULTURA»;
   · al occidente, sobre la calle 17: el muro casi ciego de piedra con sus ranuras de vidrio, la ventana corrida junto a la
     acera, el cuerpo alto que vuela dos metros y la escalinata ancha que sube de la calle a la plazoleta;
   · al norte, sobre la carrera 9 (marzo de 2024): el marco de piedra abocinado, con el frente en diagonal, su muro de vidrio,
     la franja de puertas del museo bajo la marquesina, el vacío del occidente con su escalera, la terraza, las gradas partidas
     por tres muros con baranda y materas, el cuarto bajo de la calle 16 y la plazoleta de adoquín a ras de la calle;
   · al oriente, sobre la calle 16: el muro ciego con ranuras, el portón de reja de servicio y las gradas con su pórtico;
   · arriba, la cubierta metálica de juntas alzadas y el mástil rojo y blanco de la antena.
   Estimado: el despiece de vidrios y de la piedra, los niveles intermedios (segundo nivel a 1 413,4 m, plataforma de la
   entrada a 1 415,6 m), el fondo de los marcos (3 m), el interior del vacío y del pasaje, y los locales. La calzada de la
   carrera 9, su relieve y el mobiliario del sardinel son de carrera9lucy.js. El mural es un dibujo propio con los motivos, los colores y los
   letreros del real (músicos, rostros, aves), no una copia. */
import * as THREE from 'three';
import { lerp } from '../util.js';
import { W, M as MAPA } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { cyl, box } from './victoria.js';
import { Obra, Mascara, dentro, rnd, suelo, explanadas } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';

export const LUCY = { ready: false, tri: 0, ocultos: 0, plantas: 0 };

/* el marco del edificio: u a lo largo de la carrera 10 (de occidente a oriente) y v hacia la carrera 9, desde el centro de la planta */
const O0 = [3135.5, 3290], DU = [.99396, -.10973], DV = [.10973, .99396];
const xy = (u, v) => [O0[0] + DU[0] * u + DV[0] * v, O0[1] + DU[1] * u + DV[1] * v];
export const xyLucy = xy, uvLucy = (x, y) => [(x - O0[0]) * DU[0] + (y - O0[1]) * DU[1], (x - O0[0]) * DV[0] + (y - O0[1]) * DV[1]];
const FU = { pt: xy }, FV = { pt: (s, e) => xy(e, s) };   /* paños a lo largo de u (e = v) y a lo largo de v (e = u) */
/* cotas: fondo de los muros, acera de la carrera 10, segundo nivel (pasaje), pie y coronación del marco del sur, techo del vacío,
   plazoleta del norte, plataforma de la entrada del museo, marquesina y remate del pilón */
const ZG = 1401.5, Z0 = 1407.4, ZL1 = 1413.4, ZD = 1418, ZFT = 1432.6, ZV = 1421, ZP = 1413.75, ZE = 1415.6, ZC = 1418.8, ZPY = 1433.9;
const UW = -32.4, UE = 33.65;                       /* muros de la calle 17 y de la calle 16 */
const VF = -23.3, VB = -21.6, VS = -20.3;           /* sur: frente del marco, frente del zócalo y plano del muro (y de la franja oscura) */
const VN = 18.4, VNF = 21.4;                        /* norte: plano del vidrio y frente del marco */
const VNO = 27.5;                                   /* el frente del marco del norte va en diagonal: al occidente sale más que al oriente */
const UP0 = -27.3, UP1 = -21.8, UV1 = -12;          /* el pilón del mural y el vacío de la escalinata */
const zr = v => 1433 + (v - VS) * .0966, zt = v => zr(v) + .5;   /* la cubierta (una sola agua hacia el norte) y su peto */
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const PIE = C('#cbb891'), PIS = C('#a59679'), CRE = C('#ddd6c4'), OSC = C('#22292d'), CON = C('#b5b2aa'), MET = C('#c9cccb'), GRM = C('#a9adae'), BLA = C('#e9e9e4');
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, DS = THREE.DoubleSide;

/* una palma puesta a mano (veg.js lee de W.forceTree el alto y la especie) */
const planta = (x, y, h, sp, mas) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), Object.assign({ sp, h }, mas)); LUCY.plantas++; };

/* ───────── el relieve: la acera y el vacío de la escalinata a la cota de la carrera 10 y la plazoleta del norte a la suya ───────── */
export function padLucy() {
  const R = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => xy(p[0], p[1]));
  const pad = explanadas([{ Q: [R(-27.5, -29, 33, -9)], b: 4, h: Z0 }, { Q: [R(-23, 19, 33, 37.5)], b: 6, h: ZP - .45 }], 5);
  (W.pads = W.pads || []).push(pad); LUCY.pad = pad;
}

/* ───────── antes de levantar la ciudad: fuera los dos bloques genéricos, el pedestal del mapa y los árboles; las palmas de las aceras ───────── */
export function prepLucy() {
  if (!W.cellPT || !W.bHide) return; let nh = 0;
  const Q = [[-33, -24.5], [34.3, -24.5], [34.3, 41.5], [-33, 41.5]].map(p => xy(p[0], p[1]));
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x > 3080 && x < 3190 && y > 3240 && y < 3345 && dentro(x, y, Q)) { W.bHide[b] = 1; nh++; } }
  const m = new Mascara(3082, 3238, 3192, 3348, 2); m.poli([[-36.8, -27], [35, -27], [35, 45], [-36.8, 45]].map(p => xy(p[0], p[1])), 0); m.aplica();
  if (MAPA.mon) MAPA.mon = MAPA.mon.filter(e => !/Lucy Tejada/.test(e[0]));
  /* palmas reales de la calle 17 y las altas de la acera de la carrera 10 */
  for (const [u, v, h] of [[-38.3, -14, 15], [-38.3, -3, 16.5], [-38.3, 8, 15.5], [-38.3, 17, 14], [-8.5, -27.8, 19], [23.5, -27.6, 20], [29, -28.2, 18], [34.5, -27.2, 17]]) { const p = xy(u, v); planta(p[0], p[1], h, 2, { esp: 'real' }); }
  LUCY.ocultos = nh; LUCY.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(5151), M = {}, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .8, metalness: 0, side: DS }, o));
  const grano = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'; c.fillRect(R() * w, R() * h, 2 + R() * 10, 2 + R() * 22); } };
  /* enchape de piedra: una vuelta son 3,2 m; placas de 1,6 × 0,8 m a junta trabada; el color lo pone cada paño */
  M.pie = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h); grano(c, w, h, 240, .02); c.fillStyle = 'rgba(70,58,38,.22)'; for (let j = 0; j < 4; j++) { c.fillRect(0, j * 32, w, 1.3); for (let i = 0; i < 2; i++) c.fillRect(i * 64 + (j & 1) * 32, j * 32, 1.3, 32); } })), vertexColors: true, roughness: .82 });
  M.hor = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f3f2ee'; c.fillRect(0, 0, w, h); grano(c, w, h, 300, .035); })), vertexColors: true, roughness: .92 });
  /* teja metálica de junta alzada: una junta cada 1,2 m, a lo largo de la pendiente */
  M.techo = std({ map: rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#f4f5f4'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(3, 0, 2, h); c.fillStyle = 'rgba(0,0,0,.06)'; c.fillRect(0, 0, w, 2); })), vertexColors: true, roughness: .5, metalness: .3 });
  /* adoquín gris de aceras y plazoleta (una vuelta son 2,4 m): tendido sobre el relieve (piso) y en las losas construidas (losa) */
  const adoquin = (c, w, h) => { c.fillStyle = '#a19e96'; c.fillRect(0, 0, w, h); const cs = ['#9d9a92', '#aba8a0', '#a19d93', '#b0ada6', '#97948c']; for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = cs[(R() * 5) | 0]; c.fillRect(i * 16 + (j & 1) * 8, j * 8, 15, 7); } };
  M.piso = std({ map: rep(tex(128, 128, adoquin)), roughness: .93, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  M.losa = std({ map: rep(tex(128, 128, adoquin)), roughness: .93 });
  /* adoquín pardo y gastado de la plazoleta de la carrera 9 */
  M.adoq = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6f685e'; c.fillRect(0, 0, w, h); const cs = ['#8f857a', '#857b70', '#968c80', '#7f766c', '#8a7f72', '#9a9186']; for (let j = 0; j < 20; j++) for (let i = -1; i < 10; i++) { c.fillStyle = cs[(R() * 6) | 0]; c.fillRect(i * 25.6 + (j & 1) * 12.8 + 1, j * 12.8 + 1, 23.8, 11); } grano(c, w, h, 900, .05); })), roughness: .95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 });
  M.jard = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#2c5a26'; c.fillRect(0, 0, w, h); const cs = ['#3d7d36', '#285c26', '#58983f', '#1f4d20', '#7fae45']; for (let k = 0; k < 700; k++) { c.fillStyle = cs[(R() * cs.length) | 0]; c.beginPath(); c.ellipse(R() * w, R() * h, 2 + R() * 4, 1.5 + R() * 3, R() * 3, 0, 6.3); c.fill(); } })), roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  return M;
}

/* ───────── calcas: vidrieras, locales, ranuras, reja y el mural, cada una a su tamaño y con su luz de noche ───────── */
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(2005), LZ = ['#fff1c8', '#ffe9b0', '#e6efff'], GEN = ['#c9483c', '#e5c24a', '#4a79c2', '#58a05a', '#e88a2e'];
  /* el mural del pilón (5,5 × 26,5 m): dibujo propio con los motivos del real */
  A.add('mur', 5.5, 26.5, 44, d => { const c = d.c, X = d.X, Y = d.Y, w = 5.5, h = 26.5, sx = d.sx, sy = d.sy;
    d.grad(0, 0, w, h, '#eccf9f', '#cf8246');
    const onda = (y0, amp, gr, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(X(0), Y(y0)); for (let x = 0; x <= w + .01; x += .25) c.lineTo(X(x), Y(y0 + Math.sin(x * 1.3 + y0) * amp)); for (let x = w; x >= -.01; x -= .25) c.lineTo(X(x), Y(y0 - gr + Math.sin(x * 1.1 + y0 * .7) * amp)); c.closePath(); c.fill(); };
    const elip = (x, y, a, b, col, rot) => { c.fillStyle = col; c.beginPath(); c.ellipse(X(x), Y(y), a * sx, b * sy, rot || 0, 0, 6.3); c.fill(); };
    const rostro = (x, y, r, piel, pelo) => { elip(x, y + r * .28, r * 1.1, r * 1.2, pelo); elip(x, y, r * .86, r * 1.05, piel); elip(x - r * .34, y + r * .2, r * .13, r * .07, 'rgba(50,26,16,.85)'); elip(x + r * .34, y + r * .2, r * .13, r * .07, 'rgba(50,26,16,.85)');
      c.fillStyle = '#f7f0e2'; c.beginPath(); c.ellipse(X(x), Y(y - r * .42), r * .4 * sx, r * .2 * sy, 0, 0, 3.15); c.fill(); elip(x - r * .5, y - r * .12, r * .16, r * .1, 'rgba(214,96,70,.4)'); elip(x + r * .5, y - r * .12, r * .16, r * .1, 'rgba(214,96,70,.4)'); };
    const trazo = (P, gr, col) => { c.strokeStyle = col; c.lineWidth = gr * sx; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X(P[0]), Y(P[1])); for (let k = 2; k + 3 < P.length; k += 4) c.quadraticCurveTo(X(P[k]), Y(P[k + 1]), X(P[k + 2]), Y(P[k + 3])); c.stroke(); };
    const letra = (t, x, y, alto, col) => { c.fillStyle = 'rgba(255,244,214,.5)'; c.font = '800 ' + Math.round(alto * sy) + 'px ' + PALO; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(t, X(x) + 1.5, Y(y) + 1.5); c.fillStyle = col; c.fillText(t, X(x), Y(y)); };
    onda(25.6, .5, 2.4, 'rgba(246,226,176,.55)'); onda(17.4, .45, 1.9, 'rgba(250,234,196,.6)'); onda(11.6, .4, 1.2, 'rgba(232,170,96,.5)'); onda(2.9, .45, 1.5, '#e9b637'); onda(1.5, .3, 1.5, '#b9652f');
    /* arriba: el saxofonista y, detrás, otro músico */
    rostro(1.35, 24.9, .72, '#c98d5c', '#efe6d0'); elip(1.3, 22.9, 1.2, 1.4, '#e3d2a8');
    elip(3.35, 20.3, 1.75, 2.5, '#a9683a'); rostro(3.6, 23.3, .9, '#7a4a2c', '#2b1a12');
    trazo([3.05, 22.5, 1.7, 20.6, 2.25, 18.9, 2.9, 17.9, 3.9, 19.1], .44, '#b98a22'); trazo([3.05, 22.5, 1.7, 20.6, 2.25, 18.9, 2.9, 17.9, 3.9, 19.1], .26, '#f0cf5a'); elip(4.1, 19.5, .62, .52, '#f3d76c'); elip(4.1, 19.5, .36, .3, '#b98a22');
    for (const [x, y] of [[2.2, 21.2], [2.05, 20.2], [2.45, 19.4]]) elip(x, y, .2, .13, '#5d3a22');
    /* aves y hojas que bajan hacia los letreros */
    for (let k = 0; k < 16; k++) { const x = .5 + R() * 4.5, y = 15.8 + R() * 2.4; elip(x, y, .32 + R() * .2, .09, k & 1 ? '#f4e6c2' : '#d9a252', -.5 + R()); elip(x + .2, y + .12, .22, .07, k & 1 ? '#fff3d6' : '#e2b566', .4 + R() * .5); }
    letra('CENTRO CULTURAL', w / 2, 14.3, .5, '#7c4a24'); letra('LUCY TEJADA', w / 2, 13.25, .66, '#7c4a24');
    /* el emblema, la flautista y el segundo letrero */
    for (let q = 0; q < 4; q++) trazo([w / 2 - .45, 12.1 - q * .17, w / 2, 12.3 - q * .17, w / 2 + .45, 12.1 - q * .17], .06, '#9a5a2a');
    elip(4.1, 9.2, 1.3, 1.5, '#c7783f'); rostro(4.2, 10.75, .82, '#b9794a', '#3a2318'); trazo([.7, 10.15, 2.2, 10.3, 3.75, 10.2], .2, '#6b4a2a'); trazo([.7, 10.15, 2.2, 10.3, 3.75, 10.2], .1, '#d9b56a'); elip(1.2, 10.75, .32, .22, '#c9895a'); elip(2.1, 10.7, .3, .2, '#c9895a');
    letra('SECRETARÍA', w / 2 - .5, 8.25, .5, '#7c4a24'); letra('DE CULTURA', w / 2 - .5, 7.5, .5, '#7c4a24');
    /* abajo: los rostros que ríen y el camino amarillo */
    elip(1.35, 4.2, 1.3, 1.7, '#d98a4a'); rostro(1.4, 6.05, .88, '#8a5632', '#3a2318'); elip(1.4, 7.05, .7, .34, '#e9b637');
    elip(3.75, 3.6, 1.6, 2, '#f0d9a6'); rostro(3.8, 5.15, 1.22, '#d19a66', '#5a3420');
    trazo([0, 1.2, 1.8, 2.4, 3.2, 1.3, 4.4, .5, 5.5, 1.5], .5, '#f0c84a'); trazo([0, 1.2, 1.8, 2.4, 3.2, 1.3, 4.4, .5, 5.5, 1.5], .08, '#fff0b0');
    for (let k = 0; k < 500; k++) { c.fillStyle = R() < .5 ? 'rgba(90,50,20,.05)' : 'rgba(255,240,200,.06)'; c.fillRect(R() * X(w), R() * Y(0), 2 + R() * 9, 2 + R() * 5); }
    /* de noche lo bañan los reflectores: una copia tenue en la capa de luces */
    const t = c.getTransform(), pw = Math.round(w * sx), ph = Math.round(h * sy); d.e.save(); d.e.setTransform(1, 0, 0, 1, 0, 0); d.e.globalAlpha = .2; d.e.drawImage(c.canvas, t.e, t.f, pw, ph, t.e, t.f, pw, ph); d.e.restore(); });
  /* muro de vidrio del marco del norte: siete hileras que reflejan el cielo */
  for (const k of ['nor0', 'nor1']) A.add(k, 7.18, 16.9, 26, d => { const w = 7.18, h = 16.9, nr = 7, ph = h / nr, nc = 5, pw = w / nc; d.rr(0, 0, w, h, '#1f2a31');
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const x = i * pw + .05, y = j * ph + .05, f = j / (nr - 1), a = Math.round(40 + f * 30), b = Math.round(46 + f * 33), e = Math.round(50 + f * 35); d.grad(x, y, pw - .1, ph - .1, 'rgb(' + (a + 16) + ',' + (b + 16) + ',' + (e + 14) + ')', 'rgb(' + a + ',' + b + ',' + e + ')'); if (R() < .1) d.r(x, y, pw - .1, ph - .1, 'rgba(240,244,244,.16)'); if (R() < .09) d.luz(x, y, pw - .1, ph - .1, LZ[(R() * 3) | 0]); } });
  /* tres pisos de vidrio del marco del sur: antepecho, vidrio gris azulado, paneles blancos y quiebrasoles */
  for (const k of ['fr0', 'fr1', 'fr2']) A.add(k, 7.14, 11.9, 30, d => { const w = 7.14, hp = 11.9 / 3, pw = w / 5; d.rr(0, 0, w, 11.9, '#7f949f');
    for (let f = 0; f < 3; f++) { const y0 = f * hp; d.rr(0, y0, w, .55, '#c4b592');
      for (let q = 0; q < 5; q++) { const x = q * pw + .05; d.grad(x, y0 + .6, pw - .1, hp - .65, '#93abb8', '#607a8a'); if (R() < .16) d.r(x, y0 + .6, pw - .1, 1.15, 'rgba(214,222,224,.5)'); if (R() < .22) d.r(x, y0 + 1.75 + R() * .5, pw - .1, .85, 'rgba(28,42,52,.5)'); if (R() < .3) d.luz(x, y0 + .6, pw - .1, hp - .65, LZ[(R() * 3) | 0]); }
      for (let j = 0; j < 4; j++) d.r(0, y0 + hp - 1.3 + j * .29, w, .09, '#b4c0c4'); d.r(0, y0 + hp - .09, w, .09, '#cfd4d3'); }
    for (let q = 0; q <= 5; q++) d.r(q * pw - .04, 0, .08, 11.9, '#c9d0d1'); });
  /* la caja de vidrio azul sobre el vacío */
  A.add('azul', 8.6, 9.2, 30, d => { d.rr(0, 0, 8.6, 9.2, '#dfe6ea'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = .07 + i * 2.135, y = .07 + j * 2.285; d.grad(x, y, 2.055, 2.205, '#a9c2d4', '#7b9bb4'); if (R() < .18) d.luz(x, y, 2.055, 2.205, LZ[2]); } });
  /* franja vertical de vidrio oscuro */
  A.add('ves', 1.6, 12, 40, d => { d.rr(0, 0, 1.6, 12, '#1d282e'); for (let j = 0; j < 8; j++) { d.grad(.06, j * 1.5 + .05, 1.48, 1.4, '#3d525e', '#22313a'); if (R() < .25) d.luz(.06, j * 1.5 + .05, 1.48, 1.4, LZ[0]); } });
  /* franja de vidrio oscuro del segundo nivel (la biblioteca) y fondo del vacío con la luz del pasaje */
  for (const k of ['osc0', 'osc1']) A.add(k, 7.6, 4.6, 36, d => { d.rr(0, 0, 7.6, 4.6, '#1a2226'); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = i * 1.267 + .04, y = j * 2.3 + .05; d.grad(x, y, 1.187, 2.2, '#34434b', '#182026'); if (R() < .3) d.r(x, y + 1.1, 1.187, .5, 'rgba(120,150,160,.2)'); if (R() < .45) d.luz(x, y, 1.187, 2.2, LZ[(R() * 2) | 0]); } d.r(0, 4.5, 7.6, .1, '#cfc4aa'); });
  A.add('paso', 9.8, 7.6, 30, d => { d.rr(0, 0, 9.8, 7.6, '#20272b'); d.grad(0, 0, 9.8, 7.6, '#333c41', '#171c1f'); d.r(.6, 0, 3, 3.3, '#b4bfbd'); d.luz(.6, 0, 3, 3.3, '#5f6a6c');
    for (let q = 0; q < 4; q++) { const x = 4.4 + q * 1.3; d.grad(x, .05, 1.2, 3.1, '#52646c', '#273238'); d.luz(x, .05, 1.2, 3.1, '#ffe6b0'); } d.r(4.3, 3.2, 5.3, .12, '#cfc4aa'); for (let q = 0; q < 5; q++) { d.r(1 + q * 1.9, 7.2, .7, .16, '#f4efdc'); d.luz(1 + q * 1.9, 7.2, .7, .16, '#fff1c8'); } });
  /* los locales del zócalo: dos vitrinas con su cenefa y la ranura alta */
  for (const k of ['loc0', 'loc1', 'loc2']) A.add(k, 7.6, 4.8, 40, d => { d.rr(0, 0, 7.6, 4.8, '#e8e2d2'); for (let s = 0; s < 2; s++) { const x0 = .5 + s * 3.5; d.grad(x0, 0, 3.1, 3, '#3b454a', '#1b2125');
      for (let q = 0; q < 3; q++) { const x = x0 + .06 + q * 1.01; d.grad(x, .08, .93, 2.84, 'rgba(126,176,190,.5)', 'rgba(44,62,70,.45)'); if (R() < .5) d.r(x + .1, .12, .73, .5 + R() * .8, GEN[(R() * 5) | 0]); if (R() < .7) d.luz(x, .08, .93, 2.84, '#ffe6b0'); }
      const col = GEN[(R() * 5) | 0]; d.rr(x0, 3, 3.1, .55, col); d.luz(x0, 3, 3.1, .55, 'rgba(255,255,255,.12)'); } d.rr(1, 4.05, 5.6, .34, '#262f34'); if (R() < .5) d.luz(1, 4.05, 5.6, .34, LZ[0]); });
  /* portón de reja del servicio (calle 16) */
  A.add('reja', 6.5, 4.6, 40, d => { d.rr(0, 0, 6.5, 4.6, '#15181a'); d.grad(0, 0, 6.5, 4.6, '#24282a', '#0f1112'); for (let x = .1; x < 6.5; x += .2) d.r(x, 0, .045, 4.6, '#7d4636'); for (const y of [.05, 1.5, 3, 4.45]) d.r(0, y, 6.5, .09, '#8a4e3c'); for (const x of [0, 3.2, 6.38]) d.r(x, 0, .12, 4.6, '#8a4e3c'); });
  /* puertas del museo bajo la marquesina; la del centro lleva el letrero */
  const puertas = (k, txt) => A.add(k, 7.18, 3, 44, d => { d.rr(0, 0, 7.18, 3, '#262e32'); for (let q = 0; q < 5; q++) { const x = q * 1.436 + .05; d.grad(x, .05, 1.336, 2.3, '#5d727c', '#2c3a42'); d.r(x + .64, .05, .05, 2.3, '#c9ced0'); if (R() < .35) d.r(x + .15, .5, .5, .9, GEN[(R() * 5) | 0]); d.luz(x, .05, 1.336, 2.3, R() < .7 ? '#ffe6b0' : '#6f6a58'); }
    d.rr(0, 2.42, 7.18, .58, '#2b3236'); if (txt) for (const cx of [d.c, d.e]) { cx.fillStyle = cx === d.c ? '#f2f2ee' : '#d9d9d2'; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; cx.font = '700 ' + Math.round(.34 * d.sy) + 'px ' + PALO; cx.fillText(txt, d.X(3.59), d.Y(2.58)); } });
  puertas('mus0'); puertas('mus1'); puertas('musc', 'MUSEO LUCY TEJADA');
  /* ventana corrida junto a la acera, ranura de los muros ciegos y baranda */
  A.add('rib', 12, 1.2, 40, d => { d.rr(0, 0, 12, 1.2, '#222b30'); for (let q = 0; q < 8; q++) { d.grad(q * 1.5 + .05, .06, 1.4, 1.08, '#3d4d56', '#1c262c'); if (R() < .3) d.luz(q * 1.5 + .05, .06, 1.4, 1.08, LZ[(R() * 3) | 0]); } });
  /* el cuarto bajo de la calle 16: cortina metálica con grafiti, el sol del museo y rayones en la pared */
  A.add('cortina', 5.5, 3.4, 48, d => { d.rr(0, 0, 5.5, 3.4, '#8d9092'); for (let y = 0; y < 3.4; y += .11) { d.r(0, y, 5.5, .035, 'rgba(0,0,0,.28)'); d.r(0, y + .04, 5.5, .02, 'rgba(255,255,255,.14)'); } const c = d.c; c.lineJoin = c.lineCap = 'round'; for (const [col, g] of [['rgba(16,16,18,.92)', .2], ['rgba(214,216,216,.9)', .06]]) { c.strokeStyle = col; c.lineWidth = g * d.sx; for (let k = 0; k < 7; k++) { const x = .5 + k * .7; c.beginPath(); c.moveTo(d.X(x), d.Y(.7)); c.bezierCurveTo(d.X(x - .4), d.Y(2.8), d.X(x + .9), d.Y(2.7), d.X(x + .5), d.Y(1.3)); c.quadraticCurveTo(d.X(x + .2), d.Y(.5), d.X(x + .8), d.Y(.8 + (k % 3) * .4)); c.stroke(); } } });
  A.add('sol', 1, 1, 60, d => { d.rr(0, 0, 1, 1, '#ddd6c4'); const c = d.c; c.fillStyle = '#3a3630'; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; c.beginPath(); c.moveTo(d.X(.5 + Math.cos(a - .12) * .27), d.Y(.5 + Math.sin(a - .12) * .27)); c.lineTo(d.X(.5 + Math.cos(a) * .46), d.Y(.5 + Math.sin(a) * .46)); c.lineTo(d.X(.5 + Math.cos(a + .12) * .27), d.Y(.5 + Math.sin(a + .12) * .27)); c.fill(); } c.beginPath(); c.arc(d.X(.5), d.Y(.5), .22 * d.sx, 0, 6.3); c.fill(); });
  A.add('pared', 17, 2.95, 26, d => { d.rr(0, 0, 17, 2.95, '#d6cfbd'); const c = d.c; c.lineCap = 'round'; c.lineWidth = .07 * d.sx; for (let k = 0; k < 26; k++) { c.strokeStyle = ['rgba(30,30,34,.8)', 'rgba(170,40,60,.7)', 'rgba(40,80,150,.7)', 'rgba(30,30,34,.8)'][k & 3]; let x = R() * 16, y = .5 + R() * 1.3; c.beginPath(); c.moveTo(d.X(x), d.Y(y)); for (let q = 0; q < 6; q++) { x += .1 + R() * .28; y = .4 + R() * 1.6; c.lineTo(d.X(x), d.Y(y)); } c.stroke(); } d.r(0, 0, 17, .5, 'rgba(60,50,40,.22)'); });
  A.add('slit', 7, .6, 48, d => { d.rr(0, 0, 7, .6, '#8f948f'); for (let q = 0; q < 4; q++) { d.grad(q * 1.75 + .05, .05, 1.65, .5, '#33424a', '#18222a'); if (R() < .25) d.luz(q * 1.75 + .05, .05, 1.65, .5, LZ[0]); } });
  A.add('bar', 5.5, 1.05, 48, d => { for (const y of [.3, .62, .97]) d.rr(0, y, 5.5, .07, '#8e9396'); for (let x = 0; x < 5.5; x += 1.083) d.rr(Math.min(x, 5.42), 0, .08, 1.05, '#8e9396'); });
  return A;
}

/* ───────── geometría ───────── */
const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
const K = 3.2;   /* metros por vuelta del enchape */
/* paño vertical sobre la línea e del marco */
function pano(B, F, s0, s1, e, z0, z1, col) { B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / K, (z0 - Z0) / K, s1 / K, (z0 - Z0) / K, s1 / K, (z1 - Z0) / K, s0 / K, (z1 - Z0) / K], col); }
/* paño de coronación inclinada (za en s0, zb en s1): los muros que siguen la pendiente de la cubierta */
function inc(B, F, s0, s1, e, z0, za, zb, col) { B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, zb), P3(F, s0, e, za), [s0 / K, (z0 - Z0) / K, s1 / K, (z0 - Z0) / K, s1 / K, (zb - Z0) / K, s0 / K, (za - Z0) / K], col); }
/* caja en el marco: de s0 a s1, de e0 a e1 y de z0 a z1. tapas: 0 ninguna, 1 la de arriba, 2 las dos */
function caj(B, F, s0, s1, e0, e1, z0, z1, col, tapas) {
  const p = (s, e, z) => P3(F, s, e, z), uv = (a, b) => [0, 0, a / K, 0, a / K, b / K, 0, b / K], w = s1 - s0, d = e1 - e0, h = z1 - z0;
  B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), uv(w, h), col); B.quad(p(s1, e0, z0), p(s0, e0, z0), p(s0, e0, z1), p(s1, e0, z1), uv(w, h), col);
  B.quad(p(s1, e1, z0), p(s1, e0, z0), p(s1, e0, z1), p(s1, e1, z1), uv(d, h), col); B.quad(p(s0, e0, z0), p(s0, e1, z0), p(s0, e1, z1), p(s0, e0, z1), uv(d, h), col);
  if (tapas !== 0) B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), uv(w, d), col);
  if (tapas === 2) B.quad(p(s0, e0, z0), p(s1, e0, z0), p(s1, e1, z0), p(s0, e1, z0), uv(w, d), col);
}

export function buildLucy() {
  if (!LUCY.ready) return; const O = new Obra('lucytejada'), M = materiales(), A = calcas(), cal = A.mat(.9), D = O.buf(cal, false, 1);
  TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const Bp = O.buf(M.pie), Bh = O.buf(M.hor), Bt = O.buf(M.techo), Bl = O.buf(M.losa), Bj = O.buf(M.jard, false);
  const g2 = (u, v) => { const p = xy(u, v); return suelo(p[0], p[1]); };
  /* una calca estirada a su hueco; vuelta: vista desde el norte (marco u) o desde el occidente (marco v) */
  const cal4 = (F, k, s0, s1, e, z0, z1, vuelta) => D.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), A.uv(k, vuelta));
  /* plano horizontal; t: metros por vuelta de su textura */
  const plano = (B, u0, u1, v0, v1, z, col, t) => { const k = t || K; B.quad(P3(FU, u0, v0, z), P3(FU, u1, v0, z), P3(FU, u1, v1, z), P3(FU, u0, v1, z), [u0 / k, v0 / k, u1 / k, v0 / k, u1 / k, v1 / k, u0 / k, v1 / k], col); };
  const R4 = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(q => xy(q[0], q[1]));

  /* 1. el cuerpo: muros de la calle 17 y de la calle 16 con la coronación en pendiente, los tres planos del sur y la cubierta */
  inc(Bp, FV, -22, VNO, UW, ZG, zt(-22), zt(VNO), PIE); inc(Bp, FV, VS, VNF, UE, ZG, zt(VS), zt(VNF), PIE);
  pano(Bp, FU, UW, UP1, -22, ZG, zt(-22), PIE); pano(Bp, FU, UP1, UV1, -21.5, ZV, zt(-21.5), PIE); pano(Bp, FU, UV1, UE, VS, ZFT, zt(VS), PIE);
  pano(Bp, FV, -22, -21.5, UP1, ZV, zt(-22), PIE); pano(Bp, FV, -21.5, VS, UV1, ZFT, zt(VS), PIE);
  const techo = (u0, u1, v0, v1) => Bt.quad(P3(FU, u0, v0, zr(v0)), P3(FU, u1, v0, zr(v0)), P3(FU, u1, v1, zr(v1)), P3(FU, u0, v1, zr(v1)), [u0 / 1.2, v0 / 6, u1 / 1.2, v0 / 6, u1 / 1.2, v1 / 6, u0 / 1.2, v1 / 6], MET);
  techo(UW, UE, VS, VN); { const a = [UW, VN], b = [UE, VN], c = [UE, VNF], d = [UW, VNO], q = p => P3(FU, p[0], p[1], zr(p[1])); Bt.quad(q(a), q(b), q(c), q(d), [a, b, c, d].flatMap(p => [p[0] / 1.2, p[1] / 6]), MET); } techo(UW, UP1, -22, VS); techo(UP1, UV1, -21.5, VS);
  /* el cuerpo alto que vuela sobre la calle 17 */
  caj(Bp, FV, -16.7, 4.5, -34.3, UW, ZD, 1434.2, PIE, 2);

  /* 2. el pilón del mural y la franja de vidrio de la esquina */
  caj(Bp, FU, UP0, UP1, -23.9, -22.9, ZG, ZPY, PIE, 1); cal4(FU, 'mur', UP0, UP1, -23.93, Z0 - .1, ZPY);
  cal4(FU, 'ves', -29.4, -28.2, -22.03, 1421, 1430.5);

  /* 3. el vacío de la escalinata: muros, techo, fondo con la luz del pasaje, las 34 contrahuellas con su descanso y el piso del segundo nivel */
  pano(Bp, FV, -22, -2, UP1, ZG, ZV, PIS); plano(Bp, UP1, UV1, -21.5, -2, ZV, PIS);
  pano(Bp, FV, VB, -2, UV1, ZG, ZL1, CRE); pano(Bp, FV, VS, -2, UV1, ZL1, ZD, OSC); pano(Bp, FV, VS, -2, UV1, ZD, ZV, PIE);
  for (let i = 0; i < 2; i++) cal4(FV, 'osc' + i, VS + i * 8.15, VS + (i + 1) * 8.15, UV1 - .03, ZL1, ZD, true);
  pano(Bp, FU, UP1, UV1, -2, ZL1, ZV, OSC); cal4(FU, 'paso', UP1, UV1, -2.03, ZL1, ZV);
  { const n = 34, rise = (ZL1 - Z0) / n, v0 = -22.4; let va = v0;
    for (let j = 1; j <= n; j++) { const vb = va + (j === 17 ? 1.92 : .32), z = Z0 + j * rise; Bh.quad(P3(FU, UP1, va, z - rise), P3(FU, UV1, va, z - rise), P3(FU, UV1, va, z), P3(FU, UP1, va, z), null, PIS); if (j < n) plano(Bh, UP1, UV1, va, vb, z, CON); va = vb; }
    plano(Bl, UP1, UV1, va - .32, -2, ZL1, undefined, 2.4);
    /* pasamanos central */
    for (const [a, b, za, zb] of [[v0 + .3, v0 + 5.3, Z0 + 1.2, Z0 + 4.05], [v0 + 7.5, va - .5, Z0 + 4.4, ZL1 + .9]]) { const u = (UP1 + UV1) / 2; D.quad(P3(FU, u, a, za - 1.05), P3(FU, u, b, zb - 1.05), P3(FU, u, b, zb), P3(FU, u, a, za), A.uv('bar')); } }
  for (const [u, v] of [[-19, -17], [-14.8, -17], [-19, -9], [-14.8, -9]]) box(O.parts, xy(u, v), ZV - .1, .8, .8, .08, DU, O.M.luz, false);

  /* 4. el frente de la carrera 10: zócalo de locales, franja de vidrio oscuro y el gran marco de piedra con sus tres pisos de vidrio */
  pano(Bp, FU, UV1, UE, VB, ZG, ZL1, CRE); pano(Bp, FV, VB, VS, UE, ZG, ZL1, CRE); plano(Bp, UV1, UE, VB, VS, ZL1, CRE);
  pano(Bp, FU, UV1, UE, VS, ZL1, ZD, OSC);
  { const w = (UE - UV1) / 6; for (let i = 0; i < 6; i++) { cal4(FU, 'loc' + (i % 3), UV1 + i * w, UV1 + (i + 1) * w, VB - .03, Z0 - .05, Z0 + 4.75); cal4(FU, 'osc' + (i & 1), UV1 + i * w, UV1 + (i + 1) * w, VS - .03, ZL1, ZD); } }
  { const I0 = UV1 + 1.4, I1 = UE - 1.4, J0 = ZD + 1.2, J1 = ZFT - 1.2, VG = -21.2, w = (I1 - I0) / 6;
    pano(Bp, FU, UV1, UE, VF, ZD, J0, PIE); pano(Bp, FU, UV1, UE, VF, J1, ZFT, PIE); pano(Bp, FU, UV1, I0, VF, J0, J1, PIE); pano(Bp, FU, I1, UE, VF, J0, J1, PIE);
    pano(Bp, FV, VF, VS, UV1, ZD, ZFT, PIE); pano(Bp, FV, VF, VS, UE, ZD, ZFT, PIE); plano(Bp, UV1, UE, VF, VS, ZFT, PIE); plano(Bp, UV1, UE, VF, VS, ZD, PIS);
    pano(Bp, FV, VF, VG, I0, J0, J1, PIS); pano(Bp, FV, VF, VG, I1, J0, J1, PIS); plano(Bp, I0, I1, VF, VG, J0, PIE); plano(Bp, I0, I1, VF, VG, J1, PIS);
    for (let i = 0; i < 6; i++) cal4(FU, 'fr' + (i % 3), I0 + i * w, I0 + (i + 1) * w, VG, J0, J1);
    for (let i = 0; i < 6; i++) box(O.parts, xy(I0 + (i + .5) * w, -22.3), ZD - .09, .7, .7, .07, DU, O.M.luz, false); }
  /* la caja de vidrio azul sobre el vacío */
  cal4(FU, 'azul', UP1 + .6, UV1 - .6, -21.53, ZV + .9, ZV + 10.1);

  /* 5. la calle 17: ranuras, la ventana corrida junto a la acera y las del cuerpo en voladizo */
  for (const [a, z] of [[8, 1427.4], [9.5, 1421.6], [12, 1416.4]]) cal4(FV, 'slit', a, a + 7, UW - .03, z, z + .6, true);
  for (const [a, z] of [[-14, 1429.6], [-6, 1424.2]]) cal4(FV, 'slit', a, a + 7, -34.33, z, z + .6, true);
  cal4(FV, 'rib', 6, 18, UW - .03, 1411.9, 1413.1, true); cal4(FV, 'rib', -20, -8, UW - .03, 1410.7, 1411.9, true);

  /* 6. la calle 16: ranuras, la franja de vidrio junto al marco y el portón de reja */
  for (const [a, z] of [[-16, 1428], [-7, 1422.4], [2, 1429.6], [0, 1416.6]]) cal4(FV, 'slit', a, a + 7, UE + .03, z, z + .6);
  cal4(FV, 'ves', -20.1, -18.5, UE + .03, 1419.2, 1431.2);
  { const z = Math.min(g2(UE + .6, 11.5), g2(UE + .6, 18)) - .15; cal4(FV, 'reja', 11.5, 18, UE + .03, z, z + 4.7); }

  /* 7. el norte: el gran marco de piedra, de frente en diagonal y embocadura abocinada, el muro de vidrio con la franja de puertas del museo bajo la
     marquesina y, al occidente, el vacío con la escalera que baja del segundo nivel */
  const TE = 36, HU = .34, NG = 12, CH = (ZE - ZP) / NG;   /* borde de la terraza, huella y contrahuella de las gradas */
  { const f = u => lerp(VNO, VNF, (u - UW) / (UE - UW)), q3 = (u, v, z) => P3(FU, u, v, z), I0 = -20.5, I1 = UE - 4.6, G0 = -9.4, a0 = UW + 1.3, a1 = UE - 1.5, z0 = u => zt(f(u)), zs = u => z0(u) - 1.9, zi = zt(VN) - 5.2;   /* boca del marco: a0..a1 al frente, I0..I1 en el fondo */
    const cara = (a, b, c, d, col, w, h) => Bp.quad(a, b, c, d, [0, 0, w / K, 0, w / K, h / K, 0, h / K], col);
    cara(q3(a0, f(a0), ZG), q3(UW, f(UW), ZG), q3(UW, f(UW), z0(UW)), q3(a0, f(a0), z0(a0)), PIE, 1.3, 36); cara(q3(UE, f(UE), ZG), q3(a1, f(a1), ZG), q3(a1, f(a1), z0(a1)), q3(UE, f(UE), z0(UE)), PIE, 1.5, 36);
    cara(q3(a1, f(a1), zs(a1)), q3(a0, f(a0), zs(a0)), q3(a0, f(a0), z0(a0)), q3(a1, f(a1), z0(a1)), PIE, 63, 1.9);
    cara(q3(I0, VN, ZG), q3(a0, f(a0), ZG), q3(a0, f(a0), zs(a0)), q3(I0, VN, zi), PIE, 15, 34); cara(q3(a1, f(a1), ZG), q3(I1, VN, ZG), q3(I1, VN, zi), q3(a1, f(a1), zs(a1)), PIE, 5, 34);
    cara(q3(I1, VN, zi), q3(I0, VN, zi), q3(a0, f(a0), zs(a0)), q3(a1, f(a1), zs(a1)), PIE, 50, 9);
    /* muro de vidrio, con la franja clara arriba y las lamas oscuras hasta el cielo raso */
    const w = (I1 - G0) / 5, J1 = zi - 1.5; for (let i = 0; i < 5; i++) { cal4(FU, 'nor' + (i & 1), G0 + i * w, G0 + (i + 1) * w, VN, ZC + .3, J1, true); cal4(FU, i === 0 ? 'musc' : 'mus' + (i & 1), G0 + i * w, G0 + (i + 1) * w, VN, ZE, ZE + 3, true); }
    pano(Bh, FU, G0, I1, VN + .12, J1 - 1.4, J1, C('#a9bac2')); pano(Bp, FU, G0, I1, VN, J1, zi, OSC); for (let k = 0; k < 4; k++) caj(Bh, FU, G0, I1, VN, VN + .35, J1 + .15 + k * .36, J1 + .24 + k * .36, C('#4a4d4c'), 2);
    pano(Bp, FU, G0, I1, VN, ZE + 3, ZC + .3, PIE); caj(Bp, FU, G0 - .5, G0, VN - .1, VN + .6, ZC, J1 + .2, BLA, 1);
    /* el vacío: fondo retirado y oscuro, la caja de vidrio, el pasaje de abajo y la escalera con su pretil */
    { const VQ = VN - 5; pano(Bp, FU, I0, G0, VQ, ZG, zi, PIS); pano(Bp, FU, I0 + .5, G0 - .5, VQ + .05, ZE, ZE + 2.9, OSC); pano(Bp, FV, VQ, VN, I0, ZG, zi, PIE); pano(Bp, FV, VQ, VN, G0, ZG, zi, PIS); plano(Bp, I0, G0, VQ, VN, zi, OSC); plano(Bl, I0, G0, VQ, VN, ZE, undefined, 2.4);
      caj(Bp, FU, G0 - 4.6, G0, VQ, VN - .6, ZC, ZC + .35, CRE, 2); caj(Bh, FU, G0 - 4.2, G0 - .3, VQ, VN - 1.4, ZC + 4.4, ZC + 9, C('#77858c'), 2);
      const n = 18, u0 = G0 - 6.4, du = 6.4 / n; for (let j = 0; j < n; j++) caj(Bh, FU, u0 + j * du, u0 + (j + 1) * du, VN + .5, VN + 2.3, ZE - .05, ZE + (j + 1) * (ZC - ZE) / n, CON, 1);
      for (const v of [VN + .35, VN + 2.3]) { const p = (u, z, e) => q3(u, v + e, z), A = [u0 - .2, ZE], b = [G0, ZC]; for (const e of [0, .18]) Bh.quad(p(A[0], ZE - .05, e), p(b[0], b[1] - .1, e), p(b[0], b[1] + 1, e), p(A[0], ZE + 1, e), null, BLA); Bh.quad(p(A[0], ZE + 1, 0), p(b[0], b[1] + 1, 0), p(b[0], b[1] + 1, .18), p(A[0], ZE + 1, .18), null, BLA); } }
    caj(Bh, FU, G0, 24, VN, 24.6, ZC - .22, ZC, BLA, 2); for (const u of [-7, -.5, 6, 12.5, 19]) { box(O.parts, xy(u, 23), ZC - .3, .7, .7, .07, DU, O.M.luz, false); caj(Bh, FU, u - .08, u + .08, 24.1, 24.26, ZE, ZC - .2, BLA, 0); }
    /* el cuarto bajo de la calle 16, con su cortina metálica pintada y el sol del museo */
    const B0 = 25.6, B1 = 33.5, V0 = 21.4, V1 = 39.6, ZB = ZE + 2.6; caj(Bh, FU, B0, B1, V0, V1, ZG, ZB, CRE, 1); for (const [p, q, a, b] of [[B0, B1, V1 - .22, V1], [B0, B0 + .22, V0, V1 - .22], [B1 - .22, B1, V0, V1 - .22]]) caj(Bh, FU, p, q, a, b, ZB, ZB + .55, CRE, 1);
    cal4(FU, 'cortina', B0 + .9, B1 - 1.5, V1 + .04, g2(29, 40.4) + .3, g2(29, 40.4) + 3.7, true); cal4(FU, 'sol', B1 - 1.3, B1 - .3, V1 + .04, ZB - 1.1, ZB - .1, true); cal4(FV, 'pared', V0 + .5, V1 - .5, B1 + .04, g2(34, 32) + .25, g2(34, 32) + 3.2);
    /* la terraza y las gradas a casi todo el ancho, que doblan en chaflán hacia la calle 17 */
    const borde = d => [[B0, TE + d], [-24 - d * .414, TE + d], [-31 - d, 29 + d * .414], [-31 - d, 24.5]], L0 = borde(0);
    { const T = [[UW, VNF], [B0, VNF], L0[0], L0[1], L0[2], [-31, 24.5], [UW, 24.5]].map(q => q3(q[0], q[1], ZE)), uv = p => [p[0] / 2.4, p[1] / 2.4]; plano(Bl, -31, B0, VN, VNF, ZE, undefined, 2.4); for (let k = 1; k < T.length - 1; k++) Bl.tri(T[0], T[k], T[k + 1], [...uv(T[0]), ...uv(T[k]), ...uv(T[k + 1])]); }
    for (let j = 0; j < NG + 4; j++) { const A = borde(j * HU), D2 = borde((j + 1) * HU), z = ZE - j * CH, zz = z - CH; for (let k = 0; k < 3; k++) { const l = Math.hypot(A[k + 1][0] - A[k][0], A[k + 1][1] - A[k][1]); Bh.quad(q3(A[k][0], A[k][1], zz), q3(A[k + 1][0], A[k + 1][1], zz), q3(A[k + 1][0], A[k + 1][1], z), q3(A[k][0], A[k][1], z), [0, 0, l / K, 0, l / K, .05, 0, .05], C('#8f8c84'));
        Bh.quad(q3(A[k][0], A[k][1], zz), q3(A[k + 1][0], A[k + 1][1], zz), q3(D2[k + 1][0], D2[k + 1][1], zz), q3(D2[k][0], D2[k][1], zz), [0, 0, l / K, 0, l / K, .1, 0, .1], C('#bcb8ae')); }
      const u = -31 - j * HU; Bh.quad(q3(u, 24.5, ZG), q3(u - HU, 24.5, ZG), q3(u - HU, 24.5, zz), q3(u, 24.5, zz), null, CON); }
    { const u = -31, v = 24.5; Bh.quad(q3(UW, v, ZG), q3(u, v, ZG), q3(u, v, ZE), q3(UW, v, ZE), null, CON); }
    /* los tres muros de concreto que parten las gradas, con su baranda y sus materas de barro */
    const HI = C('#a9adae'); LUCY.materas = 0;
    const matera = (u, v, z, h) => { const p = xy(u, v); cyl(O.parts, p, z, .24, .42, .3, MB, 10, false); cyl(O.parts, p, z + .3, .42, .36, .42, MB, 10, false); LUCY.materas++; for (let k = 0; k < 22; k++) { const a = k * 2.4, r = .55 + (k % 4) * .16, t = h * (.7 + (k % 5) * .1), c0 = [u + Math.cos(a) * .07, v + Math.sin(a) * .07], c1 = [u + Math.cos(a) * r, v + Math.sin(a) * r], nx = -Math.sin(a) * .06, ny = Math.cos(a) * .06; Bh.tri(q3(c0[0] - nx, c0[1] - ny, z + .7), q3(c0[0] + nx, c0[1] + ny, z + .7), q3(c1[0], c1[1], z + .7 + t), null, k % 3 ? C('#7a6a34') : C('#8a4a30')); } };
    const MB = new THREE.MeshStandardMaterial({ color: '#b0603c', roughness: .9 });
    const reja = (u0, v0, u1, v1, z) => { const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / 1.5)), F = { pt: (s, e) => xy(u0 + (u1 - u0) * s / l - (v1 - v0) * e / l, v0 + (v1 - v0) * s / l + (u1 - u0) * e / l) }; for (let k = 0; k <= n; k++) caj(Bh, F, k * l / n - .03, k * l / n + .03, -.03, .03, z, z + .95, HI, 0); for (const h of [.35, .62, .92]) caj(Bh, F, 0, l, -.025, .025, z + h, z + h + .05, HI, 2); };
    for (const c of [13.5, .5, -12.5]) { caj(Bp, FU, c - 3.1, c + 3.1, TE - .6, TE + 2.6, ZP - .6, ZE + .02, C('#8f8b80'), 1); caj(Bh, FU, c - 2.8, c + 2.8, TE + 2.6, TE + 2.64, ZE - .95, ZE - .4, C('#4f4d48'), 1); reja(c - 3, TE + 2.5, c + 3, TE + 2.5, ZE + .02); reja(c - 3, TE + 2.5, c - 3, TE - .4, ZE + .02); reja(c + 3, TE + 2.5, c + 3, TE - .4, ZE + .02); matera(c - 1.7, TE + 1.5, ZE + .02, 1.15); matera(c + 1.7, TE + 1.5, ZE + .02, 1.15); }
    matera(21, TE - 1, ZE, .8); matera(6.8, TE - 1.2, ZE, 1); reja(20, TE - .3, B0 - .1, TE - .3, ZE); }

  /* 9. la cubierta: equipos y el mástil rojo y blanco de la antena */
  for (const [u, v] of [[-10, 6], [-6.5, 6], [10, -10], [-22, 12]]) caj(Bh, FU, u - 1.1, u + 1.1, v - .8, v + .8, zr(v) - .2, zr(v) + 1.1, GRM, 1);
  for (let k = 0; k < 6; k++) cyl(O.parts, xy(26, -6), zr(-6) - .2 + k * 2, .1, .1, 2.02, k & 1 ? O.M.blanco : O.M.rojo, 5, false);
  cyl(O.parts, xy(26, -6), zr(-6) + 11.8, .03, .02, 2.4, O.M.poste, 4, false);

  /* 10. el suelo: adoquín de las aceras tendido sobre el relieve y el talud ajardinado del noroccidente */
  O.losa(R4(-39.5, -32.6, 38.6, -20.6), [], .08, M.piso, 2.4, null, 2.5);
  O.losa([[-39.5, -20.6], [-32.2, -20.6], [-32.2, 24.5], [-31, 24.5], [-31, 29], [-39.5, 39]].map(q => xy(q[0], q[1])), [], .08, M.piso, 2.4, null, 2.5);
  O.losa([[33.4, -20.6], [38.6, -20.6], [38.6, 39.9], [33.4, 39.9]].map(q => xy(q[0], q[1])), [], .08, M.piso, 2.4, null, 2.5);
  /* la plazoleta de la carrera 9, a ras del andén (su sardinel y su calzada son de carrera9lucy.js) */
  O.losa([[-43.1, 26], [-31, 26], [-31, 29], [-24, 35.8], [25.6, 35.8], [25.6, 39.4], [33.5, 39.4], [33.5, 26], [41, 26], [41, 45.3], [-44.1, 45.3]].map(q => xy(q[0], q[1])), [], .345, M.adoq, 2.4, null, 2.5);

  const g = O.fin(); G.scene.add(g); LUCY.group = g; LUCY.tri = O.tri; LUCY.pt = xy;
}
