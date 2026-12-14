/* Torre Central (carrera 10 n.º 17-35/55, entre las calles 17 y 18): la sede de la Empresa de Energía de Pereira, pieza por pieza.
   El mapa solo traía el zócalo como un volumen genérico de 10 m: la torre figura en OpenStreetMap como «parte de edificio» y no
   se dibujaba. Las dos plantas (zócalo y torre) son las de OpenStreetMap; las alturas se midieron en Street View (2020-2026)
   desde la carrera 10, la calle 18, la calle 17 y el pasaje peatonal del sur (la coronación queda hacia 1 452 m) y el techo
   del ala de la calle 18 es el del IGAC (1 416 m). El lote cae 7 m de la carrera 10 al pasaje. Tal como se ve en la calle y
   en la foto aérea de Esri:
   · al norte, sobre la carrera 10: el pórtico de columnas blancas con su techo de vidrio azul, la escalinata, la jardinera
     de palmas con las dos columnas redondas, el vestíbulo de vidrio de Aguas y Aguas y el muro de vidrio de la notaría;
   · al occidente, sobre la calle 18: el ala de tres pisos con sus dos grandes vidrieras y la caja de vidrio de la esquina;
   · al sur, sobre el pasaje: el paño de vidrio sobre los locales, el atrio abierto de tres pisos bajo la torre (con su
     columna redonda y las galerías al fondo) y el bloque bajo de locales con balcón y cenefa azul;
   · la torre de 35 × 27 m: marco blanco y muro cortina al norte (con el vacío de tres pisos y la caja de vidrio saliente);
     muro blanco de ventanas corridas y el aviso «energía DE PEREIRA» al occidente; al sur, el volumen de vidrio en voladizo
     sobre el atrio, el machón y el vacío de la esquina suroccidental, la franja de color óxido y el núcleo de ventanas; y al
     oriente el cuerpo saliente de flancos rojos con su paño de vidrio y el aviso «torre central P.H.»;
   · en la cubierta, las dos torres de enfriamiento que se ven en la foto aérea, el cuarto de máquinas y las antenas.
   Estimado: la altura de piso (3,2 m) y el número de pisos, cuánto vuela el volumen de vidrio del sur (3,6 m), el fondo de
   los vacíos, el despiece de los vidrios, los locales y sus rótulos, y lo que no se ve desde la calle (interior del atrio,
   patio de escaleras eléctricas del pasaje, costados contra las casas vecinas). Los avisos llevan los nombres reales en
   letra corriente; los emblemas son dibujos sencillos. */
import * as THREE from 'three';
import { W, gz } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { cyl } from './victoria.js';
import { Obra, Mascara, dentro, rnd, suelo } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';

export const ENE = { ready: false, tri: 0, ocultos: 0, plantas: 0 };

/* el marco de la torre: u a lo largo de la fachada sur (de occidente a oriente, desde su esquina suroccidental) y v hacia la carrera 10 */
const O0 = [3009.8, 3229.1], DU = [.9928, -.1198], DV = [.1198, .9928];
const xy = (u, v) => [O0[0] + DU[0] * u + DV[0] * v, O0[1] + DU[1] * u + DV[1] * v];
const FU = { pt: xy }, FV = { pt: (s, e) => xy(e, s) };   /* paños a lo largo de u (e = v) y a lo largo de v (e = u) */
/* cotas: fondo de los muros, nivel de la entrada de la carrera 10, techo del ala de la calle 18, techo del zócalo, pisos de la torre, cubierta y coronación */
const ZG = 1399.5, ZE = 1409.3, ZPW = 1416, ZPM = 1420, HP = 3.2, NP = 9, ZR = ZPM + NP * HP, ZF = ZR + 3.6, zp = k => ZPM + k * HP;
const TU = 35.1, TV = 27.3, BU = 41.25, BV0 = 3.8, BV1 = 23.05;      /* la torre (u, v) y su cuerpo saliente del oriente */
const PN = 33, PS = -5.5, PW = -5.8, PE = 46.5, WW = -19.3, WN = 17.1;   /* el zócalo y el ala de la calle 18 */
const UV = 17.3, UN = 16.5;                                          /* norte: fin del vacío (empieza la caja de vidrio) y fin del bloque de la notaría */
const VS = -3.6, ZS = zp(-2), ZC = ZS + .7;                          /* sur: frente y fondo del volumen de vidrio en voladizo; remate del paño de vidrio del zócalo */
const UA0 = 10.8, UA1 = 24.5;                                        /* el atrio abierto bajo la torre */
const ZWF = 1405.6, ZLF = 1407, ZL = 1411.2, ZLB = 1414.3;           /* cenefas azules del pasaje y techos del bloque bajo */
const POD = [[PE, PS], [PE, PN], [PW, PN], [PW, WN], [WW, WN], [WW, PS]];
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const BLA = C('#f1f3f1'), SOF = C('#dde1e0'), GRC = C('#8b949b'), GRM = C('#c9cccb'), CON = C('#c6c3bb'), RED = C('#b9452e'), OSC = C('#2b3338'), OXI = C('#a9552f'), AZT = C('#6883ad'), TEJ = C('#8d6252');
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, DS = THREE.DoubleSide;

/* una mata puesta a mano (veg.js lee de W.forceTree la silueta, el alto, la especie y el resalto sobre el relieve) */
const planta = (x, y, h, sp, mas) => { const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), Object.assign({ sp, h }, mas)); ENE.plantas++; };

/* ───────── antes de levantar la ciudad: fuera el zócalo genérico y los árboles del mapa; las palmas de la jardinera ───────── */
export function prepEnergia() {
  if (!W.cellPT || !W.bHide) return; let nh = 0; const Q = POD.map(p => xy(p[0], p[1]));
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x > 2980 && x < 3072 && y > 3205 && y < 3275 && dentro(x, y, Q)) { W.bHide[b] = 1; nh++; } }
  const m = new Mascara(2975, 3200, 3078, 3282, 2); m.poli(Q, 1); m.aplica();
  for (const [u, h] of [[24.6, 6.6], [27.4, 7.4], [30.1, 6.9], [32.4, 7.6]]) { const p = xy(u, 31.9), x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2; planta(x, y, h, 2, { esp: 'plumosa', dz: ZE + .45 - gz(x, y) }); }
  ENE.ocultos = nh; ENE.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(4141), M = {}, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .8, metalness: 0, side: DS }, o));
  const grano = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'; c.fillRect(R() * w, R() * h, 2 + R() * 10, 2 + R() * 22); } };
  /* panel blanco con sus juntas: una vuelta son 3,2 m (un piso), juntas cada 0,8 m de alto y 1,6 m de ancho; el color lo pone cada paño */
  M.pan = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f8f9f8'; c.fillRect(0, 0, w, h); grano(c, w, h, 160, .012); c.fillStyle = 'rgba(40,55,60,.16)'; for (let j = 0; j < 4; j++) c.fillRect(0, j * 32, w, 1.2); for (let i = 0; i < 2; i++) c.fillRect(i * 64, 0, 1.2, h); })), vertexColors: true, roughness: .55, metalness: .08 });
  M.hor = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f3f2ee'; c.fillRect(0, 0, w, h); grano(c, w, h, 300, .035); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, 0, w, 1.4); c.fillRect(0, 0, 1.4, h); })), vertexColors: true, roughness: .92 });
  M.techo = std({ color: 0xffffff, vertexColors: true, roughness: .9 });
  M.cris = std({ color: 0x86c9c4, transparent: true, opacity: .36, roughness: .08, metalness: .3, depthWrite: false });
  M.jard = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#2c5a26'; c.fillRect(0, 0, w, h); const cs = ['#3d7d36', '#285c26', '#58983f', '#1f4d20', '#7fae45']; for (let k = 0; k < 700; k++) { c.fillStyle = cs[(R() * cs.length) | 0]; c.beginPath(); c.ellipse(R() * w, R() * h, 2 + R() * 4, 1.5 + R() * 3, R() * 3, 0, 6.3); c.fill(); } })), roughness: .95 });
  M.vazul = std({ color: 0x3f7fd0, transparent: true, opacity: .5, roughness: .1, metalness: .2, depthWrite: false }); M.blanco = std({ color: 0xeef0ee, roughness: .6 });
  /* baldosa del pasaje: damero de 60 cm en dos tonos de arena (una vuelta son 2,4 m) */
  M.piso = std({ map: rep(tex(128, 128, (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) & 1 ? '#cdbfa6' : '#e2d8c4'; c.fillRect(i * 32, j * 32, 32, 32); } grano(c, w, h, 200, .03); c.fillStyle = 'rgba(0,0,0,.1)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 32, 0, 1, h); c.fillRect(0, i * 32, w, 1); } })), roughness: .9 });
  M.azul = std({ color: 0x2c63b4, roughness: .55 }); M.acero = std({ color: 0xaeb3b6, roughness: .45, metalness: .5 }); M.gris = std({ color: 0x9a9da0, roughness: .7 }); M.negro = std({ color: 0x232527, roughness: .6 });
  return M;
}

/* ───────── calcas: muro cortina, vidrieras, locales y avisos, cada una a su tamaño, con su luz de noche ───────── */
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(7373), LZ = ['#fff1c8', '#ffe9b0', '#e6efff'], GEN = ['#c9483c', '#e5c24a', '#4a79c2', '#e9e6dc', '#58a05a'];
  const letras = (d, t, x, y, alto, col, est, luz) => { for (const [c, k] of [[d.c, col], [d.e, luz === undefined ? col : luz]]) { if (!k) continue; c.fillStyle = k; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = (est || '700') + ' ' + Math.round(alto * d.sy) + 'px ' + PALO; c.fillText(t, d.X(x), d.Y(y)); } };
  /* varias palabras seguidas, cada una de su color, desde x hacia la derecha */
  const tramo = (d, partes, x, y, alto, est) => { for (const c of [d.c, d.e]) { c.font = est + ' ' + Math.round(alto * d.sy) + 'px ' + PALO; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; let px = d.X(x); for (const [t, col] of partes) { c.fillStyle = col; c.fillText(t, px, d.Y(y)); px += c.measureText(t).width; } } };
  const camino = (d, col, luz, f) => { for (const [c, k] of [[d.c, col], [d.e, luz]]) { if (!k) continue; c.strokeStyle = k; c.fillStyle = k; c.lineJoin = 'round'; c.lineCap = 'round'; f(c); } };
  const vid = (d, x, y, a, b, t) => d.grad(x, y, a, b, t ? '#97c9c3' : '#80b8b2', t ? '#4d918e' : '#3d7d7c');   /* vidrio verde azulado */
  const rejilla = (d, x0, y0, w, h, nc, nr, sep, luz, oscuros) => { const pw = w / nc, ph = h / nr; for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) { const x = x0 + i * pw + sep / 2, y = y0 + j * ph + sep / 2; vid(d, x, y, pw - sep, ph - sep, R() < .5); if (R() < (oscuros || 0)) d.r(x, y, pw - sep, ph - sep, 'rgba(18,36,40,.5)'); if (R() < luz) d.luz(x, y, pw - sep, ph - sep, LZ[(R() * 3) | 0]); } };
  /* el emblema y las letras del aviso de la empresa */
  const aviso = d => { const rojo = '#d6382c', lr = '#ff5f4d';
    camino(d, rojo, lr, c => { c.lineWidth = .17 * d.sx; c.beginPath(); c.moveTo(d.X(.75), d.Y(1)); c.lineTo(d.X(1.95), d.Y(3.95)); c.lineTo(d.X(3.15), d.Y(1)); c.closePath(); c.stroke();
      c.lineWidth = .12 * d.sx; c.beginPath(); c.moveTo(d.X(1.1), d.Y(1.55)); c.quadraticCurveTo(d.X(2.05), d.Y(2.6), d.X(2.6), d.Y(1.25)); c.stroke(); c.beginPath(); c.moveTo(d.X(2.8), d.Y(1.6)); c.quadraticCurveTo(d.X(1.8), d.Y(2.9), d.X(1.45), d.Y(2.75)); c.stroke();
      c.beginPath(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4 + Math.PI / 2, r = q % 2 ? .16 : .46; c[q ? 'lineTo' : 'moveTo'](d.X(1.95 + Math.cos(a) * r), d.Y(4.5 + Math.sin(a) * r)); } c.closePath(); c.fill(); });
    letras(d, 'energía', 8.55, 2.3, 2.5, rojo, '800', lr); letras(d, 'DE PEREIRA', 9.9, .8, .95, '#3f9a45', '700', '#5fd06a'); };

  /* fila alta: paño de vidrio del pasaje, muro de la notaría, vestíbulo de Aguas y Aguas, caja de vidrio de la esquina y fondo del atrio */
  for (const k of ['t0', 't1']) A.add(k, 6.2, 7.5, 28, d => { d.rr(0, 0, 6.2, 7.5, '#e4ecec'); const pw = 6.2 / 4;
    for (let q = 0; q < 4; q++) { const x = q * pw + .05, w = pw - .1; d.grad(x, .08, w, 3, '#3f858a', '#1f5258'); if (R() < .35) d.luz(x, .08, w, 3, LZ[(R() * 3) | 0]);
      if (R() < .3) { d.rr(x, 3.2, w, 1.35, '#9aa3a6'); for (let j = 0; j < 7; j++) d.r(x, 3.25 + j * .18, w, .05, '#6d777b'); } else vid(d, x, 3.2, w, 1.35, 1);
      vid(d, x, 4.7, w, 2.7, q & 1); if (R() < .6) letras(d, 'energía', x + w / 2, 5.7, .3, '#f4f8f7', '700', 0); } });
  A.add('not', 14.5, 10.1, 28, d => { d.rr(0, 0, 14.5, 10.1, '#eef0ee'); const ph = 10.1 / 5;
    rejilla(d, 0, 0, 2.2, 10.1, 1, 5, .12, .1, 0); rejilla(d, 3.1, 0, 11.4, 10.1, 5, 5, .12, .1, .04);
    d.rr(3.1, 3 * ph + .1, 9.3, ph - .2, '#f3f3f1'); d.rr(3.45, 3 * ph + .42, 1.15, 1.15, '#e6c332'); d.rr(3.74, 3 * ph + .66, .57, .67, '#f3f3f1'); letras(d, 'NOTARIA', 8.6, 3 * ph + .5, 1.2, '#3b3d40', '500', 0);
    d.rr(0, 3 * ph + .55, 2.2, .9, '#f3f3f1'); letras(d, 'NOTARIA', 1.1, 3 * ph + .8, .4, '#3b3d40', '500', 0); });
  A.add('agn', 4.2, 9.5, 28, d => { d.rr(0, 0, 4.2, 9.5, '#e4ecec'); rejilla(d, 0, 0, 4.2, 9.5, 3, 5, .1, .25, 0); d.rr(.2, 5.85, 3.8, 1.2, '#f3f5f4'); letras(d, 'AGUAS Y AGUAS', 2.1, 6.5, .36, '#2f6fa8', '700'); letras(d, 'DE PEREIRA', 2.1, 6.06, .27, '#4b9a3f', '700'); });
  A.add('pt', 5.6, 10.6, 24, d => { d.rr(0, 0, 5.6, 10.6, '#e2ebed'); rejilla(d, 0, 0, 5.6, 10.6, 3, 6, .1, .15, .05); });
  A.add('paso', 13.7, 10.6, 24, d => { d.rr(0, 0, 13.7, 10.6, '#20272b'); d.grad(0, 0, 13.7, 10.6, '#3b454a', '#171c20'); d.r(5.2, 0, 3.4, 3.1, '#9fb0b3'); d.luz(5.2, 0, 3.4, 3.1, '#6f7d82');
    for (const [x, y, w] of [[.5, 3.85, 3.6], [9.6, 3.85, 3.6], [.5, 7.45, 4], [9.1, 7.45, 4.1], [.4, .1, 4], [9.3, .1, 4]]) { vid(d, x, y, w, 2.6, 1); for (let q = 1; q < 3; q++) d.r(x + q * w / 3 - .03, y, .06, 2.6, '#dfe8e8'); if (R() < .8) d.luz(x, y, w, 2.6, '#ffe6b0'); }
    for (const y of [3.3, 6.9]) { d.rr(0, y, 13.7, .45, '#eef0ee'); for (let x = .2; x < 13.7; x += 1.1) d.r(x, y + .45, .06, 1, '#c5cacc'); d.r(0, y + 1.4, 13.7, .07, '#c5cacc'); d.r(0, y + .95, 13.7, .05, '#c5cacc'); }
    for (const x of [4.6, 8.7]) d.rr(x, 0, .5, 10.6, '#f1f2f0'); });
  /* avisos */
  A.add('ene', 14, 5.2, 48, d => { d.rr(0, 0, 14, 5.2, '#f1f3f1'); aviso(d); });
  A.add('agu', 3.6, 3.6, 48, d => { d.rr(0, 0, 3.6, 3.6, '#f1f3f1');
    camino(d, '#2f86c8', '#5fb4f0', c => { c.beginPath(); c.moveTo(d.X(1.55), d.Y(3.35)); c.bezierCurveTo(d.X(.35), d.Y(2.2), d.X(.7), d.Y(1.15), d.X(1.55), d.Y(1.15)); c.bezierCurveTo(d.X(2.4), d.Y(1.15), d.X(2.75), d.Y(2.2), d.X(1.55), d.Y(3.35)); c.fill(); });
    camino(d, '#5db146', '#8ee070', c => { c.beginPath(); c.moveTo(d.X(1.7), d.Y(1.3)); c.bezierCurveTo(d.X(2.5), d.Y(1.2), d.X(3.25), d.Y(1.9), d.X(3.2), d.Y(2.95)); c.bezierCurveTo(d.X(2.5), d.Y(2.7), d.X(1.9), d.Y(2.1), d.X(1.7), d.Y(1.3)); c.fill(); });
    letras(d, 'AGUAS Y AGUAS', 1.8, .62, .36, '#2f6fa8', '700', '#5fa8e6'); letras(d, 'DE PEREIRA', 1.8, .2, .27, '#4b9a3f', '700', '#7fd070'); });
  A.add('tc', 11, 3, 48, d => { d.rr(0, 0, 11, 3, '#f1f3f1'); const az = '#2b5fae', ve = '#69b23c'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if ((i + j) % 3 === 2) continue; const col = (i + j) & 1 ? ve : az; d.rr(.35 + i * .5, .95 + j * .5, .42, .42, col); d.luz(.35 + i * .5, .95 + j * .5, .42, .42, col); }
    tramo(d, [['torre', az], ['central', ve], [' P.H.', az]], 2.05, 1.1, 1.22, '700'); });
  /* entradas del pórtico, vidrieras del ala, locales del pasaje y del balcón */
  const tienda = (d, x0, w, h, col, txt, ctxt) => { d.grad(x0 + .12, 0, w - .24, h - .82, '#3b454a', '#1b2125'); const n = Math.max(2, Math.round(w / 1.6)), pw = (w - .3) / n; for (let q = 0; q < n; q++) { const x = x0 + .15 + q * pw + .04; d.grad(x, .08, pw - .08, h - .98, 'rgba(126,176,190,.5)', 'rgba(44,62,70,.45)'); if (R() < .5) d.r(x + .12, .1, pw - .32, .5 + R() * .9, GEN[(R() * 5) | 0]); if (R() < .75) d.luz(x, .08, pw - .08, h - .98, '#ffe6b0'); }
    d.rr(x0 + .08, h - .78, w - .16, .7, col); letras(d, txt, x0 + w / 2, h - .6, Math.min(.44, (w - .6) / (txt.length * .34)), ctxt, '800', ctxt); };
  A.add('en0', 7.5, 7.4, 30, d => { d.rr(0, 0, 7.5, 7.4, '#e9eded'); tienda(d, 0, 3.8, 3.5, '#c8372d', 'APOSTAR', '#ffffff'); tienda(d, 3.8, 3.7, 3.5, '#2f7fb0', 'DEPRISA', '#ffffff'); rejilla(d, 0, 3.6, 7.5, 3.8, 4, 2, .1, .3, .05); });
  A.add('en1', 7.5, 7.4, 30, d => { d.rr(0, 0, 7.5, 7.4, '#e9eded'); d.grad(.1, 0, 7.3, 3.5, '#414b50', '#1c2226'); for (let q = 1; q < 4; q++) d.r(q * 1.875 - .04, 0, .08, 3.5, '#dbe6e8'); d.r(0, 2.3, 7.5, .07, '#dbe6e8'); d.luz(.1, 0, 7.3, 2.3, '#8a7f66'); rejilla(d, 0, 3.6, 7.5, 3.8, 4, 2, .1, .3, .05); });
  for (const k of ['p0', 'p1']) A.add(k, 7, 5.6, 36, d => { d.rr(0, 0, 7, 5.6, '#eef1f0'); rejilla(d, .1, 1.4, 6.8, 4.1, 4, 3, .09, .12, .22); for (let q = 0; q < 4; q++) d.grad(.1 + q * 1.7 + .045, .1, 1.61, 1.25, '#a6ddde', '#83c8cc'); });
  A.add('s0', 6.2, 3.6, 36, d => { d.rr(0, 0, 6.2, 3.6, '#e9eded'); tienda(d, 0, 6.2, 3.6, '#2a5fae', 'VIAJES Y TURISMO', '#ffffff'); });
  A.add('s1', 6.2, 3.6, 36, d => { d.rr(0, 0, 6.2, 3.6, '#e9eded'); tienda(d, 0, 3.1, 3.6, '#f2f3f1', 'DEPRISA', '#1f4f9a'); tienda(d, 3.1, 3.1, 3.6, '#d1362c', 'AVIANCA', '#ffffff'); });
  A.add('s2', 6.2, 3.6, 36, d => { d.rr(0, 0, 6.2, 3.6, '#e9eded'); tienda(d, 0, 6.2, 3.6, '#d4302a', 'CLARO', '#ffffff'); });
  A.add('s3', 6.2, 3.6, 36, d => { d.rr(0, 0, 6.2, 3.6, '#e9eded'); tienda(d, 0, 6.2, 3.6, '#1c2f6e', 'PUNTO DIGITAL', '#ffffff'); });
  for (const k of ['b0', 'b1']) A.add(k, 5.5, 2.9, 36, d => { d.rr(0, 0, 5.5, 2.9, '#e9ecea'); d.grad(.25, 0, 5, 2.45, '#566067', '#262c30'); for (let q = 0; q < 3; q++) { const x = .3 + q * 1.65; d.grad(x, .06, 1.55, 2.3, 'rgba(130,180,190,.55)', 'rgba(50,70,78,.5)'); if (R() < .6) d.r(x + .15, .9, 1.2, 1, GEN[(R() * 5) | 0]); if (R() < .7) d.luz(x, .06, 1.55, 2.3, '#ffe6b0'); } });
  A.add('bar', 5.5, 1.05, 48, d => { for (const y of [.25, .5, .75, .97]) d.rr(0, y, 5.5, .08, '#c9ced0'); for (let x = 0; x < 5.5; x += 1.083) d.rr(Math.min(x, 5.41), 0, .09, 1.05, '#c9ced0'); });
  A.add('pg', 4.6, 4.4, 36, d => { d.rr(0, 0, 4.6, 4.4, '#dfe5e5'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = .06 + i * 1.135, y = .06 + j * 1.445; d.grad(x, y, 1.075, 1.385, '#b9cfd2', '#7f9ea6'); if (R() < .35) d.luz(x, y, 1.075, 1.385, LZ[0]); } });
  /* un piso de muro cortina (vidrios con su antepecho); la variante del oriente lleva las líneas blancas del paño y la del fondo de los vacíos va en sombra */
  const cortina = (k, w, np, enc, lineas, sombra) => A.add(k, w, HP, 40, d => { d.rr(0, 0, w, HP, '#2f7078'); const pw = w / np;
    for (let q = 0; q < np; q++) { const x = q * pw; vid(d, x + .04, .7, pw - .08, HP - .74, R() < .5); d.grad(x + .04, .1, pw - .08, .56, '#5aa29e', '#40888a'); if (R() < .22) d.r(x + .04, .7 + (HP - .74) * (.4 + R() * .35), pw - .08, (HP - .74) * .6, 'rgba(236,240,238,.5)'); if (R() < enc) d.luz(x + .04, .7, pw - .08, HP - .74, LZ[(R() * 3) | 0]); }
    d.r(0, 0, w, .1, '#eef1f0'); d.r(0, .64, w, .06, '#d3e1e3'); for (let q = 0; q <= np; q++) d.r(q * pw - .03, 0, .06, HP, '#d9e6e8');
    if (lineas) for (let q = 0; q < 3; q++) { const y = .5 + R() * 2.2, x = R() * (w - 2.4); d.linea(x, y, x + 1.2 + R() * 1.2, y, '#f4f7f6', .07); d.linea(x, y, x, Math.min(HP, y + .5 + R() * .8), '#f4f7f6', .07); } if (sombra) d.r(0, 0, w, HP, 'rgba(8,22,26,.45)'); });
  cortina('c0', 6.4, 4, .28); cortina('c1', 6.4, 4, .1); cortina('c2', 6.4, 4, .5); cortina('c3', 6.4, 4, 0); cortina('cp', 1.6, 1, .2); cortina('cs', 6.4, 4, .12, 0, 1); cortina('e0', 6.1, 4, .25, 1); cortina('e1', 6.1, 4, .1, 1);
  /* ventanas del muro blanco: corrida y estrecha del occidente, la del núcleo del sur y la franja alta del zócalo */
  A.add('rib', 8, 1.9, 40, d => { d.rr(0, 0, 8, 1.9, '#26343a'); for (let q = 0; q < 5; q++) { const x = .06 + q * 1.588; vid(d, x, .06, 1.52, 1.78, q & 1); if (R() < .3) d.r(x, .9, 1.52, .94, 'rgba(236,240,238,.5)'); if (R() < .3) d.luz(x, .06, 1.52, 1.78, LZ[(R() * 3) | 0]); } });
  A.add('vn', 1.8, 1.9, 40, d => { d.rr(0, 0, 1.8, 1.9, '#26343a'); vid(d, .06, .06, .81, 1.78, 0); vid(d, .93, .06, .81, 1.78, 1); if (R() < .4) d.luz(.06, .06, 1.68, 1.78, LZ[0]); });
  A.add('vc', 1.5, 2.2, 40, d => { d.rr(0, 0, 1.5, 2.2, '#26343a'); vid(d, .07, .07, 1.36, .62, 1); vid(d, .07, .76, 1.36, 1.37, 0); if (R() < .5) d.luz(.07, .76, 1.36, 1.37, LZ[1]); });
  A.add('pf', 6.4, 1.6, 36, d => { d.rr(0, 0, 6.4, 1.6, '#eef1f0'); for (let q = 0; q < 4; q++) { vid(d, .08 + q * 1.58, .1, 1.5, 1.4, q & 1); if (R() < .3) d.luz(.08 + q * 1.58, .1, 1.5, 1.4, LZ[1]); } });
  return A;
}

/* ───────── geometría ───────── */
const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
/* paño vertical sobre la línea e del marco; la textura da una vuelta cada 3,2 m, contando la altura desde el techo del zócalo */
function pano(B, F, s0, s1, e, z0, z1, col) { const u = 3.2; B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / u, (z0 - ZPM) / u, s1 / u, (z0 - ZPM) / u, s1 / u, (z1 - ZPM) / u, s0 / u, (z1 - ZPM) / u], col); }
/* caja en el marco: de s0 a s1, de e0 a e1 y de z0 a z1. tapas: 0 ninguna, 1 la de arriba, 2 las dos */
function caj(B, F, s0, s1, e0, e1, z0, z1, col, tapas) {
  const k = 3.2, p = (s, e, z) => P3(F, s, e, z), uv = (a, b) => [0, 0, a / k, 0, a / k, b / k, 0, b / k], w = s1 - s0, d = e1 - e0, h = z1 - z0;
  B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), uv(w, h), col); B.quad(p(s1, e0, z0), p(s0, e0, z0), p(s0, e0, z1), p(s1, e0, z1), uv(w, h), col);
  B.quad(p(s1, e1, z0), p(s1, e0, z0), p(s1, e0, z1), p(s1, e1, z1), uv(d, h), col); B.quad(p(s0, e0, z0), p(s0, e1, z0), p(s0, e1, z1), p(s0, e0, z1), uv(d, h), col);
  if (tapas !== 0) B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), uv(w, d), col);
  if (tapas === 2) B.quad(p(s0, e0, z0), p(s1, e0, z0), p(s1, e1, z0), p(s0, e1, z0), uv(w, d), col);
}

export function buildEnergia() {
  if (!ENE.ready) return; const O = new Obra('energia'), M = materiales(), A = calcas(), cal = A.mat(.9), D = O.buf(cal, false, 1);
  TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const Bp = O.buf(M.pan), Bh = O.buf(M.hor), Bt = O.buf(M.techo), Bg = O.buf(M.cris, false, 3), Bz = O.buf(M.vazul, false, 3), Bj = O.buf(M.jard, false), Ba = O.buf(M.azul), Rb = rnd(909);
  const g2 = (u, v) => { const p = xy(u, v); return suelo(p[0], p[1]); };
  /* una calca estirada a su hueco; vuelta: vista desde el norte (marco u) o desde el occidente (marco v) */
  const cal4 = (F, k, s0, s1, e, z0, z1, vuelta) => D.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), A.uv(k, vuelta));
  const CW = ['c0', 'c1', 'c2', 'c3'];
  /* muro cortina por pisos: de s0 a s1 sobre la línea e, pisos k0 a k1 */
  const cortina = (F, s0, s1, e, k0, k1, vuelta, keys) => { const K = keys || CW, n = Math.max(1, Math.round((s1 - s0) / 6.4)), w = (s1 - s0) / n; for (let k = k0; k <= k1; k++) for (let i = 0; i < n; i++) cal4(F, K[(Rb() * K.length) | 0], s0 + i * w, s0 + (i + 1) * w, e, zp(k), zp(k + 1), vuelta); };
  const plano = (B, u0, u1, v0, v1, z, col) => B.quad(P3(FU, u0, v0, z), P3(FU, u1, v0, z), P3(FU, u1, v1, z), P3(FU, u0, v1, z), null, col);
  const vert = (B, F, s0, s1, e, z0, z1) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1));
  /* un local a pie de calle: del andén (con su pendiente) a la cenefa */
  const local = (F, s0, s1, e, k, zf, vuelta) => { const q0 = F.pt(s0, e), q1 = F.pt(s1, e), z = Math.min(suelo(q0[0], q0[1]), suelo(q1[0], q1[1])) - .15; cal4(F, k, s0, s1, e, z, zf, vuelta); };

  /* 1. el zócalo: cuerpo principal (a ras de la torre por el sur), bloque de la notaría, ala de la calle 18 con la caja de vidrio de la esquina, cuerpo del paño de vidrio del pasaje y sus techos */
  caj(Bp, FU, PW, PE, 0, TV, ZG, ZPM, BLA, 0); caj(Bp, FU, PW, UN, TV, PN, ZG, ZPM, BLA, 0); caj(Bp, FU, WW, PW, PS, WN, ZG, ZPW, BLA, 0); caj(Bp, FU, WW, -14, PS, .5, ZPW, ZPW + 1.6, BLA, 1); caj(Bp, FU, PW, UA0, PS, 0, ZG, ZC, BLA, 0);
  plano(Bt, PW, PE, 0, TV, ZPM, AZT); plano(Bt, PW, UN, TV, PN, ZPM, AZT); plano(Bt, WW, PW, PS, WN, ZPW, AZT); plano(Bt, PW, UA0, PS, 0, ZC, GRC);
  for (const [u, v] of [[-16.5, 9], [-12.5, 12.5], [-9, 7.5]]) caj(Bh, FU, u - 1, u + 1, v - .7, v + .7, ZPW, ZPW + 1, GRM, 1);   /* equipos de aire sobre el ala */

  /* 2. el pórtico de la carrera 10: explanada a nivel de la entrada, escalinata, columnas, viga, techo de vidrio azul, jardinera, entradas, vestíbulo de Aguas y Aguas y muro de la notaría */
  { const U0 = 18.6, U1 = 22.6, V0 = 30.4, alto = Math.max(.35, ZE - g2((U0 + U1) / 2, PN + 1)), n = Math.max(2, Math.round(alto / .175)), h = alto / n, dv = (PN - V0) / (n - 1);
    caj(Bh, FU, UN, U0, TV, PN, ZG, ZE, CON, 1); caj(Bh, FU, U1, PE, TV, PN, ZG, ZE, CON, 1); caj(Bh, FU, U0, U1, TV, V0, ZG, ZE, CON, 1);
    for (let j = 1; j < n; j++) caj(Bh, FU, U0, U1, V0 + (j - 1) * dv, V0 + j * dv, ZG, ZE - j * h, CON, 1);
    for (const u of [17.6, 28.4, 34.4, 40.4, 45.9]) { caj(Bp, FU, u - .45, u + .45, 31.9, 32.8, ZG, ZPM - 1.4, BLA, 0); caj(Bp, FU, u - .3, u + .3, TV, 31.8, ZPM - 1.2, ZPM - .3, BLA, 2); }
    caj(Bp, FU, UN, PE, 31.8, 32.9, ZPM - 1.4, ZPM, BLA, 2);
    Bz.quad(P3(FU, UN, TV, ZPM + .9), P3(FU, PE, TV, ZPM + .9), P3(FU, PE, 31.8, ZPM - .1), P3(FU, UN, 31.8, ZPM - .1));
    for (const u of [25.9, 30.8]) cyl(O.parts, xy(u, 29.7), ZE, .45, .45, ZPM - ZE - .4, M.gris, 12, true);
    caj(Bh, FU, 22.9, 33.6, 30.7, PN, ZE, ZE + .55, CON, 0); plano(Bj, 23.05, 33.45, 30.85, PN - .15, ZE + .48);
    for (let i = 0; i < 4; i++) cal4(FU, i & 1 ? 'en0' : 'en1', UN + i * 7.5, UN + (i + 1) * 7.5, TV + .03, ZE, ZE + 7.4, true);
    cal4(FV, 'pt', TV + .2, PN - .3, UN + .03, ZE, ZE + 9.2); cal4(FU, 'agn', 12.1, 16.3, PN + .03, 1408.2, 1417.7, true); cal4(FU, 'not', -3.05, 11.45, PN + .03, 1407.5, 1417.6, true); }

  /* 3. el frente al pasaje peatonal. De occidente a oriente: la caja de vidrio de la esquina, el paño de vidrio sobre los locales, el atrio abierto bajo la torre y el bloque bajo de locales con balcón */
  { const TI = ['s2', 's0', 's3', 's1', 's0', 's1', 's2'], n = 4, w = (UA0 + 14) / n, V1 = PS - .8, Z0 = ZWF + .5;
    for (let i = 0; i < n; i++) { const u0 = -14 + i * w, u1 = u0 + w; local(FU, u0, u1, PS - .03, TI[i], ZWF); D.quad(P3(FU, u0, PS - .04, Z0), P3(FU, u1, PS - .04, Z0), P3(FU, u1, V1 - .04, ZS), P3(FU, u0, V1 - .04, ZS), A.uv(i & 1 ? 't1' : 't0')); }
    Bp.quad(P3(FU, -14, PS, Z0), P3(FU, UA0, PS, Z0), P3(FU, UA0, V1, ZS), P3(FU, -14, V1, ZS), null, BLA); for (const u of [-14, UA0]) Bp.tri(P3(FU, u, PS, Z0), P3(FU, u, V1, ZS), P3(FU, u, PS, ZS), null, BLA);
    caj(Ba, FU, -14, UA0, PS - 1.3, PS, ZWF, Z0, undefined, 2); caj(Bp, FU, -14, UA0, V1 - .1, PS, ZS, ZC, BLA, 2);
    /* la baldosa del pasaje, tendida sobre el relieve hasta la calle peatonal y dentro del atrio */
    O.losa([[WW - 1.5, -10.6], [PE, -10.6], [PE, PS], [WW - 1.5, PS]].map(q => xy(q[0], q[1])), [], .07, M.piso, 2.4, null, 2.5); O.losa([[UA0, PS], [UA1, PS], [UA1, -.05], [UA0, -.05]].map(q => xy(q[0], q[1])), [], .07, M.piso, 2.4, null, 2.5);
    /* el atrio: fondo de galerías y las dos columnas redondas que suben hasta el volumen de vidrio */
    { const z = g2((UA0 + UA1) / 2, PS - .8) - .3; cal4(FU, 'paso', UA0, UA1, -.03, z, ZS); for (const u of [15.2, 20.4]) cyl(O.parts, xy(u, -2.3), z - .3, .48, .48, ZS - z + .3, M.blanco, 14, true); }
    /* el bloque bajo: locales, cenefa azul, balcón de tres vanos con baranda, el cuerpo alto de la vidriera y el remate oriental */
    const UB = 36, UC = 41.5, VB = PS + 1.8, ZB = ZLF + .5, BAY = [UA1, 28.4, 32.2, UB];
    caj(Bp, FU, UA1, UB, VB, 0, ZG, ZL, BLA, 0); plano(Bt, UA1, UB, VB, 0, ZL, TEJ); caj(Bp, FU, UA1, UB, PS, VB, ZG, ZB, BLA, 1); caj(Bp, FU, UA1, UB, PS, VB, ZL - .8, ZL, BLA, 2);
    for (const u of [UA1 + .25, 28.4, 32.2, UB - .25]) caj(Bp, FU, u - .25, u + .25, PS, PS + .5, ZB, ZL - .8, BLA, 0);
    for (let i = 0; i < 3; i++) { const u0 = BAY[i], u1 = BAY[i + 1]; local(FU, u0, u1, PS - .03, TI[3 + i], ZLF); cal4(FU, i & 1 ? 'b1' : 'b0', u0 + .1, u1 - .1, VB - .03, ZB, ZL - .8); cal4(FU, 'bar', u0 + .25, u1 - .25, PS - .02, ZB, ZB + 1.05); }
    caj(Bp, FU, UB, UC, PS, 0, ZG, ZLB, BLA, 0); plano(Bt, UB, UC, PS, 0, ZLB, GRC); local(FU, UB, UC, PS - .03, 's1', ZLF); cal4(FU, 'pg', UB + .45, UC - .45, PS - .03, ZLF + 1.3, ZLF + 5.7);
    caj(Bp, FU, UC, PE, PS, 0, ZG, ZL, BLA, 0); plano(Bt, UC, PE, PS, 0, ZL, GRC); local(FU, UC, PE, PS - .03, 's0', ZLF); cal4(FU, 'pf', UC + .4, PE - .4, PS - .03, ZLF + 1.6, ZLF + 3);
    caj(Ba, FU, UA1, PE, PS - 1.3, PS, ZLF, ZB, undefined, 2);
    /* la esquina y el ala de la calle 18: caja de vidrio, locales, las dos vidrieras grandes y las franjas altas */
    cal4(FU, 'pt', WW, -14, PS - .03, ZWF + .6, ZPW + 1.3); cal4(FV, 'pt', PS, .5, WW - .03, ZWF + .6, ZPW + 1.3, true); local(FU, WW, -14, PS - .03, 's3', ZWF); local(FV, PS, .5, WW - .03, 's0', ZWF, true);
    for (let i = 0; i < 3; i++) local(FV, .5 + i * 5.53, .5 + (i + 1) * 5.53, WW - .03, TI[i + 1], 1407.3, true);
    for (const [vc, k] of [[4.75, 'p0'], [12.85, 'p1']]) { cal4(FV, k, vc - 3.5, vc + 3.5, WW - .03, 1407.7, 1413.1, true); cal4(FV, 'pf', vc - 3.2, vc + 3.2, WW - .03, 1413.8, 1415.4, true); } }

  /* 4. la torre. Norte: marco blanco (machones y viga alta), muro cortina, el vacío de tres pisos y la caja de vidrio saliente */
  caj(Bp, FU, 0, 2.2, TV - .8, TV + .35, ZPM, ZF, BLA, 1); caj(Bp, FU, TU - 2.2, TU, TV - .8, TV + .35, ZPM, ZF, BLA, 1); caj(Bp, FU, 2.2, TU - 2.2, TV - .8, TV + .35, ZF - 1.2, ZF, BLA, 2);
  pano(Bp, FU, 2.2, UV, TV, ZPM, zp(3), BLA); pano(Bp, FU, 2.2, UV, TV, zp(6), ZR + .8, BLA); pano(Bp, FU, UV, TU - 2.2, TV, ZPM, ZR + .8, BLA);
  cortina(FU, 2.2, UV, TV + .03, 0, 2, true); cortina(FU, 2.2, TU - 2.2, TV + .03, 6, 8, true); cortina(FU, UV, TU - 2.2, TV + .03, 0, 1, true);
  caj(Bp, FU, UV, TU - 2.2, TV, TV + 2, zp(2), zp(6), BLA, 2); cortina(FU, UV, TU - 2.2, TV + 2.03, 2, 5, true);
  for (let k = 2; k <= 5; k++) { cal4(FV, 'cp', TV, TV + 2, UV - .03, zp(k), zp(k + 1), true); cal4(FV, 'cp', TV + .35, TV + 2, TU - 2.17, zp(k), zp(k + 1)); }
  { const v0 = TV - 5.5; plano(Bp, 2.2, UV, v0, TV, zp(3) + .02, SOF); plano(Bp, 2.2, UV, v0, TV, zp(6) - .02, SOF); pano(Bp, FV, v0, TV, 2.2, zp(3), zp(6), BLA); pano(Bp, FV, v0, TV, UV, zp(3), zp(6), BLA); pano(Bp, FU, 2.2, UV, v0, zp(3), zp(6), OSC);
    cortina(FU, 2.2, UV, v0 + .03, 3, 5, true, ['cs']); vert(Bg, FU, 2.2, UV, TV, zp(3), zp(3) + 1.1); }

  /* 5. occidente: muro blanco hasta el machón de la esquina sur, con la ventana estrecha y la corrida en cada piso y el aviso arriba */
  pano(Bp, FV, 0, TV, 0, ZPM, ZF, BLA); pano(Bp, FV, VS, 0, 0, ZC, ZF, BLA);
  for (let k = 0; k <= 7; k++) { cal4(FV, 'vn', 18.6, 20.4, -.03, zp(k) + .9, zp(k) + 2.8, true); cal4(FV, 'rib', 3.6, 11.6, -.03, zp(k) + .9, zp(k) + 2.8, true); }
  for (let k = -1; k <= 7; k++) cal4(FV, 'vn', -2.8, -1, -.03, zp(k) + .9, zp(k) + 2.8, true);
  cal4(FV, 'ene', 5.5, 20.5, -.04, ZF - 5.9, ZF - .33, true);

  /* 6. sur: el machón, la caja de vidrio baja y el vacío de la esquina; el volumen de vidrio en voladizo sobre el atrio con la franja de los avisos; la franja de color óxido y el núcleo de ventanas */
  pano(Bp, FU, 0, 2.2, VS, ZC, ZF, BLA); pano(Bp, FV, VS, 0, 2.2, ZC, ZF, BLA); pano(Bp, FU, 2.2, 6.5, 0, ZPM, zp(8), SOF);
  caj(Bp, FU, 2.2, 6.5, VS + 1.3, 0, ZS, zp(3), BLA, 2); cortina(FU, 2.2, 6.5, VS + 1.27, -2, 2, false, ['c1', 'c3']); vert(Bz, FU, 2.2, 6.5, VS + 1.3, zp(3), zp(3) + 1.1);
  plano(Bp, 2.2, 6.5, VS, 0, zp(8), SOF); for (let k = 3; k <= 7; k++) cal4(FU, 'vn', 3.45, 5.25, -.03, zp(k) + .9, zp(k) + 2.8);
  caj(Bp, FU, 6.5, UA1, VS, 0, ZS, zp(8), BLA, 2); cortina(FU, 6.5, UA1, VS - .03, -2, 7, false);
  cortina(FV, VS, 0, 6.47, 3, 7, true, ['cs']); for (let k = -2; k <= 2; k++) cal4(FV, 'cp', VS, VS + 1.3, 6.47, zp(k), zp(k + 1), true); cortina(FV, VS, 0, UA1 + .03, -2, 7, false, ['c3', 'c1']);
  caj(Bp, FU, 2.2, UA1, VS, VS + .4, zp(8), ZF, BLA, 1); pano(Bp, FV, VS + .4, 0, UA1, zp(8), ZF, BLA); plano(Bt, 0, UA1, VS + .4, 0, ZR, TEJ);
  cal4(FU, 'ene', 3.2, 17.2, VS - .04, ZF - 5.9, ZF - .7); cal4(FU, 'agu', 20.2, 23.8, VS - .04, ZF - 5.1, ZF - 1.5);
  caj(Bp, FU, UA1, 27.2, -.5, 0, ZL, ZF, BLA, 1); caj(Bp, FU, 29.2, TU, -.5, 0, ZL, ZF, BLA, 1); pano(Bp, FU, 27.2, 29.2, -.03, ZL, ZF, OXI);
  for (let k = -2; k < NP; k++) for (const u of [25.85, 30.6]) cal4(FU, 'vc', u - .75, u + .75, -.53, zp(k) + .7, zp(k) + 2.9);

  /* 7. oriente: los dos tramos blancos y el cuerpo saliente de flancos rojos, con su paño de vidrio enmarcado y el aviso en la coronación */
  pano(Bp, FV, 0, BV0, TU, ZPM, ZF, BLA); pano(Bp, FV, BV1, TV, TU, ZPM, ZF, BLA);
  pano(Bp, FU, TU, BU, BV0, ZPM - 6, ZF, RED); pano(Bp, FU, TU, BU, BV1, ZPM - 6, ZF, RED); pano(Bp, FV, BV0, BV1, BU, ZPM - 6, ZF, RED);
  caj(Bp, FV, 6.5, 7.3, BU, BU + .25, ZPM - 6, ZF, BLA, 1); caj(Bp, FV, 19.55, 20.35, BU, BU + .25, ZPM - 6, ZF, BLA, 1);
  pano(Bp, FV, 7.3, 19.55, BU + .05, ZR, ZF, BLA); cortina(FV, 7.3, 19.55, BU + .06, -1, NP - 1, false, ['e0', 'e1']);
  { const w = 11.6, h = w * 3 / 11; cal4(FV, 'tc', 13.42 - w / 2, 13.42 + w / 2, BU + .09, ZR + .22, ZR + .22 + h); }

  /* 8. cubierta: losa, cuarto de máquinas, las dos torres de enfriamiento y las antenas */
  plano(Bt, 0, TU, 0, TV, ZR, GRC); plano(Bt, TU, BU, BV0, BV1, ZR, GRC); caj(Bp, FU, 6.5, 14, 15, 22, ZR, ZR + 2.8, GRM, 1);
  for (const [u, v] of [[19.5, 10.2], [26.4, 10.1]]) { cyl(O.parts, xy(u, v), ZR, 2.3, 2.1, 2.5, M.acero, 16, true); cyl(O.parts, xy(u, v), ZR + 2.5, 1.5, 1.5, .22, M.negro, 12, false); }
  for (const [u, v, h] of [[32, 24, 6], [29.6, 24.6, 4.5], [3, 3.6, 5], [38.5, 13, 5.5], [10, 10, 4]]) cyl(O.parts, xy(u, v), ZR, .07, .04, h + 2.8, M.acero, 5, false);

  const g = O.fin(); G.scene.add(g); ENE.group = g; ENE.tri = O.tri; ENE.pt = xy;
}
