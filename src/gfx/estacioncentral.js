/* ───────── Centro comercial Estación Central y la estación Central de Megabús ─────────
   Calle 20 con carrera 6. El mapa traía un bloque genérico y la estación al otro lado del carril; aquí van en su sitio.

   · Plantas: OpenStreetMap y la cartografía 1:1.000 del IGAC. Fachadas y estación: Street View de julio de 2019 (carrera 6) y marzo de 2024
     (calle 20 y las dos esquinas). Cubierta: foto aérea.
   · Esquina: la torre de panel azul con «Estación Central» en letras negras que se leen hacia arriba, y la flor de colores.
   · Carrera 6: los pisos altos vuelan sobre el pasaje (lamas de aluminio, ventana corrida y faja gris). Debajo, los locales de la esquina, el muro
     blanco, la entrada abierta con su franja de lamas, la vidriera de las escaleras eléctricas y la entrada del oriente. Se puede entrar.
   · Calle 20: el cajón gris volado, siete vitrinas, la barbería del segundo piso y la entrada del 6-17.
   · Estación: pórticos de acero con vigas de huecos redondos, cubierta sobre el pasaje y el carril, lamas y vidrio, taquilla, torniquetes, puertas al
     carril y rampas con baranda en los dos extremos. El bus pasa por el norte, hacia el occidente, con las puertas del lado de la estación.
   · Enfrente: el edificio crema de vidrio oscuro, la torre blanca, el café de tres pisos con la panadería y la cooperativa, y Los Faroles de la Sexta.

   Todo se mide en un solo sistema: s a lo largo de la carrera 6 (0 en la esquina de la calle 20, crece al oriente) y e hacia el norte (0 en la línea
   del edificio). Las cotas, sobre 1.413,3 m, la de la esquina. Aproximado: las alturas (a ojo, contando pisos; el IGAC da 10,9 m para la cubierta),
   el interior, el reparto de locales y la rampa del pasaje. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, caja, rnd, dentro, suelo } from './bloques.js';
import { kit, planta, rep, sm, ruido } from './plazasol.js';
import { moto } from './calle.js';
import { caraSem } from './semaforos.js';
import { calcas } from './estacioncentralcalcas.js';

export const ECEN = { ready: false, group: null, tri: 0, ocultos: 0, arboles: 0 };
const Z = 1413.3, OX = 2849, OY = 3657.4, UX = .9943, UY = -.1069;
export const P = (s, e) => [OX + UX * s - UY * e, OY + UY * s + UX * e];            /* de (s, e) al mapa */
export const SE = (x, y) => [(x - OX) * UX + (y - OY) * UY, -(x - OX) * UY + (y - OY) * UX];   /* y al revés */
const tabla = (T, s) => { if (s <= T[0][0]) return T[0][1]; let k = 0; while (k < T.length - 2 && T[k + 1][0] < s) k++; return lerp(T[k][1], T[k + 1][1], clamp((s - T[k][0]) / (T[k + 1][0] - T[k][0]), 0, 1)); };
/* terreno a lo largo de la carrera 6; el carril va 20 cm encima, los andenes 35 y el pasaje, a la altura del piso del bus */
const TN = [[-6, .4], [0, .3], [11, .55], [37, 1.65], [48, 2.6], [62, 3.8], [74, 4.35]], TP = [[-3.3, .64], [0, .66], [11.4, 1.61], [36.4, 2.67], [45, 3.0], [50, 3.27], [62, 4.24], [74, 4.76]];
/* pasado el 62 la cuadra baja a encontrarse con la calle 19 como la tiene el mapa */
const terr0 = s => Z + tabla(TN, s), alSur = (s, z, e, d) => { if (s <= 62) return z; const p = P(s, e); return lerp(z, Math.max(gz(p[0], p[1]), gzDraw(p[0], p[1])) + d, sm((s - 62) / 11)); };
const terr = s => alSur(s, terr0(s), 6.7, 0), carr = s => terr(s) + .24, pas = s => alSur(s, Z + tabla(TP, s), 3, .36), and = s => terr(s) + .35;
const L = 43, HO = 35.9, FI = Z + 1.9, FJ = Z + 2.74, P2 = Z + 5.4, SOF = Z + 8, TOP = Z + 11.9, EV = -3.2;   /* largo y fondo, pisos, soffit, remate y línea de vitrinas del pasaje */
const S0 = 11.4, S1 = 36.4, E0 = 1.1, E1 = 4.75, CB = 6.3;                         /* la estación y el eje del bus */

/* ───────── terreno ───────── */
const alto = (x, y, z) => { const [s, e] = SE(x, y);
  const w = sm((s + 9) / 7) * (1 - sm((s - 66) / 12)) * sm((e + 9) / 5) * (1 - sm((e - 13) / 6)); if (w > 0) z = lerp(z, terr0(s) - .1 * sm((s - 8) / 8) * (1 - sm((s - 56) / 8)), w);   /* un poco más hondo que el piso, que la malla del relieve no lo asome */
  const v = sm((s - 6) / 6) * (1 - sm((s - 37) / 5)) * sm((e + 24) / 6) * (1 - sm((e + 5) / 3)); return v > 0 ? lerp(z, Math.min(z, Z + 1.1), v) : z; };
export function padEstacionCentral() { const pad = { x0: 2836, y0: 3622, x1: 2934, y1: 3684, calles: true, top: alto, cut: alto }; (W.pads = W.pads || []).push(pad); ECEN.pad = pad; }

/* ───────── antes de levantar la ciudad ───────── */
const MIO = [P(-3.2, -36), P(L, -36), P(L, 0), P(74, 0), P(74, 12), P(-3.2, 12)];
const NORTE = [[2851, 3682], [2850, 3672.5], [2852, 3668.5], [2874.5, 3666], [2876, 3679.5]], TORRE = [[2876, 3703], [2873, 3679.5], [2876, 3679.5], [2874.5, 3666], [2889.5, 3664.5], [2891, 3677.5], [2894, 3677.5], [2896.5, 3700.5]];
const PALMAS = [[55, 3.6, 7.5], [66, 3.4, 9]], COPA = [81, 3.2, 11];
export function prepEstacionCentral() {
  if (!ECEN.pad || !W.cellPT || !W.bHide) return;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x < 2845 || x > 2924 || y < 3615 || y > 3696) continue; const [s, e] = SE(x, y);
    if ((s > 0 && s < L && e > -36 && e < 8) || dentro(x, y, NORTE) || dentro(x, y, TORRE) || (s > 39 && s < 74 && e > 11 && e < 32)) { W.bHide[b] = 1; ECEN.ocultos++; } }
  const gancho = (Q, k, f) => { const a = Q[k]; Q[k] = (x, y) => (a && a(x, y)) || f(x, y); }, eje = (x, y) => { const [s, e] = SE(x, y); return s > .6 && s < 75 && e > -2 && e < 13; }, lote = (x, y) => dentro(x, y, MIO);
  if (W.ways) W.ways.forEach(Q => { const n = Q.length / 2; if (n < 2 || Q.rio) return; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < n; k++) { x0 = Math.min(x0, Q[k * 2]); x1 = Math.max(x1, Q[k * 2]); y0 = Math.min(y0, Q[k * 2 + 1]); y1 = Math.max(y1, Q[k * 2 + 1]); }
    if (x1 < 2820 || x0 > 2950 || y1 < 3600 || y0 > 3700) return; gancho(Q, 'sinAnden', eje); for (const k of ['sinPoste', 'sinFarola']) gancho(Q, k, lote); });
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || lote(x, y); }
  const m = new Mascara(2835, 3612, 2930, 3700, 2); for (const Q of [MIO, NORTE, TORRE]) m.poli(Q, 0); m.aplica();
  if (META.labels) META.labels.push(['C.C. Estación Central', ...P(20, -14), 2]);
  for (const [s, e, h] of PALMAS) planta(P(s, e), h, 'real', ECEN); planta(P(COPA[0], COPA[1]), COPA[2], 'almendro', ECEN);
  (W.estacionPropia = W.estacionPropia || []).push('Central');
  ECEN.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(6020), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0, side: DS }, o || {})), mapa = (w, h, f, o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, side: DS, map: rep(tex(w, h, f)) }, o || {}));
  const chorreo = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = 'rgba(40,44,42,' + (.015 + R() * a) + ')'; c.fillRect(R() * w, 0, 2 + R() * 6, h); } };
  const panel = (base, nx, ny, junta, v) => (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { c.fillStyle = R() < .5 ? `rgba(255,255,255,${.045 * (v || 1)})` : `rgba(0,0,0,${.04 * (v || 1)})`; c.fillRect(i * w / nx, j * h / ny, w / nx, h / ny); } chorreo(c, w, h, 10, .025); c.fillStyle = junta; for (let i = 0; i < nx; i++) c.fillRect(i * w / nx, 0, 1.6, h); for (let j = 0; j < ny; j++) c.fillRect(0, j * h / ny, w, 1.6); };
  M.blanco = mapa(256, 256, panel('#edeae2', 2, 2, 'rgba(80,80,76,.32)')); M.gris = mapa(256, 256, panel('#868b92', 2, 3, 'rgba(50,54,60,.4)'), { roughness: .5, metalness: .2 }); M.cajon = mapa(256, 256, panel('#747c8c', 2, 2, 'rgba(50,54,66,.4)'), { roughness: .5, metalness: .2 });
  M.azul = mapa(256, 256, panel('#1c55b6', 2, 3, 'rgba(8,24,70,.5)', .3), { roughness: .38, metalness: .15 });
  /* lamas de aluminio: ocho por metro y medio */
  M.lama = mapa(16, 256, (c, w, h) => { const q = h / 8; for (let j = 0; j < 8; j++) { const g = c.createLinearGradient(0, j * q, 0, j * q + q); g.addColorStop(0, '#dfe2e3'); g.addColorStop(.45, '#b9bdc0'); g.addColorStop(.62, '#62686c'); g.addColorStop(1, '#4a4f53'); c.fillStyle = g; c.fillRect(0, j * q, w, q + 1); } }, { roughness: .45, metalness: .3 });
  M.franja = mapa(16, 256, (c, w, h) => { const q = h / 5; for (let j = 0; j < 5; j++) { c.fillStyle = '#f0f1f0'; c.fillRect(0, j * q, w, q * .6); c.fillStyle = '#5d6266'; c.fillRect(0, j * q + q * .6, w, q * .4 + 1); } }, { roughness: .5, metalness: .2 });
  M.sofito = mapa(256, 256, (c, w, h) => { c.fillStyle = '#cfccc5'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 500, ['rgba(70,70,66,.04)', 'rgba(255,255,255,.06)'], 12); c.fillStyle = 'rgba(70,72,74,.22)'; c.fillRect(0, 0, w, 1.4); c.fillRect(0, 0, 1.4, h); });
  M.teja = mapa(128, 256, (c, w, h) => { c.fillStyle = '#b9bcbd'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x + 4, 0, 4, h); } ruido(R, c, w, h, 200, ['rgba(80,70,55,.1)', 'rgba(230,230,225,.1)'], 22); }, { roughness: .6, metalness: .2 });
  /* cubierta de la estación por debajo: lámina clara con juntas cada 90 cm */
  M.bajo = mapa(128, 128, (c, w, h) => { c.fillStyle = '#c9c8c0'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(60,62,62,.3)'; c.fillRect(x, 0, 2, h); } ruido(R, c, w, h, 120, ['rgba(90,84,70,.06)', 'rgba(255,255,255,.07)'], 14); });
  const piso = (w, h, f, k) => mapa(w, h, f, { roughness: .94, polygonOffset: true, polygonOffsetFactor: -2 - (k || 0), polygonOffsetUnits: -4 - (k || 0) * 2 });
  const espina = (base, C) => (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); const q = 16; for (let j = -2; j < h / q + 2; j++) for (let i = -2; i < w / q + 2; i++) { const r = ((i - j) % 4 + 4) % 4; if (r === 0) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect(i * q + 1, j * q + 1, q * 2 - 2, q - 2); } else if (r === 3) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect(i * q + 1, j * q + 1, q - 2, q * 2 - 2); } } ruido(R, c, w, h, 700, ['rgba(40,32,26,.12)', 'rgba(255,240,225,.05)'], 4); };
  M.adoq = piso(256, 256, espina('#4c4640', ['#7d736a', '#746a61', '#867b71', '#6d645c', '#7f7266'])); M.roja = piso(256, 256, espina('#6a4a3e', ['#a5705a', '#97624d', '#b08a72', '#8f5a46', '#a87a64']));
  M.carril = piso(256, 256, (c, w, h) => { c.fillStyle = '#82817c'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 3200, ['rgba(30,30,28,.09)', 'rgba(225,225,215,.07)'], 4); for (const x of [.26, .74]) { const g = c.createLinearGradient((x - .13) * w, 0, (x + .13) * w, 0); g.addColorStop(0, 'rgba(30,30,28,0)'); g.addColorStop(.5, 'rgba(30,30,28,.2)'); g.addColorStop(1, 'rgba(30,30,28,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } c.fillStyle = 'rgba(30,30,28,.45)'; c.fillRect(0, 0, w, 3); });
  M.bald = piso(256, 256, (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = (R() - .5) * 10; c.fillStyle = `rgb(${150 + q},${146 + q},${138 + q})`; c.fillRect(i * 64, j * 64, 63, 63); } ruido(R, c, w, h, 500, ['rgba(60,60,56,.05)', 'rgba(255,255,255,.1)'], 5); }); M.bald.roughness = .4;
  M.pest = piso(128, 128, (c, w, h) => { c.fillStyle = '#8f9292'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 900, ['rgba(40,42,42,.1)', 'rgba(230,232,230,.09)'], 3); c.fillStyle = 'rgba(40,42,42,.3)'; c.fillRect(0, 0, w, 1.5); });
  const cal = (c, o) => liso(c, Object.assign({ side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }, o || {})); M.pint = cal(0xdcddd6); M.pinA = cal(0xe0b52c); M.pinZ = cal(0x2f63ad);
  M.bar = (() => { const t = rep(tex(128, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#a7acb0'; c.fillRect(0, 0, w, 6); for (const y of [20, 34, 48]) c.fillRect(0, y, w, 4); c.fillRect(0, 0, 6, h); })); return new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, side: DS, roughness: .4, metalness: .5 }); })();
  M.vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: DS });
  M.cris = liso(0xa9c4c8, { transparent: true, opacity: .2, roughness: .06, metalness: .4, depthWrite: false }); M.acero = liso(0xb4babe, { roughness: .3, metalness: .65 }); M.est = liso(0x687076, { roughness: .5, metalness: .35 }); M.osc = liso(0x25282b, { roughness: .5, metalness: .2 }); M.bla = liso(0xeceae4); M.conc = liso(0x87857e); M.azulL = liso(0x1f62c4, { roughness: .5 }); M.lima = liso(0xa9c23c); M.crema = liso(0xd8cfba); M.cafe = liso(0x4a3d35); M.verdE = liso(0x4f8f2c); M.lomo = liso(0x1f2224, { roughness: .6 }); M.rojo = liso(0xc62a26, { roughness: .5 }); M.ama = liso(0xe3b82a, { roughness: .6 }); M.negro = liso(0x17191b, { roughness: .7 }); M.meta = liso(0xa2a6a6, { roughness: .4, metalness: .5 });
  M.hoja = liso(0x4f7f35); M.techo = liso(0x9da2a5, { roughness: .5, metalness: .2 });
  /* el interior, que de noche se alumbra solo; y las lámparas */
  M.inB = liso(0xb4b0a6, { emissive: 0xffe9c6, emissiveIntensity: 0 }); M.inB.userData.night = .42; M.inA = liso(0x1a54a8, { emissive: 0x1f62c4, emissiveIntensity: 0 }); M.inA.userData.night = .5; M.inT = liso(0x99968f, { emissive: 0xffeccf, emissiveIntensity: 0 }); M.inT.userData.night = .5; M.bald.emissive = new THREE.Color(0xc9b48c); M.bald.emissiveIntensity = 0; M.bald.userData.night = .34;
  M.lamp = liso(0xf6f5ee, { emissive: 0xfff2d6, emissiveIntensity: 0 }); M.lamp.userData.night = 2.2; M.bajo.emissive = new THREE.Color(0xd8d2c0); M.bajo.userData.night = .42; M.pest.emissive = new THREE.Color(0xc9c4b4); M.pest.emissiveIntensity = 0; M.pest.userData.night = .3; M.brazo = M.acero.clone(); M.bajo.emissiveIntensity = 0;
  return M;
}

/* ───────── ciudad arriba ───────── */
export function buildEstacionCentral() {
  if (!ECEN.ready) return; const O = new Obra('estacioncentral'), M = materiales(), A = calcas(), cal = A.mat(.9), D = O.buf(cal, false, 1), K = kit(O), { p3 } = K, R = rnd(620), B = (m, s) => O.buf(m, s), ejes = { uv: (x, y) => SE(x, y) };
  TRK.nightMats = (TRK.nightMats || []).concat([cal, M.inB, M.inA, M.inT, M.bald, M.lamp, M.bajo, M.pest]);
  const q3 = (s, e, z) => { const p = P(s, e); return [p[0], p[1], z]; }, f = z => (typeof z === 'function' ? z : () => z), U = [UX, UY], N = [-UY, UX];
  /* caja en el sistema (s, e); pie y remate pueden ser funciones de s. car: qué caras (n s o p b a = norte, sur, oriente, poniente, abajo, arriba) */
  const caj = (m, s0, s1, e0, e1, z0, z1, t, car) => { const b = B(m), a0 = f(z0)(s0), a1 = f(z0)(s1), c0 = f(z1)(s0), c1 = f(z1)(s1), k = t || 3, on = c => !car || car.includes(c), u = (p, q, r, s) => [p / k, q / k, r / k, s / k];
    if (on('n')) b.quad(q3(s1, e1, a1), q3(s0, e1, a0), q3(s0, e1, c0), q3(s1, e1, c1), [s1 / k, a1 / k, s0 / k, a0 / k, s0 / k, c0 / k, s1 / k, c1 / k]); if (on('s')) b.quad(q3(s0, e0, a0), q3(s1, e0, a1), q3(s1, e0, c1), q3(s0, e0, c0), [s0 / k, a0 / k, s1 / k, a1 / k, s1 / k, c1 / k, s0 / k, c0 / k]);
    if (on('p')) b.quad(q3(s0, e1, a0), q3(s0, e0, a0), q3(s0, e0, c0), q3(s0, e1, c0), [e1 / k, a0 / k, e0 / k, a0 / k, e0 / k, c0 / k, e1 / k, c0 / k]); if (on('o')) b.quad(q3(s1, e0, a1), q3(s1, e1, a1), q3(s1, e1, c1), q3(s1, e0, c1), [e0 / k, a1 / k, e1 / k, a1 / k, e1 / k, c1 / k, e0 / k, c1 / k]);
    if (on('a')) b.quad(q3(s0, e0, c0), q3(s1, e0, c1), q3(s1, e1, c1), q3(s0, e1, c0), [s0 / k, e0 / k, s1 / k, e0 / k, s1 / k, e1 / k, s0 / k, e1 / k]); if (on('b')) b.quad(q3(s0, e1, a0), q3(s1, e1, a1), q3(s1, e0, a1), q3(s0, e0, a0), [s0 / k, e1 / k, s1 / k, e1 / k, s1 / k, e0 / k, s0 / k, e0 / k]); };
  /* calca k en el plano fijo de un lado: N y S con c en s; P (poniente) y O (oriente) con c en e. z puede seguir la cuesta */
  const pon = (k, lado, fijo, c, z, w, h) => { const m = A.m[k], a = w || m[0], b = h || m[1] * a / m[0], g = a / 2, zf = f(z), [p, q] = lado === 'N' ? [[c + g, fijo], [c - g, fijo]] : lado === 'S' ? [[c - g, fijo], [c + g, fijo]] : lado === 'P' ? [[fijo, c + g], [fijo, c - g]] : [[fijo, c - g], [fijo, c + g]], za = zf(p[0]), zb = zf(q[0]); D.quad(q3(...p, za), q3(...q, zb), q3(...q, zb + b), q3(...p, za + b), A.uv(k)); };
  /* franja de calca repetida cada A.m[k][0] metros */
  const corre = (k, lado, fijo, a, b, z, h) => { const m = A.m[k], n = Math.max(1, Math.round(Math.abs(b - a) / m[0])), w = Math.abs(b - a) / n; for (let i = 0; i < n; i++) pon(k, lado, fijo, Math.min(a, b) + (i + .5) * w, z, w, h || m[1]); };
  /* piso tendido por tramos, con su cota por s */
  const piso = (m, s0, s1, e0, e1, z, t) => { const n = Math.max(1, Math.ceil((s1 - s0) / 2.5)), b = O.bs(m), k = t || 2; for (let i = 0; i < n; i++) { const a = lerp(s0, s1, i / n), c = lerp(s0, s1, (i + 1) / n), za = f(z)(a), zc = f(z)(c); b.quad(q3(a, e0, za), q3(c, e0, zc), q3(c, e1, zc), q3(a, e1, za), [e0 / k, a / k, e0 / k, c / k, e1 / k, c / k, e1 / k, a / k]); } };
  const enPiso = (k, s, e, w, h, z, giro) => { const c = Math.cos(giro || 0), n = Math.sin(giro || 0), q = (a, b) => { const x = s + a * c - b * n, y = e + a * n + b * c; return q3(x, y, f(z)(x) + .025); }; D.quad(q(-w / 2, -h / 2), q(w / 2, -h / 2), q(w / 2, h / 2), q(-w / 2, h / 2), A.uv(k)); };
  const viga = (a, b, w, h, m, c) => beam(O.parts, q3(...a), q3(...b), w, h, m, c), tubo = (s, e, z0, z1, r, m, g, c) => cyl(O.parts, P(s, e), z0, r, r, z1 - z0, m, g || 10, c), bloque = (s, e, z, w, d, h, m, c) => box(O.parts, P(s, e), z, w, d, h, U, m, c);
  const baranda = (s0, s1, e, z, h) => { const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 3)), b = B(M.bar); for (let i = 0; i < n; i++) { const a = lerp(s0, s1, i / n), c = lerp(s0, s1, (i + 1) / n), u = Math.abs(c - a) / 1.5; b.quad(q3(a, e, f(z)(a)), q3(c, e, f(z)(c)), q3(c, e, f(z)(c) + (h || 1.05)), q3(a, e, f(z)(a) + (h || 1.05)), [0, 0, u, 0, u, 1, 0, 1]); } };
  const barandaE = (e0, e1, s, z, h) => { const u = Math.abs(e1 - e0) / 1.5; B(M.bar).quad(q3(s, e0, z), q3(s, e1, z), q3(s, e1, z + (h || 1.05)), q3(s, e0, z + (h || 1.05)), [0, 0, u, 0, u, 1, 0, 1]); };
  const foco = (s, e, z) => { tubo(s, e, z - .32, z, .13, M.meta, 10, false); tubo(s, e, z - .34, z - .31, .1, M.lamp, 10, false); };

  /* 1. el suelo: carril de concreto, pasaje adoquinado, andenes y cebras azules y blancas */
  piso(M.carril, -3.2, 74, 4.9, 8.5, carr, 3.6); piso(M.adoq, 0, S0, EV - .3, 4.75, pas); piso(M.adoq, S0, S1, EV - .3, E0, pas); piso(M.adoq, S1, 50, EV - .3, 4.75, pas); piso(M.adoq, 50, 74, .2, 4.75, s => Math.max(pas(s), and(s)));  piso(M.adoq, -3.2, 74, 8.62, 11.5, and); piso(M.conc, 53, 74, 11.4, 13.2, and);
  caj(M.conc, -3.2, 0, 4.75, 4.9, s => terr(s) - .5, s => pas(s) + .01, 2, 'nap'); for (const [a, b] of [[0, S0], [S1, 50]]) for (let k = 0; k < 4; k++) { const u = lerp(a, b, k / 4), v = lerp(a, b, (k + 1) / 4); caj(M.conc, u, v, 4.75, 4.9, s => terr(s) - .5, s => pas(s) + .01, 2, 'na'); } for (const [a, b] of [[50, 62], [62, 74]]) caj(M.conc, a, b, 4.75, 4.9, s => terr(s) - .5, s => Math.max(pas(s), and(s)) + .01, 2, 'na');
  for (let k = 0; k < 8; k++) { const a = lerp(-3.2, 74, k / 8), b = lerp(-3.2, 74, (k + 1) / 8); caj(M.conc, a, b, 8.5, 8.64, s => terr(s) - .5, s => and(s) + .01, 2, 'sa'); }
  /* las dos esquinas de la calle 19 */
  { const g = (s, e) => { const p = P(s, e), b = suelo(p[0], p[1]) + .34; return lerp(e < 6 ? Math.max(pas(74), and(74)) : and(74), b, sm((s - 74) / 4)); }; for (const [e0, e1] of [[.3, 4.9], [8.5, 13.2]]) { const n = 5, q = (s, e) => q3(s, e, g(s, e)), d = (s, e) => q3(s, e, g(s, e) - .6), b = O.bs(M.adoq), c = B(M.conc); for (let k = 0; k < n; k++) { const s0 = 74 + k * 1.8, s1 = s0 + 1.8, m = (e0 + e1) / 2; for (const [x, y] of [[e0, m], [m, e1]]) b.quad(q(s0, x), q(s1, x), q(s1, y), q(s0, y), [x / 2, s0 / 2, x / 2, s1 / 2, y / 2, s1 / 2, y / 2, s0 / 2]); c.quad(d(s1, e1), d(s0, e1), q(s0, e1), q(s1, e1)); c.quad(d(s0, e0), d(s1, e0), q(s1, e0), q(s0, e0)); } for (const [x, y] of [[e0, (e0 + e1) / 2], [(e0 + e1) / 2, e1]]) c.quad(d(83, x), d(83, y), q(83, y), q(83, x)); } }
  /* andén de la calle 20, sobre su propia pendiente, y la esquina */
  { const n = 9, b = O.bs(M.adoq), r = O.bs(M.roja), cz = (s, e) => { const p = P(s, e); return suelo(p[0], p[1]) + .32; }, zb = (s, e) => (e > -1 ? lerp(cz(s, -1), pas(s), clamp((e + 1) / 2, 0, 1)) : cz(s, e)), T = [4.75, 2, 1, -1]; for (let k = 1; k <= n; k++) T.push(lerp(-1, -36, k / n)); for (let k = 0; k < T.length - 1; k++) { const e1 = T[k], e0 = T[k + 1], q = (s, e) => q3(s, e, zb(s, e)); (e1 < -28 ? r : b).quad(q(-3.2, e0), q(.02, e0), q(.02, e1), q(-3.2, e1), [0, e0 / 2, 1.6, e0 / 2, 1.6, e1 / 2, 0, e1 / 2]); B(M.conc).quad(q3(-3.32, e1, zb(-3.2, e1) - .5), q3(-3.32, e0, zb(-3.2, e0) - .5), q3(-3.32, e0, zb(-3.2, e0) + .01), q3(-3.32, e1, zb(-3.2, e1) + .01)); B(M.conc).quad(q(-3.32, e0), q(-3.18, e0), q(-3.18, e1), q(-3.32, e1)); } ECEN.cz = cz; }
  const cz = ECEN.cz;
  /* cebras: la del carril y la de la calle 20 */
  { const lo = (s0, s1, e0, e1, m, z) => piso(m, s0, s1, e0, e1, z, 1); lo(-2.9, .1, 4.92, 8.48, M.pinZ, s => carr(s) + .01); for (let k = 0; k < 5; k++) lo(-2.75, -.05, 5.05 + k * .72, 5.42 + k * .72, M.pint, s => carr(s) + .02); lo(.6, .95, 4.95, 8.45, M.pint, s => carr(s) + .015);
    const g = (s, e) => { const p = P(s, e); return suelo(p[0], p[1]) + .21; }, h = (s0, s1, e0, e1, m, d) => { const q = (s, e) => q3(s, e, g(s, e) + d); O.bs(m).quad(q(s0, e0), q(s1, e0), q(s1, e1), q(s0, e1)); }; for (let k = 0; k < 3; k++) h(-8.6 + k * 1.8, -6.8 + k * 1.8, 0, 3, M.pinZ, 0); for (let k = 0; k < 7; k++) h(-8.45 + k * .77, -8.08 + k * .77, .15, 2.85, M.pint, .012);
    lo(71, 74, 4.92, 8.48, M.pinZ, s => carr(s) + .01); for (let k = 0; k < 5; k++) lo(71.1, 73.9, 5.05 + k * .72, 5.42 + k * .72, M.pint, s => carr(s) + .02); }
  enPiso('flec', 5.2, 6.7, .8, 2.3, carr, Math.PI / 2); enPiso('flec', 62, 6.7, .8, 2.3, carr, Math.PI / 2); enPiso('solo', 46, 6.7, 1.9, 4.2, carr, Math.PI / 2); for (const [s, e, z] of [[-1.6, 2.6, () => cz(-1.6, 2) + .02], [56, 2.4, pas], [24, 10, and]]) enPiso('tapa', s, e, .8, .8, z);
  piso(M.pinA, S0, S1, 4.72, 4.86, s => pas(s) + .012, 1);

  /* 2. el volumen: pisos altos que vuelan sobre el pasaje */
  const ZL = SOF + 1.7, ZV = SOF + 2.95;
  caj(M.gris, 1.4, L, -.02, 0, SOF - .12, SOF, 3, 'n'); caj(M.lama, 2, L, -1, 0, SOF, ZL, 1.5, 'n'); corre('cinta', 'N', -.12, 2, L, ZL, 1.25); caj(M.gris, 2, L, -.14, .12, ZL - .06, ZL + .02, 3); caj(M.gris, 1.4, L + .1, -1, .35, ZV, TOP, 3, 'nopba'); caj(M.gris, L - .4, L + .1, -1, .2, SOF, ZV, 3, 'nop');
  caj(M.sofito, 0, L, EV - .2, 0, SOF - .01, SOF, 2.4, 'b'); for (let k = 0; k < 9; k++) foco(3.4 + k * 4.6, -1.2, SOF);
  /* tímpano sobre la línea de vitrinas y costados */
  caj(M.blanco, L - .35, L, -HO, 0, Z + 2, TOP, 4, 'op'); caj(M.blanco, 0, L, -HO, -HO + .3, Z, TOP - 1.2, 4, 's');
  /* cubierta: lámina gris, lucernario, terraza hundida, la franja baja del sur y los equipos */
  { const z = TOP - .55; O.tapa([P(.2, -29.5), P(25.5, -29.5), P(25.5, -23.6), P(32.5, -23.6), P(32.5, -29.5), P(L, -29.5), P(L, 0), P(1.4, 0)], null, z, M.teja, 3, ejes); O.tapa([P(0, -HO), P(L, -HO), P(L, -29.4), P(0, -29.4)], null, z - .9, M.teja, 3, ejes); caj(M.blanco, 5, L, -29.6, -29.4, z - 1, z + .3, 4);
    caj(M.bla, 25.5, 32.5, -29.5, -23.6, z - 2.6, z + .5, 3, 'nsop'); O.tapa([P(25.5, -29.5), P(32.5, -29.5), P(32.5, -23.6), P(25.5, -23.6)], null, z - 2.5, M.bald, 2.4, ejes);
    caj(M.bla, 21, 31.4, -21.4, -8.6, z, z + .5, 3, 'nsop'); const v = B(M.osc), c = M.osc, h = z + 1.7; for (const [a, b] of [[-21.4, -15], [-8.6, -15]]) v.quad(q3(21, a, z + .5), q3(31.4, a, z + .5), q3(31.4, b, h), q3(21, b, h)); for (const s of [21, 31.4]) B(M.bla).tri(q3(s, -21.4, z + .5), q3(s, -8.6, z + .5), q3(s, -15, h)); for (let k = 0; k <= 7; k++) { const s = 21 + k * 10.4 / 7; for (const a of [-21.4, -8.6]) viga([s, a, z + .53], [s, -15, h + .03], .07, .07, M.bla, false); }
    for (const [s, e] of [[8, -8], [8, -13], [14, -25], [37, -10], [37.4, -16], [12, -17]]) { bloque(s, e, z, 2.1, 1.5, 1.3, M.meta); tubo(s, e, z + 1.3, z + 1.42, .5, M.osc, 12, false); } for (const e of [-22, -24.6]) cyl(O.parts, P(38.5, e), z, 1, 1, 2, M.osc, 14); caj(M.gris, .9, 1.4, -29.5, 0, TOP - .6, TOP, 3); }

  /* 3. la torre azul de la esquina */
  { const s0 = -.45, s1 = 1.5, e0 = -1.9, e1 = .4, zt = Z + 15.6; caj(M.azul, s0, s1, e0, e1, Z - .8, zt, 2.4); caj(M.azulL, s0 - .06, s1 + .06, e0 - .06, e1 + .06, zt, zt + .12, 3); caj(M.conc, s0 - .05, s1 + .05, e0 - .05, e1 + .05, Z - .8, cz(0, -1) + .12, 2);
    pon('nomV', 'N', e1 + .06, .5, Z + 2.9, 1.5); pon('flor', 'N', e1 + .06, .52, Z + 13.2, 1.5); pon('flor', 'P', s0 - .06, -.75, Z + 13.2, 1.5); }

  /* 4. calle 20: muro blanco, cajón volado, vitrinas y la entrada del 6-17 */
  { const zp = cz(-.1, -14) + .02, zS = Z + 7.3, zT = Z + 11.8; caj(M.blanco, 0, .4, -HO, -1.9, Z - .5, Z + 13.1, 4, 'pan'); caj(M.blanco, 0, .4, -HO, -HO + .3, Z, Z + 13.1, 4, 's');
    const fila = [['vdyr', 'dyro', -4.4, 2.5], ['', 'gris', -6.7, 1.5], ['sdib', 'dib', -9.9, 4.1], ['swhi', 'whi', -13.1, 1.7], ['sfuc', 'fuc', -15.6, 2.7], ['scad', 'cad', -18.7, 2.9], ['szon', 'zon', -22.45, 4], ['sgal', 'gal', -26.6, 3.6]];
    for (const [sg, v, e, w] of fila) { const z = Math.max(zp, cz(-.1, e) + .02), h = 2.4 + zp - z; pon('v' + v, 'P', -.05, e, z, w, h); for (const q of [e - w / 2, e + w / 2]) caj(M.bla, -.12, 0, q - .05, q + .05, z, zp + 2.45, 3, 'nsp'); if (!sg) continue; const k = sg === 'vdyr' ? 'sdyr' : sg, m = A.m[k], a = Math.min(m[0], w + .1), hh = m[1] * a / m[0]; caj(M.osc, -.24, 0, e - a / 2, e + a / 2, zp + 2.48, zp + 2.48 + hh, 3); pon(k, 'P', -.27, e, zp + 2.48, a, hh); }
    caj(M.osc, -.3, 0, -28.6, -20.4, zp + 3.52, zp + 4.5, 3); pon('sele', 'P', -.33, -24.5, zp + 3.52, 8.2);
    for (const [k, e, z] of [['a1', -9.2, 4.0], ['a2', -12.7, 4.0], ['a3', -17.3, 4.0], ['b1', -22.4, 4.58], ['b2', -26.5, 4.58]]) { const m = A.m[k]; pon(k, 'P', -.04, e, zp + z, m[0], Math.min(m[1], zS - zp - z - .1)); caj(M.bla, -.14, 0, e - m[0] / 2 - .1, e + m[0] / 2 + .1, zp + z - .1, zp + z, 3); }
    /* el cajón: lamas, ventana corrida y marco, con los costados inclinados por debajo */
    const a = -7.2, b = -29.4, v = -1.75; caj(M.lama, v, 0, b, a, zS, zS + 1.8, 1.5, 'p'); corre('cinta', 'P', v + .1, b, a, zS + 1.8, 1.35); caj(M.cajon, v - .08, 0, b, a, zS + 3.15, zT, 3, 'pab'); caj(M.cajon, v - .1, v + .05, b, a, zS + 1.74, zS + 1.82, 3); caj(M.sofito, v, 0, b, a, zS, zS + .01, 2.4, 'b'); caj(M.cajon, v - .02, v, b, a, zS - .1, zS + .02, 3);
    for (const [e, d] of [[a, .28], [b - .28, .28]]) { const m = B(M.cajon); for (const x of [e, e + d]) m.quad(q3(v - .12, x, zS - .1), q3(0, x, zS - 1.15), q3(0, x, zT + .02), q3(v - .12, x, zT + .02), [0, .8, .6, .5, .6, 2, 0, 2]); m.quad(q3(v - .12, e, zS - .1), q3(v - .12, e + d, zS - .1), q3(v - .12, e + d, zT), q3(v - .12, e, zT), [0, 0, .1, 0, .1, 1.5, 0, 1.5]); m.quad(q3(v - .12, e, zS - .1), q3(0, e, zS - 1.15), q3(0, e + d, zS - 1.15), q3(v - .12, e + d, zS - .1)); m.quad(q3(v - .12, e, zT + .02), q3(0, e, zT + .02), q3(0, e + d, zT + .02), q3(v - .12, e + d, zT + .02)); }
    for (let k = 0; k < 7; k++) foco(-.9, -9 - k * 3.2, zS);
    /* entrada del 6-17 */
    const ze = cz(-.1, -32.7) + .02, em = -32.7; pon('ent20', 'P', -.05, em, ze, 4.8, 2.75); caj(M.lama, -.12, 0, em - 2.6, em + 2.6, ze + 4.05, ze + 5.35, 1.5); caj(M.gris, -.2, 0, em - 2.6, em + 2.6, ze + 2.8, ze + 4.05, 3); pon('nomC', 'P', -.25, em, ze + 2.95, 4.9); pon('v617', 'P', -.05, em, ze + 7.3, 2.6); caj(M.bla, -.12, 0, em - 1.4, em + 1.4, ze + 7.18, ze + 7.3, 3); for (const e of [em - 2.5, em + 2.5]) caj(M.gris, -.2, 0, e - .12, e + .12, ze - .4, ze + 2.8, 3); }

  /* 5. el pasaje: locales de la esquina, muro blanco, entrada, vidriera y entrada del oriente */
  { const e = -2.5, zl = Z + 1.75; caj(M.blanco, 1.5, 10.4, e - .3, e, Z - .5, SOF, 4, 'n'); caj(M.gris, 10.2, 10.6, e, e + .5, Z, SOF, 3); caj(M.gris, 1.5, 10.2, e, e + .1, s => pas(s) - .3, zl, 3, 'na');
    pon('sale', 'N', e + .06, 3.75, zl, 4.2); pon('java', 'N', e + .06, 8.05, zl, 4.2); caj(M.osc, 1.6, 10.2, e, e + .22, zl + 3.02, zl + 4.24, 3); pon('mic', 'N', e + .26, 3.75, zl + 3.02, 4.2); pon('jav2', 'N', e + .26, 8.05, zl + 3.02, 4.2); pon('outl', 'N', e + .06, 3.75, zl + 4.3, 4.2, 1.85); corre('cinta', 'N', e + .06, 6, 10.1, zl + 4.55, 1.3); pon('afes', 'O', 1.56, -1.05, s => pas(1.5) + .5, 1.2);
    caj(M.blanco, 10.6, 14, EV - .3, -1.7, Z, SOF, 4, 'nop'); for (const [s, z] of [[11.4, 5.6], [13.5, 5.2], [13.5, 6.3]]) { bloque(s, -1.62, Z + z, .16, .2, .26, M.negro, false); }
    /* franja de lamas con el nombre */
    caj(M.franja, 14, 42.7, EV, EV + .16, P2 - .62, P2 + .42, 1.04); caj(M.meta, 14, 42.7, EV - .2, EV + .2, P2 - .68, P2 - .6, 3); pon('nomH', 'N', EV + .2, 19.2, P2 - .52, 5.6); pon('nomE', 'N', EV + .2, 40, P2 - .56, 4.6);
    for (const s of [14.6, 19.4, 24.5, 29, 33.4, 37.6, 42.4]) tubo(s, EV + .42, Z + .6, SOF, .17, M.acero, 16);
    /* vidriera: abajo entre 24,5 y 37,6; arriba, de punta a punta de la escalera */
    const v = B(M.cris, false); v.quad(q3(37.6, EV, FI), q3(24.5, EV, FI), q3(24.5, EV, P2 - .62), q3(37.6, EV, P2 - .62)); v.quad(q3(42.7, EV, P2 + .42), q3(24.5, EV, P2 + .42), q3(24.5, EV, SOF), q3(42.7, EV, SOF)); for (let s = 24.5; s < 42.8; s += 2.18) { viga([s, EV, P2 + .4], [s, EV, SOF], .07, .1, M.meta, false); if (s < 37.7) viga([s, EV, FI], [s, EV, P2 - .6], .04, .06, M.meta, false); }
    caj(M.conc, 24.5, 37.6, EV - .1, EV + .12, Z + 1, s => Math.max(pas(s) + .06, FI + .05), 3, 'na'); for (const s of [27.2, 33.8]) pon('flor', 'N', EV + .03, s, s2 => pas(s) + .35, 1.4);
    baranda(14, 24.5, EV, P2 + .42, .75); caj(M.cris, 14, 24.5, EV - .02, EV, P2 + .42, P2 + 1.1, 3, 'n');
    /* entrada del oriente: puesto verde de jugos y su aviso */
    piso(M.bald, 37.6, 42.65, -7.4, EV, FJ, 2.4); pon('joos', 'N', -7.35, 40.15, FJ, 5, 2.62); for (const s of [37.65, 42.6]) caj(M.verdE, s - .04, s + .04, -7.4, EV, FJ - .8, P2 - .6, 3); pon('mango', 'N', EV + .26, 42.95, pas, 1.45, 2.2); caj(M.verdE, 42.2, 43.6, EV, EV + .22, Z + 2, s => pas(s) + 2.25, 3); caj(M.inT, 37.6, 42.65, -7.4, EV, P2 - .66, P2 - .62, 3, 'b'); for (let k = 0; k < 7; k++) O.bs(k & 1 ? M.negro : M.pinA).quad(q3(37.7 + k * .7, EV + .02, pas(37.7 + k * .7) + .03), q3(38.4 + k * .7, EV + .02, pas(38.4 + k * .7) + .03), q3(38.4 + k * .7, EV + .22, pas(38.4 + k * .7) + .03), q3(37.7 + k * .7, EV + .22, pas(37.7 + k * .7) + .03)); }

  /* 6. adentro: patio con escaleras eléctricas, escalera azul, comidas y galería del segundo piso */
  { const A0 = 14, A1 = 42.7, EF = -17; piso(M.bald, A0, 37.6, EF, EV + .02, FI, 2.4); caj(M.conc, A0, 24.5, EV - .02, EV + .06, Z + .8, FI, 3, 'n');
    caj(M.inB, A0, A1, EF - .2, EF, FI - .3, SOF, 3, 'n'); caj(M.inB, A0 - .02, A0, EF, EV, FI - .3, SOF, 3, 'o'); caj(M.inB, A1 - .02, A1, EF, EV, FI - .3, SOF, 3, 'p'); caj(M.inB, 37.6, 37.68, EF, EV, FI - .3, P2 - .35, 3, 'po'); caj(M.inT, A0, A1, EF, EV, SOF - .06, SOF - .05, 3, 'b');
    /* losa del segundo piso, con el vacío del patio entre 25,5 y 41 */
    for (const [a, b, c, d] of [[A0, 25.5, EF, EV], [25.5, A1, EF, -10.5], [41, A1, -10.5, EV], [37.6, 41, -7.4, EV]]) { piso(M.bald, a, b, c, d, P2, 2.4); caj(M.inT, a, b, c, d, P2 - .35, P2 - .34, 3, 'b'); } caj(M.inA, 25.5, 41, -10.55, -10.45, P2 - .5, P2 + .1, 3); caj(M.inA, 25.45, 25.55, -10.5, -7.7, P2 - .5, P2 + .1, 3); caj(M.inA, 25.45, 25.55, -4.5, EV, P2 - .5, P2 + .1, 3);
    baranda(25.5, 39, -10.5, P2, 1.05); barandaE(-10.5, -7.7, 25.5, P2); barandaE(-4.4, EV, 25.5, P2); for (let k = 0; k < 6; k++) { const s = 27 + k * 2.4; bloque(s, -10.35, P2 + .05, 1.6, .3, .3, M.inA, false); for (let q = 0; q < 6; q++) { const a = s - .7 + q * .28; viga([a, -10.25, P2 + .35], [a + (R() - .5) * .2, -10.05, P2 - .3 - R() * .7], .16, .05, M.hoja, false); } }
    /* dos escaleras eléctricas: suben hacia el occidente */
    const n = 18, dz = (P2 - FI) / n, run = .36, sB = 25.7 + n * run; for (const c of [-5.15, -6.85]) { for (let k = 0; k < n; k++) { const s = sB - k * run; caj(M.lomo, s - run, s + .01, c - .5, c + .5, FI + (k + 1) * dz - .22, FI + (k + 1) * dz, .4, 'oa'); } caj(M.lomo, sB, sB + 1.1, c - .5, c + .5, FI, FI + .03, .4); for (const e of [c - .62, c + .62]) { const m = B(M.inB), q = (s, z) => q3(s, e, z); m.quad(q(sB + 1, FI), q(sB, FI), q(25.6, P2 - .35), q(25.6, P2)); m.quad(q(sB + 1, FI), q(25.6, P2), q(25.6, P2 + .1), q(sB + 1, FI + .25)); B(M.cris, false).quad(q(sB + .6, FI + .2), q(25.6, P2 + .1), q(25.6, P2 + .9), q(sB + .6, FI + 1)); viga([sB + .9, e, FI + .98], [25.5, e, P2 + .95], .09, .08, M.negro, false); viga([sB + .9, e, FI + .3], [sB + .9, e, FI + .98], .08, .09, M.negro, false); } }
    { const m = B(M.inB); m.quad(q3(sB + 1, -4.5, FI), q3(25.6, -4.5, FI), q3(25.6, -4.5, P2 - .3), q3(sB + 1, -4.5, FI + .1)); }
    /* escalera azul al fondo del patio: sube al oriente */
    for (let k = 0; k < 20; k++) { const s = 33 + k * .3, z = FI + (k + 1) * (P2 - FI) / 20; if (s > 38.8) break; caj(M.inT, s, s + .31, -10.4, -8.9, z - .3, z, 3, 'pabns'); } { const m = B(M.inA); for (const e of [-8.88, -10.42]) m.quad(q3(32.8, e, FI - .1), q3(39, e, P2 - .5), q3(39, e, P2 + .5), q3(32.8, e, FI + .6)); } piso(M.bald, 39, 41, -10.5, -8.9, P2, 2.4); caj(M.inA, 39, 41, -8.95, -8.85, P2 - .4, P2 + .5, 3);
    /* comidas, mesas y barra; arriba, locales */
    ['com1', 'com2', 'com3', 'com4'].forEach((k, i) => { const s = 16.6 + i * 4.8; caj(M.inB, s - 2.35, s + 2.35, EF, EF + .5, FI, FI + 3.12, 3); pon(k, 'N', EF + .53, s, FI + .02, 4.6); }); pon('com3', 'O', A0 + .04, -7, FI + .02, 4.6); ['loc1', 'loc2', 'loc3', 'loc4', 'loc2', 'loc1'].forEach((k, i) => pon(k, 'N', EF + .04, 16.4 + i * 4.6, P2 + .02, 4.2, 2.5)); pon('loc4', 'O', A0 + .04, -8.5, P2 + .02, 4.2, 2.5);
    const mesa = (s, e, z) => { tubo(s, e, z, z + .72, .05, M.osc, 6, false); cyl(O.parts, P(s, e), z + .72, .42, .42, .04, M.bla, 14, false); for (const [a, b] of [[.68, 0], [-.68, 0], [0, .68]]) { bloque(s + a, e + b, z, .4, .4, .45, k3(), false); bloque(s + a * 1.28, e + b * 1.28, z + .45, a ? .05 : .4, a ? .4 : .05, .4, M.osc, false); } }; let q = 0; const k3 = () => [M.rojo, M.osc, M.ama][q++ % 3]; for (const [s, e] of [[17, -7.2], [20.6, -7.6], [17.4, -10.8], [21.2, -11], [24.2, -13], [28.2, -13.4], [31, -13]]) mesa(s, e, FI); for (const [s, e] of [[17, -6], [20, -6.4], [22.6, -5]]) mesa(s, e, P2);
    for (const [s, e] of [[19.4, -9.2], [24.8, -9.4]]) tubo(s, e, FI, SOF, .2, M.acero, 14, false); caj(M.inB, 14.6, 17.8, -5.6, -4.8, FI, FI + 1.05, 3); caj(M.osc, 14.5, 17.9, -5.7, -4.7, FI + 1.05, FI + 1.1, 3);
    for (const [z, L2] of [[P2 - .36, [[16, -6], [21, -6], [16, -11], [21, -11], [28, -13], [33, -13], [16, -15], [22, -15]]], [SOF - .07, [[16, -6], [21, -6], [29, -7], [35, -7], [16, -12], [24, -13], [32, -13], [38, -12]]]]) for (const [s, e] of L2) caj(M.lamp, s - .6, s + .6, e - .15, e + .15, z - .04, z, 3, 'b');
    /* materas tras el vidrio */
    for (const s of [35.2, 36.6]) { tubo(s, -4, FI, FI + .5, .28, M.conc, 12, false); for (let k = 0; k < 16; k++) { const a = k * 2.4, r = .3 + (k % 4) * .12; viga([s, -4, FI + .5 + (k % 5) * .12], [s + Math.cos(a) * r, -4 + Math.sin(a) * r, FI + .9 + (k % 5) * .2], .1, .02, M.hoja, false); } } }

  /* 7. la estación Central de Megabús */
  { const nb = 6, w = (S1 - S0) / nb, zt = s => pas(s) + 3.42, zp = pas;
    piso(M.pest, S0, S1, E0, 4.75, zp, 1.2); for (let k = 0; k < nb; k++) caj(M.conc, S0 + k * w, S0 + (k + 1) * w, 4.6, 4.86, s => terr(s) - .4, s => zp(s) + .005, 2, 'na');
    /* pórtico: viga de alma llena que se afina hacia las puntas, con sus huecos redondos */
    const V = new THREE.Shape(); V.moveTo(-1.15, 3.28); V.lineTo(7.3, 3.28); V.lineTo(7.3, 3.14); V.quadraticCurveTo(6, 3.02, E1, 2.62); V.lineTo(E1 - .6, 2.86); V.lineTo(E0 + .6, 2.86); V.lineTo(E0, 2.62); V.quadraticCurveTo(.2, 2.98, -1.15, 3.14); V.closePath(); for (const [e, z, r] of [[E1 + .42, 2.98, .15], [E1 + .92, 3.06, .11], [E1 + 1.36, 3.12, .08], [E0 - .45, 3.01, .13], [E0 - .95, 3.1, .09]]) { const h = new THREE.Path(); h.absarc(e, z, r, 0, Math.PI * 2, true); V.holes.push(h); }
    const gv = new THREE.ExtrudeGeometry(V, { depth: .12, bevelEnabled: false, curveSegments: 10 });
    for (let k = 0; k <= nb; k++) { const s = clamp(S0 + k * w, S0 + .12, S1 - .12), z = zp(s), o = P(s - .06, 0), m = new THREE.Mesh(gv, M.est); m.matrixAutoUpdate = false; m.matrix.makeBasis(new THREE.Vector3(N[0], 0, -N[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(U[0], 0, -U[1])).setPosition(o[0], z, -o[1]); m.castShadow = m.receiveShadow = true; O.parts.add(m);
      for (const e of [E0 + .05, E1 - .12]) bloque(s, e, z - .3, .2, .2, 3.1, M.est); if (k < nb) { const s2 = clamp(S0 + (k + 1) * w, 0, S1 - .12); for (const [a, b] of [[-1, E0], [E0, -1], [E1, 7.2], [7.2, E1], [E0, E1], [E1, E0]]) viga([s, a, zp(s) + 3.2], [s2, b, zp(s2) + 3.2], .025, .025, M.est, false); } }
    for (const e of [-1.1, .05, E0 + .05, 2.9, E1 - .12, 6, 7.25]) viga([S0 - .7, e, zp(S0 - .7) + 3.33], [S1 + .7, e, zp(S1 + .7) + 3.33], .1, .1, M.est);
    /* cubierta, con su canal; bajantes de codo */
    { const a = S0 - 1, b = S1 + 1, r = (s, e, z) => q3(s, e, zt(s) + z); B(M.bajo).quad(r(a, -1.2, 0), r(b, -1.2, 0), r(b, 7.35, 0), r(a, 7.35, 0), [0, 0, 7.5, 0, 7.5, 2.4, 0, 2.4]); B(M.techo).quad(r(a, -1.2, .1), r(b, -1.2, .1), r(b, 7.35, .1), r(a, 7.35, .1)); for (const [e0, e1] of [[-1.32, -1.2], [7.35, 7.47]]) caj(M.techo, a, b, e0, e1, s => zt(s) - .16, s => zt(s) + .16, 3); for (const s of [a, b]) caj(M.techo, s - .05, s + .05, -1.32, 7.47, s2 => zt(s) - .12, s2 => zt(s) + .14, 3); }
    for (const s of [S0 + .3, S1 - .3]) { viga([s, -.9, zt(s) - .22], [s, .92, zt(s) - .34], .13, .13, M.techo); tubo(s, .92, zp(s), zt(s) - .3, .07, M.techo, 10); }
    /* cerramiento: al pasaje, vidrio entre lamas; al carril, puertas de vidrio y paños */
    const lamas = (a, b, e, h0, h1, paso) => { for (let h = h0; h < h1 - .02; h += paso) { const q = (s, d, z) => q3(s, e + d, zp(s) + h + z), m = B(M.techo); m.quad(q(a, -.05, 0), q(b, -.05, 0), q(b, .05, .07), q(a, .05, .07)); m.quad(q(a, .05, .07), q(b, .05, .07), q(b, .05, .1), q(a, .05, .1)); } };
    const hoja = (a, b, e, h0, h1) => { B(M.cris, false).quad(q3(a, e, zp(a) + h0), q3(b, e, zp(b) + h0), q3(b, e, zp(b) + h1), q3(a, e, zp(a) + h1)); for (const h of [h0, h1]) viga([a, e, zp(a) + h], [b, e, zp(b) + h], .05, .06, M.est, false); for (const s of [a, b]) viga([s, e, zp(s) + h0], [s, e, zp(s) + h1], .05, .05, M.est, false); };
    for (let k = 0; k < nb; k++) { const a = S0 + k * w + .12, b = S0 + (k + 1) * w - .12, m = (a + b) / 2, e = E0 + .05, g = E1 - .12; lamas(a, b, e, 2.2, 3.05, .16); lamas(a, b, g, 2.45, 3.05, .16);
      if (k === 0 || k === nb - 1) { lamas(a, b, e, .1, 2.1, .16); viga([m, e, zp(m)], [m, e, zp(m) + 3.05], .06, .06, M.est, false); } else { hoja(a, m - .03, e, .22, 2.08); hoja(m + .03, b, e, .22, 2.08); lamas(a, b, e, .02, .2, .1); }
      if (k === 1 || k === 3) { /* puertas dobles: la de adelante y la de atrás del bus */ hoja(a, a + 1, g, .05, 2.35); hoja(b - 1, b, g, .05, 2.35); const z = s => zp(s) + 2.05; pon('n' + (k === 1 ? 2 : 1), 'S', g - .05, m, z, .3); viga([a, g, zp(a) + 2.42], [b, g, zp(b) + 2.42], .14, .12, M.est, false); }
      else { hoja(a, m - .03, g, .12, 2.35); hoja(m + .03, b, g, .12, 2.35); viga([a, g, zp(a) + 1], [b, g, zp(b) + 1], .05, .05, M.est, false); }
      caj(M.lamp, m - .75, m + .75, 2.7, 2.86, s => zt(s) - .3, s => zt(s) - .24, 3); caj(M.techo, m - .8, m + .8, 2.66, 2.9, s => zt(s) - .24, s => zt(s) - .18, 3); }
    /* bancas, mapa y avisos por dentro */
    for (const s of [18.6, 26.8]) { bloque(s, 1.75, zp(s) + .4, 2.2, .4, .06, M.acero); for (const d of [-.8, .8]) bloque(s + d, 1.75, zp(s), .08, .34, .4, M.est); pon('mapa', 'N', E0 + .12, s, s2 => zp(s) + .75, .95); } pon('tarj', 'N', E0 + .12, 14.9, s2 => zp(14.9) + .5, .5);
    /* extremos: letreros, torniquetes y taquilla */
    const oc = S0 - .02, or = S1 + .02; for (const [s, k, l] of [[oc, 'sale6', 'P'], [or, 'ent6', 'O']]) { caj(M.est, s - .08, s + .08, E0, E1, zp(s) + 2.24, zp(s) + 2.8, 3); pon(k, l, l === 'P' ? s - .11 : s + .11, (E0 + E1) / 2, zp(s) + 2.26, 3.5, .52); caj(M.meta, s - .1, s + .1, E0 + .2, E1 - .2, zp(s) + 2.1, zp(s) + 2.24, 3); }
    const torn = (s, e) => { const z = zp(s); bloque(s, e, z, 1.1, .24, .98, M.acero); bloque(s, e, z + .98, 1.16, .28, .05, M.osc, false); for (let k = 0; k < 3; k++) { const a = k * 2.09 + .5; viga([s, e + .13, z + .82], [s, e + .13 + .42 * Math.abs(Math.cos(a)) + .05, z + .82 + .3 * Math.sin(a)], .035, .035, M.brazo, false); } }; for (const e of [1.6, 2.6, 3.6]) torn(S0 + 1.9, e); for (const e of [3, 4.05]) torn(S1 - 4.6, e); viga([S0 + 1.9, 4.2, zp(13) + .95], [S0 + 1.9, 4.5, zp(13) + .95], .05, .05, M.acero, false);
    { const a = S1 - 2.9, b = S1 - .5, z = zp((a + b) / 2) - .1; caj(M.est, a, b, E0 + .2, E0 + 1.75, z, z + 2.45, 3); pon('taq', 'N', E0 + 1.79, (a + b) / 2, z + .1, 2.3, 2.3); pon('taq', 'O', b + .04, E0 + .98, z + .1, 1.5, 2.3); caj(M.meta, a + .8, b - .1, E0 + 1.75, E0 + 1.98, z + 1.12, z + 1.17, 3); }
    pon('tarj', 'O', or + .14, E0 + .05, s => zp(or) + .3, .4, 1.6);
    /* rampas con baranda de tubo hacia las dos esquinas */
    for (const [a, b] of [[.4, S0 - .1], [S1 + .1, 50.5]]) { baranda(a, b, 4.68, s => pas(s) + .02, 1.02); const n = Math.round((b - a) / 1.7); for (let k = 0; k <= n; k++) { const s = lerp(a, b, k / n); viga([s, 4.68, pas(s) - .05], [s, 4.68, pas(s) + 1.03], .07, .07, M.est, false); } viga([a, 4.68, pas(a) + 1.03], [b, 4.68, pas(b) + 1.03], .06, .06, M.acero, false); }
    { const s = S0 - 3.4, e = 1.7; piso(M.pinA, s, s + 3, e - .15, e + .15, s2 => pas(s2) + .012, 1); piso(M.pinA, S1 + .3, S1 + 3.3, e - .15, e + .15, s2 => pas(s2) + .012, 1); } }

  /* 8. enfrente */
  { const F = 11.4, z0 = Z - .6; const muroP = (m, Q, a, b, t) => { for (let k = 0; k < Q.length; k++) K.pano(B(m), Q[k], Q[(k + 1) % Q.length], a, b, b, t || 4); };
    /* crema de vidrio oscuro */
    const Q = NORTE, zc = Z + 4.3, zt = Z + 16.2; muroP(M.crema, Q, z0, zt); O.tapa(Q, null, zt - .4, O.T.gris, 4, ejes); for (let k = 0; k < 3; k++) pon('eda', 'S', F - .13, 5.6 + k * 7.5, zc, 7.5, 11.7); { const a = Q[1], b = Q[0], l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = A.uv('eda'); D.quad([a[0] - .06, a[1], zc], [b[0] - .06, b[1], zc], [b[0] - .06, b[1], zc + 11.7], [a[0] - .06, a[1], zc + 11.7], [r[2], r[1], r[0], r[1], r[0], r[5], r[2], r[5]]); }
    caj(M.crema, 1.9, 24.4, F - .55, F, zc - .35, zc + .05, 4); for (const [k, s, w] of [['mul', 5.6, 7], ['tin', 11.5, 4.4], ['apo', 15.7, 3.6], ['dro', 20.8, 6]]) pon(k, 'S', F - .14, s, s2 => Math.max(and(s2), Z) + .02, w, zc - .4 - and(s)); for (const s of [2, 9.2, 13.8, 17.6, 24.2]) caj(M.crema, s - .16, s + .16, F - .27, F, z0, zc - .3, 4);
    /* torre blanca */
    O.muros(TORRE, 'bla', Z + 61, 16, Z + 5, { pp: 1, sem: 5 }); O.tapa(TORRE, null, Z + 61.2, O.T.gris, 4, ejes); caj(M.blanco, 24.5, 39.5, F - .1, F + .12, z0, Z + 13.6, 4); for (let k = 0; k < 2; k++) { pon('edn', 'S', F - .14, 28.3 + k * 7.45, s => and(s) + .02, 7.45, 3.4); pon('rejas', 'S', F - .14, 28.3 + k * 7.45, s => and(s) + 3.65, 7.2, 1.45); for (let j = 0; j < 2; j++) pon('edt', 'S', F - .14, 28.3 + k * 7.45, Z + 7.6 + j * 3, 6.4); }
    /* café de tres pisos: panadería y cooperativa */
    const bz = and(46.5), H2 = bz + 3.75; caj(M.cafe, 39.5, 53.6, F, F + 15, z0, H2 + 6.4, 4, 'nsop'); for (let k = 0; k < 2; k++) pon('edc', 'S', F - .04, 43.05 + k * 7.05, H2, 7.05); pon('pan', 'S', F - .04, 42.35, and, 5.6, 3.7); pon('con', 'S', F - .04, 49.35, and, 8.4, 3.7); { const t = O.T.fib || O.T.gris, a = H2 + 6.35, b = B(t); b.quad(q3(39.3, F - .7, a), q3(53.8, F - .7, a), q3(53.8, F + 7.5, a + 1.7), q3(39.3, F + 7.5, a + 1.7), [0, 0, 5, 0, 5, 3, 0, 3]); b.quad(q3(39.3, F + 7.5, a + 1.7), q3(53.8, F + 7.5, a + 1.7), q3(53.8, F + 15.2, a), q3(39.3, F + 15.2, a), [0, 0, 5, 0, 5, 3, 0, 3]); for (const s of [39.5, 53.6]) B(M.cafe).tri(q3(s, F, a), q3(s, F + 15, a), q3(s, F + 7.5, a + 1.65)); }
    /* Los Faroles de la Sexta */
    { const E = 13.1, zf = s => and(s) + 4.1; caj(M.lomo, 54, 74, E, E + 6, s => and(s) - .8, zf, 4, 'nsop'); caj(M.crema, 53.8, 74.2, E - 1.15, E + .3, s => zf(s) - .1, s => zf(s) + .75, 4); O.tapa([P(53.8, E), P(74.2, E), P(74.2, E + 17), P(53.8, E + 17)], null, and(74) + 4.7, O.T.gris, 4, ejes); caj(M.blanco, 54, 74, E + 6, E + 17, Z, Z + 13, 4, 'nsop'); O.tapa([P(54, E + 6), P(74, E + 6), P(74, E + 17), P(54, E + 17)], null, Z + 12.9, O.T.gris, 4, ejes); ['far2', 'far3', 'far4', 'far1'].forEach((k, i) => pon(k, 'S', E - .05, 56.6 + i * 4.95, s => and(s) + .01, 4.75, 3.7)); for (let k = 0; k <= 4; k++) { const s = 54.1 + k * 4.95; tubo(s, E - .95, and(s) - .2, zf(s), .09, M.osc, 10); }
      const g = B(M.crema), z = zf(70) + .74, q = (s, h) => q3(s, E - 1.2, h); g.tri(q(66.6, z - .2), q(74.2, z + .25), q(70.4, z + 1.6)); pon('farl', 'S', E - 1.24, 70.4, z - .62, 5.2, 1.1); } }

  /* al oriente del centro comercial, el edificio verde limón: los pisos altos salen un metro sobre el andén */
  { const zb = Z + 8.1, zt = Z + 17.7; caj(M.lima, L + .1, 53.3, -30, .4, Z, zt, 4, 'nsop'); O.tapa([P(L + .1, -30), P(53.3, -30), P(53.3, .4), P(L + .1, .4)], null, zt - .3, O.T.gris, 4, ejes); caj(M.lima, L + .1, 85.2, .4, 1.35, zb, zt, 4, 'opab'); caj(M.lomo, L + .1, 85.2, .38, .45, Z + 1, zb, 4, 'n'); for (let k = 0; k < 6; k++) { const s = L + .1 + (k + .5) * 42.1 / 6; pon('lim', 'N', 1.38, s, zb, 42.1 / 6, 9.6); pon(['lg1', 'lg2', 'lg3'][k % 3], 'N', .5, s, s2 => pas(clamp(s2, 0, 74)) + .02, 42.1 / 6, Math.min(4.1, zb - pas(Math.min(s + 3.5, 74)) - .05)); } for (let k = 1; k <= 6; k++) caj(M.negro, L + .1 + k * 7 - .2, L + .1 + k * 7 + .2, .4, 1.2, Z + 1, zb, 3, 'nop'); caj(M.bla, L + .1, 85.2, .4, 1.42, zb - .12, zb + .12, 3); }

  /* 9. la calle: semáforos, postes, sombrillas, carros de fruta, casetas, canecas y motos */
  { const sem = (s, e, z, h, ds, de) => { for (let k = 0; k < 8; k++) tubo(s, e, z + k * h / 8 - (k ? 0 : .3), z + (k + 1) * h / 8, .065, k & 1 ? M.negro : M.bla, 8, false); const p = P(s, e), c = P(s + ds * .22, e + de * .22), l = [U[0] * ds + N[0] * de, U[1] * ds + N[1] * de]; box(O.parts, c, z + h - 1.05, .34, .28, 1.05, [-l[1], l[0]], M.negro); caraSem(c[0] + l[0] * .16, c[1] + l[1] * .16, [z + h - .18, z + h - .52, z + h - .86], l[0], l[1], .11); };
    sem(-2.7, 4.1, cz(-2.7, 3), 3.6, 1, 0); sem(-2.7, 9, and(-2.7), 3.6, 1, 0); sem(74.4, 4.3, and(74), 3.6, 1, 0); sem(-2.9, -.8, cz(-2.9, -.8), 3.4, 0, 1);
    const faro = (s, e, z, dir) => { tubo(s, e, z - .3, z + 5.2, .06, M.negro, 8); let a = [s, e, z + 5.2]; for (let k = 1; k <= 6; k++) { const t = k / 6 * 1.7, b = [s, e + dir * (1 - Math.cos(t)) * 1, z + 5.2 + Math.sin(t) * .85]; viga(a, b, .06, .06, M.negro, false); a = b; } bloque(a[0], a[1] + dir * .25, a[2] - .08, .22, .55, .12, M.negro, false); caj(M.lamp, a[0] - .09, a[0] + .09, a[1], a[1] + dir * .45, a[2] - .11, a[2] - .09, 3); }; for (const s of [6, 27, 45, 63]) faro(s, 9, and(s), -1); faro(58, 4.3, pas(58), 1); for (const e of [-13, -29]) faro(-2.8, e, cz(-2.8, e), 1);
    /* sombrilla de gajos de colores */
    const somb = (s, e, z, r, C) => { tubo(s, e, z, z + 2.15, .025, M.bla, 6, false); const b = B(M.vc), n = 8, c = q3(s, e, z + 2.5); for (let k = 0; k < n; k++) { const a = k * Math.PI / 4, d = a + Math.PI / 4, h = new THREE.Color(C[k % C.length]), col = [h.r, h.g, h.b], p = q3(s + Math.cos(a) * r, e + Math.sin(a) * r, z + 2), q = q3(s + Math.cos(d) * r, e + Math.sin(d) * r, z + 2); b.tri(p, q, c, null, col); b.quad([p[0], p[1], p[2] - .13], [q[0], q[1], q[2] - .13], q, p, null, col.map(v => v * .85)); } };
    const carreta = (s, e, z, tablero, fruta, giro) => { const c = Math.cos(giro || 0), n = Math.sin(giro || 0), d = [U[0] * c + N[0] * n, U[1] * c + N[1] * n], p = P(s, e), a = (x, y) => [p[0] + d[0] * x - d[1] * y, p[1] + d[1] * x + d[0] * y]; box(O.parts, p, z + .72, 1.6, .85, .1, d, tablero); for (const y of [-.36, .36]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .08, 16), M.negro), h = a(.25, y); w.rotation.set(Math.PI / 2, 0, 0); w.rotation.order = 'YXZ'; w.rotation.y = Math.atan2(d[1], d[0]); w.position.set(h[0], z + .3, -h[1]); w.updateMatrix(); w.matrixAutoUpdate = false; O.parts.add(w); beam(O.parts, [...a(-.7, y), z], [...a(-.7, y), z + .72], .05, .05, M.conc, false); } const g = new THREE.SphereGeometry(.075, 7, 5); for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) { const m = new THREE.Mesh(g, fruta[(R() * fruta.length) | 0]), h = a(-.7 + i * .14, -.34 + j * .135); m.position.set(h[0], z + .87 + Math.max(0, .1 - Math.abs(j - 2.5) * .05) + R() * .03, -h[1]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); } };
    const F = [0xe8a02c, 0xd98a24, 0xf0b840].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .6 })), Fm = [0x6a9a34, 0x8fae3c, 0xd9822c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .6 })), GAJ = ['#c8302a', '#e8c62c', '#2f8a4c', '#2f62b0', '#e07a2a', '#7a3f8a', '#e8c62c', '#c8302a'];
    carreta(1.6, 2.6, pas(1.6) + .02, M.verdE, F, .15); somb(-2.4, -3.4, cz(-2.4, -3.4), 1.25, ['#d9a02c', '#7a4a86', '#d9682c', '#5a7fb0']); carreta(-2.4, -3.4, cz(-2.4, -3.4), M.conc, Fm, 1.6); somb(-1.5, 10.3, and(-1.5), 1.35, GAJ); carreta(-1.5, 10.3, and(-1.5), M.conc, F, 0); somb(-2.3, -33.6, cz(-2.3, -33.6), 1.35, ['#8a7ab8', '#9d8fc6']); carreta(-2.3, -33.6, cz(-2.3, -33.6), M.meta, Fm, 1.57); somb(60.5, 3.3, pas(60.5), 1.35, ['#e8b52c', '#f0c84a']); carreta(60.5, 3.3, pas(60.5), M.conc, F, 0);
    /* casetas de acero */
    const caseta = (s, e, z, lado) => { const g = .78; caj(M.meta, s - g, s + g, e - g, e + g, z - .2, z + .85, 3); caj(M.meta, s - g, s + g, e - g, e + g, z + 2.05, z + 2.25, 3); caj(M.meta, s - g - .16, s + g + .16, e - g - .16, e + g + .16, z + 2.25, z + 2.33, 3); for (const [l, x, y, c] of [['P', s - g, 0, e], ['O', s + g, 0, e], ['N', e + g, 0, s], ['S', e - g, 0, s]]) if (lado.includes(l)) pon('case', l, x, c, z + .83, 1.5, 1.24); else caj(M.meta, l === 'P' ? s - g : l === 'O' ? s + g - .05 : s - g, l === 'P' ? s - g + .05 : s + g, l === 'N' ? e + g - .05 : e - g, l === 'S' ? e - g + .05 : e + g, z + .8, z + 2.1, 3); }; caseta(-2.35, -18.6, cz(-2.35, -18.6), 'PNS'); caseta(69.6, 3.1, pas(69.6), 'NO');
    /* vendedora de minutos y dulces a la entrada, canecas, postes de paradero */
    { const s = S1 + 1.5, e = 1.15, z = pas(s); bloque(s, e, z, .9, .45, .75, M.osc); for (let k = 0; k < 24; k++) bloque(s - .4 + (k % 8) * .115, e - .14 + ((k / 8) | 0) * .14, z + .75, .09, .1, .1 + R() * .08, [M.rojo, M.ama, M.azulL, M.verdE, M.bla][(R() * 5) | 0], false); pon('minu', 'O', s + .5, e, z + .05, .5); pon('minu', 'N', e + .3, s, z + .02, .3, .72); }
    for (const [s, e] of [[46.5, 1.2], [9.6, 3.9], [64, 9.3]]) { const z = e > 8 ? and(s) : pas(s); for (const d of [-.26, .26]) viga([s + d, e, z], [s + d, e, z + 1], .04, .04, M.meta, false); tubo(s, e, z + .22, z + .92, .23, M.meta, 12); }
    { const s = 52.4, e = 3.9, z = pas(s); tubo(s, e, z, z + 2.9, .035, M.meta, 8, false); caj(M.verdE, s - .22, s + .22, e - .02, e + .02, z + 2.15, z + 2.85, 3); }
    const C = ['#b3261e', '#1b1c1e', '#2b4f9a', '#c9cbcc', '#1b1c1e', '#d9551a']; for (let k = 0; k < 5; k++) { const p = P(-2.5, -24.4 - k * .95), v = [-U[0] * .95 + N[0] * .3, -U[1] * .95 + N[1] * .3]; moto(B(M.vc), { a: p, tx: v[0], ty: v[1], nx: -v[1], ny: v[0] }, cz(-2.5, -24.4 - k * .95) - .02, C[k]); } for (let k = 0; k < 2; k++) { const p = P(51.6 + k * 2.1 + (k ? .4 : -1.6), 4.1), v = [U[0], U[1]]; moto(B(M.vc), { a: p, tx: v[0], ty: v[1], nx: -v[1], ny: v[0] }, pas(50 + k * 4.1), C[k + 2]); }
    /* cama de tierra con reja baja al pie de los árboles */
    for (const [s, e] of PALMAS) { const z = pas(s); caj(M.conc, s - .7, s + .7, e - .7, e + .7, z - .1, z + .1, 3); caj(M.cafe, s - .58, s + .58, e - .58, e + .58, z, z + .11, 3, 'a'); } }

  /* 10. alumbrado */
  { const Lz = []; for (const [s, e, r] of [[6, 7, 6], [27, 9, 5], [45, 7.5, 6], [63, 7.5, 6], [18, -1, 4.5], [30, -1, 4.5], [40, 0, 4.5], [6, 0, 5], [-2, 2, 6]]) { const p = P(s, e); Lz.push([p[0], p[1], (e < 4 ? pas(s) : and(s)) - .25, r]); } for (const e of [-9, -16, -23, -31]) { const p = P(-1.6, e); Lz.push([p[0], p[1], cz(-1.6, e) - .25, 5]); } K.charcos(Lz); }

  const g = O.fin(); g.traverse(o => { if (o.material === M.brazo) o.userData.sinChoque = true; });   /* los brazos de los torniquetes ceden */ G.scene.add(g); ECEN.group = g; ECEN.tri = O.tri;
}
