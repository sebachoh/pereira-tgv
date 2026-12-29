/* Glorieta de Postobón (Dosquebradas): la avenida del Ferrocarril pasa en puente —el puente Industriales— sobre el anillo donde se
   juntan la diagonal 25 (al suroriente, junto a la planta de Postobón) y la diagonal 26 (al noroccidente, hacia Campestre A).

   Ejes (glopostobondata.js, que escribe tools/glopostobon.py): s corre por la avenida hacia el nororiente, o hacia el occidente; el origen
   es el centro del anillo. De dónde sale cada cosa:
   · foto aérea de Esri: la sección de la avenida (dos calzadas y sus dos laterales), el contorno de la glorieta, las juntas del puente
     (100 m entre ellas), los postes, los árboles de la cerca y, por el ancho de su sombra, la altura del tablero (7 m en el centro);
   · OpenStreetMap: el anillo, el gálibo de 4,50 m, el nombre del puente y las plantas de las casas;
   · IGAC 1:1.000: lo que sube la lateral occidental (hasta 4,9 m sobre la avenida entre las calles 20 y 23) y el barrio detrás de ella;
   · Street View (marzo a mayo de 2024; la rampa norte, marzo de 2026): dos tableros con una ranura en medio, cada uno sobre un cajón de
     acero color óxido y una pila redonda de concreto que se abre arriba; baranda amarilla de dos tubos; postes grises de un brazo; isla con
     tierra, piedras y matas; el muro rosado de grafitis; el centro de diagnóstico, las bodegas y la panadería; los quioscos de la 25.

   A ojo: el canto del cajón y del tablero, los muros de las rampas (concreto liso: ninguna foto los muestra de frente), el sitio exacto de
   las luminarias, señales y carros, los andenes y la altura de las casas. El suelo del juego está aquí unos 2,5 m más alto que las cotas
   del IGAC en todo el sector (Postobón incluido): se respeta, y solo se corrige lo que sube el occidente.

   La vía del tren, que es lo único inventado, corre por el eje de esta avenida: pasa por debajo, en cajón (`variantes` en track.js y
   foso.js), porque a ras de suelo atravesaba las dos rampas. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META } from '../world.js';
import { G } from './scene.js';
import { T, dFoso } from '../track.js';
import { TRK } from './trackgfx.js';
import { tex, findBld } from './landmarks.js';
import { drape, box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, hash, dentro, dlinea, bbox, corrido, suelo } from './bloques.js';
import { auto, Lienzo, PALO } from './coomnes.js';
import { arbol } from './arboles.js';
import { sm, rep, tinte, ruido, kit } from './plazasol.js';
import { GPD as D } from './glopostobondata.js';

export const GPOS = { ready: false, tri: 0, vias: 0, ocultos: 0, carros: 0, arboles: 0, pad: null };

/* ───────── ejes y medidas ───────── */
const [CX, CY] = D.c, UL = Math.hypot(D.u[0], D.u[1]), UX = D.u[0] / UL, UY = D.u[1] / UL;
export const P = (s, o) => [CX + UX * s - UY * o, CY + UY * s + UX * o];
export const so = (x, y) => { const dx = x - CX, dy = y - CY; return [dx * UX + dy * UY, dy * UX - dx * UY]; };
const EJ = [UX, UY], EJn = [-UX, -UY], OC = [-UY, UX], OR = [UY, -UX];   /* hacia el nororiente, el suroccidente, el occidente y el oriente */
const SEC = D.sec, S0 = SEC[0][0], S1 = SEC[SEC.length - 1][0], GA = -33, GB = 33, GE = -27;   /* donde cada lateral desemboca en la glorieta */
const [JA, JB] = D.juntas, RA = D.perfil[0][0], RB = D.perfil[D.perfil.length - 1][0];
const interp = (T, c) => { const Q = T.filter(r => r[c] !== null); return s => { if (s <= Q[0][0]) return Q[0][c]; const n = Q.length - 1; if (s >= Q[n][0]) return Q[n][c]; let i = 1; while (Q[i][0] < s) i++; const a = Q[i - 1], b = Q[i]; return lerp(a[c], b[c], (s - a[0]) / (b[0] - a[0])); }; };
const wF = interp(SEC, 1), wI = interp(SEC, 2), cW = interp(SEC, 3), cE = interp(SEC, 4), eI = interp(SEC, 5), eF = interp(SEC, 6);
/* perfil del tablero, redondeado: la foto da puntos cada 25 m */
const h0 = interp(D.perfil, 1), alto = s => { let a = 0; for (let k = -2; k <= 2; k++) a += h0(clamp(s + k * 5, RA, RB)); return a / 5; };
const HE = 3.9, HI = 3.6, BOR = .42, HB = .27;        /* cada tablero: del eje al borde de fuera y al de la ranura; bordillo */
const mW = s => cW(s) + HE, mE = s => cE(s) - HE;
const LOSA = .24, CAJON = 1.7, ZC = .15, ZA = .32, ZP = .175, RI = 13.5, ANDW = 2.4, ANDE = 1.9;
const enPte = s => s >= JA && s <= JB;
/* lo que la lateral occidental sube sobre la avenida (IGAC, cotas de los dos costados) */
const zw0 = interp([[-268, 0], [-250, .7], [-225, 2], [-200, 4.1], [-175, 4.8], [-150, 4.9], [-125, 3.9], [-100, 2.4], [-75, .9], [-55, 0]], 0 + 1);
const subeO = s => { let a = 0; for (let k = -2; k <= 2; k++) a += zw0(s + k * 5); return a / 5; };
/* bocacalles de la lateral occidental: calles 23 y 24 */
const BOCAS = [[-146, 3.7], [-77.7, 3.7]], enBoca = s => BOCAS.some(b => Math.abs(s - b[0]) < b[1]);
const PISO = D.piso, NARIZ_S = [[-27, -5.8], [-50, -5.6], [-50, 13.6], [-33, 13.6], [-25, 12.8], [-23.4, 8], [-23.2, 0], [-23.4, -4]], NARIZ_N = [[33, -11.2], [50, -11.2], [50, 12.5], [33, 13.3], [25, 12.6], [23.4, 8], [23.2, 0], [23.4, -6], [24, -10.6]];
/* las casas del mapa que se rehacen (centro, en s y o) */
const CASAS = [[22, -32], [21, -52], [25, -75], [29, -94], [-23, 31], [-12, 35], [59, 31], [47, 30], [88, 31], [96, 31], [104, 31], [112, 31], [120, 34], [80, 31], [71, 31], [79, 47], [88, 47], [95, 47], [102, 47], [55, 46], [59.5, 46], [64, 46], [68.5, 47], [73, 47]];

/* ───────── el suelo: el occidente, a su altura ───────── */
/* La vía pasa por debajo, en cajón (track.js, `variantes`): el terreno ya no se explana a su cota, así que aquí se le da a la avenida la que
   tenía, la de la rasante vieja. Va antes que la explanada del foso, que abre las dos rampas de la vía. */
export function padGloPostobon() {
  const V = T.zGlo, Q = V ? Array.from(V.z, (z, k) => [...so(T.X[V.i + k], T.Y[V.i + k]), z - .32]) : null; if (!Q) return; const oV = interp(Q, 1), zV = interp(Q, 2), A = Q[0][0] + 10, B = Q[Q.length - 1][0] - 10;
  /* junto al foso, llano hasta 15 m del eje: ahí van las dos calzadas, y un quiebro del suelo bajo ellas asomaría por el asfalto */
  const plano = (s, o, z) => { const zf = zV(s), ri = 7.5 + 7.5 * Math.max(sm((-215 - s) / 25), sm((s - 205) / 25)), r = ri + Math.min(38, 5 + Math.abs(zf - z) * 1.7), d = Math.abs(o - oV(s)); return d >= r ? z : z + (zf - z) * (1 - sm((d - ri) / (r - ri))) * sm((s - A) / 25) * sm((B - s) / 25); };
  const f = (a, b) => (x, y, z) => { const q = so(x, y), s = q[0], o = q[1]; if (s < a || s >= b || o < -75 || o > 150) return z; z = plano(s, o, z); if (s < -268 || s > -45 || o < 0) return z; const h = subeO(s); return h <= .01 ? z : z + h * sm((o - wI(clamp(s, S0, S1)) - .5) / 5.5) * (1 - sm((o - 112) / 38)); };
  for (const [a, b, o1] of [[A, -268, 60], [-268, -45, 150], [-45, 200, 50], [200, B, 60]]) { const c = bbox([P(a, -75), P(b, -75), P(b, o1), P(a, o1)], 1), g = f(a, b), pad = { x0: c[0], y0: c[1], x1: c[2], y1: c[3], top: g, cut: g, calles: true }; (W.pads = W.pads || []).push(pad); GPOS.pad = pad; }
}

/* ───────── antes de levantar la ciudad ───────── */
/* lo que tiende este módulo: el corredor de fachada a cerca y la glorieta, con m metros de más */
const enObra = (x, y, m) => { const q = so(x, y), s = q[0], o = q[1]; m = m || 0; if (s < S0 || s > S1 || o < -44 || o > 44) return false;
  if ((s <= GA || s >= GB || (o < 0 && s < GE + .3)) && o > eF(s) - ANDE - m && o < wF(s) + ANDW + m) return true; if (o > mE(s) && o < mW(s)) return true;
  return s > -40 && s < 40 && (dentro(s, o, PISO) || dlinea(s, o, PISO, true) < 2.3 + m || Math.hypot(s, o) < 24); };
export function prepGloPostobon() {
  if (!GPOS.pad || !W.ways || !W.cellPT) return;
  const cerca = (x, y) => Math.abs(x - CX) < 470 && Math.abs(y - CY) < 470, gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => !!(pv && pv(x, y)) || f(x, y); };
  for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || Q.cls === 3 || Q.cls === 4) continue; let den = 0;
    for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (!cerca(x, y)) continue; if (enObra(x, y, .5)) den++;
      const q = so(x, y); if (Q.lift && !Q.foot && Q.cls <= 2 && q[0] > -520 && q[0] < 460 && Math.abs(q[1]) < 34) Q.lift[k] = 0; }   /* las rampas que el mapa propagaba desde su puente */
    /* las calles que mueren contra el foso: su andén no sigue por encima de la calzada de la avenida */
    { const dx = Q[n * 2 - 2] - Q[0], dy = Q[n * 2 - 1] - Q[1]; if (Math.abs(dx * UX + dy * UY) < .75 * Math.hypot(dx, dy)) { let toca = false; for (let k = 0; k < n && !toca; k++) toca = cerca(Q[k * 2], Q[k * 2 + 1]) && dFoso(Q[k * 2], Q[k * 2 + 1]) < 15;
      if (toca) { const pv = Q.sinAndenSeg, d = (x, y) => cerca(x, y) && dFoso(x, y) < 13.5; gancho(Q, 'sinAnden', d); Q.sinAndenSeg = (a, b, c, e) => !!(pv && pv(a, b, c, e)) || d(a, b) || d(c, e); } } }
    if (!den) continue; GPOS.vias++;
    if (den === n) { Q.park = 1; for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; continue; }
    for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k, (x, y) => enObra(x, y, 1)); gancho(Q, 'sinCalzada', (x, y) => enObra(x, y, -.6));
    { const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || enObra(a, b, 1) || enObra(c, d, 1); } }
  if (W.junc) for (const J of W.junc) { if (!cerca(J.x, J.y)) continue; if (enObra(J.x, J.y, 1)) { J.sinAnden = true; J.plano = true; J.lift = -10; } else { const q = so(J.x, J.y); if (q[0] > -520 && q[0] < 460 && Math.abs(q[1]) < 34 && J.lift > 0) J.lift = 0; } }
  { const pv = W.sinSenal; W.sinSenal = (x, y) => !!(pv && pv(x, y)) || (cerca(x, y) && enObra(x, y, 2)); }
  { const pv = W.sinZona; W.sinZona = (x, y) => !!(pv && pv(x, y)) || (cerca(x, y) && enObra(x, y, 0)); }
  if (W.bHide) { for (const c of CASAS) { const p = P(c[0], c[1]), b = findBld(p[0], p[1], 5); if (b >= 0 && !W.bHide[b]) { W.bHide[b] = 1; GPOS.ocultos++; } }
    for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && cerca(W.bCx[b], W.bCy[b]) && enObra(W.bCx[b], W.bCy[b], -.5)) { W.bHide[b] = 1; GPOS.ocultos++; } }
  { const b = bbox([P(S0, -30), P(S1, -30), P(S1, 44), P(S0, 44)], 4), m = new Mascara(b[0], b[1], b[2], b[3], 2); m._caja(b, (x, y) => enObra(x, y, .8)); m.aplica(); }
  if (META.labels) for (const [n, s, o] of [['Glorieta de Postobón', 0, -8], ['Puente Industriales', -60, 4]]) if (!META.labels.some(l => l[0] === n)) { const c = P(s, o); META.labels.push([n, Math.round(c[0]), Math.round(c[1]), 2]); }
  GPOS.listo = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(2611), M = {}, DS = THREE.DoubleSide, std = (o, f) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .93, metalness: 0, side: DS, vertexColors: true }, f ? { polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f } : {}, o));
  const liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .7, metalness: 0 }, o || {}));
  M.asf = std({ map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#4b4b4d'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 20000, ['rgba(20,20,22,.2)', 'rgba(165,165,165,.09)'], 3); for (let k = 0; k < 7; k++) { c.fillStyle = 'rgba(' + (R() < .6 ? '22,22,24' : '120,120,120') + ',' + (.06 + R() * .09) + ')'; c.fillRect(R() * w, R() * h, 30 + R() * 110, 50 + R() * 170); } })) }, 1.4);
  /* las laterales y el anillo son de losas de concreto */
  M.con = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8f8d87'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 6000, ['rgba(50,50,46,.12)', 'rgba(230,230,220,.08)']); for (let k = 0; k < 8; k++) { c.fillStyle = 'rgba(30,30,28,' + (.03 + R() * .06) + ')'; c.fillRect(R() * w, 0, 12 + R() * 34, h); } c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(0, 0, w, 2.5); c.fillRect(0, 0, 2.5, h); })) }, 1.4);
  M.ado = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6d6b66'; c.fillRect(0, 0, w, h); const C = ['#8e8b84', '#85827b', '#97948c', '#7f7c76']; for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = C[(R() * 4) | 0]; c.fillRect(i * 32 + (j & 1) * 16 + 1, j * 16 + 1, 30, 14); } })) }, 1.4);
  M.pas = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5f8f45'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 7000, ['rgba(30,70,25,.22)', 'rgba(165,195,95,.16)', 'rgba(120,100,60,.12)']); })) }, 1.4);
  M.tie = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8b7860'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 7500, ['rgba(60,45,30,.2)', 'rgba(215,195,160,.16)', 'rgba(150,120,80,.2)', 'rgba(90,110,50,.12)']); })) }, 1.4);
  M.pint = std({ roughness: .8 }, 3.2);
  /* concreto de tableros, muros y pilas; acero autopatinable de los cajones, con sus juntas de montaje cada 8 m */
  M.muro = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b5b2a9'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 6000, ['rgba(60,60,55,.1)', 'rgba(240,240,230,.08)']); for (let k = 0; k < 24; k++) { const g = c.createLinearGradient(0, 0, 0, h * (.4 + R() * .6)); g.addColorStop(0, 'rgba(40,42,38,.2)'); g.addColorStop(1, 'rgba(40,42,38,0)'); c.fillStyle = g; c.fillRect(R() * w, 0, 2 + R() * 7, h); } c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(0, h / 2, w, 2); c.fillRect(0, 0, 2, h); })) });
  M.oxido = std({ roughness: .78, metalness: .15, map: rep(tex(512, 128, (c, w, h) => { c.fillStyle = '#6b3f29'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 6000, ['rgba(30,14,8,.2)', 'rgba(170,96,52,.14)', 'rgba(110,60,34,.25)'], 7); for (let k = 0; k < 40; k++) { c.fillStyle = 'rgba(' + (R() < .5 ? '40,20,12' : '165,100,60') + ',' + (.05 + R() * .1) + ')'; c.fillRect(R() * w, 0, 3 + R() * 26, h); } c.fillStyle = 'rgba(20,10,6,.55)'; c.fillRect(0, 0, 3, h); c.fillRect(0, h - 5, w, 5); c.fillRect(0, 0, w, 3); c.strokeStyle = 'rgba(235,230,215,.5)'; c.lineWidth = 1.4; for (let k = 0; k < 4; k++) { const x = 40 + k * 120 + R() * 40, y = 40 + R() * 40; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 5; i++) c.lineTo(x + 4 + i * 5, y + (i & 1 ? 7 : -3)); c.stroke(); } })) });
  /* el muro de la lateral occidental: rosado con grafitis (una vuelta, 24 × 2,6 m) */
  M.graf = std({ map: rep(tex(1024, 128, (c, w, h) => { c.fillStyle = '#d79c92'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 5000, ['rgba(120,70,60,.1)', 'rgba(255,230,220,.1)'], 6); c.fillStyle = 'rgba(90,80,75,.3)'; c.fillRect(0, h - 8, w, 8); const C = ['#2f6fa8', '#3e8f5a', '#e8e4dc', '#26262a', '#c8453c', '#e0b23a', '#6a5a9c'];
    for (let k = 0; k < 13; k++) { const x = 30 + k * 76 + R() * 24, y = 52 + R() * 24, a = C[k % 7], b = C[(k * 3 + 2) % 7]; c.lineJoin = 'round'; for (let v = 0; v < 3; v++) { const q = []; for (let i = 0; i < 7; i++) q.push([x + (R() - .5) * 58, y + (R() - .5) * 74]); c.beginPath(); c.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 6; i++) c.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); c.closePath(); c.fillStyle = v & 1 ? b : a; if (v < 2) c.fill(); c.strokeStyle = v === 2 ? '#f1ede4' : '#26262a'; c.lineWidth = v === 2 ? 2 : 3; c.stroke(); } } })) });
  M.charco = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, emissiveMap: tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#8a8a8a'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) }); M.charco.userData.night = .3;
  M.pared = std({ roughness: .9 }); M.pintura = std({ roughness: .42, metalness: .3 });
  M.amar = liso(0xd9981f, { roughness: .55, metalness: .1 }); M.galv = liso(0x8e9396, { roughness: .5, metalness: .5 }); M.negro = liso(0x1f2123); M.poste = liso(0xaaa79e, { roughness: .95 }); M.roca = liso(0xc9bfae, { roughness: .95, flatShading: true }); M.verde = liso(0x1f6b45); M.nar = liso(0xd9552a); M.bla = liso(0xe9e8e2);
  return M;
}

/* ───────── fachadas y avisos ─────────
   Solo se escriben los nombres que se leen en Street View; los logotipos no se copian */
function calcas() {
  const A = new Lienzo(2048, 1024), V = '#2b3841', LZ = '#ffdca0', vent = (d, x, y, a, b, on) => { d.r(x - .06, y - .06, a + .12, b + .12, '#c9c8c2'); d.r(x, y, a, b, V); d.r(x + a / 2 - .03, y, .06, b, '#c9c8c2'); d.r(x + .1, y + b * .55, a * .3, b * .35, 'rgba(255,255,255,.12)'); if (on) d.luz(x, y, a, b, LZ); };
  const sucio = (d, n) => { const R = rnd(n); for (let k = 0; k < 90; k++) d.r(R() * d.Wm, R() * d.Hm, .1 + R() * .5, .2 + R() * 1.4, 'rgba(60,60,50,.035)'); d.r(0, 0, d.Wm, .35, 'rgba(60,60,55,.25)'); };
  const persiana = (d, x, y, a, b, col) => { d.r(x, y, a, b, col); for (let q = y; q < y + b; q += .16) d.r(x, q, a, .035, 'rgba(0,0,0,.28)'); };
  /* el edificio blanco de la esquina: locales con su franja verde y el centro de diagnóstico automotor (31 m de fachada, de la punta a la diagonal 25) */
  A.add('cda', 31, 7, 36, d => { d.r(0, 0, 31, 7, '#eceae4'); sucio(d, 5); for (let k = 0; k < 6; k++) vent(d, 1 + k * 2.85, 4.2, 1.7, 1.45, k % 3 === 1);
    d.r(.4, .3, 17.2, 2.3, '#27323a'); for (let x = .4; x < 17.6; x += 1.72) d.r(x, .3, .1, 2.3, '#b9bcbc'); d.luz(.6, .4, 16.8, 2, '#c9a468'); d.r(0, 2.65, 8.6, .75, '#1f7a54'); d.r(8.6, 2.65, 9, .75, '#e0a92c'); d.r(0, 2.6, 17.6, .1, '#4a4c4c'); d.r(2.3, 2.85, .12, .36, '#fff'); d.r(2.18, 2.97, .36, .12, '#fff'); d.r(8.6, 2.65, 9, .16, '#1f7a54');
    d.texto('C.D.A.', 20.6, 5.5, .62, '#2f6f55', '700', PALO); d.texto('REVISIÓN', 20.6, 4.75, .4, '#2f6f55', '700', PALO); d.texto('TÉCNICO MECÁNICA', 20.6, 4.2, .4, '#2f6f55', '700', PALO);
    d.r(24, 0, 5, 3.5, '#2f7a5c'); persiana(d, 24.35, 0, 4.3, 3.15, '#3a4146'); d.r(24, 4.3, 5.2, 1.7, '#2f7a5c'); d.r(24.25, 4.55, 4.7, 1.2, '#d6d9cf'); d.texto('TÉCNICO MECÁNICA', 26.6, 5, .42, '#4d6a5c', '700', PALO); d.r(0, .3, 24, .25, '#2f7a5c'); });
  /* la bodega amarilla de la diagonal 25 (dos cuerpos) y la gris del servicio de colisión */
  A.add('ama', 20, 7.6, 36, d => { d.r(0, 0, 20, 7.6, '#e0ae1c'); sucio(d, 8); persiana(d, 1, 0, 4.6, 4.6, '#26282b'); d.r(6.4, 0, 1.1, 2.2, '#2b2d30'); d.r(8.2, 0, 11, 2.9, '#2a2e31'); for (let x = 8.2; x < 19; x += 2.2) d.r(x, 0, .5, 2.9, '#e0ae1c'); d.luz(8.8, .2, 10, 2.4, '#8a7444'); vent(d, 9.2, 4.1, 3, 1.5); vent(d, 14, 4.1, 3, 1.5, 1); d.r(0, 3, 20, .14, 'rgba(0,0,0,.25)'); d.r(0, 7.35, 20, .25, '#5a5247'); });
  A.add('ama2', 21, 7.6, 36, d => { d.r(0, 0, 21, 7.6, '#e3b01b'); sucio(d, 9); for (const [x, a, b] of [[1.2, 5.4, 5.4], [8, 5, 3.4], [15, 4.6, 4.6]]) { d.r(x, 0, a, b, '#1d2023'); d.r(x + .5, .1, a - 1.6, b * .55, '#4a4e50'); d.luz(x + .3, .2, a - .6, b - .6, '#6d5c38'); d.r(x, 0, .5, b, '#26282b'); } d.r(0, 7.35, 21, .25, '#5a5247'); });
  A.add('gris', 21, 7, 36, d => { d.r(0, 0, 21, 7, '#d3d4d1'); sucio(d, 10); d.r(1, 0, 5.6, 4.2, '#23282b'); d.luz(1.4, .2, 4.8, 3.4, '#6d5c38'); d.r(.8, 4.5, 7.6, 1.2, '#c3c2ae'); d.texto('Servicio COLISIÓN', 4.6, 4.88, .62, '#5d8a72', '700', PALO); d.r(7.6, 0, 1, 2.2, '#8a8f91'); d.r(12.4, 4.7, 5.4, 1.2, '#d0c6ae'); d.texto('NISSAN', 15.1, 5.05, .62, '#b9a98c', '700', PALO); vent(d, 14.6, 2.6, 2, 1.5); });
  /* la panadería: cuatro pisos blancos con filetes amarillos, y la casa lisa de al lado */
  A.add('pan', 11.4, 12.4, 34, d => { d.r(0, 0, 11.4, 12.4, '#efeee9'); sucio(d, 11); for (const y of [6.2, 9.2, 12.05]) d.r(0, y, 11.4, .2, '#e2b43a'); for (let p = 0; p < 3; p++) for (let k = 0; k < 3; k++) vent(d, 1.1 + k * 3.5, 4.35 + p * 2.95, k === 1 && p === 1 ? 1.2 : 1.9, 1.25, (p + k) % 3 === 0);
    d.r(.3, 0, 10.8, 2.5, '#2a3236'); for (let x = .3; x < 11; x += 1.8) d.r(x, 0, .14, 2.5, '#d9d8d2'); d.luz(.5, .1, 10.4, 2.2, '#e8bd74'); d.r(0, 2.75, 11.4, .95, '#2f8d57'); d.r(6.6, 2.82, 4.6, .8, '#c98a4e'); d.texto('PANADERÍA', 3.4, 2.98, .58, '#f4f2e6', '700', PALO); d.luz(0, 2.75, 11.4, .95, '#4a4a40'); d.r(0, 2.45, 11.4, .3, '#1f6d42'); });
  A.add('lisa', 13.4, 7.4, 34, d => { d.r(0, 0, 13.4, 7.4, '#e9e7e1'); sucio(d, 12); d.r(.4, 4.4, 11.6, 2.9, '#b98b74'); for (let k = 0; k < 3; k++) vent(d, 2.4 + k * 3.2, 5.2, 1.7, 1, k === 1); d.r(2, 0, 1, 2.1, '#3a2f2a'); d.r(0, 0, 2, .7, '#b4483c'); d.r(3, 0, 10.4, .7, '#b4483c'); });
  /* los quioscos del andén de la diagonal 25 */
  A.add('kio', 9.6, 2.8, 48, d => { d.r(0, 0, 9.6, 2.8, '#b9b9b4'); for (let x = 0; x < 9.6; x += 2.4) { persiana(d, x + .1, 0, 2.2, 1.95, x > 4 && x < 6 ? '#8f9290' : '#c9c9c5'); d.r(x, 0, .1, 2, '#c8502e'); } d.r(0, 2, 9.6, .8, '#1f3fa0'); d.r(0, 2, 9.6, .09, '#d23a34'); d.r(0, 2.7, 9.6, .1, '#d23a34'); d.texto('Postobón', 2.5, 2.22, .44, '#e9574a', 'italic 700', PALO); d.texto('Cholao', 6.6, 2.2, .5, '#f4f4f0', 'italic 700', PALO); d.luz(0, 2, 9.6, .8, '#5a5a60'); });
  /* la señal elevada de la entrada sur, la valla de la cubierta, el pare y el rombo de glorieta */
  A.add('via', 5, 2.5, 80, d => { d.rr(0, 0, 5, 2.5, '#f2f2ee'); d.rr(.06, .06, 4.88, 2.38, '#14694a'); const T = (t, x, y) => d.texto(t, x, y, .4, '#f2f2ee', '700', PALO); T('Santa Rosa', 2.5, 1.86); T('Barrio', .95, 1.05); T('Guaduales', 1.1, .5); T('Av. S.', 4.1, 1.05); T('Bolívar', 4.1, .5); d.aro(2.6, 1, .26, '#f2f2ee', .09); d.linea(2.6, 1.28, 2.6, 1.62, '#f2f2ee', .09); d.linea(2.6, .72, 2.6, .4, '#f2f2ee', .09); d.linea(2.3, 1, 2, 1, '#f2f2ee', .09); d.linea(2.9, 1, 3.2, 1, '#f2f2ee', .09); d.luz(0, 0, 5, 2.5, '#30302c'); });
  A.add('valla', 6, 3, 40, d => { d.rr(0, 0, 6, 3, '#9db3a4'); d.texto('REVISIÓN', 3, 1.95, .6, '#58776a', '700', PALO); d.texto('TÉCNICO MECÁNICA', 3, 1.1, .56, '#58776a', '700', PALO); d.r(2.4, .3, 3.2, .5, '#58776a'); });
  A.add('pare', .8, .8, 90, d => { const c = d.c, oct = (r, col) => { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 8; k++) { const a = (k + .5) * .7854; c.lineTo(d.X(.4 + Math.cos(a) * r), d.Y(.4 + Math.sin(a) * r)); } c.fill(); }; c.clearRect(0, 0, 80, 80); oct(.42, '#f0f0ec'); oct(.385, '#c3272b'); d.texto('PARE', .4, .31, .25, '#f4f4f0', '700', PALO); });
  A.add('rombo', .9, .9, 80, d => { const c = d.c, r = (k, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(d.X(.45), d.Y(.45 + k)); c.lineTo(d.X(.45 + k), d.Y(.45)); c.lineTo(d.X(.45), d.Y(.45 - k)); c.lineTo(d.X(.45 - k), d.Y(.45)); c.fill(); }; r(.45, '#1c1c1c'); r(.41, '#eab818'); d.aro(.45, .45, .14, '#1c1c1c', .06); });
  return A;
}

/* ───────── la obra ───────── */
export function buildGloPostobon() {
  if (!GPOS.listo || GPOS.ready) return;
  const O = new Obra('glopostobon'), R = rnd(1931), M = materiales(), A = calcas(), cal = A.mat(.9); cal.alphaTest = .5; cal.side = THREE.DoubleSide; TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const K = kit(O), Ba = O.buf(M.asf, false, 2), Bc = O.buf(M.con, false, 2), Bd = O.buf(M.ado, false, 2), Bv = O.buf(M.pas, false, 2), Bt = O.buf(M.tie, false, 2), Bp = O.buf(M.pint, false, 3), Bm = O.buf(M.muro), Bo = O.buf(M.oxido), Bw = O.buf(M.pared), Bg = O.buf(M.graf), Bk = O.buf(cal, false, 3), Bz = O.buf(M.charco, false, 9), LUCES = []; TRK.nightMats.push(M.charco);
  const BLA = tinte('#ecece6'), AMA = tinte('#e0a92c'), GRIS = tinte('#cfcdc5'), SOMB = tinte('#a9a79f'), NEG = tinte('#2a2a2c'), sq = (s, o) => { const p = P(s, o); return suelo(p[0], p[1]); };
  const Z0 = (() => { const m = new Map(); return s => { const k = Math.round(s * 4); let v = m.get(k); if (v === undefined) { v = sq(s, (cW(s) + cE(s)) / 2); m.set(k, v); } return v; }; })();
  const zD = s => Z0(s) + alto(s), zO = s => Z0(s) + (s < 0 ? subeO(s) : 0), p3 = (s, o, z) => { const p = P(s, o); return [p[0], p[1], z]; };

  /* franja entre dos desvíos, con su cota en cada borde (o crece al occidente: el orden s0-a, s1-a, s1-b, s0-b mira hacia arriba) */
  const tira = (B, s0, s1, a, b, za, zb, t, col) => { const a0 = a(s0), a1 = a(s1), b0 = b(s0), b1 = b(s1); if (b0 - a0 < .01 && b1 - a1 < .01) return; const k = t || 4; B.quad(p3(s0, a0, za(s0)), p3(s1, a1, za(s1)), p3(s1, b1, zb(s1)), p3(s0, b0, zb(s0)), [a0 / k, s0 / k, a1 / k, s1 / k, b1 / k, s1 / k, b0 / k, s0 / k], col); };
  /* cara vertical a lo largo; sd > 0: mira al occidente */
  const cara = (B, sd, s0, s1, a, z0, z1, t, col) => { const k = t || 3, q0 = p3(s0, a(s0), z0(s0)), q1 = p3(s1, a(s1), z0(s1)), t1 = p3(s1, a(s1), z1(s1)), t0 = p3(s0, a(s0), z1(s0)), h = z1(s0) - z0(s0), g = z1(s1) - z0(s1); if (h < .005 && g < .005) return;
    if (sd < 0) B.quad(q0, q1, t1, t0, [s0 / k, 0, s1 / k, 0, s1 / k, g / k, s0 / k, h / k], col); else B.quad(q1, q0, t0, t1, [-s1 / k, 0, -s0 / k, 0, -s0 / k, h / k, -s1 / k, g / k], col); };
  const mas = (f, d) => s => f(s) + d;
  const cortes = (a, b, paso, ...ex) => { const L = [a, b]; for (let s = Math.ceil(a / paso) * paso; s < b; s += paso) if (s - a > .4 && b - s > .4 && !ex.some(e => Math.abs(e - s) < .5)) L.push(s); for (const e of ex) if (e > a + .1 && e < b - .1) L.push(e); return L.sort((x, y) => x - y); };
  const cadaTramo = (L, f) => { for (let i = 1; i < L.length; i++) f(L[i - 1], L[i], (L[i - 1] + L[i]) / 2); };
  const poli = (B, Q, dz, t, zf) => drape(B, Q.map(q => P(q[0], q[1])), [], dz, (x, y) => { const q = so(x, y); return [q[1] / t, q[0] / t]; }, 3.5, zf || suelo);
  const borde = (Q, cerr, z0, z1, col) => { const n = Q.length; for (let k = 0; k < (cerr ? n : n - 1); k++) { const a = Q[k], b = Q[(k + 1) % n], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let i = 0; i < m; i++) { const u = [lerp(a[0], b[0], i / m), lerp(a[1], b[1], i / m)], v = [lerp(a[0], b[0], (i + 1) / m), lerp(a[1], b[1], (i + 1) / m)], zu = sq(u[0], u[1]), zv = sq(v[0], v[1]); Bm.quad(p3(u[0], u[1], zu + z0), p3(v[0], v[1], zv + z0), p3(v[0], v[1], zv + z1), p3(u[0], u[1], zu + z1), null, col || GRIS); } } };

  /* ── 1. la avenida: calzadas, rampas y tableros ── */
  const LM = cortes(S0, S1, 4, JA, JB, RA, RB), aEf = mas(mE, BOR), aEi = s => cE(s) + HI - BOR, aWi = s => cW(s) - HI + BOR, aWf = mas(mW, -BOR), zc = mas(zD, ZC), zb = mas(zD, HB), zd = zD;
  cadaTramo(LM, (s0, s1, m) => {
    tira(Ba, s0, s1, aEf, aEi, zc, zc, 12); tira(Ba, s0, s1, aWi, aWf, zc, zc, 12);
    /* bordillos de fuera */
    for (const [a, b, sd, dent] of [[mE, aEf, -1, aEf], [aWf, mW, 1, aWf]]) { tira(Bm, s0, s1, a, b, zb, zb, 3, GRIS); cara(Bm, -sd, s0, s1, dent, mas(zD, ZC - .03), zb, 3, GRIS); }
    if (enPte(m)) {   /* dos tableros: bordillo a cada lado de la ranura, canto de la losa y cajón de acero */
      for (const [ce, sg] of [[cE, 1], [cW, -1]]) { const i0 = s => ce(s) + sg * (HI - BOR), i1 = s => ce(s) + sg * HI, f1 = s => ce(s) - sg * HE, zl = mas(zD, -LOSA), za = mas(zD, -LOSA - CAJON), lo = (f, g) => (sg > 0 ? [f, g] : [g, f]);
        { const [a, b] = lo(i0, i1); tira(Bm, s0, s1, a, b, zb, zb, 3, GRIS); cara(Bm, -sg, s0, s1, i0, mas(zD, ZC - .03), zb, 3, GRIS); }
        cara(Bm, sg, s0, s1, i1, zl, zb, 3, GRIS); cara(Bm, -sg, s0, s1, f1, zl, zb, 3, GRIS);
        { const [a, b] = lo(f1, i1), k = 3; Bm.quad(p3(s0, b(s0), zl(s0)), p3(s1, b(s1), zl(s1)), p3(s1, a(s1), zl(s1)), p3(s0, a(s0), zl(s0)), [b(s0) / k, s0 / k, b(s1) / k, s1 / k, a(s1) / k, s1 / k, a(s0) / k, s0 / k], SOMB); }
        const tE = mas(ce, -2.45), tW = mas(ce, 2.25), bE = mas(ce, -1.85), bW = mas(ce, 1.65), uv = [s0 / 8, 0, s1 / 8, 0, s1 / 8, 1, s0 / 8, 1];
        Bo.quad(p3(s0, bE(s0), za(s0)), p3(s1, bE(s1), za(s1)), p3(s1, tE(s1), zl(s1)), p3(s0, tE(s0), zl(s0)), uv); Bo.quad(p3(s1, bW(s1), za(s1)), p3(s0, bW(s0), za(s0)), p3(s0, tW(s0), zl(s0)), p3(s1, tW(s1), zl(s1)), [s1 / 8, 0, s0 / 8, 0, s0 / 8, 1, s1 / 8, 1]);
        Bo.quad(p3(s0, bW(s0), za(s0)), p3(s1, bW(s1), za(s1)), p3(s1, bE(s1), za(s1)), p3(s0, bE(s0), za(s0)), uv, SOMB); }
      return; }
    /* rampas y tramo a nivel: separador de adoquín entre las dos calzadas y muros a los lados */
    { const c = s => cE(s) + HI - BOR, e = s => cW(s) - HI + BOR; cara(Bm, -1, s0, s1, c, mas(zD, ZC - .03), zb, 3, GRIS); cara(Bm, 1, s0, s1, e, mas(zD, ZC - .03), zb, 3, GRIS); tira(Bd, s0, s1, c, e, zb, zb, 2.4); }
    cara(Bm, -1, s0, s1, mE, s => Z0(s) - .4, zb, 3, GRIS); cara(Bm, 1, s0, s1, mW, s => Math.min(zO(s), zD(s)) - .4, zb, 3, GRIS);
  });
  /* juntas del puente, tapas de los estribos y su banca con las columnas cortas que se ven desde la glorieta */
  for (const s of [JA, JB]) { const sg = s < 0 ? 1 : -1, z = Z0(s), zt = zD(s) - LOSA, ze = zt - CAJON - .25; for (const [a, b] of [[aEf(s), aEi(s)], [aWi(s), aWf(s)]]) Bp.quad(p3(s - .14, a, zD(s) + ZP), p3(s + .14, a, zD(s) + ZP), p3(s + .14, b, zD(s) + ZP), p3(s - .14, b, zD(s) + ZP), null, NEG);
    Bm.quad(p3(s - sg * .02, mE(s), z - .4), p3(s - sg * .02, mW(s), z - .4), p3(s - sg * .02, mW(s), zt + .2), p3(s - sg * .02, mE(s), zt + .2), [0, 0, 5.5, 0, 5.5, 2, 0, 2], SOMB);
    const L = mW(s) - mE(s), c = P(s + sg * .9, (mW(s) + mE(s)) / 2); box(O.parts, c, ze - 1, L, 1.7, 1, OC, O.M.hormigon); for (let k = 0; k < 7; k++) { const p = P(s + sg * .95, mE(s) + 1 + (L - 2) * k / 6); cyl(O.parts, p, z - .3, .42, .42, ze - 1 - z + .3, O.M.hormigon, 12); }
    for (const ce of [cE, cW]) for (const d of [-1.3, 1.1]) box(O.parts, P(s + sg * .9, ce(s) + d), ze, .6, .6, .25, OC, M.negro, false); }
  /* las dos pilas: fuste redondo que se abre en copa rectangular a lo ancho del cajón */
  for (const ce of [cE, cW]) { const s = .6, zp = zD(s) - LOSA - CAJON, zg = sq(s, ce(s)) - .4, N = 28, an = [[zg, .82, .82, 1], [zp - 2.15, .82, .82, 1], [zp - .75, 1.95, .95, .35], [zp - .02, 2.05, 1, .3]], pt = (r, k) => { const a = k / N * 6.2832, c = Math.cos(a), q = Math.sin(a), e = Math.pow(Math.pow(Math.abs(c), 2 / r[3]) + Math.pow(Math.abs(q), 2 / r[3]), -r[3] / 2); return p3(s + q * e * r[2], ce(s) - .1 + c * e * r[1], r[0]); };
    for (let i = 1; i < an.length; i++) for (let k = 0; k < N; k++) Bm.quad(pt(an[i - 1], k + 1), pt(an[i - 1], k), pt(an[i], k), pt(an[i], k + 1), [(k + 1) / 8, an[i - 1][0] / 3, k / 8, an[i - 1][0] / 3, k / 8, an[i][0] / 3, (k + 1) / 8, an[i][0] / 3], GRIS); }

  /* ── 2. barandas amarillas: dos tubos gruesos sobre postes de lámina ── */
  { const baranda = (f, a, b) => { const L = cortes(a, b, 4); cadaTramo(L, (s0, s1) => { const u = p3(s0, f(s0), 0), v = p3(s1, f(s1), 0); for (const h of [.42, .82]) beam(O.parts, [u[0], u[1], zD(s0) + HB + h], [v[0], v[1], zD(s1) + HB + h], .15, .15, M.amar, false); });
      const n = Math.round((b - a) / 2); for (let k = 0; k <= n; k++) { const s = lerp(a, b, k / n); box(O.parts, P(s, f(s)), zD(s) + HB - .02, .1, .24, .94, EJ, M.amar, false); } };
    const eE = mas(mE, .2), eW = mas(mW, -.2); baranda(eE, -158, 140); baranda(eW, -98, 146);
    baranda(s => cE(s) + HI - .2, JA + .3, JB - .3); baranda(s => cW(s) - HI + .2, JA + .3, JB - .3); }

  /* ── 3. laterales, separadores y andenes ── */
  for (const [a, b] of [[S0, GA], [GB, S1]]) { const ex = []; for (const c of BOCAS) ex.push(c[0] - c[1], c[0] + c[1]);
    const zl = mas(zO, ZC), za = mas(zO, ZA), ze = mas(Z0, ZC), zea = mas(Z0, ZA);
    cadaTramo(cortes(a, a < 0 ? GE : b, 4, JA, JB, GA, ...ex), (s0, s1, m) => { const oc = m < GA || m > GB;   /* la oriental del sur llega 6 m más adentro */
      if (oc) tira(Bc, s0, s1, wI, wF, zl, zl, 4); tira(Bc, s0, s1, eF, eI, ze, ze, 4);
      /* sardineles y separadores de pasto: el occidental cae en talud de la lateral a la avenida donde aquella va más alta */
      if (oc) cara(Bm, 1, s0, s1, wI, mas(zO, ZC - .03), za, 3, GRIS); cara(Bm, -1, s0, s1, eI, mas(Z0, ZC - .03), zea, 3, GRIS);
      if (!enPte(m)) { if (oc) tira(Bv, s0, s1, mW, wI, s => Math.min(zO(s), zD(s)) + Math.min(ZA, HB), za, 4); tira(Bv, s0, s1, eI, mE, zea, zea, 4); }
      /* andén oriental, de adoquín */
      const eA = mas(eF, -ANDE); tira(Bd, s0, s1, eA, eF, zea, zea, 2.4); cara(Bm, 1, s0, s1, eF, mas(Z0, ZC - .03), zea, 3, GRIS); cara(Bm, -1, s0, s1, eA, mas(Z0, -.4), zea, 3, GRIS);
      if (!oc) return; const wA = mas(wF, ANDW); if (enBoca(m)) { tira(Bc, s0, s1, wF, mas(wF, ANDW + 1.6), zl, s => { const p = P(s, wF(s) + ANDW + 1.6); return Math.max(suelo(p[0], p[1]), zO(s) - .3) + ZC; }, 4); return; }
      tira(Bd, s0, s1, wF, wA, za, za, 2.4); cara(Bm, -1, s0, s1, wF, mas(zO, ZC - .03), za, 3, GRIS); cara(Bm, 1, s0, s1, wA, mas(zO, -.6), za, 3, GRIS);
    }); }

  /* ── 4. la glorieta: anillo, narices de tierra bajo el puente, isla, mediana de la diagonal 26 y andenes ── */
  poli(Bc, PISO, ZC, 4); poli(Bt, NARIZ_S, ZA, 4); poli(Bt, NARIZ_N, ZA, 4); borde(NARIZ_S, true, ZC - .03, ZA); borde(NARIZ_N, true, ZC - .03, ZA);
  poli(Bv, D.mediana, ZA, 4); borde(D.mediana, true, ZC - .03, ZA, AMA);
  { const circ = (r, n, f) => { const Q = []; for (let k = 0; k < n; k++) { const a = k / n * 6.2832; Q.push([Math.cos(a) * r, Math.sin(a) * r]); } return f ? Q.filter(f) : Q; }, domo = (x, y) => suelo(x, y) + .5 * (1 - Math.pow(Math.min(1, Math.hypot(...so(x, y)) / RI), 2));
    const IS = circ(RI, 64); borde(IS, true, ZC - .03, ZA + .06); poli(Bt, IS, ZA + .06, 4, domo);
    /* el oriente de la isla, a cielo abierto, va sembrado */
    poli(Bv, circ(RI - .5, 64, q => q[1] < -3.4), ZA + .09, 4, domo);
    /* línea amarilla al pie del sardinel y trazos entre los dos carriles del anillo */
    const arco = (r, g, a0, a1, col) => { const v = (rr, a) => p3(Math.cos(a) * rr, Math.sin(a) * rr, sq(Math.cos(a) * rr, Math.sin(a) * rr) + ZP); Bp.quad(v(r, a0), v(r + g, a0), v(r + g, a1), v(r, a1), null, col); };
    for (let k = 0; k < 72; k++) arco(RI + .25, .14, k / 72 * 6.2832, (k + 1) / 72 * 6.2832, AMA); for (let k = 0; k < 24; k++) arco(18.6, .12, k / 24 * 6.2832, (k + .45) / 24 * 6.2832, BLA); }
  { const F0 = corrido(PISO, 2.2); for (const [i, j] of [[0, 7], [8, 15], [19, 23], [24, 32]]) { const F = F0.slice(), punta = (k, a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); F[k] = [PISO[k][0] + (b[1] - a[1]) / l * 2.2, PISO[k][1] - (b[0] - a[0]) / l * 2.2]; }; punta(i, PISO[i], PISO[i + 1]); punta(j, PISO[j - 1], PISO[j]);   /* en las puntas, a escuadra */
    for (let k = i; k < j; k++) { const a = PISO[k], b = PISO[k + 1], c = F[k + 1], d = F[k], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)), mx = (u, v, t) => { const q = [lerp(u[0], v[0], t), lerp(u[1], v[1], t)]; return p3(q[0], q[1], sq(q[0], q[1]) + ZA); };
      for (let t = 0; t < n; t++) { const p0 = mx(a, b, t / n), p1 = mx(a, b, (t + 1) / n), q1 = mx(d, c, (t + 1) / n), q0 = mx(d, c, t / n), u = p => [p[0] / 2.4, p[1] / 2.4]; Bd.quad(p0, q0, q1, p1, [...u(p0), ...u(q0), ...u(q1), ...u(p1)]); const l = (p, dz) => [p[0], p[1], p[2] + dz]; Bm.quad(l(p0, -.2), l(p1, -.2), p1, p0, null, GRIS); Bm.quad(l(q1, -.6), l(q0, -.6), q0, q1, null, GRIS); } } } }

  /* ── 5. la pintura ── */
  { const raya = (a, g, za, s0, s1, col) => tira(Bp, s0, s1, mas(a, -g / 2), mas(a, g / 2), za, za, 2, col), zv = mas(zD, ZP), zl = mas(zO, ZP), ze = mas(Z0, ZP);
    cadaTramo(cortes(S0, S1, 4), (s0, s1) => { raya(mas(aEi, -.25), .12, zv, s0, s1, AMA); raya(mas(aWi, .25), .12, zv, s0, s1, AMA); raya(mas(aEf, .25), .12, zv, s0, s1, BLA); raya(mas(aWf, -.25), .12, zv, s0, s1, BLA); });
    for (let s = S0 + 3; s < S1 - 4; s += 8) { raya(cE, .13, zv, s, s + 3.2, BLA); raya(cW, .13, zv, s, s + 3.2, BLA); if (s < GA - 8 || s > GB + 9) { raya(t => (wF(t) + wI(t)) / 2, .13, zl, s, s + 3.2, BLA); raya(t => (eF(t) + eI(t)) / 2, .13, ze, s, s + 3.2, BLA); } }
    /* cebras de las cuatro laterales, con su línea de pare (fechadas en la foto aérea) */
    const cebra = (s, a, b, pare) => { for (let o = a(s) + .5; o < b(s) - .6; o += 1) { const d = o - a(s); raya(t => a(t) + d + .25, .5, t => sq(t, o) * 0 + (o > 0 ? zO(t) : Z0(t)) + ZP, s - 1.8, s + 1.8, BLA); } if (pare) Bp.quad(p3(s + pare - .2, a(s) + .3, (a(s) > 0 ? zO(s) : Z0(s)) + ZP), p3(s + pare + .2, a(s) + .3, (a(s) > 0 ? zO(s) : Z0(s)) + ZP), p3(s + pare + .2, b(s) - .3, (a(s) > 0 ? zO(s) : Z0(s)) + ZP), p3(s + pare - .2, b(s) - .3, (a(s) > 0 ? zO(s) : Z0(s)) + ZP), null, BLA); };
    cebra(-35.2, eF, eI, -3); cebra(-36, wI, wF); cebra(37, eF, eI); cebra(48, wI, wF, 3);
    /* la diagonal 26: línea de pare y cebra; la 25: cebra y doble línea amarilla */
    const trav = (a, b, g, col) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * g / 2, ny = (b[0] - a[0]) / l * g / 2, z = q => p3(q[0], q[1], sq(q[0], q[1]) + ZP); Bp.quad(z([a[0] - nx, a[1] - ny]), z([b[0] - nx, b[1] - ny]), z([b[0] + nx, b[1] + ny]), z([a[0] + nx, a[1] + ny]), null, col); };
    trav([8.6, 30.6], [17.2, 25.9], .45, BLA); for (let k = 0; k < 6; k++) { trav([11.6 + k * 1.15, 36.4], [12.2 + k * 1.15, 39], .5, BLA); trav([26.6 + k * 1, 37.4], [27.3 + k * 1, 40], .5, BLA); }
    for (let k = 0; k < 11; k++) trav([-6.6 + k * 1.1, -33.5], [-6.6 + k * 1.1, -30.3], .5, BLA); for (const d of [-.16, .16]) trav([-1.6 + d, -34.6], [-1.5 + d, -42], .12, AMA); }

  /* ── 6. alumbrado de la avenida, postes de concreto del oriente con sus cables, señales y barras de la entrada sur ── */
  const baculo = (p, z, dir, h) => { cyl(O.parts, p, z, .12, .07, h, M.galv, 8, false); const b = [p[0] + dir[0] * 1.9, p[1] + dir[1] * 1.9]; beam(O.parts, [p[0], p[1], z + h - .05], [b[0], b[1], z + h + .2], .08, .08, M.galv, false); box(O.parts, b, z + h + .12, .7, .28, .13, dir, O.M.luz, false); };
  for (let k = 0, s = -215; s < S1 - 4; s += 17.5, k++) { const w = k & 1, o = w ? mW(s) - .06 : mE(s) + .06, p = P(s, o); baculo(p, zD(s) + HB - .05, w ? OR : OC, 9); 
    /* el charco de luz va tendido sobre la calzada, con su pendiente (un disco plano se hundía en las rampas) */
    const c0 = w ? cW(s) : cE(s); for (let q = -9; q < 9; q += 3) { const a = s + q, b = a + 3; if (a < S0 || b > S1) continue; const u = v => .5 + v / 18, zz = mas(zD, ZP + .01), oa = w ? aWi(a) : aEf(a), oa2 = w ? aWf(a) : aEi(a), ob = w ? aWi(b) : aEf(b), ob2 = w ? aWf(b) : aEi(b); Bz.quad(p3(a, oa, zz(a)), p3(b, ob, zz(b)), p3(b, ob2, zz(b)), p3(a, oa2, zz(a)), [u(q), u(oa - c0), u(q + 3), u(ob - c0), u(q + 3), u(ob2 - c0), u(q), u(oa2 - c0)]); } }
  { let ant = null; for (const [s, o] of D.postes) { const p = P(s, o), z = suelo(p[0], p[1]); cyl(O.parts, p, z - .4, .19, .12, 11.4, M.poste, 8); for (const h of [9.2, 10.5]) box(O.parts, p, z + h, 2.1, .11, .11, OC, M.poste, false); const b = P(s, o + 1.7); beam(O.parts, [p[0], p[1], z + 7.6], [b[0], b[1], z + 7.9], .07, .07, M.galv, false); box(O.parts, b, z + 7.82, .62, .26, .12, OC, O.M.luz, false); LUCES.push([...P(s, o + 4), Z0(s), 9]);
      if (ant && s - ant[0] < 60) for (const h of [9.3, 10.6]) for (const d of [-.95, 0, .95]) { const a = P(ant[0], ant[1] + d), c = P(s, o + d), m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (ant[2] + z) / 2 + h - .55]; beam(O.parts, [a[0], a[1], ant[2] + h], m, .03, .03, M.negro, false); beam(O.parts, m, [c[0], c[1], z + h], .03, .03, M.negro, false); }
      ant = [s, o, z]; } }
  const senal = (k, s, o, nr, h, a) => { const p = P(s, o), z = suelo(p[0], p[1]); cyl(O.parts, p, z - .1, .035, .035, h + a, M.galv, 6, false); K.rotulo(Bk, A, k, [p[0] + nr[0] * .06, p[1] + nr[1] * .06], nr, a, a, z + h); };
  senal('pare', 7.2, 33.5, OC, 2, .8); senal('rombo', -92, -18, EJn, 2, .9); senal('rombo', 104, 24.6, EJ, 2, .9); senal('rombo', 40, -8.6, EJn, 2, .9);
  { const s = -222, p = P(s, -21.4), z = suelo(p[0], p[1]); cyl(O.parts, p, z - .3, .17, .14, 8.2, M.galv, 10); for (const h of [5.5, 7.3]) { const b = P(s, -15.5); beam(O.parts, [p[0], p[1], z + h], [b[0], b[1], z + h], .1, .1, M.galv, false); } K.rotulo(Bk, A, 'via', P(s - .12, -17.6), EJn, 5, 2.5, z + 5.1); }
  /* bolardos naranja: la entrada de la lateral occidental y el eje de la diagonal 25 */
  for (let k = 0; k < 12; k++) { const s = -230 + k * 2.4, o = lerp(mW(s), wI(s), .5), p = P(s, o); cyl(O.parts, p, Math.min(zO(s), zD(s)) + .2, .06, .05, .95, M.nar, 7, false); } for (let k = 0; k < 5; k++) { const p = P(-1.5, -35 - k * 1.5); cyl(O.parts, p, suelo(p[0], p[1]) + ZC, .06, .05, .85, M.nar, 7, false); }

  /* ── 7. isla y bajo el puente: piedras claras y matas ── */
  { const roca = (s, o, r, k) => { const p = P(s, o), m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), M.roca), a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const f = .84 + hash(Math.round(a.getX(i) * 40) + Math.round(a.getY(i) * 40) * 3.1 + Math.round(a.getZ(i) * 40) * 7.7 + k) * .3; a.setXYZ(i, a.getX(i) * f * 1.25, a.getY(i) * f * .72, a.getZ(i) * f); } m.geometry.computeVertexNormals(); m.position.set(p[0], suelo(p[0], p[1]) + ZA + .3 + r * .35, -p[1]); m.rotation.y = k * 1.7; m.castShadow = m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); };
    [[-9.4, -1.4, .75], [-7.6, 1.2, .5], [-5, -1.9, .55], [-3, 1.8, .42], [-9.8, 3.4, .55], [4.4, .6, .5], [7.5, 4, .6], [-27, 1, .55], [-29, 6.5, .7], [27.5, 2.5, .6]].forEach((q, k) => roca(q[0], q[1], q[2], k));
    const mata = (s, o, h, e) => { const p = P(s, o); arbol(p[0], p[1], h, e, { z: suelo(p[0], p[1]) + ZA + .1 }); GPOS.arboles++; };
    for (let k = 0; k < 46; k++) { const s = -11.5 + hash(k * 3.3) * 23, o = -12.6 + hash(k * 5.9 + 1) * 8.8; if (Math.hypot(s, o) < RI - 1) mata(s, o, .7 + hash(k) * .4, k % 3 ? 'mata' : 'flor'); }
    for (let k = 0; k < 34; k++) { const s = -12 + hash(k * 2.7 + 4) * 24, o = 6 + hash(k * 4.1) * 7; if (Math.hypot(s, o) < RI - .9) mata(s, o, .9 + hash(k * 1.9) * .6, 'arbusto'); }
    for (let k = 0; k < 20; k++) { const sg = k & 1 ? 1 : -1; mata(sg * (26 + hash(k * 6.1) * 17), -3 + hash(k * 2.2) * 14, .7 + hash(k) * .5, 'arbusto'); }
    /* los árboles de la cerca de Postobón y del club, y las palmas del prado de la diagonal 26 */
    for (const [s, o] of D.arboles) mata(s, o, 6 + hash(s) * 2.6, hash(s * 1.3) < .7 ? 'mango' : 'ficus'); for (const s of [58, 66, 75, 84]) mata(s, 23.6, 4 + hash(s) * 1.5, 'plumosa'); for (let k = 0; k < 4; k++) mata(23.6 + k * .5, 30 + k * 3.2, 1.2, 'duranta'); }

  /* ── 8. el muro de los grafitis y las casas ── */
  cadaTramo(cortes(-137, -84, 4), (s0, s1) => { const o = mas(wF, ANDW + .25), z = mas(zO, 0), a = p3(s0, o(s0), 0), b = p3(s1, o(s1), 0), U = [-s0 / 24, 0, -s1 / 24, 0, -s1 / 24, 1, -s0 / 24, 1]; Bg.quad([a[0], a[1], z(s0) - .2], [b[0], b[1], z(s1) - .2], [b[0], b[1], z(s1) + 2.5], [a[0], a[1], z(s0) + 2.5], U); const c = p3(s0, o(s0) + .2, 0), d = p3(s1, o(s1) + .2, 0); Bm.quad([a[0], a[1], z(s0) + 2.5], [b[0], b[1], z(s1) + 2.5], [d[0], d[1], z(s1) + 2.5], [c[0], c[1], z(s0) + 2.5], null, GRIS); Bm.quad([d[0], d[1], z(s1) - .4], [c[0], c[1], z(s0) - .4], [c[0], c[1], z(s0) + 2.5], [d[0], d[1], z(s1) + 2.5], null, SOMB); });
  /* fachada pintada a lo largo de una línea quebrada, de izquierda a derecha según se mira; h: alto en cada vértice (el lienzo se recorta) */
  const fachada = (k, Q, z, H) => { const r = A.R[k], hm = A.m[k][1]; let L = 0; for (let i = 1; i < Q.length; i++) L += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); let d = 0; for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u0 = lerp(r[0], r[2], d / L), u1 = lerp(r[0], r[2], (d + l) / L), h0 = H[i - 1], h1 = H[i], v = h => lerp(r[1], r[3], Math.min(1, h / hm)); d += l; Bk.quad(p3(a[0], a[1], z), p3(b[0], b[1], z), p3(b[0], b[1], z + h1), p3(a[0], a[1], z + h0), [u0, r[1], u1, r[1], u1, v(h1), u0, v(h0)]); } };
  /* cuerpo liso de una casa: muros de color y cubierta; las fachadas pintadas van pegadas 6 cm por delante */
  const cuerpo = (Q, z, h, col, techo) => { const n = Q.length, c = tinte(col); for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n]; Bw.quad(p3(a[0], a[1], z - .8), p3(b[0], b[1], z - .8), p3(b[0], b[1], z + h), p3(a[0], a[1], z + h), null, c); } const XY = Q.map(q => P(q[0], q[1])), cx = XY[0]; O.tapa(XY, null, z + h - .25, O.T[techo], 3, { uv: (x, y) => { const q = so(x, y); return [q[0] - cx[0] * 0, q[1]]; } }); };
  const zc0 = Math.max(sq(12, -34), sq(27, -20)) + .05, CD = D.casas.cda;
  cuerpo(CD, zc0, 6.7, '#e6e4de', 'fib'); fachada('cda', [[27.62, -19.8], [24.95, -24.32], [14.6, -32.84], [12.1, -33.75], [11.8, -42.6]], zc0, [6.7, 6.7, 6.7, 7, 7]);
  { const c = [17.5, -33.5], p = P(c[0], c[1]), nr = [OC[0] * .8 - UX * .6, OC[1] * .8 - UY * .6]; K.rotulo(Bk, A, 'valla', p, nr, 6, 3, zc0 + 9.2); for (const d of [-2.4, 0, 2.4]) { const q = [p[0] - nr[1] * d, p[1] + nr[0] * d]; beam(O.parts, [q[0], q[1], zc0 + 6.4], [q[0], q[1], zc0 + 12], .1, .1, M.galv, false); beam(O.parts, [q[0] - nr[0] * 2, q[1] - nr[1] * 2, zc0 + 6.4], [q[0] - nr[0] * .1, q[1] - nr[1] * .1, zc0 + 10.5], .08, .08, M.galv, false); } }
  { const z = sq(4, -55) + .05; cuerpo([[12.3, -43.1], [12.4, -48.8], [5.7, -48.4], [5, -62.9], [53.9, -65.1], [42.1, -44.5]], z, 7.2, '#dcaa1e', 'fib'); fachada('ama', [[12.24, -43.1], [12.34, -48.86], [5.64, -48.34], [4.94, -62.9]], z, [6.4, 6.8, 7, 7.5]);
    cuerpo([[5.3, -63.3], [4.5, -76], [11.3, -76.4], [10.7, -83.9], [68, -87.1], [55.2, -66]], z, 7.2, '#dcaa1e', 'fib'); fachada('ama2', [[5.24, -63.3], [4.44, -76.06], [11.24, -76.34], [10.64, -83.9]], z, [7.5, 7.6, 7.2, 6.8]);
    cuerpo([[10.3, -84.2], [10.3, -90.6], [3.6, -90.1], [2.6, -104.3], [80.5, -107.8], [68.3, -87.5]], z, 6.6, '#cfd0cd', 'fib'); fachada('gris', [[10.24, -84.2], [10.24, -90.54], [3.54, -90.04], [2.54, -104.3]], z, [6.4, 6.6, 6.6, 7]); }
  /* la panadería y su vecina */
  { const z = sq(-20, 27) + .1; cuerpo([[-27, 29.7], [-15.7, 29.2], [-15.2, 37], [-26, 37.4]], z, 12.3, '#efeee9', 'losa'); fachada('pan', [[-27.05, 29.62], [-15.65, 29.12]], z, [12.4, 12.4]); { const a = P(-21.4, 28.5); box(O.parts, a, z + 2.62, 11, 1.8, .1, EJ, M.verde, false); }
    for (let p = 0; p < 3; p++) for (const o of [31.2, 34.2]) box(O.parts, P(-15.4, o), z + 4.4 + p * 2.95, 1.4, .1, 1.2, OC, M.negro, false); for (const h of [6.2, 9.2, 12.05]) box(O.parts, P(-15.4, 33.1), z + h, 7.8, .16, .2, OC, M.amar, false);
    cuerpo([[-15.2, 32.9], [-5.6, 32.2], [-5.5, 37], [-15.1, 38]], z, 7.2, '#e9e7e1', 'teja'); fachada('lisa', [[-15.15, 32.82], [-5.62, 32.12]], z, [7.3, 7.3]); LUCES.push([...P(-21, 26), z - .1, 7]); }
  /* el conjunto de ladrillo del norte: dos hileras de dos pisos con teja de barro */
  for (const [a, b, o0, o1] of [[40.6, 65.4, 25.6, 36.2], [66, 100.4, 26, 36.9], [101, 124, 26.5, 37.3], [52.7, 75.2, 41.8, 52], [75.8, 105.3, 42.4, 53]]) O.edificio([P(a, o0), P(b, o0), P(b, o1), P(a, o1)], null, { n: 2, e: 'lad', r: 'dos', m: 'teja' }, Math.round(a));
  /* los quioscos del andén de la diagonal 25, arrimados a la tapia de Postobón */
  for (let k = 0; k < 3; k++) { const o = -47 - k * 10.2, s = -10.9 - k * .75, p = P(s, o), z = suelo(p[0], p[1]) + .12, d = [-OC[0], -OC[1]]; box(O.parts, p, z - .3, 9.6, 2, 3, d, M.bla); box(O.parts, P(s + .5, o), z + 2.72, 9.8, 3.3, .1, d, M.galv, false); K.rotulo(Bk, A, 'kio', P(s + 1.04, o), EJ, 9.6, 2.8, z); }

  /* ── 9. los carros, quietos ── */
  { const color = () => (R() < .25 ? 7 : (R() * 7) | 0), pon = (s, o, z, d) => { auto(O, M, P(s, o), d, color(), z); GPOS.carros++; };
    for (const [c, d] of [[cE, EJ], [cW, EJn]]) for (const l of [-1.75, 1.75]) for (let s = S0 + 14 + R() * 30; s < S1 - 8; s += 46 + R() * 50) pon(s, c(s) + l, zD(s) + ZC, d);
    for (const [a, b, d, zz, L] of [[eF, eI, EJ, Z0, [-190, -120, -58, -43, 70, 150]], [wI, wF, EJn, zO, [-170, -105, -60, 58, 110, 176]]]) for (const s of L) pon(s, lerp(a(s), b(s), R() < .5 ? .27 : .73), zz(s) + ZC, d);
    for (const [a, r] of [[-1.15, 16.2], [-2.2, 20.6], [.7, 16.4], [1.9, 20.6], [2.7, 16.2]]) { const s = Math.cos(a) * r, o = Math.sin(a) * r, d = [-Math.sin(a), Math.cos(a)]; pon(s, o, sq(s, o) + ZC, [UX * d[0] - UY * d[1], UY * d[0] + UX * d[1]]); }
    for (const [s, o] of [[-38, 26.4], [-33.5, 26.5]]) pon(s, o, sq(s, o) + .1, EJ); }

  K.charcos(LUCES);
  const g = O.fin(); G.scene.add(g); GPOS.group = g; GPOS.tri = O.tri; GPOS.ready = true;
}
