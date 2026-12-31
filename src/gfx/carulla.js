/* ───────── Carulla de Pinares (Pereira) ─────────
   El supermercado de la carrera 17 # 9-47, entre la avenida Pinares, la calle 9 y la carrera 18, con su parqueadero, el local de muebles de al lado y
   los comercios que asoman por debajo hacia la carrera 18. Antes era una nave lisa hundida en un potrero.

   · Planta y parqueadero: OpenStreetMap; cotas de cubierta, bordes de vía y sardineles: IGAC 1:1.000. El lote está al nivel de la avenida (1.438 m) y la
     carrera 18 pasa unos cinco metros más abajo: por detrás el edificio tiene un piso más.
   · Fachadas, avisos y parqueadero: Street View (abril de 2024 y enero de 2026) y fotos públicas del lugar. Cubierta: foto aérea.
   · Adentro (se entra caminando por la puerta): frutas y verduras, el campero de exhibición, panadería, góndolas, neveras, vinos y cajas.

   El nombre va en letra dibujada aquí, parecida a la del aviso; no es el logotipo. Aproximado: el reparto del salón, las medidas de los paños de la
   fachada, los costados que tapan los árboles, la valla (su contenido es inventado) y qué carros hay. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { W, M as META } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, dentro, suelo } from './bloques.js';
import { Lienzo, PALO, CURSIVA } from './coomnes.js';
import { kit, planta, rep, ruido, tinte } from './plazasol.js';
import { poner } from './carros.js';
import { motosQuietas } from './motos.js';
import { PINA } from './pinares.js';

export const CARU = { ready: false, group: null, tri: 0, arboles: 0, carros: 0 };

/* ───────── ejes: u a lo largo de la fachada, de occidente a oriente; v hacia la avenida. El origen es la esquina suroccidental del almacén ───────── */
const C0 = [3754.4, 2341.8], DU = [.98769, -.15643], DV = [.15643, .98769], NU = [-DU[0], -DU[1]], NV = [-DV[0], -DV[1]];
const P = (u, v) => [C0[0] + DU[0] * u + DV[0] * v, C0[1] + DU[1] * u + DV[1] * v], PL = Q => Q.map(q => P(q[0], q[1]));
const UV = (x, y) => { const a = x - C0[0], b = y - C0[1]; return [a * DU[0] + b * DU[1], a * DV[0] + b * DV[1]]; };
const R4 = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const ZP = 1438.1, UE = 49.4, VS = -.6, VF = 27;      /* piso del salón; costados oriental, sur y norte */
const ZL = 1437.05, LU0 = -28.9, LU1 = -5.2, LV = 28.8;   /* el local de muebles: piso, costados y frente */

/* ───────── el suelo (cotas del IGAC) ───────── */
const tabla = T => s => { if (s <= T[0][0]) return T[0][1]; let k = 0; while (k < T.length - 2 && T[k + 1][0] < s) k++; return lerp(T[k][1], T[k + 1][1], clamp((s - T[k][0]) / (T[k + 1][0] - T[k][0]), 0, 1)); };
const zLote = tabla([[-36, 1436], [-29, 1436.2], [-8, 1436.85], [-3, 1437.45], [0, 1437.6], [48, 1438], [54, 1438.1], [62, 1438.5]]);
const zCra = tabla([[-46, 1429.9], [-31, 1430.4], [-22, 1430.8], [-6, 1431.5], [9, 1431.85], [28, 1432.5], [46, 1433.1], [54, 1433.5], [62, 1433.7], [100, 1433.9]]);
const zCalle = tabla([[-14, 1433.4], [-3.6, 1433.6], [9, 1434.6], [23.7, 1436.1], [35, 1437.3], [40, 1438], [53, 1438.9]]);
function meta(u, v) {
  const k = u > 0 && u < UE ? smooth(25, 5, v) : smooth(12, 1, v), a = lerp(zLote(u), zCra(u), k), b = v < -3.6 ? zCra(u) : zCalle(v);
  return lerp(a, b, v > 30 ? smooth(49, 55, u) : smooth(48.2, 50.2, u));
}
function alto(x, y, z) {
  const [u, v] = UV(x, y); if (u < -44 || u > 104 || v < -34 || v > 53.5) return z;
  let k = smooth(-42, -31, u) * smooth(-32, -17, v) * (1 - smooth(47, 53, v)); k *= 1 - (v < 0 ? smooth(60, 102, u) : smooth(61, 68, u)); return k > 0 ? lerp(z, meta(u, v), k) : z;
}
export function padCarulla() { (W.pads = W.pads || []).push({ x0: 3700, y0: 2285, x1: 3870, y1: 2408, calles: true, top: alto, cut: alto }); CARU.pad = true; }

/* ───────── antes de levantar la ciudad ───────── */
const LOTE = R4(-31, -5.6, 53.8, 51.5);
export function prepCarulla() {
  if (!CARU.pad || !W.cellPT || !W.bHide) return;
  const mio = (x, y) => { const q = UV(x, y); return q[0] > -31 && q[0] < 53.8 && q[1] > -5.6 && q[1] < 51.5; };
  for (let b = 0; b < W.nb; b++) { const q = UV(W.bCx[b], W.bCy[b]); if (q[0] > -28 && q[0] < 52 && q[1] > -1 && q[1] < 48) W.bHide[b] = 1; }
  /* las vías de servicio del parqueadero: las pinta este módulo */
  if (W.ways) W.ways.forEach(Q => { if (Q.cls < 5) return; const n = Q.length / 2; let c = 0; for (let k = 0; k < n; k++) { const q = UV(Q[k * 2], Q[k * 2 + 1]); if (q[0] > -31 && q[0] < 60 && q[1] > 28 && q[1] < 62) c++; } if (n > 1 && c === n) { Q.park = 1; for (const k of ['sinCalzada', 'sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; } });
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || mio(x, y); }
  const m = new Mascara(3700, 2310, 3840, 2410, 2); m.poli(PL(LOTE), 1); m.aplica();
  if (META.labels) META.labels.push(['Carulla de Pinares', 3782, 2358, 2]);
  const pl = L => { for (const [u, v, h, e] of L) planta(P(u, v), h, e, CARU); };
  /* prado de la avenida, costado de la calle 9, carrera 18 y frente del local de muebles */
  pl([[8, 49.2, 5.4, 'calistemo'], [14.5, 49.4, 5, 'calistemo'], [21, 49.2, 5.6, 'calistemo'], [27.5, 49.3, 4.8, 'calistemo'], [40, 49.2, 5.2, 'calistemo'], [46.5, 48.8, 6.4, 'mango'], [51, 46.6, 5.6, 'ficus']]);
  pl([[50.8, 3, 5.6, 'plumosa'], [50.8, 7.6, 6.2, 'plumosa'], [50.8, 12.4, 5.8, 'plumosa'], [50.8, 17, 6.6, 'almendro'], [50.8, 30.6, 5, 'plumosa'], [24, -2.4, 7, 'mango'], [-1.8, 5.5, 6.4, 'ficus'], [-2.4, 0, 6, 'mango'], [-14, -3, 6, 'almendro']]);
  pl([[-24, 51, 6, 'ficus'], [-11, 51.2, 6.5, 'mango']]);
  for (let u = 40.4; u < 49; u += .8) planta(P(u, -4.2), .75, 'mata', CARU);
}

/* ───────── materiales ───────── */
/* luz propia: a de día y a + b de noche */
const deNoche = (m, a, b) => Object.defineProperty(m, 'emissiveIntensity', { get: () => a + b * (G.night || 0), set() { /* la manda la hora */ } });
const VERDE = '#6fbe2e', VOSC = '#1f7a35';
function materiales() {
  const R = rnd(8113), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0 }, o || {})), mapa = (w, h, f, o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .88, metalness: 0, side: DS, map: rep(tex(w, h, f)) }, o || {}));
  /* panel marrón casi negro de la fachada: una vuelta son 4 m */
  M.mar = mapa(256, 256, (c, w, h) => { c.fillStyle = '#4a382e'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 900, ['rgba(255,240,225,.025)', 'rgba(0,0,0,.06)'], 9); for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(i * w / 4, 0, 1.6, h); c.fillStyle = 'rgba(255,235,215,.07)'; c.fillRect(i * w / 4 + 1.6, 0, 1.4, h); } c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(0, h * .5, w, 1.6); }, { roughness: .5, metalness: .12 });
  M.gris = mapa(128, 128, (c, w, h) => { c.fillStyle = '#b9bcbb'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 300, ['rgba(60,60,60,.04)', 'rgba(255,255,255,.06)'], 9); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 0, 1.5, h); c.fillRect(0, 0, w, 1.5); });
  /* hormigón a la vista: placas de 3 × 2 m, con chorreras y manchas (una vuelta, 6 m) */
  M.hor = mapa(512, 512, (c, w, h) => { c.fillStyle = '#a3a29b'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { c.fillStyle = 'rgba(' + (R() < .5 ? '40,40,36' : '235,235,225') + ',' + (.03 + R() * .05) + ')'; c.fillRect(i * w / 2, j * h / 3, w / 2, h / 3); } ruido(R, c, w, h, 5000, ['rgba(50,50,45,.06)', 'rgba(240,240,230,.05)'], 6);
    for (let k = 0; k < 60; k++) { const x = R() * w, y = R() * h, l = 40 + R() * 190, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(52,52,44,' + (.06 + R() * .15) + ')'); g.addColorStop(1, 'rgba(52,52,44,0)'); c.fillStyle = g; c.fillRect(x, y, 3 + R() * 15, l); } c.fillStyle = 'rgba(30,30,28,.45)'; for (let i = 0; i < 2; i++) c.fillRect(i * w / 2, 0, 2.4, h); for (let j = 0; j < 3; j++) c.fillRect(0, j * h / 3, w, 2.4); });
  M.blanco = mapa(128, 128, (c, w, h) => { c.fillStyle = '#e6e5df'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 420, ['rgba(80,80,70,.05)', 'rgba(255,255,255,.08)'], 8); });
  M.verde = liso(VERDE, { roughness: .45, side: DS }); M.vosc = liso(VOSC, { roughness: .5 }); M.negro = liso(0x1b1c1e, { roughness: .55, side: DS }); M.alu = liso(0xc9cdcf, { roughness: .4, metalness: .5 }); M.osc = liso(0x33373a, { roughness: .6, side: DS }); M.crema = liso(0xe9e7e0, { side: DS });
  M.mad = liso(0xa67c4c, { roughness: .75 }); M.azul = liso(0x245ea8, { roughness: .7 }); M.rojo = liso(0xb7302a, { roughness: .5 }); M.amar = liso(0xe6b81c, { roughness: .7, side: DS }); M.nar = liso(0xe0651d, { roughness: .7 }); M.caucho = liso(0x18191a, { roughness: .9 }); M.jeep = liso(0x4d6b3a, { roughness: .5 });
  M.pers = mapa(128, 128, (c, w, h) => { c.fillStyle = '#4b4f52'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, y, w, 2.4); c.fillStyle = 'rgba(255,255,255,.09)'; c.fillRect(0, y + 2.4, w, 2); } }, { roughness: .55, metalness: .2 });
  /* vitrina: vidrio que deja ver adentro, con su cuadrícula blanca. Una vuelta es un cuadro */
  const vit = (marco, a) => { const m = mapa(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(88,112,116,' + a + ')'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.05)'; c.beginPath(); c.moveTo(20, h); c.lineTo(64, 0); c.lineTo(96, 0); c.lineTo(52, h); c.fill(); c.fillStyle = marco; c.fillRect(0, 0, 5, h); c.fillRect(w - 5, 0, 5, h); c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5); }, { transparent: true, depthWrite: false, roughness: .12, metalness: .1 }); return m; };
  M.vit = vit('#eceeec', .3); M.vitN = vit('#1d1f21', .34);
  M.piso = mapa(256, 256, (c, w, h) => { c.fillStyle = '#bfb094'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = 'rgba(' + (R() < .5 ? '120,100,70' : '255,250,240') + ',' + R() * .07 + ')'; c.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } ruido(R, c, w, h, 1600, ['rgba(110,90,60,.05)', 'rgba(255,255,255,.07)'], 4); c.fillStyle = 'rgba(110,98,78,.45)'; for (let i = 0; i < 4; i++) { c.fillRect(i * w / 4, 0, 1.5, h); c.fillRect(0, i * h / 4, w, 1.5); } }, { roughness: .35 });
  M.cielo = mapa(128, 128, (c, w, h) => { c.fillStyle = '#2f3133'; c.fillRect(0, 0, w, h); c.fillStyle = '#121314'; c.fillRect(0, 0, 5, h); c.fillRect(0, 0, w, 5); c.fillStyle = '#3d4042'; c.fillRect(5, 5, 2, h); c.fillRect(5, 5, w, 2); });
  M.inox = liso(0xb7bcbe, { roughness: .35, metalness: .55 });
  /* el salón tiene su propia luz a cualquier hora, y de noche se nota más */
  for (const [m, k, col] of [[M.piso, .1, 0xfff2dc], [M.cielo, .16, 0xffffff]]) { m.emissive = new THREE.Color(col); m.emissiveMap = m.map; m.emissiveIntensity = k; }
  M.tubo = liso(0xffffff, { emissive: 0xfff6e6, emissiveIntensity: 1.1 }); M.muro = liso(0xcfc8b8, { side: DS, emissive: 0x5c584c, emissiveIntensity: .25 }); M.est = liso(0xe6e6e2, { side: DS, emissive: 0x55534c, emissiveIntensity: .2 });
  const reja = tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#c9cdcf'; c.lineWidth = 3; for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(k * 16, 0); c.lineTo(k * 16, h); c.moveTo(0, k * 16); c.lineTo(w, k * 16); c.stroke(); } }); rep(reja); M.reja = new THREE.MeshStandardMaterial({ map: reja, transparent: true, alphaTest: .4, side: DS, roughness: .4, metalness: .4 });
  M.pint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: DS, polygonOffset: true, polygonOffsetFactor: -3.2, polygonOffsetUnits: -7, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 700, ['rgba(60,60,60,.2)', 'rgba(110,110,110,.14)'], 5); })) });
  for (const [m, a, b] of [[M.piso, .1, .42], [M.cielo, .16, .1], [M.muro, .25, 1.3], [M.est, .2, 1.1]]) deNoche(m, a, b); for (const m of [M.mad, M.jeep]) { m.emissive = m.color.clone(); deNoche(m, 0, .22); }
  M.claraboya = new THREE.MeshStandardMaterial({ color: 0xcfe0e2, roughness: .3, emissive: 0xfff1cf, emissiveIntensity: 0 }); M.claraboya.userData.night = .5; return M;
}

/* ───────── calcas ───────── */
const SERIF = 'Georgia, "Times New Roman", serif', LEMA = 'un placer para todos los días';
/* la palabra del aviso: cursiva gruesa e inclinada, con un trazo que la subraya */
function carulla(c, X, Y, x, y, alto, sy, col) { c.save(); c.translate(X(x), Y(y)); c.rotate(-.07); c.fillStyle = c.strokeStyle = col; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = 'italic 700 ' + Math.round(alto * sy) + 'px ' + CURSIVA; c.lineWidth = alto * sy * .045; c.lineJoin = 'round'; c.fillText('Carulla', 0, 0); c.strokeText('Carulla', 0, 0); c.lineCap = 'round'; c.lineWidth = alto * sy * .06; c.beginPath(); c.moveTo(-alto * sy * 1.05, alto * sy * .24); c.quadraticCurveTo(alto * sy * .2, alto * sy * .1, alto * sy * 1.2, alto * sy * .2); c.stroke(); c.restore(); }
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(616), Z = (d, t, x, y, h, col, est, fam, e) => { d.texto(t, x, y, h, col, est, fam); if (e) { const s = d.e; s.fillStyle = e; s.textAlign = 'center'; s.textBaseline = 'alphabetic'; s.font = est + ' ' + Math.round(h * d.sy) + 'px ' + fam; s.fillText(t, d.X(x), d.Y(y)); } };
  A.add('ovalo', 5, 2.7, 150, d => { for (const [c, a, b] of [[d.c, '#2f9a3c', '#ffffff'], [d.e, '#165a1f', '#ffffff']]) { const el = (rx, ry, k) => { c.fillStyle = k; c.beginPath(); c.ellipse(d.X(2.5), d.Y(1.35), rx * d.sx, ry * d.sy, 0, 0, 6.2832); c.fill(); }; el(2.48, 1.33, '#ffffff'); if (c === d.e) el(2.48, 1.33, '#8a8a8a'); el(2.38, 1.24, a); carulla(c, d.X, d.Y, 2.5, 1.02, 1.22, d.sy, b); } });
  A.add('cafeto', 4.6, .8, 110, d => { d.r(0, 0, 4.6, .8, '#17181a'); Z(d, 'Cafeto', 2.3, .22, .54, '#f1e6cf', 'italic 700', SERIF, '#d8c08a'); });
  A.add('cf', 7, 1.2, 80, d => { d.r(0, 0, 7, 1.2, '#efefec'); d.luz(0, 0, 7, 1.2, '#55554f'); d.r(.15, .15, .9, .9, '#1a1a1c'); d.texto('MB', .6, .42, .42, '#f2f2f0', '900', PALO); d.texto('CrossFit Pereira', 4, .55, .5, '#1a1a1c', '900', PALO); d.texto('MAD BOX', 4, .14, .32, '#b7302a', '900', PALO); });
  /* sala del café y del gimnasio, vistas por el vidrio */
  const cuadr = (d, n, m, col) => { for (let i = 0; i <= n; i++) d.r(clamp(d.Wm * i / n - .035, 0, d.Wm - .07), 0, .07, d.Hm, col); for (let j = 0; j <= m; j++) d.r(0, clamp(d.Hm * j / m - .035, 0, d.Hm - .07), d.Wm, .07, col); };
  A.add('sala', 4.5, 3.3, 90, d => { d.grad(0, 0, 4.5, 3.3, '#3a3029', '#5b4a3b'); d.luz(0, 0, 4.5, 3.3, '#6b4e2e'); d.r(0, .02, 4.5, .5, '#7a5a3c'); for (let k = 0; k < 6; k++) { const x = .3 + k * .72; d.r(x, 2.35, .03, .9, '#191919'); d.r(x - .1, 2.2, .24, .16, '#ffdf9a'); d.luz(x - .1, 2.2, .24, .16, '#ffe0a0'); } for (let k = 0; k < 4; k++) { const x = .25 + k * 1.1; d.r(x, .7, .72, .06, '#b98a57'); d.r(x + .33, .1, .06, .6, '#26211d'); d.r(x - .05, .1, .22, .85, '#5e4128'); } d.r(1.4, .9, 1.9, .5, '#8b6a47'); cuadr(d, 3, 2, '#1b1c1e'); });
  A.add('gim', 5.6, 3.5, 80, d => { d.grad(0, 0, 5.6, 3.5, '#2b2d30', '#43464a'); d.luz(0, 0, 5.6, 2.2, '#4d5156'); for (let k = 0; k < 5; k++) { d.r(.5 + k * 1.15, .1, .08, 2, '#0f1012'); d.aro(1 + k * 1.05, .5, .3, '#0e0e10', .1); } d.r(.3, 1.9, 5, .07, '#0f1012'); for (let y = 2.2; y < 3.5; y += .11) { d.r(0, y, 5.6, .1, '#d9dad7'); d.r(0, y, 5.6, .02, '#9a9c9a'); } cuadr(d, 4, 1, '#e4e5e2'); });
  A.add('muebles', 5.7, 3.6, 90, d => { d.grad(0, 0, 5.7, 3.6, '#8d857a', '#c9c1b3'); d.luz(0, 0, 5.7, 3.6, '#7b6d56'); d.r(0, 0, 5.7, .35, '#a88f70'); d.r(.4, .3, 2.1, .5, '#d9d4ca'); d.r(.4, .6, 2.1, .55, '#cbc5b9'); d.r(.7, .8, .45, .4, '#3f6f78'); d.r(1.8, .8, .45, .4, '#b9763a'); d.r(3.1, .68, 1.9, .07, '#6d4a2c'); for (const x of [3.2, 4.85]) d.r(x, .2, .06, .5, '#3c2a1c'); d.r(3.7, .75, .3, .45, '#48693a'); d.r(2.7, .2, .04, 2, '#2a2a2a'); d.r(2.5, 2, .44, .4, '#fff0c8'); d.luz(2.5, 2, .44, .4, '#ffe9b0'); d.r(3.4, 1.7, 1.2, .9, '#e9e4d8'); d.r(3.5, 1.8, 1, .7, '#7f8f86'); cuadr(d, 3, 1, '#18191b'); });
  A.add('p30', .6, .6, 128, d => { const c = d.c; for (const [r, k] of [[.29, '#b7302a'], [.22, '#f6f6f2']]) { c.fillStyle = k; c.beginPath(); c.arc(d.X(.3), d.Y(.3), r * d.sx, 0, 6.2832); c.fill(); } d.texto('30', .3, .2, .26, '#141414', '900', PALO); });
  A.add('afA', .9, 1.3, 100, d => { d.r(0, 0, .9, 1.3, '#f3efe2'); d.r(0, .9, .9, .4, VOSC); d.texto('MARTES', .45, 1.03, .17, '#fff', '900', PALO); d.texto('de frutas', .45, .62, .15, '#2b5a2a', 'italic 700', SERIF); d.texto('y verduras', .45, .44, .15, '#2b5a2a', 'italic 700', SERIF); d.luz(0, 0, .9, 1.3, '#2c2c28'); });
  A.add('afB', .9, 1.3, 100, d => { d.grad(0, 0, .9, 1.3, '#e8b04a', '#a5472a'); d.texto('PAN', .45, .72, .28, '#fff8e8', '900', SERIF); d.texto('recién hecho', .45, .5, .12, '#fff8e8', 'italic 400', SERIF); d.luz(0, 0, .9, 1.3, '#2e2416'); });
  A.add('hielo', 1.7, 1.9, 90, d => { d.r(0, 0, 1.7, 1.9, '#e8edf0'); d.r(.06, .1, 1.58, 1.3, '#5f8ea6'); d.luz(.06, .1, 1.58, 1.3, '#34505e'); d.r(.83, .1, .05, 1.3, '#dfe6ea'); d.texto('HIELO', .85, 1.52, .3, '#1c5fa0', '900', PALO); });
  A.add('puertaB', 1, 2.1, 80, d => { d.r(0, 0, 1, 2.1, '#cfcfca'); d.r(.06, 0, .88, 2.04, '#eeeeea'); d.r(.78, .95, .08, .08, '#6b6b68'); });
  A.add('muelle', 6, 3.9, 60, d => { d.r(0, 0, 6, 3.9, '#17191a'); d.grad(0, 0, 6, 1.2, '#2b2c2c', '#17191a'); d.luz(.3, 1, 5.4, 2.4, '#151410'); for (let x = .1; x < 6; x += .24) d.r(x, 0, .06, 3.9, '#85898b'); for (const y of [.1, 1.9, 3.75]) d.r(0, y, 6, .09, '#85898b'); });
  A.add('venta', 1.8, 1.2, 80, d => { d.r(0, 0, 1.8, 1.2, '#d9dad6'); d.grad(.07, .07, 1.66, 1.06, '#2c3940', '#5a6d75'); d.r(.87, .07, .06, 1.06, '#d9dad6'); d.luz(.07, .07, 1.66, 1.06, '#4a4230'); });
  A.add('valla', 7.6, 3.6, 70, d => { d.grad(0, 0, 7.6, 3.6, '#f0b04a', '#2f7d6b'); d.luz(0, 0, 7.6, 3.6, '#6e6552'); const c = d.c; for (const [x, h, k] of [[0, 1.5, '#29685c'], [2.6, 1.9, '#235b51'], [5, 1.4, '#1e4f47']]) { c.fillStyle = k; c.beginPath(); c.moveTo(d.X(x - 1.4), d.Y(0)); c.quadraticCurveTo(d.X(x + 1.2), d.Y(h * 1.7), d.X(x + 4), d.Y(0)); c.fill(); } d.texto('Pereira', 3.8, 1.5, 1.05, '#fffdf2', 'italic 700', SERIF); d.texto('querendona, trasnochadora y morena', 3.8, .85, .32, '#fffdf2', '400', SERIF); });
  A.add('disc', 1.3, 1.3, 96, d => { d.r(0, 0, 1.3, 1.3, '#2a62b0'); d.aro(.6, .45, .27, '#f4f4f0', .07); d.r(.5, .55, .09, .45, '#f4f4f0'); d.r(.5, .52, .38, .08, '#f4f4f0'); d.linea(.86, .55, 1, .22, '#f4f4f0', .08); d.r(.46, 1.05, .17, .15, '#f4f4f0'); });
  A.add('flecha', 1, 3, 64, d => { d.r(.42, 0, .16, 2, '#f1f1ec'); const c = d.c; c.fillStyle = '#f1f1ec'; c.beginPath(); c.moveTo(d.X(.5), d.Y(3)); c.lineTo(d.X(.95), d.Y(1.8)); c.lineTo(d.X(.05), d.Y(1.8)); c.fill(); });
  /* de noche, lo que se ve por estos vidrios es lo mismo, a media luz */
  for (const [k, a] of [['sala', .6], ['gim', .6], ['muebles', .62], ['valla', .6], ['hielo', .5], ['afA', .35], ['afB', .35], ['cf', .4]]) { const q = A.R[k], x = q[0] * A.w, y = (1 - q[3]) * A.h, w = (q[2] - q[0]) * A.w, h = (q[3] - q[1]) * A.h; A.e.fillStyle = '#000'; A.e.fillRect(x, y, w, h); A.e.globalAlpha = a; A.e.drawImage(A.cv, x, y, w, h, x, y, w, h); A.e.globalAlpha = 1; }
  for (let k = 0; k < 2; k++) A.add('equipo' + k, 1.6, 1.1, 60, d => { d.r(0, 0, 1.6, 1.1, '#d5d6d2'); for (let y = .14; y < .95; y += .1) d.r(.12, y, 1.36, .05, k ? '#5b5f60' : '#6d6a62'); d.r(0, 0, .05, 1.1, '#a8a9a5'); });
  return A;
}
/* el lema y los nombres del vecino, en letras sueltas: transparencia suave, para que no se deshaga de lejos */
function lema() { const A = new Lienzo(1536, 330); A.add('lema', 11.6, 1.15, 130, d => { for (const [c, k] of [[d.c, '#f6f5f0'], [d.e, '#d8d4c8']]) { c.fillStyle = c.strokeStyle = k; c.lineWidth = .018 * d.sy; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '700 ' + Math.round(.8 * d.sy) + 'px ' + SERIF; c.fillText(LEMA, d.X(5.8), d.Y(.32)); c.strokeText(LEMA, d.X(5.8), d.Y(.32)); } });
  for (const [k, w, h, t] of [['living', 9, .8, 'AMBIENTE LIVING'], ['gourmet', 3, .34, 'AMBIENTE GOURMET']]) A.add(k, w, h, 110, d => { for (const c of [d.c, d.e]) { c.fillStyle = '#e9e9e6'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '400 ' + Math.round(h * .74 * d.sy) + 'px ' + PALO; c.fillText(t, d.X(w / 2), d.Y(h * .22)); } }); return A; }
/* lo de adentro, que tiene luz propia: góndolas surtidas, neveras, vinos, pan y avisos */
function surtido() {
  const A = new Lienzo(2048, 1024), R = rnd(4007), dos = (d, x, y, a, b, k, f) => { d.r(x, y, a, b, k); d.luz(x, y, a, b, k); if (f) d.r(x, y, a, b, 'rgba(0,0,0,0)'); };
  const K = [['#c33a2c', '#e7b32a', '#2f6fb3', '#f1efe6', '#3d8b45', '#e27a2b'], ['#f1efe6', '#8cc3dc', '#5b3d8a', '#e5a3b8', '#2f8f8a', '#d9d9d4'], ['#8a5a2b', '#d9a441', '#5d2f1f', '#e9d7b0', '#b23a2e', '#3f6b3a'], ['#2f6b3c', '#a3c24a', '#d43d2f', '#f0c230', '#6b2f5c', '#e8e4d4']];
  for (let v = 0; v < 4; v++) A.add('gon' + v, 4, 1.9, 110, d => { dos(d, 0, 0, 4, 1.9, '#5b5b56'); for (let j = 0; j < 5; j++) { const y = .1 + j * .36; dos(d, 0, y - .05, 4, .05, '#e9e9e4'); let x = .03; while (x < 3.92) { const a = .07 + R() * .11, n = 2 + (R() * 4) | 0, h = .17 + R() * .12, k = K[v][(R() * 6) | 0], e = K[v][(R() * 6) | 0]; for (let i = 0; i < n && x < 3.92; i++, x += a) { dos(d, x, y, a * .9, h, k); dos(d, x, y + h * .3, a * .9, h * .28, e); } } for (let q = .2; q < 4; q += .5) dos(d, q, y - .045, .14, .04, R() < .3 ? '#d9342b' : '#f4e14a'); } });
  A.add('nev', 4, 2.1, 100, d => { dos(d, 0, 0, 4, 2.1, '#cfd4d6'); for (let i = 0; i < 4; i++) { dos(d, i + .05, .2, .9, 1.7, '#b8ccd4'); for (let j = 0; j < 5; j++) for (let x = i + .09; x < i + .88; x += .1) dos(d, x, .24 + j * .33, .085, .18 + R() * .09, ['#f4f4f0', '#d9e6ee', '#c33a2c', '#2f6fb3', '#e7b32a', '#8cc36a'][(R() * 6) | 0]); dos(d, i + .9, .7, .03, .7, '#3b4042'); } dos(d, 0, 1.92, 4, .18, '#2f8f4a'); });
  A.add('vino', 4, 2.3, 100, d => { dos(d, 0, 0, 4, 2.3, '#4a3020'); for (let j = 0; j < 5; j++) { const y = .1 + j * .44; dos(d, 0, y - .06, 4, .06, '#8a5f3c'); for (let x = .04; x < 3.94; x += .1) { const k = ['#2a3b20', '#3d1420', '#1c2618', '#6b4a1a', '#7f8f5a'][(R() * 5) | 0]; dos(d, x, y, .075, .24, k); dos(d, x + .023, y + .24, .028, .09, k); dos(d, x + .006, y + .07, .062, .1, R() < .5 ? '#e9e0c8' : '#c9a24a'); } } });
  A.add('pan', 5, 1.5, 100, d => { dos(d, 0, 0, 5, 1.5, '#4d3624'); for (let j = 0; j < 3; j++) { const y = .1 + j * .47; dos(d, 0, y - .06, 5, .06, '#c79a62'); for (let x = .06; x < 4.8; x += .26) { const k = ['#c98a45', '#b87434', '#dca45c', '#a5642c'][(R() * 4) | 0]; for (const c of [d.c, d.e]) { c.fillStyle = k; c.beginPath(); c.ellipse(d.X(x + .12), d.Y(y + .1), .12 * d.sx, .1 * d.sy, 0, 0, 6.2832); c.fill(); } } } });
  const rot = (k, w, h, t, fondo, col, est, fam, al) => A.add(k, w, h, 90, d => { dos(d, 0, 0, w, h, fondo); for (const c of [d.c, d.e]) { c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = est + ' ' + Math.round(al * d.sy) + 'px ' + fam; c.fillText(t, d.X(w / 2), d.Y(h * .47)); } });
  rot('rPan', 5, .8, 'Panadería artesanal', '#3b2a1d', '#f1e2c0', 'italic 700', SERIF, .5); rot('rFru', 5, .8, 'Frutas y verduras', '#2f6b3c', '#f6f4e6', 'italic 700', SERIF, .5); rot('rVin', 4, .7, 'Vinos y licores', '#4a1822', '#f0dcc0', 'italic 700', SERIF, .46); rot('rLac', 4, .7, 'Lácteos y carnes', '#e9e9e4', '#1f5a34', '700', PALO, .4); for (let k = 1; k < 6; k++) rot('c' + k, .5, .5, '' + k, VERDE, '#ffffff', '900', PALO, .42);
  A.add('saco', .8, .7, 100, d => { dos(d, 0, 0, .8, .7, '#b7996a'); for (let k = 0; k < 90; k++) d.r(R() * .78, R() * .68, .03, .012, 'rgba(70,50,20,.25)'); dos(d, 0, .2, .8, .06, '#b7302a'); dos(d, 0, .3, .8, .06, '#2f7a3c'); });
  A.add('ofer', 1.1, .7, 90, d => { dos(d, 0, 0, 1.1, .7, '#f2d21e'); for (const c of [d.c, d.e]) { c.fillStyle = '#c22a22'; c.textAlign = 'center'; c.font = '900 ' + Math.round(.23 * d.sy) + 'px ' + PALO; c.fillText('OFERTA', d.X(.55), d.Y(.24)); } });
  return A;
}

/* ───────── la obra ───────── */
export function buildCarulla() {
  if (!CARU.pad) return;
  const O = new Obra('carulla-pinares'), D = new Obra('carulla-detalle'), I = new Obra('carulla-salon'), F = new Obra('carulla-fruta'), T = O.T, SL = O.S, R = rnd(2609), M = materiales(), A = calcas(), S = surtido(), AL = lema(), mlema = AL.mat(.9), cal = A.mat(.9), lum = S.mat(.9), K = kit(O), { p3, rotulo } = K, H = h => ZP + h, zs = p => suelo(p[0], p[1]);
  lum.emissiveIntensity = .55; delete lum.userData.night; TRK.nightMats = (TRK.nightMats || []).concat([cal, mlema, M.claraboya]); mlema.transparent = true; mlema.alphaTest = .02; mlema.depthWrite = false;
  const Bc = D.buf(cal, false), Bi = I.buf(lum, false), LUCES = [], eje = { uv: UV };
  /* paño vertical (lo de fuera a la derecha de a → b), caja alineada con el edificio, tapa horizontal y aviso */
  const cara = (o, m, u0, v0, u1, v1, z0, z1, t) => K.pano(o.buf(m), P(u0, v0), P(u1, v1), z0, z1, z1, t || 4);
  const cubo = (o, m, u0, v0, u1, v1, z0, z1, s) => box(o.parts, P((u0 + u1) / 2, (v0 + v1) / 2), z0, Math.abs(u1 - u0), Math.abs(v1 - v0), z1 - z0, DU, m, s);
  const tapa = (o, Q, z, m, t) => o.tapa(PL(Q), null, z, m, t || 4, eje);
  const rot = (k, u, v, n, z0, w, h, e) => { const p = P(u, v), q = [p[0] + n[0] * (e || .04), p[1] + n[1] * (e || .04)]; rotulo(Bc, A, k, q, n, w || A.m[k][0], h || A.m[k][1], z0); };
  const rotI = (k, u, v, n, z0, w, h, e) => { const p = P(u, v), q = [p[0] + n[0] * (e || .03), p[1] + n[1] * (e || .03)]; rotulo(Bi, S, k, q, n, w || S.m[k][0], h || S.m[k][1], z0); };
  const elLema = (u, v, n, z0, k = 'lema') => { const p = P(u, v); rotulo(O.buf(mlema, false, 3), AL, k, [p[0] + n[0] * .05, p[1] + n[1] * .05], n, AL.m[k][0], AL.m[k][1], z0); };
  /* vitrina de nu × nz cuadros */
  const vitrina = (o, m, u0, v0, u1, v1, z0, z1, nu, nz) => o.buf(m, false, 4).quad(p3(P(u0, v0), z0), p3(P(u1, v1), z0), p3(P(u1, v1), z1), p3(P(u0, v0), z1), [0, 0, nu, 0, nu, nz, 0, nz]);
  const losa = (Q, dz, m, t, L) => O.losa(PL(Q), null, dz, m, t, null, L || 3);

  /* ── 1. muros del almacén ── */
  /* frente: panel gris al occidente, persianas, vitrinas, puerta y vitrinas; arriba, el antepecho marrón */
  const ZT = 7, PU0 = 31.4, PU1 = 35.6;
  cara(O, M.gris, 5.5, VF, 0, VF, H(-1), H(6.2), 3); cara(O, M.mar, 44, VF, 5.5, VF, H(3), H(ZT)); cara(O, M.mar, 5.5, VF, 5.5, VF - .5, H(6.2), H(ZT));
  cara(O, M.pers, 21, VF, 5.5, VF, H(-1), H(3), 1.2); for (const u of [5.6, 9.4, 13.2, 17, 20.9]) cubo(O, M.mar, u - .18, VF - .15, u + .18, VF + .12, H(-1), H(3));
  const zoc = (u0, u1) => { cubo(O, M.mar, u0, VF - .12, u1, VF + .1, H(-1), H(.4)); vitrina(D, M.vit, u1, VF, u0, VF, H(.4), H(3), Math.round((u1 - u0) / 1.25), 2); for (const u of [u0, u1]) cubo(O, M.mar, u - .14, VF - .14, u + .14, VF + .12, H(-1), H(3)); };
  zoc(21, 26.2); zoc(26.2, PU0); zoc(PU1, 44);
  cubo(O, M.negro, PU0, VF - .16, PU1, VF + .16, H(2.55), H(3)); for (const u of [PU0 - .02, PU1 + .02]) cubo(O, M.negro, u - .1, VF - .18, u + .1, VF + .18, H(-.4), H(2.6));
  for (const [a, b] of [[PU0 + .1, PU0 + .95], [PU1 - .95, PU1 - .1]]) vitrina(D, M.vitN, b, VF - .1, a, VF - .1, H(.02), H(2.55), 1, 1);   /* las hojas corridas, abiertas */
  { cubo(O, M.verde, 1.2, VF - .02, 4.2, VF + .14, H(1.6), H(3.9)); rot('venta', 2.7, VF, DV, H(1.8), 2.6, 1.9, .16); }
  /* torre del aviso */
  { const a = 44, b = 50, v0 = 19.6, v1 = 27.7, z = 10.2, zb = H(-3.2), w = [45, 49], hz = [.3, 5.1];
    cara(O, M.mar, b, v1, w[1], v1, zb, H(z)); cara(O, M.mar, w[0], v1, a, v1, zb, H(z)); cara(O, M.mar, w[1], v1, w[0], v1, zb, H(hz[0])); cara(O, M.mar, w[1], v1, w[0], v1, H(hz[1]), H(z));
    const v = [21.4, 25.8]; cara(O, M.mar, b, v0, b, v[0], zb, H(z)); cara(O, M.mar, b, v[1], b, v1, zb, H(z)); cara(O, M.mar, b, v[0], b, v[1], zb, H(hz[0])); cara(O, M.mar, b, v[0], b, v[1], H(hz[1]), H(z));
    cara(O, M.mar, a, v0, b, v0, H(4.8), H(z)); cara(O, M.mar, a, v1, a, v0, H(4.8), H(z)); cara(O, M.mar, a, v1, a, VF, zb, H(4.8)); cara(O, M.mar, UE, v0, b, v0, zb, H(4.8)); tapa(O, R4(a, v0, b, v1), H(z - .35), M.pers, 3); cubo(O, M.osc, a - .06, v1 - .1, b + .06, v1 + .1, H(z), H(z + .12)); cubo(O, M.osc, b - .1, v0, b + .1, v1, H(z), H(z + .12));
    /* los dos ventanales de cuadrícula blanca en su marco verde */
    const g = .36, s = .28; for (const [x0, x1] of [[w[0] - g, w[0]], [w[1], w[1] + g]]) cubo(O, M.verde, x0, v1 - .1, x1, v1 + s, H(hz[0] - g), H(hz[1] + g)); for (const y of [hz[0] - g, hz[1]]) cubo(O, M.verde, w[0], v1 - .1, w[1], v1 + s, H(y), H(y + g));
    for (const [x0, x1] of [[v[0] - g, v[0]], [v[1], v[1] + g]]) cubo(O, M.verde, b - .1, x0, b + s, x1, H(hz[0] - g), H(hz[1] + g)); for (const y of [hz[0] - g, hz[1]]) cubo(O, M.verde, b - .1, v[0], b + s, v[1], H(y), H(y + g));
    vitrina(D, M.vit, w[1], v1, w[0], v1, H(hz[0]), H(hz[1]), 4, 5); vitrina(D, M.vit, b, v[0], b, v[1], H(hz[0]), H(hz[1]), 4, 5);
    const oval = (u, vv, n, e) => { const c = P(u, vv), m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .3, 44), M.vosc); m.scale.set(e, 1, e * .536); const N = new THREE.Vector3(n[0], 0, -n[1]), X = new THREE.Vector3(0, 1, 0).cross(N); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, N, X.clone().cross(N))); m.position.set(c[0] + n[0] * .15, H(7.75), -(c[1] + n[1] * .15)); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); rot('ovalo', u, vv, n, H(7.75) - e * .54, e * 2, e * 1.08, .32); };
    oval(47, v1, DV, 2.72); oval(b, 23.7, DU, 2.72); }
  /* marquesina verde: frente de lámina, visera de aluminio, cielo raso con su línea de luz y reflectores encima */
  { const a = 5.5, b = 44, v = 30.5, z0 = 3.2, z1 = 4.2; cara(O, M.verde, b, v, a, v, H(z0), H(z1), 4); cara(O, M.verde, a, v, a, VF, H(z0), H(z1), 4); cara(O, M.verde, b, VF, b, v, H(z0), H(z1), 4); tapa(O, R4(a, VF, b, v), H(z0), M.crema, 4); tapa(O, R4(a - .05, VF, b + .05, v + .12), H(z1 + .02), T.met, 2.4); cubo(O, M.alu, a - .06, v - .02, b + .06, v + .14, H(z1 - .1), H(z1 + .08));
    for (let u = 8; u < 43; u += 3.5) cubo(D, D.M.luz, u - .8, 28.8, u + .8, 28.95, H(z0 - .04), H(z0 + .02), false); for (let u = 8; u < 43; u += 5) { cubo(D, M.osc, u - .16, 29.7, u + .16, 29.95, H(z1 + .22), H(z1 + .46)); beam(D.parts, p3(P(u, 29.85), H(z1)), p3(P(u, 29.85), H(z1 + .25)), .05, .05, M.osc, false); } for (let u = 10; u < 44; u += 8) LUCES.push([...P(u, 29.4), H(-.2), 5]);
    elLema(32.2, VF, DV, H(5.3)); }
  /* costado de la calle 9: hormigón, franja verde, ventana corrida, franja verde y muro blanco, que baja con la calle */
  { const b = 19.6, z = -6; cara(O, M.hor, UE, VS, UE, b, H(4.3), H(ZT), 6); cara(O, M.verde, UE, 9.2, UE, b, H(3.6), H(4.3), 4); cara(O, M.verde, UE, 9.2, UE, b, H(.5), H(1), 4); cara(O, M.blanco, UE, 8.4, UE, b, H(z), H(.5), 3); vitrina(D, M.vit, UE, 9.2, UE, b, H(1), H(3.6), 8, 2); for (let v = 9.2; v < b; v += 2.6) cubo(O, M.crema, UE - .1, v - .06, UE + .08, v + .06, H(1), H(3.6)); cubo(O, M.crema, UE - .1, 9.2, UE + .14, b, H(3.55), H(3.62)); cubo(O, M.verde, UE - .02, 9.2, UE + .12, b, H(4.24), H(4.34)); elLema(UE, 13.8, DU, H(5.1)); }
  /* esquina de la carrera 18: antepecho más alto, ventanal con marco verde y, abajo, el café */
  { const a = 40, b = UE, c = 8.4, zz = 8.4, g = .36, f = [41.2, 48.4], e = [.9, 7.4], hz = [.7, 5.4]; const paño = (o, m, s0, s1, w, zb) => { const q = (x, y, z0, z1) => (o ? cara(O, m, x, VS, y, VS, z0, z1, 6) : cara(O, m, b, x, b, y, z0, z1, 6)); q(s0, w[0], zb, H(zz)); q(w[1], s1, zb, H(zz)); q(w[0], w[1], zb, H(hz[0])); q(w[0], w[1], H(hz[1]), H(zz)); };
    paño(1, M.hor, a, b, f, H(-1.5)); paño(0, M.hor, VS, c, e, H(-1.5)); cara(O, M.hor, a, c, a, VS, H(5.8), H(zz), 6); cara(O, M.hor, b, c, a, c, H(5.8), H(zz), 6); tapa(O, R4(a, VS, b, c), H(zz - .5), T.losa, 8);
    vitrina(D, M.vit, f[0], VS, f[1], VS, H(hz[0]), H(hz[1]), 6, 4); vitrina(D, M.vit, b, e[0], b, e[1], H(hz[0]), H(hz[1]), 6, 4);
    for (const y of [hz[0] - g, hz[1]]) { cubo(O, M.verde, f[0] - g, VS - .3, f[1] + g, VS + .1, H(y), H(y + g)); cubo(O, M.verde, b - .1, e[0] - g, b + .3, e[1] + g, H(y), H(y + g)); } for (const x of [f[0] - g, f[1]]) cubo(O, M.verde, x, VS - .3, x + g, VS + .1, H(hz[0]), H(hz[1])); for (const y of [e[0] - g, e[1]]) cubo(O, M.verde, b - .1, y, b + .3, y + g, H(hz[0]), H(hz[1]));
    /* Cafeto: vidrieras a la carrera y a la calle, columna blanca, toldo, terraza de madera con baranda y mesas */
    cara(O, M.negro, a, VS, b, VS, H(-6), H(-1.5)); cara(O, M.negro, b, VS, b, c, H(-6), H(-1.5)); for (const u of [42.2, 47]) rot('sala', u, VS, NV, H(-5)); rot('sala', b, 2.9, DU, H(-4.45), 5.6, 2.9); cubo(O, M.blanco, b - .4, VS - .3, b + .3, VS + .4, H(-6.4), H(-1.5));
    const tol = (p, q, n) => { const B = O.buf(M.negro), o = 1.5, m = [p[0] + n[0] * o, p[1] + n[1] * o], r = [q[0] + n[0] * o, q[1] + n[1] * o]; B.quad(p3(m, H(-2.2)), p3(r, H(-2.2)), p3(q, H(-1.62)), p3(p, H(-1.62)), [0, 0, 1, 0, 1, 1, 0, 1]); B.quad(p3(m, H(-2.45)), p3(r, H(-2.45)), p3(r, H(-2.2)), p3(m, H(-2.2)), [0, 0, 1, 0, 1, 1, 0, 1]); }; tol(P(a + .2, VS), P(b, VS), NV); tol(P(b, .1), P(b, 6.6), DU);
    rot('cafeto', 44.6, VS, NV, H(-1.4), 4.6, .8, .08); cubo(O, M.negro, b, 1.2, b + .1, 5.8, H(-1.4), H(-.6)); rot('cafeto', b, 3.5, DU, H(-1.4), 4.6, .8, .13);
    const zt = zs(P(44.5, -2)) + .16; cubo(O, M.mad, a + .2, -3.4, b - .2, VS, zt - .7, zt); for (let u = a + .3; u <= b - .2; u += 1.5) if (u < 43 || u > 45) cubo(D, M.negro, u - .03, -3.38, u + .03, -3.32, zt, zt + .95); for (const [x, y] of [[a + .3, 43], [45, b - .2]]) for (const h of [.5, .95]) beam(D.parts, p3(P(x, -3.35), zt + h), p3(P(y, -3.35), zt + h), .05, .05, M.negro);
    for (const u of [41.5, 46.4, 48.2]) { cyl(D.parts, P(u, -2.1), zt, .04, .04, .72, M.negro, 6); cyl(D.parts, P(u, -2.1), zt + .72, .38, .38, .04, M.mad, 14); for (const s of [-.65, .65]) { cubo(D, M.mad, u + s - .2, -2.3, u + s + .2, -1.9, zt + .42, zt + .47); cubo(D, M.mad, u + s * 1.28 - .02, -2.3, u + s * 1.28 + .02, -1.9, zt, zt + .9); } } LUCES.push([...P(44.6, -2.6), zt - .3, 5]); }
  /* espalda: placas de hormigón de dos pisos, con el gimnasio, las rejillas, la puerta de servicio y el muelle de carga */
  { cara(O, M.hor, 0, VS, 40, VS, H(-7.4), H(ZT), 6); const zc = u => zs(P(u, -1.6));
    for (const u of [29.4, 35.6]) { cubo(O, M.blanco, u - 3, VS - .12, u + 3, VS + .05, zc(u) + 3.5, zc(u) + 3.7); rot('gim', u, VS, NV, zc(u) + .02); } cubo(O, M.crema, 26.2, VS - .22, 38.8, VS, zc(32) + 3.75, zc(32) + 5.05); rot('cf', 32.5, VS - .22, NV, zc(32) + 3.8);
    for (const u of [13.5, 18.5, 23.2]) { cubo(O, M.pers, u - 1.9, VS - .06, u + 1.9, VS, H(-1.9), H(-1.1)); cubo(O, M.pers, u - 1.9, VS - .06, u + 1.9, VS, H(3.6), H(4.2)); }
    rot('puertaB', 11.4, VS, NV, zc(11.4) + .55, 1, 2.1); { const z = zc(11.4) + .55; cubo(O, O.M.hormigon, 10.4, -2.2, 12.6, VS, z - 1.6, z); const n = 8; for (let k = 0; k < n; k++) cubo(O, O.M.hormigon, 12.6 + k * .9, -2.2, 13.5 + k * .9, VS, z - 1.8, z - (k + 1) * .07); for (const h of [.5, .95]) { beam(D.parts, p3(P(10.4, -2.15), z + h), p3(P(12.6, -2.15), z + h), .05, .05, M.crema); beam(D.parts, p3(P(12.6, -2.15), z + h), p3(P(19.8, -2.15), z + h - .56), .05, .05, M.crema); } for (let u = 10.4; u < 20; u += 1.2) { const q = z - Math.max(0, u - 12.6) * .078; cubo(D, M.crema, u - .025, -2.18, u + .025, -2.12, q - .2, q + .95); } }
    rot('muelle', 4.6, VS, NV, zc(4.6) + .05); for (const u of [1.4, 7.8]) cubo(O, M.amar, u - .12, VS - .3, u + .12, VS, zc(4.6) - .4, zc(4.6) + 1.1); cubo(O, M.crema, 1.2, VS - .9, 8, VS, zc(4.6) + 4.05, zc(4.6) + 4.2); }
  cara(O, M.hor, 0, VF, 0, VS, H(-7.4), H(6.2), 6);
  /* cubierta: dos faldones de lámina blanca, canales y equipos de aire en hileras */
  { const B = O.buf(T.met), vm = 13.2, ze = 5.55, zr = 6.35, q = (u, v, z) => p3(P(u, v), H(z)), f = (u0, u1, v0, z0, v1, z1) => B.quad(q(u0, v0, z0), q(u1, v0, z0), q(u1, v1, z1), q(u0, v1, z1), [u0 / 2.4, v0 / 2.4, u1 / 2.4, v0 / 2.4, u1 / 2.4, v1 / 2.4, u0 / 2.4, v1 / 2.4]);
    f(.05, 40, VS + .1, ze, vm, zr); f(.05, 44, vm, zr, VF - .1, ze); f(40, UE - .05, 8.4, 6.08, vm, zr); f(44, UE - .05, vm, zr, 19.6, 6);
    for (const [a, b, c, d] of [[0, VS, 40, VS], [5.5, VF, 44, VF], [UE, 8.4, UE, 19.6]]) cubo(O, M.alu, Math.min(a, c) - (a === c ? .14 : 0), Math.min(b, d) - (b === d ? .14 : 0), Math.max(a, c) + (a === c ? .14 : 0), Math.max(b, d) + (b === d ? .14 : 0), H(ZT), H(ZT + .07)); cubo(O, M.alu, 0, VF - .1, 5.5, VF + .1, H(6.2), H(6.27)); cubo(O, M.alu, -.1, VS, .1, VF, H(6.2), H(6.27));
    let k = 0; for (const [v, L] of [[7.6, [6, 12.5, 19, 25.5, 32, 38]], [18.6, [4.5, 11, 17.5, 24, 30.5, 37, 42]]]) for (const u of L) { const z = 6.35 - Math.abs(v - vm) * .06, e = k++ % 2; cubo(O, M.osc, u - .9, v - .9, u + .9, v + .9, H(z - .3), H(z + .15)); cubo(O, M.crema, u - .8, v - .8, u + .8, v + .8, H(z + .15), H(z + 1.25)); for (const n of [DU, DV, NU, NV]) { const p = P(u, v); rotulo(Bc, A, 'equipo' + e, [p[0] + n[0] * .82, p[1] + n[1] * .82], n, 1.6, 1.05, H(z + .17)); } cyl(D.parts, P(u, v), H(z + 1.25), .5, .42, .22, M.osc, 12); }
    for (const u of [16, 28]) cubo(O, M.alu, u - .3, 9, u + .3, 17.2, H(6.25), H(6.75)); }

  /* ── 2. suelos de afuera ── */
  losa(R4(-3, 30.4, 53.6, 46), .05, SL.asf, 6); losa([[-2.9, 46], [3.3, 46], [3.3, 49.4], [-2.9, 49.4]], .05, SL.asf, 6); losa(R4(53.6, 34.8, 56, 40.8), .06, SL.asf, 6, 1.5); losa(R4(LU0 + .5, 34, -3, 46), .05, SL.asf, 6);
  losa(R4(0, VF, 50, 30.4), .17, SL.con, 3); losa(R4(LU0, LV, LU1, 34), .17, SL.con, 3); losa(R4(LU1, 10.5, 0, 30.4), .05, SL.con, 3); losa(R4(50, VF, 53.6, 34.8), .08, SL.pas, 4); losa(R4(3.3, 46, 53.6, 51.2), .1, SL.pas, 4); losa(R4(LU0 + .5, 46, -2.9, 51.2), .1, SL.pas, 4); losa(R4(31.9, 46, 35.1, 50), .15, SL.con, 3);
  /* el acceso sube al andén de la avenida, lo cruza y baja a la calzada; el sendero peatonal llega al andén */
  { const cuesta = (u0, u1, T, m, t) => { const B = O.bs(m), n = Math.ceil((u1 - u0) / 1.6), q = (u, [v, dz, av]) => { const p = P(u, v); return p3(p, (av ? PINA.nivel(PINA.st(p[0], p[1], 40)[0], p[0], p[1]) : zs(p)) + dz); }; for (let k = 1; k < T.length; k++) for (let i = 0; i < n; i++) { const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n), c = T[k - 1], d = T[k]; B.quad(q(a, c), q(b, c), q(b, d), q(a, d), [a / t, c[0] / t, b / t, c[0] / t, b / t, d[0] / t, a / t, d[0] / t]); } }, vk = u => { const p = P(u, 55), q = PINA.st(p[0], p[1], 40), a = PINA.pt(q[0], -8.35); return UV(a[0], a[1])[1]; }, v1 = vk(0);
    cuesta(-2.9, 3.3, [[49.4, .05], [51.6, .365, 1], [53, .365, 1], [v1 - 1.4, .365, 1], [v1 - .25, .365, 1], [v1 + .5, .165, 1]], SL.asf, 6); cuesta(31.9, 35.1, [[50, .15], [51.5, .365, 1], [52.4, .365, 1]], SL.con, 3); }
  losa(R4(UE, 0, 51.9, VF), .08, SL.pas, 4, 2); losa(R4(51.9, -5.4, 53.6, 34.8), .1, SL.con, 3, 2); losa(R4(-5, -5.4, 51.9, VS), .1, SL.con, 3, 2); losa(R4(UE, -.6, 51.9, 0), .1, SL.con, 3, 2); losa(R4(LU0, -5.4, -5, -.9), .08, SL.pas, 4, 2); losa(R4(20.6, -3.6, 25.8, -.8), .14, SL.pas, 4, 2);
  /* sardineles: banda vertical de color, siguiendo el piso */
  const YA = tinte('#e3b51f'), GR = tinte('#b8b6ae'), BL = tinte('#f3f3ee'), AZ = tinte('#2a62b0'), Bp = O.buf(M.pint, false, 3);
  const sard = (u0, v0, u1, v1, h, col) => { const L = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(L / 2.4), dx = (u1 - u0) / L, dy = (v1 - v0) / L, w = .09, q = (t, s, z) => { const u = lerp(u0, u1, t), v = lerp(v0, v1, t); return p3(P(u - dy * s, v + dx * s), zs(P(u, v)) + z); }; for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, c = col || (k % 2 ? YA : GR); Bp.quad(q(a, -w, -.1), q(b, -w, -.1), q(b, -w, h), q(a, -w, h), null, c); Bp.quad(q(b, w, -.1), q(a, w, -.1), q(a, w, h), q(b, w, h), null, c); Bp.quad(q(a, -w, h), q(b, -w, h), q(b, w, h), q(a, w, h), null, c); } };
  sard(0, 30.4, 50, 30.4, .19, YA); sard(50, 30.4, 50, 34.8, .19, YA); sard(50, 34.8, 53.6, 34.8, .19, YA); sard(3.3, 46, 31.9, 46, .2, YA); sard(35.1, 46, 53.6, 46, .2, YA); sard(53.6, 40.8, 53.6, 46, .2, YA); sard(3.3, 46, 3.3, 51.6, .2, YA); sard(-2.9, 46, -2.9, 51.6, .2, YA); sard(LU0, 34, LU1, 34, .19, YA); sard(LU1, 30.4, LU1, 34, .19, YA); sard(LU0 + .5, 46, -2.9, 46, .2, YA); sard(UE + .1, 0, 51.9, 0, .16, GR); sard(51.9, 0, 51.9, 26.8, .16, GR);
  /* pintura: rayas sobre el asfalto */
  const raya = (u0, v0, u1, v1, w, col, dz) => { const L = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(L / 2.5), dx = (u1 - u0) / L * w / 2, dy = (v1 - v0) / L * w / 2, q = (t, s) => { const u = lerp(u0, u1, t) - dy * s, v = lerp(v0, v1, t) + dx * s, p = P(u, v); return p3(p, zs(p) + (dz || .07)); }; for (let k = 0; k < n; k++) Bp.quad(q(k / n, -1), q((k + 1) / n, -1), q((k + 1) / n, 1), q(k / n, 1), [0, k, .2, k, .2, k + 1, 0, k + 1], col || BL); };
  const piso = (k, u, v, g, w, h) => { const c = Math.cos(g), s = Math.sin(g), q = (a, b) => { const p = P(u + a * c - b * s, v + a * s + b * c); return p3(p, zs(p) + .085); }; Bc.quad(q(-w / 2, -h / 2), q(w / 2, -h / 2), q(w / 2, h / 2), q(-w / 2, h / 2), A.uv(k)); };
  const PLA = 2.5, sitio = [];   /* plazas: [u, v, sentido] */
  const fila = (u0, n, v0, v1, dir, disc) => { for (let i = 0; i <= n; i++) raya(u0 + i * PLA, v0, u0 + i * PLA, v1, .11); for (let i = 0; i < n; i++) { const u = u0 + (i + .5) * PLA, vt = dir > 0 ? v1 - .55 : v0 + .55; cubo(D, M.amar, u - .85, vt - .08, u + .85, vt + .08, zs(P(u, vt)) + .03, zs(P(u, vt)) + .16); if (disc && disc.includes(i)) { raya(u - PLA / 2 + .08, (v0 + v1) / 2, u + PLA / 2 - .08, (v0 + v1) / 2, v1 - v0 - .1, AZ, .06); piso('disc', u, (v0 + v1) / 2, dir > 0 ? 0 : Math.PI, 1.5, 1.5); } sitio.push([u, (v0 + v1) / 2 + dir * .1, dir, disc && disc.includes(i)]); } };
  fila(6.4, 10, 30.6, 35.4, -1, [9]); fila(35.6, 5, 30.6, 35.4, -1, [0, 1]); fila(4.3, 9, 41, 45.9, 1); fila(35.8, 6, 41, 45.9, 1);
  for (let k = 0; k < 6; k++) raya(31.6 + .0, 35.7 + k * .95 + .25, 35.4, 35.7 + k * .95 + .25, .5); raya(31.9, 30.6, 31.9, 35.4, .11); raya(35.2, 30.6, 35.2, 35.4, .11); for (let k = 0; k < 6; k++) raya(-2.6 + k * 1.05, 47.4, -2.6 + k * 1.05, 49.8, .5);
  for (const [u, g] of [[12, Math.PI / 2], [22, Math.PI / 2], [44, Math.PI / 2], [51.6, -Math.PI / 2]]) piso('flecha', u, 38.3, g, .9, 2.7); piso('flecha', -1.4, 44, Math.PI, .9, 2.7); piso('flecha', 1.8, 44, 0, .9, 2.7);
  for (let k = 0; k < 7; k++) raya(27.1 + k * .8, 42.6, 27.6 + k * .8, 45.8, .07);   /* bahía de motos, en oblicuo */
  for (let i = 0; i <= 8; i++) { const u = LU0 + 1.5 + i * 2.6; raya(u, 34.2, u, 39, .1, YA); if (i < 8 && u < -8) sitio.push([u + 1.3, 36.6, -1]); } piso('flecha', -14, 42.6, Math.PI / 2, .9, 2.7); piso('flecha', -24, 42.6, Math.PI / 2, .9, 2.7);
  /* carros: en las plazas, en la bahía de la carrera 18 y uno entrando */
  const carro = (u, v, du, dv) => { const p = P(u, v); poner(p, [DU[0] * du + DV[0] * dv, DU[1] * du + DV[1] * dv], zs(p) + .07); CARU.carros++; };
  for (const [u, v, d, dis] of sitio) if (R() < (dis ? .25 : .7)) carro(u, v, 0, R() < .75 ? d : -d); for (const [u, d] of [[22.6, 1], [27.4, 1], [33, 1], [36.2, -1]]) carro(u, -4.1, d, 0); carro(-1.4, 41, .1, -1); carro(17, 38.2, 1, 0); carro(-2.6, 21, 0, -1);
  { const L = [], z = p => zs(p) + .07; for (let k = 0; k < 6; k++) { const p = P(27.7 + k * .8, 44.3); L.push([p, z(p), [DU[0] * .25 + DV[0], DU[1] * .25 + DV[1]]]); } for (let k = 0; k < 6; k++) { const p = P(1 + k * .82, 31.9); L.push([p, z(p), [NV[0] + DU[0] * .15, NV[1] + DU[1] * .15]]); } for (let k = 0; k < 3; k++) { const p = P(39.2 - k * .9, -2.4); L.push([p, z(p), DV]); } const g = motosQuietas(L, 'carulla-motos'); for (const m of g) { m.userData.lejos = 260; O.extra.push(m); } }
  /* postes de luz, valla de dos caras, señal, conos, bolardos y baranda del callejón */
  for (const [u, v, n] of [[6, 47, NV], [25.6, 47, NV], [44.8, 47, NV], [-17, 47.2, NV]]) { K.luminaria(P(u, v), zs(P(u, v)), n, 7.4, 1.9, O.M.poste); LUCES.push([...P(u, v - 3), zs(P(u, v - 3)) - .2, 10]); }
  { const c = P(50.6, 49.2), z = zs(c), d = [.8, -.6], n = [.6, .8]; cyl(O.parts, c, z - .5, .34, .28, 7.6, O.M.poste, 14); box(O.parts, c, z + 7, 7.8, .5, 3.8, d, M.osc); for (const s of [1, -1]) rotulo(Bc, A, 'valla', [c[0] + n[0] * .28 * s, c[1] + n[1] * .28 * s], [n[0] * s, n[1] * s], 7.6, 3.6, z + 7.1); box(O.parts, c, z + 6.7, 7.8, 1.5, .08, d, O.M.poste); }
  { const p = P(4.1, 50.4), z = zs(p); cyl(D.parts, p, z - .2, .035, .035, 2.7, O.M.poste, 8); rot('p30', 4.1, 50.4, DV, z + 1.9, .6, .6, .05); }
  for (const [u, v] of [[-3.6, 45.2], [4, 40.4], [31, 36], [36, 36], [53, 41.4], [-4.4, 33]]) { const p = P(u, v), z = zs(p) + .06; box(D.parts, p, z, .36, .36, .04, DU, M.nar); cyl(D.parts, p, z + .04, .13, .03, .66, M.nar, 10); cyl(D.parts, p, z + .32, .092, .07, .13, M.crema, 10); }
  for (const u of [31.2, 32.6, 34.4, 35.8]) { const p = P(u, 30.1), z = zs(p) + .16; cyl(D.parts, p, z, .07, .07, .8, M.amar, 10); }
  { const z = zs(P(-2.5, 11)); for (const h of [.5, 1]) beam(D.parts, p3(P(LU1 + .1, 10.9), z + h), p3(P(-.1, 10.9), z + h), .06, .06, M.amar); for (let u = LU1 + .15; u < 0; u += 1.2) cubo(D, M.amar, u - .03, 10.87, u + .03, 10.93, z - .3, z + 1); }
  /* bajo la marquesina: canastillas, carritos, carritos de niño, nevera de hielo, asadores, afiches y bancas */
  const carrito = (o, u, v, z, m, k) => { const B = o.buf(M.reja, true), q = (a, b, h) => p3(P(u + a, v + b), z + h), w = .27; for (const s of [-1, 1]) B.quad(q(-.4, w * s, .62), q(.42, w * .8 * s, .5), q(.42, w * .8 * s, .98), q(-.4, w * s, 1), [0, 0, 1, 0, 1, .6, 0, .6]); B.quad(q(-.4, -w, .62), q(.42, -w * .8, .5), q(.42, w * .8, .5), q(-.4, w, .62), [0, 0, 1, 0, 1, .7, 0, .7]); B.quad(q(.42, -w * .8, .5), q(.42, w * .8, .5), q(.42, w * .8, .98), q(.42, -w * .8, .98), [0, 0, .7, 0, .7, .6, 0, .6]); beam(o.parts, q(-.46, -w, 1.03), q(-.46, w, 1.03), .04, .04, m, false); if (k) return; for (const s of [-1, 1]) { beam(o.parts, q(-.38, w * s, .6), q(-.3, w * s, .1), .025, .025, M.alu, false); beam(o.parts, q(-.38, w * s, .22), q(.4, w * .8 * s, .16), .025, .025, M.alu, false); for (const a of [-.36, .4]) cyl(o.parts, P(u + a, v + w * .85 * s), z + .01, .05, .05, .1, M.caucho, 6, false); } };
  { const z = zs(P(28, 28)) + .17; for (let k = 0; k < 9; k++) carrito(D, 22.2 + k * .3, 27.75, z, M.vosc, k % 3 !== 0); for (let k = 0; k < 7; k++) carrito(D, 22.4 + k * .3, 28.55, z, M.vosc, k % 3 !== 0);
    for (let k = 0; k < 3; k++) { const u = 37 + k * 1.15, m = k % 2 ? M.verde : M.rojo; cubo(D, m, u - .4, 27.5, u + .4, 28, z + .15, z + .5); cubo(D, m, u - .38, 27.52, u - .1, 27.98, z + .5, z + .95); cubo(D, m, u + .3, 27.52, u + .4, 27.98, z + .5, z + .7); for (const a of [-.25, .25]) for (const s of [27.5, 28]) { const p = P(u + a, s); cyl(D.parts, p, z, .12, .12, .22, M.caucho, 8, false); } }
    for (const u of [40.6, 41.2, 41.8]) for (let k = 0; k < 6 - ((u * 10) | 0) % 3; k++) cubo(D, k % 2 ? M.verde : M.vosc, u - .27, 27.4, u + .27, 27.9, z + k * .27, z + k * .27 + .25);
    cubo(D, M.crema, 28, 27.3, 29.7, 28.1, z, z + 1.95); rot('hielo', 28.85, 28.1, DV, z + .02); for (const u of [7.6, 8.7]) { cyl(D.parts, P(u, 27.9), z + .75, .3, .3, .22, M.negro, 14); for (const a of [-.2, .2]) cubo(D, M.negro, u + a - .02, 27.88, u + a + .02, 27.92, z - .1, z + .8); }
    for (const [u, k] of [[30.6, 'afA'], [36.5, 'afB'], [43.2, 'afA'], [19.9, 'afB']]) rot(k, u, VF + .12, DV, H(.75)); for (const u of [12, 16.4]) { cubo(D, M.mad, u - .9, 27.5, u + .9, 27.95, z + .4, z + .47); for (const a of [-.7, .7]) cubo(D, M.negro, u + a - .04, 27.55, u + a + .04, 27.9, z - .1, z + .4); } }

  /* ── 3. el local de muebles de al lado: vitrina negra bajo una losa volada, patio de carros con murete a la avenida ── */
  { const a = LU0, b = LU1, zz = 1444.5, z0 = 1429.6, h = x => ZL + x; cara(O, M.negro, b, LV, a, LV, h(3.7), zz, 4); cara(O, M.negro, b, LV, a, LV, h(-1.6), h(.1), 4); const n = 4, w = (b - a) / n; for (let k = 0; k < n; k++) rot('muebles', b - (k + .5) * w, LV, DV, h(.1), w, 3.6, .02);
    cubo(O, M.negro, a - .1, LV - .3, b + .1, 32.2, h(3.7), h(4.75)); cubo(O, M.crema, a + .2, LV, b - .2, 31.9, h(3.66), h(3.71)); elLema(-14, 32.2, DV, h(3.84), 'living'); elLema(-25.4, 32.2, DV, h(4), 'gourmet'); for (const u of [a + .5, -17, b - .5]) cyl(O.parts, P(u, 31.8), h(-.8), .09, .09, 4.5, M.negro, 10); for (let u = a + 3; u < b; u += 4) cubo(D, D.M.luz, u - .14, 30.4, u + .14, 30.7, h(3.62), h(3.67), false); LUCES.push([...P(-22, 31), h(-.4), 6], [...P(-11, 31), h(-.4), 6]);
    cara(O, M.hor, b, VS - .3, b, LV, z0, zz, 6); cara(O, M.hor, a, LV, a, VS - .3, z0, zz, 6); cara(O, M.hor, a, VS - .3, b, VS - .3, z0, zz, 6); for (const u of [-26, -21, -16, -11]) { rot('venta', u, VS - .3, NV, h(1.4), 2.4, 1.3); cubo(O, M.pers, u - 1.5, VS - .36, u + 1.5, VS - .3, h(-2.2), h(-1.4)); }
    tapa(O, R4(a, VS - .3, b, LV), zz - .35, T.met, 2.4); for (let u = -16; u < -6; u += 2.5) cubo(O, M.claraboya, u - .45, 2, u + .45, 26, zz - .36, zz - .3, false); for (const [u0, v0, u1, v1] of [[a - .12, VS - .3, a + .12, LV], [b - .12, VS - .3, b + .12, LV], [a, LV - .12, b, LV + .12], [a, VS - .42, b, VS - .18]]) cubo(O, M.alu, u0, v0, u1, v1, zz, zz + .07);
    const B = O.buf(M.negro); for (let u = a + .5; u < -4; u += 4) { const p = P(u, 50.6), q = P(Math.min(-3.6, u + 4), 50.6); B.wall(p, q, zs(p) + .8, zs(q) + .8, zs(p) - .4, zs(q) - .4, .2, 2); } }

  /* ── 4. el salón ── */
  { const vb = 6, h1 = 4.7, cu = (m, a, b, c, d, z0, z1, s) => cubo(I, m, a, b, c, d, H(z0), H(z1), s || false);
    tapa(I, [[.1, vb], [UE - .05, vb], [UE - .05, 19.6], [49.95, 19.6], [49.95, 27.65], [44, 27.65], [44, VF + .1], [.1, VF + .1]], ZP, M.piso, 4); tapa(I, [[.1, vb], [UE - .05, vb], [UE - .05, 19.6], [44, 19.6], [44, VF - .05], [.1, VF - .05]], H(h1), M.cielo, 1.2); tapa(I, R4(44.05, 19.65, 49.95, 27.65), H(6.2), M.cielo, 1.2);
    cara(I, M.muro, .1, vb, UE, vb, ZP, H(h1)); cara(I, M.muro, .12, vb, .12, VF, ZP, H(h1)); for (const [a, b] of [[.1, 5.6], [5.6, 21]]) cara(I, M.muro, a, VF - .06, b, VF - .06, ZP, H(h1)); cara(I, M.negro, 21, VF - .06, 44, VF - .06, H(3), H(h1)); cara(I, M.negro, 44.04, 19.6, 44.04, 27.6, H(h1), H(6.2)); cara(I, M.negro, 44, 19.64, 50, 19.64, H(h1), H(6.2)); cara(I, M.muro, UE - .06, vb, UE - .06, 9.2, ZP, H(h1)); cara(I, M.muro, UE - .06, 9.2, UE - .06, 19.6, ZP, H(1)); cara(I, M.muro, UE - .06, 9.2, UE - .06, 19.6, H(3.6), H(h1));
    for (const u of [10, 20, 30, 40]) for (const v of [11.2, 21.2]) cu(M.negro, u - .2, v - .2, u + .2, v + .2, 0, h1);
    for (const v of [8.4, 11.6, 14.8, 18, 21.4, 24.6]) for (let u = 3; u < 47; u += 5.4) cu(M.tubo, u - 1.6, v - .06, u + 1.6, v + .06, 4.12, 4.18); for (const v of [8, 13, 18, 23]) cu(M.negro, .5, v - .05, 48.8, v + .05, 4.3, 4.42);
    /* góndolas: diez hileras surtidas por las dos caras, con cabecera */
    for (let k = 0; k < 7; k++) { const u = 5.6 + k * 3.1, v0 = 10, v1 = 20; cu(M.est, u - .06, v0, u + .06, v1, 0, 1.95); cu(M.est, u - .5, v0, u + .5, v1, 0, .1); for (let i = 0; i < 2; i++) { const v = v0 + 2.5 + i * 5; rotI('gon' + (k + i) % 4, u, v, DU, ZP + .1, 5, 1.85, .42); rotI('gon' + (k + i + 2) % 4, u, v, NU, ZP + .1, 5, 1.85, .42); } for (const [v, n] of [[v1, DV], [v0, NV]]) { cu(M.est, u - .5, v - .03, u + .5, v + .03, 0, 1.95); rotI('ofer', u, v, n, H(1.5), .9, .5, .05); } for (const s of [-1, 1]) for (const z of [.46, .82, 1.18, 1.54, 1.95]) cu(M.est, u + s * .22 - .22, v0, u + s * .22 + .22, v1, z - .02, z); }
    /* neveras del fondo, vinos y su aviso */
    for (let k = 0; k < 6; k++) { const u = 5 + k * 4.05; cu(M.inox, u - 2, vb, u + 2, vb + .8, 0, 2.2); rotI('nev', u, vb + .8, DV, ZP + .06); } rotI('rLac', 9, vb, DV, H(3)); rotI('rLac', 21, vb, DV, H(3)); for (let k = 0; k < 2; k++) { const u = 32.5 + k * 4.1; cu(M.mad, u - 2, vb, u + 2, vb + .4, 0, 2.4); rotI('vino', u, vb + .4, DV, ZP + .05); } rotI('rVin', 34.6, vb, DV, H(3));
    /* panadería, al occidente */
    cu(M.mad, .2, 11, .8, 21, 0, 2.6); for (const v of [13.5, 18.5]) rotI('pan', .8, v, DU, H(.95)); cu(M.mad, 1.9, 11.4, 2.6, 20.6, 0, 1.05); cu(M.inox, 1.85, 11.4, 2.65, 20.6, 1.05, 1.1); rotI('rPan', .14, 16, DU, H(3.1));
    /* cajas: mostrador, banda, pantalla y número */
    for (let k = 0; k < 5; k++) { const u = 9 + k * 4; cu(M.est, u - .4, 22, u + .4, 24.6, 0, .85); cu(M.caucho, u - .3, 22.1, u + .3, 23.6, .85, .88); cu(M.negro, u - .16, 23.9, u + .16, 23.95, 1, 1.32); cu(M.vosc, u - .42, 22, u + .42, 24.6, 0, .14); beam(I.parts, p3(P(u, 24.5), H(.8)), p3(P(u, 24.5), H(2.3)), .05, .05, M.inox, false); cu(M.vosc, u - .24, 24.47, u + .24, 24.53, 2.11, 2.59); for (const n of [DV, NV]) rotI('c' + (k + 1), u, 24.5, n, H(2.1), .5, .5, .05); cu(M.est, u + .7, 23.4, u + 1, 24.4, 0, 1.3); rotI('gon1', u + 1, 23.9, DU, H(.1), 1, 1.15, .02); }
    /* frutas y verduras: huacales en gradería, canastos de costal y el campero lleno de fruta */
    const esf = new Map(), fruta = (u, v, z, r, col) => { let m = esf.get(col); if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: .6, emissive: col }); deNoche(m, .16, .4); esf.set(col, m); } const q = P(u, v), o = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 3, 0, Math.PI * 2, 0, Math.PI * .62), m); o.position.set(q[0], z + r * .8, -q[1]); o.updateMatrix(); o.matrixAutoUpdate = false; F.parts.add(o); };
    const FR = [[0xc9321f, .055], [0x5b7f2c, .07], [0x8a2f52, .06], [0xe08a1e, .065], [0x9cbf4a, .09], [0xe8c22e, .06], [0x3f5f2a, .07], [0xd9a86a, .06]], monton = (u0, v0, u1, v1, z, k) => { const [c, r] = FR[k % 8]; for (let u = u0 + r; u < u1; u += r * 2.15) for (let v = v0 + r; v < v1; v += r * 2.15) fruta(u + (R() - .5) * .03, v + (R() - .5) * .03, z + R() * .05, r, c); };
    let k = 0; for (const [u, v] of [[31, 11], [31, 15], [36.4, 9.8], [36.4, 18.6], [41.6, 11], [41.6, 15.4], [46.6, 11.4], [46.6, 16]]) { for (const [s, z] of [[-1, .55], [1, .55], [0, .85]]) { cu(M.mad, u + s * .7 - .35, v - 1.25, u + s * .7 + .35, v + 1.25, z - .18, z); for (const e of [-1.2, 1.2]) cu(M.mad, u + s * .7 - .3, v + e - .04, u + s * .7 + .3, v + e + .04, 0, z - .1); cu(M.mad, u + s * .7 - .36, v - 1.28, u + s * .7 - .32, v + 1.28, z - .02, z + .09); cu(M.mad, u + s * .7 + .32, v - 1.28, u + s * .7 + .36, v + 1.28, z - .02, z + .09); monton(u + s * .7 - .3, v - 1.2, u + s * .7 + .3, v - .05, H(z), k++); monton(u + s * .7 - .3, v + .05, u + s * .7 + .3, v + 1.2, H(z), k++); } for (const n of [NU, DU]) rotI('saco', u, v, n, H(.0), .8, .5, 1.08); }
    for (const [u, v] of [[29, 18.6], [29.9, 18.9], [44.2, 18.6]]) { cyl(I.parts, P(u, v), ZP, .34, .4, .62, M.mad, 12, false); monton(u - .24, v - .24, u + .24, v + .24, H(.58), k += 3); }
    rotI('rFru', 41, vb, DV, H(3), 6, .95);
    { const u = 36.4, v = 14.2, c = (m, a, b, d, e, z0, z1) => cu(m, u + a, v + b, u + d, v + e, z0, z1, true); c(M.jeep, -1.6, -.62, .5, .62, .55, .95); c(M.jeep, .5, -.5, 1.55, .5, .55, 1.05); for (const s of [-1, 1]) { c(M.jeep, .75, s * .5 - .22 + s * .12, 1.6, s * .5 + .22 + s * .12, .82, .88); c(M.jeep, -1.6, s * .62 - .04, -.35, s * .62 + .04, .95, 1.2); for (const a of [-1.05, 1.15]) { const p = P(u + a, v + s * .62), m = new THREE.Mesh(new THREE.CylinderGeometry(.37, .37, .2, 18), M.caucho); m.position.set(p[0], H(.37), -p[1]); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(DV[0], 0, -DV[1])); m.updateMatrix(); m.matrixAutoUpdate = false; I.parts.add(m); } } c(M.jeep, 1.55, -.45, 1.6, .45, .55, 1.05); for (const s of [-.3, .3]) { const p = P(u + 1.62, v + s); box(I.parts, p, H(.8), .04, .17, .17, DU, M.crema, false); } for (let s = -.18; s < .2; s += .09) c(M.negro, 1.6, s - .02, 1.62, s + .02, .62, .98); c(M.negro, .42, -.55, .48, .55, 1.05, 1.1); for (const s of [-.55, 0, .55]) c(M.negro, .43, s - .02, .47, s + .02, 1, 1.6); c(M.negro, .42, -.55, .48, .55, 1.58, 1.63); c(M.negro, -.25, -.5, .15, .5, .95, 1.05); c(M.mad, -1.55, -.56, -.4, .56, .95, 1.12); monton(u - 1.5, v - .52, u - .98, v + .52, H(1.12), 3); monton(u - .95, v - .52, u - .42, v + .52, H(1.12), 5); }
    /* promociones sobre estibas azules, a la entrada */
    for (const [u, v, q] of [[29.4, 23.6, 0], [38.6, 23.4, 2], [41.4, 23.6, 3], [46.8, 23.4, 1]]) { cu(M.azul, u - .65, v - .55, u + .65, v + .55, 0, .14); cu(M.est, u - .58, v - .48, u + .58, v + .48, .14, 1.25); for (const [n, e, w] of [[DU, .6, .96], [NU, .6, .96], [DV, .5, 1.16], [NV, .5, 1.16]]) rotI('gon' + q, u, v, n, H(.14), w, 1.1, e); beam(I.parts, p3(P(u, v), H(1.2)), p3(P(u, v), H(1.9)), .03, .03, M.inox, false); cu(M.amar, u - .45, v - .015, u + .45, v + .015, 1.75, 2.3); for (const n of [DV, NV]) rotI('ofer', u, v, n, H(1.75), .9, .55, .03); }
    for (let i = 0; i < 5; i++) carrito(I, 26.6 + i * .3, 26, ZP, M.vosc, i % 2); }

  K.charcos(LUCES);
  const g = O.fin(), d = D.fin(), s = I.fin(), f = F.fin(); d.traverse(o => { if (o.isMesh) { o.userData.lejos = 700; } }); s.traverse(o => { if (o.isMesh) { o.userData.lejos = 130; } }); f.traverse(o => { if (o.isMesh) { o.userData.lejos = 70; o.userData.sinChoque = true; o.castShadow = false; } });   /* la fruta no choca: son miles de triángulos y no dejarían cupo a los muros */
  g.add(d); g.add(s); g.add(f);
  G.scene.add(g); CARU.group = g; CARU.tri = O.tri + D.tri + I.tri + F.tri; CARU.uv = UV; CARU.P = P; CARU.ready = true;
}
