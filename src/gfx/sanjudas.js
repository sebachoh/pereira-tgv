/* Puente de Los Alcázares a San Judas: el puente pequeño sobre el río Otún, al pie del viaducto, entre el barrio Los Alcázares (Pereira)
   y San Judas (Dosquebradas). Los mapas no le dan nombre. No es el puente Mosquera: ese es el de la carrera 21, 575 m río arriba, por donde
   se sube a La Popa (gfx/mosquera.js).

   De dónde sale cada cosa:
   · Planta y cotas, de la cartografía 1:1.000 del IGAC (bordes de vía, muros y drenajes con su cota): calzada de 5,8 m con sus dos andenes
     (barandas a 8,5 m una de otra), tablero casi a nivel entre 1 365,0 y 1 365,3 m, la bajada corta y fuerte a la calle de San Judas
     (1 362,7 m en el cruce) y la subida a la avenida del Río (1 369 m); la pasarela corre 1,5 m al oriente y baja hacia el norte (su
     cordón alto pasa de 1 367,7 a 1 365,8 m). Las orillas del río, a 19 m una de otra.
   · Lo que se ve, de Street View (2024-2026, y tomas más viejas para los costados): calzada de hormigón, andenes con bordillo, barandas de
     postes de hormigón con remate en punta y dos tubos, granate en la mitad de Pereira y azul y amarillo en la de Dosquebradas; el canto
     del tablero con su franja amarilla, la viga oscura de intradós curvo del occidente y la clara del oriente; la pasarela, una celosía
     de acero verde con pasamanos; el muro inclinado de hormigón de la orilla norte río abajo; el dique donde desembarca la pasarela, con
     la gruta, la cruz blanca, las gradas rojas y las dos bancas; el poste con los colores de la bandera, el rancho de techo de zinc de la
     esquina noroccidental y los guaduales de la orilla sur.
   · Estimado: la estructura bajo el tablero (vigas acarteladas, un solo vano de 20 m), los estribos y sus muros, el despiece de la
     celosía, las medidas de la gruta y del rancho y el largo del muro de la orilla.

   El relieve del juego traía la orilla de San Judas entre 3 y 5 m baja y el cauce comiéndose la orilla sur: `padSanJudas` las lleva a su
   cota y `buildSanJudas` tiende alrededor del puente un suelo fino de 1,5 m (el de 6 m no sabe de taludes cortos ni de muros). La ciudad
   (city.js) ponía aquí una losa gris con rampas y una pasarela a 5,6 m sobre pilas: las dos vías quedan fuera (`park`) y el puente entero
   es de este módulo. El cauce del juego corre unos 2 m más hondo que el de verdad, así que el tablero queda a 9 m del lecho (son unos 7 al
   agua). OpenStreetMap dibuja un paso peatonal bajo el relleno del extremo norte; en las vistas de calle no se ve su boca y no está hecho. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as MAPA, gz, groundColor } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { lin } from './style.js';
import { tex } from './landmarks.js';
import { cyl } from './victoria.js';
import { Obra, Mascara, rnd, suelo } from './bloques.js';

export const SJUD = { ready: false, tri: 0, plantas: 0 };

/* el marco del puente: s a lo largo del eje, de Pereira a Dosquebradas, desde el nudo sur del mapa; e hacia el oriente (aguas arriba) */
const O0 = [3703.43, 3944.87], DU = [.28409, .9588], DV = [.9588, -.28409];
const xy = (s, e) => [O0[0] + DU[0] * s + DV[0] * e, O0[1] + DU[1] * s + DV[1] * e];
const loc = (x, y) => { const dx = x - O0[0], dy = y - O0[1]; return [dx * DU[0] + dy * DU[1], dx * DV[0] + dy * DV[1]]; };
const P3 = (s, e, z) => { const q = xy(s, e); return [q[0], q[1], z]; };
const SF = 7.5, NF = 27.5;                    /* caras de los estribos */
const CW = -2.9, CE = 2.9, EW = -4.35, EE = 4.55;   /* bordillos y cantos del tablero */
const EF = 5.9, HF = .7, SP0 = -.3, SP1 = 33.4, HC = 2.1;   /* pasarela: eje, medio ancho, extremos y alto de la celosía */
const ZB = 1353.5, ZDQ = 1363.6;              /* pie de los muros, bajo el lecho; coronación del dique de la orilla norte, donde llega la pasarela */
const tab = T => s => { const n = T.length; if (s <= T[0][0]) return T[0][1]; if (s >= T[n - 1][0]) return T[n - 1][1]; let i = 1; while (T[i][0] < s) i++; const a = T[i - 1], b = T[i]; return lerp(a[1], b[1], (s - a[0]) / (b[0] - a[0])); };
/* rasante de la calzada (IGAC) y piso de la pasarela */
const zD = tab([[-24, 1369.1], [-17, 1368.4], [-11, 1367.3], [-6, 1366.6], [-3, 1366.05], [0, 1365.65], [2.5, 1365.33], [6, 1365.12], [10.5, 1365.1], [16, 1365.32], [21.3, 1365.18], [24.3, 1365.2], [27.5, 1365], [29.5, 1364.85], [31, 1364.6], [33, 1364.15], [35, 1363.6], [37, 1363.05], [38.5, 1362.75], [40, 1362.6]]);
const zF = s => s <= 12 ? 1365.75 : lerp(1365.75, 1363.63, (s - 12) / (SP1 - 12));
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/* bordes de la calzada y de los andenes: en el tablero, los suyos; en las dos puntas se abren hasta casar con la calle del mapa */
const bordes = s => {
  if (s < 10) { const a = sm((s + 2) / 5), eje = s < 0 ? -.45 + .269 * s : -.45; return { cw: lerp(eje - 3, CW, a), ce: lerp(eje + 3, CE, a), ow: lerp(eje - 4.9, EW, a), oe: lerp(eje + 4.9, EE, a) }; }
  const b = sm((s - 33) / 5); return { cw: lerp(CW, -3.45, b), ce: lerp(CE, 2.55, b), ow: lerp(EW, -5.35, b), oe: lerp(EE, 4.45, b) }; };
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const DS = THREE.DoubleSide, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ───────── el relieve ─────────
   La terraza de San Judas (IGAC): casi llana, baja hacia el occidente; la calle del puente llega en lomo al cruce y, al oriente, el dique
   de la orilla (donde desembarca la pasarela y está la gruta) queda un metro por encima de la calle. */
const base = (s, e) => 1362.05 + .022 * (s - 38) + (e < 0 ? .026 : .018) * clamp(e, -50, 55);
function GN(s, e) {
  const b = base(s, e), wl = 1 - sm((Math.abs(e + .45) - 4.6) / (e < 0 ? 5 : 14)), ws = sm((s - (e < 0 ? 33 : 34.6)) / (e < 0 ? 3.5 : 2.4)), wn = 1 - sm((s - 40) / 7);
  const via = wl * ws * wn * (zD(s) - b), dique = clamp((36.2 - s) / 1.3, 0, 1) * sm((e + 1) / 2) * (1 - sm((e - 16) / 4)) * (ZDQ - b);   /* por el occidente sigue bajo el relleno de la calle */
  return b + Math.max(via, dique, 0);
}
/* plat: con las plataformas de los estribos (el suelo que pisan las calles); sin ellas, el terreno que se dibuja, que baja en talud al
   cauce. La malla del relieve es de 6 m: las orillas suben en 6 m y lo que es más brusco (estribos, muro de la orilla) lo tapa la obra */
let SINP = false;   /* para leer el suelo sin las plataformas de los estribos */
function terreno(x, y, z, plat) {
  const q = loc(x, y), s = q[0], e = q[1]; if (s < -17 || s > 93 || e < -53 || e > 61) return z; let r = z;
  if (s > 25) { const w = sm((s - lerp(25.6, 27, sm((e + 5) / 10))) / 6) * (1 - sm((s - 78) / 14)) * (1 - sm((e - 46) / 14)) * (1 - sm((-40 - e) / 12)); if (w > 0) r = lerp(z, GN(s, e), w); }
  else if (s < 10.6) { const k = sm((-5 - e) / 3) * (1 - sm((-e - 30) / 6)), w = (1 - sm((s - lerp(3, 7.4, k)) / lerp(6, 3, k))) * sm((s + 16) / 8) * (1 - sm(((e < 0 ? -e - 16 : e) - 26) / 10)); if (w > 0) r = lerp(z, zD(s), w); }   /* k: río abajo, la orilla aguanta hasta el agua (ahí está la casa de la esquina) */
  if (plat && !SINP && ((s > 1 && s <= SF) || (s >= NF && s < 40))) { const B = bordes(s); if (e > B.ow - .1 && e < (s <= SF ? 7.2 : B.oe + .1)) r = zD(s); }
  return r;
}
/* El suelo fino: una malla de 1,5 m con el material del relieve en torno al puente, orientada con él. Debajo, el relieve de siempre
   (malla de 6 m, que no sabe de muros ni de taludes cortos) se rebaja hasta quedar por debajo de todo lo que haya a 9 m a la redonda */
const PS = 1.5, FS0 = -16, FS1 = 52.5, FE0 = -52, FE1 = 36.5;
const dom = (s, e) => clamp(1 - Math.max(-8 - s, s - 44, -44 - e, e - 28, 0) / 8, 0, 1);
const ANILLO = [[0, 0]]; for (const [r, m] of [[4.5, 8], [9, 12]]) for (let k = 0; k < m; k++) ANILLO.push([Math.cos(k / m * 6.2832) * r, Math.sin(k / m * 6.2832) * r]);
const CORTE = new Map();
function corte(x, y, z) {
  const fijo = x % 6 === 0 && y % 6 === 0, key = fijo ? x * 8192 + y : 0; if (fijo) { const v = CORTE.get(key); if (v !== undefined) return z + v; }
  const q = loc(x, y), wd = dom(q[0], q[1]), d = terreno(x, y, z, false); let r = d;
  if (wd > 0) { let m = d; for (const a of ANILLO) { const v = gz(x + a[0], y + a[1]); if (v < m) m = v; } r = lerp(d, m - .5, Math.min(1, wd * 4)); }
  if (fijo) CORTE.set(key, r - z); return r;
}
export function padSanJudas() {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [s, e] of [[-17, -53], [-17, 61], [93, -53], [93, 61]]) { const p = xy(s, e); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const pad = { x0, y0, x1, y1, top: (x, y, z) => terreno(x, y, z, true), cut: corte, calles: true };
  (W.pads = W.pads || []).push(pad); SJUD.pad = pad;
}

/* una planta puesta a mano (veg.js lee de W.forceTree el alto y la especie) */
const planta = (x, y, h, sp) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp, h }); SJUD.plantas++; };

/* ───────── antes de levantar la ciudad: fuera la losa y la pasarela genéricas; las calles de las dos puntas ceden su tramo ───────── */
export function prepSanJudas() {
  if (!W.cellPT || !W.ways) return;
  const nudo = (P, s, e) => { for (let k = 0; k < P.length / 2; k++) { const q = loc(P[k * 2], P[k * 2 + 1]); if (Math.hypot(q[0] - s, q[1] - e) < 2.6) return k; } return -1; }, hay = (P, s, e) => nudo(P, s, e) >= 0;
  const gancho = (P, k, f) => { const prev = P[k]; P[k] = (x, y) => !!(prev && prev(x, y)) || f(x, y); if (k === 'sinAnden') { const pv = P.sinAndenSeg; P.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || f(a, b) || f(c, d); } }, mueve = (P, k, s, e) => { const q = xy(s, e); P[k * 2] = q[0]; P[k * 2 + 1] = q[1]; };
  const n = SJUD.vias = { via: 0, pas: 0, fuera: 0, movidos: 0, calles: 0 };
  for (const P of W.ways) { if (P.length < 4 || P.rio) continue; const pte = !!(P.fl & 2);
    if (P.cls === 2) {
      if (pte && hay(P, 0, 0) && hay(P, 28.5, -.5)) { P.park = 1; n.via++; }
      else if (pte) continue;
      else if (hay(P, 28.5, -.5)) { gancho(P, 'sinAnden', (x, y) => loc(x, y)[0] < 41); gancho(P, 'sinCalzada', (x, y) => loc(x, y)[0] < 38.4); n.calles++; }       /* la calle de San Judas */
      else if (hay(P, 0, 0) && hay(P, -7.7, -1.8)) { gancho(P, 'sinAnden', (x, y) => { const q = loc(x, y); return q[0] > -2 || (q[0] > -15 && q[1] < 1); }); gancho(P, 'sinCalzada', (x, y) => loc(x, y)[0] > -2.4); n.calles++; }   /* la subida a la avenida */
      /* la calle de la orilla, al oriente del cruce: de este lado no tiene andén (la gruta y el dique llegan al borde) */
      else if (hay(P, 39.2, -.6) && hay(P, 38.6, 21.7)) { gancho(P, 'sinAnden', (x, y) => { const q = loc(x, y); return q[0] > 30 && q[0] < 46 && q[1] < 20.5; }); n.calles++; }
      else if (hay(P, -7.7, -1.8) && hay(P, -15.1, -49.8)) { gancho(P, 'sinAnden', (x, y) => loc(x, y)[1] > -13); n.calles++; }   /* la calle baja de la orilla sur: su boca en la subida */
      else if (hay(P, 39.2, -.6) && hay(P, 45.6, -48.7)) { gancho(P, 'sinAnden', (x, y) => loc(x, y)[1] > -10); n.calles++; }
    } else if (P.cls === 5) {
      if (pte && hay(P, 30.2, 2.6) && hay(P, 8.3, 3)) { P.park = 1; n.pas++; }
      else if (pte) continue;
      /* senderos del mapa que duplican los andenes del puente o cruzan su relleno */
      else if ((hay(P, 39.1, 3.6) && hay(P, 30.2, 2.6)) || (hay(P, 31.6, -5) && (hay(P, 32.4, 4.2) || hay(P, 31.5, -7.9)))) { P.park = 1; n.fuera++; }
      /* el sendero de la orilla, al oriente: arranca en la llegada de la pasarela y pasa por detrás de la gruta */
      else if (hay(P, 32.4, 4.2) && hay(P, 33.1, 13.8)) { mueve(P, nudo(P, 33.1, 13.8), 32.2, 13.5); mueve(P, nudo(P, 32.4, 4.2), 33, 7.5); n.movidos++; }
      /* el andén que subía a la avenida arrancaba en la pasarela y cruzaba la calzada en diagonal: empieza arriba, junto a la avenida */
      else if (hay(P, 8.3, 3) && hay(P, 4.7, 3.2) && hay(P, -24.6, -4.5)) { mueve(P, nudo(P, 4.7, 3.2), -23.6, -4.25); mueve(P, nudo(P, 8.3, 3), -22.6, -4); n.movidos++; } } }
  if (W.junc) for (const J of W.junc) for (const [s, e] of [[0, 0], [28.5, -.5], [39.2, -.6]]) { const q = loc(J.x, J.y); if (Math.hypot(q[0] - s, q[1] - e) < 4.5) J.sinAnden = true; }
  /* sin árboles del mapa sobre el puente, la pasarela, el muro de la orilla y el dique de la gruta */
  const R = (s0, e0, s1, e1) => [[s0, e0], [s1, e0], [s1, e1], [s0, e1]].map(p => xy(p[0], p[1])), m = new Mascara(SJUD.pad ? SJUD.pad.x0 : 3640, SJUD.pad ? SJUD.pad.y0 : 3900, SJUD.pad ? SJUD.pad.x1 : 3790, SJUD.pad ? SJUD.pad.y1 : 4050, 2);
  m.poli(R(-4, -6.8, 40.5, 8.8), 0); m.poli(R(22.5, -48, 34.5, -5), 0); m.poli(R(30.5, 8.8, 37.5, 18), 0); m.aplica();
  /* los guaduales de la orilla sur: a los dos lados del estribo y río abajo */
  for (const [s, e, h] of [[3.5, -7.6, 16], [.5, -9, 14], [5, -10.5, 17], [4.5, -30, 15], [5.5, -36, 16], [4, -42, 14], [5, -48, 15], [2.5, 10.5, 15], [-1, 12.8, 13], [4.5, 14.8, 14], [3, 18.5, 15], [.5, 22, 13], [4.5, 25, 14]]) { const p = xy(s, e); planta(p[0], p[1], h, 3); }
  if (MAPA.labels && !MAPA.labels.some(l => l[0] === 'Puente Los Alcázares–San Judas')) { const p = xy(17.5, 0); MAPA.labels.push(['Puente Los Alcázares–San Judas', p[0], p[1], 2]); }
  SJUD.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(1924), M = {}, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .88, metalness: 0, side: DS }, o));
  const grano = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'; c.fillRect(R() * w, R() * h, 2 + R() * 9, 2 + R() * 12); } };
  /* hormigón viejo (una vuelta son 4 m): tablas del encofrado y chorreras de verdín; el color lo pone cada paño */
  M.hor = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f2f1ec'; c.fillRect(0, 0, w, h); grano(c, w, h, 700, .03); c.fillStyle = 'rgba(40,40,30,.1)'; for (let j = 0; j < 8; j++) c.fillRect(0, j * 32 + 30, w, 1.3);
    for (let k = 0; k < 24; k++) { const l = 30 + R() * 130, g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(50,60,36,.3)'); g.addColorStop(1, 'rgba(50,60,36,0)'); c.save(); c.translate(R() * w, R() * h * .5); c.fillStyle = g; c.fillRect(0, 0, 3 + R() * 9, l); c.restore(); } })), vertexColors: true });
  /* calzada de hormigón (la vuelta: el ancho de la calzada por 6 m): juntas cada 3 m, rodadas y fisuras */
  M.via = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8f8d86'; c.fillRect(0, 0, w, h); grano(c, w, h, 1500, .035); c.fillStyle = 'rgba(30,30,28,.3)'; c.fillRect(0, 0, w, 2); c.fillRect(0, h / 2, w, 1.6);
    c.fillStyle = 'rgba(40,38,34,.1)'; c.fillRect(w * .18, 0, w * .17, h); c.fillRect(w * .65, 0, w * .17, h); c.strokeStyle = 'rgba(30,30,28,.3)'; c.lineWidth = 1;
    for (let k = 0; k < 5; k++) { c.beginPath(); let x = R() * w, y = R() * h; c.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (R() - .5) * 30; y += R() * 22; c.lineTo(x, y); } c.stroke(); } })), roughness: .93, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  /* pintura: postes, tubos, celosía y la gruta, cada pieza con su color */
  M.pin = std({ vertexColors: true, roughness: .62, metalness: .1 });
  /* andén tendido sobre el relieve en la llegada de la pasarela */
  M.piso = std({ map: rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#b1aea5'; c.fillRect(0, 0, w, h); grano(c, w, h, 120, .03); c.fillStyle = 'rgba(40,40,36,.25)'; c.fillRect(0, 0, w, 1.2); c.fillRect(0, 0, 1.2, h); })), roughness: .93, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  return M;
}

/* ───────── geometría ───────── */
const K = 4;   /* metros por vuelta del hormigón */
/* pieza recta de sección w × h entre dos puntos (largueros, tubos, barras de la celosía) */
function viga(B, a, b, w, h, col) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], lh = Math.hypot(dx, dy), l = Math.hypot(lh, dz) || 1, nx = lh < 1e-4 ? DV[0] : -dy / lh, ny = lh < 1e-4 ? DV[1] : dx / lh;
  const ux = -dz * ny / l, uy = dz * nx / l, uz = (dx * ny - dy * nx) / l, c = (p, sn, su) => [p[0] + nx * w / 2 * sn + ux * h / 2 * su, p[1] + ny * w / 2 * sn + uy * h / 2 * su, p[2] + uz * h / 2 * su];
  const a1 = c(a, -1, -1), a2 = c(a, 1, -1), a3 = c(a, 1, 1), a4 = c(a, -1, 1), b1 = c(b, -1, -1), b2 = c(b, 1, -1), b3 = c(b, 1, 1), b4 = c(b, -1, 1);
  B.quad(a1, b1, b2, a2, null, col); B.quad(a2, b2, b3, a3, null, col); B.quad(a3, b3, b4, a4, null, col); B.quad(a4, b4, b1, a1, null, col);
}
/* caja en el marco del puente. tapas: 0 ninguna, 1 la de arriba, 2 las dos */
function caj(B, s0, s1, e0, e1, z0, z1, col, tapas) {
  const uv = (a, b) => [0, 0, a / K, 0, a / K, b / K, 0, b / K], w = s1 - s0, d = e1 - e0, h = z1 - z0;
  B.quad(P3(s0, e1, z0), P3(s1, e1, z0), P3(s1, e1, z1), P3(s0, e1, z1), uv(w, h), col); B.quad(P3(s1, e0, z0), P3(s0, e0, z0), P3(s0, e0, z1), P3(s1, e0, z1), uv(w, h), col);
  B.quad(P3(s1, e1, z0), P3(s1, e0, z0), P3(s1, e0, z1), P3(s1, e1, z1), uv(d, h), col); B.quad(P3(s0, e0, z0), P3(s0, e1, z0), P3(s0, e1, z1), P3(s0, e0, z1), uv(d, h), col);
  if (tapas !== 0) B.quad(P3(s0, e1, z1), P3(s1, e1, z1), P3(s1, e0, z1), P3(s0, e0, z1), uv(w, d), col);
  if (tapas === 2) B.quad(P3(s0, e0, z0), P3(s1, e0, z0), P3(s1, e1, z0), P3(s0, e1, z0), uv(w, d), col);
}
/* paño vertical entre dos puntos del marco, con pie y coronación propios en cada uno */
function pano(B, s0, e0, s1, e1, zb0, zb1, zt0, zt1, col) { const l = Math.hypot(s1 - s0, e1 - e0); B.quad(P3(s0, e0, zb0), P3(s1, e1, zb1), P3(s1, e1, zt1), P3(s0, e0, zt0), [0, zb0 / K, l / K, zb1 / K, l / K, zt1 / K, 0, zt0 / K], col); }

export function buildSanJudas() {
  if (!SJUD.ready) return; const O = new Obra('sanjudas'), M = materiales();
  const Bh = O.buf(M.hor), Bv = O.buf(M.via, false), Bp = O.buf(M.pin);
  const HOR = C('#b7b3a8'), HOS = C('#8f8d82'), ACE = C('#c3c0b6'), SOF = C('#716f67'), CLA = C('#d3d0c6'), AMA = C('#c5a23c');
  const GRA = C('#7b2f2c'), AZU = C('#3d6fae'), AMP = C('#dfb228'), VER = C('#4a7d5a'), VEO = C('#3e6a4c'), PAS = C('#a3b4bb'), PLA = C('#7b7e80');
  const g2 = (s, e) => { const p = xy(s, e); return suelo(p[0], p[1]); };

  /* 0. el suelo fino, con el color y el material del relieve (la foto aérea sigue encima) */
  let fino = null;
  if (TERR.mat) { const ni = Math.round((FS1 - FS0) / PS) + 1, nj = Math.round((FE1 - FE0) / PS) + 1, nv = ni * nj, pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), wd = new Float32Array(nv), idx = [], c3 = [0, 0, 0], Z = q => pos[q * 3 + 1];
    const GRAVA = [lin(.47), lin(.46), lin(.43)], lecho = new Float32Array(nj);
    SINP = true; for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const q = j * ni + i, s = FS0 + i * PS, e = FE0 + j * PS, p = xy(s, e); wd[q] = dom(s, e); pos[q * 3] = p[0]; pos[q * 3 + 1] = gz(p[0], p[1]); pos[q * 3 + 2] = -p[1]; } SINP = false;
    for (let j = 0; j < nj; j++) { let m = 1e9; for (let i = 0; i < ni; i++) { const sq = FS0 + i * PS; if (sq > 9 && sq < 24 && Z(j * ni + i) < m) m = Z(j * ni + i); } lecho[j] = m; }
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const q = j * ni + i, ds = (Z(j * ni + Math.min(ni - 1, i + 1)) - Z(j * ni + Math.max(0, i - 1))) / (2 * PS), de = (Z(Math.min(nj - 1, j + 1) * ni + i) - Z(Math.max(0, j - 1) * ni + i)) / (2 * PS);
      groundColor(pos[q * 3], -pos[q * 3 + 2], Z(q), Math.min(Math.hypot(ds, de), .8), c3);
      /* el pie de las orillas, de grava y bolos como el lecho; más arriba, el pasto del relieve */
      const sq = FS0 + i * PS, t = sq > 2 && sq < 34 ? 1 - sm((Z(q) - lecho[j] - .9) / 1.6) : 0; for (let c = 0; c < 3; c++) col[q * 3 + c] = lerp(lin(c3[c]), GRAVA[c], t); }
    for (let j = 0; j < nj - 1; j++) for (let i = 0; i < ni - 1; i++) { const k = j * ni + i, k1 = k + 1, kn = k + ni, kd = kn + 1; if (!(wd[k] > 0 || wd[k1] > 0 || wd[kn] > 0 || wd[kd] > 0)) continue;
      if (Math.abs(Z(k) - Z(kd)) <= Math.abs(Z(k1) - Z(kn))) idx.push(k, kn, kd, k, kd, k1); else idx.push(k, kn, k1, k1, kn, kd); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ge.setAttribute('color', new THREE.BufferAttribute(col, 3)); ge.setIndex(idx); ge.computeVertexNormals(); ge.computeBoundingSphere();
    fino = new THREE.Mesh(ge, TERR.mat); fino.receiveShadow = true; fino.matrixAutoUpdate = false; fino.renderOrder = -8; fino.userData.keep = true; fino.name = 'suelo'; SJUD.celdas = idx.length / 6; }

  /* 1. calzada, andenes y bordillos, de la subida del sur a la bajada del norte */
  const ST = [-2, -1, 0, 1.5, 3, 5, SF, 10, 12.5, 15, 17.5, 20, 22.5, 25, NF, 29, 31, 32, 33, 34, 35, 36, 37, 38], X = ST.map(s => Object.assign({ s, z: zD(s) }, bordes(s)));
  for (let k = 0; k < X.length - 1; k++) { const a = X[k], b = X[k + 1], za = a.z + .13, zb = b.z + .13, ha = a.z + .31, hb = b.z + .31;
    Bv.quad(P3(a.s, a.ce, za), P3(b.s, b.ce, zb), P3(b.s, b.cw, zb), P3(a.s, a.cw, za), [1, a.s / 6, 1, b.s / 6, 0, b.s / 6, 0, a.s / 6]);
    for (const [i, o] of [['cw', 'ow'], ['ce', 'oe']]) {
      Bh.quad(P3(a.s, a[i], ha), P3(b.s, b[i], hb), P3(b.s, b[o], hb), P3(a.s, a[o], ha), [a[i] / K, a.s / K, b[i] / K, b.s / K, b[o] / K, b.s / K, a[o] / K, a.s / K], ACE);
      pano(Bh, a.s, a[i], b.s, b[i], za - .1, zb - .1, ha, hb, ACE);
      /* canto: en el vano, el del tablero con su franja amarilla; sobre los estribos y la bajada, el muro hasta el suelo */
      if (a.s >= SF && b.s <= NF) { pano(Bp, a.s, a[o], b.s, b[o], ha - .2, hb - .2, ha, hb, AMA); pano(Bh, a.s, a[o], b.s, b[o], a.z - .3, b.z - .3, ha - .2, hb - .2, HOR); }
      else if (a.s >= 1 && !(i === 'ce' && b.s <= SF)) pano(Bh, a.s, a[o], b.s, b[o], ZB, ZB, ha, hb, a.s >= NF && i === 'cw' ? HOS : HOR);
      else if (b.s <= 1) pano(Bh, a.s, a[o], b.s, b[o], ha - .7, hb - .7, ha, hb, HOR); } }
  /* estribo sur: cara, costado de occidente y el ala de oriente, que lleva también la pasarela */
  { const zs = zD(SF), zt = zF(SF) - .16; pano(Bh, SF, EW, SF, 7.2, ZB, ZB, zs - .3, zs - .3, HOR); pano(Bh, SF, EE, SF, 7.2, zs - .3, zs - .3, zt, zt, HOR); pano(Bh, 1, 7.2, SF, 7.2, ZB, ZB, zt, zt, HOR);
    Bh.quad(P3(1, EE, zt), P3(SF, EE, zt), P3(SF, 7.2, zt), P3(1, 7.2, zt), [0, 0, 1.6, 0, 1.6, .7, 0, .7], ACE); pano(Bh, 1, EE, SF, EE, zt, zt, zD(1) + .31, zs + .31, ACE); }
  /* estribo norte: la cara; sus costados son los muros de la bajada, ya puestos */
  { const zn = zD(NF); pano(Bh, NF, EW, NF, EE, ZB, ZB, zn - .3, zn - .3, HOR); }

  /* 2. bajo el tablero: losa, las vigas acarteladas (la de occidente queda a la vista, oscura) y la recta y clara del costado de oriente */
  const SV = [SF, 9.5, 11.5, 13.5, 15.5, 17.5, 19.5, 21.5, 23.5, 25.5, NF], canto = s => .75 + 1 * ((s - 17.5) / 10) ** 2;
  for (let k = 0; k < SV.length - 1; k++) { const s0 = SV[k], s1 = SV[k + 1], z0 = zD(s0) - .3, z1 = zD(s1) - .3;
    Bh.quad(P3(s0, EW, z0), P3(s1, EW, z1), P3(s1, EE, z1), P3(s0, EE, z0), [0, s0 / K, 0, s1 / K, 2.2, s1 / K, 2.2, s0 / K], SOF);
    for (const ec of [EW + .42, -1.35, 1.35]) { const b0 = z0 - canto(s0), b1 = z1 - canto(s1); for (const sg of [-1, 1]) pano(Bh, s0, ec + .27 * sg, s1, ec + .27 * sg, b0, b1, z0, z1, HOS); Bh.quad(P3(s0, ec - .27, b0), P3(s1, ec - .27, b1), P3(s1, ec + .27, b1), P3(s0, ec + .27, b0), null, SOF); }
    { const ec = EE - .3; for (const sg of [-1, 1]) pano(Bh, s0, ec + .2 * sg, s1, ec + .2 * sg, z0 - .85, z1 - .85, z0, z1, CLA); Bh.quad(P3(s0, ec - .2, z0 - .85), P3(s1, ec - .2, z1 - .85), P3(s1, ec + .2, z1 - .85), P3(s0, ec + .2, z0 - .85), null, SOF); } }
  for (const s of [12.5, 17.5, 22.5]) caj(Bh, s - .15, s + .15, EW + .5, EE - .5, zD(s) - .95, zD(s) - .3, HOS, 0);   /* riostras */

  /* 3. barandas: postes de hormigón con remate en punta cada 2,4 m y dos tubos. Granate en la mitad de Pereira; azul y amarillo en la de Dosquebradas */
  const baranda = (lado, s0, s1) => { const n = Math.round((s1 - s0) / 2.45), eb = s => { const B = bordes(s); return lado < 0 ? B.ow + .2 : B.oe - .2; }, color = (s, k) => s < 17.5 ? GRA : ((k >> 1) & 1) ? AMP : AZU;
    for (let k = 0; k <= n; k++) { const s = lerp(s0, s1, k / n), e = eb(s), z = zD(s) + .31, col = color(s, k); caj(Bp, s - .1, s + .1, e - .1, e + .1, z, z + 1.02, col, 0);
      const t = P3(s, e, z + 1.16), q = [P3(s - .1, e - .1, z + 1.02), P3(s + .1, e - .1, z + 1.02), P3(s + .1, e + .1, z + 1.02), P3(s - .1, e + .1, z + 1.02)]; for (let i = 0; i < 4; i++) Bp.tri(q[i], q[(i + 1) % 4], t, null, col);
      if (k < n) { const s2 = lerp(s0, s1, (k + 1) / n), e2 = eb(s2), z2 = zD(s2) + .31; for (const hr of [.5, .9]) viga(Bp, P3(s, e, z + hr), P3(s2, e2, z2 + hr), .07, .07, col); } } };
  baranda(-1, 5, 37); baranda(1, 4, 30.5);

  /* 4. la pasarela: dos celosías de acero verde con montantes y diagonales alternas, pasamanos, piso de chapa y su apoyo en la orilla norte */
  { const N = 14, L = (SP1 - SP0) / N, S = k => SP0 + k * L;
    for (const sg of [-1, 1]) { const e = EF + HF * sg;
      for (let k = 0; k <= N; k++) { const s = S(k), z = zF(s); viga(Bp, P3(s, e, z), P3(s, e, z + HC), .06, .06, VER);
        if (k === N) break; const s2 = S(k + 1), z2 = zF(s2);
        viga(Bp, P3(s, e, z + HC), P3(s2, e, z2 + HC), .09, .11, VER); viga(Bp, P3(s, e, z), P3(s2, e, z2), .1, .14, VEO);
        if (k & 1) viga(Bp, P3(s, e, z + HC), P3(s2, e, z2), .055, .055, VER); else viga(Bp, P3(s, e, z), P3(s2, e, z2 + HC), .055, .055, VER);
        viga(Bp, P3(s, e - .05 * sg, z + 1.05), P3(s2, e - .05 * sg, z2 + 1.05), .05, .05, PAS); viga(Bp, P3(s, e - .05 * sg, z + .55), P3(s2, e - .05 * sg, z2 + .55), .04, .04, PAS); } }
    for (let k = 0; k < N; k++) { const s = S(k), s2 = S(k + 1), z = zF(s) + .07, z2 = zF(s2) + .07; Bp.quad(P3(s, EF - HF + .05, z), P3(s2, EF - HF + .05, z2), P3(s2, EF + HF - .05, z2), P3(s, EF + HF - .05, z), null, PLA); viga(Bp, P3(s, EF - HF, z - .1), P3(s, EF + HF, z - .1), .08, .1, VEO); }
    caj(Bh, NF - .25, NF + .25, EF - .85, EF + .85, ZB, zF(NF) - .1, HOR, 1);                       /* pila en la orilla norte */
    caj(Bh, SP1 - .5, SP1 + .1, EF - .85, EF + .85, ZB, zF(SP1) - .08, HOR, 1);                     /* apoyo del extremo norte, en el dique */
    /* las dos llegadas: al sur, del andén de la subida; al norte, el descanso del dique y la bajada a la esquina */
    O.losa([[-3.4, 3.4], [-.3, 4.75], [1, 4.75], [1, 7], [-3.4, 7]].map(q => xy(q[0], q[1])), [], .07, M.piso, 1.5, null, 1.5);
    O.losa([[SP1 - .1, 5.05], [37.8, 4.75], [37.8, 6.1], [35.3, 7.5], [SP1 - .1, 7.5]].map(q => xy(q[0], q[1])), [], .06, M.piso, 1.5, null, 1.2); }

  /* 5. el muro inclinado de la orilla norte, río abajo: del agua al paseo de coronación, con su murete. La cara del muro va por delante
     del talud del relieve, y el paseo tapa la franja donde la malla de 6 m aún sube */
  { const E = [-13.5, -19, -24.5, -30, -35.5, -41, -46.5], S0 = 23.6, S1 = 28.6, S2 = 31.9, q = E.map(e => ({ e, zb: g2(19, e) - .6, zt: g2(34.8, e) + .12 }));
    for (let k = 0; k < q.length - 1; k++) { const a = q[k], b = q[k + 1], la = Math.hypot(S1 - S0, a.zt - a.zb) / K;
      Bh.quad(P3(S0, a.e, a.zb), P3(S0, b.e, b.zb), P3(S1, b.e, b.zt), P3(S1, a.e, a.zt), [a.e / K, 0, b.e / K, 0, b.e / K, la, a.e / K, la], HOS);
      Bh.quad(P3(S1, a.e, a.zt), P3(S1, b.e, b.zt), P3(S2, b.e, b.zt), P3(S2, a.e, a.zt), [a.e / K, 0, b.e / K, 0, b.e / K, .8, a.e / K, .8], ACE);
      pano(Bh, S2, a.e, S2, b.e, a.zt - .9, b.zt - .9, a.zt, b.zt, HOR);
      for (const sm2 of [S1 + .05, S1 + .3]) pano(Bh, sm2, a.e, sm2, b.e, a.zt, b.zt, a.zt + .45, b.zt + .45, HOR);
      Bh.quad(P3(S1 + .05, a.e, a.zt + .45), P3(S1 + .05, b.e, b.zt + .45), P3(S1 + .3, b.e, b.zt + .45), P3(S1 + .3, a.e, a.zt + .45), null, HOR); }
    for (const z of [q[0], q[q.length - 1]]) { Bh.tri(P3(S0, z.e, z.zb), P3(S1, z.e, z.zt), P3(S1, z.e, z.zb), null, HOS); pano(Bh, S1, z.e, S2, z.e, z.zb, z.zb, z.zt, z.zt, HOS); pano(Bh, S1 + .05, z.e, S1 + .3, z.e, z.zt, z.zt, z.zt + .45, z.zt + .45, HOR); } }

  /* 6. la gruta del dique, de cara a la calle: zócalo de baldosa, nicho verde con reja, cubierta de teja en arco, la cruz blanca y las gradas rojas */
  { const s0 = 33.6, s1 = 34.8, e0 = 14.2, e1 = 15.4, ec = 14.8, zg = g2(34.1, ec) + .04, VG = C('#3f9150'), BAS = C('#8a5c3e'), TEJ = C('#a8463a'), NEG = C('#1c1f20'), BLC = C('#ecebe6'), ESC = C('#b4513d'), REJ = C('#55595c');
    caj(Bp, s0 - .15, s1 + .15, e0 - .15, e1 + .15, zg - 1.2, zg + .4, BAS, 1); caj(Bp, s0, s1, e0, e1, zg + .4, zg + 1.35, VG, 0);
    Bp.quad(P3(s1 + .01, e0 + .15, zg + .5), P3(s1 + .01, e1 - .15, zg + .5), P3(s1 + .01, e1 - .15, zg + 1.3), P3(s1 + .01, e0 + .15, zg + 1.3), null, NEG);
    for (let k = 0; k < 5; k++) viga(Bp, P3(s1 + .04, e0 + .24 + k * .18, zg + .5), P3(s1 + .04, e0 + .24 + k * .18, zg + 1.3), .025, .025, REJ);
    const NA = 6, arco = k => { const a = Math.PI * k / NA; return [ec - Math.cos(a) * .72, zg + 1.33 + Math.sin(a) * .5]; };
    for (let k = 0; k < NA; k++) { const a = arco(k), b = arco(k + 1); Bp.quad(P3(s0 - .1, a[0], a[1]), P3(s0 - .1, b[0], b[1]), P3(s1 + .3, b[0], b[1]), P3(s1 + .3, a[0], a[1]), null, TEJ);
      for (const sf of [s0, s1]) Bp.tri(P3(sf, a[0], a[1]), P3(sf, b[0], b[1]), P3(sf, ec, zg + 1.33), null, VG); }
    viga(Bp, P3(33.1, 13.4, zg - .8), P3(33.1, 13.4, zg + 3.4), .13, .13, BLC); viga(Bp, P3(33.1, 12.6, zg + 2.65), P3(33.1, 14.2, zg + 2.65), .13, .13, BLC);
    /* las gradas siguen el talud del dique (que baja recto de 34,9 a 36,2): cada huella, a la cota del talud en su borde alto; a los lados, sus zancas */
    const NG = 6, sA = s1 + .15, sB = 36.2, zc = g2(sB + .05, ec), h = Math.max(.06, (zg - zc) / NG), run = (sB - sA) / NG;
    for (let k = 0; k < NG; k++) { const a = sA + run * k, zt = zg - h * k + .02; caj(Bp, a, a + run + .01, ec - .5, ec + .5, zt - .9, zt, ESC, 1); }
    for (const sg of [-1, 1]) viga(Bp, P3(sA, ec + .57 * sg, zg + .05), P3(sB + .1, ec + .57 * sg, zc + .1), .12, .34, ESC);
    /* las dos bancas de hormigón del descanso */
    for (const e of [8.9, 11.3]) { const z = g2(34.3, e); caj(Bh, 34.08, 34.52, e - .8, e + .8, z + .38, z + .5, ACE, 2); for (const d of [-.6, .6]) caj(Bh, 34.12, 34.48, e + d - .07, e + d + .07, z - .3, z + .38, HOR, 0); } }

  /* 7. el rancho de la esquina noroccidental, asomado al río por debajo de la baranda: ladrillo y lata, techo de zinc a un agua */
  { const s0 = 29.4, s1 = 33.2, e0 = -12.2, e1 = -6.8, zs = g2(32.9, -9.5) + .06, LAD = C('#a8674e'), LAT = C('#8e9290'), ZIN = C('#a3a6a6'), PUE = C('#4f5d52'), r = s => zs + 2.05 + .55 * (s - s0 + .4) / (s1 - s0 + .8);
    caj(Bh, s0 - .12, s1 + .12, e0 - .12, e1 + .12, ZB, zs, HOS, 1); caj(Bp, s0, s1, e0, e1, zs, zs + 2.05, LAD, 0);
    Bp.quad(P3(s0 - .4, e1 + .4, r(s0 - .4)), P3(s1 + .4, e1 + .4, r(s1 + .4)), P3(s1 + .4, e0 - .4, r(s1 + .4)), P3(s0 - .4, e0 - .4, r(s0 - .4)), null, ZIN);
    pano(Bp, s1, e0, s1, e1, zs + 2.05, zs + 2.05, r(s1), r(s1), LAT); for (const e of [e0, e1]) Bp.tri(P3(s0, e, zs + 2.05), P3(s1, e, zs + 2.05), P3(s1, e, r(s1)), null, LAT);
    Bp.quad(P3(s1 + .02, -10.1, zs), P3(s1 + .02, -9.2, zs), P3(s1 + .02, -9.2, zs + 1.9), P3(s1 + .02, -10.1, zs + 1.9), null, PUE);
    Bp.quad(P3(s1 + .02, -8.4, zs + 1), P3(s1 + .02, -7.5, zs + 1), P3(s1 + .02, -7.5, zs + 1.7), P3(s1 + .02, -8.4, zs + 1.7), null, C('#2b3238'));
    pano(Bp, s0 + .8, e1 + .02, s0 + 2.6, e1 + .02, zs + .2, zs + .2, zs + 1.9, zs + 1.9, LAT); }

  /* 8. el poste con los colores de la bandera, entre la baranda y la pasarela, con su luminaria */
  { const p = xy(32.2, 4.92), zg = suelo(p[0], p[1]), zr = zD(32.2), zt = zr + 8; cyl(O.parts, p, zg - .3, .16, .12, zt + .3 - zg, O.M.hormigon, 8);
    const banda = (z0, z1, col) => { for (let k = 0; k < 8; k++) { const a0 = k / 8 * 6.2832, a1 = (k + 1) / 8 * 6.2832, r = .168; Bp.quad([p[0] + Math.cos(a0) * r, p[1] + Math.sin(a0) * r, z0], [p[0] + Math.cos(a1) * r, p[1] + Math.sin(a1) * r, z0], [p[0] + Math.cos(a1) * r, p[1] + Math.sin(a1) * r, z1], [p[0] + Math.cos(a0) * r, p[1] + Math.sin(a0) * r, z1], null, col); } };
    banda(zr + .3, zr + 1.5, AMP); banda(zr + 1.5, zr + 2.1, AZU); banda(zr + 2.1, zr + 2.7, C('#b8322c'));
    viga(Bp, [p[0], p[1], zt - .25], [p[0] - DV[0] * 1.6, p[1] - DV[1] * 1.6, zt], .06, .06, C('#8a8e90'));
    const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), O.M.luz); m.scale.set(1.5, .5, 1); m.position.set(p[0] - DV[0] * 1.7, zt - .08, -(p[1] - DV[1] * 1.7)); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); }

  const g = O.fin(), raiz = new THREE.Group(); raiz.add(g); if (fino) raiz.add(fino); G.scene.add(raiz); SJUD.group = raiz; SJUD.tri = O.tri + (SJUD.celdas || 0) * 2; SJUD.pt = xy; SJUD.loc = loc; SJUD.zD = zD;
}
