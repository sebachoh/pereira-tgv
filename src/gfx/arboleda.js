/* Parque Arboleda Centro Comercial (avenida Circunvalar con calle 5, Pereira), cuerpo por cuerpo.
   La planta es la de OpenStreetMap (11 650 m²). El lote cae 18 m desde la avenida (1 450 m) hasta la carrera 12 Bis (1 433 m),
   así que el mismo edificio tiene tres pisos por el frente y más de diez por detrás. Tal como se ve en Street View (2024-2026)
   y en la foto aérea de Esri:
   · frente a la Circunvalar: dos alas con terraza de restaurantes sobre un zócalo de piedra, marquesinas de listones de madera,
     segundo piso de estuco con franja de vidrio y terrazas arriba (arboledafrente.js); en medio, la escalinata y el portal, por el
     que se entra a pie a los tres pisos de tiendas (arboledadentro.js);
   · calle 5: muro antracita, la torre blanca de la esquina con su terraza alta, la rampa con su baranda negra, la entrada oriental (un piso por
     debajo de la avenida), las bocas del parqueadero con sus avisos azules y la esquina de lámina nervada;
   · carrera 12 Bis: 38 m de fachada ciega con las cuatro franjas de persianas del parqueadero, el campo de lámina nervada,
     los muelles de carga y, en la esquina nororiental, las bocas del parqueadero bajo la caja de vidrio en voladizo;
   · encima: la caja alta de la tienda por departamentos y los cines (rótulos en cursiva, cubierta de paneles solares) y la
     losa de oficinas, de vidrio verde azulado entre testeros ciegos.
   Las alturas salen de medir las vistas de calle y el desplazamiento de las cubiertas en la foto aérea: son aproximadas
   (unos 6 m arriba o abajo en la caja alta y en la losa). Los nombres de los avisos son los reales, en letra corriente; el logotipo es un
   dibujo sencillo de su disco de colores. */
import * as THREE from 'three';
import { W } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, corrido, caja, dentro, rnd, suelo, siembra } from './bloques.js';
import { lado, Lienzo, CURSIVA, PALO } from './coomnes.js';
import { FP, CAJA_O, LOSA, SOLAR, MEC, Z3, ZR, ZP, ZC, ZL, FS, SE, ANT, GRM, GRC, BLA, BEI, REL, MAQ, FOSO, C, P3, pano, caj, pon, ponV, cajL, plano, gente, mesa } from './arboledacomun.js';
import { frente } from './arboledafrente.js';
import { dentroArboleda } from './arboledadentro.js';

export const ARBO = { ready: false, tri: 0, ocultos: 0 };

export const enArboleda = (x, y) => dentro(x, y, FP);

const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, DS = THREE.DoubleSide;

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(7373), M = {}, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, side: DS }, o));
  const grano = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'; c.fillRect(R() * w, R() * h, 2 + R() * 10, 2 + R() * 26); } };
  /* panel compuesto en placas de 1,2 × 2,4 m (una vuelta son 4,8 m): el color lo pone cada paño */
  M.pan = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f4f4f2'; c.fillRect(0, 0, w, h); grano(c, w, h, 300, .025); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) if (R() < .4) { c.fillStyle = 'rgba(0,0,0,' + (.02 + R() * .05) + ')'; c.fillRect(i * 64, j * 128, 64, 128); }
    c.fillStyle = 'rgba(0,0,0,.32)'; for (let i = 0; i < 4; i++) c.fillRect(i * 64, 0, 1.6, h); for (let j = 0; j < 2; j++) c.fillRect(0, j * 128, w, 1.6); })), vertexColors: true, roughness: .55, metalness: .2 });
  M.liso = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f6f5f1'; c.fillRect(0, 0, w, h); grano(c, w, h, 260, .03); })), vertexColors: true });   /* estuco: una vuelta son 3 m */
  /* lámina nervada horizontal (una vuelta son 2,4 m) y persiana de lamas (1,2 m) */
  M.nerv = std({ map: rep(tex(64, 256, (c, w, h) => { for (let y = 0; y < h; y += 16) { const g = c.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#d9dadb'); g.addColorStop(.7, '#8f9193'); g.addColorStop(1, '#e9eaea'); c.fillStyle = g; c.fillRect(0, y, w, 16); } c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, 1.2, h); })), vertexColors: true, roughness: .45, metalness: .45 });
  M.pers = std({ map: rep(tex(64, 128, (c, w, h) => { for (let y = 0; y < h; y += 16) { const g = c.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, '#f2f2f0'); g.addColorStop(.6, '#c4c5c6'); g.addColorStop(.62, '#1c1d1f'); g.addColorStop(1, '#2c2d2f'); c.fillStyle = g; c.fillRect(0, y, w, 16); } c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, 2, h); })), vertexColors: true, roughness: .5, metalness: .3 });
  /* muro cortina: una vuelta son 6 m (cuatro paños) por dos pisos, con su antepecho; de noche se encienden algunos paños */
  const cortina = (vid, marco, ante, noche, luz) => { const pinta = n => rep(tex(256, 256, c => { const Q = rnd(n ? 99 : 98);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const x = i * 64, y = j * 128;
        if (n) { const q = Q(); c.fillStyle = q < .55 ? luz : q < .75 ? '#3a3326' : '#050607'; c.fillRect(x, y, 64, 128); c.fillStyle = '#000'; c.fillRect(x, y + 100, 64, 28); }
        else { const g = c.createLinearGradient(0, y, 0, y + 128); g.addColorStop(0, vid[0]); g.addColorStop(1, vid[1]); c.fillStyle = g; c.fillRect(x, y, 64, 128); c.fillStyle = 'rgba(255,255,255,' + (.03 + Q() * .1) + ')'; c.fillRect(x, y, 64, 100); c.fillStyle = ante; c.fillRect(x, y + 100, 64, 28); }
        c.fillStyle = n ? '#000' : marco; c.fillRect(x, y, 3, 128); c.fillRect(x, y + 98, 64, 3); c.fillRect(x, y, 64, 2.5); } }));
    const m = std({ map: pinta(false), emissiveMap: pinta(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .16, metalness: .5, envMapIntensity: 1.1 }); m.userData.night = noche; return m; };
  M.cort = cortina(['#7d9aa3', '#4f6e7a'], '#2a2d30', '#3b4a50', .55, '#ffd9a0'); M.azul = cortina(['#63a9ad', '#3c818c'], '#e8e8e4', '#2f6a74', .4, '#ffe9c4');
  M.cris = std({ color: 0xbfe3df, transparent: true, opacity: .3, roughness: .08, metalness: .3, depthWrite: false }); M.crisV = std({ color: 0x9ad3ac, transparent: true, opacity: .5, roughness: .1, metalness: .2, depthWrite: false });
  M.vidO = std({ color: 0x18242b, roughness: .12, metalness: .6 });
  /* listones de madera: horizontales en las marquesinas, verticales en las entradas (una vuelta son 1,2 m) */
  const liston = vert => rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#3b2a1b'; c.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { const j = (R() - .5) * 26; c.fillStyle = `rgb(${176 + j},${128 + j * .8},${78 + j * .6})`; if (vert) c.fillRect(k * 16 + 1.5, 0, 12.5, h); else c.fillRect(0, k * 16 + 1.5, w, 12.5); } grano(c, w, h, 160, .04); }));
  M.mad = std({ map: liston(false), roughness: .7 }); M.list = std({ map: liston(true), roughness: .7 });
  /* enchape de piedra en hiladas (una vuelta son 1,2 m) y jardín vertical (3 m) */
  M.pied = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#b9b6ae'; c.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const q = (R() - .5) * 40; c.fillStyle = `rgb(${232 + q},${230 + q},${224 + q})`; c.fillRect((i + (j & 1) * .5) * 64 + 1, j * 32 + 1, 62, 30); } grano(c, w, h, 240, .04); })), vertexColors: true });
  M.jard = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#2c5a26'; c.fillRect(0, 0, w, h); const cs = ['#3d7d36', '#285c26', '#58983f', '#1f4d20', '#7fae45', '#3f8a52']; for (let k = 0; k < 2600; k++) { c.fillStyle = cs[(R() * cs.length) | 0]; c.beginPath(); c.ellipse(R() * w, R() * h, 2 + R() * 5, 1.5 + R() * 3, R() * 3, 0, 6.3); c.fill(); } })), roughness: .95 });
  /* lenguas de suegra de las jardineras del frente: hojas recortadas (una vuelta son 1,6 m) */
  M.sans = std({ map: rep(tex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); for (let k = 0; k < 46; k++) { const x = R() * w, t = (R() - .5) * 26, a = 34 + R() * 90; c.fillStyle = R() < .5 ? '#3f7a3a' : '#2f6a33'; c.beginPath(); c.moveTo(x - 4, h); c.lineTo(x + 4, h); c.lineTo(x + t, h - a); c.fill(); c.strokeStyle = '#c9c45a'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 4, h); c.lineTo(x + t, h - a); c.stroke(); } })), alphaTest: .4, roughness: .8 });
  M.acero = std({ color: 0xb8bcc0, roughness: .35, metalness: .7 }); M.negro = std({ color: 0x26282b, roughness: .5, metalness: .3 }); M.blan = std({ color: 0xf0efe9 }); M.rojo = std({ color: 0xb3261e, roughness: .6 }); M.hueco = std({ color: 0x0b0c0d, roughness: 1 });
  M.techo = std({ color: 0xffffff, vertexColors: true, roughness: .8 });
  return M;
}

/* ───────── calcas: rótulos, puertas y persianas, cada una a su tamaño, con su luz de noche ───────── */
function rotulos() {
  const A = new Lienzo(2048, 1024);
  /* letras en el color y en la luz a la vez (luz: null si no se encienden) */
  const letras = (d, t, x, y, alto, col, fam, est, luz) => { for (const [c, k] of [[d.c, col], [d.e, luz === undefined ? col : luz]]) { if (!k) continue; c.fillStyle = k; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = (est || '700') + ' ' + Math.round(alto * d.sy) + 'px ' + (fam || PALO); c.fillText(t, d.X(x), d.Y(y)); } };
  /* el disco: arco azul arriba, aro blanco, la copa roja de tres lóbulos y abajo las hojas verdes */
  A.add('logo', 3, 3, 72, d => { for (const c of [d.c, d.e]) { const lit = c === d.e, s = d.sx, f = (r, col, a, b) => { c.fillStyle = col; c.beginPath(); c.moveTo(d.X(1.5), d.Y(1.5)); c.arc(d.X(1.5), d.Y(1.5), r * s, a, b); c.fill(); }, circ = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(d.X(x), d.Y(y), r * s, 0, 6.2832); c.fill(); }; circ(1.5, 1.5, 1.46, lit ? '#c9c9c4' : '#f6f6f2'); f(1.46, lit ? '#3a6fc4' : '#2b4f9e', 3.0, 6.42); circ(1.5, 1.5, 1.2, lit ? '#c9c9c4' : '#f6f6f2');
      for (const [x, y, r] of [[1.5, 2.02, .5], [1.0, 1.78, .42], [2.0, 1.78, .42]]) circ(x, y, r, '#d8262c'); c.fillStyle = '#d8262c'; c.fillRect(d.X(.62), d.Y(1.78), 1.76 * s, .24 * s); for (const [x, y, r, k] of [[.92, 1.02, .5, '#3a9a3c'], [2.08, 1.02, -.5, '#74b82e'], [1.5, .72, 0, '#2f8a44']]) { c.fillStyle = k; c.beginPath(); c.ellipse(d.X(x), d.Y(y), .52 * s, .24 * s, r, 0, 6.2832); c.fill(); } } });
  A.add('marca', 9, 1.2, 44, d => letras(d, 'ParqueArboleda', 4.5, .26, .92, '#f4f4f2', PALO, '600'));
  A.add('fala', 24, 5.5, 20, d => letras(d, 'falabella', 12, 1.55, 4.3, '#f2f2ee', CURSIVA, 'italic 400'));
  A.add('hm', 3.8, 2, 48, d => letras(d, 'H&M', 1.9, .32, 1.7, '#d6121f', 'Georgia, "Times New Roman", serif', 'italic 700'));
  A.add('bbc', 3, .9, 64, d => letras(d, 'BBC', 1.5, .12, .82, '#f3ead8', PALO, '900')); A.add('coco', 8, .75, 48, d => letras(d, 'COCO BARRIL', 4, .12, .62, '#f3ead8'));
  A.add('crepes', 8.5, .7, 48, d => letras(d, 'CREPES & WAFFLES', 4.25, .12, .56, '#f3ead8')); A.add('arturo', 6, .6, 56, d => letras(d, 'ARTURO CALLE', 3, .1, .5, '#f6f6f2', PALO, '400'));
  A.add('ac', 3.4, 4.4, 40, d => { d.rr(0, 0, 3.4, 4.4, '#a8a197'); for (const [x, c] of [[1.1, '#23262c'], [2.3, '#5a6b80']]) { d.rr(x - .42, 0, .84, 2.6, c); d.rr(x - .12, 2.55, .24, .3, '#b98a6a'); d.c.fillStyle = '#c09272'; d.c.beginPath(); d.c.ellipse(d.X(x), d.Y(3.12), .24 * d.sx, .32 * d.sy, 0, 0, 6.3); d.c.fill(); d.c.fillStyle = '#241a15'; d.c.beginPath(); d.c.ellipse(d.X(x), d.Y(3.24), .27 * d.sx, .24 * d.sy, 0, 3.14, 6.29); d.c.fill(); } d.luz(0, 0, 3.4, 4.4, '#4a4640'); });
  A.add('panel', 3.4, 5, 48, d => { d.rr(0, 0, 3.4, 5, '#3b3e43'); letras(d, 'CINEMARK', 1.7, 3.7, .44, '#f4f4f0', PALO, '700', '#9a9a96'); letras(d, 'ARTURO CALLE', 1.7, 2.4, .3, '#f4f4f0', PALO, '400', '#9a9a96'); letras(d, 'PULL&BEAR', 1.7, 1.1, .38, '#f4f4f0', PALO, '700', '#9a9a96'); });
  A.add('entrada', 11.6, 1, 40, d => { d.rr(0, 0, 11.6, 1, '#1c4fa0'); for (const [t, x] of [['ENTRADA 4', 1.35], ['ENTRADA 3', 3.95], ['ENTRADA 2', 6.55], ['1 · SOLO MOTOS', 9.6]]) letras(d, t, x, .34, .36, '#f4f4f0', PALO, '700', '#77787a'); });
  A.add('p', 1.4, 1.8, 64, d => { d.rr(0, 0, 1.4, 1.8, '#17181a'); for (const [c, col] of [[d.c, '#1d57b8'], [d.e, '#16428c']]) { c.fillStyle = col; c.beginPath(); c.arc(d.X(.7), d.Y(1), .55 * d.sx, 0, 6.2832); c.fill(); } letras(d, 'P', .7, .68, .9, '#f6f6f2', PALO, '900', '#c8c8c4'); });
  A.add('carga', 6, .7, 48, d => { d.rr(0, 0, 6, .7, '#2b2d30'); letras(d, 'CARGA Y DESCARGA', 3, .2, .4, '#ecece8', PALO, '700', null); });
  A.add('rojoP', 8, .9, 48, d => { d.rr(0, 0, 8, .9, '#b3201f'); letras(d, 'PARQUEADERO', 4, .22, .52, '#f6f6f2', PALO, '700', '#8a8a86'); });
  A.add('soy', 8.4, 1.4, 48, d => { const cs = ['#e53a2f', '#f2a81d', '#2f9a5a', '#2f6fb8', '#8a3fa0', '#e86a1c']; 'SOY PEREIRA'.split('').forEach((ch, i) => { if (ch !== ' ') letras(d, ch, .62 + i * .715, .1, 1.3, cs[i % 6], PALO, '900', null); }); });
  A.add('puerta', 6, 3.2, 40, d => { d.rr(0, 0, 6, 3.2, '#1d2023'); for (let i = 0; i < 4; i++) { d.r(.12 + i * 1.47, .08, 1.35, 2.5, '#6f8f98'); d.luz(.12 + i * 1.47, .08, 1.35, 2.5, '#b89a6a'); } d.r(.12, 2.68, 5.76, .44, '#5d7d86'); d.luz(.12, 2.68, 5.76, .44, '#b89a6a'); });
  A.add('persiana', 4, 4.2, 32, d => { d.rr(0, 0, 4, 4.2, '#8c8f92'); for (let y = 0; y < 4.2; y += .14) d.r(0, y, 4, .035, '#6b6e71'); d.r(0, 0, .1, 4.2, '#4a4c4f'); d.r(3.9, 0, .1, 4.2, '#4a4c4f'); d.r(0, 4, 4, .2, '#4a4c4f'); });
  return A;
}

/* ───────── antes de levantar la ciudad: fuera el volumen genérico y los árboles del mapa; las matas de sus jardines ───────── */
export function prepArboleda() {
  if (!W.cellPT || !W.bHide) return; let nh = 0;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x > 4010 && x < 4130 && y > 2670 && y < 2850 && dentro(x, y, FP)) { W.bHide[b] = 1; nh++; } }
  const m = new Mascara(4000, 2660, 4140, 2860, 2); m.poli(corrido(FP, 3.5), 0); m.aplica();
  const FN = lado(FP[35], FP[0]), FO = lado(FP[8], FP[9]), FB = lado(FP[21], FP[22]);
  for (const [s, e, h, sp] of [[25, 4.6, 7.5, 2], [33, 5, 8, 2], [41, 4.6, 6.5, 0], [48, 5.2, 7.5, 0], [57, 4.6, 6, 0], [65, 5, 7, 0]]) { const p = FN.pt(s, e); siembra(p[0], p[1], h, sp); }   /* el prado de la carrera 12 Bis: dos palmas y cuatro árboles */
  for (let s = 24; s < 66; s += 5.5) { const p = FO.pt(s, 1.3); siembra(p[0], p[1], 1.5, 4); }                                                                                      /* la franja de matas del muro de la calle 6 */
  for (const [s, e] of [[2, 3.3], [5.5, 4.2], [9.5, 4.4], [13.5, 3.4]]) { const p = FB.pt(s, e); siembra(p[0], p[1], 1.7, 4); }                                                      /* el jardín de la rampa de la calle 5 */
  for (const [s, e, h, sp] of [[64.5, -6.5, 1.6, 4], [66.5, -8.2, 5, 2], [68.5, -6, 1.8, 4], [70.5, -3.6, 1.5, 4]]) { const p = FS.pt(s, e); siembra(p[0], p[1], h, sp); }             /* la esquina de la calle 5 */
  ARBO.ocultos = nh; ARBO.ready = true;
}

/* ───────── el edificio ───────── */
export function buildArboleda() {
  if (!ARBO.ready) return; const O = new Obra('arboleda'), M = materiales(), A = rotulos(), cal = A.mat(.85), D = O.buf(cal, false, 1), cj = caja(FP);
  TRK.nightMats = (TRK.nightMats || []).concat([cal, M.cort, M.azul]);
  const Bp = O.buf(M.pan), Bl = O.buf(M.liso), Bn = O.buf(M.nerv), Bq = O.buf(M.pers), Bc = O.buf(M.cort), Ba = O.buf(M.azul), Bh = O.buf(M.hueco, false), Bt = O.buf(M.techo), Bv = O.buf(O.T.vid), Bg = O.buf(M.cris, false, 3), Bgv = O.buf(M.crisV, false, 3),
    Bs = O.buf(M.pied), Bm = O.buf(M.mad), Bw = O.buf(M.list), Bj = O.buf(M.jard), Bz = O.buf(M.sans, false), Bk = O.buf(M.negro), Br = O.buf(M.rojo), Bo = O.buf(M.vidO);
  const gS = (s, e) => { const p = FS.pt(s, e); return suelo(p[0], p[1]); }, alPie = (F, s, e) => { const p = F.pt(s, e === undefined ? 1.5 : e); return suelo(p[0], p[1]); };

  /* 1. el cuerpo bajo: muros de la planta hasta el antepecho (el frente va aparte) y su cubierta blanca */
  const VANOS = {}, tr = k => lado(FP[k], FP[(k + 1) % FP.length]), F24 = tr(24), F28 = tr(28), F29 = tr(29), F35 = tr(35), z24 = alPie(F24, F24.L - 3, 2.2) + .12, zPq = alPie(F28, 17) + .05, MUEL = [26, 31.2, 44];
  /* el suelo de cada vano, por encima del relieve que se mete debajo del edificio */
  const alto = (F, a, b, prof) => { let z = -1e9; for (let s = a; s <= b + .01; s += (b - a) / 3) for (let e = .4; e > -prof - .1; e -= .8) { const p = F.pt(s, e); z = Math.max(z, suelo(p[0], p[1])); } return z + .1; }, zD = MUEL.map(s => alto(F35, s - 2.1, s + 2.1, 5)), zG = alto(F24, 1, 4.2, 5), zC4 = alto(F28, 12.2, 18, 8), zC2 = alto(F29, .5, 6.1, 8);
  VANOS[19] = [[1.2, 10.8, Z3 + .02, ZR - 1.1]]; VANOS[24] = [[1, 4.2, zG, zG + 2.8], [6, 11.2, z24, z24 + 3.4]]; VANOS[28] = [[12.2, 18, zC4, zPq + 3.15]]; VANOS[29] = [[.5, 6.1, zC2, zPq + 3.15]]; VANOS[35] = MUEL.map((s, i) => [s - 2.1, s + 2.1, zD[i], alPie(F35, s) + 4.4]);
  /* Bi: lo de adentro de esos vanos (zaguanes, muelles, bocas del parqueadero, terraza), con luz propia */
  M.inte = new THREE.MeshBasicMaterial({ vertexColors: true, side: DS }); const Bi = O.buf(M.inte, false), CON = C('#8f8d88'), LUZ = [1.5, 1.45, 1.3];
  const zaguan = (F, v, prof, muro, piso) => { const [s0, s1, z0, z1] = v; cajL(Bi, F, s0, s1, -prof - .1, -prof, z0, z1, muro, 0); for (const [a, b] of [[s0 - .1, s0], [s1, s1 + .1]]) cajL(Bi, F, a, b, -prof, 0, z0, z1, muro, 0); plano(Bi, F, s0, s1, -prof, 0, z0 + .02, piso || CON); plano(Bi, F, s0, s1, -prof, 0, z1 - .01, C('#55534f')); for (let e = -1.6; e > -prof + .5; e -= 2.6) plano(Bi, F, (s0 + s1) / 2 - .8, (s0 + s1) / 2 + .8, e - .09, e + .09, z1 - .04, LUZ); };
  { const n = FP.length; for (let k = 0; k < n; k++) { if (k >= 10 && k <= 17) continue; const a = FP[k], b = FP[(k + 1) % n], F = lado(a, b), z0 = Math.min(suelo(a[0], a[1]), suelo(b[0], b[1])) - 1.5, claro = k === 9 || (k > 17 && k < 21), B = claro ? Bl : Bp, w = (s0, s1, u0, u1) => { if (s1 - s0 > .02 && u1 - u0 > .02) pano(B, F, s0, s1, 0, u0, u1, claro ? k === 9 ? GRC : BLA : ANT, claro ? 0 : 4.8); }; let s = 0;
      for (const v of VANOS[k] || []) { w(s, v[0], z0, ZP); w(v[0], v[1], z0, v[2]); w(v[0], v[1], v[3], ZP); s = v[1]; } w(s, F.L, z0, ZP); }
    O.tapa(FP.slice(0, 11).concat([FS.pt(-.2, -8), FS.pt(SE + .2, -8)], FP.slice(18)), null, ZR, M.techo, 6, cj, BLA); }

  /* 2. el frente a la avenida va en arboledafrente.js; el interior, en arboledadentro.js */
  const K = { O, M, A, D, cal, Bp, Bl, Bn, Bq, Bc, Ba, Bh, Bt, Bv, Bg, Bgv, Bs, Bm, Bw, Bj, Bz, Bk, Br, Bo, gS, alPie };
  frente(K);

  /* 3. calle 5. La esquina es una torre blanca lisa con una terraza techada en el tercer piso: cielo raso de madera y baranda de vidrio */
  { const F = tr(19), v = VANOS[19][0]; zaguan(F, v, 3.6, C('#b9b2a6'), C('#8b8378')); Bm.quad(P3(F, v[0], 0, v[3] - .05), P3(F, v[1], 0, v[3] - .05), P3(F, v[1], -3.6, v[3] - .05), P3(F, v[0], -3.6, v[3] - .05), [0, 0, 8, 0, 8, 3, 0, 3]); Bg.quad(P3(F, v[0], -.1, Z3), P3(F, v[1], -.1, Z3), P3(F, v[1], -.1, Z3 + 1.05), P3(F, v[0], -.1, Z3 + 1.05)); beam(O.parts, P3(F, v[0], -.1, Z3 + 1.07), P3(F, v[1], -.1, Z3 + 1.07), .05, .05, M.acero, false);
    for (const s of [2.8, 5.6, 8.6]) { mesa(Bi, F.pt(s, -1.6), Z3, s, C('#b9834f'), C('#33363a'), 4); gente(Bi, F.pt(s + .72, -1.6), Z3, Math.atan2(-F.d[1], -F.d[0]), (s * 5) | 0, true); } }
  /* la entrada oriental, al pie de la losa: puerta de garaje, zaguán de vidrio, faja clara volada con baranda, dos ventanas en el muro
     hundido y coronación antracita; al norte, el muro de listones con el rótulo, las bocas del parqueadero, la P y la esquina nervada */
  { const F0 = F24, FE = lado(FP[28], FP[30]), F4 = lado(FP[30], FP[31]), zg = z24, [vg, ve] = VANOS[24];
    zaguan(F0, vg, 6, CON); zaguan(F0, ve, 5, C('#d9d3c6'), C('#cfc8ba')); caj(Bk, F0, ve[0], ve[1], -.35, -.25, zg + 2.55, zg + 2.68, null, 2); for (const s of [ve[0] + .05, ve[0] + 1.5, ve[1] - 1.5, ve[1] - .05]) caj(Bk, F0, s - .04, s + .04, -.35, -.25, zg, ve[3], null, 0); for (const [a, b] of [[ve[0], ve[0] + 1.5], [ve[1] - 1.5, ve[1]]]) pano(Bg, F0, a, b, -.3, zg, zg + 2.6); pano(Bg, F0, ve[0], ve[1], -.3, zg + 2.6, ve[3]); pon(D, A, F0, 'marca', 8.6, zg + 1.9, -4.94, 4.4); gente(Bi, F0.pt(7.6, -2.6), zg, .3, 4); gente(Bi, F0.pt(9.4, -1.4), zg, 0, 7);
    caj(Bl, F0, .2, F0.L - .1, 0, 1.1, zg + 4.4, zg + 5.4, GRC, 2); for (const h of [.35, .7, 1.05]) beam(O.parts, P3(F0, .25, 1.02, zg + 5.4 + h), P3(F0, F0.L - .15, 1.02, zg + 5.4 + h), .04, .04, M.negro, false); for (let s = .25; s < F0.L; s += 1.9) box(O.parts, F0.pt(s, 1.02), zg + 5.4, .05, .05, 1.07, F0.d, M.negro, false);
    pano(Bl, F0, .2, F0.L - .1, .05, zg + 5.4, ZR - 1.6, GRM); for (const [a, b] of [[2.2, 7.4], [9.6, 15]]) { pano(Bo, F0, a, b, .1, zg + 6.6, zg + 9.4); for (let s = a; s <= b + .01; s += (b - a) / 4) caj(Bk, F0, s - .04, s + .04, .08, .16, zg + 6.6, zg + 9.4, null, 0); } caj(Bp, F0, 0, F0.L, 0, .9, ZR - 1.6, ZP + .1, ANT, 2, 4.8);
    { const z = Math.min(alPie(F0, 12.4, .8), alPie(F0, 17, .8)); caj(Bs, F0, 12, F0.L - .6, .05, 1.3, z - .6, z + .75, BEI, 0, 1.2); plano(Bi, F0, 12.1, F0.L - .7, .1, 1.2, z + .7, C('#4a3828')); for (const e of [.4, .85]) Bz.quad(P3(F0, 12.1, e, z + .7), P3(F0, F0.L - .7, e, z + .7), P3(F0, F0.L - .7, e, z + 1.9), P3(F0, 12.1, e, z + 1.9), [e, 0, e + 3.4, 0, e + 3.4, 1, e, 1]); }
    for (const k of [26, 27]) { const F = tr(k); pano(Bp, F, 0, F.L, .05, alPie(F, F.L / 2) + 5.8, ZP - .05, GRC, 4.8); }
    /* el muro de listones: nueve metros al final del tramo 27 y seis más en el 28, bajo un alero oscuro */
    { const F = tr(27), a = Math.max(.2, F.L - 8.8), z = alPie(F, F.L - 3) - .6; pano(Bw, F, a, F.L, .1, z, z + 6, null, 1.2); caj(Bk, F, a - .3, F.L + .05, 0, 1.5, z + 6, z + 6.3, null, 2); const g = lado(FP[28], FP[29]), zz = alPie(g, 3) - .6; pano(Bw, g, 0, 6, .1, zz, z + 6, null, 1.2); caj(Bk, g, -.05, 6.3, 0, 1.5, z + 6, z + 6.3, null, 2); pon(D, A, F, 'logo', a + 1.4, z + 3.2, .16, 1.9); pon(D, A, F, 'marca', a + 5.6, z + 3.7, .16, 6); }
    for (const [F, v] of [[F28, VANOS[28][0]], [F29, VANOS[29][0]]]) { zaguan(F, v, 8, CON, C('#6a6967')); caj(Bk, F, v[0] + .2, v[0] + .5, -1.5, -1.2, v[2], v[2] + 1.1, null, 1); beam(O.parts, P3(F, v[0] + .4, -1.35, v[2] + .95), P3(F, v[1] - .4, -1.35, v[2] + .95), .09, .05, M.rojo, false); }
    pon(D, A, FE, 'entrada', 18.6, zPq + 3.25, .4, 12.6); pon(D, A, FE, 'p', 11.35, alPie(FE, 11) + 3.2, .3, 1.2);
    for (const z of [1446.5, 1452, 1457.5]) pano(Bq, F4, F4.L - 9, F4.L - 2.5, .06, z, z + 2.4, GRM, 1.2);
    for (const k of [31, 32]) { const F = tr(k); pano(Bn, F, 0, F.L, .07, alPie(F, F.L / 2) + 3.2, ZP, GRC, 2.4); } }
  /* la rampa del costado, entre la esquina y la entrada: antepecho antracita y baranda negra de tres barras */
  for (const k of [19, 21]) { const F = lado(FP[k], FP[k + 1]), z0 = alPie(F, 1, 2.6), z1 = alPie(F, F.L - 1, 2.6); caj(Bp, F, 0, F.L, 0, 2.2, Math.min(z0, z1) - .6, Math.max(z0, z1) + .9, ANT, 1, 4.8);
    const zt = Math.max(z0, z1) + .9; for (const h of [.35, .7, 1.05]) beam(O.parts, P3(F, .1, 2.12, zt + h), P3(F, F.L - .1, 2.12, zt + h), .04, .04, M.negro, false); for (let u = .1; u < F.L; u += (F.L - .2) / Math.round(F.L / 2)) box(O.parts, F.pt(u, 2.12), zt, .05, .05, 1.07, F.d, M.negro, false); }

  /* 4. carrera 12 Bis: campo de lámina nervada, las cuatro franjas de persianas, muelles de carga y bocas del parqueadero */
  { const F = lado(FP[35], FP[0]), z0 = alPie(F, 28);
    pano(Bn, F, .15, 19.3, .08, z0 + 5.4, ZP, GRC, 2.4); for (const z of [1439.4, 1443, 1446.6, 1450.2]) pano(Bq, F, 21, F.L - 1.5, .08, z, z + 1.5, GRM, 1.2);
    pon(D, A, F, 'persiana', 49.2, alPie(F, 49.2) + .1, .1, 4.2);   { const q = (s, e) => { const p = F.pt(s, e); return [p[0], p[1], suelo(p[0], p[1]) + .09]; }; for (let s = 22; s < 52; s += 1.5) for (let e = 0; e < 7.4; e += 1.25) Bl.quad(q(s, e + 1.25), q(s + 1.5, e + 1.25), q(s + 1.5, e), q(s, e), [s / 3, -e / 3 - .42, s / 3 + .5, -e / 3 - .42, s / 3 + .5, -e / 3, s / 3, -e / 3], CON.map(v => v * 1.25)); }   /* la explanada de los muelles */
    VANOS[35].forEach((v, i) => { zaguan(F, v, 5, CON); const R = rnd(70 + i); for (let k = 0; k < 9; k++) { const s = v[0] + .3 + R() * 3, e = -4.6 + R() * 2; cajL(Bi, F, s, s + .5 + R() * .4, e, e + .6, v[2], v[2] + .4 + R() * 1.3, C(R() < .7 ? '#b08a5a' : '#5a7a9a')); } gente(Bi, F.pt(v[0] + 1.2, -2.5), v[2], i * 2, i + 3); for (const s of [v[0] - .25, v[1] + .25]) cyl(O.parts, F.pt(s, .8), alPie(F, s, .8) - .1, .09, .09, 1.05, M.rojo, 8); }); for (const s of [28.6, 46.6]) pon(D, A, F, 'carga', s, alPie(F, s) + 4.55, .12, 5.6);
    const Fn = lado(FP[33], FP[34]), zn = alPie(Fn, 8.5); for (const [a, b] of [[2, 7.6], [9.4, 15]]) pano(Bh, Fn, a, b, .06, zn - .3, zn + 3.2); pon(D, A, Fn, 'rojoP', 8.5, zn + 3.45, .09, 8); for (const z of [1440.6, 1444.2, 1447.8, 1451.4]) pano(Bq, Fn, 1.2, Fn.L - 1.2, .08, z, z + 1.5, GRM, 1.2); pon(D, A, Fn, 'p', 16.5, zn + 1.9, .09, 1.2);
    /* la caja de vidrio en voladizo de la esquina: cantos oscuros, tres caras de vidrio, vientre de lamas y dos ménsulas */
    const s0 = -1.4, s1 = 12.6, e0 = -7, e1 = 5, a = 1463.6, b = 1472.6; caj(Bk, Fn, s0, s1, e0, e1, a, a + .4, null, 2); caj(Bk, Fn, s0, s1, e0, e1, b - .4, b, null, 2);
    for (const [s, e] of [[s0 + .17, e0 + .17], [s0 + .17, e1 - .17], [s1 - .17, e0 + .17], [s1 - .17, e1 - .17]]) box(O.parts, Fn.pt(s, e), a, .34, .34, b - a, Fn.d, M.negro);
    const Fe = lado(Fn.pt(s0 + .12, e0), Fn.pt(s0 + .12, e1)), Fw = lado(Fn.pt(s1 - .12, e1), Fn.pt(s1 - .12, e0)), Fz = lado(Fn.pt(s1, e0 + .12), Fn.pt(s0, e0 + .12));
    pano(Bc, Fn, s0 + .2, s1 - .2, e1 - .12, a + .4, b - .4, null, 6, 8.2, a + .4); for (const Q of [Fe, Fw, Fz]) pano(Bc, Q, .2, Q.L - .2, 0, a + .4, b - .4, null, 6, 8.2, a + .4);
    Bn.quad(P3(Fn, s0, e0, a - .02), P3(Fn, s1, e0, a - .02), P3(Fn, s1, e1, a - .02), P3(Fn, s0, e1, a - .02), [0, 0, 0, 5, 5, 5, 5, 0], GRM); for (const s of [1, 11]) beam(O.parts, P3(Fn, s, 0, a - 3.6), P3(Fn, s, 4.6, a), .3, .3, M.negro); }

  /* 5. la caja alta: muros antracita, cubierta blanca con las hileras de paneles solares y los rótulos */
  { const K = CAJA_O; for (let k = 0; k < K.length; k++) { const F = lado(K[k], K[(k + 1) % K.length]); pano(Bp, F, 0, F.L, 0, k === 5 || k === 6 ? ZR : ZP, ZC + .9, ANT, 4.8); }
    O.tapa(K, null, ZC, M.techo, 6, cj, BLA); O.tapa(SOLAR, null, ZC + .18, O.T.sol, 8, caja(SOLAR));
    pon(D, A, lado(K[7], K[0]), 'fala', 37, ZC - 6.4, .08, 23); ponV(D, A, lado(FP[0], FP[1]), 'fala', 6.7, ZR - 2, .08, 15.5);
    const Fo = lado(FP[1], FP[2]); pon(D, A, Fo, 'logo', 3.6, ZC - 3.9, .08, 3.3); pon(D, A, Fo, 'marca', 11.4, ZC - 3.2, .08, 10.5); }

  /* 6. la losa de oficinas: caras largas de vidrio verde azulado, testero oriental enchapado con su ventana, testero occidental ciego */
  { const K = LOSA, zt = ZL + 1; for (let k = 0; k < 4; k++) { const F = lado(K[k], K[(k + 1) % 4]), zb = k === 1 || k === 3 ? ZP : ZR; if (k === 1) pano(Bp, F, 0, F.L, 0, zb, zt, GRC, 4.8); else pano(Bl, F, 0, F.L, 0, zb, zt, BLA);
      if (k === 0 || k === 2) pano(Ba, F, 1.6, F.L - 1.6, .07, ZR + 1.4, ZL - .4, null, 6, 6.8, ZR + 1.4);
      if (k === 1) { const a = ZL - 9.6, b = ZL - 2.8; pano(Ba, F, 9.2, 18.2, .06, a, b, null, 6, 6.8, a); for (const [s0, s1, z0, z1] of [[8.9, 18.5, a - .3, a], [8.9, 18.5, b, b + .3], [8.9, 9.2, a, b], [18.2, 18.5, a, b]]) caj(Bl, F, s0, s1, 0, .22, z0, z1, BLA, 2); } }
    O.tapa(K, null, ZL, M.techo, 6, cj, GRM); const Fs = lado(K[3], K[2]), z = ZL + .05; Bt.quad(P3(Fs, 17, 10.5, z), P3(Fs, 43, 10.5, z), P3(Fs, 43, 1.5, z), P3(Fs, 17, 1.5, z), null, FOSO);
    cyl(O.parts, Fs.pt(46, 6), ZL, 1.5, 1.5, 1.3, O.M.poste, 14); for (const [s, e, w] of [[8, 6, 3.4], [52, 14, 2.6], [60, 8, 3]]) box(O.parts, Fs.pt(s, e), ZL, w, 2, 1.5, Fs.d, O.M.hormigon); }

  /* 7. lo que hay en la cubierta baja: tres lucernarios verdes del atrio, el patio de máquinas con sus torres, cúpulas y paneles */
  { const u = FS.d; for (const [x, y] of [[4096, 2801], [4094, 2774], [4096, 2751]]) { const F = lado([x - u[0] * 4.2, y - u[1] * 4.2], [x + u[0] * 4.2, y + u[1] * 4.2]); caj(Bl, F, 0, 8.4, -3.45, 3.45, ZR, ZR + .45, BLA, 0); Bv.quad(P3(F, .1, 3.35, ZR + .47), P3(F, 8.3, 3.35, ZR + .47), P3(F, 8.3, -3.35, ZR + .47), P3(F, .1, -3.35, ZR + .47), [0, 0, 5, 0, 5, 4, 0, 4]); }
    caj(Bl, FS, 35.6, 60.4, -21.4, -9.1, ZR, ZR + .5, BLA, 0); Bv.quad(P3(FS, 35.7, -9.2, ZR + .52), P3(FS, 60.3, -9.2, ZR + .52), P3(FS, 60.3, -21.3, ZR + .52), P3(FS, 35.7, -21.3, ZR + .52), [0, 0, 14, 0, 14, 7, 0, 7]); for (let s = 36.9; s < 60; s += 2.45) caj(Bl, FS, s - .09, s + .09, -21.4, -9.1, ZR + .5, ZR + .72, BLA, 1); for (const e of [-13.2, -17.3]) caj(Bl, FS, 35.6, 60.4, e - .09, e + .09, ZR + .5, ZR + .7, BLA, 1);
    O.tapa(MEC, null, ZR + .05, M.techo, 6, cj, MAQ); const R = rnd(31); for (let k = 0; k < 9; k++) box(O.parts, [4062 + R() * 15, 2756 + R() * 30], ZR, 1.6 + R() * 2.4, 1.2 + R() * 1.6, .9 + R() * 1.3, u, k % 3 ? O.M.hormigon : O.M.poste);
    for (const p of [[4071, 2762], [4074.6, 2762.4], [4071.6, 2783], [4075.2, 2783.6]]) cyl(O.parts, p, ZR, 1.4, 1.25, 2.2, O.M.poste, 14);
    for (let i = 0; i < 6; i++) cyl(O.parts, [4089 + i * 4.4, 2825 - i * .5], ZR, 1.1, .4, .55, M.blan, 12, false);
    for (const Q of [[[4105.5, 2833.3], [4116.3, 2832.2], [4116.6, 2836.4], [4105.9, 2837.5]], [[4102, 2826.3], [4116.3, 2825], [4116.6, 2830.8], [4102.4, 2832]]]) O.tapa(Q, null, ZR + .2, O.T.sol, 8, caja(Q)); }

  /* 8. la entrada occidental, al final de la carrera 15 */
  { const F = lado(FP[8], FP[9]), zg = alPie(F, 15.4) + .15; caj(Bl, F, 11, 19.8, .05, 3, zg - 2.2, zg, REL, 1); pano(Bw, F, 10.4, 20.4, .06, zg - .8, zg + 6.6, null, 1.2);
    pon(D, A, F, 'puerta', 15.4, zg + .02, .1, 5.6); caj(Bk, F, 11.2, 19.6, .06, 2.4, zg + 3.3, zg + 3.55, null, 2); pon(D, A, F, 'marca', 15.4, zg + 4.6, .1, 7); }

  const g = O.fin(); G.scene.add(g); g.traverse(o => { if (o.material === M.deco) { o.userData.sinChoque = true; o.userData.lejos = 260; } });   /* muebles, matas y gente quieta no estorban */ ARBO.group = g; ARBO.tri = O.tri;
  const d = dentroArboleda(); g.add(d.g); ARBO.dentro = d.g; ARBO.tri += d.tri;
}
