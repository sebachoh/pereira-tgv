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
   · al norte: el marco de piedra de toda la fachada con su muro de vidrio, la franja de puertas del museo bajo la
     marquesina, la plataforma de la entrada, sus gradas y la plazoleta con jardineras;
   · al oriente, sobre la calle 16: el muro ciego con ranuras, el portón de reja de servicio y las gradas con su pórtico;
   · arriba, la cubierta metálica de juntas alzadas y el mástil rojo y blanco de la antena.
   Estimado: el despiece de vidrios y de la piedra, los niveles intermedios (segundo nivel a 1 413,4 m, plataforma de la
   entrada a 1 415,6 m), el fondo de los marcos (3 m), el interior del vacío y del pasaje, y los locales. El relieve del
   juego (30 m) deja la carrera 9 más baja al occidente que en la realidad: la plazoleta se levanta a su cota real y al
   noroccidente baja a la calle por un talud ajardinado. El mural es un dibujo propio con los motivos, los colores y los
   letreros del real (músicos, rostros, aves), no una copia. */
import * as THREE from 'three';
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
const FU = { pt: xy }, FV = { pt: (s, e) => xy(e, s) };   /* paños a lo largo de u (e = v) y a lo largo de v (e = u) */
/* cotas: fondo de los muros, acera de la carrera 10, segundo nivel (pasaje), pie y coronación del marco del sur, techo del vacío,
   plazoleta del norte, plataforma de la entrada del museo, marquesina y remate del pilón */
const ZG = 1401.5, Z0 = 1407.4, ZL1 = 1413.4, ZD = 1418, ZFT = 1432.6, ZV = 1421, ZP = 1414, ZE = 1415.6, ZC = 1418.8, ZPY = 1433.9;
const UW = -32.4, UE = 33.65;                       /* muros de la calle 17 y de la calle 16 */
const VF = -23.3, VB = -21.6, VS = -20.3;           /* sur: frente del marco, frente del zócalo y plano del muro (y de la franja oscura) */
const VN = 18.4, VNF = 21.4;                        /* norte: plano del vidrio y frente del marco */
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
  const pad = explanadas([{ Q: [R(-27.5, -29, 33, -9)], b: 4, h: Z0 }, { Q: [R(-26, 19, 26.5, 37.5)], b: 6, h: ZP - .25 }], 5);
  (W.pads = W.pads || []).push(pad); LUCY.pad = pad;
}

/* ───────── antes de levantar la ciudad: fuera los dos bloques genéricos, el pedestal del mapa y los árboles; las palmas de las aceras ───────── */
export function prepLucy() {
  if (!W.cellPT || !W.bHide) return; let nh = 0;
  const Q = [[-33, -24.5], [34.3, -24.5], [34.3, 27], [27.5, 27], [27.5, 41.5], [-33, 41.5]].map(p => xy(p[0], p[1]));
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x > 3080 && x < 3190 && y > 3240 && y < 3345 && dentro(x, y, Q)) { W.bHide[b] = 1; nh++; } }
  const m = new Mascara(3082, 3238, 3192, 3348, 2); m.poli([[-36.8, -27], [35, -27], [35, 28], [28, 28], [28, 38.5], [-36.8, 38.5]].map(p => xy(p[0], p[1])), 0); m.aplica();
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
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const x = i * pw + .05, y = j * ph + .05, f = j / (nr - 1), a = Math.round(56 + f * 58), b = Math.round(70 + f * 66), e = Math.round(82 + f * 72); d.grad(x, y, pw - .1, ph - .1, 'rgb(' + (a + 16) + ',' + (b + 16) + ',' + (e + 14) + ')', 'rgb(' + a + ',' + b + ',' + e + ')'); if (R() < .1) d.r(x, y, pw - .1, ph - .1, 'rgba(240,244,244,.16)'); if (R() < .09) d.luz(x, y, pw - .1, ph - .1, LZ[(R() * 3) | 0]); } });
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
  inc(Bp, FV, -22, VNF, UW, ZG, zt(-22), zt(VNF), PIE); inc(Bp, FV, VS, VN, UE, ZG, zt(VS), zt(VN), PIE);
  pano(Bp, FU, UW, UP1, -22, ZG, zt(-22), PIE); pano(Bp, FU, UP1, UV1, -21.5, ZV, zt(-21.5), PIE); pano(Bp, FU, UV1, UE, VS, ZFT, zt(VS), PIE);
  pano(Bp, FV, -22, -21.5, UP1, ZV, zt(-22), PIE); pano(Bp, FV, -21.5, VS, UV1, ZFT, zt(VS), PIE); pano(Bp, FU, UW, -27, VNF, ZG, zt(VNF), PIE);
  const techo = (u0, u1, v0, v1) => Bt.quad(P3(FU, u0, v0, zr(v0)), P3(FU, u1, v0, zr(v0)), P3(FU, u1, v1, zr(v1)), P3(FU, u0, v1, zr(v1)), [u0 / 1.2, v0 / 6, u1 / 1.2, v0 / 6, u1 / 1.2, v1 / 6, u0 / 1.2, v1 / 6], MET);
  techo(UW, UE, VS, VNF); techo(UW, UP1, -22, VS); techo(UP1, UV1, -21.5, VS);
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

  /* 7. el norte: machones y dintel del marco, el muro de vidrio, la franja de puertas del museo y la marquesina */
  { const I0 = -25.4, I1 = UE - 1.6, ZT = zt(VNF), J1 = ZT - 1.6, w = (I1 - I0) / 8;
    caj(Bp, FU, -27, I0, VN, VNF, ZG, ZT, PIE, 1); caj(Bp, FU, I1, UE, VN, VNF, ZG, ZT, PIE, 1); caj(Bp, FU, I0, I1, VN, VNF, J1, ZT, PIE, 2);
    pano(Bp, FU, I0, I1, VN, ZE + 3, ZC + .3, PIE);
    for (let i = 0; i < 8; i++) { cal4(FU, i === 3 ? 'musc' : 'mus' + (i & 1), I0 + i * w, I0 + (i + 1) * w, VN, ZE, ZE + 3, true); cal4(FU, 'nor' + (i & 1), I0 + i * w, I0 + (i + 1) * w, VN, ZC + .3, J1, true); }
    caj(Bh, FU, -9, 20, VN, 23.4, ZC - .25, ZC, BLA, 2);
    for (const u of [-6, 3, 12, 18]) box(O.parts, xy(u, 21), ZC - .33, .7, .7, .07, DU, O.M.luz, false);
    /* la plataforma de la entrada con su adoquín, los petos, las gradas a la plazoleta y la jardinera del centro */
    caj(Bh, FU, -27, I1, VN, 26.5, ZG, ZE, CON, 0); plano(Bl, -27, I1, VN, 26.5, ZE, undefined, 2.4);
    caj(Bp, FU, -27, -22, 26.2, 26.5, ZE, ZE + 1, PIE, 1); caj(Bp, FU, 27, I1, 26.2, 26.5, ZE, ZE + 1, PIE, 1);
    for (const [a, b] of [[-22, 6], [18, 27]]) for (let j = 1; j < 10; j++) caj(Bh, FU, a, b, 26.5 + (j - 1) * .3, 26.5 + j * .3, ZP - .1, ZE - j * .16, CON, 1);
    caj(Bp, FU, 6, 18, 26.5, 28.4, ZP - .1, ZE + .75, PIE, 1); plano(Bj, 6.25, 17.75, 26.75, 28.15, ZE + .77, undefined, 3);
    /* las gradas de la calle 16 con su pórtico */
    { const zE = g2(36, 24), n = Math.max(3, Math.round((ZE - zE) / .165)), rise = (ZE - zE) / n;
      for (let j = 1; j < n; j++) caj(Bh, FU, I1 + (j - 1) * .32, I1 + j * .32, 21.6, 26.3, ZG, ZE - j * rise, CON, 1);
      caj(Bp, FU, 32.3, 32.9, 21.5, 22.1, ZE - 1, ZE + 5.4, PIE, 1); caj(Bp, FU, 32.3, 32.9, 25.9, 26.5, ZE - 1, ZE + 5.4, PIE, 1); caj(Bp, FU, 32.3, 32.9, 22.1, 25.9, ZE + 4.5, ZE + 5.4, PIE, 2); } }

  /* 8. la plazoleta de la carrera 9: losa de adoquín, jardineras del borde y la escalinata ancha de la calle 17 */
  caj(Bh, FU, -28, 27, VNF, 38, ZG, ZP, CON, 0); plano(Bl, -28, 27, VNF, 38, ZP, undefined, 2.4);
  for (const u0 of [-26, -15, -4]) { caj(Bp, FU, u0, u0 + 8, 36.2, 38, ZP - .1, ZP + .55, PIE, 1); plano(Bj, u0 + .25, u0 + 7.75, 36.45, 37.75, ZP + .57, undefined, 3); }
  { const zW = g2(-36, 28), n = Math.max(6, Math.round((ZP - zW) / .165)), rise = (ZP - zW) / n;
    for (let j = 1; j < n; j++) caj(Bh, FU, -28 - j * .32, -28 - (j - 1) * .32, 21.6, 35, ZG, ZP - j * rise, CON, 1); LUCY.gradas = n; }

  /* 9. la cubierta: equipos y el mástil rojo y blanco de la antena */
  for (const [u, v] of [[-10, 6], [-6.5, 6], [10, -10], [-22, 12]]) caj(Bh, FU, u - 1.1, u + 1.1, v - .8, v + .8, zr(v) - .2, zr(v) + 1.1, GRM, 1);
  for (let k = 0; k < 6; k++) cyl(O.parts, xy(26, -6), zr(-6) - .2 + k * 2, .1, .1, 2.02, k & 1 ? O.M.blanco : O.M.rojo, 5, false);
  cyl(O.parts, xy(26, -6), zr(-6) + 11.8, .03, .02, 2.4, O.M.poste, 4, false);

  /* 10. el suelo: adoquín de las aceras tendido sobre el relieve y el talud ajardinado del noroccidente */
  O.losa(R4(-39.5, -32.6, 38.6, -20.6), [], .08, M.piso, 2.4, null, 2.5);
  O.losa([[-39.5, -20.6], [-32.2, -20.6], [-32.2, 21.5], [-35.3, 21.5], [-35.3, 35.2], [-39.5, 35.2]].map(q => xy(q[0], q[1])), [], .08, M.piso, 2.4, null, 2.5);
  O.losa([[33.4, -20.6], [38.6, -20.6], [38.6, 38.2], [27.1, 38.2], [27.1, 26.6], [33.4, 26.6]].map(q => xy(q[0], q[1])), [], .08, M.piso, 2.4, null, 2.5);
  O.losa(R4(8, 38.1, 27.1, 47.5), [], .08, M.piso, 2.4, null, 2.5);
  O.losa([[-35.3, 35.2], [-28.05, 35.2], [-28.05, 38.1], [8, 38.1], [8, 45], [-35.3, 45]].map(q => xy(q[0], q[1])), [], .08, M.jard, 3, null, 2.5);

  for (const u of [-19, -1, 17]) O.farola(xy(u, 33.5), 5);

  const g = O.fin(); G.scene.add(g); LUCY.group = g; LUCY.tri = O.tri; LUCY.pt = xy;
}
