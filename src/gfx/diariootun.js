/* Edificio Diario del Otún (calle 19 n.º 9-50, esquina de la carrera 10) y su complejo urbano: la torre, la plazoleta con el monumento «En busca de
   la luz», la terraza y la galería de la carrera 10, el pórtico del centro comercial, el edificio de la esquina de la calle 20, el cuerpo de la
   calle 20, el edificio crema y el San Bernardo, con sus negocios. Tal como se ve en Street View (marzo y abril de 2024).
   Medido: planta de la torre, línea de los edificios de la calle 19, esquina y costado de la calle 20 y cotas de cubierta (torre 1 485,4 m, nervaduras
   1 485,9 m, pórtico 1 412,4 m, esquina 1 412,8 m, calle 20 1 418,7 m, edificio crema 1 420,3 m, San Bernardo 1 424,5 m), de la cartografía 1:1.000 del
   IGAC; el cuerpo saliente de las caras largas y el resto de las plantas, de OpenStreetMap.
   Estimado: la cota de la plazoleta y la terraza (1 407,6 m, la que pide la calle 19 del juego), las alturas de piso, el reparto de ventanas y vidrios, las
   caras norte y occidente de la torre (como sus opuestas), la cubierta y el interior de los locales. Los rótulos son los que se leen en las vistas, en
   letra corriente; los que no se leen son genéricos. La figura del monumento sale de tools/busca_luz.py. */
import * as THREE from 'three';
import { W, M as MAPA } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { cyl, beam } from './victoria.js';
import { Obra, Mascara, dentro, rnd, suelo } from './bloques.js';
import { Lienzo, PALO, CURSIVA } from './coomnes.js';
import { LUZ } from './buscaluz.js';

export const DIA = { ready: false, tri: 0, ocultos: 0, plantas: 0 };

/* el marco: u a lo largo de la cara sur de la torre (hacia el oriente, casi la carrera 10) y v hacia la carrera 9; origen en el
   arranque de la cara sur (IGAC). La carrera 10 corre por v ≈ −12,6, la calle 20 por u ≈ −55 y la calle 19 por u ≈ 40 */
const O0 = [2858.4, 3298.98], DU = [.99202, -.12605], DV = [.12605, .99202];
const xy = (u, v) => [O0[0] + DU[0] * u + DV[0] * v, O0[1] + DU[1] * u + DV[1] * v];
const uvDe = (x, y) => { const dx = x - O0[0], dy = y - O0[1]; return [dx * DU[0] + dy * DU[1], dx * DV[0] + dy * DV[1]]; };
/* cotas: plazoleta y terraza, rellano alto, galería; torre: planta baja (HB), piso tipo (HP), cubierta y coronación */
const ZP = 1407.6, ZR = 1408.8, ZA = 1404, HB = 4.8, HP = 3.5, NP = 21, ZT = ZP + HB - HP, zk = k => ZP + HB + (k - 2) * HP, ZQ = zk(NP + 1), ZC = 1485.1;
const KF = 19;   /* piso de la franja rosada del remate; encima van dos de vidrio */
/* la torre: octógono; en cada chaflán, dos paños de FL metros y entre ellos el bloque de las nervaduras, que sale SAL */
const U0 = -6.1, U1 = 20.1, V1 = 21.3, CH = 6.15, SAL = .95, FL = 2.5;
const OCT = [[U0 + CH, 0], [U1 - CH, 0], [U1, CH], [U1, V1 - CH], [U1 - CH, V1], [U0 + CH, V1], [U0, V1 - CH], [U0, CH]];
/* suelos: plazoleta, terraza, rellano del nororiente, rampa que baja a la calle 19 */
const BORDE = [[18, 1], [27, 1], [32, 7.4], [32, 18.3]];   /* de aquí baja la escalinata en abanico */
const FR0 = [20.6, 13.6], FR1 = [26.6, 19.6];              /* frente del rellano: matera, gradas y murete */
const PZ = [[18, 1], [27, 1], [32, 7.4], [32, 18.3], FR1, FR0, [20.1, 13.4], [17.9, 13.4], [17.9, 1]];
const RELL = [FR0, FR1, [26.6, 23.6], [23.4, 23.6], [23.4, 25.4], [5, 25.4], [5, V1], [13.95, V1], [18.4, 17.4], [20.1, 15.4], [20.1, 13.6]];
const DECK = [[-6.3, -2], [-3.2, -5.4], [18, -5.4], [18, 5.9], [13.95, 0], [.05, 0], [-6.1, 6.15]];
/* edificios vecinos del complejo */
const CB = [[-46.3, 2.7], [-36.6, -4.7], [-22.85, -4.6], [-22.85, 13], [-32.8, 13], [-33.1, 14.8], [-46.4, 14.7]];
const C20 = [[-46.1, 14.8], [-23.5, 15.2], [-23.8, 17.2], [-15.7, 17.2], [-16.2, 21.1], [-19.7, 21.2], [-29, 30.6], [-31, 30.4], [-31.4, 33.3], [-46, 33]];
const MB = [[-22.85, 9], [-6.4, 9], [-6.1, 15.4], [-.1, 21.2], [-6, 20.4], [-15.7, 20.7], [-15.7, 17.2], [-23.8, 17.2], [-22.85, 13]];
const PAS = [[5, 21.3], [7.9, 25.7], [-.2, 33.8], [2.9, 29.6], [-6, 20.4], [-.1, 21.3]];
const CRE = [[7.9, 25.4], [23.4, 25.4], [23.4, 31.1], [17.9, 30.7], [9.8, 30.5], [9.3, 35], [.7, 34.9], [-.2, 33.8]];
const SBE = [[23.4, 23.6], [33.9, 24.2], [33.9, 33.2], [32.3, 33.2], [32.3, 36.4], [23.4, 36.2]];
const PAV = [[-50, -6.7], [34.3, -6.7], [34.3, 37], [32.3, 37], [32.3, 33.4], [33.9, 33.4], [33.9, 18.2], [33.4, 18.2], [33.4, 7], [28, -1], [18, -6], [-6.3, -4.9], [-22.85, -4.9], [-22.85, -4.6], [-36.4, -4.2], [-45.7, 2.9], [-45.7, 33], [-50, 33]];
/* lo que se rehace: los volúmenes genéricos con el centro aquí dentro se ocultan */
const ZONA = [[-47.5, -8], [35, -8], [35, 34], [0, 34.5], [0, 23.5], [-20, 23.5], [-20, 31], [-47.5, 31]];
/* bajo las losas el relieve dibujado se hunde para que no asome: [contorno, cota] */
const HUECO = [[PZ, ZP - .5], [RELL, ZP - .2], [[[-22.8, -1], [18, -5.2], [18, 9], [-22.8, 9]], ZA - .5], [[[-22.8, 9], [18, 9], [18, 21], [-22.8, 21]], ZP - .5]];
const ZCB = [1405, 1408.4, 1411.8, 1412.8], ZC20 = 1418.7, ZCR = 1420.3, ZSB = 1424.5, ZMB = 1412.6, ZPO = 1411.3;
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const SALM = C('#d69c82'), SALO = C('#c28a72'), GRIS = C('#918a7c'), BLA = C('#e6e0d2'), CRE1 = C('#dccba0'), CREM = C('#dfd0ac'), TERR = C('#b0705a'), TECH = C('#9a9a96'), TECO = C('#6d6d6a'), BALD = C('#5f564f'), BASE = C('#8f8b81'), GRAD = C('#cfc7b2'), AMAR = C('#d9a72c');
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, DS = THREE.DoubleSide;
const P3 = (p, z) => { const q = xy(p[0], p[1]); return [q[0], q[1], z]; };

/* una mata puesta a mano (veg.js lee de W.forceTree la silueta, el alto, la especie y el resalto sobre el suelo) */
const planta = (u, v, h, sp, mas) => { const p = xy(u, v), x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), Object.assign({ sp, h }, mas)); DIA.plantas++; };

/* ───────── al cargar el mundo: la plazoleta se pisa a su cota y el relieve se aparta de debajo de las losas ───────── */
export function padDiario() {
  const Q = PZ.map(p => xy(p[0], p[1])), H = HUECO.map(([P, z]) => [P.map(p => xy(p[0], p[1])), z]), L = Q.concat(...H.map(h => h[0])), X = L.map(p => p[0]), Y = L.map(p => p[1]);
  const pad = { x0: Math.min(...X), y0: Math.min(...Y), x1: Math.max(...X), y1: Math.max(...Y), calles: false,
    top: (x, y, z) => { if (dentro(x, y, Q)) return ZP; for (const h of H) if (z > h[1] && dentro(x, y, h[0])) z = h[1]; return z; },
    cut: (x, y, z) => { for (const h of H) if (z > h[1] && dentro(x, y, h[0])) z = h[1]; return z; } };
  (W.pads = W.pads || []).push(pad); DIA.pad = pad;
}

/* ───────── antes de levantar la ciudad: fuera los volúmenes genéricos y los árboles del mapa; las matas de la esquina ───────── */
export function prepDiario() {
  if (!W.cellPT || !W.bHide) return; let nh = 0; const Q = ZONA.map(p => xy(p[0], p[1]));
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x > 2800 && x < 2905 && y > 3280 && y < 3345 && dentro(x, y, Q)) { W.bHide[b] = 1; nh++; } }
  const m = new Mascara(2795, 3280, 2910, 3345, 2); m.poli(Q, 1); m.aplica();
  for (const [u, v, h, sp, o] of [[31.5, -4.4, 10.5, 2, { esp: 'plumosa' }], [-4.5, -6.2, 4.6, 2, { esp: 'plumosa' }], [12.5, -6.2, 5, 0, { esp: 'ficus' }]]) planta(u, v, h, sp, o);
  /* el mapa llama «El gran Hombre» a la escultura; su nombre es «En busca de la luz» */
  for (const mo of MAPA.mon || []) if (/gran Hombre/.test(mo[0])) { const p = xy(26, 8.5); mo[0] = 'En busca de la luz'; mo[1] = p[0]; mo[2] = p[1]; }
  DIA.ocultos = nh; DIA.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(1982), M = {}, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, side: DS }, o));
  const grano = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'; c.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); } };
  const lluvia = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { const x = R() * w, y = R() * h * .5, l = h * (.2 + R() * .5), g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(60,45,35,' + a + ')'); g.addColorStop(1, 'rgba(60,45,35,0)'); c.fillStyle = g; c.fillRect(x, y, 1 + R() * 4, l); } };
  /* estuco de placas: una vuelta es un piso por 1,7 m, con las juntas de las placas; el color lo pone cada paño */
  M.est = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f5f3ef'; c.fillRect(0, 0, w, h); grano(c, w, h, 2600, .025); lluvia(c, w, h, 9, .05); for (const y of [0, 86, 171]) { c.fillStyle = 'rgba(70,40,30,.20)'; c.fillRect(0, y, w, 1.5); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, y + 1.5, w, 1); } c.fillStyle = 'rgba(70,40,30,.13)'; c.fillRect(0, 0, 1.2, h); })), vertexColors: true });
  /* concreto a la vista de las nervaduras: grano grueso, chorreado y la junta de cada piso */
  M.con = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f0eee8'; c.fillRect(0, 0, w, h); grano(c, w, h, 5200, .06); lluvia(c, w, h, 16, .13); c.fillStyle = 'rgba(30,28,24,.5)'; c.fillRect(0, 0, w, 3); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, 3, w, 2); })), vertexColors: true, roughness: .95 });
  /* baldosa de fachada de 28 cm (esquina de la calle 20) */
  M.bal = std({ map: rep(tex(192, 384, (c, w, h) => { c.fillStyle = '#f0eeea'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) { c.fillStyle = 'rgba(' + (R() < .5 ? '0,0,0' : '255,255,255') + ',' + (.03 + R() * .09) + ')'; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } c.fillStyle = 'rgba(30,24,20,.4)'; for (let i = 0; i <= 6; i++) c.fillRect(i * 32 - 1, 0, 1.6, h); for (let j = 0; j <= 12; j++) c.fillRect(0, j * 32 - 1, w, 1.6); })), vertexColors: true, roughness: .55 });
  M.techo = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#e6e6e2'; c.fillRect(0, 0, w, h); grano(c, w, h, 1200, .06); lluvia(c, w, h, 5, .06); })), vertexColors: true, roughness: .95 });
  /* piso de la plazoleta: losa clara de 40 cm con vetas y manchas */
  M.piso = std({ map: rep(tex(256, 256, (c, w, h) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const g = 188 + ((R() * 26) | 0); c.fillStyle = 'rgb(' + g + ',' + (g - 5) + ',' + (g - 16) + ')'; c.fillRect(i * w / 6, j * h / 6, w / 6, h / 6); } grano(c, w, h, 2200, .05); c.fillStyle = 'rgba(70,62,50,.32)'; for (let i = 0; i < 6; i++) { c.fillRect(i * w / 6, 0, 1.4, h); c.fillRect(0, i * h / 6, w, 1.4); } })), vertexColors: true, roughness: .82 });
  /* andén de losa gris con ondas rosadas, como las aceras del centro */
  M.anden = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#a39c90'; c.fillRect(0, 0, w, h); grano(c, w, h, 2400, .05); c.fillStyle = 'rgba(150,84,72,.5)'; for (const y of [70, 198]) { c.beginPath(); for (let x = 0; x <= w; x += 4) c.lineTo(x, y + Math.abs(Math.sin(x / w * Math.PI * 3)) * -26); for (let x = w; x >= 0; x -= 4) c.lineTo(x, y + 16); c.fill(); } c.fillStyle = 'rgba(40,34,28,.22)'; for (let i = 0; i < 8; i++) { c.fillRect(i * 32, 0, 1, h); c.fillRect(0, i * 32, w, 1); } })), roughness: .92 });
  M.cris = std({ color: 0xa9cdcc, transparent: true, opacity: .22, roughness: .05, metalness: .3, depthWrite: false });
  /* bronce a la intemperie: pátina gris verdosa; el tono de cada punto va en los vértices */
  M.bronce = std({ emissive: 0x8d9a86, emissiveIntensity: 0, vertexColors: true, roughness: .46, metalness: .55, envMapIntensity: 1.2, side: THREE.FrontSide }); M.bronce.userData.night = .16;   /* de noche, el reflector del pedestal */
  M.hoja = std({ vertexColors: true, roughness: .8 });
  M.cre = std({ color: 0xd9b79c, roughness: .75 }); M.crema = std({ color: 0xe6dcc2, roughness: .75 }); M.acero = std({ color: 0xb5b9bb, roughness: .35, metalness: .7 }); M.blanco = std({ color: 0xf2f2ee, roughness: .6 });
  M.rojo = std({ color: 0xc3202a, roughness: .75 }); M.oscuro = std({ color: 0x24272a, roughness: .5 }); M.madera = std({ color: 0x6b4327, roughness: .65 }); M.barro = std({ color: 0xcdbfa4, roughness: .85 }); M.placa = std({ color: 0x5a2230, roughness: .6 });
  M.techoluz = std({ color: 0xf4f1e6, emissive: 0xfff0cf, emissiveIntensity: .25, roughness: .8 }); M.techoluz.userData.night = 1.5;
  M.baliza = std({ color: 0xb01818, emissive: 0xff2a1a, emissiveIntensity: 0, roughness: .4 }); M.baliza.userData.night = 4;
  return M;
}

/* ───────── calcas: ventanas, avisos, mercancía y puertas, cada una a su tamaño, con su luz de noche ───────── */
const LZ = ['#fff0c8', '#ffe6b0', '#e8f0ff'];
/* el vidrio va en lámina aparte, con otro acabado: refleja el cielo */
function vidrios() {
  const A = new Lienzo(1024, 1024), R = rnd(1906);
  const vid = (d, x, y, a, b, k) => { d.grad(x, y, a, b, ['#a3bac8', '#9bb3c2', '#a9bfcc', '#93abba'][k & 3], ['#7c97a8', '#748fa1', '#829cac', '#6b8697'][k & 3]); };
  /* un vano de muro cortina por piso: antepecho, visión y dos hojas proyectantes, alguna abierta; de la 4 en adelante, con luz de noche */
  for (let q = 0; q < 8; q++) A.add('g' + q, 2.9, HP, 58, d => { d.rr(0, 0, 2.9, HP, '#5d6d78'); for (let i = 0; i < 2; i++) { const x = .04 + i * 1.43; vid(d, x, .04, 1.39, 1.02, q + i + 1); vid(d, x, 1.1, 1.39, 1.5, q + i); vid(d, x, 2.64, 1.39, .82, q + i + 2);
      if (R() < .22) { d.r(x + .04, 2.66, 1.31, .74, '#1b252c'); d.r(x + .02, 2.62, 1.35, .09, '#dfe9ee'); }
      if (R() < .15) d.r(x, 1.6 + R() * .5, 1.39, .9, 'rgba(228,230,222,.28)'); }
    if (q >= 4) for (let i = 0; i < 2; i++) if (R() < .75) d.luz(.04 + i * 1.43, 1.1, 1.39, 1.5, LZ[(q + i) % 3]); });
  /* retícula oscura del San Bernardo y del costado de la calle 19: cuatro por seis */
  A.add('ret', 5.4, 9, 40, d => { d.rr(0, 0, 5.4, 9, '#23262a'); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const x = .06 + i * 1.335, y = .06 + j * 1.275; d.grad(x, y, 1.27, 1.21, ['#8d93a6', '#7a8296', '#a3a8b8'][(i + j * 2) % 3], ['#4d5466', '#434a5b', '#5c6374'][(i + j) % 3]); if (R() < .16) { d.r(x, y + .7, 1.27, .45, '#14171b'); d.r(x, y + .66, 1.27, .06, '#cfd6da'); } if (R() < .4) d.luz(x, y, 1.27, 1.21, LZ[(i + j) % 3]); } });
  return A;
}
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(1995), GEN = ['#c9483c', '#e5c24a', '#4a79c2', '#e9e6dc', '#58a05a', '#8a4fa0', '#e07f2e', '#d9d4c8'];
  const letras = (d, t, x, y, alto, col, est, luz, fam) => { for (const [c, k] of [[d.c, col], [d.e, luz === undefined ? col : luz]]) { if (!k) continue; c.fillStyle = k; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = (est || '700') + ' ' + Math.round(alto * d.sy) + 'px ' + (fam || PALO); c.fillText(t, d.X(x), d.Y(y)); } };
  const vid = (d, x, y, a, b, t) => { d.grad(x, y, a, b, t ? '#8fa3b2' : '#7d93a3', t ? '#3a4954' : '#2f3d48'); d.r(x, y + b - .12, a, .12, 'rgba(0,0,0,.35)'); };
  /* ventana cuadrada hundida en el estuco: sombra del dintel, dos vidrios, hoja baja y alféizar metálico; 0 a 2 apagadas, 3 y 4 encendidas */
  for (let q = 0; q < 5; q++) A.add('w' + q, 1.7, 1.9, 60, d => { d.rr(0, 0, 1.7, 1.9, '#3a3733'); vid(d, .06, .5, 1.58, 1.34, q & 1); vid(d, .06, .08, 1.58, .38, 1); d.r(.06, .455, 1.58, .05, '#4a4d50'); d.r(0, 0, 1.7, .07, '#a89a8c');
    if (q === 1) d.r(.06, .5, .8, 1.22, 'rgba(226,222,206,.6)'); if (q === 2) { d.r(.06, .08, 1.58, .38, '#15191c'); d.r(.02, .04, 1.66, .07, '#c9d0d3'); } if (q >= 3) { d.luz(.06, .08, 1.58, 1.76, LZ[q - 3]); if (q === 4) d.r(.06, .5, 1.58, .7, 'rgba(240,236,220,.45)'); } });
  /* rótulos: [clave, ancho, alto, pintor] */
  const rot = (k, w, h, f, ppm) => A.add(k, w, h, ppm || 80, f), liso = (t, f, c, est, fam) => (d => { d.rr(0, 0, d.Wm, d.Hm, f); letras(d, t, d.Wm / 2, d.Hm * .28, Math.min(d.Hm * .62, d.Wm * 1.62 / t.length), c, est || '800', c, fam); });
  rot('tinttos', 2.4, 1.05, d => { d.rr(0, 0, 2.4, 1.05, '#191512'); letras(d, "Tintto's", 1.08, .42, .56, '#d8382c', 'italic 700', '#ff5a44', CURSIVA); letras(d, 'Tienda de Café', 1.05, .14, .17, '#d9cdb8', '700'); d.aro(2.08, .42, .13, '#d8382c', .035); d.r(1.92, .22, .34, .035, '#d8382c'); });
  rot('fotoc', 5.2, .6, d => { d.rr(0, 0, 5.2, .6, '#e9e6de'); d.r(0, .42, 5.2, .18, '#3f5fae'); letras(d, 'FOTOCOPIAS · IMPRESIONES · ESCÁNER', 2.6, .12, .24, '#24304a', '800', '#ffffff'); letras(d, 'PAPELERÍA', 2.6, .455, .12, '#ffffff', '700'); });
  rot('oxxo', 5.4, .95, d => { d.rr(0, 0, 5.4, .95, '#c8202c'); d.rr(0, 0, 5.4, .1, '#e8a31e'); d.luz(0, 0, 5.4, .95, '#a01620'); letras(d, 'OXXO', 2.7, .24, .62, '#ffffff', '900', '#ffffff'); }); rot('h24', 2.6, 1.1, d => { d.rr(0, 0, 2.6, 1.1, '#c8202c'); d.luz(0, 0, 2.6, 1.1, '#a01620'); letras(d, '24', 1.3, .42, .6, '#f3c02c', '900'); letras(d, 'HORAS', 1.3, .13, .24, '#ffffff', '800'); });
  rot('sbe', 2.6, .8, d => { d.rr(0, 0, 2.6, .8, '#2f6a55'); letras(d, 'Edificio', 1.3, .48, .2, '#e9efe6', '600'); letras(d, 'SAN BERNARDO', 1.3, .17, .25, '#ffffff', '800'); });
  rot('prev', 2.8, .6, liso('PREVISIÓN', '#eceae4', '#22395e')); rot('uno', 2.8, .6, liso('Uno a Uno', '#2a2624', '#e8d9b0', 'italic 700')); rot('verde', 2.8, .6, liso('ÓPTICA', '#5f9a34', '#ffffff')); rot('gal3', 2.8, .6, liso('CALZADO', '#383a3e', '#ffffff')); rot('gal4', 2.8, .6, liso('JOYERÍA', '#7a2434', '#f2d9a0'));
  rot('bqs', 4.6, .8, d => { d.rr(0, 0, 4.6, .8, '#eceae6'); letras(d, 'BQS', .95, .2, .52, '#8a1f28', '900', '#ffffff'); letras(d, 'BIO QUALITY SALUD S.A.S.', 3, .4, .2, '#8a1f28', '800', '#ffffff'); letras(d, 'Calidad para la vida', 3, .14, .16, '#4a4a4a', 'italic 600', '#ffffff'); });
  rot('torres', 3.4, .8, d => { d.rr(0, 0, 3.4, .8, '#17151a'); letras(d, 'Café Torres', 1.7, .24, .5, '#f3efe6', 'italic 700', '#ffffff', CURSIVA); }); rot('maxi', 2.2, 1.7, d => { d.c.clearRect(d.X(0), d.Y(1.7), d.sx * 2.2, d.sy * 1.7); d.c.fillStyle = '#1c55b8'; d.c.beginPath(); d.c.arc(d.X(1.1), d.Y(1.05), .62 * d.sx, 0, 6.2832); d.c.fill(); d.c.fillStyle = '#fff'; d.c.beginPath(); d.c.ellipse(d.X(1.1), d.Y(1.16), .34 * d.sx, .18 * d.sy, 0, 0, 6.2832); d.c.fill(); d.c.fillStyle = '#1c55b8'; d.c.beginPath(); d.c.arc(d.X(1.1), d.Y(1.16), .12 * d.sx, 0, 6.2832); d.c.fill(); letras(d, 'MAXIVISIÓN', 1.1, .76, .15, '#ffffff', '800'); });
  rot('viajes', 3.6, .9, d => { d.rr(0, 0, 3.6, .9, '#1f3f8a'); letras(d, 'AGENCIA DE VIAJES', 1.8, .5, .27, '#ffffff', '800'); letras(d, 'NTC', 1.8, .14, .28, '#f0a83a', '900'); }); rot('n950', .5, .22, d => letras(d, '9-50', .25, .04, .18, '#5a4a3a', '700', null)); rot('parq', 3.4, .55, liso('PARQUEADERO', '#1f5fa8', '#ffffff')); rot('ebg', 1.6, .55, d => letras(d, 'EBG', .8, .08, .5, '#3fae3a', '900', '#7cf28a'));
  rot('poste', .7, 1.5, d => { d.rr(0, 0, .7, 1.5, '#5a2230'); letras(d, 'Calle 19', .35, 1.18, .14, '#ffffff', '700', null); d.r(.08, 1.08, .54, .03, '#e6d9da'); for (const y of [.86, .62, .38]) { d.r(.08, y, .36, .05, 'rgba(255,255,255,.75)'); d.r(.08, y - .08, .3, .035, 'rgba(255,255,255,.5)'); d.r(.5, y - .06, .12, .12, '#c98a93'); } });
  rot('avisos', 5, .5, d => { for (let i = 0; i < 5; i++) { d.rr(i, .02, .94, .46, i % 2 ? '#dfe6f2' : '#f3ece0'); d.r(i + .06, .3, .8, .1, ['#c43a3a', '#2f56a8'][i % 2]); d.r(i + .06, .1, .7, .05, '#8a8f98'); d.r(i + .06, .19, .55, .05, '#8a8f98'); } });
  /* fondos de local: estantes con mercancía, cocina de café, nevera, corredor */
  const estante = (d, w, h, cols, n, luz) => { d.r(0, 0, w, h, '#cfc9bd'); for (let j = 0; j < n; j++) { const y = .15 + j * (h - .5) / n, a = (h - .5) / n - .1; d.r(0, y - .05, w, .05, '#8f887a'); for (let x = .06; x < w - .12;) { const q = .1 + R() * .16, z = a * (.55 + R() * .42); d.r(x, y, q, z, cols[(R() * cols.length) | 0]); d.r(x + .02, y + z * .3, q - .04, z * .25, 'rgba(255,255,255,.55)'); x += q + .02; } } d.luz(0, 0, w, h, luz || '#6a604c'); };
  A.add('oest', 5, 2.9, 64, d => estante(d, 5, 2.9, GEN, 6, '#8a8272')); A.add('onev', 4, 2.4, 64, d => { d.rr(0, 0, 4, 2.4, '#2b2f33'); for (let i = 0; i < 4; i++) { d.r(i + .06, .15, .88, 2.1, '#e8f0f2'); for (let j = 0; j < 5; j++) for (let x = i + .1; x < i + .86; x += .11) d.r(x, .2 + j * .41, .08, .3, GEN[(R() * 7) | 0]); d.luz(i + .06, .15, .88, 2.1, '#b8c8d0'); d.r(i + .06, .15, .03, 2.1, '#b5babd'); } });
  A.add('cafe', 5, 2.9, 64, d => { d.r(0, 0, 5, 2.9, '#4a2f20'); d.r(0, 0, 5, 1, '#6b4327'); for (let x = 0; x < 5; x += .3) d.r(x, 0, .012, 2.9, 'rgba(0,0,0,.35)'); d.r(.3, 1.5, 2, 1.1, '#17130f'); for (let j = 0; j < 5; j++) { d.r(.45, 1.68 + j * .17, .9 + R() * .3, .05, '#e9e0cc'); d.r(1.85, 1.68 + j * .17, .3, .05, '#d8a83a'); } for (const y of [1.55, 2.05]) { d.r(2.6, y, 2.2, .05, '#2a1a10'); for (let x = 2.68; x < 4.7; x += .2) d.r(x, y + .05, .13, .16 + R() * .15, ['#e9e0cc', '#b5552e', '#2a1a10', '#d8a83a'][(R() * 4) | 0]); } d.r(3, 1, 1, .5, '#a8adb0'); d.r(3.1, 1.05, .8, .2, '#3a3d40'); d.luz(0, 0, 5, 2.9, '#7a5a36'); });
  A.add('foto', 5, 2.9, 64, d => { d.r(0, 0, 5, 2.9, '#ddd8cc'); for (const x of [.3, 2.1]) { d.r(x, 0, 1.4, 1.15, '#d0d3d6'); d.r(x + .1, .75, 1.2, .3, '#4a5058'); d.r(x + .9, .8, .3, .2, '#5fa0d0'); } estante({ r: (x, y, a, b, c) => d.r(3.7 + x * .25, y, a * .25, b, c), luz() { } }, 5, 2.9, GEN, 6); for (let i = 0; i < 5; i++) d.r(.4 + i * .62, 1.6 + (i % 2) * .2, .45, .62, ['#f3ece0', '#dfe6f2', '#f0dcd4'][i % 3]); d.luz(0, 0, 5, 2.9, '#a8a496'); });
  A.add('ofi', 5, 2.9, 50, d => { d.r(0, 0, 5, 2.9, '#d9d6cc'); d.r(.4, 1.2, 1.6, 1.1, '#2f5fa8'); d.r(.5, 1.6, 1.4, .1, '#fff'); d.r(2.6, 0, 1, 2.2, '#7a5a40'); d.r(3.9, 1.3, .8, .9, '#efece4'); d.r(0, 0, 5, .12, '#8a8478'); d.luz(0, 0, 5, 2.9, '#8f8c80'); });
  A.add('gaf', 5, 2.9, 50, d => { d.r(0, 0, 5, 2.9, '#e6e8ea'); for (let j = 0; j < 5; j++) { d.r(.2, .5 + j * .45, 4.6, .03, '#b0b6ba'); for (let x = .3; x < 4.6; x += .36) { d.r(x, .56 + j * .45, .11, .09, '#2b3036'); d.r(x + .14, .56 + j * .45, .11, .09, '#2b3036'); } } d.luz(0, 0, 5, 2.9, '#b8bcc0'); });
  /* corredor del centro comercial: dos hileras de locales que se alejan */
  A.add('corr', 6, 3, 60, d => { d.rr(0, 0, 6, 3, '#26241f'); const q = (x0, y0, x1, y1, x2, y2, x3, y3, col, luz) => { for (const [c, k] of [[d.c, col], [d.e, luz]]) { if (!k) continue; c.fillStyle = k; c.beginPath(); c.moveTo(d.X(x0), d.Y(y0)); c.lineTo(d.X(x1), d.Y(y1)); c.lineTo(d.X(x2), d.Y(y2)); c.lineTo(d.X(x3), d.Y(y3)); c.fill(); } };
    q(0, 0, 6, 0, 3.4, 1.05, 2.6, 1.05, '#a89f8c', '#4a4436'); q(0, 3, 6, 3, 3.4, 1.7, 2.6, 1.7, '#cbc6b8', '#8a8470'); d.r(2.6, 1.05, .8, .65, '#6a665a'); d.luz(2.6, 1.05, .8, .65, '#8a8470');
    for (let k = 0; k < 4; k++) { const f = t => 1 - Math.pow(.56, t), a = f(k + .08), b = f(k + .85); for (const s of [0, 1]) { const X = t => s ? 6 - t * 2.6 : t * 2.6, yb = t => t * 1.05 + .06, yt = t => 2.6 - t * .98; q(X(a), yb(a), X(b), yb(b), X(b), yt(b), X(a), yt(a), GEN[(k * 2 + s * 3) % 8], ['#a08a60', '#8a8470'][k % 2]); q(X(a), yb(a) + .1, X(b), yb(b) + .1, X(b), yt(b) - .4 * (1 - b), X(a), yt(a) - .4 * (1 - a), 'rgba(28,36,42,.72)'); } }
    for (let k = 0; k < 5; k++) { const t = 1 - Math.pow(.6, k + .4); d.r(3 - .5 * (1 - t), 3 - t * 1.3 - .03, (1 - t), .05 * (1 - t) + .01, '#fffbe8'); d.luz(3 - .5 * (1 - t), 3 - t * 1.3 - .03, (1 - t), .05 * (1 - t) + .01, '#ffffff'); } });
  A.add('puerta', 2.6, 2.7, 60, d => { d.rr(0, 0, 2.6, 2.7, '#8f979b'); for (let i = 0; i < 2; i++) { d.grad(.1 + i * 1.22, .1, 1.16, 2.1, '#6f8590', '#2a363d'); d.r(1.14 + i * .2, .9, .05, .7, '#d8dcde'); d.luz(.1 + i * 1.22, .1, 1.16, 2.1, '#c8b890'); } d.grad(.1, 2.28, 2.4, .34, '#6f8590', '#2a363d'); });
  A.add('reja', 3, 2.9, 40, d => { d.rr(0, 0, 3, 2.9, '#8f9294'); for (let y = 0; y < 2.9; y += .1) { d.r(0, y, 3, .05, '#a6aaac'); d.r(0, y + .05, 3, .015, '#5f6365'); } });
  A.add('sotano', 4.2, 3, 36, d => { d.rr(0, 0, 4.2, 3, '#15171a'); d.grad(0, 0, 4.2, 1.2, '#24272a', '#3a3b3a'); for (let k = 0; k < 4; k++) { d.r(.3 + k * 1, 1.35, .5, .08, '#e8c440'); d.r(.6 + k * .9, 2.5 - k * .1, .6, .05, '#fff4d0'); d.luz(.6 + k * .9, 2.5 - k * .1, .6, .05, '#fff4d0'); } });
  A.add('calado', 1.1, 1.1, 60, d => { d.rr(0, 0, 1.1, 1.1, '#efede7'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { d.r(.05 + i * .26, .05 + j * .26, .22, .22, '#17181a'); d.linea(.05 + i * .26, .05 + j * .26, .27 + i * .26, .27 + j * .26, '#d8d4cc', .03); } });
  /* ventana corrida de la esquina de la calle 20 */
  for (let q = 0; q < 3; q++) A.add('rb' + q, 6, 2.1, 40, d => { d.rr(0, 0, 6, 2.1, '#d3d6d6'); for (let i = 0; i < 6; i++) { const x = .04 + i; d.grad(x, .06, .93, 1.98, '#8397a2', '#333f47'); if (R() < .4) d.r(x, .06, .93, 1.98, 'rgba(232,232,222,.62)'); if (R() < .15) d.r(x, .06, .93, 1.98, '#14181b'); if (q && R() < .6) d.luz(x, .06, .93, 1.98, LZ[(R() * 3) | 0]); } });
  /* franja ondulada del piso junto a la torre */
  A.add('onda', 6, 2, 40, d => { d.c.clearRect(d.X(0), d.Y(2), 6 * d.sx, 2 * d.sy); d.c.fillStyle = 'rgba(92,86,78,.85)'; for (let i = 0; i < 4; i++) { d.c.beginPath(); for (let k = 0; k <= 12; k++) d.c.lineTo(d.X(i * 1.5 + k * .125), d.Y(.25 + Math.sin(k / 12 * Math.PI) * 1.35)); for (let k = 12; k >= 0; k--) d.c.lineTo(d.X(i * 1.5 + k * .125), d.Y(.25 + Math.sin(k / 12 * Math.PI) * .85)); d.c.fill(); } });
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

/* muro de una cara con huecos [s0, s1, z0, z1] (sin solaparse en s) */
function muro(B, F, s0, s1, z0, z1, col, H) {
  let s = s0; const p = (a, b, c, d) => { if (b - a > .01 && d - c > .01) pared(B, F.p(a), F.p(b), c, d, col, a); };
  for (const h of (H || []).slice().sort((a, b) => a[0] - b[0])) { p(s, h[0], z0, z1); p(h[0], h[1], z0, h[2]); p(h[0], h[1], h[3], z1); s = h[1]; } p(s, s1, z0, z1);
}
/* corre un contorno abierto r metros hacia fuera (a la derecha de su marcha), a inglete */
function corre(P, r) { const N = []; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); N.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); }
  return P.map((p, k) => { const a = N[Math.max(0, k - 1)], b = N[Math.min(N.length - 1, k)], c = 1 + a[0] * b[0] + a[1] * b[1]; return [p[0] + (a[0] + b[0]) / c * r, p[1] + (a[1] + b[1]) / c * r]; }); }

/* la figura: vértices en 16 bits y normales en 8; la pátina se aclara donde da la lluvia y se oscurece en los pliegues */
function figura(mat, u, v, z, fu, fv) {
  const lee = (t, T) => { const s = atob(t), b = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) b[k] = s.charCodeAt(k); return new T(b.buffer); };
  const V = lee(LUZ.v, Uint16Array), N = lee(LUZ.n, Int8Array), I = lee(LUZ.t, Uint16Array), n = LUZ.nv, P = new Float32Array(n * 3), Q = new Float32Array(n * 3), K = new Float32Array(n * 3), O = xy(u, v);
  const lar = (a, b) => [DU[0] * a + DV[0] * b, DU[1] * a + DV[1] * b], ex = lar(-fv, fu), ey = lar(-fu, -fv);   /* a la derecha de quien la mira, y hacia el fondo */
  for (let k = 0; k < n; k++) { const q = [0, 1, 2].map(i => LUZ.min[i] + V[k * 3 + i] / 65535 * (LUZ.max[i] - LUZ.min[i])), m = [N[k * 3] / 127, N[k * 3 + 1] / 127, N[k * 3 + 2] / 127];
    P[k * 3] = O[0] + ex[0] * q[0] + ey[0] * q[1]; P[k * 3 + 1] = z + q[2]; P[k * 3 + 2] = -(O[1] + ex[1] * q[0] + ey[1] * q[1]);
    Q[k * 3] = ex[0] * m[0] + ey[0] * m[1]; Q[k * 3 + 1] = m[2]; Q[k * 3 + 2] = -(ex[1] * m[0] + ey[1] * m[1]);
    const c = Math.sin(q[0] * 31 + q[2] * 3) * Math.sin(q[1] * 27 - q[2] * 5), t = Math.min(1, Math.max(0, .42 + m[2] * .4 + c * .28)); for (let i = 0; i < 3; i++) K[k * 3 + i] = [.13, .15, .135][i] * (1 - t) + [.42, .5, .455][i] * t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const m = new THREE.Mesh(g, mat); m.name = 'en-busca-de-la-luz'; m.castShadow = m.receiveShadow = true; g.computeBoundingSphere(); return m;
}
/* ciprés columnar: copa cerrada de llamas de follaje */
function cipres(B, p, z, h, r, R) {
  const NA = 13, NZ = 18, pt = (i, j) => { const f = j / NZ, a = (i % NA) / NA * 6.2832, k = Math.sin(((i % NA) * 7 + j * 3) * 2.399) * .5 + .5, w = r * Math.pow(Math.sin(Math.min(1, f * 3.2 + .1) * 1.5708), .8) * Math.pow(1 - f, .62) * (.78 + k * .42); return [p[0] + Math.cos(a + j * .24) * w, p[1] + Math.sin(a + j * .24) * w, z + .25 + f * h + k * .16]; };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NA; i++) { const c = () => { const t = .55 + R() * .6; return [.055 * t, .115 * t, .04 * t]; }, a = pt(i, j), b = pt(i + 1, j), d = pt(i, j + 1), e = pt(i + 1, j + 1); B.tri(a, b, e, null, c()); B.tri(a, e, d, null, c()); }
  /* las puntas del follaje, que rompen la silueta */
  for (let k = 0; k < 420; k++) { const f = Math.pow(R(), .8) * .95, j = f * NZ, i = (R() * NA) | 0, a = pt(i, Math.floor(j)), b = pt(i + 1, Math.floor(j) + 1), t = R(), q = a.map((x, n) => x + (b[n] - x) * t), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = dx / l, ny = dy / l, s = .16 + R() * .16, al = .42 + R() * .4, g = .45 + R() * .95, col = [.075 * g, .15 * g, .05 * g];
    for (const w of [-1, 1]) B.tri([q[0] - ny * s * w - nx * .1, q[1] + nx * s * w - ny * .1, q[2]], [q[0] + nx * .1, q[1] + ny * .1, q[2] - .1], [q[0] + nx * (.1 + R() * .1), q[1] + ny * (.1 + R() * .1), q[2] + al], null, col); }
}
/* mata de hojas largas que caen: [centro, cota, radio, alto, tono] */
function mata(B, p, z, r, h, R, flor) {
  for (let k = 0; k < 16; k++) { const a = k * 2.399, q = r * (.55 + R() * .5), hh = h * (.6 + R() * .5), w = .035 + r * .05, c = Math.cos(a), s = Math.sin(a), t = .6 + R() * .7, col = flor && k % 4 === 0 ? [.6, .1, .14] : [.09 * t, .2 * t, .05 * t];
    const e = (f, zz, l) => [p[0] + c * q * f - s * w * l, p[1] + s * q * f + c * w * l, z + zz]; B.quad(e(.05, 0, -1), e(.05, 0, 1), e(.5, hh, 1.2), e(.5, hh, -1.2), null, col); B.quad(e(.5, hh, -1.2), e(.5, hh, 1.2), e(1, hh * .62, .2), e(1, hh * .62, -.2), null, col); }
}

export function buildDiario() {
  if (!DIA.ready) return; const O = new Obra('diariootun'), M = materiales(), A = calcas(), Av = vidrios(), cal = A.mat(.9), vit = Av.mat(.8), R = rnd(2016);
  vit.roughness = .16; vit.metalness = .42; vit.envMapIntensity = 1.35; TRK.nightMats = (TRK.nightMats || []).concat([cal, vit, M.baliza, M.techoluz, M.bronce]);
  const D = O.buf(cal, false, 1), Dv = O.buf(vit, false, 1), Be = O.buf(M.est), Bc = O.buf(M.con), Bb = O.buf(M.bal), Bt = O.buf(M.techo), Bp = O.buf(M.piso, false, 2), Bg = O.buf(M.cris, false, 3), Bh = O.buf(M.hoja), Bl = O.buf(M.techoluz, false), X = O.parts;
  const PIS = [1, 1, 1], PIS2 = [.86, .82, .76];
  /* una calca en el marco de una cara, a e metros por fuera (por defecto 4 cm) */
  const cal2 = (B, L) => (F, k, s0, s1, z0, z1, e) => { const o = e === undefined ? .04 : e; B.quad(P3(F.p(s0, o), z0), P3(F.p(s1, o), z0), P3(F.p(s1, o), z1), P3(F.p(s0, o), z1), L.uv(k)); }, calF = cal2(D, A), calV = cal2(Dv, Av);
  const ven = (F, s, z, w, h) => { const a = (w || 1.6) / 2; calF(F, 'w' + (R() < .3 ? 3 + ((R() * 2) | 0) : (R() * 3) | 0), s - a, s + a, z, z + (h || 1.75)); cajaF(Be, F, s - a - .06, s + a + .06, 0, .12, z - .1, z - .02, GRIS, 1); };
  const vano = (F, s0, s1, z, e, z1) => calV(F, 'g' + (R() < .4 ? 4 + ((R() * 4) | 0) : (R() * 4) | 0), s0, s1, z, z1 || z + HP, e);
  /* baranda de tubo y vidrio */
  const baranda = (a, b, z, h) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.6)); h = h || .95; Bg.quad(P3(a, z + .08), P3(b, z + .08), P3(b, z + h - .1), P3(a, z + h - .1)); beam(X, P3(a, z + h), P3(b, z + h), .055, .055, M.acero, false); beam(X, P3(a, z + .08), P3(b, z + .08), .035, .035, M.acero, false);
    for (let k = 0; k <= n; k++) { const t = k / n; cyl(X, xy(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), z, .022, .022, h, M.acero, 5, false); } };
  const parasol = (u, v, z, r) => { const p = xy(u, v); cyl(X, p, z, .03, .03, 2.5, M.madera, 6, false); cyl(X, p, z + 2.05, r || 1.6, .05, .62, M.rojo, 8, true); cyl(X, p, z + 1.9, r || 1.6, r || 1.6, .16, M.rojo, 8, false); cyl(X, p, z, .3, .3, .08, M.oscuro, 8, false); mesa(u, v, z); };
  const mesa = (u, v, z) => { const p = xy(u, v); cyl(X, p, z + .7, .42, .42, .04, M.blanco, 12, false); cyl(X, p, z, .03, .03, .7, M.oscuro, 5, false); for (let k = 0; k < 3; k++) { const a = k * 2.09 + u, q = [u + Math.cos(a) * .72, v + Math.sin(a) * .72], F = cara(q, [q[0] - Math.sin(a), q[1] + Math.cos(a)]); cajaF(Be, F, -.2, .2, -.2, .2, z + .42, z + .46, C('#b9302c'), 2); cajaF(Be, F, -.2, .2, .17, .2, z + .46, z + .86, C('#b9302c'), 1); for (const s of [-.17, .17]) for (const e of [-.17, .17]) cyl(X, xy(...F.p(s, e)), z, .014, .014, .42, M.acero, 4, false); } };
  const matera = (u, v, z, r, h, flor) => { cyl(X, xy(u, v), z, r * .55, r, h, M.barro, 12, true); mata(Bh, xy(u, v), z + h - .04, r * 1.9, r * 1.7, R, flor); };
  /* un local con fondo: hueco del muro [s0, s1, z, z1], cielo con luz, mostrador, vitrina con perfiles y la puerta abierta en s = pu */
  const local = (F, s0, s1, z, z1, o) => { o = o || {}; const P = o.f || 2.8, h = z1 - z, c = o.col || CREM, pp = (s, e, zz) => P3(F.p(s, e), zz);
    calF(F, o.fondo || 'oest', s0, s1, z, z1, -P); D.quad(pp(s0, 0, z), pp(s0, -P, z), pp(s0, -P, z1), pp(s0, 0, z1), A.uv(o.lado || 'ofi')); D.quad(pp(s1, -P, z), pp(s1, 0, z), pp(s1, 0, z1), pp(s1, -P, z1), A.uv(o.lado || 'ofi'));
    Bl.quad(pp(s0, -P, z1), pp(s1, -P, z1), pp(s1, 0, z1), pp(s0, 0, z1)); Bp.quad(pp(s0, 0, z + .03), pp(s1, 0, z + .03), pp(s1, -P, z + .03), pp(s0, -P, z + .03), [s0 / 2.4, 0, s1 / 2.4, 0, s1 / 2.4, P / 2.4, s0 / 2.4, P / 2.4], o.piso || PIS2);
    const pu = o.pu === undefined ? s0 + .3 : o.pu, wp = o.wp || 1.2; for (const [a, b] of [[s0, pu], [pu + wp, s1]]) { if (b - a < .25) continue; Bg.quad(pp(a, -.05, z + .45), pp(b, -.05, z + .45), pp(b, -.05, z1), pp(a, -.05, z1)); cajaF(Be, F, a, b, -.12, .0, z, z + .45, o.zoc || BASE, 1); const n = Math.max(1, Math.round((b - a) / 1.5)); for (let k = 0; k <= n; k++) beam(X, pp(a + (b - a) * k / n, -.05, z + .45), pp(a + (b - a) * k / n, -.05, z1), .06, .06, M.oscuro, false); beam(X, pp(a, -.05, z1 - .55), pp(b, -.05, z1 - .55), .05, .05, M.oscuro, false); }
    for (const s of [pu, pu + wp]) beam(X, pp(s, -.05, z), pp(s, -.05, z1), .07, .07, M.oscuro, false); beam(X, pp(pu, -.05, z + 2.25), pp(pu + wp, -.05, z + 2.25), .06, .06, M.oscuro, false);
    if (o.mos) { const [a, b, e] = o.mos; cajaF(Be, F, a, b, e - .55, e, z, z + .98, o.mcol || C('#6b4327'), 1); cajaF(Be, F, a - .05, b + .05, e - .6, e + .05, z + .98, z + 1.03, CREM, 2); }
    if (o.gond) for (const s of o.gond) { cajaF(Be, F, s - .3, s + .3, -P + .7, -.9, z, z + 1.45, GRIS, 1); for (const q of [-.31, .31]) { const a = F.p(s + q, -P + .7), b = F.p(s + q, -.9); D.quad(P3(a, z + .1), P3(b, z + .1), P3(b, z + 1.42), P3(a, z + 1.42), A.uv('oest')); } } };
  const ZB0 = 1399.5;   /* pie común de la torre: lo que queda bajo el suelo no se ve */

  /* ═════ 1. la torre ═════ */
  /* el remate de cada paño: franja rosada con ventanas (KF), dos pisos de vidrio y borde rosado liso, algo salidos */
  const pano = (F, s0, s1, k0, n, kv) => { const w = (s1 - s0) / n;   /* k0: primer piso de vidrio; kv: ventanas por piso en lo rosado */
    for (let k = 2; k < k0; k++) for (let j = 0; j < kv; j++) ven(F, s0 + (s1 - s0) * (j + .5) / kv, zk(k) + .95, Math.min(1.75, (s1 - s0) / kv - .35));
    for (let k = k0; k <= NP; k++) if (k !== KF) for (let j = 0; j < n; j++) vano(F, s0 + j * w, s0 + (j + 1) * w, zk(k));
    for (let j = 0; j < kv; j++) ven(F, s0 + (s1 - s0) * (j + .5) / kv, zk(KF) + 1, Math.min(1.75, (s1 - s0) / kv - .35), 1.5); };
  const faja = (F, s0, s1, e) => { cajaF(Be, F, s0, s1, 0, e, zk(KF) + .02, zk(KF) + .55, SALM, 2); cajaF(Be, F, s0, s1, 0, e, zk(KF + 1) - .55, zk(KF + 1) - .02, SALM, 2); cajaF(Be, F, s0, s1, 0, e + .1, ZQ, ZC, SALM, 2); };
  for (let i = 0; i < 8; i++) {
    const F = cara(OCT[i], OCT[(i + 1) % 8]), L = F.L, este = i === 2, k0 = i % 4 === 2 ? 3 : 4;
    if (i % 2 === 1) {   /* chaflán: paño de vidrio, bloque de nervaduras y paño de vidrio */
      const m0 = FL, m1 = L - FL, al = z => z; let zb = ZB0; void al;
      for (const [a, b, q] of [[0, m0, i - 1], [m1, L, (i + 1) % 8]]) { const kk = q % 4 === 2 ? 3 : 4, baja = q === 2 ? ZP + 4.1 : zb; pared(Be, F.p(a), F.p(b), baja, ZC, SALM, a); pano(F, a + .12, b - .12, kk, 1, 1); faja(F, a, b, .1); }
      cajaF(Be, F, m0, m1, 0, SAL * .55, zb, ZC - .2, SALM, 1);   /* la franja rosada entre las dos nervaduras */
      for (const s of [m0, m1 - .85]) { cajaF(Bc, F, s, s + .85, 0, SAL, zb, ZC - .2, GRIS, 1); cajaF(Bc, F, s + .3, s + .55, SAL, SAL + .12, zb, ZC - .2, SALO.map((x, k) => (x + GRIS[k] * 2) / 3), 1); }
      cajaF(Bc, F, m0 - .06, m1 + .06, -.4, SAL + .22, ZC - 1.9, ZC + .8, GRIS, 2); for (let k = 1; k < 5; k++) cajaF(Bc, F, m0 + (m1 - m0) * k / 5 - .03, m0 + (m1 - m0) * k / 5 + .03, SAL + .22, SAL + .26, ZC - 1.9, ZC + .8, TECO, 0); for (const z of [ZC - 1, ZC - .1]) cajaF(Bc, F, m0 - .06, m1 + .06, SAL + .22, SAL + .26, z, z + .06, TECO, 0);   /* la pieza cuadriculada que las remata */
      continue;
    }
    if (i % 4 === 2) {   /* oriente y occidente: un piso rosado y encima el muro cortina, de lado a lado */
      pared(Be, OCT[i], OCT[i + 1], este ? ZP + 4.1 : ZB0, ZC, SALM); pano(F, .1, L - .1, k0, 3, 4); faja(F, 0, L, .1);
    } else {   /* sur y norte: vidrio a los lados y al centro el cuerpo rosado que sale, con su franja azul */
      const c0 = 3.2, c1 = 10.8, SA = 2, zt = zk(KF - 2), B0 = cara(F.p(c0, SA), F.p(c1, SA)), zg = i === 0 ? ZP : ZR, zv = zg + 3.7;
      pared(Be, OCT[i], F.p(c0), ZB0, ZC, SALM); pared(Be, F.p(c1), OCT[i + 1], ZB0, ZC, SALM, c1); pared(Be, F.p(c0), F.p(c1), zt, ZC, SALM, c0);
      pano(F, .1, c0 - .1, k0, 1, 1); pano(F, c1 + .1, L - .1, k0, 1, 1); for (const k of [KF - 2, KF - 1, KF + 1, KF + 2]) for (let j = 0; j < 3; j++) vano(F, c0 + j * 2.533, c0 + (j + 1) * 2.533, zk(k)); for (let j = 0; j < 3; j++) ven(F, c0 + 1.27 + j * 2.533, zk(KF) + 1, 1.7, 1.5); faja(F, 0, L, .1);
      /* el cuerpo: caras, costados, tapa y el marco de la planta baja, abierto sobre la terraza */
      pared(Be, F.p(c0, SA), F.p(c1, SA), zv, zt, SALM); pared(Be, F.p(c0, 0), F.p(c0, SA), zv, zt, SALM); pared(Be, F.p(c1, SA), F.p(c1, 0), zv, zt, SALM); cajaF(Be, F, c0, c1, 0, SA, zt - .02, zt + .5, SALM, 1); Be.quad(P3(F.p(c0, SA), zv), P3(F.p(c1, SA), zv), P3(F.p(c1, 0), zv), P3(F.p(c0, 0), zv), null, SALO);
      for (const [a, b] of [[c0, c0 + .9], [c1 - .9, c1]]) cajaF(Be, F, a, b, 0, SA, i === 0 ? ZP - .5 : ZB0, zv, SALM, 0);
      for (const k of [2, 3]) for (let j = 0; j < 4; j++) ven(B0, 1.05 + j * 1.83, zk(k) + .95, 1.35); for (const s of [2.88, 4.72]) ven(B0, s, zk(4) + .95, 1.35);
      for (let k = 5; k < KF - 3; k++) for (let j = 0; j < 2; j++) vano(B0, 2 + j * 1.8, 3.8 + j * 1.8, zk(k)); for (const s of [1, 2.9, 4.7, 6.6]) ven(B0, s, zk(KF - 3) + 1, 1.2, 1.4);
      cajaF(Be, B0, 1.86, 2, 0, .12, zk(5), zk(KF - 3), SALO, 1); cajaF(Be, B0, 5.6, 5.74, 0, .12, zk(5), zk(KF - 3), SALO, 1);
      /* planta baja: el café de la terraza al sur; portería y salida al pasaje al norte */
      if (i === 0) { const H = [[c0 + 1, c1 - 1, ZP, ZP + 3]]; muro(Be, F, c0, c1, ZB0, zv, SALO, H); local(F, c0 + 1, c1 - 1, ZP + .1, ZP + 3, { fondo: 'cafe', f: 3.2, pu: c0 + 3.2, wp: 1.5, mos: [c0 + 1.3, c0 + 3, -1.9] }); }
      else { pared(Be, F.p(c0), F.p(c1), ZB0, zv, SALO, c0); calF(F, 'puerta', 5.7, 8.3, zg, zg + 2.7); }
    }
  }
  /* planta baja al oriente: retirada bajo el cuerpo rosado, crema, con el café, las fotocopias y el portal */
  { const cs = cara(OCT[1], OCT[2]), cn = cara(OCT[3], OCT[4]), a = cs.p(cs.L - FL), d = cn.p(FL), b = [18.35, 6.9], c = [18.35, 14.7], zt = ZP + 4.1, F = cara(b, c), Fa = cara(a, b), Fd = cara(c, d);
    const T = [a, OCT[2], OCT[3], d, c, b]; tapa(Be, T, zt, CREM); tapa(Bp, T, ZP + .05, PIS2);
    pared(Be, a, b, ZB0, zt, CREM); muro(Be, F, 0, F.L, ZB0, zt, CREM, [[.25, 2.95, ZP, ZP + 2.55], [3.15, 7.55, ZP, ZP + 2.45]]); muro(Be, Fd, 0, Fd.L, ZB0, zt, CREM);
    local(F, .25, 2.95, ZP + .06, ZP + 2.55, { fondo: 'cafe', f: 3.6, pu: 1.55, wp: 1.15, mos: [.35, 1.5, -1.6], zoc: C('#3a2a20') }); calF(F, 'tinttos', .55, 2.65, ZP + 2.72, ZP + 3.62, .1); cajaF(Be, F, .5, 2.7, 0, .09, ZP + 2.68, ZP + 3.66, C('#2a211c'), 2);
    local(F, 3.15, 7.55, ZP + .06, ZP + 2.45, { fondo: 'foto', f: 3.6, pu: 3.3, wp: 1.1, mos: [4.5, 7.4, -.7], mcol: C('#d8d4c8') }); calF(F, 'fotoc', 3.15, 7.55, ZP + 1.95, ZP + 2.45, .02); calF(F, 'avisos', 3.6, 7.2, ZP + 2.55, ZP + 2.95);
    calF(Fd, 'corr', .3, Fd.L - .25, ZP + .05, ZP + 2.6, .03); calF(Fa, 'n950', .9, 1.4, ZP + 2.3, ZP + 2.52);
    for (const s of [2, 5.5]) { const q = xy(19.6, 6.9 + s), m = new THREE.Mesh(new THREE.BoxGeometry(.5, .06, .5), M.techoluz); m.position.set(q[0], zt - .04, -q[1]); m.updateMatrix(); m.matrixAutoUpdate = false; X.add(m); } }
  /* cubierta: impermeabilizante oscuro, antepecho bajo, cuarto de máquinas y tanques, retirados del borde */
  tapa(Bt, OCT, ZQ + .1, TECO); prisma(Be, OCT.map(p => [p[0] + Math.sign(p[0] - 7) * -.3, p[1] + Math.sign(p[1] - 10.6) * -.3]), ZQ, ZC - .02, BLA);
  cajaL(Be, 2.5, 10.5, 7.5, 14, ZQ, ZQ + 3.2, BLA, 1); cajaL(Bt, 2.3, 10.7, 7.3, 14.2, ZQ + 3.2, ZQ + 3.4, TECO, 1); for (const v of [9, 12]) cyl(X, xy(13, v), ZQ + .1, 1.05, 1.05, 2, M.acero, 14, true);
  { const m = new THREE.Mesh(new THREE.SphereGeometry(.28, 8, 6), M.baliza), p = xy(6.5, 10.7); cyl(X, p, ZQ + 3.4, .05, .05, 1.6, M.acero, 5, false); m.position.set(p[0], ZQ + 5.1, -p[1]); m.updateMatrix(); m.matrixAutoUpdate = false; X.add(m); }

  /* ═════ 2. la plazoleta, su escalinata y el monumento ═════ */
  { tapa(Bp, PZ, ZP + .03, PIS); O.losa(PAV.map(p => xy(p[0], p[1])), [], .07, M.anden, 3.4, null, 3);
    const h = .157, r = .335, N = 21, fr = cara([18, 1], [18, -6]);
    for (let j = 0; j < N; j++) { const a = corre(BORDE, j * r), b = corre(BORDE, (j + 1) * r), z = ZP + .03 - j * h; a[0][0] = b[0][0] = 18; a[3][1] = b[3][1] = 18.3;
      for (let k = 0; k < 3; k++) { const y = (p, q, t) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * t / l, p[1] + (q[1] - p[1]) * t / l]; }; void y;
        pared(Be, a[k], a[k + 1], z - h, z, GRAD); if (j < N - 1) tapa(Bp, [b[k], b[k + 1], a[k + 1], a[k]], z - h, PIS2);
        /* el filo amarillo: huella y contrahuella */
        const n0 = corre(BORDE, j * r - .07); n0[0][0] = 18; n0[3][1] = 18.3; tapa(Bt, [a[k], a[k + 1], n0[k + 1], n0[k]], z + .006, AMAR); const e = corre(BORDE, j * r + .006); e[0][0] = 18; e[3][1] = 18.3; pared(Bt, e[k], e[k + 1], z - .05, z + .006, AMAR); } }
    void fr;
    /* rellano del nororiente: frente con matera, gradas de filo amarillo y murete; la rampa que baja a la calle 19 */
    tapa(Bp, RELL, ZR + .03, PIS); const F = cara(FR0, FR1), G0 = 2.9, G1 = 6.5, n = 8, hz = (ZR - ZP) / n;
    for (const [a, b] of [[0, G0], [G1, F.L]]) pared(Bc, F.p(a), F.p(b), ZP - .3, ZR + .03, BASE, a);
    for (let j = 0; j < n; j++) { const z = ZR + .03 - j * hz; cajaF(Be, F, G0, G1, j * .3, (j + 1) * .3 + .02, ZP, z - hz, GRAD, 1); pared(Be, F.p(G0, j * .3), F.p(G1, j * .3), z - hz, z, GRAD); cajaF(Bt, F, G0, G1, j * .3 - .07, j * .3 + .008, z - .05, z + .008, AMAR, 1); }
    cajaF(Bc, F, G1, F.L, -.28, 0, ZR, ZR + .95, BASE, 1); cajaF(Bc, F, G1, G1 + .28, 0, 2.2, ZP - .1, ZP + .95, BASE, 1); { const q = F.p(F.L), e = [26.6, 22.2]; cajaF(Bc, cara(q, e), 0, 1.1, 0, .28, ZR - .4, ZR + .95, BASE, 1); }
    cajaF(Bc, F, -.3, G0, -.3, 1.5, ZP - .2, ZR + .5, BASE, 0); cajaF(Bc, F, -.12, G0 - .18, -.12, 1.32, ZP, ZR + .4, C('#4a3a2a'), 1); for (let k = 0; k < 9; k++) { const q = F.p(.25 + (k % 5) * .55, .25 + (k % 3) * .4); mata(Bh, xy(q[0], q[1]), ZR + .38, .55, .6, R, k % 2 === 0); }
    for (let a = 0; a < 5; a++) for (let b = 0; b < 8; b++) { const p = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].map(([i, j]) => [26.6 + i * 1.52, 23.5 + j * 1.24]); Bp.quad(...p.map(q => { const g = xy(q[0], q[1]); return [g[0], g[1], suelo(g[0], g[1]) + .06]; }), [a * .6, b * .5, a * .6 + .6, b * .5, a * .6 + .6, b * .5 + .5, a * .6, b * .5 + .5], PIS2); }
    { const Q = [[26.6, 19.6], [33.7, 18.3], [33.7, 24], [26.6, 23.6]], z = Q.map((p, k) => k === 0 || k === 3 ? ZR + .03 : suelo(...xy(p[0], p[1])) + .05); Bp.quad(...Q.map((p, k) => P3(p, z[k])), [0, 0, 3, 0, 3, 2.3, 0, 2.3], PIS); Bc.quad(P3(Q[0], ZP - .3), P3(Q[1], ZP - .8), P3(Q[1], z[1]), P3(Q[0], z[0]), null, BASE); Bc.quad(P3([32, 18.3], ZP - 1.2), P3([34, 18.3], ZP - 1.2), P3([34, 18.3], z[1]), P3([32, 18.3], ZP + .1), null, BASE); }
    parasol(23.6, 20.2, ZR + .03, 1.7); parasol(21, 22.6, ZR + .03, 1.6); mesa(18.2, 23, ZR + .03);
    /* ondas oscuras del piso ante la torre */
    for (const [u0, v0] of [[21, 3.2], [21, 9.2]]) { const q = [[u0 + 2, v0], [u0 + 2, v0 + 6], [u0, v0 + 6], [u0, v0]]; D.quad(...q.map(p => P3(p, ZP + .045)), A.uv('onda')); }
    for (const [u, v] of [[19, 13], [28.6, 2.2], [21.8, 1.7]]) matera(u, v, ZP + .03, .5, .62); matera(31.4, 17.4, ZP + .03, .45, .55, true);
    for (const [u, v] of [[30.8, 14], [23.5, 1.7]]) O.farola(xy(u, v), 4.6);
    /* cipreses de la calle 19, en su alcorque, y el poste de señales */
    for (const [u, v, hh] of [[35, 1.5, 8.6], [35, 26, 9.4], [35, 36, 7.4]]) { const p = xy(u, v), z = suelo(p[0], p[1]); cipres(Bh, p, z, hh, .95, R); cyl(X, p, z - .2, .13, .11, .8, M.madera, 7, true); cajaL(Bt, u - .75, u + .75, v - .75, v + .75, z - .1, z + .05, C('#4a3a2a'), 1); for (let k = 0; k < 3; k++) mata(Bh, xy(u + .4 * Math.cos(k * 2.1), v + .4 * Math.sin(k * 2.1)), z + .05, .4, .35, R); }
    { const p = xy(33.9, -2.6), z = suelo(p[0], p[1]), S = cara([33.6, -2.7], [34.2, -2.5]); cyl(X, p, z - .1, .05, .05, 3.3, M.placa, 8, false); calF(S, 'poste', -.05, .65, z + 1.75, z + 3.25, .08); cajaF(Be, S, -.05, .65, .0, .07, z + 1.75, z + 3.25, C('#5a2230'), 1); }
    /* el monumento: prisma bajo de concreto y la figura, vuelta hacia la esquina de la carrera 10 */
    const mu = 26, mv = 8.5; cajaL(Bc, mu - 1.35, mu + 1.35, mv - 1, mv + 1, ZP, ZP + 1.08, BASE, 1); cajaL(Bc, mu - 1.42, mu + 1.42, mv - 1.07, mv + 1.07, ZP, ZP + .12, BASE, 1); O.extra.push(figura(M.bronce, mu + .5, mv - .05, ZP + 1.07, .45, -.893)); DIA.luz = xy(mu, mv); }

  /* ═════ 3. la terraza del café y la galería de la carrera 10 ═════ */
  { const z0 = ZP - .95; for (let k = 0; k < 3; k++) { const a = DECK[k], b = DECK[k + 1], F = cara(a, b); if (k === 2) continue; pared(Be, a, b, z0, ZP + .4, BLA); cajaF(Be, F, 0, F.L, -.2, 0, ZP, ZP + .42, BLA, 1); baranda(F.p(.1, -.1), F.p(F.L - .1, -.1), ZP + .42, .75); }
    tapa(Bp, DECK, ZP + .03, PIS2); tapa(Be, DECK, z0, BLA);
    { const F = cara([18, -5.4], [18, 1]); pared(Be, [18, -5.4], [18, 1], ZB0, ZP + .4, CREM); cajaF(Be, F, 0, 5.6, -.2, 0, ZP, ZP + .42, BLA, 1); baranda([17.9, -5.3], [17.9, .2], ZP + .42, .75); }
    const wa = [[-6.3, -1.9], [-3.2, -5.2], [10.2, -5.2]]; tapa(Bp, [...wa, [10.2, -.6], [-6.3, -.6]], ZA + .03, PIS2);
    for (let k = 0; k < 2; k++) { const F = cara(wa[k], wa[k + 1]); pared(Be, wa[k], wa[k + 1], ZB0, ZA + .1, BLA); cajaF(Be, F, 0, F.L, -.18, 0, ZA, ZA + .12, BLA, 1); baranda(F.p(.1, -.1), F.p(F.L - .1, -.1), ZA + .12, .85); }
    pared(Be, [10.2, -5.4], [18, -5.4], ZB0, z0, CREM); pared(Be, [10.2, -.6], [10.2, -5.4], ZA, z0, CREM); const g = cara(wa[1], wa[2]); for (const s of [.5, 1.75]) calF(g, 'calado', s, s + 1.05, ZA - 1.15, ZA - .1);
    for (const u of [-2.9, 1.4, 5.7, 9.9]) cyl(X, xy(u, -4.75), ZA, .36, .36, z0 - ZA, M.cre, 18, true);
    tapa(Bp, [[-6.35, -.62], [-4.8, -.62], [-4.8, 4.9], [-6.1, 6.2]], ZA + .03, PIS2); pared(Be, [-4.8, 4.8], [-4.8, -.6], ZB0, z0, CREM);
    const F = cara([-6.3, -.6], [10.2, -.6]), H = [[2, 4.4], [4.8, 8.4], [8.9, 12.4], [12.9, 16]].map(q => [q[0], q[1], ZA, ZA + 2.1]); muro(Be, F, 1.5, F.L, ZB0, z0, CREM, H);
    [['uno', 'oest'], ['verde', 'gaf'], ['gal3', 'oest'], ['gal4', 'gaf']].forEach(([k, f], j) => { const [a, b] = H[j]; local(F, a, b, ZA + .04, ZA + 2.1, { fondo: f, f: 2.4, pu: a + .35 + (j % 2) * .2, mos: [a + 1.75, b - .1, -1.3] }); calF(F, k, (a + b) / 2 - 1.2, (a + b) / 2 + 1.2, ZA + 2.14, ZA + 2.6, .06); });
    for (const u of [-1, 3, 7]) Bl.quad(P3([u - .5, -3.2], z0 - .02), P3([u + .5, -3.2], z0 - .02), P3([u + .5, -2.8], z0 - .02), P3([u - .5, -2.8], z0 - .02));
    for (const [u, v] of [[12.6, -3.6], [15.7, -3.2]]) parasol(u, v, ZP + .03, 1.75); for (const [u, v] of [[1.2, -3.9], [10.2, -4.2]]) mesa(u, v, ZP + .03); for (const [u, v] of [[-2.4, -4.4], [8.6, -4.6], [17.2, -4.6]]) matera(u, v, ZP + .03, .42, .55);
    { const p = xy(-.4, -5.3), v = new THREE.Mesh(new THREE.OctahedronGeometry(.24), O.M.luz); cyl(X, p, ZP + .4, .035, .035, 1.6, M.oscuro, 6, false); v.position.set(p[0], ZP + 2.25, -p[1]); v.scale.y = 1.4; v.updateMatrix(); v.matrixAutoUpdate = false; X.add(v); }
    calF(cara([1, -2.02], [2.6, -2.02]), 'ebg', 2.6, 4.2, ZP + 3.05, ZP + 3.6, .03); }

  /* ═════ 4. el pórtico del centro comercial ═════ */
  { const UA = -18.4, UB = -6.3, n = 11, zs = Math.min(pie([UA, -4.9], [UB, -4.9], 8), ZA - 1.4), h = (ZA - zs) / n, run = .33, v0 = -1;
    for (let j = 0; j < n; j++) { const v = v0 - j * run, z = ZA + .03 - j * h; cajaL(Be, UA, UB, v - run, v + .02, zs - .8, z - h, GRAD, 1); pared(Be, [UA, v], [UB, v], z - h, z, GRAD); cajaL(Bt, UA, UB, v - .008, v + .07, z - .05, z + .008, AMAR, 1); }
    for (const u of [UA - .28, -12.4]) { const a = u < -13; if (a) { const S = cara([u, v0 - n * run], [u, v0]); for (let j = 0; j < n; j++) cajaF(Be, S, j * run, (j + 1) * run, -.28, 0, zs - .6, zs + (j + 1) * h + .75, BLA, 1); } else for (const d of [-.05, .05]) beam(X, P3([u + d, v0 - n * run], zs + .95), P3([u + d, v0], ZA + .95), .045, .045, M.acero, false); }
    for (let j = 0; j <= 4; j++) { const t = j / 4; cyl(X, xy(-12.4, v0 - n * run * (1 - t)), zs + (ZA - zs) * t, .025, .025, .95, M.acero, 5, false); }
    /* vestíbulo, balcón del segundo nivel y fondo con la lucerna negra */
    tapa(Bp, [[UA, v0], [UB, v0], [UB, 9], [UA, 9]], ZA + .03, PIS2); const vb = 4.4; tapa(Bp, [[-22.85, vb], [-6.1, vb], [-6.1, 9], [-22.85, 9]], ZP + .03, PIS2); tapa(Be, [[-22.85, vb], [-6.1, vb], [-6.1, 9], [-22.85, 9]], ZP - .45, BLA); pared(Be, [-22.85, vb], [-6.1, vb], ZP - .45, ZP + .35, BLA); baranda([-22.8, vb + .1], [-6.2, vb + .1], ZP + .35, .75); tapa(Bp, [[-7.9, -2], [-6.1, -2], [-6.1, vb], [-7.9, vb]], ZP + .03, PIS2); tapa(Be, [[-7.9, -2], [-6.1, -2], [-6.1, vb], [-7.9, vb]], ZP - .45, BLA); pared(Be, [-7.9, vb], [-7.9, -2], ZP - .45, ZP + .35, BLA); pared(Be, [-7.9, -2], [-6.1, -2], ZP - .45, ZP + .35, BLA); baranda([-7.8, vb], [-7.8, -1.9], ZP + .35, .75);
    const F = cara([-22.85, 9], [-6.4, 9]); muro(Be, F, 0, F.L, ZP - .3, ZMB, CREM, [[.4, 4.2, ZP, ZP + 2.7], [12.2, 16, ZP, ZP + 2.7]]); muro(Be, F, 0, F.L, ZB0, ZP - .3, CREM, [[5.4, 8.4, ZA, ZA + 2.6], [12.4, 15.8, ZA, ZA + 2.6]]);
    local(F, .4, 4.2, ZP + .04, ZP + 2.7, { fondo: 'ofi', f: 2.2, pu: 2.6 }); local(F, 12.2, 16, ZP + .04, ZP + 2.7, { fondo: 'oest', f: 2.2, pu: 12.5 }); local(F, 5.4, 8.4, ZA + .04, ZA + 2.6, { fondo: 'gaf', f: 2.2, pu: 5.6 }); local(F, 12.4, 15.8, ZA + .04, ZA + 2.6, { fondo: 'oest', f: 2.2, pu: 14 });
    calF(F, 'corr', 8.7, 12.1, ZA + .02, ZA + 2.9); calF(F, 'corr', 4.7, 11.7, ZP + .02, ZP + 3.3);
    for (const u of [-16.6, -10.4]) cyl(X, xy(u, .6), ZA, .4, .4, ZPO - ZA, M.crema, 18, true); for (const u of [-20.5, -14, -8.6]) cyl(X, xy(u, 6.4), ZA, .32, .32, ZPO - ZA, M.crema, 16, true);
    /* la losa: cielo blanco con lámparas y canto rojizo, con la punta cortada junto a la torre */
    const CAN = [[-22.85, -3], [-8.2, -3], [-5.6, -.4], [-5.6, 9], [-22.85, 9]]; tapa(Be, CAN, ZPO, BLA); tapa(Bt, CAN, ZPO + 1.1, TECH); for (let k = 0; k < 3; k++) pared(Be, CAN[k], CAN[k + 1], ZPO - .02, ZPO + 1.15, TERR);
    for (const u of [-20, -16, -12, -8.6]) for (const v of [-1.2, 2.6]) Bl.quad(P3([u - .3, v - .3], ZPO - .02), P3([u + .3, v - .3], ZPO - .02), P3([u + .3, v + .3], ZPO - .02), P3([u - .3, v + .3], ZPO - .02));
    /* parqueadero: rampa bajo el edificio, muro crema al lado y la franja pintada del andén */
    const w = pie([-22.8, -4.6], [UA - .3, -4.6], 3), B = cara([-22.85, 3], [UA - .28, 3]); pared(Be, [UA - .28, 9], [UA - .28, -2.6], ZB0, ZP - .45, CREM); pared(Be, [-22.8, -4.6], [-22.8, 9], ZB0, ZPO, BLA); tapa(Be, [[-22.85, -.6], [UA - .28, -.6], [UA - .28, 9], [-22.85, 9]], ZP - .45, BLA);
    { const S = cara([-22.85, -.6], [UA - .28, -.6]); pared(Be, S.a, S.b, ZA + 1.1, ZP - .45, BLA); calF(S, 'parq', .4, S.L - .3, ZA + 1.4, ZA + 1.95); } { const V = [-4.7, -3.8, -2.9, -2, -1.05, 3.02], U = [-22.85, -20.8, UA - .28], zz = (u, v) => suelo(...xy(u, v)) + .08, q = (u, v) => P3([u, v], zz(u, v)); for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) Bt.quad(q(U[i], V[j]), q(U[i + 1], V[j]), q(U[i + 1], V[j + 1]), q(U[i], V[j + 1]), null, C('#5c5c5a')); } calF(B, 'sotano', 0, B.L, w, ZA + 1.3, .02);
    for (let k = 0; k < 9; k++) { const u = -22.6 + k * .85, q = [[u, -6.4], [u + .45, -6.4], [u + .45, -5.4], [u, -5.4]]; Bt.quad(...q.map(p => { const g = xy(p[0], p[1]); return [g[0], g[1], suelo(g[0], g[1]) + .06]; }), null, k % 2 ? C('#e6e6e2') : C('#2f62a8')); } }

  /* ═════ 5. la esquina de la calle 20: tres pisos de baldosa parda con ventanas corridas ═════ */
  { for (let k = 0; k < CB.length; k++) if (k > 1 && k < 6) pared(Bb, CB[k], CB[(k + 1) % CB.length], ZB0, ZCB[3], BALD);
    tapa(Bt, CB, ZCB[2] + .3, TECH); prisma(Bb, CB.map(p => [p[0] + (p[0] < -30 ? .3 : -.3), p[1] + (p[1] < 5 ? .3 : -.3)]), ZCB[2], ZCB[3], BALD);
    [[1, [['maxi', 9.6, 13.3, 'gaf'], ['torres', 4.9, 8.9, 'cafe'], ['bqs', .4, 4.2, 'ofi']]], [0, [['bqs', 7.4, 11.6, 'ofi'], [null, 2, 6.4, 'ofi']]], [6, [[null, 6.8, 11, 'oest'], [null, 1.2, 5.6, 'ofi']]]].forEach(([k, L]) => { const F = cara(CB[k], CB[(k + 1) % 7]), zg = Math.max(pie(F.a, F.b, 6) + .35, 1400.9), za = zg + 2.55; muro(Bb, F, 0, F.L, ZB0, ZCB[3], BALD, L.map(q => [q[1], q[2], zg, za]));
      L.forEach(([r, a, b, f], j) => { local(F, a, b, zg + .03, za, { fondo: f, f: 3, pu: a + .3 + j * .4, mos: [a + 1.9, b - .3, -1.6], zoc: BALD }); if (r === 'maxi') calF(F, r, (a + b) / 2 - .9, (a + b) / 2 + .9, za + .12, za + 1.5, .1); else if (r) calF(F, r, (a + b) / 2 - (r === 'bqs' ? 1.85 : 1.6), (a + b) / 2 + (r === 'bqs' ? 1.85 : 1.6), za + .3, za + 1, .1); });
      const n = Math.max(1, Math.round(F.L / 6)), w = (F.L - .2) / n; for (const z of [ZCB[0], ZCB[1]]) { for (let j = 0; j < n; j++) calF(F, 'rb' + ((R() * 3) | 0), .1 + j * w, .1 + (j + 1) * w, z + 1.05, z + 3, .03); cajaF(Bb, F, 0, F.L, 0, .16, z + .9, z + 1.05, BALD, 2); cajaF(Bb, F, 0, F.L, 0, .16, z + 3, z + 3.12, BALD, 2); } }); }

  /* ═════ 6. el cuerpo de la calle 20: rosado, liso, con la otra entrada del centro comercial ═════ */
  { for (let k = 0; k < C20.length - 1; k++) pared(Be, C20[k], C20[k + 1], ZB0, ZC20, SALM); tapa(Bt, C20, ZC20 - .9, TECH);
    const F = cara(C20[9], C20[0]), zg = Math.max(suelo(...xy(-46.6, 26.5)), suelo(...xy(-46.6, 24.5))), E0 = 5.4, E1 = 9.4, zp = zg + .95; muro(Be, F, 0, F.L, ZB0, ZC20, SALM, [[E0, E1, ZB0, zp + 2.7]]);
    calF(F, 'corr', E0, E1, zp, zp + 2.7, -2.4); const q = (s, e, z) => P3(F.p(s, e), z); for (const s of [E0, E1]) Be.quad(q(s, 0, ZB0), q(s, -2.4, ZB0), q(s, -2.4, zp + 2.7), q(s, 0, zp + 2.7), null, CREM); Be.quad(q(E0, 0, zp + 2.7), q(E1, 0, zp + 2.7), q(E1, -2.4, zp + 2.7), q(E0, -2.4, zp + 2.7), null, BLA);
    for (let j = 0; j < 6; j++) { const z = zg + (j + 1) * .16; cajaF(Be, F, E0, E1, -2.4, -j * .3, ZB0, z, GRAD, 1); cajaF(Bt, F, E0, E1, -j * .3 - .07, -j * .3 + .008, z - .05, z + .008, AMAR, 1); } calF(F, 'reja', E0, E1, zp + 2.1, zp + 2.7, .03); cajaF(Bc, F, E0 - 1.2, E1 + 1.2, 0, 1.1, zp + 3, zp + 3.3, GRIS, 2);
    for (let k = 0; k < 3; k++) { const z = zp + 4.1 + k * 3.1; if (z + 1.8 > ZC20) break; for (const s of [1.2, 3.6, 6.2, 8.6, 11]) ven(F, s, z, 1.6, 1.7); }
    cajaF(Bc, F, 13, 13.2, 0, .16, zg + 1.2, ZC20 - 1, GRIS, 1); cajaF(Bc, F, 15.2, 15.4, 0, .16, zg + 1.2, ZC20 - 1, GRIS, 1); for (let z = zg + 1.3; z + 2 < ZC20 - .8; z += 2.1) ven(F, 14.2, z, 1.9, 2); calF(F, 'viajes', 13.25, 15.15, zg + 2.5, zg + 3.2, .08); }

  /* ═════ 7. el cuerpo bajo del centro comercial y el pasaje ═════ */
  { for (let k = 1; k < MB.length; k++) pared(Be, MB[k], MB[(k + 1) % MB.length], ZB0, ZMB, CREM); tapa(Bt, MB, ZMB, TECH); const Q = [[-20.5, 10.5], [-8.5, 10.5], [-8.5, 15.5], [-20.5, 15.5]], zc = ZMB + 1.9; for (const [a, b, s] of [[Q[0], Q[1], 1], [Q[2], Q[3], -1]]) { Bg.quad(P3(a, ZMB + .3), P3(b, ZMB + .3), P3([b[0], 13], zc), P3([a[0], 13], zc)); Bt.quad(P3(a, ZMB + .25), P3(b, ZMB + .25), P3([b[0], 13], zc - .05), P3([a[0], 13], zc - .05), null, C('#4a5258')); for (let k = 0; k <= 8; k++) { const u = -20.5 + k * 1.5; beam(X, P3([u, 13 - 2.5 * s], ZMB + .32), P3([u, 13], zc + .02), .08, .1, M.oscuro, false); } } beam(X, P3([-20.5, 13], zc), P3([-8.5, 13], zc), .12, .12, M.oscuro, false);
    prisma(Be, PAS, ZB0, ZR + 4.4, CREM, Bt, TECO); const F = cara(PAS[0], PAS[1]); calF(F, 'corr', .3, F.L - .3, ZR + .03, ZR + 2.95, .05);
    /* alero de vidrio con cerchas negras sobre la entrada */
    const a = F.p(0, 0), b = F.p(F.L, 0), c = [10.5, 25.3], d = [9.4, 21.4]; Bg.quad(P3(a, ZR + 4.3), P3(d, ZR + 3.5), P3(c, ZR + 3.5), P3(b, ZR + 4.3)); for (let k = 0; k <= 5; k++) { const t = k / 5, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], q = [d[0] + (c[0] - d[0]) * t, d[1] + (c[1] - d[1]) * t]; beam(X, P3(p, ZR + 4.28), P3(q, ZR + 3.48), .07, .12, M.oscuro, false); beam(X, P3(p, ZR + 3.6), P3(q, ZR + 3.48), .05, .05, M.oscuro, false); } beam(X, P3(d, ZR + 3.48), P3(c, ZR + 3.48), .09, .14, M.oscuro, false); }

  /* ═════ 8. el edificio crema: tres pisos sobre el rellano, con el aviso de 24 horas ═════ */
  { const F = cara(CRE[0], CRE[1]), H = [[1, 5.2, ZR, ZR + 2.7], [6, 9.8, ZR, ZR + 2.7], [10.8, 14.6, ZR, ZR + 2.7]]; muro(Be, F, 0, F.L, ZB0, ZCR, CRE1, H); for (let k = 1; k < CRE.length; k++) pared(Be, CRE[k], CRE[(k + 1) % CRE.length], ZB0, ZCR, CRE1); tapa(Bt, CRE, ZCR - .8, TECH);
    local(F, 1, 5.2, ZR + .04, ZR + 2.7, { fondo: 'ofi', f: 3, pu: 1.4, mos: [3, 5, -1.6] }); local(F, 6, 9.8, ZR + .04, ZR + 2.7, { fondo: 'ofi', f: 3, pu: 8.4, mos: [6.3, 8, -1.6] }); local(F, 10.8, 14.6, ZR + .04, ZR + 2.7, { fondo: 'onev', f: 3, pu: 12.2, wp: 1.4, mos: [11, 12, -1.6] });
    calF(F, 'prev', 6.5, 9.3, ZR + 2.78, ZR + 3.36, .08); cajaF(Be, F, 11.4, 14, 0, .22, ZR + 2.85, ZR + 3.95, C('#8a1a22'), 2); calF(F, 'h24', 11.4, 14, ZR + 2.85, ZR + 3.95, .24); cajaF(Be, F, 0, F.L, 0, .3, ZR + 4.05, ZR + 4.3, CREM, 2);
    for (const z of [ZR + 4.9, ZR + 8.1]) for (const s of [1.6, 3.8, 6, 8.6, 10.8]) ven(F, s, z, 1.55, 1.75); calV(F, 'ret', 12.6, 15.1, ZR + 4.7, ZR + 10); }

  /* ═════ 9. el San Bernardo: cubo rosado de retícula oscura sobre la planta baja retirada ═════ */
  { const zt = ZP + 4.5, S = cara(SBE[0], SBE[1]), E = cara(SBE[1], SBE[2]); for (let k = 0; k < SBE.length; k++) pared(Be, SBE[k], SBE[(k + 1) % SBE.length], k < 2 ? zt : ZB0, ZSB, SALM); tapa(Bt, SBE, ZSB - 1, TECH); tapa(Be, [SBE[0], SBE[1], SBE[2], [23.4, 33.2]], zt, CREM);
    calV(S, 'ret', 2.6, 8, zt + 1.3, ZSB - 1.6); for (const [a, b] of [[2.5, 2.6], [8, 8.1]]) cajaF(Be, S, a, b, 0, .14, zt + 1.2, ZSB - 1.5, SALO, 1); calV(E, 'ret', 1.6, 6.6, zt + 1.3, ZSB - 1.6);
    const s0 = [23.4, 25], s1 = [32.5, 25.3], s2 = [32.5, 33.2], G1 = cara(s0, s1), G2 = cara(s1, s2), z1 = suelo(...xy(34, 27)) + .1, z2 = Math.max(z1 + .1, ZP + .4);
    tapa(Bp, [SBE[0], SBE[1], [33.9, 25.3], s1, s0], ZP + .35, PIS2); tapa(Bp, [[32.4, 24.2], SBE[1], SBE[2], [32.4, 33.2]], z2, PIS2); muro(Be, G1, 0, G1.L, ZB0, zt, CREM, [[3.4, 8.8, z2, z2 + 2.6]]); muro(Be, G2, 0, G2.L, ZB0, zt, CREM, [[4.4, 7.6, z2, z2 + 2.6]]);
    local(G1, 3.4, 8.8, z2 + .03, z2 + 2.6, { fondo: 'onev', f: 5, lado: 'oest', pu: 5.4, wp: 1.5, mos: [7.2, 8.6, -1.2], mcol: C('#c8202c'), gond: [4.2, 5.2], piso: PIS }); calF(G1, 'oxxo', 3.2, 9, z2 + 2.68, z2 + 3.6, .24); cajaF(Be, G1, 3.2, 9, 0, .22, z2 + 2.68, z2 + 3.6, C('#8a1a22'), 2);
    calF(G2, 'puerta', .9, 3.5, z2, z2 + 2.7); calF(G2, 'sbe', .9, 3.5, z2 + 2.75, z2 + 3.4, .06); local(G2, 4.4, 7.6, z2 + .03, z2 + 2.6, { fondo: 'oest', f: 2.4, pu: 4.7 }); for (const p of [[33.5, 24.7], [33.5, 28.8], [33.5, 32.8], [25.2, 24.4]]) cyl(X, xy(...p), ZP - .5, .27, .27, zt - ZP + .5, M.crema, 16, true); }

  const g = O.fin(); G.scene.add(g); DIA.group = g; DIA.tri = O.tri; DIA.pt = xy; DIA.uv = uvDe;
  DIA.cotas = { plazoleta: ZP, galeria: ZA, rellano: ZR, cubierta: ZQ, coronacion: ZC };
}
