/* ───────── Estadio Hernán Ramírez Villegas (Pereira): el estadio ─────────
   Lo llama estadio.js, que pone el suelo y el entorno de la Villa Olímpica. Todo va en polares alrededor del centro del
   estadio (el de los anillos de cubierta del IGAC) y en alturas sobre la cancha (1.279,2 m, la cota de la pista en el IGAC).

   Medido (cartografía 1:1.000 del IGAC, capa Construccion_R; foto aérea y fotos para comprobar):
   · planta: los costados oriental y occidental son arcos de 103,5 m de radio con centro en la cancha; las cabeceras, arcos
     de 77 m con centro 47 m al norte y al sur, que salen hasta 124 m;
   · cubiertas: las dos grandes (oriental y occidental) arrancan a 19,0 m en el borde de atrás y suben hacia la cancha hasta
     30,5 m en el centro del alero, que es un arco de 154 m de radio a 62,6 m del centro; las de las cabeceras son medias
     lunas que caen hacia fuera, de 18,5 a 14,7 m; los dos cuerpos de rampas del lado oriental, a 11 m;
   · pista atlética azul de ocho carriles y cancha de 105 × 68 m, con el eje de sur a norte.
   Estimado: el perfil de las graderías (un anillo bajo de 13 filas que rodea la pista y, en oriental y occidental, la bandeja
   alta que se va quedando sin filas hacia los extremos), sus colores, la fachada (zócalo de bloque, rejas blancas, viga de
   coronación y, arriba, pórticos con quiebrasoles en tonos teja, naranja y rojo), el número y sitio de las 30 puertas, las
   cabinas, los palcos, el túnel, los banquillos y los reflectores. El nombre va en letra de palo azul, sin escudos. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { Buf, box, cyl, beam } from './victoria.js';
import { rnd } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { mergeStatic } from './merge.js';
import { ESTD as D } from './estadiodata.js';

export const C = D.centro, Z0 = 1279.2;
const RAD = Math.PI / 180, PI = Math.PI;
const lin = v => Math.pow(clamp(v, 0, 1), 2.2), hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const grados = t => ((t / RAD) % 360 + 360) % 360;

/* ── planta ── */
const RT = 103.5, RF = 100.2, CN = 47.2, RN = 77;            /* borde de cubierta y fachada de los costados; arcos de las cabeceras */
const rNS = t => CN * Math.abs(Math.sin(t)) + Math.sqrt(RN * RN - CN * CN * Math.cos(t) * Math.cos(t));
const enLuna = t => { const g = grados(t); return (g >= 50 && g <= 127) || (g >= 230 && g <= 307); };          /* medias lunas de norte y sur */
const enAlto = t => { const g = grados(t); return g <= 40 || g >= 320 || (g >= 129 && g <= 231); };            /* fachada alta: oriental y occidental */
const enLobulo = t => { const g = grados(t); return (g >= 38 && g <= 51) || (g >= 306 && g <= 322); };         /* cuerpos de rampas */
/* línea del muro de fachada */
const rMuro = t => { if (!enLuna(t)) return RF; const g = grados(t), g0 = g < 180 ? 50 : 230, g1 = g < 180 ? 127 : 307; return lerp(RF + 1, rNS(t) - 2.2, smooth(0, 8, Math.min(g - g0, g1 - g))); };
/* borde exterior de lo construido (cubierta), con un margen m (número, o función del ángulo en grados): para explanar el suelo */
export function contorno(m) { const P = [], mf = typeof m === 'function' ? m : () => m; for (let g = 0; g < 360; g += 3) { const t = g * RAD; let r = RT; if (enLuna(t)) r = Math.max(r, rNS(t)); if (enLobulo(t)) r = Math.max(r, 117); r += mf(g); P.push([C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)]); } return P; }
const pol = (t, r, h) => [C[0] + r * Math.cos(t), C[1] + r * Math.sin(t), Z0 + h];

/* ── el óvalo de las graderías: cuatro arcos tangentes (costados de 200 m de radio, cabeceras de 56 m) ── */
const OA = 61, OB = 92.5, ORS = 200, OCS = ORS - OA, OCE = (OCS * OCS - (ORS - OB) * (ORS - OB)) / (2 * (ORS - OB)), ORE = OB - OCE, PHI0 = Math.atan2(OCE, OCS);
export function oval(f, d, h) {
  let a = Math.atan2(Math.sin(f), Math.cos(f)), x, y;
  if (Math.abs(a) <= PHI0 + 1e-9) { x = -OCS + (ORS + d) * Math.cos(a); y = (ORS + d) * Math.sin(a); }
  else if (Math.abs(a) >= PI - PHI0 - 1e-9) { x = OCS + (ORS + d) * Math.cos(a); y = (ORS + d) * Math.sin(a); }
  else { const s = a > 0 ? 1 : -1; x = (ORE + d) * Math.cos(a); y = s * OCE + (ORE + d) * Math.sin(a); }
  return [C[0] + x, C[1] + y, Z0 + (h || 0)];
}
const radioOval = f => { const a = Math.atan2(Math.sin(f), Math.cos(f)); return Math.abs(a) <= PHI0 || Math.abs(a) >= PI - PHI0 ? ORS : ORE; };
const rC = p => Math.hypot(p[0] - C[0], p[1] - C[1]);
/* graderías: filas, huellas y contrahuellas */
export const T1 = .82, R1 = .38, N1 = 13, H0 = 1.8;
const D1 = N1 * T1, H1 = H0 + N1 * R1, PAS = 2.6, D2 = D1 + PAS, H2 = H1 + 2.5, T2 = .81, R2 = .30, N2 = 22, RB = 95.5;

/* ── alero de las cubiertas grandes: a = ángulo desde el centro de la tribuna ── */
const AL = 67.5 * RAD, rAlero = a => -91.4 * Math.cos(a) + Math.sqrt(154 * 154 - 91.4 * 91.4 * Math.sin(a) * Math.sin(a)), hAlero = a => 30.5 - 4.8 * Math.pow(Math.abs(a) / (64 * RAD), 1.6);
const hAro = t => 19 - .5 * smooth(40, 62, Math.abs(Math.asin(Math.abs(Math.sin(t)))) / RAD);       /* el anillo de 103,5 m */

/* ── pista: dos rectas de 84,39 m y curvas de 36,5 m de radio; ocho carriles de 1,22 m ── */
const PR = 36.5, PL = 42.195, PW = 9.76;
function pistaPt(s, o) {   /* s: vuelta de 0 a 1 desde el extremo sur de la recta oriental, en sentido antihorario; o: metros hacia fuera */
  const r = PR + o, La = 2 * PL, Lc = PI * PR, T = 2 * La + 2 * Lc; let u = ((s % 1) + 1) % 1 * T;
  if (u < La) return [C[0] + r, C[1] - PL + u];
  u -= La; if (u < Lc) { const a = u / PR; return [C[0] + r * Math.cos(a), C[1] + PL + r * Math.sin(a)]; }
  u -= Lc; if (u < La) return [C[0] - r, C[1] + PL - u];
  u -= La; const a = PI + u / PR; return [C[0] + r * Math.cos(a), C[1] - PL + r * Math.sin(a)];
}

const AZUL = hex(0x24509e), CARBON = hex(0x2a2d33), AMAR = hex(0xe3b315), HORM = hex(0xb9b6ad), HORM2 = hex(0x9c9a92), BLANCO = hex(0xecece8), ACERO = hex(0xf2f2ee), TEJA = hex(0xa9552f), NARANJA = hex(0xd8782a), ROJO = hex(0xb3312a), GRAVA = hex(0x9a968c), AZP = hex(0x2f62b4);

function texturas() {
  const R = rnd(7717), rep = (t, a) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = a || 8; return t; }, ruido = (c, w, h, n, cols, s) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (s || 3), 1 + R() * (s || 3)); } };
  const T = {};
  T.liso = rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); ruido(c, w, h, 1500, ['rgba(0,0,0,.05)', 'rgba(0,0,0,.03)', 'rgba(255,255,255,.2)']); }));
  T.grada = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#c9c6bd'; c.fillRect(0, 0, w, h); ruido(c, w, h, 5000, ['rgba(60,60,55,.10)', 'rgba(255,255,250,.10)', 'rgba(90,85,75,.08)'], 4); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, 0, 2, h); c.fillStyle = 'rgba(0,0,0,.10)'; c.fillRect(0, h - 14, w, 14); }));
  /* cuatro sillas por vuelta (2 m): espaldar arriba, asiento abajo */
  T.silla = rep(tex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); for (let k = 0; k < 4; k++) { const x = k * 64 + 7; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, 6, 50, 56, 9); c.fill(); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + 5, 50, 40, 8); c.fillStyle = '#e4e4e4'; c.beginPath(); c.roundRect(x + 1, 70, 48, 52, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x + 1, 70, 48, 7); } }));
  /* el campo: bandas de corte, y las medias lunas de detrás de los arcos en material de pista */
  T.cesped = tex(512, 1024, (c, w, h) => { const sx = w / (2 * PR), sy = h / (2 * (PL + PR)); c.fillStyle = '#4f8f3c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 30; k++) { c.fillStyle = k & 1 ? 'rgba(170,210,110,.20)' : 'rgba(20,70,20,.14)'; c.fillRect(0, h / 2 + (k - 15) * 5.5 * sy, w, 5.5 * sy); }
    ruido(c, w, h, 22000, ['rgba(20,60,20,.10)', 'rgba(190,220,120,.08)'], 3);
    for (const s of [0, 1]) { c.save(); c.beginPath(); c.rect(0, s ? 0 : h - (PL + PR - 57.5) * sy, w, (PL + PR - 57.5) * sy); c.clip(); c.fillStyle = '#2c5aa6'; c.fillRect(0, 0, w, h); ruido(c, w, h, 9000, ['rgba(255,255,255,.07)', 'rgba(0,0,30,.10)'], 3);
      c.fillStyle = 'rgba(150,152,150,.85)'; c.fillRect(w / 2 - 9 * sx, s ? 6 * sy : h - 16 * sy, 18 * sx, 10 * sy); c.restore(); } });
  T.cesped.anisotropy = 16;
  T.pista = rep(tex(256, 64, (c, w, h) => { c.fillStyle = '#2f62b4'; c.fillRect(0, 0, w, h); ruido(c, w, h, 2500, ['rgba(255,255,255,.06)', 'rgba(0,0,40,.10)']); c.fillStyle = 'rgba(244,244,240,.95)'; for (let k = 0; k <= 8; k++) c.fillRect(Math.min(w - 3, Math.round(k * (w - 3) / 8)), 0, 3, h); }), 16);
  T.bloque = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8f8d87'; c.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const v = 128 + ((R() * 34) | 0); c.fillStyle = 'rgb(' + v + ',' + (v - 2) + ',' + (v - 8) + ')'; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } ruido(c, w, h, 5000, ['rgba(30,30,28,.16)', 'rgba(230,230,220,.10)'], 2); }));
  T.reja = rep(tex(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f1f1ed'; for (let k = 0; k < 4; k++) c.fillRect(k * 16 + 5, 0, 5, h); c.fillRect(0, 4, w, 8); c.fillRect(0, h - 12, w, 8); }));
  T.baranda = rep(tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, 7); c.fillRect(0, 30, w, 4); c.fillRect(29, 0, 6, h); c.fillRect(0, h - 4, w, 4); }));
  T.lama = rep(tex(32, 64, (c, w, h) => { for (let k = 0; k < 4; k++) { const g = c.createLinearGradient(0, k * 16, 0, k * 16 + 16); g.addColorStop(0, '#fff'); g.addColorStop(.7, '#d8d8d8'); g.addColorStop(.72, '#5a5a5a'); g.addColorStop(1, '#6a6a6a'); c.fillStyle = g; c.fillRect(0, k * 16, w, 16); } c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, 1, h); }));
  T.cel = rep(tex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#f3f3ef'; c.lineCap = 'round'; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 7); c.lineTo(w, 7); c.moveTo(0, h - 7); c.lineTo(w, h - 7); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(0, h - 7); c.lineTo(w / 2, 7); c.lineTo(w, h - 7); c.moveTo(w / 2, 7); c.lineTo(w / 2, h - 7); c.moveTo(1, 7); c.lineTo(1, h - 7); c.stroke(); }));
  T.cruz = rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#f3f3ef'; c.lineWidth = 7; c.beginPath(); c.moveTo(3, 3); c.lineTo(w - 3, h - 3); c.moveTo(w - 3, 3); c.lineTo(3, h - 3); c.stroke(); c.fillStyle = '#f3f3ef'; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5); }));
  T.techo = rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f0f0ec'; c.fillRect(0, 0, w, h); ruido(c, w, h, 900, ['rgba(0,0,0,.03)', 'rgba(255,255,255,.3)']); c.fillStyle = 'rgba(120,124,128,.30)'; c.fillRect(0, 0, 3, h); c.fillStyle = 'rgba(120,124,128,.12)'; c.fillRect(64, 0, 2, h); c.fillRect(0, 0, w, 2); }));
  T.vidrio = rep(tex(128, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#31475a'); g.addColorStop(1, '#22313f'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(14, 8, 30, h - 16); c.fillStyle = '#e6e6e2'; c.fillRect(0, 0, 5, h); c.fillRect(0, 0, w, 5); c.fillRect(0, h - 3, w, 3); }));
  T.vidrioL = rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9b98a'; c.fillRect(8, 8, w - 11, h - 14); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(8, 8, w - 11, 22); }));
  T.red = rep(tex(32, 32, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2; c.strokeRect(0, 0, w, h); }));
  T.foco = tex(128, 64, (c, w, h) => { c.fillStyle = '#2a2c30'; c.fillRect(0, 0, w, h); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { c.fillStyle = '#f6f8ff'; c.beginPath(); c.arc(16 + i * 32, 16 + j * 32, 11, 0, 7); c.fill(); } });
  T.focoL = tex(128, 64, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const g = c.createRadialGradient(16 + i * 32, 16 + j * 32, 2, 16 + i * 32, 16 + j * 32, 15); g.addColorStop(0, '#fff'); g.addColorStop(.6, '#dfe8ff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(i * 32, j * 32, 32, 32); } });
  T.rampa = rep(tex(64, 128, (c, w, h) => { c.fillStyle = '#b4b1a8'; c.fillRect(0, 0, w, h); ruido(c, w, h, 900, ['rgba(40,40,36,.10)', 'rgba(250,250,240,.10)']); c.fillStyle = '#23262a'; c.fillRect(0, 34, w, 44); c.fillStyle = '#e9e9e5'; c.fillRect(0, 74, w, 4); c.fillRect(30, 34, 4, 44); }));
  return T;
}

function materiales(T) {
  const DS = THREE.DoubleSide, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), M = {}, noche = [];
  const luz = (m, n) => { m.userData.night = n; noche.push(m); return m; };
  M.liso = std({ map: T.liso, vertexColors: true, side: DS });
  M.suelo = std({ map: T.liso, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  M.suelo2 = std({ map: T.liso, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5 });
  M.valla = luz(std({ map: T.liso, vertexColors: true, side: DS, emissive: 0xffffff, emissiveMap: T.liso, emissiveIntensity: 0 }), .07);
  M.raya = luz(std({ color: 0xf6f6f2, emissive: 0xffffff, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }), .5);
  M.grada = luz(std({ map: T.grada, vertexColors: true, side: DS, emissive: 0xfff4dc, emissiveMap: T.grada, emissiveIntensity: 0 }), .22);
  M.silla = std({ map: T.silla, vertexColors: true, side: DS, alphaTest: .5, roughness: .55 });
  M.cesped = luz(std({ map: T.cesped, emissive: 0xffffff, emissiveMap: T.cesped, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), .6);
  M.pista = luz(std({ map: T.pista, roughness: .8, emissive: 0xffffff, emissiveMap: T.pista, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), .5);
  M.bloque = std({ map: T.bloque, side: DS });
  M.reja = std({ map: T.reja, side: DS, alphaTest: .5, roughness: .6 });
  M.baranda = std({ map: T.baranda, side: DS, alphaTest: .5, roughness: .6 });
  M.lama = std({ map: T.lama, vertexColors: true, side: DS, roughness: .6, metalness: .15 });
  M.cel = std({ map: T.cel, side: DS, alphaTest: .5, roughness: .6 });
  M.cruz = std({ map: T.cruz, side: DS, alphaTest: .5, roughness: .6 });
  M.techo = std({ map: T.techo, side: DS, roughness: .6, metalness: .1 });
  M.techoB = luz(std({ map: T.techo, color: 0xd9dbdc, roughness: .8, emissive: 0xfff6e4, emissiveMap: T.techo, emissiveIntensity: 0 }), .42);
  M.vidrio = luz(std({ map: T.vidrio, side: DS, roughness: .2, metalness: .3, emissive: 0xffe2a8, emissiveMap: T.vidrioL, emissiveIntensity: 0 }), .7);
  M.red = std({ map: T.red, side: DS, alphaTest: .4, transparent: false });
  M.foco = luz(std({ map: T.foco, side: DS, roughness: .4, emissive: 0xffffff, emissiveMap: T.focoL, emissiveIntensity: 0 }), 2.2);
  M.rampa = std({ map: T.rampa, side: DS });
  M.oscuro = std({ color: 0x15171a, side: DS });
  M.acero = std({ color: 0xf0f0ec, roughness: .55, metalness: .2 });
  M.horm = std({ color: 0xb4b1a8 });
  M.negro = std({ color: 0x1d1f22, roughness: .6 });
  M.policarb = std({ color: 0xcfe0ea, transparent: true, opacity: .55, roughness: .2, side: DS });
  M.noche = noche; return M;
}

/* letreros: el nombre, las tribunas, las puertas, los locales y el marcador */
function calcas() {
  const A = new Lienzo(2048, 1024), Q = 36;
  A.add('nombre', 58, 2.8, 34, P => { P.texto('ESTADIO  HERNÁN  RAMÍREZ  VILLEGAS', 29, .5, 2.05, '#1f4fa3', '700', PALO); });
  A.add('museo', 15, 1.5, 40, P => { P.rr(0, 0, 15, 1.5, '#f2f2ee'); P.texto('MUSEO DEL DEPORTE', 7.5, .38, .95, '#1f4fa3', '700', PALO); });
  const loc = [['TIENDA', '#c9302c'], ['CAFETERÍA', '#2b6a3f'], ['TAQUILLA', '#1f4fa3'], ['DEPORTES', '#d17a1c'], ['INFORMACIÓN', '#3a3f46']];
  loc.forEach((l, k) => A.add('loc' + k, 6.4, .9, 40, P => { P.rr(0, 0, 6.4, .9, l[1]); P.luz(0, 0, 6.4, .9, l[1]); P.texto(l[0], 3.2, .22, .52, '#ffffff', '700', PALO); P.e.fillStyle = '#fff'; P.e.textAlign = 'center'; P.e.font = '700 ' + Math.round(.52 * P.sy) + 'px ' + PALO; P.e.fillText(l[0], P.X(3.2), P.Y(.22)); }));
  for (const [k, n] of [['tO', 'ORIENTAL'], ['tW', 'OCCIDENTAL'], ['tN', 'NORTE'], ['tS', 'SUR']]) A.add(k, 9, 1.1, 36, P => { P.rr(0, 0, 9, 1.1, '#1f4fa3'); P.texto('TRIBUNA ' + n, 4.5, .3, .6, '#ffffff', '700', PALO); });
  for (let k = 1; k <= 32; k++) A.add('p' + k, 1.7, .75, 48, P => { P.rr(0, 0, 1.7, .75, '#1f4fa3'); P.texto('PUERTA ' + k, .85, .22, .34, '#ffffff', '700', PALO); });
  A.add('marcador', 11, 5.5, 30, P => { P.rr(0, 0, 11, 5.5, '#0b0c0e'); const E = (t, x, y, a, col) => { P.texto(t, x, y, a, col, '700', PALO); P.e.fillStyle = col; P.e.textAlign = 'center'; P.e.font = '700 ' + Math.round(a * P.sy) + 'px ' + PALO; P.e.fillText(t, P.X(x), P.Y(y)); };
    E('LOCAL', 2.6, 4.2, .7, '#ffd23a'); E('VISITANTE', 8.2, 4.2, .7, '#ffd23a'); E('0', 2.6, 1.7, 2.1, '#ff5a3a'); E('0', 8.2, 1.7, 2.1, '#ff5a3a'); E('00:00', 5.5, .35, .9, '#e8f0ff'); E('–', 5.5, 2.2, 1.6, '#e8f0ff'); });
  A.add('portal', 2.4, 2.6, 24, P => { P.rr(0, 0, 2.4, 2.6, '#101114'); P.r(0, 0, .12, 2.6, '#8d8b84'); P.r(2.28, 0, .12, 2.6, '#8d8b84'); P.r(0, 2.46, 2.4, .14, '#8d8b84'); });
  A.add('tunel', 3.4, 3.2, 20, P => { P.rr(0, 0, 3.4, 3.2, '#0c0d10'); P.r(0, 0, .16, 3.2, '#d8d8d4'); P.r(3.24, 0, .16, 3.2, '#d8d8d4'); P.r(0, 3.04, 3.4, .16, '#d8d8d4'); });
  return A;
}

export function buildGradas(root) {
  const T = texturas(), M = materiales(T), A = calcas(), cal = A.mat(.9), R = rnd(4409), BS = {}, G3 = new THREE.Group(), LUZ = [];
  M.noche.push(cal); TRK.nightMats = (TRK.nightMats || []).concat(M.noche);
  const B = k => BS[k] || (BS[k] = new Buf());
  const U0 = [0, 0, 1, 0, 1, 1, 0, 1];
  /* cara vertical entre dos puntos de planta, de h0 a h1; mira hacia la derecha de a→b */
  const pared = (k, a, b, h0, h1, tile, col, tv) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = tile || 2, v = tv || t; B(k).quad([a[0], a[1], Z0 + h0], [b[0], b[1], Z0 + h0], [b[0], b[1], Z0 + h1], [a[0], a[1], Z0 + h1], [0, h0 / v, L / t, h0 / v, L / t, h1 / v, 0, h1 / v], col); };
  const calca = (n, a, b, h0, h1, f0, f1) => { const r = A.R[n], u0 = lerp(r[0], r[2], f0 === undefined ? 0 : f0), u1 = lerp(r[0], r[2], f1 === undefined ? 1 : f1); B('cal').quad([a[0], a[1], Z0 + h0], [b[0], b[1], Z0 + h0], [b[0], b[1], Z0 + h1], [a[0], a[1], Z0 + h1], [u0, r[1], u1, r[1], u1, r[3], u0, r[3]]); };
  const viga = (a, b, w, h, m) => beam(G3, a, b, w, h, m || M.acero, false);
  const tubo = (p, h0, h1, r, m) => cyl(G3, p, Z0 + h0, r, r, h1 - h0, m || M.acero, 8, false);

  /* ═════════ cancha y pista ═════════ */
  { const V = p => new THREE.Vector2(p[0], p[1]), tri = (k, Pg, Hs, z, uvf, col) => { const all = Pg.concat(...Hs), ts = THREE.ShapeUtils.triangulateShape(Pg.map(V), Hs.map(h => h.map(V))); for (const f of ts) { const a = all[f[0]]; let b = all[f[1]], c = all[f[2]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) { const t = b; b = c; c = t; } const ua = uvf(a), ub = uvf(b), uc = uvf(c); B(k).tri([a[0], a[1], Z0 + z], [b[0], b[1], Z0 + z], [c[0], c[1], Z0 + z], [ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]], col); } };
    const NS = 240, dent = [], fuera = []; for (let k = 0; k < NS; k++) { dent.push(pistaPt(k / NS, 0)); fuera.push(pistaPt(k / NS, PW)); }
    tri('cesped', dent, [], .05, p => [(p[0] - C[0] + PR) / (2 * PR), (p[1] - C[1] + PL + PR) / (2 * (PL + PR))]);
    for (let k = 0; k < NS; k++) { const a = dent[k], b = dent[(k + 1) % NS], c = fuera[(k + 1) % NS], d = fuera[k], v0 = k * 400 / NS / 4, v1 = (k + 1) * 400 / NS / 4; B('pista').quad([a[0], a[1], Z0 + .05], [d[0], d[1], Z0 + .05], [c[0], c[1], Z0 + .05], [b[0], b[1], Z0 + .05], [0, v0, 1, v0, 1, v1, 0, v1]); }
    /* la franja entre la pista y las graderías: zona de saltos en material de pista al occidente y al oriente, grava el resto */
    const borde = []; for (let k = 0; k < NS; k++) borde.push(oval(-PI + (k + .5) * 2 * PI / NS, -.05));
    const fr = fuera.slice().reverse();
    tri('suelo', borde, [fr], .04, p => [p[0] / 3, p[1] / 3], GRAVA);
    for (const sg of [1, -1]) { const x0 = PR + PW, x1 = sg > 0 ? PR + PW + 6 : PR + PW + 4.5, Q = [[C[0] + sg * x0, C[1] - 30], [C[0] + sg * x1, C[1] - 30], [C[0] + sg * x1, C[1] + 30], [C[0] + sg * x0, C[1] + 30]]; if (sg < 0) Q.reverse(); tri('salto', Q, [], .06, p => [p[0] / 3, p[1] / 3], AZP); }
    /* líneas del campo (105 × 68 m), de 12 cm */
    const ln = (a, b, w) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * (w || .12) / 2, ny = dx / l * (w || .12) / 2, z = Z0 + .08, p = (q, s) => [C[0] + q[0] + nx * s, C[1] + q[1] + ny * s, z]; B('raya').quad(p(a, -1), p(b, -1), p(b, 1), p(a, 1)); };
    const arco = (cx, cy, r, a0, a1, n) => { for (let k = 0; k < n; k++) { const t0 = lerp(a0, a1, k / n), t1 = lerp(a0, a1, (k + 1) / n); ln([cx + r * Math.cos(t0), cy + r * Math.sin(t0)], [cx + r * Math.cos(t1), cy + r * Math.sin(t1)]); } };
    const rect = (x0, y0, x1, y1) => { ln([x0, y0], [x1, y0]); ln([x1, y0], [x1, y1]); ln([x1, y1], [x0, y1]); ln([x0, y1], [x0, y0]); };
    rect(-34, -52.5, 34, 52.5); ln([-34, 0], [34, 0]); arco(0, 0, 9.15, 0, 2 * PI, 40); arco(0, 0, .22, 0, 2 * PI, 8);
    for (const s of [1, -1]) { const g = s * 52.5; rect(-20.16, g, 20.16, g - s * 16.5); rect(-9.16, g, 9.16, g - s * 5.5); arco(0, g - s * 11, .2, 0, 2 * PI, 6); const a = Math.acos(5.5 / 9.15); arco(0, g - s * 11, 9.15, -s * PI / 2 - a, -s * PI / 2 + a, 12);
      for (const e of [1, -1]) arco(e * 34, g, 1, s > 0 ? (e > 0 ? PI : -PI / 2) : (e > 0 ? PI / 2 : 0), s > 0 ? (e > 0 ? 1.5 * PI : 0) : (e > 0 ? PI : PI / 2), 4);
      /* arco: postes, larguero y red */
      const z = Z0 + .05, gx = 3.66, gy = C[1] + g, fy = gy + s * 2; for (const e of [1, -1]) { cyl(G3, [C[0] + e * gx, gy], z, .06, .06, 2.44, M.acero, 8, false); viga([C[0] + e * gx, gy, z + 2.44], [C[0] + e * gx, fy, z + .0], .04, .04); }
      viga([C[0] - gx, gy, z + 2.44], [C[0] + gx, gy, z + 2.44], .12, .12);
      const n = (a, b, c, d) => B('red').quad(a, b, c, d, [0, 0, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .5, 0, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .5, Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / .5, 0, Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / .5]);
      n([C[0] - gx, fy, z], [C[0] + gx, fy, z], [C[0] + gx, gy, z + 2.44], [C[0] - gx, gy, z + 2.44]); for (const e of [1, -1]) B('red').tri([C[0] + e * gx, gy, z], [C[0] + e * gx, fy, z], [C[0] + e * gx, gy, z + 2.44], [0, 0, 4, 0, 0, 5]); }
    /* vallas alrededor del campo: paneles lisos de colores, sin marcas; miran a occidental (la tribuna principal) y al campo */
    { const CV = [hex(0x1f4fa3), hex(0xf2f2ee), hex(0xc9302c), hex(0xe3b315), hex(0x2b6a3f), hex(0xf2f2ee)], valla = (a, b, k) => { const z0 = Z0 + .06, z1 = Z0 + .96; B('valla').quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], U0, CV[k % CV.length]); };
      for (let k = 0; k < 15; k++) valla([C[0] + 35.7, C[1] - 45 + (k + 1) * 6], [C[0] + 35.7, C[1] - 45 + k * 6], k);
      for (const s of [1, -1]) for (let k = 0; k < 8; k++) { if (k === 3 || k === 4) continue; const xa = -24 + k * 6, y = C[1] + s * 58; if (s > 0) valla([C[0] + xa + 6, y], [C[0] + xa, y], k + 2); else valla([C[0] + xa, y], [C[0] + xa + 6, y], k + 4); } }
    /* banderines */
    for (const e of [1, -1]) for (const s of [1, -1]) { cyl(G3, [C[0] + e * 34, C[1] + s * 52.5], Z0 + .05, .02, .02, 1.5, M.acero, 5, false); box(G3, [C[0] + e * 34 - e * .18, C[1] + s * 52.5], Z0 + 1.25, .36, .02, .28, [1, 0], M.amar || (M.amar = new THREE.MeshStandardMaterial({ color: 0xe3b315, roughness: .7 })), false); }
  }

  /* ═════════ graderías ═════════ */
  const SEG = [];
  { const arcos = [[-PHI0, PHI0, 9, 'E'], [PHI0, PI - PHI0, 13, 'N'], [PI - PHI0, PI + PHI0, 9, 'W'], [PI + PHI0, 2 * PI - PHI0, 13, 'S']]; let ns = 0;
    for (const [f0, f1, n, lado] of arcos) for (let i = 0; i < n; i++) { const df = (f1 - f0) / n, a0 = f0 + i * df, rr = radioOval((f0 + f1) / 2), da = 1.3 / rr, ds = (df - da) / 3; SEG.push({ fa: a0, fb: a0 + da, pas: true, lado, i, n, sec: ns });
      for (let q = 0; q < 3; q++) SEG.push({ fa: a0 + da + q * ds, fb: a0 + da + (q + 1) * ds, pas: false, lado, i, n, q, sec: ns }); ns++; } }
  /* filas de la bandeja alta en cada tramo: las que caben antes del círculo de 95,5 m */
  const dmax = f => { let lo = 0, hi = 70; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (rC(oval(f, m)) < RB) lo = m; else hi = m; } return lo; };
  for (const s of SEG) { const d = Math.min(dmax(s.fa), dmax(s.fb), dmax((s.fa + s.fb) / 2)), n = Math.floor((d - D2) / T2); s.n2 = n >= 4 ? Math.min(n, N2) : 0; }
  /* los tramos de pasillo toman las filas del vecino más alto (la escalera sube hasta arriba) */
  SEG.forEach((s, k) => { if (s.pas) s.n2 = Math.max(SEG[(k + 1) % SEG.length].n2, SEG[(k + SEG.length - 1) % SEG.length].n2); });
  const colSilla = (s, alta, fila) => { if (alta) return (s.lado === 'E' || s.lado === 'W') && Math.abs(s.i - 4) <= 1 ? AZUL : CARBON;
    if (s.lado === 'E' && s.i === 4) return AMAR; return ((s.sec >> 1) & 1) ? CARBON : AZUL; };
  const y1 = k => H0 + k * R1, y2 = k => H2 + k * R2;
  SEG.forEach((s, ks) => {
    const fa = s.fa, fb = s.fb, rr = radioOval((fa + fb) / 2), Lf = d => (rr + d) * (fb - fa), A_ = (d, h) => oval(fa, d, h), B_ = (d, h) => oval(fb, d, h), gr = B('grada'), si = B('silla'), tint = s.pas ? [1.06, 1.04, .96] : [1, 1, 1];
    const centroW = s.lado === 'W' && s.i === 4 && s.q === 1, vom = !s.pas && s.q === 1 && (s.sec & 1) === 1 && !centroW, v0 = 4, v1 = 10;
    /* muro del frente y baranda */
    if (!centroW) { gr.quad(B_(0, -.3), A_(0, -.3), A_(0, H0), B_(0, H0), [0, 0, Lf(0) / 2, 0, Lf(0) / 2, 1, 0, 1], [.92, .92, .9]); B('baranda').quad(B_(.06, H0), A_(.06, H0), A_(.06, H0 + 1.05), B_(.06, H0 + 1.05), [0, 0, Math.round(Lf(0) / 1.6), 0, Math.round(Lf(0) / 1.6), 1, 0, 1]); }
    const fila = (d0, T_, y, Rr, alta, kf, ultima) => {
      const d1 = d0 + T_, L = Lf(d0 + T_ / 2), u = L / 2;
      gr.quad(A_(d0, y), A_(d1, y), B_(d1, y), B_(d0, y), [0, 0, 0, T_ / 2, u, T_ / 2, u, 0], tint);                       /* huella */
      if (!ultima) gr.quad(B_(d1, y), A_(d1, y), A_(d1, y + Rr), B_(d1, y + Rr), [0, .9, u, .9, u, 1, 0, 1], tint);          /* contrahuella */
      if (!s.pas) { const ns = Math.max(1, Math.round(L / .5)), c = colSilla(s, alta, kf), e = .16 / L, fa2 = lerp(fa, fb, e), fb2 = lerp(fa, fb, 1 - e), a = (d, h) => oval(fa2, d, h), b = (d, h) => oval(fb2, d, h), uu = ns / 4;
        si.quad(b(d0 + .56, y + .42), a(d0 + .56, y + .42), a(d0 + .62, y + .86), b(d0 + .62, y + .86), [0, .5, uu, .5, uu, 1, 0, 1], c);            /* espaldar */
        si.quad(a(d0 + .2, y + .42), a(d0 + .56, y + .42), b(d0 + .56, y + .42), b(d0 + .2, y + .42), [0, 0, 0, .46, uu, .46, uu, 0], c); }       /* asiento */
      else { const m = (d0 + d1) / 2; gr.quad(A_(m, y + Rr / 2), A_(d1, y + Rr / 2), B_(d1, y + Rr / 2), B_(m, y + Rr / 2), [0, 0, 0, .2, .6, .2, .6, 0], [1.1, 1.02, .7]); gr.quad(B_(m, y), A_(m, y), A_(m, y + Rr / 2), B_(m, y + Rr / 2), [0, .9, .6, .9, .6, 1, 0, 1], tint); }   /* peldaño intermedio de la escalera */
    };
    /* anillo bajo */
    for (let k = 0; k < N1; k++) { if (centroW && k < 4) continue; if (vom && k >= v0 && k < v1) continue; fila(k * T1, T1, y1(k), R1, false, k, false); }
    if (vom || centroW) { const k0 = centroW ? 0 : v0, k1 = centroW ? 4 : v1, yf = centroW ? .05 : y1(k0), d0 = k0 * T1, d1 = k1 * T1, yt = y1(k1);
      gr.quad(A_(d0, yf), A_(d1, yf), B_(d1, yf), B_(d0, yf), [0, 0, 0, 2, 2, 2, 2, 0], [.8, .8, .78]);
      B('grada').tri(A_(d0, yf), A_(d1, yf), A_(d1, yt), [0, 0, 1, 0, 1, 1], [.86, .86, .84]); B('grada').tri(B_(d1, yf), B_(d0, yf), B_(d1, yt), [0, 0, 1, 0, 0, 1], [.86, .86, .84]);
      if (centroW) { B('grada').quad(A_(0, .05), A_(d1, .05), A_(d1, y1(0)), A_(0, y1(0)), U0, [.86, .86, .84]); B('grada').quad(B_(d1, .05), B_(0, .05), B_(0, y1(0)), B_(d1, y1(0)), U0, [.86, .86, .84]); }
      const r = A.R[centroW ? 'tunel' : 'portal']; B('cal').quad(B_(d1 - .04, yf), A_(d1 - .04, yf), A_(d1 - .04, yt), B_(d1 - .04, yt), [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]]);
      B('baranda').quad(B_(d1, yt), A_(d1, yt), A_(d1, yt + 1), B_(d1, yt + 1), [0, 0, 2, 0, 2, 1, 0, 1]); }
    const yT = y1(N1 - 1);
    if (s.n2) {
      /* pasillo intermedio, franja de palcos o de bocas y bandeja alta */
      gr.quad(A_(D1, H1), A_(D2, H1), B_(D2, H1), B_(D1, H1), [0, 0, 0, 1.3, Lf(D1) / 2, 1.3, Lf(D1) / 2, 0], [.9, .9, .88]);
      const palco = s.lado === 'W' && Math.abs(s.i - 4) <= 2 && !s.pas, L = Lf(D2);
      if (palco) B('vidrio').quad(B_(D2, H1), A_(D2, H1), A_(D2, H2 - .25), B_(D2, H2 - .25), [0, 0, Math.round(L / 1.7), 0, Math.round(L / 1.7), 1, 0, 1]);
      else { gr.quad(B_(D2, H1), A_(D2, H1), A_(D2, H2 - .25), B_(D2, H2 - .25), [0, 0, L / 2, 0, L / 2, 1, 0, 1], [.84, .84, .82]); if (s.pas) { const r = A.R.portal; B('cal').quad(B_(D2 - .05, H1), A_(D2 - .05, H1), A_(D2 - .05, H1 + 2.1), B_(D2 - .05, H1 + 2.1), [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]]); } }
      gr.quad(B_(D2, H2 - .25), A_(D2, H2 - .25), A_(D2, H2 + .15), B_(D2, H2 + .15), [0, .8, L / 2, .8, L / 2, 1, 0, 1], BLANCO.map(v => v * 1.0));
      B('baranda').quad(B_(D2 + .05, H2 + .15), A_(D2 + .05, H2 + .15), A_(D2 + .05, H2 + 1.0), B_(D2 + .05, H2 + 1.0), [0, 0, Math.round(L / 1.6), 0, Math.round(L / 1.6), 1, 0, 1]);
      for (let k = 0; k < s.n2; k++) fila(D2 + k * T2, T2, y2(k), R2, true, k, k === s.n2 - 1);
      /* remate de atrás: corredor alto y antepecho */
      const db = D2 + s.n2 * T2, yb = y2(s.n2 - 1), dc = s.n2 === N2 ? db + 2.6 : db + .25;
      if (s.n2 === N2) gr.quad(A_(db, yb), A_(dc, yb), B_(dc, yb), B_(db, yb), [0, 0, 0, 1.3, 2, 1.3, 2, 0], [.9, .9, .88]);
      gr.quad(B_(dc, yb), A_(dc, yb), A_(dc, yb + 1.15), B_(dc, yb + 1.15), [0, 0, 2, 0, 2, .6, 0, .6], [.9, .9, .88]);
      gr.quad(A_(dc + .2, H1 - 2), B_(dc + .2, H1 - 2), B_(dc + .2, yb + 1.15), A_(dc + .2, yb + 1.15), [0, 0, 2, 0, 2, 4, 0, 4], [.78, .78, .76]);
      gr.quad(A_(dc, yb + 1.15), A_(dc + .2, yb + 1.15), B_(dc + .2, yb + 1.15), B_(dc, yb + 1.15), U0, [.9, .9, .88]);
      /* cara de abajo de la bandeja */
      gr.quad(A_(D2 + .2, H1 - .6), B_(D2 + .2, H1 - .6), B_(dc, yb - .7), A_(dc, yb - .7), [0, 0, 2, 0, 2, 8, 0, 8], [.6, .6, .59]);
      s.dc = dc; s.yb = yb;
    } else {
      /* sin bandeja alta: antepecho y muro de espalda hasta el suelo */
      gr.quad(B_(D1, yT), A_(D1, yT), A_(D1, yT + 1.1), B_(D1, yT + 1.1), [0, 0, 2, 0, 2, .6, 0, .6], [.92, .92, .9]);
      gr.quad(A_(D1, yT + 1.1), A_(D1 + .22, yT + 1.1), B_(D1 + .22, yT + 1.1), B_(D1, yT + 1.1), U0, [.92, .92, .9]);
      gr.quad(A_(D1 + .22, -.3), B_(D1 + .22, -.3), B_(D1 + .22, yT + 1.1), A_(D1 + .22, yT + 1.1), [0, 0, Lf(D1) / 2, 0, Lf(D1) / 2, 3.7, 0, 3.7], [.82, .82, .8]);
      if (s.pas) { const r = A.R.portal, a = oval(fa - .9 / rr, D1 + .26, 0), b = oval(fb + .9 / rr, D1 + .26, 0); B('cal').quad([a[0], a[1], Z0 + .0], [b[0], b[1], Z0 + .0], [b[0], b[1], Z0 + 2.6], [a[0], a[1], Z0 + 2.6], [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]]); }
    }
    /* costado de la bandeja donde el vecino tiene menos filas */
    for (const [o, f] of [[SEG[(ks + SEG.length - 1) % SEG.length], fa], [SEG[(ks + 1) % SEG.length], fb]]) if (s.n2 > o.n2) {
      const d0 = o.n2 ? D2 + o.n2 * T2 : D1, h0 = o.n2 ? y2(o.n2 - 1) : yT, d1 = s.dc, P_ = (d, h) => oval(f, d, h);
      const hp = o.n2 ? H1 - 2 : -.3; gr.quad(P_(d0, hp), P_(d1 + .2, hp), P_(d1 + .2, s.yb + 1.15), P_(d0, h0 + 1.1), [0, 0, 4, 0, 4, 3, 0, 1], [.86, .86, .84]); }
  });
  /* banquillos y cuarto árbitro, al occidente */
  for (const [y, L] of [[-16, 12], [16, 12], [0, 3]]) { const x = C[0] - 56, p = (dx, dy, h) => [x + dx, C[1] + y + dy, Z0 + h], g = B('grada'), pc = B('policarb');
    g.quad(p(0, -L / 2, .05), p(-2.2, -L / 2, .05), p(-2.2, L / 2, .05), p(0, L / 2, .05), U0, [.7, .7, .7]);
    pc.quad(p(-2.3, -L / 2, .05), p(-2.3, L / 2, .05), p(-2.3, L / 2, 1.7), p(-2.3, -L / 2, 1.7)); pc.quad(p(-2.3, -L / 2, 1.7), p(-2.3, L / 2, 1.7), p(-1.5, L / 2, 2.25), p(-1.5, -L / 2, 2.25)); pc.quad(p(-1.5, -L / 2, 2.25), p(-1.5, L / 2, 2.25), p(-.2, L / 2, 2.35), p(-.2, -L / 2, 2.35));
    for (const e of [-1, 1]) pc.quad(p(-2.3, e * L / 2, .05), p(-.2, e * L / 2, .05), p(-.2, e * L / 2, 2.3), p(-2.3, e * L / 2, 1.7));
    B('silla').quad(p(-1.9, -L / 2 + .2, .45), p(-1.9, L / 2 - .2, .45), p(-2.0, L / 2 - .2, .95), p(-2.0, -L / 2 + .2, .95), [0, .5, L / 2, .5, L / 2, 1, 0, 1], AZUL);
    B('silla').quad(p(-1.5, -L / 2 + .2, .45), p(-1.9, -L / 2 + .2, .45), p(-1.9, L / 2 - .2, .45), p(-1.5, L / 2 - .2, .45), [0, 0, 0, .46, L / 2, .46, L / 2, 0], AZUL); }
  /* cabinas de transmisión, arriba en el centro de occidental */
  { const sg = SEG.filter(s => s.lado === 'W' && Math.abs(s.i - 4) <= 1 && s.n2 === N2); for (const s of sg) { const d0 = s.dc - 2.4, d1 = s.dc, h0 = s.yb + .1, h1 = s.yb + 2.75, a = (d, h) => oval(s.fa, d, h), b = (d, h) => oval(s.fb, d, h), L = (ORS + d0) * (s.fb - s.fa);
    B('vidrio').quad(b(d0, h0 + .8), a(d0, h0 + .8), a(d0, h1 - .3), b(d0, h1 - .3), [0, 0, Math.max(1, Math.round(L / 1.6)), 0, Math.max(1, Math.round(L / 1.6)), 1, 0, 1]);
    B('liso').quad(b(d0, h0), a(d0, h0), a(d0, h0 + .8), b(d0, h0 + .8), U0, BLANCO); B('liso').quad(b(d0, h1 - .3), a(d0, h1 - .3), a(d0, h1), b(d0, h1), U0, BLANCO); B('liso').quad(a(d0 - .5, h1), a(d1, h1), b(d1, h1), b(d0 - .5, h1), U0, BLANCO); } }

  /* ═════════ fachada ═════════ */
  const NB = 90, DT = 2 * PI / NB; let puerta = 0;
  const pilar = (t, r, w, pr, h0, h1, col) => { const dt = w / 2 / r, a = pol(t - dt, r, 0), b = pol(t + dt, r, 0), a2 = pol(t - dt, r + pr, 0), b2 = pol(t + dt, r + pr, 0); pared('liso', a2, b2, h0, h1, 2, col); pared('liso', a, a2, h0, h1, 2, col); pared('liso', b2, b, h0, h1, 2, col); };
  for (let k = 0; k < NB; k++) {
    const ta = k * DT, tb = ta + DT, tm = ta + DT / 2, g = grados(tm), alto = enAlto(tm), ra = rMuro(ta), rb = rMuro(tb), a = pol(ta, ra, 0), b = pol(tb, rb, 0), L = Math.hypot(b[0] - a[0], b[1] - a[1]), este = g < 90 || g > 270;
    const frente = alto && !este && Math.abs(g - 180) < 22;              /* el frente principal, al occidente */
    const hz = alto ? 4.3 : 2.6, hv = alto ? 5.0 : 5.6;
    const esPuerta = !frente && (alto ? k % 3 === 1 : k % 3 === 0) && !enLobulo(tm);
    const fr0 = alto && !este && Math.abs(grados(ta) - 180) < 21;          /* en el frente, las pilastras dejan libre el paño del nombre */
    if (fr0) { pilar(ta, ra, .5, .2, -6, 4.3, HORM2); pilar(ta, ra, .8, .45, 9.2, 18.4, BLANCO); } else pilar(ta, ra, alto ? .8 : .6, alto ? .45 : .3, -6, alto ? 18.4 : 5.6, alto ? BLANCO : HORM);
    if (frente) {
      /* locales con vitrina y aviso; en el centro, la entrada */
      pared('bloque', a, b, -6, .9, 3.2); const cen = Math.abs(g - 180) < 4.1, mus = Math.abs(g - 192) < 4.1;
      B('vidrio').quad([a[0], a[1], Z0 + .9], [b[0], b[1], Z0 + .9], [b[0], b[1], Z0 + 3.35], [a[0], a[1], Z0 + 3.35], [0, 0, cen ? 4 : 3, 0, cen ? 4 : 3, 1, 0, 1]);
      pared('liso', a, b, 3.35, 4.3, 2, cen || mus ? BLANCO : HORM); if (!cen && !mus) { const q = pol(ta + DT * .06, ra + .06, 0), q2 = pol(tb - DT * .06, rb + .06, 0); calca('loc' + (k % 5), q, q2, 3.35, 4.25); }
      pared('liso', pol(ta, ra + .15, 0), pol(tb, rb + .15, 0), 4.3, 5.0, 2, HORM2);
      pared('liso', a, b, 5.0, 9.2, 2, HORM);                                   /* el paño del nombre */
      B('vidrio').quad([a[0], a[1], Z0 + 9.8], [b[0], b[1], Z0 + 9.8], [b[0], b[1], Z0 + 13.4], [a[0], a[1], Z0 + 13.4], [0, 0, 4, 0, 4, 2, 0, 2]);
      pared('liso', pol(ta, ra + .1, 0), pol(tb, rb + .1, 0), 9.2, 9.8, 2, HORM2); pared('liso', pol(ta, ra + .1, 0), pol(tb, rb + .1, 0), 13.4, 14.0, 2, HORM2);
      B('lama').quad([a[0], a[1], Z0 + 14], [b[0], b[1], Z0 + 14], [b[0], b[1], Z0 + 17.8], [a[0], a[1], Z0 + 17.8], [0, 0, L / 1.2, 0, L / 1.2, 3.8 / .9, 0, 3.8 / .9], ROJO);
    } else {
      /* zócalo de bloque (o puerta de reja con su número), reja o quiebrasoles y vigas */
      if (esPuerta) { puerta++; const f0 = .16, f1 = .84, p0 = [lerp(a[0], b[0], f0), lerp(a[1], b[1], f0)], p1 = [lerp(a[0], b[0], f1), lerp(a[1], b[1], f1)], hp = Math.min(hz, 3.3);
        pared('bloque', a, p0, -6, hz, 3.2); pared('bloque', p1, b, -6, hz, 3.2); pared('bloque', p0, p1, -6, 0, 3.2); if (hz > hp) pared('bloque', p0, p1, hp, hz, 3.2);
        B('reja').quad([p0[0], p0[1], Z0], [p1[0], p1[1], Z0], [p1[0], p1[1], Z0 + hp], [p0[0], p0[1], Z0 + hp], [0, 0, Math.round(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / .9), 0, Math.round(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / .9), 1, 0, 1]);
        const q0 = pol(tm - .85 / ra, (ra + rb) / 2 + .2, 0), q1 = pol(tm + .85 / ra, (ra + rb) / 2 + .2, 0); if (puerta <= 32) calca('p' + puerta, q0, q1, hv + .15, hv + .9); }
      else pared('bloque', a, b, -6, hz, 3.2);
      if (alto) {
        pared('liso', pol(ta, ra + .15, 0), pol(tb, rb + .15, 0), hz, hv, 2, HORM2);
        /* tres franjas de quiebrasoles; en oriental, la pantalla se inclina hacia fuera */
        const inc = este ? 1.6 : 0, rr = h => (h - 5) / 13 * inc, banda = (h0, h1, col) => { const p = pol(ta, ra + rr(h0), h0), q = pol(tb, rb + rr(h0), h0), q1 = pol(tb, rb + rr(h1), h1), p1 = pol(ta, ra + rr(h1), h1); B('lama').quad(p, q, q1, p1, [0, 0, L / 1.2, 0, L / 1.2, (h1 - h0) / .9, 0, (h1 - h0) / .9], col); };
        banda(5.2, 9.0, TEJA); banda(9.6, 13.4, NARANJA); banda(14.0, 17.8, ROJO);
        for (const [h0, h1] of [[9.0, 9.6], [13.4, 14.0], [17.8, 18.4]]) pared('liso', pol(ta, ra + rr(h0) + .1, 0), pol(tb, rb + rr(h0) + .1, 0), h0, h1, 2, HORM2);
      } else {
        B('reja').quad([a[0], a[1], Z0 + hz], [b[0], b[1], Z0 + hz], [b[0], b[1], Z0 + 5.0], [a[0], a[1], Z0 + 5.0], [0, 0, Math.round(L / .9), 0, Math.round(L / .9), 1, 0, 1]);
        pared('liso', pol(ta, ra + .12, 0), pol(tb, rb + .12, 0), 5.0, hv, 2, HORM2); pared('liso', pol(tb, rb - .25, 0), pol(ta, ra - .25, 0), 5.0, hv, 2, HORM2);
      }
    }
    /* acera de borde, bajo el alero */
    { const ro = t => Math.max(RT, enLuna(t) ? rNS(t) : 0) + 2.6, p = pol(ta, ra - .4, -.05), q = pol(ta, ro(ta), -.05), q2 = pol(tb, ro(tb), -.05), p2 = pol(tb, rb - .4, -.05); B('suelo').quad(p, q, q2, p2, [0, 0, 0, 1, 1, 1, 1, 0], [.72, .71, .68]); }
  }
  /* piso de la galería y de los corredores de las cabeceras (por dentro del muro) */
  { const n = 180; for (let k = 0; k < n; k++) { const ta = k * 2 * PI / n, tb = (k + 1) * 2 * PI / n, r0 = 88, p = pol(ta, r0, .02), q = pol(ta, rMuro(ta) - .3, .02), q2 = pol(tb, rMuro(tb) - .3, .02), p2 = pol(tb, r0, .02); if (rMuro(ta) - r0 > 2) B('suelo').quad(p, q, q2, p2, [0, 0, 0, 3, 1, 3, 1, 0], [.66, .65, .62]); } }
  /* el nombre y los letreros del frente, tendidos sobre el muro curvo */
  { /* visto desde fuera, lo que queda a la izquierda es el ángulo menor: el texto corre con el ángulo */
    const tend2 = (n, t0, ancho, h0, h1, r, tiras) => { const da = ancho / r; for (let k = 0; k < tiras; k++) { const ta = t0 - da / 2 + k * da / tiras, tb = t0 - da / 2 + (k + 1) * da / tiras; calca(n, pol(ta, r, 0), pol(tb, r, 0), h0, h1, k / tiras, (k + 1) / tiras); } };
    tend2('nombre', PI, 58, 5.7, 8.5, RF + .08, 30); tend2('museo', PI + 12 * RAD, 8.5, 3.4, 4.25, RF + .07, 6);
    tend2('tW', PI - 16.5 * RAD, 9, 14.6, 15.7, RF + .12, 5); tend2('tO', 0, 9, 14.6, 15.7, RF + 1.9, 5); tend2('tN', PI / 2, 9, 5.9, 7.0, rMuro(PI / 2) + .4, 5); tend2('tS', -PI / 2, 9, 5.9, 7.0, rMuro(-PI / 2) + .4, 5); }
  /* escalinata del frente occidental: seis peldaños a todo lo ancho del frente */
  { const t0 = PI - 21.5 * RAD, t1 = PI + 21.5 * RAD, n = 22; for (let k = 0; k < 6; k++) { const r1 = RF + .7 + (5 - k) * .36, h = .15 * (k + 1); for (let q = 0; q < n; q++) { const ta = lerp(t0, t1, q / n), tb = lerp(t0, t1, (q + 1) / n);
      B('grada').quad(pol(ta, RF + .2, h), pol(ta, r1, h), pol(tb, r1, h), pol(tb, RF + .2, h), [0, 0, 0, 1, 3, 1, 3, 0], [.97, .97, .95]); pared('grada', pol(ta, r1, 0), pol(tb, r1, 0), h - .15, h, 2, [.84, .84, .82]); } }
    for (const te of [t0, t1]) pared('grada', pol(te, RF + .2, 0), pol(te, RF + 2.9, 0), -.3, .9, 2, [.84, .84, .82]); }
  /* cuerpos de rampas del lado oriental (nororiente y suroriente): planta de cápsula de 30 × 7 m, a 11 m (IGAC) */
  for (const s of [1, -1]) { const c = [C[0] + 77.85, C[1] + s * 76.9], u = [.521, -s * .856], v = [-u[1], u[0]], L2 = 11.8, W2 = 3.5, n = 8, P = [];
    for (let k = 0; k <= n; k++) { const a = -PI / 2 + k * PI / n, e = L2 + W2 * Math.cos(a), o = W2 * Math.sin(a); P.push([c[0] + u[0] * e + v[0] * o, c[1] + u[1] * e + v[1] * o]); }
    for (let k = 0; k <= n; k++) { const a = PI / 2 + k * PI / n, e = -L2 + W2 * Math.cos(a), o = W2 * Math.sin(a); P.push([c[0] + u[0] * e + v[0] * o, c[1] + u[1] * e + v[1] * o]); }
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); B('rampa').quad([p[0], p[1], Z0 - 6], [q[0], q[1], Z0 - 6], [q[0], q[1], Z0 + 11], [p[0], p[1], Z0 + 11], [0, -6 / 3.4, L / 1.7, -6 / 3.4, L / 1.7, 11 / 3.4, 0, 11 / 3.4]); }
    for (let i = 1; i < P.length - 1; i++) B('liso').tri([P[0][0], P[0][1], Z0 + 11], [P[i][0], P[i][1], Z0 + 11], [P[i + 1][0], P[i + 1][1], Z0 + 11], [0, 0, 1, 0, 1, 1], HORM2); }

  /* ═════════ estructura y cubiertas ═════════ */
  /* anillo de 103,5 m: celosía triangular sobre columnas de tubo */
  { const n = 120; for (let k = 0; k < n; k++) { const ta = k * 2 * PI / n, tb = (k + 1) * 2 * PI / n, ha = hAro(ta), hb = hAro(tb);
      viga(pol(ta, RT - 1.1, ha - .2), pol(tb, RT - 1.1, hb - .2), .28, .28); viga(pol(ta, RT + 1.1, ha - .2), pol(tb, RT + 1.1, hb - .2), .28, .28); viga(pol(ta, RT, ha - 2.5), pol(tb, RT, hb - 2.5), .3, .3);
      const L = RT * (tb - ta); for (const dr of [-1.1, 1.1]) B('cel').quad(pol(ta, RT, ha - 2.5), pol(tb, RT, hb - 2.5), pol(tb, RT + dr, hb - .2), pol(ta, RT + dr, ha - .2), [0, 0, L / 2.7, 0, L / 2.7, 1, 0, 1]); }
    for (let k = 0; k < NB; k++) { const t = k * DT, alto = enAlto(t + .001) || enAlto(t - .001), luna = enLuna(t), este = Math.cos(t) > 0;
      if (alto) { tubo(pol(t, RT, 0), -5, hAro(t) - 2.5, .32); if (este && k % 2 === 0) { const a = pol(t, RT, 0), b = pol(t + DT, RT, 0); for (const [h0, h1] of [[5.2, 10.9], [10.9, 16.5]]) B('cruz').quad([a[0], a[1], Z0 + h0], [b[0], b[1], Z0 + h0], [b[0], b[1], Z0 + h1], [a[0], a[1], Z0 + h1], U0); } }
      else if (k % 2 === 0) { tubo(pol(t, RT + .25, 0), -1, hAro(t) - 2.5, .26); if (luna) tubo(pol(t, rNS(t) - 1.3, 0), -5, 14.2, .22); } }
  }
  /* medias lunas de las cabeceras: del anillo hacia fuera, cayendo */
  for (const [g0, g1] of [[50, 127], [230, 307]]) { const n = 26; for (let k = 0; k <= n; k++) { const rex = q => { const tq = lerp(g0, g1, q / n) * RAD; return lerp(RT + 3.2, rNS(tq), smooth(0, 3, Math.min(q, n - q))); }, t = lerp(g0, g1, k / n) * RAD, ro = rex(k), hi = 18.5, ho = 14.8;
      if (k < n) { const t2 = lerp(g0, g1, (k + 1) / n) * RAD, ro2 = rex(k + 1), L = RT * (t2 - t); const uv = [0, 0, 0, (ro - RT) / 1.2, L / 1.2, (ro2 - RT) / 1.2, L / 1.2, 0]; B('techo').quad(pol(t, RT - .6, hi + .05), pol(t, ro, ho), pol(t2, ro2, ho), pol(t2, RT - .6, hi + .05), uv); B('techoB').quad(pol(t2, RT - .6, hi - .03), pol(t2, ro2, ho - .08), pol(t, ro, ho - .08), pol(t, RT - .6, hi - .03), [uv[6], uv[7], uv[4], uv[5], uv[2], uv[3], uv[0], uv[1]]); }
      if (k % 2 === 0) { B('cel').quad(pol(t, RT, hi - 1.7), pol(t, ro - .3, ho - .9), pol(t, ro - .3, ho - .1), pol(t, RT, hi - .1), [0, 0, (ro - RT) / 2.4, 0, (ro - RT) / 2.4, 1, 0, 1]); viga(pol(t, RT, hi - 1.7), pol(t, ro - .3, ho - .9), .2, .2); } } }
  /* cubiertas grandes de oriental y occidental */
  for (const cen of [0, PI]) { const n = 60, da = 2 * AL / n, sk = (a, f) => { const ri = rAlero(a), hi = hAlero(a); return pol(cen + a, lerp(ri, RT, f), lerp(hi, hAro(cen + a), f)); };
    for (let i = 0; i <= n; i++) { const a = -AL + i * da, t = cen + a, ri = rAlero(a), hi = hAlero(a), ho = hAro(t);
      if (i < n) { const a2 = a + da, r2 = rAlero(a2), L = RT * da, Li = ri * da; const uv = [0, 0, 0, (RT - ri) / 1.2, L / 1.2, (RT - r2) / 1.2, Li / 1.2, 0], bj = (x, f) => { const q = sk(x, f); return [q[0], q[1], q[2] - .08]; }; B('techo').quad(sk(a, 0), sk(a, 1), sk(a2, 1), sk(a2, 0), uv); B('techoB').quad(bj(a2, 0), bj(a2, 1), bj(a, 1), bj(a, 0), [uv[6], uv[7], uv[4], uv[5], uv[2], uv[3], uv[0], uv[1]]);
        /* celosía del alero: tres cordones y dos caras */
        const c1 = (x, f, dz) => { const q = sk(x, f); return [q[0], q[1], q[2] + dz]; }, f2 = 2.4 / (RT - ri), f3 = 1.2 / (RT - ri);
        viga(c1(a, 0, -.15), c1(a2, 0, -.15), .26, .26); viga(c1(a, f2, -.15), c1(a2, f2, -.15), .22, .22); viga(c1(a, f3, -2.3), c1(a2, f3, -2.3), .24, .24);
        B('cel').quad(c1(a2, f3, -2.3), c1(a, f3, -2.3), c1(a, 0, -.15), c1(a2, 0, -.15), [0, 0, Li / 2.2, 0, Li / 2.2, 1, 0, 1]); B('cel').quad(c1(a, f3, -2.3), c1(a2, f3, -2.3), c1(a2, f2, -.15), c1(a, f2, -.15), [0, 0, Li / 2.2, 0, Li / 2.2, 1, 0, 1]); }
      /* cerchas radiales cada 4,5° y, en los extremos, la de cierre */
      if (i % 2 === 0) { const dep = f => .8 + 2.0 * f, top = f => { const q = sk(a, f); return [q[0], q[1], q[2] - .12]; }, bot = f => { const q = sk(a, f); return [q[0], q[1], q[2] - dep(f)]; }, Lr = Math.hypot(RT - ri, ho - hi);
        B('cel').quad(bot(0), bot(1), top(1), top(0), [0, 0, Math.round(Lr / 3), 0, Math.round(Lr / 3), 1, 0, 1]); viga(bot(0), bot(1), .22, .22);
        /* reflectores sobre el alero */
        const tt = [-Math.sin(t), Math.cos(t)], incl = 24 * RAD, up = [Math.cos(t) * Math.sin(incl), Math.sin(t) * Math.sin(incl), Math.cos(incl)], c = pol(t, ri + .5, hi + 1.35), W2 = 1.35, H2_ = .7, pt = (su, sv) => [c[0] + tt[0] * W2 * su + up[0] * H2_ * sv, c[1] + tt[1] * W2 * su + up[1] * H2_ * sv, c[2] + up[2] * H2_ * sv];
        B('foco').quad(pt(1, -1), pt(-1, -1), pt(-1, 1), pt(1, 1), U0); viga(pol(t, ri + .5, hi - .1), pol(t, ri + .55, hi + .8), .1, .1); LUZ.push(c); } } }
  /* marcadores colgados del anillo, en el centro de cada cabecera */
  for (const s of [1, -1]) { const t = s * PI / 2, r = RT - 1.9, tt = [-Math.sin(t), Math.cos(t)], c = pol(t, r, 0), a = [c[0] - tt[0] * 5.5, c[1] - tt[1] * 5.5], b = [c[0] + tt[0] * 5.5, c[1] + tt[1] * 5.5], h0 = 10.2, h1 = 15.7, rr = A.R.marcador;
    B('cal').quad([b[0], b[1], Z0 + h0], [a[0], a[1], Z0 + h0], [a[0], a[1], Z0 + h1], [b[0], b[1], Z0 + h1], [rr[0], rr[1], rr[2], rr[1], rr[2], rr[3], rr[0], rr[3]]);
    box(G3, [c[0] + Math.cos(t) * .45, c[1] + Math.sin(t) * .45], Z0 + h0 - .15, 11.4, .8, 5.8, tt, M.negro, false); for (const e of [-4, 4]) viga([c[0] + tt[0] * e, c[1] + tt[1] * e, Z0 + h1], [c[0] + tt[0] * e + Math.cos(t) * 1.9, c[1] + tt[1] * e + Math.sin(t) * 1.9, Z0 + 16.1], .16, .16); }

  /* ═════════ mallas ═════════ */
  const g = new THREE.Group(); g.name = 'estadio'; let tri = 0;
  const pone = (k, mat, cast, lejos, ord) => { const b = BS[k]; if (!b) return; const m = b.mesh(mat, cast, ord || 0); if (!m) return; m.name = 'estadio-' + k; m.geometry.computeBoundingSphere(); m.userData.lejos = lejos; tri += b.i.length / 3; g.add(m); };
  pone('cesped', M.cesped, false, 6000, 2); pone('pista', M.pista, false, 6000, 2); pone('suelo', M.suelo, false, 5000, 2); pone('salto', M.suelo2, false, 4000, 3); pone('raya', M.raya, false, 3000, 3); pone('valla', M.valla, false, 3000);
  pone('grada', M.grada, true, 7000); pone('silla', M.silla, false, 3500); pone('baranda', M.baranda, false, 2500); pone('liso', M.liso, true, 6000); pone('bloque', M.bloque, true, 5000); pone('reja', M.reja, false, 3000);
  pone('lama', M.lama, true, 7000); pone('cel', M.cel, false, 4500); pone('cruz', M.cruz, false, 4500); pone('techo', M.techo, true, 9000); pone('techoB', M.techoB, false, 5000); pone('vidrio', M.vidrio, false, 5000); pone('red', M.red, false, 1500); pone('foco', M.foco, false, 7000);
  pone('rampa', M.rampa, true, 5000); pone('policarb', M.policarb, false, 2500); pone('cal', cal, false, 4500, 1);
  const gm = mergeStatic(G3); gm.traverse(o => { if (o.isMesh) { o.userData.lejos = 4500; o.geometry.computeBoundingSphere(); tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); g.add(gm);
  root.add(g);
  return { tri: Math.round(tri), focos: LUZ, puertas: puerta };
}
