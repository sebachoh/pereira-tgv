/* ───────── FedEx y Dollarcity (Dosquebradas) ─────────
   La manzana al norte del Makro: avenida Simón Bolívar entre las calles 15 y 16. El mapa la daba como un bloque de tres pisos pegado a la
   calzada y una bodega verde, sobre un hueco de 3 a 4 m que no existe.

   · Plantas y cotas de cubierta: IGAC 1:1.000 (construcciones 18611 y 18616). Fachadas: Street View de marzo de 2026 (avenida) y abril de 2024
     (calles 15 y 16). Cubiertas: foto aérea.
   · FedEx, al sur: franja de panel gris que vuela sobre el andén y baja al piso por el norte, muro de piedra, paño blanco con pintadas,
     marquesina blanca, vidriera y el aviso «FedEx Centro de Envío» en la esquina; por la calle 15 dobla y sigue la bodega blanca escalonada.
   · Dollarcity y Robles Design, al norte: marco de lámina verde, letras amarillas en relieve, afiches, vidrieras y el paso cubierto de la
     esquina, que sale a la calle 16.
   · Detrás: la nave de ladrillo con su subestación y sus ductos, la de lámina gris, el patio de la calle 16 y la bodega blanca del occidente.
   · Delante: parqueadero corrido de concreto abierto a la avenida, andén de adoquín gris, isletas con luminaria y la valla de la esquina.

   Los avisos llevan el nombre en letra de palo con el color de la marca, no el logotipo; los afiches son dibujos propios. Aproximado: el
   reparto de vitrinas (a ojo, sobre los 74 m que da la cartografía), las cubiertas de detrás, el patio occidental, árboles, carros y motos. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, dentro, bbox, suelo } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { kit, planta, rep, sm, ruido } from './plazasol.js';

export const FEDO = { ready: false, group: null, tri: 0, ocultos: 0, vias: 0 };

/* ───────── ejes: v al norte por la fachada de la avenida, desde la esquina de la calle 15; w hacia la avenida (negativo, manzana adentro) ───────── */
const O0 = [4116.5, 4585.5], DV = [.3686, .9296], DW = [.9296, -.3686], NV = [-DV[0], -DV[1]], NW = [-DW[0], -DW[1]];
const P = (v, w) => [O0[0] + DV[0] * v + DW[0] * w, O0[1] + DV[1] * v + DW[1] * w], vw = (x, y) => { const a = x - O0[0], b = y - O0[1]; return [a * DV[0] + b * DV[1], a * DW[0] + b * DW[1]]; };
const R4 = (v0, w0, v1, w1) => [P(v0, w1), P(v1, w1), P(v1, w0), P(v0, w0)];   /* v0 < v1, w0 < w1: antihorario */
const PL = Q => Q.map(q => P(q[0], q[1]));
const VL = 74.3, VF = 32.5, VD = 35.5, ZP = 1428;   /* largo de la fachada, fin de FedEx, comienzo de Dollarcity y piso de los locales */
const tabla = (T, s) => { if (s <= T[0][0]) return T[0][1]; let k = 0; while (k < T.length - 2 && T[k + 1][0] < s) k++; return lerp(T[k][1], T[k + 1][1], clamp((s - T[k][0]) / (T[k + 1][0] - T[k][0]), 0, 1)); };

/* ───────── el suelo ─────────
   La avenida baja de 1.428,1 m en la calle 15 a 1.426,2 en la 16 y la calle 16 sube hacia el occidente (cotas del IGAC); la calle 15 se queda como
   la deja makro.js. Bajo las naves el terreno se rebaja, donde no se ve. */
const AVE = [[-5, 28.1], [5, 28], [100, 26.2], [130, 25.9], [150, 26.4]];
const C15 = [[-200, 32], [-180, 31], [-160, 30.3], [-140, 29.7], [-120, 28.8], [-100, 28.6], [-60, 28.4], [-20, 28], [0, 27.9]];
const C16 = [[-150, 31.4], [-130, 30], [-120, 29.5], [-100, 28.8], [-80, 28.4], [-60, 28.1], [-40, 27.75], [-20, 27.35], [0, 26.95]];
const EJE = [[-20, 12], [5, 13.7], [36.4, 17.3], [120.9, 32.2]], borde = v => tabla(EJE, v) - 4;   /* canto occidental de la calzada */
const NAVE = [[0, 0], [VL, 0], [VL, -30.4], [51.6, -39.4], [51.6, -64.3], [71.6, -64.3], [71.6, -150.4], [0, -150.4]], NAVEP = PL(NAVE), BODEGA = R4(23, -187.2, 72.5, -154.9);
function meta(v, w) {
  if (w < 0) return lerp(tabla(C15, w), tabla(C16, w), sm((v - 2) / 74));
  const zc = lerp(27.8, 26.95, sm((v - 62) / 18)), e = Math.max(8, borde(v)), za = tabla(AVE, v);
  return w >= e ? za : lerp(zc, za, sm((w - 3.4) / (e - 3.4)) * .4 + clamp((w - 3.4) / (e - 3.4), 0, 1) * .6);
}
const peso = (v, w) => sm((v + 9.5) / 8) * (w < 0 ? 1 - sm((v - 97) / 30) : lerp(1 - sm((v - 97) / 30), 1 - sm((v - 112) / 36), sm(w / 14))) * sm((w + 153) / 22) * (1 - sm((w - 50) / 34));
const alto = (x, y, z) => { const q = vw(x, y); if (q[0] < -10 || q[0] > 150 || q[1] < -155 || q[1] > 86) return z; const k = peso(q[0], q[1]); return k > 0 ? lerp(z, 1400 + meta(q[0], q[1]), k) : z; };
const NAVEC = PL([[3, -3], [VL - 3, -3], [VL - 3, -27], [48.6, -36.4], [48.6, -67.3], [68.6, -67.3], [68.6, -147], [3, -147]]);
export function padFedexDollar() {
  const BB = bbox(PL([[-10, -155], [-10, 86], [150, 86], [150, -155]]), 0);
  const pad = { x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], calles: true, top: alto, cut: (x, y, z) => { const t = alto(x, y, z); return dentro(x, y, NAVEC) ? Math.min(t, ZP) - 1.2 : t; } };
  (W.pads = W.pads || []).push(pad); FEDO.pad = pad;
}

/* ───────── antes de levantar la ciudad ───────── */
const ISLA1 = [[1, 5], [2, 4.2], [7.5, 4.2], [10, 5.2], [10.4, 6.4], [9, 7.8], [4, 8.6], [1.6, 8.2]], ISLA2 = [[47.6, 4.6], [48.6, 4], [53, 4], [54.4, 4.8], [54.2, 6.8], [52.6, 8.6], [50, 9.4], [48.2, 8.4]], ISLA3 = [[76.4, 4.2], [80.2, 4.2], [80.2, 13.5], [79, 14.4], [76.8, 12.2]];
const PARQ = [[-3.6, 3.4], [75.6, 3.4], [75.6, borde(75.6) + .3], [60, borde(60) + .3], [36.4, borde(36.4) + .3], [20, borde(20) + .3], [5, borde(5) + .3], [-3.6, borde(-3.6) + .3]];
export function prepFedexDollar() {
  if (!FEDO.pad || !W.cellPT || !W.bHide) return;
  const en = (x, y) => { const q = vw(x, y); return q[0] > -9 && q[0] < 80.5 && q[1] > -190 && q[1] < Math.max(6, borde(q[0])); };
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && en(W.bCx[b], W.bCy[b])) { W.bHide[b] = 1; FEDO.ocultos++; }
  const gancho = (Q, k, f) => { const a = Q[k]; Q[k] = (x, y) => (a && a(x, y)) || f(x, y); }, lote = (x, y) => { const q = vw(x, y); return q[0] > -6 && q[0] < 82 && q[1] > -150 && q[1] < tabla(EJE, q[0]) + .5; };
  if (W.ways) W.ways.forEach(Q => { const n = Q.length / 2; if (n < 2 || Q.rio) return; let den = 0, toca = 0, patio = 0; for (let k = 0; k < n; k++) { const q = vw(Q[k * 2], Q[k * 2 + 1]); if (q[0] > -6 && q[0] < 89.5 && q[1] > -150 && q[1] < tabla(EJE, q[0]) + .3) den++; if (q[0] > -18 && q[0] < 84 && q[1] > -225 && q[1] < -150) patio++; if (q[0] > -30 && q[0] < 130 && q[1] > -160 && q[1] < 40) toca = 1; }
    /* el carril del parqueadero, el del patio y el ramal que corta la bahía los tiende este módulo */
    if ((den === n && (Q.cls >= 5 || (Q.cls === 2 && Math.abs(vw(Q[0], Q[1])[0] - vw(Q[n * 2 - 2], Q[n * 2 - 1])[0]) > 30))) || (Q.cls >= 5 && patio === n)) { Q.park = 1; FEDO.vias++; for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; return; }
    if (toca) { gancho(Q, 'sinAnden', (x, y) => { const q = vw(x, y); return q[0] > -5 && q[0] < 78 && lote(x, y); }); gancho(Q, 'sinAndenSeg', (xa, ya, xb, yb) => false); for (const k of ['sinPoste', 'sinFarola']) gancho(Q, k, lote); } });
  if (W.junc) for (const J of W.junc) { const q = vw(J.x, J.y); if (q[0] > -5 && q[0] < 80 && q[1] > -150 && q[1] < tabla(EJE, q[0]) + 1.5) J.sinAnden = true;
    /* el disco de cruce del carril que ya no se dibuja, en plena avenida */
    if (q[0] > 5 && q[0] < 74 && Math.abs(q[1] - tabla(EJE, q[0])) < 3) { J.sinAnden = J.plano = true; J.r = .1; J.lift = -10; } }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || en(x, y); }
  const m = new Mascara(3900, 4530, 4190, 4800, 2); m.poli(PL([[-8.5, -190], [-8.5, 8], [80, 12], [80, -152], [74, -190]]), 0); m.poli(PL(PARQ), 1); m.aplica();
  if (META.labels) for (const [n, v, w] of [['FedEx', 16, -14], ['Dollarcity', 54, -14]]) { const c = P(v, w); META.labels.push([n, Math.round(c[0]), Math.round(c[1]), 2]); }
  const R = rnd(4417);
  /* calle 16: tulipanes africanos en el prado; calle 15: arbustos de la berma; esquina: dracenas */
  for (const [v, w, h] of [[79.6, -19.6, 7.5], [79.8, -25, 8.5], [79.2, -31, 7]]) planta(P(v, w), h, 'tulipan');
  for (const w of [-68, -88, -104, -121, -138]) planta(P(79 + R(), w), 9 + R() * 3, 'real');
  for (const w of [-33, -36.5, -62, -70, -74.5, -92, -99, -108, -118, -131]) planta(P(-6.4 + R() * 1.6, w), 1.6 + R() * 1.3, 'arbusto');
  for (const [v, w] of [[-6.6, -8.6], [-5.2, -11], [-6.8, -4.2]]) planta(P(v, w), 1.3 + R() * .6, 'arbusto');
  /* palmas del separador, donde queda prado libre entre las calzadas */
  { const V = (W.ways || []).filter(Q => Q.length > 3 && !Q.rio && !Q.park), libre = p => { let m = 9; for (const Q of V) { let d = 99; for (let k = 0; k + 3 < Q.length; k += 2) { const ax = Q[k], ay = Q[k + 1], sx = Q[k + 2] - ax, sy = Q[k + 3] - ay, t = clamp(((p[0] - ax) * sx + (p[1] - ay) * sy) / (sx * sx + sy * sy || 1), 0, 1); d = Math.min(d, Math.hypot(ax + sx * t - p[0], ay + sy * t - p[1])); } m = Math.min(m, d - (Q.hw || 3)); } return m; };
    for (const v of [2, 16, 30, 44, 58, 72]) { let b = .5, c = null; for (let w = tabla(EJE, v) + 5; w < tabla(EJE, v) + 15; w += .5) { const l = libre(P(v, w)); if (l > b) { b = l; c = P(v, w); } } if (c) { planta(c, 6.5 + R() * 3, 'real'); (FEDO.palmas = FEDO.palmas || []).push([v, +vw(c[0], c[1])[1].toFixed(1), +b.toFixed(1)]); } } }
  for (const [v, w] of [[78.4, 9.6], [78.2, 7]]) planta(P(v, w), 1 + R() * .4, 'arbusto');
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(8123), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0 }, o || {})), mapa = (w, h, f, o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, side: DS, map: rep(tex(w, h, f)) }, o || {}));
  const chorreo = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = 'rgba(40,44,42,' + (.02 + R() * a) + ')'; c.fillRect(R() * w, 0, 2 + R() * 7, h * (.25 + R() * .75)); } };
  /* panel gris de FedEx: juntas cada 1,2 m (una vuelta, 4,8 m) */
  M.panel = mapa(512, 512, (c, w, h) => { for (let k = 0; k < 4; k++) { c.fillStyle = ['#878f98', '#8b939c', '#838b94', '#89919a'][k]; c.fillRect(k * w / 4, 0, w / 4, h); } ruido(R, c, w, h, 900, ['rgba(255,255,255,.04)', 'rgba(50,55,60,.04)'], 16); chorreo(c, w, h, 40, .05); for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(40,45,50,.45)'; c.fillRect(k * w / 4, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(k * w / 4 + 2, 0, 1, h); } }, { roughness: .5, metalness: .2 });
  /* piedra gris café en cuadros de 40 cm (una vuelta, 3,2 m) */
  M.piedra = mapa(512, 512, (c, w, h) => { const C = ['#6d675c', '#766d5f', '#67635a', '#72695c', '#6b665c', '#7a6f5e', '#625f57'], s = w / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = C[(R() * 7) | 0]; c.fillRect(i * s, j * s, s, s); for (let q = 0; q < 12; q++) { c.fillStyle = R() < .5 ? 'rgba(140,110,75,.1)' : 'rgba(55,60,60,.1)'; c.fillRect(i * s + R() * s * .7, j * s + R() * s * .8, s * .3 * R() + 4, 3 + R() * 9); } } c.fillStyle = 'rgba(35,33,30,.5)'; for (let i = 0; i < 8; i++) { c.fillRect(i * s, 0, 1.6, h); c.fillRect(0, i * s, w, 1.6); } }, { roughness: .7 });
  /* lámina verde con costillas cada 40 cm (una vuelta, 3,2 m) */
  M.verde = mapa(512, 256, (c, w, h) => { c.fillStyle = '#234539'; c.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { const x = k * w / 8; c.fillStyle = R() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.06)'; c.fillRect(x, 0, w / 8, h); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(150,195,175,.25)'; c.fillRect(x + 3, 0, 2, h); } chorreo(c, w, h, 30, .06); }, { roughness: .45, metalness: .3 });
  /* pañete beige con dilataciones (una vuelta, 4 m) */
  M.beige = mapa(256, 256, (c, w, h) => { c.fillStyle = '#9c8d78'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 1400, ['rgba(80,65,50,.05)', 'rgba(255,245,225,.05)'], 9); chorreo(c, w, h, 14, .04); c.fillStyle = 'rgba(60,50,40,.28)'; c.fillRect(0, 0, 1.5, h); c.fillRect(0, h / 2, w, 1.5); });
  M.blanco = mapa(256, 256, (c, w, h) => { c.fillStyle = '#dcdedd'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 900, ['rgba(80,85,85,.05)', 'rgba(255,255,255,.1)'], 9); chorreo(c, w, h, 18, .05); c.fillStyle = 'rgba(70,75,75,.3)'; c.fillRect(0, 0, 1.5, h); c.fillRect(0, h * .5, w, 1.5); });
  /* ladrillo a la vista (una vuelta, 2 m) */
  M.lad = mapa(512, 512, (c, w, h) => { c.fillStyle = '#9b7a66'; c.fillRect(0, 0, w, h); const C = ['#bd6c46', '#b56340', '#c67650', '#ab5b3b', '#c2714b', '#b36746']; const nh = 25, nb = 8, bh = h / nh, bw = w / nb; for (let j = 0; j < nh; j++) for (let i = -1; i < nb; i++) { c.fillStyle = C[(R() * 6) | 0]; c.fillRect((i + (j & 1) * .5) * bw + 1, j * bh + 1, bw - 2, bh - 2.2); } ruido(R, c, w, h, 900, ['rgba(60,25,15,.07)', 'rgba(255,210,180,.05)'], 14); }, { roughness: .92 });
  M.lam = mapa(256, 128, (c, w, h) => { c.fillStyle = '#c2c8cb'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x + 3, 0, 3, h); } chorreo(c, w, h, 14, .06); }, { roughness: .5, metalness: .3 });
  M.lamB = mapa(256, 128, (c, w, h) => { c.fillStyle = '#e9ecec'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x + 2, 0, 3, h); } }, { roughness: .5, metalness: .2 });
  M.ter = mapa(128, 128, (c, w, h) => { c.fillStyle = '#a4502c'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 12) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(255,200,160,.15)'; c.fillRect(x + 2, 0, 2, h); } });
  M.cort = mapa(64, 128, (c, w, h) => { c.fillStyle = '#9a9ea0'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, y + 2, w, 2); } }, { roughness: .5, metalness: .3 });
  M.conc = mapa(256, 256, (c, w, h) => { c.fillStyle = '#9d9a92'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 4000, ['rgba(50,50,45,.1)', 'rgba(235,235,225,.08)'], 5); chorreo(c, w, h, 20, .08); });
  /* suelos */
  const piso = (w, h, f, k) => mapa(w, h, f, { roughness: .94, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -1.5 - (k || 0), polygonOffsetUnits: -3 - (k || 0) * 2 });
  M.losas = piso(512, 512, (c, w, h) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = ['#777369', '#7e7a70', '#726e65', '#7b766c'][i * 2 + j]; c.fillRect(i * w / 2, j * h / 2, w / 2, h / 2); } ruido(R, c, w, h, 9000, ['rgba(45,45,42,.09)', 'rgba(225,222,212,.08)'], 4); for (let k = 0; k < 26; k++) { const x = R() * w, y = R() * h, r = 8 + R() * 34, gr = c.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(35,33,30,.2)'); gr.addColorStop(1, 'rgba(35,33,30,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r); } c.fillStyle = 'rgba(35,34,30,.55)'; for (const q of [0, w / 2]) { c.fillRect(q, 0, 2.5, h); c.fillRect(0, q, w, 2.5); } c.strokeStyle = 'rgba(40,38,34,.45)'; c.lineWidth = 1.2; for (let k = 0; k < 5; k++) { let x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 9; q++) { x += (R() - .5) * 46; y += (R() - .3) * 34; c.lineTo(x, y); } c.stroke(); } });
  M.adoq = piso(256, 256, (c, w, h) => { c.fillStyle = '#5c5a56'; c.fillRect(0, 0, w, h); const C = ['#686662', '#605e5a', '#6f6d6a', '#5b5956', '#656360']; for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = C[(R() * 5) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } ruido(R, c, w, h, 700, ['rgba(30,34,24,.14)', 'rgba(220,220,210,.06)'], 4); });
  M.pasto = piso(256, 256, (c, w, h) => { c.fillStyle = '#5b8a3e'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 8000, ['rgba(30,70,25,.24)', 'rgba(165,190,90,.18)', 'rgba(130,110,60,.1)'], 4); });
  M.ama = liso(0xd9a21c, { roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); M.azul = liso(0x3f74ad, { roughness: .9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  /* rejas recortadas: listones claros de Dollarcity y barrotes negros del patio */
  const reja = (col, paso, an) => { const m = new THREE.MeshStandardMaterial({ roughness: .7, side: DS, alphaTest: .4, map: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = col; for (let x = 0; x < w; x += paso) c.fillRect(x, 0, an, h); c.fillRect(0, h * .12, w, 6); c.fillRect(0, h * .84, w, 6); })) }); m.map.wrapT = THREE.ClampToEdgeWrapping; return m; };
  M.listones = reja('#a89d95', 16, 10); M.barrotes = reja('#1c1e20', 12.8, 4);
  M.gris = liso(0x8f9497, { roughness: .5, metalness: .35 }); M.osc = liso(0x1b1e21, { roughness: .6 }); M.bla = liso(0xe9ebec, { roughness: .6 }); M.sofito = liso(0x8c9197, { roughness: .8 }); M.oscP = liso(0x3a3632, { roughness: .95, side: DS }); M.nar = liso(0xe0631c, { roughness: .6 }); M.verdeL = liso(0x8fce2a, { roughness: .6 }); M.techoR = liso(0xa4483a, { roughness: .7 });
  M.rueda = liso(0x17181a, { roughness: .9 }); M.moto = [0xa81f1f, 0x1b1d22, 0x27539b, 0xc9671b, 0x55595e, 0xc9a21b].map(c => liso(c, { roughness: .4, metalness: .3 }));
  return M;
}

/* ───────── calcas: vidrieras, avisos, afiches y pintadas ───────── */
const GORDA = '"Arial Black", "Archivo Black", "Helvetica Neue", Arial, sans-serif';
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(3391), MARCO = '#2b2f33';
  /* texto ajustado a un ancho: [x, y] es su base izquierda, en metros; gr engorda la letra */
  const letra = (d, t, x, y, an, al, col, o) => { o = o || {}; for (const [c, k] of [[d.c, col], [d.e, o.luz || '#000']]) { c.save(); if (o.gr > 10) c.letterSpacing = '9px'; c.font = (o.peso || '900') + ' 200px ' + (o.fam || GORDA); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const m = c.measureText(t), sx = an * d.sx / m.width, sy = al * d.sy / (m.actualBoundingBoxAscent || 145); c.translate(d.X(x), d.Y(y)); c.scale(sx, sy); c.fillStyle = k; c.fillText(t, 0, 0); if (o.gr) { c.strokeStyle = k; c.lineJoin = 'round'; c.lineWidth = o.gr; c.strokeText(t, 0, 0); } c.restore(); } };
  const interior = (d, x, y, a, b, luz, est) => { d.grad(x, y, a, b, '#20272b', '#3b464a'); d.luz(x, y, a, b, luz); for (let q = x + .3; q < x + a - .5; q += .9 + R() * .5) { const h = b * (.25 + R() * .4), w = .5 + R() * .5; d.r(q, y, w, h, 'rgba(10,12,14,.45)'); d.luz(q, y, w, h, 'rgba(40,30,20,.45)'); if (est) for (let s = y + .15; s < y + h - .1; s += .32) for (let p = q + .04; p < q + w - .1; p += .13) { const k = ['#b8452f', '#d6a52a', '#3f7f54', '#3d64a0', '#c9c4b8'][(R() * 5) | 0]; d.r(p, s, .1, .2, k); d.luz(p, s, .1, .2, k); } }
    for (let q = x + .6; q < x + a - 1; q += 2.2) { d.r(q, y + b - .24, 1.2, .07, '#dfe6e4'); d.luz(q, y + b - .24, 1.2, .07, '#ffffff'); } d.c.fillStyle = 'rgba(190,215,225,.1)'; d.c.beginPath(); d.c.moveTo(d.X(x + a * .1), d.Y(y)); d.c.lineTo(d.X(x + a * .3), d.Y(y)); d.c.lineTo(d.X(x + a * .5), d.Y(y + b)); d.c.lineTo(d.X(x + a * .34), d.Y(y + b)); d.c.fill(); };
  const marco = (d, x, y, a, b, n, col, g) => { const t = g || .06; for (let k = 0; k <= n; k++) d.rr(x + (a - t) * k / n, y, t, b, col); d.rr(x, y, a, t, col); d.rr(x, y + b - t, a, t, col); };
  /* FedEx: puerta, paños esmerilados, puerta, columna blanca con su placa y vitrina de puerta doble (10,1 × 2,8 m) */
  A.add('fxent', 10.1, 2.8, 100, d => {
    d.r(0, 0, 10.1, 2.8, '#59616a'); interior(d, 0, 0, .95, 2.8, '#c8b48a'); d.r(.1, .05, .75, 2.2, 'rgba(110,100,70,.35)'); marco(d, 0, 0, .95, 2.8, 1, '#8b9196'); d.rr(.74, .9, .05, .5, '#d6d8d8'); d.rr(.3, 1.4, .28, .3, '#eceae4');
    d.grad(.95, 0, 3.95, 2.8, '#6e7980', '#5b656b'); d.luz(.95, 0, 3.95, 2.8, '#7d8a8c'); for (let k = 0; k <= 3; k++) d.rr(.95 + k * 1.3, 0, .03, 2.8, '#454c51'); d.c.fillStyle = 'rgba(225,235,240,.13)'; d.c.fillRect(d.X(1.5), d.Y(1.4), 1.9 * d.sx, .5 * d.sy);
    interior(d, 4.9, 0, .75, 2.8, '#f0dcae'); d.r(5, 1.35, .5, .7, '#4d2a8c'); d.luz(5, 1.35, .5, .7, '#3a2070'); marco(d, 4.9, 0, .75, 2.8, 1, MARCO);
    d.rr(5.65, 0, .8, 2.8, '#e8eaeb'); d.rr(5.88, 2, .36, .16, '#1b1d20');
    interior(d, 6.45, 0, 3.65, 2.8, '#ffe9bd'); marco(d, 6.45, 0, 3.65, 2.8, 3, MARCO); d.rr(6.45, 2.25, 3.65, .06, MARCO);
    for (const [x, y] of [[6.85, 1.2], [9.2, .95]]) { d.r(x, y, .55, .8, '#4d2a8c'); d.luz(x, y, .55, .8, '#4a2a90'); d.texto('50%', x + .27, y + .42, .2, '#f4f2fb', '700', PALO); d.r(x + .08, y + .2, .4, .05, '#e8792a'); }
    for (const x of [7.75, 8.55]) { d.rr(x, 1.5, .62, .28, '#15171a'); d.texto('Envíos', x + .31, 1.66, .09, '#f2f2f0', '700', PALO); d.texto('internacionales', x + .31, 1.55, .075, '#f2f2f0', '400', PALO); } });
  /* franja de ventanas altas: tres hojas por paño (5 × 1,05 m) */
  A.add('alta', 5, 1.05, 90, d => { d.grad(0, 0, 5, 1.05, '#1c2226', '#46535a'); d.c.fillStyle = 'rgba(190,210,220,.12)'; d.c.fillRect(d.X(.4), d.Y(.95), 1.5 * d.sx, .35 * d.sy); marco(d, 0, 0, 5, 1.05, 4, '#5d666b', .05); d.rr(0, .52, 5, .035, '#5d666b'); });
  /* Dollarcity: dos afiches de fiesta, dibujados aquí, y la vidriera de la puerta */
  A.add('afA', 3.1, 2.6, 120, d => { d.grad(0, 0, 3.1, 2.6, '#3e9fc2', '#8fd3dc'); d.luz(0, 0, 3.1, 2.6, '#2a5a68'); const C = ['#e2452f', '#f2b62c', '#4aa552', '#7c4aa6', '#f08bb0']; for (let k = 0; k < 5; k++) d.aro(1.55, 1.3, 1.16 - k * .07, C[k], .07);
    for (const [x, y, p, h] of [[1.1, 1.75, '#c98f6c', '#4a2f1f'], [1.95, 1.8, '#e0b08c', '#7a4a26'], [.95, .95, '#e6b896', '#c99545'], [1.6, .75, '#a8704c', '#241813'], [2.2, 1.05, '#ddab88', '#5c3820']]) { const c = d.c, r = .3 * d.sx; c.fillStyle = h; c.beginPath(); c.arc(d.X(x), d.Y(y + .06), r * 1.1, 0, 6.3); c.fill(); c.fillStyle = p; c.beginPath(); c.ellipse(d.X(x), d.Y(y - .02), r * .82, r * .92, 0, 0, 6.3); c.fill(); c.fillStyle = '#2a1c16'; for (const s of [-1, 1]) { c.beginPath(); c.arc(d.X(x + s * .1), d.Y(y + .05), 3.4, 0, 6.3); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(d.X(x), d.Y(y - .08), r * .36, .15, 3); c.fill(); } });
  A.add('afB', 3.1, 2.6, 120, d => { d.grad(0, 0, 3.1, 2.6, '#f3e3ee', '#cfe6f2'); d.luz(0, 0, 3.1, 2.6, '#665a60'); const c = d.c, bola = (x, y, r, k) => { c.fillStyle = k; c.beginPath(); c.ellipse(d.X(x), d.Y(y), r * d.sx, r * 1.2 * d.sy, 0, 0, 6.3); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(d.X(x - r * .3), d.Y(y + r * .4), r * .22 * d.sx, 0, 6.3); c.fill(); d.linea(x, y - r * 1.2, x + .05, y - r * 1.2 - .4, 'rgba(90,90,90,.6)', .012); };
    for (const [x, y, k] of [[.35, 2.2, '#e2452f'], [.8, 2.35, '#f2b62c'], [2.3, 2.3, '#4aa552'], [2.75, 2.1, '#4b7fd0'], [1.6, 2.4, '#d05aa0']]) bola(x, y, .19, k);
    for (const [x, y, p, h, s] of [[.65, 1.45, '#d8a582', '#3a2418', '#7a5fb5'], [1.35, 1.6, '#e0b08c', '#6b4123', '#4aa552'], [2.45, 1.5, '#cf9874', '#2a1a12', '#e08a2a'], [1.95, 1.25, '#e6b896', '#8a5a2c', '#e2452f']]) { const r = .25 * d.sx; c.fillStyle = s; c.beginPath(); c.ellipse(d.X(x), d.Y(y - .62), r * 1.5, r * 1.7, 0, 0, 6.3); c.fill(); c.fillStyle = h; c.beginPath(); c.arc(d.X(x), d.Y(y + .07), r * 1.1, 0, 6.3); c.fill(); c.fillStyle = p; c.beginPath(); c.ellipse(d.X(x), d.Y(y - .02), r * .82, r * .92, 0, 0, 6.3); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(d.X(x), d.Y(y - .08), r * .36, .15, 3); c.fill(); }
    d.r(0, 0, 3.1, .42, '#e8c8d8'); d.r(1.1, .42, .9, .34, '#f6efe2'); d.r(1.22, .76, .66, .26, '#f3a9bf'); for (let k = 0; k < 5; k++) { d.r(1.3 + k * .12, 1.02, .03, .16, '#4b7fd0'); d.r(1.3 + k * .12, 1.18, .03, .05, '#f2b62c'); } });
  A.add('dcent', 6, 2.8, 100, d => { interior(d, 0, 0, 6, 2.8, '#ffe6b2', 1); marco(d, 0, 0, 6, 2.8, 4, '#33373a'); d.rr(0, 2.3, 6, .06, '#33373a'); d.r(.1, 1.15, 5.8, .07, '#4fae45'); d.luz(.1, 1.15, 5.8, .07, '#2f7a2a'); for (let k = 0; k < 9; k++) { d.linea(3.7 + k * .2, .75, 3.95 + k * .2, .3, '#c3c8ca', .02); d.linea(3.7 + k * .2, .75, 4.15 + k * .2, .75, '#c3c8ca', .02); } });
  A.add('rdent', 4.1, 2.8, 100, d => { interior(d, 0, 0, 4.1, 2.8, '#d9c39a'); marco(d, 0, 0, 4.1, 2.8, 3, '#24272a'); for (const x of [.6, 2.6]) { d.r(x, .1, .5, .45, '#d8d2c6'); d.r(x, .5, .08, .45, '#d8d2c6'); } });
  A.add('grent', 3.6, 2.8, 100, d => { interior(d, 0, 0, 3.6, 2.8, '#b8c6c2'); marco(d, 0, 0, 3.6, 2.8, 4, '#90979b', .07); d.r(.1, 1.15, 3.4, .06, '#4fae45'); });
  /* avisos: letras sueltas, sin fondo; la versión «S» es la sombra con que se da el relieve */
  const suelta = (k, t, an, al, col, som, luz, ppm, gr) => { for (const s of [0, 1]) A.add(k + (s ? 'S' : ''), an, al, ppm, d => letra(d, t, an * .015, al * .24, an * .97, al * .7, s ? som : col, { gr, luz: s ? '#000' : luz })); };
  suelta('dc', 'Dollarcity', 14.4, 3, '#dfb01c', '#8a6709', '#ffc82a', 64, 10.5); suelta('dcp', 'Dollarcity', 3.9, .95, '#dfb01c', '#8a6709', '#ffc82a', 110, 10.5);
  const fed = (d, x, y, an, al) => { letra(d, 'Fed', x, y, an * .6, al, '#4d2a8c', { luz: '#5a34a4', fam: PALO, gr: 8 }); letra(d, 'Ex', x + an * .605, y, an * .395, al, '#ec6a1e', { luz: '#ff7a2a', fam: PALO, gr: 8 }); };
  A.add('fxsig', 4.6, 2.25, 110, d => { d.r(0, 0, 4.6, 2.25, '#e4e5e4'); d.luz(0, 0, 4.6, 2.25, '#6e6e70'); for (let k = 0; k < 40; k++) d.r(R() * 4.6, 1.1 + R(), .02 + R() * .04, .1 + R() * .7, 'rgba(70,75,75,.06)'); fed(d, .75, .95, 3, .88); letra(d, 'Centro de Envío', .8, .42, 2.95, .32, '#4d2a8c', { peso: '400', fam: PALO, luz: '#5a34a4' }); });
  A.add('fxs', 3.3, 1.1, 110, d => fed(d, .08, .12, 3.1, .82));
  A.add('robles', 8.6, .9, 110, d => { d.rr(0, 0, 8.6, .9, '#d9d6cd'); d.rr(.07, .07, 8.46, .76, '#15181f'); letra(d, 'Robles Design', 2.5, .28, 3.5, .38, '#f2f2ef', { peso: '400', fam: PALO, luz: '#ffffff' }); letra(d, '®', 6.03, .5, .13, .13, '#f2f2ef', { peso: '400', fam: PALO, luz: '#ffffff' }); });
  /* paño blanco pintarrajeado (14 × 3,4 m): garabatos, no copias */
  A.add('graf', 14, 3.4, 60, d => { d.r(0, 0, 14, 3.4, '#d9dbdb'); for (let k = 0; k < 90; k++) d.r(R() * 14, R() * 3, .03 + R() * .08, .2 + R() * 1.2, 'rgba(90,95,95,.045)'); d.r(6.98, 0, .02, 3.4, 'rgba(60,65,65,.4)');
    const c = d.c, raya = (x, y, an, al, col, g, n) => { c.strokeStyle = col; c.lineWidth = g * d.sx; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(d.X(x), d.Y(y)); for (let k = 1; k <= n; k++) c.quadraticCurveTo(d.X(x + an * (k - .5 + (R() - .5) * .9) / n), d.Y(y + al * (R() * 1.3 - .1)), d.X(x + an * k / n), d.Y(y + al * R())); c.stroke(); };
    raya(1.6, .5, 2.6, 1.1, '#1d1f24', .1, 17); raya(2, .9, 2, .8, '#1d1f24', .06, 15); raya(2.3, .3, 1.4, .9, '#1d1f24', .05, 9); raya(1.9, 1.4, 1.2, .5, '#b3242a', .045, 7); raya(5, .7, 1.7, .5, '#c9a63a', .04, 9); raya(7.3, 1, 3, .35, '#3b8a63', .035, 15); raya(7.6, .55, 2.5, .3, '#b3242a', .035, 13); raya(10.6, 1, 1.9, .9, '#b3242a', .055, 10); raya(11.2, .3, 1.7, .5, '#27407c', .045, 9); });
  A.add('graf2', 6, 2, 50, d => { d.r(0, 0, 6, 2, '#9c988f'); const c = d.c; c.strokeStyle = '#26282c'; c.lineWidth = .05 * d.sx; c.lineJoin = 'round'; for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(d.X(.8 + k * .85), d.Y(.95), (.42 + R() * .1) * d.sx, (.5 + R() * .12) * d.sy, R(), .4, 5.8); c.stroke(); } });
  A.add('valla', 8.4, 3.8, 50, d => { d.r(0, 0, 8.4, 3.8, '#d9622a'); d.luz(0, 0, 8.4, 3.8, '#5a2a12'); d.r(0, 0, 8.4, 1.05, '#c4521e'); d.texto('ANUNCIE AQUÍ', 4.2, 1.85, .85, '#f7f1e6', '700', PALO); d.r(2.2, 1.45, 4, .07, '#f7f1e6'); });
  A.add('azulp', 1.9, 1.7, 80, d => { for (const x of [0, 1]) for (const y of [0, .88]) { d.r(x, y, .9, .82, '#e6eef4'); d.r(x + .06, y + .06, .78, .7, '#4f9cc9'); d.r(x + .12, y + .45, .5, .1, '#eef5f9'); d.r(x + .12, y + .28, .62, .06, '#d3e6f1'); d.r(x + .12, y + .16, .4, .05, '#d3e6f1'); } });
  /* ventanas y rejillas de las naves */
  A.add('vlad', 1.1, .9, 60, d => { d.r(0, 0, 1.1, .9, '#c5c2ba'); d.grad(.06, .06, .98, .78, '#262d31', '#4c585e'); d.r(.52, .06, .05, .78, '#c5c2ba'); d.luz(.06, .06, .98, .78, '#6a5a3a'); });
  A.add('vreja', 2.2, 1.1, 60, d => { d.r(0, 0, 2.2, 1.1, '#17191b'); for (let x = 0; x < 2.2; x += .12) d.r(x, 0, .025, 1.1, '#4b4f52'); d.r(1.08, 0, .06, 1.1, '#6f5a48'); });
  A.add('rejilla', 4.2, 1.1, 60, d => { d.r(0, 0, 4.2, 1.1, '#d3d6d6'); for (let x = .08; x < 4.1; x += .16) d.r(x, .08, .11, .94, '#5f686c'); d.r(0, .54, 4.2, .05, '#d3d6d6'); });
  return A;
}

/* ───────── la obra ───────── */
export function buildFedexDollar() {
  if (!FEDO.pad) return;
  const O = new Obra('fedex-dollarcity'), SL = O.S, T = O.T, R = rnd(6207), M = materiales(), A = calcas(), cal = A.mat(.85), K = kit(O), { p3, rotulo, luminaria, charcos, valla } = K; TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const Bc = O.buf(cal, false), LUCES = [], zs = p => suelo(p[0], p[1]);
  /* paño vertical entre dos puntos (v, w); lo de fuera queda a la derecha del avance. calca: lo mismo, con una calca entera separada e metros */
  const cara = (m, v0, w0, v1, w1, z0, z1, t, col) => K.pano(O.buf(m), P(v0, w0), P(v1, w1), z0, z1, z1, t || 4, col);
  const calca = (k, v0, w0, v1, w1, z0, z1, e) => { const a = P(v0, w0), b = P(v1, w1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * (e || .04), -(b[0] - a[0]) / l * (e || .04)], q = (p, z) => [p[0] + n[0], p[1] + n[1], z]; Bc.quad(q(a, z0), q(b, z0), q(b, z1), q(a, z1), A.uv(k)); };
  const tapa = (m, v0, w0, v1, w1, z, t, abajo) => { const a = P(v0, w1), b = P(v1, w1), c = P(v1, w0), d = P(v0, w0), k = t || 4, U = [v0 / k, w1 / k, v1 / k, w1 / k, v1 / k, w0 / k, v0 / k, w0 / k]; if (abajo) O.buf(m).quad(p3(d, z), p3(c, z), p3(b, z), p3(a, z), [U[6], U[7], U[4], U[5], U[2], U[3], U[0], U[1]]); else O.buf(m).quad(p3(a, z), p3(b, z), p3(c, z), p3(d, z), U); };
  const cubo = (m, v0, w0, v1, w1, z0, h, sombra) => box(O.parts, P((v0 + v1) / 2, (w0 + w1) / 2), z0, v1 - v0, w1 - w0, h, DV, m, sombra);
  /* aviso en relieve: capas de sombra y la letra delante. c = [v, w] del centro; nr, hacia dónde mira */
  const relieve = (k, c, nr, an, al, z0) => { for (let i = 0; i < 6; i++) { const e = .03 + i * .035, p = P(c[0], c[1]); rotulo(Bc, A, k + (i < 5 ? 'S' : ''), [p[0] + nr[0] * e, p[1] + nr[1] * e], nr, an, al, z0); } };
  const pie = (v, w) => Math.min(zs(P(v, w)), ZP) - .9;
  const Z = h => ZP + h;

  /* ── 1. suelos ── */
  O.losa(PL(PARQ), null, .05, M.losas, 7, null, 3.5);
  O.losa(R4(-3.6, 0, 75.6, 3.4), null, .1, M.adoq, 2, null, 3); O.losa(R4(0, -1.6, VL, 0), null, .1, M.adoq, 2, null, 3);
  O.losa(R4(74.4, -10.5, 76.4, 3.4), null, .09, M.adoq, 2, null, 3);
  O.losa(R4(76.4, -9.6, 81, 3.4), null, .06, M.pasto, 4, null, 3); O.losa(R4(74.6, -40, 81, -17.4), null, .06, M.pasto, 4, null, 3); O.losa(R4(74.4, -17.4, 82.6, -9.6), null, .08, M.losas, 7, null, 3);   /* la rampa a la calle 16 */
  O.losa(PL([[-10.6, -11], [-10.6, borde(-10) - 2], [-3.6, borde(-4) - .6], [-3.6, -.4], [-.3, -.4], [-.3, -11]]), null, .06, M.pasto, 4, null, 3);
  O.losa(R4(-11.2, -29.6, -.2, -12.4), null, .07, M.losas, 7, null, 3); O.losa(R4(-11.2, -86.6, -.2, -79.8), null, .07, M.losas, 7, null, 3);
  O.losa(R4(51.7, -64.2, 73.6, -39.5), null, .06, SL.asf, 4, null, 3); O.losa(R4(73.6, -64, 81.4, -40.4), null, .07, M.losas, 7, null, 3);
  O.losa(PL([[34.2, 13.4], [38.8, 13.4], [36.6, 17.6], [36.2, 17.6]]), null, .055, SL.asf, 4, null, 2);   /* cuña que dejan las dos cintas de la calzada en el quiebre */
  /* bordillo del andén y de las isletas */
  { const B = O.buf(M.conc), bord = (Q, h, cerr) => { for (let k = 0; k < Q.length - (cerr ? 0 : 1); k++) { const a = P(...Q[k]), b = P(...Q[(k + 1) % Q.length]), za = zs(a), zb = zs(b); B.wall(a, b, za + h, zb + h, za - .3, zb - .3, .16, 3); } };
    const L = []; for (let v = -3.6; v <= 75.61; v += 3.3) L.push([v, 3.46]); bord(L, .15);
    for (const Q of [ISLA1, ISLA2, ISLA3]) { bord(Q, .2, true); O.losa(PL(Q), null, .17, M.pasto, 4, null, 3); }
    bord([[-3.6, 3.5], [-3.6, borde(-4) - .6], [-10.6, borde(-10) - 2]], .17); }
  /* plazas en ángulo, con su línea amarilla; las dos últimas, azules */
  { const L = 5.1, inc = -1.25, raya = v => O.losa(PL([[v - .06, 3.6], [v + .06, 3.6], [v + inc + .06, 3.6 + L], [v + inc - .06, 3.6 + L]]), null, .075, M.ama, 1, null, 2), plaza = (v, d, k) => { const p = P(v + 1.3 + inc * .5, 3.75 + 2.4), g = [NW[0] - DV[0] * inc / L, NW[1] - DV[1] * inc / L]; O.carro(p, d ? g : [-g[0], -g[1]], k, zs(p) + .07); };
    const V = []; for (let v = 12.4; v < 47; v += 2.65) V.push(v); for (let v = 56; v < 76; v += 2.65) V.push(v); for (const v of V) raya(v);
    O.losa(PL([[69.35, 3.6], [74.5, 3.6], [74.5 + inc, 8.7], [69.35 + inc, 8.7]]), null, .065, M.azul, 1, null, 2);
    for (const v of [12.4, 25.65, 36.25, 38.9, 44.2, 64, 69.3, 71.95]) plaza(v, 1, (R() * 90) | 0);
    /* motos delante de Robles Design */
    const moto = (p, d, m) => { const l = [-d[1], d[0]], z = zs(p) + .07, q = (a, b) => [p[0] + d[0] * a + l[0] * b, p[1] + d[1] * a + l[1] * b], h = (a, b, z0, L1, W1, H1, mt) => box(O.parts, q(a, b), z + z0, L1, W1, H1, d, mt); for (const a of [-.62, .64]) { const g = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .11, 14), M.rueda); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(l[0], 0, -l[1])); const c = q(a, 0); g.position.set(c[0], z + .3, -c[1]); g.castShadow = true; g.updateMatrix(); O.parts.add(g); }
      h(-.05, 0, .28, .55, .24, .3, M.gris); h(.18, 0, .6, .5, .28, .24, m); h(-.42, 0, .66, .72, .24, .12, M.osc); h(-.75, 0, .6, .3, .2, .14, m); h(.55, 0, .5, .09, .16, .5, M.gris); h(.5, 0, .98, .06, .66, .05, M.osc); h(.62, 0, .8, .14, .18, .18, m); };
    for (const v of [55.6, 56.5, 57.4, 58.4, 60.8, 61.7, 62.6]) moto(P(v - .4 + R() * .2, 5 + R() * .3), [NW[0] + DV[0] * .25, NW[1] + DV[1] * .25], M.moto[(R() * 6) | 0]); for (const w of [-7, -8, -9]) moto(P(70.2, w), DV, M.moto[(R() * 6) | 0]); }
  /* luminarias de un brazo en las isletas */
  for (const [v, w] of [[4.6, 6.4], [51.4, 6.4], [78.6, 7.4]]) { const p = P(v, w), z = zs(p); luminaria(p, z, DW, 9, 1.8, M.gris); LUCES.push([...P(v, w + 1.6), z, 11]); }

  /* ── 2. FedEx: franja de panel, muro de piedra, paño pintado, marquesina y vidriera ── */
  const HF = 7.8, HB = 5, RE = -1.6, za = Z(.1);
  cara(M.panel, 0, 0, VF, 0, Z(HB), Z(HF), 4.8); cara(M.panel, 28.4, 0, VF, 0, pie(30, 1), Z(HB), 4.8); cara(M.panel, 28.4, RE, 28.4, 0, pie(28, 1), Z(HB), 4.8); cara(M.panel, VF, 0, VF, -4, pie(VF, 0), Z(HF), 4.8);
  tapa(M.sofito, 0, RE, 28.4, 0, Z(HB), 4, true);
  cara(M.piedra, 1.2, RE, 18.2, RE, pie(8, 0), Z(HB), 3.2); cara(M.piedra, 18.2, RE, 28.4, RE, Z(3.6), Z(HB), 3.2); cara(M.conc, 18.2, RE, 28.4, RE, pie(20, 0), za, 3);
  calca('fxent', 18.25, RE, 28.35, RE, za, Z(2.85), .05);
  calca('alta', 18.3, RE, 23.2, RE, Z(3.75), Z(4.85), .05); calca('alta', 24.3, RE, 28.3, RE, Z(3.75), Z(4.85), .05); cubo(M.bla, 23.3, RE, 24.2, RE + .12, Z(3.6), 1.4);
  cubo(M.bla, 17.6, RE, 28.4, -.35, Z(2.85), .82);
  { const a = P(1.35, RE + .16), b = P(15.4, RE + .16); O.buf(M.blanco).wall(P(1.35, RE + .08), P(15.4, RE + .08), Z(3.45), Z(3.45), pie(2, 0), pie(14, 0), .16, 4); calca('graf', 1.35, RE + .16, 15.4, RE + .16, za - .02, Z(3.42), .03); }
  for (let v = 3; v < 28; v += 3.4) cubo(O.M.luz, v - .2, -.95, v + .2, -.6, Z(HB) - .04, .05, false);
  cubo(M.bla, .1, 0, 4.9, .07, Z(HB + .2), 2.4); calca('fxsig', .2, .07, 4.8, .07, Z(HB + .27), Z(HB + 2.52), .03);
  LUCES.push([...P(23, 1), Z(-.1), 7], [...P(8, .5), Z(-.1), 5]);
  /* la vuelta por la calle 15: el mismo voladizo, y macizo desde los 6 m */
  cara(M.panel, 0, -12.2, 0, 0, Z(HB), Z(HF), 4.8); cara(M.panel, 0, -12.2, 0, -6.2, pie(-1, -9), Z(HB), 4.8); cara(M.panel, 0, -6.2, 1.2, -6.2, pie(0, -6), Z(HB), 4.8); tapa(M.sofito, 0, -6.2, 1.2, RE, Z(HB), 4, true);
  cara(M.piedra, 1.2, -6.2, 1.2, RE, pie(0, -3), Z(HB), 3.2); O.buf(M.blanco).wall(P(1.12, -5.9), P(1.12, RE + .1), Z(3.45), Z(3.45), pie(0, -5), pie(0, -2), .16, 4);
  /* paño retranqueado entre los dos edificios */
  cara(M.beige, VF, -4, VD, -4, pie(34, 0), Z(6.9), 4); calca('azulp', VF + .5, -4, VD - .6, -4, Z(.9), Z(2.6), .04); O.losa(R4(VF, -4, VD, -1.4), null, .1, M.adoq, 2);

  /* ── 3. bodega blanca de FedEx sobre la calle 15, escalonada ── */
  { const S = [[-17.4, -12.2, 7.7], [-22, -17.4, 8.5], [-30, -22, 8.1]]; for (const [w0, w1, h] of S) { cara(M.blanco, 0, w0, 0, w1, pie(-1, w0), Z(h), 4); cubo(M.bla, -.05, w0, .3, w1, Z(h), .1, false); }
    cara(M.blanco, 0, -17.4, 4, -17.4, Z(7.6), Z(8.5), 4); cara(M.blanco, 4, -22, 0, -22, Z(8), Z(8.5), 4);
    calca('rejilla', 0, -21.8, 0, -17.6, Z(4.5), Z(5.6)); { const z = zs(P(-1, -19.7)); cara(M.cort, -.05, -21.8, -.05, -17.6, z - .1, z + 4.1, 1.6); }
    calca('fxs', 0, -28.7, 0, -25.4, Z(6.2), Z(7.3), .06);
    { const z = zs(P(-1, -25)); cubo(M.ama, -.5, -29.6, -.3, -12.6, z - .1, .28); }
    /* furgón arrimado al portón */
    const c = (v0, w0, v1, w1, z, h, m) => cubo(m, v0, w0, v1, w1, z, h), z = zs(P(-6, -18)); c(-6.3, -22.4, -4, -16.6, z + .95, 2.5, M.bla); c(-6.1, -22.2, -4.2, -14.3, z + .5, .45, M.osc); c(-6.2, -16.3, -4.1, -14.2, z + .65, 1.85, M.bla); c(-6.05, -14.25, -4.25, -14.12, z + 1.5, .8, M.osc);
    for (const w of [-21, -15.2]) for (const v of [-6.05, -4.25]) { const g = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .3, 16), M.rueda), q = P(v, w); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(DV[0], 0, -DV[1])); g.position.set(q[0], z + .42, -q[1]); g.castShadow = true; g.updateMatrix(); O.parts.add(g); } }

  /* ── 4. Dollarcity y Robles Design: marco de lámina verde, muros beige, vidrieras y avisos ── */
  const HD = 8.1, HV = 5.2, d = s => VD + s;
  cara(M.verde, VD, 0, VL, 0, Z(HV), Z(HD), 3.2); cara(M.verde, VD, 0, d(2), 0, pie(VD, 0), Z(HV), 3.2); cara(M.verde, d(2), 0, d(2), RE, pie(d(2), 0), Z(HV), 3.2); cara(M.verde, VD, -4, VD, 0, pie(VD, 0), Z(HD), 3.2);
  cara(M.verde, d(36.4), 0, VL, 0, pie(VL, 0), Z(HV), 3.2); cara(M.beige, d(36.4), RE, d(36.4), 0, pie(VL, 0), Z(HV), 4); tapa(M.sofito, d(2), RE, d(36.4), 0, Z(HV), 4, true);
  cara(M.beige, d(2), RE, d(32), RE, pie(d(2), 0), Z(HV), 4); cara(M.beige, d(32), RE, d(36.4), RE, Z(3), Z(HV), 4);
  for (const [a, b] of [[4.2, 9.2], [10.8, 15.8], [17.6, 22.6], [23.6, 28.6], [30, 35]]) calca('alta', d(a), RE, d(b), RE, Z(3.98), Z(5.05), .05);
  /* la segunda franja verde, sobre las puertas */
  cara(M.verde, d(2), -.9, d(36.4), -.9, Z(3), Z(3.9), 3.2); tapa(M.sofito, d(2), RE, d(36.4), -.9, Z(3), 4, true); tapa(M.verde, d(2), RE, d(36.4), -.9, Z(3.9), 3.2);
  calca('afA', d(4.2), RE, d(7.3), RE, Z(.25), Z(2.85), .05); calca('afB', d(7.5), RE, d(10.6), RE, Z(.25), Z(2.85), .05); calca('dcent', d(10.8), RE, d(16.8), RE, za, Z(2.9), .05);
  calca('rdent', d(18), RE, d(22.1), RE, za, Z(2.9), .05); calca('rdent', d(22.6), RE, d(26.6), RE, za, Z(2.9), .05); calca('grent', d(26.9), RE, d(30.4), RE, za, Z(2.9), .05);
  relieve('dc', [d(18.9), 0], DW, 14.4, 3, Z(4.95)); relieve('dcp', [d(11.3), -.9], DW, 3.9, .95, Z(3));
  cubo(M.osc, d(17.9), -.9, d(26.7), -.72, Z(2.95), .98); calca('robles', d(18), -.72, d(26.6), -.72, Z(3), Z(3.9), .03);
  for (const s of [2, 8, 14, 20, 26, 32, 37]) cubo(M.osc, d(s), -.35, d(s) + .3, .1, Z(HD), .22, false);
  for (let s = 4; s < 36; s += 4) cubo(O.M.luz, d(s) - .2, -.75, d(s) + .2, -.4, Z(HV) - .04, .05, false);
  LUCES.push([...P(d(8), 1), Z(-.1), 7], [...P(d(14), 1), Z(-.1), 8], [...P(d(24), 1), Z(-.1), 7]);
  /* costado de la calle 16, con el tercer aviso y la entrada de carros */
  const zn = pie(VL + 1, -20);
  cara(M.verde, VL, 0, VL, -17.6, Z(HV), Z(HD), 3.2); cara(M.verde, VL, 0, VL, -1.8, zn, Z(HV), 3.2); cara(M.beige, VL - .25, -1.8, VL - .25, -10, zn, Z(HV), 4); tapa(M.sofito, VL - .25, -17.6, VL, 0, Z(HV), 4, true);
  cara(M.beige, VL, -17.6, VL, -30.4, zn, Z(HD - .3), 4); cara(M.cort, VL - .3, -10, VL - .3, -17.6, Z(4.4), Z(HV), 1.6); relieve('dc', [VL, -9.2], DV, 14.4, 3, Z(4.95)); LUCES.push([...P(VL + 2, -8), zn + .9, 7]);
  /* el paso cubierto: de la avenida (d 32 a 36,4) dobla a la calle 16 (w −10 a −17,6) */
  { const v0 = d(32), v1 = d(36.4), v2 = VL - .3, zt = Z(4.6), zf = pie(VL, -12); cara(M.beige, v0, RE, v0, -17.6, zf, zt, 4); cara(M.beige, v1, -10, v1, RE, zf, zt, 4); cara(M.oscP, v0, -17.6, v2, -17.6, zf, zt, 4); cara(M.beige, v2, -10, v1, -10, zf, zt, 4);
    tapa(M.oscP, v0, -17.6, v2, -10, zt, 4, true); tapa(M.oscP, v0, -10, v1, RE, zt, 4, true); O.losa(PL([[v0, RE], [v1, RE], [v1, -10], [v2 + .3, -10], [v2 + .3, -17.6], [v0, -17.6]]), null, .07, M.losas, 7, null, 2.5);
    for (const v of [v0 + .8, v0 + 2.2, v0 + 3.6]) { const p = P(v, -1), z = zs(p); cyl(O.parts, p, z, .05, .05, .85, M.nar, 8); }
    cubo(O.M.luz, v0 + 2, -8, v0 + 2.4, -6.8, zt - .06, .06, false); LUCES.push([...P(v0 + 2.2, -7), zs(P(v0 + 2.2, -7)), 5]); }
  /* reja de listones sobre murete */
  { const zf = p => zs(p) + .55, L1 = PL([[VL + .6, .2], [VL + 2.2, .2], [VL + 2.2, -9.4]]), L2 = PL([[VL + 2.2, -17.9], [VL + 2.2, -39.6]]); for (const L of [L1, L2]) { valla(O.buf(M.conc), L, .55, 3, zs, .25); valla(O.buf(M.listones, true), L, 1.9, 1.6, zf); }
    const a = P(VL + 1.9, -27), z = zs(a); O.buf(M.conc).wall(P(VL + 2.45, -23), P(VL + 2.45, -30), z + 2.2, z + 2.2, z - .6, z - .6, .18, 3); calca('graf2', VL + 2.55, -23.4, VL + 2.55, -29.6, z + .1, z + 2.1, .03); }

  /* ── 5. cubierta del frente ── */
  const agua = (m, v0, v1, w0, w1, z, sube) => { const vm = (v0 + v1) / 2, B = O.buf(m), t = 2.4, q = (v, w, h) => p3(P(v, w), h); B.quad(q(vm, w0, z + sube), q(v0, w0, z), q(v0, w1, z), q(vm, w1, z + sube), [w0 / t, 0, w0 / t, (vm - v0) / t, w1 / t, (vm - v0) / t, w1 / t, 0]); B.quad(q(v1, w0, z), q(vm, w0, z + sube), q(vm, w1, z + sube), q(v1, w1, z), [w0 / t, (v1 - vm) / t, w0 / t, 0, w1 / t, 0, w1 / t, (v1 - vm) / t]); };
  const aguaV = (m, v0, v1, w0, w1, z, sube) => { const wm = (w0 + w1) / 2, B = O.buf(m), t = 2.4, q = (v, w, h) => p3(P(v, w), h); B.quad(q(v0, w1, z), q(v1, w1, z), q(v1, wm, z + sube), q(v0, wm, z + sube), [v0 / t, 0, v1 / t, 0, v1 / t, (w1 - wm) / t, v0 / t, (w1 - wm) / t]); B.quad(q(v0, wm, z + sube), q(v1, wm, z + sube), q(v1, w0, z), q(v0, w0, z), [v0 / t, 0, v1 / t, 0, v1 / t, (wm - w0) / t, v0 / t, (wm - w0) / t]); };
  aguaV(M.lamB, .1, VL - .1, -30.3, -.15, Z(6.9), .75); for (const [v, w] of [[14, -9], [26, -21], [45, -8], [58, -22], [66, -9]]) cubo(M.gris, v, w - 1, v + 1.8, w + 1, Z(7.1), 1.15);
  cara(M.verde, VL - .15, 0, VD, 0, Z(6.9), Z(HD), 3.2); cara(M.panel, VF, -.05, 0, -.05, Z(6.9), Z(HF), 4.8); cara(M.beige, VL, -30.4, VD, -30.4, Z(6), Z(7.7), 4);

  /* ── 6. nave de ladrillo, ala del patio y nave de lámina ── */
  const HL = 9.9, HG = 9.6, WB = -79, ladr = (v0, w0, v1, w1, h, z0) => cara(M.lad, v0, w0, v1, w1, z0 === undefined ? pie(v0, w0) - .4 : z0, Z(h), 2);
  ladr(0, WB, 0, -30, HL); ladr(0, -30, VL - 4, -30, HL - 1.5, Z(6.8));   /* el resalte sobre la cubierta del frente */
  cubo(M.conc, -.1, WB, .25, -30, Z(HL), .14, false);
  { const zc = zs(P(-1, -60)); for (const w of [-76, -66.8, -58.2, -49, -38.5]) calca('vlad', 0, w - .6, 0, w + .6, Z(6.5), Z(7.5)); for (const w of [-56, -36]) calca('vreja', 0, w - 1.2, 0, w + 1.2, zc + .9, zc + 2.1);
    cara(M.ter, -.05, -77.6, -.05, -74, Z(4.4), Z(8.4), 1.2);
    /* ductos con su sombrerete */
    for (const [w, h] of [[-52, 12.4], [-34.5, 12]]) { const p = P(-.9, w), z = Z(3.4); cyl(O.parts, p, z, .28, .28, Z(h) - z, M.gris, 12); cyl(O.parts, p, Z(h) + .25, .75, .12, .35, M.gris, 14); beam(O.parts, p3(p, z + .2), p3(P(.1, w), z + .2), .4, .4, M.gris); beam(O.parts, p3(p, Z(8)), p3(P(.1, w), Z(8)), .08, .08, M.gris, false); }
    /* subestación enrejada: tres postes, crucetas, transformadores y celdas */
    const L = PL([[-.3, -50.4], [-4.9, -50.4], [-4.9, -40], [-.3, -40]]); valla(O.buf(M.lad), L, .6, 2, zs, .22); valla(O.buf(M.barrotes, true), L, 1.9, 1.5, p => zs(p) + .6);
    const PT = [-48.6, -46, -43.4].map(w => P(-3.6, w)); for (const p of PT) cyl(O.parts, p, zs(p) - .3, .17, .11, 10.8, M.conc, 8); for (const h of [7.2, 8.4, 9.8]) { const z = zs(PT[1]) + h; beam(O.parts, p3(P(-3.6, -49.4), z), p3(P(-3.6, -42.6), z), .11, .11, M.gris, false); for (let w = -49; w <= -43; w += 1) cyl(O.parts, P(-3.6, w), z + .05, .05, .07, .28, M.osc, 6, false); }
    for (const w of [-47.3, -44.7]) { const p = P(-3.6, w), z = zs(p); box(O.parts, p, z + 4.4, 1, .8, 1.2, DW, M.gris); } cubo(M.gris, -2.4, -49.6, -.8, -45.4, zs(P(-2, -47)), 2.2); cubo(M.lam, -2.2, -44.6, -.8, -41, zs(P(-2, -43)), 2.5); }
  /* lámina gris sobre zócalo de ladrillo, con el portón terracota y blanco junto al ladrillo */
  { const W0 = -150.4, n = 6; for (let i = 0; i < n; i++) { const a = lerp(W0, WB, i / n), b = lerp(W0, WB, (i + 1) / n), z = Math.max(zs(P(-.6, a)), zs(P(-.6, b))); cara(M.lad, 0, a, 0, b, pie(0, a) - .6, z + 2.3, 2); cara(M.lam, 0, a, 0, b, z + 2.3, Z(HG), 2.4); if (i < 5) calca('vreja', 0, lerp(a, b, .35), 0, lerp(a, b, .6), z + .8, z + 1.9); }
    const z = zs(P(-.8, -83)); cubo(M.lad, -.16, -87, .1, -79, z - .4, 5.4); cara(M.ter, -.22, -86, -.22, -80.4, z, z + 2.6, 1.2); cara(M.lamB, -.22, -86, -.22, -80.4, z + 2.6, z + 4.4, 2.4);
    cubo(M.gris, -.1, W0, .2, WB, Z(HG), .12, false); for (const w of [-86.8, -79.4]) { const p = P(-7, w), y = zs(p); cyl(O.parts, p, y, .07, .07, .9, M.osc, 8); cyl(O.parts, p, y + .55, .075, .075, .15, M.ama, 8, false); } }
  /* costados del norte: ala, fondo del patio y nave alta */
  ladr(VL - 4, -30.4, VL - 4, -39.4, HL - 1.7); ladr(VL, -30.4, VL - 4, -30.4, 7.7); ladr(VL - 4, -39.4, 51.6, -39.4, HL - 1.7); ladr(0, -39.4, 51.6, -39.4, HL, Z(6.6)); ladr(51.6, -39.4, 51.6, -64.3, 7.2); ladr(51.6, -64.3, 71.6, -64.3, HL); ladr(71.6, -64.3, 71.6, -106, HL); ladr(71.6, -106, 71.6, -150.4, HL + .7); ladr(71.6, -150.4, 0, -150.4, HG, ZP - .5);
  for (const w of [-43, -45, -50, -52, -57, -59]) calca('vlad', 51.6, w + .55, 51.6, w - .55, Z(4.6), Z(5.6)); calca('vlad', 71.6, -82, 71.6, -83.4, Z(7.5), Z(8.2)); for (const v of [67, 61]) calca('vreja', v, -39.4, v - 2, -39.4, Z(1.4), Z(2.5));
  { const z = zs(P(66, -42)); cubo(M.lad, 69, -70.5, 73.4, -64.4, z - .5, 4.1); calca('vreja', 73.4, -64.9, 73.4, -70, z + .4, z + 2.8); cubo(M.lad, 70.4, -43, 78.2, -30.6, zs(P(74, -37)) - .5, 3.5); cubo(M.gris, 70.3, -43.1, 78.3, -30.5, zs(P(74, -37)) + 3, .15);
    const L = PL([[73.7, -43], [73.7, -64.2]]); valla(O.buf(M.conc), L, .3, 3, zs, .2); valla(O.buf(M.barrotes, true), L, 2, 1.5, p => zs(p) + .3);
    for (const [v, w] of [[56, -42.4], [59, -42.4], [64.6, -42.6], [55, -61], [58.2, -61], [61.4, -61]]) O.carro(P(v, w), w < -50 ? NW : DW, (R() * 90) | 0); }
  for (const w of [-46, -49.4, -52.6, -59]) O.carro(P(78.6, w), DV, (R() * 90) | 0);
  /* cubiertas: naves a dos aguas a lo largo de la manzana, con sus canales, el lomo alto de la foto aérea y extractores */
  { const zT = 8.5, nav = (v0, v1, w0, w1, n, h, m) => { const a = (v1 - v0) / n; for (let i = 0; i < n; i++) { agua(m, v0 + i * a, v0 + (i + 1) * a, w0, w1, Z(h), .9); if (i) cubo(M.gris, v0 + i * a - .2, w0, v0 + i * a + .2, w1, Z(h) + .02, .1, false); } const B = O.buf(M.lam); for (const [w, s] of [[w0, -1], [w1, 1]]) for (let i = 0; i < n; i++) { const p = p3(P(v0 + i * a, w), Z(h)), q = p3(P(v0 + (i + 1) * a, w), Z(h)), r = p3(P(v0 + (i + .5) * a, w), Z(h + .9)); if (s > 0) B.tri(p, q, r, [0, 0, 3, 0, 1.5, .4]); else B.tri(q, p, r, [0, 0, 3, 0, 1.5, .4]); } };
    nav(.2, 51.4, -150.2, -39.4, 4, zT, T.met); nav(51.4, 71.4, -150.2, -64.4, 2, zT, T.met); nav(.2, VL - 4.2, -39.3, -30.1, 5, 7.3, T.met);
    for (let w = -140; w < -40; w += 11.5) { cubo(M.gris, .3, w - .12, 51.3, w + .12, Z(zT + .93), .07, false); if (w < -66) cubo(M.gris, 51.5, w - .12, 71.3, w + .12, Z(zT + .93), .07, false); }
    { const z0 = Z(zT + .5), v0 = 7, v1 = 19, w0 = -140, w1 = -62; cara(M.lam, v0, w0, v0, w1, z0, z0 + 1.7, 2.4); cara(M.lam, v1, w1, v1, w0, z0, z0 + 1.7, 2.4); cara(M.lam, v0, w1, v1, w1, z0, z0 + 1.7, 2.4); cara(M.lam, v1, w0, v0, w0, z0, z0 + 1.7, 2.4); agua(T.met, v0 - .4, v1 + .4, w0 - .4, w1 + .4, z0 + 1.7, .7); }
    for (let k = 0; k < 9; k++) { const p = P(26 + (k % 3) * 11, -56 - k * 9.6); cyl(O.parts, p, Z(zT + .4), .35, .35, 1, M.gris, 10); cyl(O.parts, p, Z(zT + 1.4), .55, .3, .4, M.gris, 10); } }

  /* ── 7. bodega blanca del occidente, con su muelle y el patio de camiones ── */
  { const v0 = 23.4, v1 = 72.3, w0 = -187.2, w1 = -155, z = Math.max(...R4(v0, w0, v1, w1).map(zs)), zf = 1433.1, ze = zf + 7.6, wm = (w0 + w1) / 2, zb = Math.min(...R4(v0, w0, v1, w1).map(zs), zf) - 1;
    cara(M.lamB, v0, w1, v1, w1, zb, ze, 2.4); cara(M.lamB, v1, w1, v1, w0, zb, ze, 2.4); cara(M.lamB, v1, w0, v0, w0, zb, ze, 2.4); cara(M.lamB, v0, w0, v0, w1, zb, ze, 2.4);
    const B = O.buf(M.lamB), q = (v, w, h) => p3(P(v, w), h); B.tri(q(v0, w0, ze), q(v0, w1, ze), q(v0, wm, ze + 1.4), [0, 0, 13, 0, 6.5, .6]); B.tri(q(v1, w1, ze), q(v1, w0, ze), q(v1, wm, ze + 1.4), [0, 0, 13, 0, 6.5, .6]); aguaV(M.lamB, v0 - .4, v1 + .4, w0 - .4, w1 + .4, ze + .02, 1.42);
    for (let v = v0 + 4; v < v1 - 2; v += 4.2) cubo(M.gris, v, wm - .35, v + 2, wm + .35, ze + 1.35, .5, false);
    /* marquesina y portones del muelle, al sur */
    { const a = P(17.4, w0 + 1), b = P(17.4, w1 - 1), c = P(v0, w1 - 1), e = P(v0, w0 + 1); O.buf(M.lamB).quad(p3(a, zf + 4.6), p3(b, zf + 4.6), p3(c, zf + 5.3), p3(e, zf + 5.3), [0, 0, 12, 0, 12, 2.5, 0, 2.5]); for (let w = w0 + 1.4; w < w1; w += 5.8) { const p = P(17.7, w), y = zs(p); cyl(O.parts, p, y - .3, .1, .1, zf + 4.6 - y + .3, M.gris, 8); } }
    for (let w = w0 + 3; w < w1 - 5; w += 7) { const y = zs(P(v0 - .5, w + 2)); cara(M.cort, v0 - .06, w, v0 - .06, w + 4, y, y + 4.2, 1.6); LUCES.push([...P(18, w + 2), y, 5]); }
    O.losa(PL([[-6.6, -184.5], [-6.6, -157.6], [v0, -157.6], [v0, -204], [12, -196]]), null, .06, SL.asf, 4, null, 3.5); O.losa(R4(-12.4, -167.6, -6.6, -158), null, .07, M.losas, 7, null, 3);
    { const y = Math.max(zs(P(-3, -155)), zs(P(20, -155))) + 3.4; const yb = pie(-3, -153) - 1; const f = (a, b, c, e) => cara(M.blanco, a, b, c, e, yb, y, 4); f(-2.6, -157.4, -2.6, -151); f(-2.6, -151, 20, -151); f(20, -151, 20, -157.4); f(20, -157.4, -2.6, -157.4); tapa(T.met, -2.7, -157.5, 20.1, -150.9, y, 2.4); }
    /* camiones y tapia */
    for (const [v, w, k] of [[8, -163, 0], [8, -167.4, 3], [6, -171.8, 1]]) { const y = zs(P(v, w)); cubo(k === 3 ? O.M.carro[3] : M.bla, v - 3.6, w - 1.25, v + 3.4, w + 1.25, y + 1.05, 2.7); cubo(M.osc, v - 5.6, w - 1, v + 3.2, w + 1, y + .5, .5); cubo(M.bla, v - 5.9, w - 1.2, v - 3.9, w + 1.2, y + .75, 1.9); cubo(M.osc, v - 5.95, w - 1.05, v - 5.8, w + 1.05, y + 1.6, .8); for (const a of [-4.8, 1.6]) for (const s of [-1.05, 1.05]) { const g = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .3, 16), M.rueda), p = P(v + a, w + s); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(DW[0], 0, -DW[1])); g.position.set(p[0], y + .48, -p[1]); g.castShadow = true; g.updateMatrix(); O.parts.add(g); } }
    valla(O.buf(M.conc), PL([[-6.6, -168], [-6.6, -184.5], [12, -196], [23.4, -204]]), 2.2, 3, zs, .2); valla(O.buf(M.barrotes, true), PL([[-6.6, -157.6], [-6.6, -168]]), 2.1, 1.5, zs); }

  /* ── 8. esquina de la calle 15: la valla y el puesto de comida ── */
  { const p = P(-6.4, 5.2), z = zs(p), dir = [DV[0] * .5 + DW[0] * .87, DV[1] * .5 + DW[1] * .87], l = Math.hypot(...dir), D = [dir[0] / l, dir[1] / l], N = [D[1], -D[0]]; cyl(O.parts, p, z - .4, .5, .42, 6.4, M.osc, 14); box(O.parts, p, z + 5.6, 7, .5, .5, D, M.osc); box(O.parts, p, z + 6.1, 8.7, .7, 4.1, D, M.osc); for (const s of [1, -1]) rotulo(Bc, A, 'valla', [p[0] + N[0] * s * .38, p[1] + N[1] * s * .38], [N[0] * s, N[1] * s], 8.4, 3.8, z + 6.25); }
  { const c = P(-7.2, -5.8), z = zs(c); box(O.parts, c, z + .55, 3, 1.9, 1.05, DW, M.verdeL); box(O.parts, c, z + 1.6, 2.9, 1.8, .85, DW, M.osc); for (const s of [-1, 1]) box(O.parts, P(-7.2, -5.8 + s * 1.4), z + 1.6, .2, 1.9, .85, DW, M.verdeL); box(O.parts, c, z + 2.45, 3.5, 2.5, .14, DW, M.techoR); for (const s of [-.95, .95]) { const g = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .18, 14), M.rueda), p = P(-7.2 + s, -5.8); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(DV[0], 0, -DV[1])); g.position.set(p[0], z + .34, -p[1]); g.updateMatrix(); O.parts.add(g); } }

  charcos(LUCES);
  const g = O.fin(); G.scene.add(g); FEDO.group = g; FEDO.tri = O.tri; FEDO.ready = true; FEDO.P = P;
}
