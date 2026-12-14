/* Parque Arboleda Centro Comercial (avenida Circunvalar con calle 5, Pereira), cuerpo por cuerpo.
   La planta es la de OpenStreetMap (11 650 m²). El lote cae 18 m desde la avenida (1 450 m) hasta la carrera 12 Bis (1 433 m),
   así que el mismo edificio tiene tres pisos por el frente y más de diez por detrás. Tal como se ve en Street View (2024-2026)
   y en la foto aérea de Esri:
   · frente a la Circunvalar: dos alas con terraza de restaurantes sobre un zócalo de piedra, marquesinas de listones de madera,
     segundo piso de estuco gris claro con franja de vidrio y terrazas arriba (pérgola de vidrio verde al occidente, cielo raso
     rojo plegado y rótulo al oriente); en medio, la escalinata y el portal: marco antracita, tres pisos de vidrio y jardines
     verticales en las jambas;
   · calle 5: muro antracita, la rampa con su baranda negra, el balcón curvo de bandas blancas, la entrada oriental (un piso por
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

export const ARBO = { ready: false, tri: 0, ocultos: 0 };

/* la planta (antihoraria): 0-2 costado occidental de la caja alta, 8-9 muro de la calle 6, 11-17 frente a la avenida
   (12-16 es el retranqueo del portal), 19-33 calle 5, 33-35 saliente nororiental y 35-0 carrera 12 Bis */
const FP = [[4026.9, 2842.2], [4021.8, 2829.7], [4018.9, 2803.7], [4043.8, 2801.2], [4043.1, 2793.5], [4054.6, 2791.8], [4052.8, 2773.9], [4057.8, 2773.1], [4056.2, 2760.9], [4049.2, 2693.6], [4051.1, 2693.3], [4050.2, 2683.6],
  [4082.7, 2679.6], [4083.9, 2689.5], [4091.5, 2688.5], [4099.5, 2687.7], [4098.0, 2678.0], [4112.3, 2676.2], [4113.8, 2686.1], [4117.9, 2685.9], [4118.0, 2698.1], [4119.4, 2698.0], [4120.6, 2714.3], [4121.9, 2714.1],
  [4122.6, 2723.3], [4122.6, 2741.3], [4121.5, 2741.7], [4120.2, 2757.7], [4119.7, 2772.5], [4119.9, 2791.6], [4120.0, 2798.4], [4117.8, 2826.5], [4116.8, 2826.7], [4117.7, 2837.6], [4099.9, 2839.5], [4099.3, 2834.6]];
const CAJA_O = [FP[0], FP[1], FP[2], FP[3], FP[4], FP[5], [4075.5, 2791.7], [4080.2, 2836.6]];              /* la caja alta del cuerpo norte */
const LOSA = [[4052.2, 2722.5], [4122.3, 2714.2], [4122.6, 2741.5], [4054.9, 2748.7]];                       /* la losa de oficinas */
const SOLAR = [[4029.5, 2806.5], [4073.5, 2802], [4077, 2832.6], [4032.5, 2837.2]], MEC = [[4059, 2752], [4079, 2749.8], [4081.5, 2789.5], [4058.5, 2790]];
/* cotas: terraza de la avenida, pisos comerciales de 5,7 m, cubierta y antepecho; cubiertas de la caja alta y de la losa */
const ZT = 1452.6, HP = 5.7, Z2 = ZT + HP, Z3 = Z2 + HP, ZR = Z3 + HP, ZP = ZR + .9, ZC = 1485.2, ZL = 1492;
/* el frente: s a lo largo (de occidente a oriente), e > 0 hacia la avenida. SA-SB: el portal; SE: fin del ala oriental */
const FS = lado(FP[11], FP[17]), SA = 32.75, SB = 48.13, SE = 62.5;
/* colores de los paños (los vértices van en lineal: se convierten desde el tono que se ve) */
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const ANT = C('#34363a'), GRO = C('#585a5e'), GRM = C('#a3a5a7'), GRC = C('#d3d3ce'), BLA = C('#f2f2ed'), OXI = C('#9f988c'), BEI = C('#cbbca2'), PIE = C('#48484b'), REL = C('#8e8e8b'), MAQ = C('#54575a'), FOSO = C('#3b3c3f');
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
  /* el disco: aro azul, fondo blanco, copa roja de tres lóbulos y dos hojas verdes */
  A.add('logo', 3, 3, 56, d => { for (const [c, lit] of [[d.c, 0], [d.e, 1]]) { const s = d.sx, circ = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(d.X(x), d.Y(y), r * s, 0, 6.2832); c.fill(); }, hoja = (x, y, rot, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(d.X(x), d.Y(y), .62 * s, .3 * s, rot, 0, 6.2832); c.fill(); };
    circ(1.5, 1.5, 1.46, lit ? '#3a6fc4' : '#2b4f86'); circ(1.5, 1.5, 1.2, lit ? '#d8d8d2' : '#f4f4f0'); for (const [x, y, r] of [[1.5, 2.05, .42], [1.12, 1.82, .34], [1.88, 1.82, .34]]) circ(x, y, r, '#d8262c'); hoja(1.02, 1.05, .6, '#3a9a3c'); hoja(1.98, 1.05, -.6, '#74b82e'); } });
  A.add('marca', 9, 1.2, 44, d => letras(d, 'ParqueArboleda', 4.5, .26, .92, '#f4f4f2', PALO, '600'));
  A.add('fala', 24, 5.5, 20, d => letras(d, 'falabella', 12, 1.55, 4.3, '#f2f2ee', CURSIVA, 'italic 400'));
  A.add('hm', 3.8, 2, 48, d => letras(d, 'H&M', 1.9, .32, 1.7, '#d6121f', 'Georgia, "Times New Roman", serif', 'italic 700'));
  A.add('bbc', 3, .9, 64, d => letras(d, 'BBC', 1.5, .12, .82, '#f3ead8', PALO, '900')); A.add('coco', 8, .75, 48, d => letras(d, 'COCO BARRIL', 4, .12, .62, '#f3ead8'));
  A.add('crepes', 8.5, .7, 48, d => letras(d, 'CREPES & WAFFLES', 4.25, .12, .56, '#f3ead8')); A.add('arturo', 6, .6, 56, d => letras(d, 'ARTURO CALLE', 3, .1, .5, '#f6f6f2', PALO, '400'));
  A.add('panel', 3.4, 5, 48, d => { d.rr(0, 0, 3.4, 5, '#3b3e43'); letras(d, 'CINEMARK', 1.7, 3.7, .44, '#f4f4f0', PALO, '700', '#9a9a96'); letras(d, 'ARTURO CALLE', 1.7, 2.4, .3, '#f4f4f0', PALO, '400', '#9a9a96'); letras(d, 'PULL&BEAR', 1.7, 1.1, .38, '#f4f4f0', PALO, '700', '#9a9a96'); });
  A.add('entrada', 11.6, 1, 40, d => { d.rr(0, 0, 11.6, 1, '#1c4fa0'); for (const [t, x] of [['ENTRADA 4', 1.5], ['ENTRADA 3', 4.4], ['ENTRADA 2', 7.3], ['1 · SOLO MOTOS', 10.05]]) letras(d, t, x, .32, .42, '#f4f4f0', PALO, '700', '#77787a'); });
  A.add('p', 1.4, 1.8, 64, d => { d.rr(0, 0, 1.4, 1.8, '#17181a'); for (const [c, col] of [[d.c, '#1d57b8'], [d.e, '#16428c']]) { c.fillStyle = col; c.beginPath(); c.arc(d.X(.7), d.Y(1), .55 * d.sx, 0, 6.2832); c.fill(); } letras(d, 'P', .7, .68, .9, '#f6f6f2', PALO, '900', '#c8c8c4'); });
  A.add('carga', 6, .7, 48, d => { d.rr(0, 0, 6, .7, '#2b2d30'); letras(d, 'CARGA Y DESCARGA', 3, .2, .4, '#ecece8', PALO, '700', null); });
  A.add('rojoP', 8, .9, 48, d => { d.rr(0, 0, 8, .9, '#b3201f'); letras(d, 'PARQUEADERO', 4, .22, .52, '#f6f6f2', PALO, '700', '#8a8a86'); });
  A.add('soy', 8.4, 1.4, 48, d => { const cs = ['#e53a2f', '#f2a81d', '#2f9a5a', '#2f6fb8', '#8a3fa0', '#e86a1c']; 'SOY PEREIRA'.split('').forEach((ch, i) => { if (ch !== ' ') letras(d, ch, .62 + i * .715, .1, 1.3, cs[i % 6], PALO, '900', null); }); });
  A.add('puerta', 6, 3.2, 40, d => { d.rr(0, 0, 6, 3.2, '#1d2023'); for (let i = 0; i < 4; i++) { d.r(.12 + i * 1.47, .08, 1.35, 2.5, '#6f8f98'); d.luz(.12 + i * 1.47, .08, 1.35, 2.5, '#b89a6a'); } d.r(.12, 2.68, 5.76, .44, '#5d7d86'); d.luz(.12, 2.68, 5.76, .44, '#b89a6a'); });
  A.add('persiana', 4, 4.2, 32, d => { d.rr(0, 0, 4, 4.2, '#8c8f92'); for (let y = 0; y < 4.2; y += .14) d.r(0, y, 4, .035, '#6b6e71'); d.r(0, 0, .1, 4.2, '#4a4c4f'); d.r(3.9, 0, .1, 4.2, '#4a4c4f'); d.r(0, 4, 4, .2, '#4a4c4f'); });
  return A;
}

/* ───────── geometría ───────── */
const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
/* paño vertical sobre la línea e del marco (mira hacia fuera); la textura da una vuelta cada tu × tv metros, contando la altura desde zo */
function pano(B, F, s0, s1, e, z0, z1, col, tu, tv, zo) { const u = tu || 3, v = tv || u, o = zo || 0; B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / u, (z0 - o) / v, s1 / u, (z0 - o) / v, s1 / u, (z1 - o) / v, s0 / u, (z1 - o) / v], col); }
/* caja en el marco: de s0 a s1 a lo largo, de e0 a e1 hacia fuera y de z0 a z1. tapas: 0 ninguna, 1 la de arriba, 2 las dos */
function caj(B, F, s0, s1, e0, e1, z0, z1, col, tapas, t) {
  const k = t || 3, p = (s, e, z) => P3(F, s, e, z), uv = (a, b) => [0, 0, a / k, 0, a / k, b / k, 0, b / k], w = s1 - s0, d = e1 - e0, h = z1 - z0;
  B.quad(p(s0, e1, z0), p(s1, e1, z0), p(s1, e1, z1), p(s0, e1, z1), uv(w, h), col); B.quad(p(s1, e0, z0), p(s0, e0, z0), p(s0, e0, z1), p(s1, e0, z1), uv(w, h), col);
  B.quad(p(s1, e1, z0), p(s1, e0, z0), p(s1, e0, z1), p(s1, e1, z1), uv(d, h), col); B.quad(p(s0, e0, z0), p(s0, e1, z0), p(s0, e1, z1), p(s0, e0, z1), uv(d, h), col);
  if (tapas !== 0) B.quad(p(s0, e1, z1), p(s1, e1, z1), p(s1, e0, z1), p(s0, e0, z1), uv(w, d), col);
  if (tapas === 2) B.quad(p(s0, e0, z0), p(s1, e0, z0), p(s1, e1, z0), p(s0, e1, z0), uv(w, d), col);
}
/* escalera de n peldaños que sube hacia dentro (e decreciente) desde el pie (eP, zP) hasta zT */
function escalera(B, F, s0, s1, eP, zP, zT, n, hu, col) { const dz = (zT - zP) / n; for (let i = 0; i < n; i++) caj(B, F, s0, s1, eP - (i + 1) * hu, eP - i * hu, zP - 1.2, zP + (i + 1) * dz, col, 1); }
/* una calca centrada en sc sobre la línea e, apoyada en z0 (w: ancho, si no es el suyo); «ponV» la pone de pie, leída de abajo arriba */
function pon(B, A, F, k, sc, z0, e, w) { const m = A.m[k], a = w || m[0], h = m[1] * a / m[0]; B.quad(P3(F, sc - a / 2, e, z0), P3(F, sc + a / 2, e, z0), P3(F, sc + a / 2, e, z0 + h), P3(F, sc - a / 2, e, z0 + h), A.uv(k)); }
function ponV(B, A, F, k, sc, z0, e, alto) { const m = A.m[k], a = m[1] * alto / m[0], r = A.R[k]; B.quad(P3(F, sc - a / 2, e, z0), P3(F, sc + a / 2, e, z0), P3(F, sc + a / 2, e, z0 + alto), P3(F, sc - a / 2, e, z0 + alto), [r[0], r[3], r[0], r[1], r[2], r[1], r[2], r[3]]); }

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
  { const n = FP.length; for (let k = 0; k < n; k++) { if (k >= 10 && k <= 17) continue; const a = FP[k], b = FP[(k + 1) % n], F = lado(a, b), z0 = Math.min(suelo(a[0], a[1]), suelo(b[0], b[1])) - 1.5; if (k === 9 || k === 18 || k === 19) pano(Bl, F, 0, F.L, 0, z0, ZP, GRC); else pano(Bp, F, 0, F.L, 0, z0, ZP, ANT, 4.8); }
    O.tapa(FP.slice(0, 11).concat([FS.pt(-.2, -8), FS.pt(SE + .2, -8)], FP.slice(18)), null, ZR, M.techo, 6, cj, BLA); }

  /* 2. el frente a la avenida. Un ala: zócalo de piedra con la terraza, local acristalado bajo la marquesina de madera,
     cuerpo del segundo piso (que vuela sobre la terraza) y terraza del tercero con su fondo de vidrio */
  const ala = (s0, s1) => {
    const zb = Math.min(gS(s0, .5), gS(s1, .5), gS((s0 + s1) / 2, .5)) - 1;
    caj(Bs, FS, s0, s1, -4.6, 0, zb, ZT, OXI, 1, 1.2); caj(Bl, FS, s0, s1, -10, -4.5, ZT, Z2 - .3, GRC, 0); pano(Bc, FS, s0 + .3, s1 - .3, -4.44, ZT, ZT + 4.3, null, 6, 2 * HP, ZT);
    caj(Bm, FS, s0, s1, -4.5, .5, ZT + 4.3, Z2 - .3, null, 2, 1.2); caj(Bl, FS, s0, s1, -10, -2.5, Z2 - .3, Z3, GRC, 2); caj(Bl, FS, s0, s1, -10, -8, Z3, ZR, GRC, 0); pano(Bc, FS, s0 + .3, s1 - .3, -7.94, Z3, ZR - .7, null, 6, 2 * HP, ZT);
    for (const [e, z] of [[-.12, ZT], [-2.62, Z3]]) { pano(Bg, FS, s0 + .1, s1 - .1, e, z, z + 1.05); beam(O.parts, P3(FS, s0 + .1, e, z + 1.07), P3(FS, s1 - .1, e, z + 1.07), .05, .05, M.acero, false); }
    /* la jardinera del pie, con sus lenguas de suegra */
    { const za = gS(s0 + .6, 1), zc = gS(s1 - .6, 1), zj = Math.max(za, zc) + .5; caj(Bs, FS, s0 + .6, s1 - .6, 0, 1.15, Math.min(za, zc) - .8, zj, BEI, 1, 1.2); for (const e of [.35, .8]) Bz.quad(P3(FS, s0 + .7, e, zj - .05), P3(FS, s1 - .7, e, zj - .05), P3(FS, s1 - .7, e, zj + 1.3), P3(FS, s0 + .7, e, zj + 1.3), [0, 0, (s1 - s0) / 1.6, 0, (s1 - s0) / 1.6, 1, 0, 1]); }
  };
  ala(0, SA); ala(SB, SE);
  /* ala occidental: el cuerpo gris oscuro de la esquina con su aviso rojo, la franja de vidrio, las columnas en Y y la pérgola */
  caj(Bp, FS, -.15, 11.5, -10.1, -2.2, Z2 - .3, ZP, GRO, 1, 4.8); pon(D, A, FS, 'hm', 5.7, Z3 - 1.3, -2.14, 3.8); pano(Bc, FS, 13, SA - 1.4, -2.44, Z2 + 1.1, Z2 + 4.5, null, 6, 2 * HP, ZT);
  pon(D, A, FS, 'coco', 8.5, ZT + 4.47, .56, 7.4); pon(D, A, FS, 'bbc', 25.5, ZT + 4.42, .56, 2.9);
  for (const s of [3, 9.4, 15.8, 22.2, 28.6]) for (const sg of [-1, 1]) beam(O.parts, P3(FS, s, -.6, ZT), P3(FS, s + sg * 1.1, -.6, ZT + 4.3), .16, .16, M.blan);
  { const a = 12, b = SA - 1.3; for (let s = a + .2; s < b; s += 2.55) beam(O.parts, P3(FS, s, -8, ZR - .3), P3(FS, s, -2.4, ZR - .3), .16, .34, M.blan); beam(O.parts, P3(FS, a, -2.5, ZR - .3), P3(FS, b, -2.5, ZR - .3), .2, .4, M.blan);
    for (const s of [a + .2, (a + b) / 2, b - .2]) cyl(O.parts, FS.pt(s, -2.6), Z3, .1, .1, HP - .5, M.blan, 8); Bgv.quad(P3(FS, a, -2.4, ZR - .08), P3(FS, b, -2.4, ZR - .08), P3(FS, b, -8, ZR - .08), P3(FS, a, -8, ZR - .08)); }
  /* ala oriental: la crepería bajo su marquesina de columnas blancas en V, la franja del segundo piso y, arriba, el cielo raso rojo
     plegado con sus lámparas y la cenefa gris del rótulo */
  pano(Bc, FS, SB + 1.4, SE - .5, -2.44, Z2 + 1.1, Z2 + 4.5, null, 6, 2 * HP, ZT); pon(D, A, FS, 'arturo', (SB + SE) / 2, Z2 + 3.7, -2.4, 5.6); pon(D, A, FS, 'crepes', (SB + SE) / 2, ZT + 4.5, .56, 8.2);
  for (const s of [SB + 2.4, SB + 7.2, SB + 12]) for (const sg of [-1, 1]) beam(O.parts, P3(FS, s, -.6, ZT), P3(FS, s + sg * .9, -.6, ZT + 4.3), .14, .14, M.blan);
  for (let s = SB; s < SE - .1; s += 2.4) { const b = Math.min(SE, s + 2.4), m = (s + b) / 2; Br.quad(P3(FS, s, -8, ZR - .5), P3(FS, m, -8, ZR - 1.4), P3(FS, m, -2.3, ZR - 1.4), P3(FS, s, -2.3, ZR - .5)); Br.quad(P3(FS, m, -8, ZR - 1.4), P3(FS, b, -8, ZR - .5), P3(FS, b, -2.3, ZR - .5), P3(FS, m, -2.3, ZR - 1.4)); cyl(O.parts, FS.pt(m, -5), ZR - 2.5, .26, .26, .2, O.M.luz, 10, false); }
  Bv.quad(P3(FS, SB, -2.3, ZR - .2), P3(FS, SE + .1, -2.3, ZR - .2), P3(FS, SE + .1, -8, ZR - .2), P3(FS, SB, -8, ZR - .2), [0, 0, 3, 0, 3, 1.5, 0, 1.5]);   /* y encima, la cubierta de vidrio */
  caj(Bp, FS, SB, SE + .1, -2.3, -1.6, ZR - 1.3, ZP + .2, GRO, 1, 4.8); pon(D, A, FS, 'logo', SB + 2.1, ZR - 1.1, -1.55, 1.9); pon(D, A, FS, 'marca', SB + 8.3, ZR - .78, -1.55, 8.4);
  /* el portal: escalinata de piedra oscura con pasamanos, rellano, marco antracita, tres pisos de vidrio, jardines en las jambas */
  { const zp = gS((SA + SB) / 2, 1.2) + .14, n = Math.max(2, Math.round((ZT - zp) / .165)), hu = .31, eT = .5 - n * hu;
    escalera(Bl, FS, SA + .15, SB - .15, .5, zp, ZT, n, hu, PIE); caj(Bl, FS, SA, SB, -10, eT, zp - 1.5, ZT, REL, 1); pano(Bc, FS, SA + .05, SB - .05, -9.94, ZT, ZR - 1.7, null, 6, 2 * HP, ZT);
    caj(Bp, FS, SA - 1.1, SA + .05, -10, -1.7, ZT, ZR - 1.7, ANT, 0, 4.8); caj(Bp, FS, SB - .05, SB + 1.1, -10, -1.7, ZT, ZR - 1.7, ANT, 0, 4.8); caj(Bp, FS, SA - 1.1, SB + 1.1, -10, -1.7, ZR - 1.7, ZP + .3, ANT, 2, 4.8);
    Bm.quad(P3(FS, SA + .05, -1.7, ZR - 1.72), P3(FS, SB - .05, -1.7, ZR - 1.72), P3(FS, SB - .05, -9.9, ZR - 1.72), P3(FS, SA + .05, -9.9, ZR - 1.72), [0, 0, 12.8, 0, 12.8, 6.8, 0, 6.8]);   /* el cielo raso de madera del portal */
    const Ja = lado(FS.pt(SA + .05, -2), FS.pt(SA + .05, -9.9)), Jb = lado(FS.pt(SB - .05, -9.9), FS.pt(SB - .05, -2)); for (const J of [Ja, Jb]) pano(Bj, J, 0, J.L, .05, ZT + .3, ZT + 11.5);
    caj(Bk, FS, SA + 1.2, SB - 1.2, -9.9, -7.9, ZT + 3.3, ZT + 3.55, null, 2); pon(D, A, FS, 'puerta', (SA + SB) / 2, ZT + .02, -9.88, 6.4); pon(D, A, FS, 'logo', SA + 2.6, ZT + 5.6, -9.86, 2.7);
    for (const s of [SA + .3, SA + 5.3, SB - 5.3, SB - .3]) { beam(O.parts, P3(FS, s, .5, zp + .95), P3(FS, s, eT, ZT + .95), .05, .05, M.acero, false); cyl(O.parts, FS.pt(s, .45), zp, .025, .025, .95, M.acero, 6, false); cyl(O.parts, FS.pt(s, eT), ZT, .025, .025, .95, M.acero, 6, false); } }
  /* escaleras de las dos esquinas, el tablero de avisos del testero y las letras de colores de la plazoleta */
  for (const [s, sg] of [[SE, 1], [0, -1]]) { const q = FS.pt(s + sg * 3, -2.2), zp = suelo(q[0], q[1]) + .12, n = Math.max(1, Math.round((ZT - zp) / .165)), F = sg > 0 ? lado(FS.pt(s, -.2), FS.pt(s, -4.4)) : lado(FS.pt(s, -4.4), FS.pt(s, -.2)); escalera(Bl, F, 0, 4.2, n * .3, zp, ZT, n, .3, BEI); }
  { const F = lado(FP[18], FP[19]); pon(D, A, F, 'panel', F.L / 2, ZT + 1.2, .06, 3.3); const z = gS(68.4, 1.2); caj(Bl, FS, 64.1, 72.7, .9, 1.5, z - .8, z + .35, GRM, 1); pon(D, A, FS, 'soy', 68.4, z + .35, 1.2, 8.2); }

  /* 3. calle 5. El balcón curvo de bandas blancas con vidrio oscuro entre ellas */
  { const F = lado(FP[21], FP[22]), N = 12, arc = k => { const t = k / N; return [1 + 13 * t, 2.7 * Math.pow(Math.sin(Math.PI * t), .6)]; }, Zs = [Z2 - .4, Z3 - .4, ZR - .4];
    Zs.forEach((z, j) => { for (let k = 0; k < N; k++) { const a = arc(k), b = arc(k + 1); Bl.quad(P3(F, a[0], a[1], z), P3(F, b[0], b[1], z), P3(F, b[0], b[1], z + 1.2), P3(F, a[0], a[1], z + 1.2), null, BLA);
      for (const zz of [z, z + 1.2]) Bl.quad(P3(F, a[0], 0, zz), P3(F, a[0], a[1], zz), P3(F, b[0], b[1], zz), P3(F, b[0], 0, zz), null, BLA);
      if (j < 2) Bo.quad(P3(F, a[0], a[1] * .93, z + 1.2), P3(F, b[0], b[1] * .93, z + 1.2), P3(F, b[0], b[1] * .93, Zs[j + 1]), P3(F, a[0], a[1] * .93, Zs[j + 1])); } }); }
  /* la entrada oriental, en el quiebro del muro al pie de la losa: un vano oscuro con sus puertas de vidrio bajo una marquesina;
     al norte, cuerpo gris claro sobre un piso antracita; después, las dos bocas del parqueadero con su aviso azul, el panel de
     listones y la P; y en el cuerpo nororiental, tres rejillas y la esquina de lámina nervada */
  { const F0 = lado(FP[24], FP[25]), FE = lado(FP[28], FP[30]), F4 = lado(FP[30], FP[31]), zg = alPie(F0, F0.L - 3, 2.2) + .12;
    pano(Bh, F0, F0.L - 6.4, F0.L - .2, .05, zg, zg + 3.6); pon(D, A, F0, 'puerta', F0.L - 3.3, zg + .02, .09, 5.6); caj(Bk, F0, F0.L - 6.8, F0.L, .05, 1.6, zg + 3.6, zg + 3.85, null, 2); pon(D, A, F0, 'logo', F0.L - 8.2, zg + 1.7, .09, 1.2); pon(D, A, F0, 'marca', F0.L - 12.3, zg + 1.95, .09, 6);
    for (const k of [26, 27]) { const F = lado(FP[k], FP[k + 1]); pano(Bp, F, 0, F.L, .05, alPie(F, F.L / 2) + 4.6, ZP - .05, GRC, 4.8); }
    const zp = alPie(FE, 18.5) + .05; for (const [a, b] of [[12.2, 18], [18.8, 24.9]]) pano(Bh, FE, a, b, .12, zp - .4, zp + 3.1);
    pon(D, A, FE, 'entrada', 18.55, zp + 3.2, .15, 12.6); pano(Bw, FE, 7.6, 11.2, .12, alPie(FE, 9.4) - .5, alPie(FE, 9.4) + 5.2, null, 1.2); pon(D, A, FE, 'p', 11.35, alPie(FE, 11) + 3.2, .3, 1.2);
    for (const z of [1446.5, 1452, 1457.5]) pano(Bq, F4, F4.L - 9, F4.L - 2.5, .06, z, z + 2.4, GRM, 1.2);
    for (const k of [31, 32]) { const F = lado(FP[k], FP[k + 1]); pano(Bn, F, 0, F.L, .07, alPie(F, F.L / 2) + 3.2, ZP, GRC, 2.4); } }
  /* la rampa del costado, entre la esquina y la entrada: antepecho antracita y baranda negra de tres barras */
  for (const k of [19, 21]) { const F = lado(FP[k], FP[k + 1]), z0 = alPie(F, 1, 2.6), z1 = alPie(F, F.L - 1, 2.6); caj(Bp, F, 0, F.L, 0, 2.2, Math.min(z0, z1) - .6, Math.max(z0, z1) + .9, ANT, 1, 4.8);
    const zt = Math.max(z0, z1) + .9; for (const h of [.35, .7, 1.05]) beam(O.parts, P3(F, .1, 2.12, zt + h), P3(F, F.L - .1, 2.12, zt + h), .04, .04, M.negro, false); for (let u = .1; u < F.L; u += (F.L - .2) / Math.round(F.L / 2)) box(O.parts, F.pt(u, 2.12), zt, .05, .05, 1.07, F.d, M.negro, false); }

  /* 4. carrera 12 Bis: campo de lámina nervada, las cuatro franjas de persianas, muelles de carga y bocas del parqueadero */
  { const F = lado(FP[35], FP[0]), z0 = alPie(F, 28);
    pano(Bn, F, .15, 19.3, .08, z0 + 5.4, ZP, GRC, 2.4); for (const z of [1439.4, 1443, 1446.6, 1450.2]) pano(Bq, F, 21, F.L - 1.5, .08, z, z + 1.5, GRM, 1.2);
    for (const s of [26, 49.2]) pon(D, A, F, 'persiana', s, alPie(F, s) + .1, .1, 4.2); for (const s of [31.2, 44]) pano(Bh, F, s - 2.1, s + 2.1, .1, alPie(F, s) + .1, alPie(F, s) + 4.3); for (const s of [28.6, 46.6]) pon(D, A, F, 'carga', s, alPie(F, s) + 4.55, .12, 5.6);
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
    O.tapa(MEC, null, ZR + .05, M.techo, 6, cj, MAQ); const R = rnd(31); for (let k = 0; k < 9; k++) box(O.parts, [4062 + R() * 15, 2756 + R() * 30], ZR, 1.6 + R() * 2.4, 1.2 + R() * 1.6, .9 + R() * 1.3, u, k % 3 ? O.M.hormigon : O.M.poste);
    for (const p of [[4071, 2762], [4074.6, 2762.4], [4071.6, 2783], [4075.2, 2783.6]]) cyl(O.parts, p, ZR, 1.4, 1.25, 2.2, O.M.poste, 14);
    for (let i = 0; i < 6; i++) cyl(O.parts, [4089 + i * 4.4, 2825 - i * .5], ZR, 1.1, .4, .55, M.blan, 12, false);
    for (const Q of [[[4105.5, 2833.3], [4116.3, 2832.2], [4116.6, 2836.4], [4105.9, 2837.5]], [[4102, 2826.3], [4116.3, 2825], [4116.6, 2830.8], [4102.4, 2832]]]) O.tapa(Q, null, ZR + .2, O.T.sol, 8, caja(Q)); }

  /* 8. la entrada occidental, al final de la carrera 15 */
  { const F = lado(FP[8], FP[9]), zg = alPie(F, 15.4) + .15; caj(Bl, F, 11, 19.8, .05, 3, zg - 2.2, zg, REL, 1); pano(Bw, F, 10.4, 20.4, .06, zg - .8, zg + 6.6, null, 1.2);
    pon(D, A, F, 'puerta', 15.4, zg + .02, .1, 5.6); caj(Bk, F, 11.2, 19.6, .06, 2.4, zg + 3.3, zg + 3.55, null, 2); pon(D, A, F, 'marca', 15.4, zg + 4.6, .1, 7); }

  const g = O.fin(); G.scene.add(g); ARBO.group = g; ARBO.tri = O.tri;
}
