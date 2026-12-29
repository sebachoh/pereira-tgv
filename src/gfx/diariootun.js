/* Edificio Diario del Otún (carrera 10 entre las calles 19 y 20, calle 19 n.º 9-50 / carrera 10 n.º 19-52): la torre de la sede
   del periódico El Diario (antes El Diario del Otún) y su zócalo, el «Complejo Urbano Diario del Otún», pieza por pieza.
   La planta de la torre es la del IGAC 1:1.000 (capa Construccion_R, caras sur y oriente con los quiebres de las esquinas) y la de
   OpenStreetMap (caras norte y occidente); la cubierta de la torre (1 485,85 m) y el nivel de la terraza de la carrera 10
   (1 412,6 m) son cotas del IGAC; la planta de la esquina de la calle 20 y la línea de la calle 19 también. Tal como se ve en
   Street View (2022-2024) y en la foto aérea de Esri:
   · la torre octogonal de 26,5 × 21,6 m y 23 niveles, de estuco salmón, con las cuatro esquinas achaflanadas en diente (dos
     franjas de concreto gris y un cuerpo saliente con ventanas); al sur y al norte, ventanas sueltas en los seis pisos bajos y
     encima una franja central de muro cortina azul entre dos machones; al oriente y al occidente, muro cortina casi de lado a
     lado desde el cuarto piso; arriba, sobre la carrera 10, el rótulo «El Diario» en letras verdes;
   · en la cubierta, el anillo de pérgola blanca que se ve en la foto aérea, el cuarto de máquinas, los tanques y las antenas;
   · sobre la carrera 10, la terraza del café con baranda de vidrio y parasoles rojos, volada sobre una galería de columnas
     redondas con locales; al occidente, el pórtico del centro comercial: escalinata, dos columnas altas y la losa blanca de
     borde terracota, con la entrada del parqueadero al lado;
   · en la esquina de la calle 20, el edificio de tres pisos enchapado en baldosa gris parda con ventanas corridas;
   · en la esquina de la calle 19, la plazoleta en alto con su escalinata, palmas, quioscos y la escultura del mapa, y al fondo
     el ala salmón de la calle 19 con su paño de vidrio.
   Estimado: la altura de piso (3,4 m), el reparto de ventanas por piso, el ancho de las franjas de vidrio, la cota de la
   plazoleta (1 407,6 m, a ras de la acera de la calle 19 en su extremo norte) y de la galería (1 409,9 m), la altura del pórtico
   y de la esquina de la calle 20, lo que hay en la cubierta y la placa con el nombre del edificio. El rótulo del periódico va
   en letra corriente con su color; los locales son genéricos; la escultura es la genérica del mapa. */
import * as THREE from 'three';
import { W } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { cyl, beam } from './victoria.js';
import { Obra, Mascara, dentro, rnd, suelo } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';

export const DIA = { ready: false, tri: 0, ocultos: 0, plantas: 0 };

/* el marco: u a lo largo de la cara sur de la torre (hacia el oriente, casi la carrera 10) y v hacia la carrera 9; origen en el
   arranque de la cara sur (IGAC). La carrera 10 corre por v ≈ −14, la calle 20 por u ≈ −55 y la calle 19 por u ≈ 41 */
const O0 = [2858.4, 3298.98], DU = [.99202, -.12605], DV = [.12605, .99202];
const xy = (u, v) => [O0[0] + DU[0] * u + DV[0] * v, O0[1] + DU[1] * u + DV[1] * v];
const uvDe = (x, y) => { const dx = x - O0[0], dy = y - O0[1]; return [dx * DU[0] + dy * DU[1], dx * DV[0] + dy * DV[1]]; };
/* cotas: plazoleta, galería, terraza (IGAC), alto de piso, pisos sobre la terraza, losa de cubierta, coronación (IGAC) y pérgola */
const ZP = 1407.6, ZA = 1409.9, ZT = 1412.6, HP = 3.4, NP = 21, ZR = ZT + NP * HP, ZC = 1485.85, ZK = 1489.6, zk = k => ZT + (k - 1) * HP;
/* la torre: octógono de esquinas achaflanadas (CH) en diente: el cuerpo central de cada chaflán sale SAL metros */
const U0 = -6.4, U1 = 20.1, V1 = 21.6, CH = 6.2, SAL = .95, FL = 2.5;
const OCT = [[U0 + CH, 0], [U1 - CH, 0], [U1, CH], [U1, V1 - CH], [U1 - CH, V1], [U0 + CH, V1], [U0, V1 - CH], [U0, CH]];
/* zócalo: terraza del café, galería, plazoleta (lo que se levanta), pórtico, esquina de la calle 20, bloque del centro comercial y ala de la calle 19 */
const DECK = [[-6.3, -3], [17.5, -3], [17.5, 3.6], [13.9, 0], [-.2, 0], [-6.3, 6.1]];
const WALK = [[-6.3, -3], [12, -3], [12, 0], [-.2, 0], [-6.3, 6.1]];
const PZ = [[17.5, -2.2], [33.2, -2.2], [33.2, 23.8], [-.2, 23.8], [-.2, 21.6], [13.9, 21.6], [20.1, 15.4], [20.1, 6.2], [17.5, 3.6]];
const CB = [[-36.6, -4.65], [-22.85, -4.65], [-22.85, 13], [-46.4, 14.7], [-46.3, 2.7]];
const MB = [[-22.85, 4], [-6.4, 4], [-6.4, 15.4], [-.2, 21.6], [-.2, 23.5], [-22.85, 23.5]];
/* el andén entre la calle y los edificios: carrera 10, calle 19 y calle 20 */
const PAV = [[-50, -12], [38, -12], [38, 37], [33.6, 37], [33.6, 23.8], [33.3, 23.8], [33.3, -2.3], [17.4, -2.3], [17.4, -2.6], [-6.3, -2.6], [-6.3, -.8], [-22.85, -.8], [-22.85, -4.3], [-36.4, -4.3], [-45.95, 2.7], [-46.05, 20], [-50, 20]];
const WG = [[23.2, 23.8], [33.6, 23.8], [33.6, 36.2], [23.2, 36.2]];
/* lo que se rehace: los volúmenes genéricos con el centro aquí dentro se ocultan */
const ZONA = [[-47.5, -8], [35, -8], [35, 34], [21, 34], [21, 22.4], [13, 22.4], [-4, 23.5], [-23, 23.5], [-23, 13.6], [-47.5, 15.4]];
const ZCB = 1412.6, ZCB3 = 1416, ZCBR = 1419.4, ZCBP = 1420;   /* esquina de la calle 20: pisos segundo y tercero, cubierta y antepecho (bajó con el suelo: padCarrera10) */
const ZMB = 1427, ZWG = 1427.9, ZCAN = 1419.3;                   /* bloque del centro comercial, ala de la calle 19 y losa del pórtico (abajo) */
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const SALM = C('#e2a98c'), SALO = C('#d29a7e'), GRIS = C('#8f8d88'), BLA = C('#efede7'), CRE = C('#e6d9c3'), TERR = C('#9c4d36'), TECH = C('#9a9a96'), TECO = C('#7c7c79'), BALD = C('#6f655e');
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, DS = THREE.DoubleSide;
const P3 = (p, z) => { const q = xy(p[0], p[1]); return [q[0], q[1], z]; };

/* una mata puesta a mano (veg.js lee de W.forceTree la silueta, el alto, la especie y el resalto sobre el suelo) */
const planta = (u, v, h, sp, mas) => { const p = xy(u, v), x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), Object.assign({ sp, h }, mas)); DIA.plantas++; };

/* ───────── al cargar el mundo: la plazoleta de la calle 19 se pisa a su cota (el relieve dibujado no se toca: lo tapa la losa) ───────── */
export function padDiario() {
  const Q = PZ.map(p => xy(p[0], p[1])); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of Q) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const pad = { x0, y0, x1, y1, top: (x, y, z) => (dentro(x, y, Q) ? ZP : z), cut: (x, y, z) => z, calles: false }; (W.pads = W.pads || []).push(pad); DIA.pad = pad;
}

/* ───────── antes de levantar la ciudad: fuera la torre y el zócalo genéricos y los árboles del mapa; las palmas de la esquina ───────── */
export function prepDiario() {
  if (!W.cellPT || !W.bHide) return; let nh = 0; const Q = ZONA.map(p => xy(p[0], p[1]));
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x > 2800 && x < 2905 && y > 3280 && y < 3340 && dentro(x, y, Q)) { W.bHide[b] = 1; nh++; } }
  const m = new Mascara(2795, 3280, 2910, 3345, 2); m.poli(Q, 1); m.aplica();
  for (const [u, v, h, dz] of [[27.5, -5.2, 10.5, 0], [31.5, .9, 7.5, .5], [31.5, 10.5, 8.5, .5], [-3.5, -4.2, 5.5, 0]]) planta(u, v, h, 2, { esp: 'plumosa', dz });
  DIA.ocultos = nh; DIA.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(1982), M = {}, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, side: DS }, o));
  const grano = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'; c.fillRect(R() * w, R() * h, 2 + R() * 8, 2 + R() * 8); } };
  /* estuco: una vuelta es un piso (3,4 m) por 1,7 m, con la junta del entrepiso; el color lo pone cada paño */
  M.est = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f4f2ee'; c.fillRect(0, 0, w, h); grano(c, w, h, 420, .03); c.fillStyle = 'rgba(60,40,30,.13)'; c.fillRect(0, h - 2, w, 1.5); c.fillStyle = 'rgba(0,0,0,.05)'; c.fillRect(0, h - 40, w, 1); })), vertexColors: true });
  /* baldosa de fachada de 60 cm (esquina de la calle 20): una vuelta de 1,7 × 3,4 m */
  M.bal = std({ map: rep(tex(96, 192, (c, w, h) => { c.fillStyle = '#f0eeea'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { c.fillStyle = 'rgba(' + (R() < .5 ? '0,0,0' : '255,255,255') + ',' + (.03 + R() * .05) + ')'; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } c.fillStyle = 'rgba(40,30,25,.28)'; for (let i = 0; i <= 3; i++) c.fillRect(i * 32 - 1, 0, 1.5, h); for (let j = 0; j <= 6; j++) c.fillRect(0, j * 32 - 1, w, 1.5); })), vertexColors: true, roughness: .6 });
  M.techo = std({ map: rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#e6e6e2'; c.fillRect(0, 0, w, h); grano(c, w, h, 200, .06); })), vertexColors: true, roughness: .95 });
  M.piso = std({ map: rep(tex(128, 128, (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) & 1 ? '#cfc6b6' : '#ddd5c6'; c.fillRect(i * 32, j * 32, 32, 32); } c.fillStyle = '#b77a66'; c.fillRect(0, 60, w, 8); grano(c, w, h, 200, .03); c.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 32, 0, 1, h); c.fillRect(0, i * 32, w, 1); } })), roughness: .9 });
  /* andén de baldosa gris con la cenefa rojiza de las aceras del centro */
  M.anden = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#76716a'; c.fillRect(0, 0, w, h); grano(c, w, h, 300, .04); c.strokeStyle = 'rgba(120,58,48,.4)'; c.lineWidth = 5; c.beginPath(); for (let x = 0; x <= w; x += 4) c.lineTo(x, 96 + Math.sin(x / w * Math.PI * 4) * 9); c.stroke(); c.fillStyle = 'rgba(0,0,0,.1)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 32, 0, 1, h); c.fillRect(0, i * 32, w, 1); } })), roughness: .92 });
  M.cris = std({ color: 0x9fcfd0, transparent: true, opacity: .32, roughness: .06, metalness: .3, depthWrite: false });
  M.cre = std({ color: 0xe6d9c3, roughness: .7 }); M.acero = std({ color: 0xb5b9bb, roughness: .4, metalness: .55 }); M.blanco = std({ color: 0xf2f2ee, roughness: .6 });
  M.rojo = std({ color: 0xc0262a, roughness: .7 }); M.verde = std({ color: 0x2f6e4a, roughness: .6 }); M.azul = std({ color: 0x2c5a98, roughness: .6 }); M.oscuro = std({ color: 0x2b2f33, roughness: .5 });
  /* la luz de balizaje de la antena */
  M.baliza = std({ color: 0xb01818, emissive: 0xff2a1a, emissiveIntensity: 0, roughness: .4 }); M.baliza.userData.night = 4;
  return M;
}

/* ───────── calcas: ventanas, muro cortina, locales, entradas y el rótulo, cada una a su tamaño, con su luz de noche ───────── */
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(1906), LZ = ['#fff0c8', '#ffe6b0', '#e8f0ff'], GEN = ['#c9483c', '#e5c24a', '#4a79c2', '#e9e6dc', '#58a05a', '#8a4fa0'];
  const letras = (d, t, x, y, alto, col, est, luz) => { for (const [c, k] of [[d.c, col], [d.e, luz === undefined ? col : luz]]) { if (!k) continue; c.fillStyle = k; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = (est || '700') + ' ' + Math.round(alto * d.sy) + 'px ' + PALO; c.fillText(t, d.X(x), d.Y(y)); } };
  const vid = (d, x, y, a, b, t) => d.grad(x, y, a, b, t ? '#b4c8d6' : '#9fb7c9', t ? '#56718a' : '#4a6680');   /* vidrio gris azulado que refleja el cielo */
  /* ventana suelta del estuco: marco claro, vidrio con montante y, a veces, cortina; 0 y 1 apagadas, 2 y 3 encendidas */
  for (let q = 0; q < 4; q++) A.add('w' + q, 1.6, 1.8, 48, d => { d.rr(0, 0, 1.6, 1.8, '#d9d4cc'); vid(d, .07, .07, 1.46, 1.2, q & 1); vid(d, .07, 1.33, 1.46, .4, 1); d.r(.78, .07, .05, 1.2, '#cfcac2');
    if (q === 1) d.r(.07, .07, 1.46, .8, 'rgba(232,228,214,.7)'); if (q >= 2) { d.luz(.07, .07, 1.46, 1.66, LZ[q - 2]); if (q === 3) d.r(.07, .5, 1.46, .7, 'rgba(240,236,220,.45)'); } });
  /* un vano de muro cortina por piso: antepecho de vidrio opaco, vidrio de visión con su parteluz y, a veces, una ventana proyectante abierta */
  for (let q = 0; q < 6; q++) A.add('g' + q, 2.8, HP, 40, d => { d.rr(0, 0, 2.8, HP, '#a4adb3'); d.grad(.05, .06, 2.7, .82, '#3a5872', '#2a4258'); vid(d, .05, .95, 1.33, 2.38, q & 1); vid(d, 1.42, .95, 1.33, 2.38, (q + 1) & 1);
    d.r(0, .9, 2.8, .05, '#c8d0d4'); d.r(1.37, .9, .05, 2.45, '#c8d0d4');
    if (q === 1 || q === 4) { const x = q === 1 ? .2 : 1.6; d.r(x, 2.55, .95, .6, 'rgba(20,32,42,.75)'); d.r(x, 2.55, .95, .05, '#d6dde0'); }
    if (q >= 3) { d.luz(.05, .95, 2.7, 2.38, LZ[q % 3]); if (q === 5) d.r(.05, 1.9, 2.7, 1.4, 'rgba(236,236,226,.4)'); } });
  /* el rótulo del periódico: letras verdes, sin fondo */
  A.add('eld', 13, 3.2, 64, d => { letras(d, 'El Diario', 6.5, .55, 2.7, '#2f8c3b', '800', '#7cf28a'); });
  /* la entrada de la torre sobre la plazoleta, con la placa del edificio */
  A.add('lob', 7.6, 4.2, 40, d => { d.rr(0, 0, 7.6, 4.2, '#d9d4cc'); d.grad(.15, 0, 7.3, 3.2, '#5d6a70', '#20282c'); d.luz(.15, 0, 7.3, 3.2, '#8a7a5a');
    for (let x = .15; x < 7.4; x += 1.22) d.r(x, 0, .06, 3.2, '#c9cfd2'); d.r(.15, 2.35, 7.3, .05, '#c9cfd2'); d.r(2.6, 0, 2.4, 2.3, 'rgba(160,190,200,.35)'); d.luz(2.6, 0, 2.4, 2.3, '#ffe2a8');
    d.rr(.6, 3.35, 6.4, .7, '#c9c4bb'); letras(d, 'EDIFICIO DIARIO DEL OTÚN', 3.8, 3.53, .34, '#3a3d40', '700', '#f4ead0'); });
  /* locales genéricos: vitrina, mercancía de colores y la cenefa con el letrero */
  const NOM = [['CAFÉ', '#7a4a2e'], ['ÓPTICA', '#2a5fae'], ['DROGUERÍA', '#2f8f4f'], ['PAPELERÍA', '#d0a21e'], ['CELULARES', '#c8372d'], ['HELADERÍA', '#d6487a'], ['CALZADO', '#38404a'], ['CAJEROS', '#1f6f9a']];
  NOM.forEach(([t, col], q) => A.add('lc' + q, 4.6, 3.2, 36, d => { d.rr(0, 0, 4.6, 3.2, '#e8e4dc'); d.grad(.1, 0, 4.4, 2.45, '#3b454a', '#1b2125'); const n = 3, pw = 4.3 / n;
    for (let i = 0; i < n; i++) { const x = .15 + i * pw; d.grad(x, .06, pw - .08, 2.3, 'rgba(126,176,190,.55)', 'rgba(44,62,70,.5)'); if (R() < .7) d.r(x + .1, .1, pw - .28, .5 + R() * .9, GEN[(R() * GEN.length) | 0]); if (R() < .8) d.luz(x, .06, pw - .08, 2.3, '#ffe6b0'); }
    d.rr(.05, 2.5, 4.5, .62, col); letras(d, t, 2.3, 2.66, Math.min(.42, 4 / (t.length * .62)), '#ffffff', '800', '#ffffff'); }));
  /* la entrada del centro comercial bajo el pórtico: dos niveles de locales tras el vidrio y la baranda del entrepiso */
  A.add('atr', 16, 6.7, 30, d => { d.rr(0, 0, 16, 6.7, '#d8d2c8'); d.grad(0, 0, 16, 6.7, '#4d585e', '#1c2327'); d.luz(0, 0, 16, 6.7, '#3a3226');
    for (let i = 0; i < 6; i++) { const x = .4 + i * 2.6; d.r(x, .1, 2.2, 2.6, GEN[i % GEN.length]); d.r(x + .1, .2, 2, 2.1, 'rgba(230,240,240,.55)'); d.luz(x, .1, 2.2, 2.6, '#ffe6b8'); d.r(x, 3.6, 2.2, 2.3, 'rgba(200,210,210,.35)'); if (R() < .7) d.luz(x, 3.6, 2.2, 2.3, '#e8dcc0'); }
    d.r(0, 3.15, 16, .3, '#e6e2da'); d.r(0, 3.45, 16, .9, 'rgba(170,210,210,.25)'); d.r(0, 4.3, 16, .05, '#cfd6d8'); for (let x = 0; x <= 16; x += 2) d.r(x, 0, .08, 6.7, '#c4cacd'); d.r(0, 2.95, 16, .06, '#c4cacd'); });
  /* la entrada del parqueadero */
  A.add('par', 4.2, 3.2, 36, d => { d.rr(0, 0, 4.2, 3.2, '#d8d2c8'); d.grad(.2, 0, 3.8, 2.5, '#2a2d30', '#0c0e10'); for (let k = 0; k < 4; k++) d.r(.2 + k * .95, 1.6, .4, .1, '#e8c440'); d.luz(.3, 2.2, 3.6, .08, '#fff4d0');
    d.rr(.4, 2.6, 3.4, .5, '#1f5fa8'); letras(d, 'PARQUEADERO', 2.1, 2.72, .3, '#ffffff', '800', '#ffffff'); });
  /* ventana corrida de la esquina de la calle 20 */
  for (let q = 0; q < 3; q++) A.add('rb' + q, 6, 2.2, 36, d => { d.rr(0, 0, 6, 2.2, '#3c4246'); for (let i = 0; i < 4; i++) { const x = .05 + i * 1.5; d.grad(x, .06, 1.42, 2.08, '#9ab3c2', '#46606f'); if (R() < .35) d.r(x, .9, 1.42, 1.2, 'rgba(236,236,226,.55)'); if (q && R() < .6) d.luz(x, .06, 1.42, 2.08, LZ[(R() * 3) | 0]); } });
  return A;
}

/* ───────── geometría ───────── */
/* una cara vertical de a a b (puntos del marco): s a lo largo y e hacia fuera (con el polígono antihorario) */
const cara = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]]; return { a, b, L, t, n, p: (s, e) => [a[0] + t[0] * s + n[0] * (e || 0), a[1] + t[1] * s + n[1] * (e || 0)] }; };
/* paño de muro; la textura da una vuelta cada 1,7 m de largo y cada piso de alto, contando desde la terraza */
function pared(B, a, b, z0, z1, col, s0) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u0 = (s0 || 0) / 1.7, u1 = u0 + L / 1.7, w0 = (z0 - ZT) / HP, w1 = (z1 - ZT) / HP; B.quad(P3(a, z0), P3(b, z0), P3(b, z1), P3(a, z1), [u0, w0, u1, w0, u1, w1, u0, w1], col); }
/* tapa plana de un polígono del marco */
function tapa(B, Q, z, col) { const T = THREE.ShapeUtils.triangulateShape(Q.map(p => new THREE.Vector2(p[0], p[1])), []); for (const f of T) { const a = Q[f[0]]; let b = Q[f[1]], c = Q[f[2]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) { const t = b; b = c; c = t; } B.tri(P3(a, z), P3(b, z), P3(c, z), [a[0] / 3, a[1] / 3, b[0] / 3, b[1] / 3, c[0] / 3, c[1] / 3], col); } }
/* prisma sobre un polígono: muros de z0 a z1 (zb: función del pie por vértice) y tapa */
function prisma(B, Q, z0, z1, col, Bt, colT) { for (let k = 0; k < Q.length; k++) pared(B, Q[k], Q[(k + 1) % Q.length], z0, z1, col); if (Bt) tapa(Bt, Q, z1, colT || col); }
/* caja en el marco de una cara: de s0 a s1, de e0 a e1 y de z0 a z1; tapas: 0 ninguna, 1 la de arriba, 2 las dos */
function cajaF(B, F, s0, s1, e0, e1, z0, z1, col, tapas) {
  const p = (s, e, z) => P3(F.p(s, e), z), w0 = (z0 - ZT) / HP, w1 = (z1 - ZT) / HP, uv = (a, b) => [a / 1.7, w0, b / 1.7, w0, b / 1.7, w1, a / 1.7, w1];
  B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), uv(s0, s1), col); B.quad(p(s1, e0, z0), p(s0, e0, z0), p(s0, e0, z1), p(s1, e0, z1), uv(s0, s1), col);
  B.quad(p(s1, e1, z0), p(s1, e0, z0), p(s1, e0, z1), p(s1, e1, z1), uv(0, e1 - e0), col); B.quad(p(s0, e0, z0), p(s0, e1, z0), p(s0, e1, z1), p(s0, e0, z1), uv(0, e1 - e0), col);
  if (tapas !== 0) B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), [s0 / 3, e1 / 3, s1 / 3, e1 / 3, s1 / 3, e0 / 3, s0 / 3, e0 / 3], col);
  if (tapas === 2) B.quad(p(s0, e0, z0), p(s1, e0, z0), p(s1, e1, z0), p(s0, e1, z0), null, col);
}
const FU = cara([0, 0], [1, 0]);   /* el marco mismo como «cara»: s = u y e = −v */
const cajaL = (B, u0, u1, v0, v1, z0, z1, col, tapas) => cajaF(B, FU, u0, u1, -v1, -v0, z0, z1, col, tapas);
/* suelo más bajo a lo largo de un tramo del marco */
const pie = (a, b, n) => { let z = 1e9; for (let i = 0; i <= (n || 6); i++) { const t = i / (n || 6), p = xy(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); z = Math.min(z, suelo(p[0], p[1])); } return z; };

export function buildDiario() {
  if (!DIA.ready) return; const O = new Obra('diariootun'), M = materiales(), A = calcas(), cal = A.mat(.9), D = O.buf(cal, false, 1), R = rnd(2016);
  TRK.nightMats = (TRK.nightMats || []).concat([cal, M.baliza]);
  const Be = O.buf(M.est), Bb = O.buf(M.bal), Bt = O.buf(M.techo), Bp = O.bs(M.piso), Bg = O.buf(M.cris, false, 3);
  /* una calca en el marco de una cara, a e metros por fuera (por defecto 4 cm) */
  const calF = (F, k, s0, s1, z0, z1, e) => { const o = e === undefined ? .04 : e; D.quad(P3(F.p(s0, o), z0), P3(F.p(s1, o), z0), P3(F.p(s1, o), z1), P3(F.p(s0, o), z1), A.uv(k)); };
  const ven = (F, s, z, e, lit) => calF(F, 'w' + (R() < (lit || .3) ? 2 + ((R() * 2) | 0) : (R() * 2) | 0), s - .8, s + .8, z + .85, z + 2.65, e);
  const vano = (F, s0, s1, z, e) => calF(F, 'g' + (R() < .32 ? 3 + ((R() * 3) | 0) : (R() * 3) | 0), s0, s1, z, z + HP, e);
  const local = (F, s0, s1, z0, z1, e) => calF(F, 'lc' + ((R() * 8) | 0), s0, s1, z0, z1, e);
  const ZB0 = 1404;   /* pie común de la torre: lo que queda bajo el suelo no se ve */

  /* 1. la torre: caras, franjas de vidrio, machones y chaflanes en diente */
  for (let i = 0; i < 8; i++) {
    const a = OCT[i], b = OCT[(i + 1) % 8], F = cara(a, b), L = F.L;
    if (i % 2 === 1) {   /* chaflán: dos franjas grises a ras y el cuerpo central salmón que sale SAL metros, con dos ventanas por piso */
      const m0 = FL, m1 = L - FL; pared(Be, a, F.p(m0), ZB0, ZC, GRIS); pared(Be, F.p(m1), b, ZB0, ZC, GRIS, m1);
      cajaF(Be, F, m0, m1, 0, SAL, ZB0, ZC, SALM, 1); cajaF(Be, F, m0 - .12, m0, 0, SAL * .6, zk(1), ZC, GRIS, 1); cajaF(Be, F, m1, m1 + .12, 0, SAL * .6, zk(1), ZC, GRIS, 1);
      for (let k = 1; k <= NP; k++) for (const f of [.3, .7]) calF(F, 'w' + (R() < .3 ? 2 + ((R() * 2) | 0) : (R() * 2) | 0), m0 + (m1 - m0) * f - .6, m0 + (m1 - m0) * f + .6, zk(k) + .85, zk(k) + 2.65, SAL + .04);
      if (i === 1) local(F, m0 + .1, m1 - .1, ZP - .2, ZP + 3.2, SAL + .04);   /* sureste: local sobre la plazoleta */
      if (i === 7) local(F, m0 + .1, m1 - .1, ZA, ZT - .6, SAL + .04);          /* suroeste: bajo la terraza */
      continue;
    }
    pared(Be, a, b, ZB0, ZC, SALM);
    if (i === 0 || i === 4) {   /* sur y norte: seis pisos de ventanas sueltas y encima la franja de muro cortina entre machones */
      const P0 = 2.85, P1 = L - 2.85, nb = 3, w = (P1 - P0) / nb, kT = i === 0 ? NP - 1 : NP;
      for (let k = 1; k <= 6; k++) for (let j = 0; j < 4; j++) ven(F, L * (j + .5) / 4, zk(k), .04);
      for (let k = 7; k <= kT; k++) { for (let j = 0; j < nb; j++) vano(F, P0 + j * w, P0 + (j + 1) * w, zk(k), .04); ven(F, P0 / 2, zk(k), .04); ven(F, L - P0 / 2, zk(k), .04); }
      for (const s of [P0, P1]) cajaF(Be, F, s - .18, s + .18, 0, .38, zk(7) - .4, i === 0 ? zk(NP) : ZC, SALO, 1);   /* machones de la franja */
      cajaF(Be, F, P0 - .18, P1 + .18, 0, .3, zk(7) - .45, zk(7), SALO, 2);
      if (i === 0) { cajaF(Be, F, 0, L, 0, .3, zk(NP) - .05, zk(NP) + .4, SALO, 2); calF(F, 'eld', .55, L - .55, zk(NP) + .75, zk(NP) + 3.95, .06);   /* el rótulo sobre la carrera 10 */
        for (let j = 0; j < 3; j++) local(F, j * L / 3 + .1, (j + 1) * L / 3 - .1, ZA, ZT - .6); }   /* locales de la galería */
    } else {   /* oriente y occidente: tres pisos de ventanas y encima muro cortina casi de lado a lado */
      const P0 = .8, P1 = L - .8, nb = 3, w = (P1 - P0) / nb;
      for (let k = 1; k <= 3; k++) for (let j = 0; j < 3; j++) ven(F, L * (j + .5) / 3, zk(k), .04);
      for (let k = 4; k <= NP; k++) for (let j = 0; j < nb; j++) vano(F, P0 + j * w, P0 + (j + 1) * w, zk(k), .04);
      for (const s of [P0, P1]) cajaF(Be, F, s - .15, s + .15, 0, .32, zk(4) - .4, ZC, SALO, 1);
      cajaF(Be, F, P0 - .15, P1 + .15, 0, .28, zk(4) - .45, zk(4), SALO, 2);
      if (i === 2) { calF(F, 'lob', P0, P1, ZP - .05, ZP + 4.15); cajaF(Be, F, P0 - .3, P1 + .3, 0, 1.6, ZP + 4.2, ZP + 4.6, BLA, 2); }   /* entrada de la torre y su alero */
    }
  }
  /* cubierta: losa, antepecho por dentro, cuarto de máquinas, tanques, antenas y la pérgola blanca del borde */
  tapa(Bt, OCT, ZR, TECH); prisma(Be, OCT.map(p => [p[0] + Math.sign(p[0] - 6.85) * -.25, p[1] + Math.sign(p[1] - 10.8) * -.25]), ZR, ZC - .05, BLA);
  cajaL(Be, 1.5, 11.5, 7, 15.5, ZR, ZR + 3.9, BLA, 1); cajaL(Bt, 1.3, 11.7, 6.8, 15.7, ZR + 3.9, ZR + 4.15, TECO, 1); cajaL(Be, 12.5, 15.5, 7.5, 10.5, ZR, ZR + 1.2, GRIS, 1);
  for (const [u, v] of [[14, 12.5], [14, 15]]) { cyl(O.parts, xy(u, v), ZR + 1.2, 1.05, 1.05, 2.2, M.acero, 14, true); }
  for (const [u, v, h] of [[4, 9.5, 10.5], [9.5, 13.5, 7.5], [3, 14.5, 5.5]]) cyl(O.parts, xy(u, v), ZR + 3.9, .09, .05, h, M.acero, 6, false);
  { const m = new THREE.Mesh(new THREE.SphereGeometry(.28, 8, 6), M.baliza), p = xy(4, 9.5); m.position.set(p[0], ZR + 3.9 + 10.5 + .2, -p[1]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); }
  { const IN = OCT.map(p => [6.85 + (p[0] - 6.85) * .78, 10.8 + (p[1] - 10.8) * .74]);   /* el anillo interior de la pérgola */
    for (let i = 0; i < 8; i++) { const a = OCT[i], b = OCT[(i + 1) % 8], c = IN[i], d = IN[(i + 1) % 8], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 1.8));
      beam(O.parts, P3(a, ZK - .25), P3(b, ZK - .25), .35, .5, M.blanco); beam(O.parts, P3(c, ZK - .25), P3(d, ZK - .25), .3, .4, M.blanco);
      for (let j = 0; j < n; j++) { const t = j / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], q = [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]; beam(O.parts, P3(p, ZK - .2), P3(q, ZK - .2), .16, .3, M.blanco); }
      cyl(O.parts, xy(a[0], a[1]), ZC, .2, .2, ZK - ZC, M.blanco, 6, true); cyl(O.parts, xy(c[0], c[1]), ZR, .16, .16, ZK - ZR, M.blanco, 6, true); } }

  /* 2. la terraza del café sobre la carrera 10, la galería de columnas y la escalera que baja a la plazoleta */
  { prisma(Be, DECK, ZT - .9, ZT + .12, BLA); tapa(Bt, DECK, ZT - .9, BLA); tapa(Bp, DECK, ZT + .12);
    for (const [a, b] of [[DECK[0], DECK[1]], [DECK[1], DECK[2]], [DECK[5], DECK[0]]]) { const F = cara(a, b); Bg.quad(P3(F.p(0, -.05), ZT + .12), P3(F.p(F.L, -.05), ZT + .12), P3(F.p(F.L, -.05), ZT + 1.15), P3(F.p(0, -.05), ZT + 1.15)); beam(O.parts, P3(F.p(0, -.05), ZT + 1.17), P3(F.p(F.L, -.05), ZT + 1.17), .06, .06, M.acero, false); }
    const zw = pie(WALK[0], WALK[1], 10) - .4; prisma(Be, WALK, zw, ZA, BLA); tapa(Bp, WALK, ZA + .02);
    { const F = cara(WALK[0], WALK[1]); cajaF(Be, F, 0, F.L, -.25, 0, ZA, ZA + .25, BLA, 1); Bg.quad(P3(F.p(0, -.12), ZA + .25), P3(F.p(F.L, -.12), ZA + .25), P3(F.p(F.L, -.12), ZA + 1.05), P3(F.p(0, -.12), ZA + 1.05)); }
    for (const u of [-4.5, .5, 5.5, 10.5, 15.5]) { const z = u > 12 ? ZP : ZA; cyl(O.parts, xy(u, -2.4), z, .34, .34, ZT - .9 - z, M.cre, 14, true); }
    const n = 12, h = (ZA - ZP) / n, du = 5.5 / n; for (let j = 0; j < n; j++) { const u0 = 12 + j * du, v1 = Math.max(.05, u0 + du - 13.9); cajaL(Be, u0, u0 + du, -3, Math.max(v1, 0), pie([u0, -3], [u0 + du, -3], 2) - .4, ZA - (j + 1) * h, BLA, 1); }
    /* parasoles rojos y mesas sobre la terraza */
    for (const u of [1.2, 5.8, 10.4, 15]) { const p = xy(u, -1.7); cyl(O.parts, p, ZT + .12, .035, .035, 2.3, M.acero, 5, false); cyl(O.parts, p, ZT + 2.05, 1.55, .06, .55, M.rojo, 10, true); cyl(O.parts, p, ZT + .12, .45, .45, .75, M.blanco, 10, false); } }

  /* 3. la plazoleta de la calle 19: losa, muros de contención, escalinata de la esquina, jardineras, quioscos y faroles */
  { O.losa(PZ.map(p => xy(p[0], p[1])), [], .06, M.piso, 2.4, null, 4);
    O.losa(PAV.map(p => xy(p[0], p[1])), [], .03, M.anden, 2.4, null, 3);   /* el andén hasta la línea de los edificios (el de la calle, más alto, gana donde se tocan) */
    const sur = cara(PZ[0], PZ[1]), ori = cara(PZ[1], PZ[2]);
    const S0 = 3.5, S1 = 13.5;   /* tramo de la escalinata sobre el muro sur */
    for (const [s0, s1] of [[0, S0], [S1, sur.L]]) cajaF(Be, sur, s0, s1, -.3, 0, pie(sur.p(s0), sur.p(s1), 4) - .4, ZP + .5, BLA, 1);
    cajaF(Be, ori, 0, ori.L, -.3, 0, pie(ori.a, ori.b, 12) - .4, ZP + .06, BLA, 1); cajaF(Be, ori, 0, 17, -.9, -.3, ZP, ZP + .55, BLA, 1);
    { const n = 10, zf = pie(sur.p(S0, 3.6), sur.p(S1, 3.6), 4), h = (ZP + .06 - zf) / n; for (let j = 0; j < n; j++) cajaF(Be, sur, S0, S1, 0, 3.6 - j * .36, zf - .4, zf + (j + 1) * h, CRE, 1);
      beam(O.parts, P3(sur.p((S0 + S1) / 2, 3.6), pie(sur.p(S0, 3.6), sur.p(S1, 3.6), 2) + 1), P3(sur.p((S0 + S1) / 2, 0), ZP + 1), .05, .05, M.acero, false); }
    for (const [v0, v1] of [[-1.4, 3.2], [8.5, 12.5]]) { cajaL(Be, 30.4, 32.6, v0, v1, ZP, ZP + .55, BLA, 1); }
    for (const [u, v, col] of [[29.5, 6.2, M.verde], [29.5, 15.5, M.azul]]) { const p = xy(u, v); /* quioscos de revistas */
      const k = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.3, 1.6), col); k.position.set(p[0], ZP + 1.15, -p[1]); k.rotation.y = Math.atan2(DU[1], DU[0]); k.castShadow = true; k.updateMatrix(); k.matrixAutoUpdate = false; O.parts.add(k);
      const t = new THREE.Mesh(new THREE.BoxGeometry(2.8, .12, 2.3), M.blanco); t.position.set(p[0], ZP + 2.36, -p[1]); t.rotation.y = k.rotation.y; t.updateMatrix(); t.matrixAutoUpdate = false; O.parts.add(t); }
    for (const [u, v] of [[22.5, 4.5], [23.5, 10]]) { const p = xy(u, v); cyl(O.parts, p, ZP, .035, .035, 2.3, M.acero, 5, false); cyl(O.parts, p, ZP + 1.95, 1.45, .06, .5, M.rojo, 10, true); }
    for (const [u, v] of [[22, -1], [31.5, 20.5], [20.5, 20.5], [5, 22.8]]) O.farola(xy(u, v), 4.2); }

  /* 4. el pórtico del centro comercial: escalinata, rellano, columnas altas, losa blanca de borde terracota, entrada y parqueadero */
  { const UA = -18.4, UB = -6.3, n = 11, zs = pie([UA, -2], [UB, -2], 8), h = (ZT - Math.max(zs, ZT - 2.6)) / n, run = .32;
    for (let j = 0; j < n; j++) cajaL(Be, UA, UB, -2 + j * run, 4, zs - .5, ZT - (n - j - 1) * h, CRE, 1);
    tapa(Bp, [[UA, -2 + n * run], [UB, -2 + n * run], [UB, 4], [UA, 4]], ZT + .02);
    beam(O.parts, P3([-12.4, -2], ZT - n * h + 1), P3([-12.4, -2 + n * run], ZT + 1), .05, .05, M.acero, false);
    for (const u of [-16.2, -10.6]) cyl(O.parts, xy(u, 1.9), ZT, .42, .42, ZCAN - ZT, M.cre, 16, true);
    const CAN = [[-22.85, -3.4], [-6.3, -3.4], [-6.3, 4], [-22.85, 4]]; tapa(Be, CAN, ZCAN, BLA); tapa(Bt, CAN, ZCAN + 1.1, TECH);
    for (const [a, b] of [[CAN[0], CAN[1]], [CAN[1], CAN[2]]]) pared(Be, a, b, ZCAN, ZCAN + 1.15, TERR);
    calF(cara([-22.85, 4], [-6.4, 4]), 'atr', 0, 16.45, ZT, ZCAN);   /* la cara va de occidente a oriente: e > 0 es el sur, por fuera */
    /* parqueadero: boca oscura, dintel y costados */
    { const zp = pie([-22.8, -2], [UA, -2], 3); cajaL(Be, -22.85, UA, -2, 4, zp - .4, ZCAN, BLA, 0);
      calF(cara([-22.85, -2], [UA, -2]), 'par', .1, UA + 22.75, zp - .3, zp + 2.9); } }

  /* 5. la esquina de la calle 20: tres pisos de baldosa con ventanas corridas y locales abajo */
  { const z0 = pie(CB[0], CB[1], 6) - .5; for (let k = 0; k < CB.length; k++) pared(Bb, CB[k], CB[(k + 1) % CB.length], Math.min(z0, pie(CB[k], CB[(k + 1) % CB.length], 6) - .5), ZCBP, BALD);
    tapa(Bt, CB, ZCBR, TECH); prisma(Bb, CB.map(p => [p[0] + (p[0] < -30 ? .3 : -.3), p[1] + (p[1] < 5 ? .3 : -.3)]), ZCBR, ZCBP, BALD);
    for (const [a, b] of [[CB[0], CB[1]], [CB[4], CB[0]], [CB[3], CB[4]]]) { const F = cara(a, b), n = Math.max(1, Math.round(F.L / 5.2)), w = F.L / n;
      for (let j = 0; j < n; j++) { const s0 = j * w + .15, s1 = (j + 1) * w - .15, zg = pie(F.p(s0), F.p(s1), 3); local(F, s0, s1, zg - .2, Math.min(zg + 3.6, ZCB - .3));
        for (const z of [ZCB, ZCB3]) calF(F, 'rb' + ((R() * 3) | 0), j * w + .05, (j + 1) * w - .05, z + .95, z + 3.2); }
      cajaF(Bb, F, 0, F.L, 0, .35, ZCB - .35, ZCB, BALD, 2); } }

  /* 6. el bloque del centro comercial tras el pórtico y la torre */
  { prisma(Be, MB, ZB0, ZMB, SALM, Bt, TECH); const F = cara(MB[0], MB[1]);
    for (let s = 1.2; s < F.L - 1; s += 2.4) ven(F, s, ZCAN + 1.6, .04, .2); cajaL(Be, -21, -14, 10, 17, ZMB, ZMB + 1.6, GRIS, 1); Bg.quad(P3([-20.5, 10.5], ZMB + 1.62), P3([-14.5, 10.5], ZMB + 1.62), P3([-14.5, 16.5], ZMB + 1.62), P3([-20.5, 16.5], ZMB + 1.62)); }

  /* 7. el ala de la calle 19: zócalo de locales, paño de vidrio sobre la calle y franja de vidrio sobre la plazoleta */
  { prisma(Be, WG, ZB0, ZWG, SALM); tapa(Bt, WG, ZWG - 1.6, TECH); const zf = k => ZP + 4.2 + (k - 2) * 3.6;
    const E = cara(WG[1], WG[2]), S = cara(WG[0], WG[1]), O2 = cara(WG[3], WG[0]);
    local(E, .3, 4.8, ZP - .3, ZP + 3.6); local(E, 5.2, 9.7, pie(E.p(5.2), E.p(9.7), 3) - .3, ZP + 3.6); local(S, 1, 5.5, ZP - .1, ZP + 3.6); local(S, 6, 10.5, ZP - .1, ZP + 3.6);
    for (let k = 2; k <= 5; k++) { for (let j = 0; j < 2; j++) calF(E, 'g' + ((R() * 6) | 0), .6 + j * 3, 3.6 + j * 3, zf(k), zf(k) + 3.6); ven(E, 8.2, zf(k) - .2, .04); ven(E, 10.8, zf(k) - .2, .04);
      calF(S, 'g' + ((R() * 6) | 0), 4, 6.2, zf(k), zf(k) + 3.6); calF(S, 'g' + ((R() * 6) | 0), 6.2, 8.4, zf(k), zf(k) + 3.6); ven(S, 2, zf(k) - .2, .04); ven(S, 9.4, zf(k) - .2, .04);
      ven(O2, 3, zf(k) - .2, .04); ven(O2, 7, zf(k) - .2, .04); }
    cajaF(Be, E, .4, 6.8, 0, .3, zf(2) - .3, zf(6) - .2, SALO, 0); cajaF(Be, S, 3.8, 8.6, 0, .3, zf(2) - .3, zf(6) - .2, SALO, 0); }

  const g = O.fin(); G.scene.add(g); DIA.group = g; DIA.tri = O.tri; DIA.pt = xy; DIA.uv = uvDe;
  DIA.cotas = { plazoleta: ZP, galeria: ZA, terraza: ZT, cubierta: ZR, coronacion: ZC, pergola: ZK };
}
