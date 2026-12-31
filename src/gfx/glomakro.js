/* Glorieta de Makro (Dosquebradas): donde la avenida del Ferrocarril se cruza con la calle 9 (al occidente) y la calle 15 (al oriente).

   De dónde sale cada cosa (coordenadas del mapa, en metros):
   · foto aérea de Esri: el centro y el radio de la isla y del anillo, los bordes de las siete calzadas que llegan, las cebras, los resaltos de
     concreto, los separadores, el monumento (planta y sombra), los dos arcos claros del separador norte, el seto de la bodega y las cubiertas;
   · OpenStreetMap: el nombre, los sentidos y las calles que siguen más allá de lo que se rehace aquí;
   · IGAC 1:1.000: las cotas del suelo (glomakrodata.js, que escribe tools/glomakro.py). La malla del juego traía ahí una cañada de 4 a 9 m
     de hondo que no existe: la loma baja pareja de 37 m al suroccidente a 28 m al nororiente (sobre 1.400).
   A ojo, porque no se pudo ver a pie de calle: el alzado del monumento, las fachadas, los postes, las señales y la altura de las casas.

   La vía del tren, que es lo único inventado, cruzaba el anillo a ras de suelo con dos pasos a nivel. Ahora pasa por debajo, en cajón
   (`variantes` en track.js), y sale por el separador norte entre los dos muros de su foso (foso.js).
   Las calles del mapa se corren a su sitio (`encaja`) y se dejan de dibujar aquí, pero siguen en la red: el tráfico da la vuelta por el anillo. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META } from '../world.js';
import { G } from './scene.js';
import { T } from '../track.js';
import { TRK } from './trackgfx.js';
import { tex, findBld } from './landmarks.js';
import { drape, box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, hash, dentro, dlinea, bbox, caja, suelo } from './bloques.js';
import { auto, Lienzo, PALO } from './coomnes.js';
import { arbol } from './arboles.js';
import { sm, rep, tinte, ruido, kit } from './plazasol.js';
import { GMD as D } from './glomakrodata.js';

export const GMAK = { ready: false, tri: 0, vias: 0, movidas: 0, ocultos: 0, carros: 0, arboles: 0, pad: null };

/* ───────── medidas ───────── */
const C = [3885.05, 4665.8], RI = 20.2, RO = 30, RM = 25.3;   /* centro, radio de la isla, borde de fuera y eje del anillo */
const pol = (r, g) => [C[0] + Math.cos(g * Math.PI / 180) * r, C[1] + Math.sin(g * Math.PI / 180) * r];
const arco = (r, a, b, paso) => { const n = Math.max(1, Math.round(Math.abs(b - a) / (paso || 4))), Q = []; for (let k = 0; k <= n; k++) Q.push(pol(r, lerp(a, b, k / n))); return Q; };
/* bordes de calzada entre una bocacalle y la siguiente, girando en contra del reloj: la calzada queda a la izquierda. El primero y el último
   punto de cada uno están en el corte donde sigue la calle del mapa */
const B_NE = [[3921.2, 4649.1], [3917.6, 4651], [3915.6, 4655], [3915, 4662], [3915.6, 4671], [3918.2, 4679.5], [3920.6, 4685.5], [3927.4, 4708.8], [3936.6, 4729.6], [3940.8, 4736.5]];
const B_N = [[3934.8, 4740.5], [3930, 4733.2], [3920.4, 4711.5], [3912.9, 4685.8], [3911.6, 4682.9], ...arco(RO, 33, 65), [3897.2, 4694.6], [3897.4, 4699.5], [3898.4, 4705], [3902.9, 4720], [3910.5, 4735], [3912.6, 4738.4]];
const B_NO = [[3906.4, 4741.6], [3903, 4735], [3896, 4720.4], [3890.6, 4708], [3888.3, 4703], [3884.5, 4699], [3879.5, 4696.2], [3873.5, 4694.6], [3868.5, 4695], [3862, 4698.2], [3845, 4709], [3817.9, 4726.3]];
const B_O = [[3811, 4716.2], [3820, 4710], [3838, 4697.6], [3847, 4691], [3852.3, 4684], [3854.8, 4676], [3855, 4668], [3853.2, 4661], [3848, 4654.2], [3839, 4647.6], [3828, 4642], [3819, 4638.4], [3811.9, 4635.4]];
const B_SO = [[3814.1, 4628.6], [3821, 4630.6], [3831, 4633.8], [3841, 4638.6], [3849, 4644], [3854.6, 4648.9], [3857.2, 4649.8], [3860, 4648.4], [3864.5, 4642.8], [3869, 4637], [3870.4, 4632], [3870.5, 4615], [3869.3, 4600], [3868.5, 4595]];
const B_S = [[3875.4, 4595], [3876.2, 4600], [3877.3, 4615], [3878, 4632], ...arco(RO, -101.5, -62), [3898.7, 4635], [3897.9, 4630], [3896.6, 4615], [3895.4, 4600], [3894.6, 4595]];
const B_SE = [[3901.6, 4595], [3902.4, 4600], [3903.6, 4615], [3905.2, 4630], [3906, 4636], [3908, 4640], [3911, 4641.8], [3915, 4642.4], [3918.8, 4643.5]];
const BORDES = [B_NE, B_N, B_NO, B_O, B_SO, B_S, B_SE], PISO = [].concat(...BORDES), BP = bbox(PISO, 6), ISLA = arco(RI, 0, 355, 5);
const BC9 = [[3822, 4650], [3834, 4662], [3837, 4676], [3826, 4696]];   /* fondo del prado que queda entre las dos calzadas de la calle 9 */
const SETO = [[3956, 4642.6], [3937, 4649], [3920.6, 4655], [3918.6, 4659], [3920.3, 4672], [3924.4, 4686], [3932, 4706], [3940.6, 4725], [3947, 4737.5]];
/* eje de cada calle desde el anillo (o desde donde empieza a correrse) hasta el punto del mapa en que sigue como estaba */
const EJES = [
  [[3886, 4695], [[3893.5, 4706], [3899.3, 4720], [3906.8, 4735], [3909, 4740]]],
  [[3908, 4665], [[3911.6, 4672], [3916.6, 4684.5], [3924, 4710], [3933.4, 4731.3], [3938.5, 4739.5], [3944, 4747]]],
  [[3863, 4686], [[3856.5, 4689.6], [3843, 4698.4], [3820, 4714], [3806, 4724.5]]],
  [[3869, 4691], [[3863.5, 4693.8], [3857, 4697.6], [3841, 4707]]],
  [[3841, 4709], [[3834, 4711.6], [3819, 4721.3], [3805, 4732], [3790, 4744]]],
  [[3856, 4667], [[3856.6, 4657], [3851.3, 4649.6], [3840, 4642.4], [3829, 4637.8], [3820, 4634]]],
  [[3872, 4645], [[3874.3, 4633], [3873.9, 4615], [3872.8, 4600], [3870, 4585]]],
  [[3901, 4650], [[3902.4, 4640], [3901.6, 4630], [3900, 4615], [3898.9, 4600], [3897, 4588]]],
  [[3905, 4654], [[3911, 4649.6], [3916, 4648]]]];

/* ───────── el suelo ───────── */
const b3 = t => { const a = 1 - t, u = t * t, v = u * t; return [a * a * a / 6, (3 * v - 6 * u + 4) / 6, (-3 * v + 3 * u + 3 * t + 1) / 6, v / 6]; };
function cota(x, y) {   /* curva suave por la malla de 10 m */
  const u = clamp((x - D.x0) / D.d, 0, D.nx - 1.001), v = clamp((y - D.y0) / D.d, 0, D.ny - 1.001), i = u | 0, j = v | 0, a = b3(u - i), b = b3(v - j); let z = 0;
  for (let q = 0; q < 4; q++) { const r = clamp(j + q - 1, 0, D.ny - 1) * D.nx; for (let p = 0; p < 4; p++) z += a[p] * b[q] * D.z[r + clamp(i + p - 1, 0, D.nx - 1)]; }
  return 1400 + z / 100;
}
/* cuánto mandan esas cotas: todo en la glorieta y la loma, nada donde ya las traen el Makro, FedEx o el relieve de siempre */
function peso(x, y) { const t = sm((y - 4675) / 35); return sm((y - 4495) / 65) * (1 - sm((y - 4770) / 45)) * sm((x - 3690) / 45) * (1 - sm((x - lerp(3910, 3935, t)) / lerp(22, 33, t))); }
const alza = (x, y, z) => { const w = peso(x, y); return w > 0 ? z + (cota(x, y) - z) * w : z; };
export function padGloMakro() { const p = { x0: 3690, y0: 4495, x1: 3968, y1: 4815, top: alza, cut: alza, calles: true }; (W.pads = W.pads || []).push(p); GMAK.pad = p; }

/* ───────── antes de levantar la ciudad ───────── */
/* lo que tiende este módulo, con m metros de más */
const enObra = (x, y, m) => { m = m || 0; if (x < BP[0] || x > BP[2] || y < BP[1] || y > BP[3]) return false; const d = dentro(x, y, PISO); return m === 0 ? d : m > 0 ? d || dlinea(x, y, PISO, true) < m : d && dlinea(x, y, PISO, true) > -m; };
/* corre las calles del mapa a su sitio de verdad: el anillo, a su círculo (el del mapa va 4 m corrido), y cada brazo, al eje que se ve en la foto */
function encaja() {
  const OX = 3882.5, OY = 4669, nudo = new Map(), pon = (P, k, q) => { P[k * 2] = q[0]; P[k * 2 + 1] = q[1]; if (P.nid && P.nid[k] >= 0) nudo.set(P.nid[k], q); };
  const rad = (x, y) => { const l = Math.hypot(x - OX, y - OY) || 1; return [C[0] + (x - OX) / l * RM, C[1] + (y - OY) / l * RM]; };
  const L = W.ways.filter(P => P.cls <= 2 && !P.rio && P.length >= 4 && P.some((v, i) => !(i & 1) && Math.hypot(v - C[0], P[i + 1] - C[1]) < 130)), es = (P, k, p) => Math.hypot(P[k * 2] - p[0], P[k * 2 + 1] - p[1]) < 1.6, V = [];
  for (const [p0, E] of EJES) for (const P of L) { const n = P.length / 2, fin = E[E.length - 1], q = [p0].concat(E);
    for (const r of [0, 1]) { const at = k => (r ? n - 1 - k : k); if (!es(P, at(0), p0)) continue; let j = -1, bd = 7; for (let k = 1; k < n; k++) { const d = Math.hypot(P[at(k) * 2] - fin[0], P[at(k) * 2 + 1] - fin[1]); if (d < bd) { bd = d; j = k; } } if (j > 0) V.push({ P, at, j, E, p0, q }); } }
  /* 1. el anillo */
  for (const P of L) { const n = P.length / 2; let a = true; for (let k = 0; k < n && a; k++) { const d = Math.hypot(P[k * 2] - OX, P[k * 2 + 1] - OY); if (d < 21 || d > 31) a = false; } if (!a || V.some(v => v.P === P)) continue; for (let k = 0; k < n; k++) pon(P, k, rad(P[k * 2], P[k * 2 + 1])); P.anillo = C; GMAK.movidas++; }
  /* 2. los brazos, repartiendo sus puntos por el eje nuevo */
  for (const v of V) { const { P, at, j, E } = v, k0 = at(0), id = P.nid ? P.nid[k0] : -1, o = nudo.get(id) || (v.p0[0] === 3841 ? E0 : rad(P[k0 * 2], P[k0 * 2 + 1])), Q = [o].concat(E), S = [0], s = [0];
    for (let k = 1; k < Q.length; k++) S.push(S[k - 1] + Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1])); for (let k = 1; k <= j; k++) s.push(s[k - 1] + Math.hypot(P[at(k) * 2] - P[at(k - 1) * 2], P[at(k) * 2 + 1] - P[at(k - 1) * 2 + 1]));
    const LQ = S[S.length - 1]; for (let k = 0; k <= j; k++) { const d = s[k] / s[j] * LQ; let i = 1; while (i < Q.length - 1 && S[i] < d) i++; const t = (d - S[i - 1]) / (S[i] - S[i - 1]); pon(P, at(k), [lerp(Q[i - 1][0], Q[i][0], t), lerp(Q[i - 1][1], Q[i][1], t)]); } GMAK.movidas++; }
  for (const P of W.ways) if (P.nid) for (let k = 0; k < P.nid.length; k++) { const q = P.nid[k] >= 0 && nudo.get(P.nid[k]); if (q) { P[k * 2] = q[0]; P[k * 2 + 1] = q[1]; } }
  if (W.junc) for (const J of W.junc) { const q = nudo.get(J.nid); if (q) { J.x = q[0]; J.y = q[1]; } }
}
const E0 = [3841, 4707];
/* tierra pisada frente a la bodega blanca */
const PATIO = B_NO.slice(0, -1).concat([[3843, 4714], [3848, 4720.5], [3868, 4707.6], [3884, 4730], [3897, 4744]]);
/* construcciones del mapa que se rehacen (centro) */
const CASAS = [[3860.1, 4637.4], [3863, 4616.6], [3859.6, 4604.4], [3861.6, 4597], [3859.8, 4716.8], [3865, 4724.6], [3869.4, 4731.4], [3873.4, 4737.3], [3850.4, 4733.5]];
export function prepGloMakro() {
  if (!GMAK.pad || !W.ways || !W.cellPT) return; encaja();
  const cerca = (x, y) => Math.abs(x - C[0]) < 140 && Math.abs(y - C[1]) < 140, gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => !!(pv && pv(x, y)) || f(x, y); };
  for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || Q.cls === 3 || Q.cls === 4) continue; let den = 0; for (let k = 0; k < n; k++) if (enObra(Q[k * 2], Q[k * 2 + 1], 1)) den++; if (!den) continue; GMAK.vias++; if (Q.lift) for (let k = 0; k < n; k++) if (cerca(Q[k * 2], Q[k * 2 + 1])) Q.lift[k] = 0;
    for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k, (x, y) => enObra(x, y, 9)); gancho(Q, 'sinCalzada', (x, y) => enObra(x, y, .3) || (Q.cls >= 5 && dentro(x, y, PATIO))); { const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || enObra(a, b, 9) || enObra(c, d, 9); } }
  if (W.junc) for (const J of W.junc) if (enObra(J.x, J.y, 9)) J.sinAnden = true; if (W.junc) for (const J of W.junc) if (enObra(J.x, J.y, 1)) { J.sinAnden = true; J.plano = true; J.r = .1; J.lift = -10; }
  { const pv = W.sinSenal; W.sinSenal = (x, y) => !!(pv && pv(x, y)) || enObra(x, y, 3); }
  { const pv = W.sinZona; W.sinZona = (x, y) => !!(pv && pv(x, y)) || enObra(x, y, 0) || Math.hypot(x - C[0], y - C[1]) < RO; }
  if (W.bHide) { for (const c of CASAS) { const b = findBld(c[0], c[1], 3); if (b >= 0 && !W.bHide[b]) { W.bHide[b] = 1; GMAK.ocultos++; } } }
  { const m = new Mascara(BP[0] - 4, BP[1] - 4, BP[2] + 8, BP[3] + 4, 2); m._caja([BP[0] - 4, BP[1] - 4, BP[2] + 8, BP[3] + 4], (x, y) => enObra(x, y, 3) || dentro(x, y, B_O.concat(BC9)) || dentro(x, y, B_S) || dentro(x, y, B_N) || dlinea(x, y, SETO) < 2.5 || NAVES.concat(ESQ).some(q => dentro(x, y, q.P) || dlinea(x, y, q.P, true) < 1.5)); m.aplica(); }
  if (META.labels && !META.labels.some(l => l[0] === 'Glorieta de Makro')) META.labels.push(['Glorieta de Makro', Math.round(C[0]), Math.round(C[1]), 2]);
  GMAK.listo = true;
}

/* ───────── construcciones de las esquinas (plantas de la foto) ─────────
   P: contorno antihorario; h: alto del alero; r: cubierta; dos: a dos aguas; F: fachadas [lado, calca] */
const ANTI = P => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return s > 0 ? P : P.slice().reverse(); };
const NAVES = [   /* la bodega blanca del noroccidente: tres naves gemelas y su cobertizo */
  { P: [[3848.8, 4721.6], [3867.7, 4708.7], [3872.6, 4715.7], [3853.8, 4728.1]], h: 5.4 }, { P: [[3853.8, 4728.1], [3872.6, 4715.7], [3877.6, 4722.6], [3858.7, 4735]], h: 5.4 }, { P: [[3858.7, 4735], [3877.6, 4722.6], [3882.6, 4729.3], [3863.7, 4741.8]], h: 5.4 },
  { P: [[3841.4, 4726.1], [3847.8, 4721.9], [3860.3, 4740.6], [3854.3, 4744.4]], h: 3.6, cob: 1 }].map(q => Object.assign(q, { P: ANTI(q.P) }));
const ESQ = [   /* la esquina del suroccidente: dos cuerpos de cubierta azul y los de lámina verde pálido sobre la avenida */
  { P: [[3834.9, 4629.9], [3838.9, 4623.3], [3856.7, 4635], [3852.7, 4640.6]], h: 3.6, r: 'azul', col: '#e6e1d3', F: 'taller' }, { P: [[3853.4, 4641.4], [3858.6, 4633.8], [3866.4, 4631.8], [3867.4, 4635.4], [3857.6, 4644.4]], h: 6.4, r: 'azul', col: '#d9d3c2', F: 'local' },
  { P: [[3860.6, 4626], [3860.2, 4611], [3868.6, 4610.4], [3868.8, 4625.6]], h: 4.6, r: 'palida', col: '#dfe2dc', F: 'local2' }, { P: [[3845, 4600.6], [3865.6, 4600.6], [3868.5, 4609.9], [3858.6, 4610.4]], h: 4.2, r: 'palida', col: '#cfd3cc', F: 'bodega' }].map(q => Object.assign(q, { P: ANTI(q.P) }));

/* ───────── materiales y calcas ───────── */
function materiales() {
  const R = rnd(7411), M = {}, DS = THREE.DoubleSide, std = (o, f) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .93, metalness: 0, side: DS, vertexColors: true }, f ? { polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f } : {}, o));
  const liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .7, metalness: 0 }, o || {}));
  M.asf = std({ map: rep(tex(1024, 1024, (c, w, h) => { c.fillStyle = '#535250'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 60000, ['rgba(20,20,22,.18)', 'rgba(190,186,176,.1)'], 3); for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(' + (R() < .55 ? '26,26,28' : '150,146,136') + ',' + (.05 + R() * .08) + ')'; c.fillRect(R() * w, R() * h, 30 + R() * 160, 30 + R() * 160); }
    c.lineWidth = 2; for (let k = 0; k < 14; k++) { c.strokeStyle = 'rgba(20,20,20,.35)'; let x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 9; i++) { x += (R() - .5) * 60; y += (R() - .3) * 40; c.lineTo(x, y); } c.stroke(); } })) }, 1.6);
  M.con = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#a19e95'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 6000, ['rgba(50,50,46,.12)', 'rgba(230,230,220,.09)']); c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(0, 0, w, 3); c.fillRect(0, h / 2, w, 3); c.fillRect(0, 0, 3, h); c.fillRect(w / 2, 0, 3, h); })) }, 1.8);
  M.pas = std({ map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#567a3c'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 26000, ['rgba(30,70,25,.22)', 'rgba(165,195,95,.16)', 'rgba(120,100,60,.12)']); for (let k = 0; k < 22; k++) { const x = R() * w, y = R() * h, r = 14 + R() * 46, g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(150,135,80,.26)'); g.addColorStop(1, 'rgba(150,135,80,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } })) }, 1.4);
  M.tie = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#85796a'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 9000, ['rgba(60,45,30,.2)', 'rgba(215,205,180,.16)', 'rgba(150,130,100,.2)', 'rgba(90,110,50,.1)']); })) }, 1.2);
  M.isla = M.pas.clone(); M.isla.color.set('#d9cfa8');   /* el prado de la isla, más seco: en la foto tira a oliva */
  M.pint = std({ roughness: .8 }, 3.4);
  M.muro = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b5b2a9'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 6000, ['rgba(60,60,55,.1)', 'rgba(240,240,230,.08)']); for (let k = 0; k < 20; k++) { const g = c.createLinearGradient(0, 0, 0, h * (.4 + R() * .6)); g.addColorStop(0, 'rgba(40,42,38,.16)'); g.addColorStop(1, 'rgba(40,42,38,0)'); c.fillStyle = g; c.fillRect(R() * w, 0, 2 + R() * 7, h); } })) });
  /* lámina de las cubiertas y de las naves: una vuelta, 2,4 m */
  const lam = (base, o) => std(Object.assign({ roughness: .55, metalness: .2, map: rep(tex(128, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x + 2, 0, 2, h); } ruido(R, c, w, h, 260, ['rgba(110,90,70,.1)', 'rgba(255,255,255,.07)', 'rgba(40,40,40,.06)'], 26); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, 0, w, 2); })) }, o || {}));
  M.blanca = lam('#e9e8e1'); M.azul = lam('#3c5480'); M.palida = lam('#a9bfb6');
  M.pared = std({ roughness: .9 });
  M.seto = std({ roughness: 1, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#2f5a26'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 5200, ['rgba(12,34,10,.4)', 'rgba(110,160,60,.3)', 'rgba(70,120,45,.35)'], 5); })) });
  M.charco = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, emissiveMap: tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#8a8a8a'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) }); M.charco.userData.night = .34;
  M.galv = liso(0x8e9396, { roughness: .5, metalness: .5 }); M.negro = liso(0x1f2123); M.poste = liso(0xaaa79e, { roughness: .95 }); M.ama = liso(0xe3cf8e, { roughness: .6 }); M.bla = liso(0xe9e8e2);
  M.foco = new THREE.MeshStandardMaterial({ color: 0xdfe4e6, emissive: 0xfff2d4, emissiveIntensity: 0, roughness: .4 }); M.foco.userData.night = 2.4;
  /* concreto del monumento: de noche lo bañan los proyectores del pie */
  M.mon = std({ roughness: .8, emissive: 0xffe2ae, emissiveIntensity: 0, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#c2c5c2'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 5000, ['rgba(60,66,66,.12)', 'rgba(250,250,245,.1)']); c.fillStyle = 'rgba(0,0,0,.16)'; for (let k = 0; k < 4; k++) { c.fillRect(0, k * h / 4, w, 2); c.fillRect(k * w / 4, 0, 1.5, h); } })) }); M.mon.userData.night = .28;
  return M;
}
function calcas() {
  const A = new Lienzo(2048, 1024), LZ = '#ffdca0', vent = (d, x, y, a, b, on) => { d.r(x - .06, y - .06, a + .12, b + .12, '#c9c8c2'); d.r(x, y, a, b, '#2b3841'); d.r(x + a / 2 - .03, y, .06, b, '#c9c8c2'); d.r(x + .1, y + b * .55, a * .3, b * .35, 'rgba(255,255,255,.12)'); if (on) d.luz(x, y, a, b, LZ); };
  const sucio = (d, n) => { const R = rnd(n); for (let k = 0; k < 90; k++) d.r(R() * d.Wm, R() * d.Hm, .1 + R() * .5, .2 + R() * 1.4, 'rgba(60,60,50,.035)'); d.r(0, 0, d.Wm, .35, 'rgba(60,60,55,.25)'); };
  const persiana = (d, x, y, a, b, col) => { d.r(x, y, a, b, col); for (let q = y; q < y + b; q += .16) d.r(x, q, a, .035, 'rgba(0,0,0,.28)'); };
  /* testero de cada nave blanca, con su portón */
  for (const [k, col] of [['nave0', '#6d7478'], ['nave1', '#2f4d6b'], ['nave2', '#8b8f90']]) A.add(k, 8.4, 5.4, 40, d => { d.r(0, 0, 8.4, 5.4, '#d8d9d3'); for (let x = 0; x < 8.4; x += .3) d.r(x, 0, .04, 5.4, 'rgba(0,0,0,.09)'); sucio(d, k.charCodeAt(4)); persiana(d, 1.6, 0, 4.4, 4.1, col); d.r(1.45, 4.1, 4.7, .14, '#8c9092'); d.r(6.8, 0, .95, 2.1, '#4a4f52'); d.r(0, 0, 8.4, .5, '#a5a59d'); d.luz(3.2, 4.4, 1.2, .3, LZ); });
  A.add('taller', 21, 3.6, 34, d => { d.r(0, 0, 21, 3.6, '#e6e1d3'); sucio(d, 6); d.r(0, 0, 21, .8, '#3c5480'); for (let k = 0; k < 4; k++) { persiana(d, 1 + k * 5, 0, 3.6, 2.8, k === 1 ? '#23282b' : '#8e9698'); if (k === 1) { d.r(6.2, .1, 3.2, 1.3, '#4a4e50'); d.luz(6.1, .1, 3.4, 2.5, '#a88a55'); } } });
  A.add('local', 9, 6.4, 44, d => { d.r(0, 0, 9, 6.4, '#d9d3c2'); sucio(d, 7); vent(d, .8, 4, 1.8, 1.3, 1); vent(d, 3.6, 4, 1.8, 1.3); vent(d, 6.4, 4, 1.8, 1.3, 1); d.r(0, 3.05, 9, .16, '#3c5480'); persiana(d, .5, 0, 3.4, 2.6, '#6c7578'); d.r(4.6, 0, 3.8, 2.6, '#2a3236'); d.r(6.45, 0, .1, 2.6, '#d0d0ca'); d.luz(4.7, .1, 3.6, 2.4, '#e8bd74'); });
  A.add('local2', 15, 4.6, 40, d => { d.r(0, 0, 15, 4.6, '#dfe2dc'); sucio(d, 8); for (let k = 0; k < 3; k++) { persiana(d, .7 + k * 4.9, 0, 3.9, 3.1, ['#50626b', '#8d9490', '#50626b'][k]); d.r(.5 + k * 4.9, 3.25, 4.3, .75, ['#9d4a3a', '#33566f', '#4a6b4f'][k]); d.luz(.5 + k * 4.9, 3.25, 4.3, .75, '#3a3a34'); } });
  A.add('bodega', 20, 4.2, 26, d => { d.r(0, 0, 20, 4.2, '#cfd3cc'); sucio(d, 9); persiana(d, 3, 0, 4.4, 3.4, '#7d8587'); vent(d, 10, 1.6, 1.8, 1.1, 1); vent(d, 14, 1.6, 1.8, 1.1); });
  /* señales */
  A.add('ceda', .9, .8, 90, d => { const c = d.c, t = (k, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(d.X(.45 - .45 * k), d.Y(.53 + .25 * k)); c.lineTo(d.X(.45 + .45 * k), d.Y(.53 + .25 * k)); c.lineTo(d.X(.45), d.Y(.53 - .53 * k)); c.fill(); }; t(1, '#c3272b'); t(.66, '#f0f0ec'); });
  A.add('rombo', .9, .9, 80, d => { const c = d.c, r = (k, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(d.X(.45), d.Y(.45 + k)); c.lineTo(d.X(.45 + k), d.Y(.45)); c.lineTo(d.X(.45), d.Y(.45 - k)); c.lineTo(d.X(.45 - k), d.Y(.45)); c.fill(); }; r(.45, '#1c1c1c'); r(.41, '#eab818'); d.aro(.45, .45, .14, '#1c1c1c', .06); });
  A.add('peaton', .8, .8, 90, d => { d.rr(0, 0, .8, .8, '#1f4f8f'); const c = d.c; c.fillStyle = '#f2f2ee'; c.beginPath(); c.moveTo(d.X(.4), d.Y(.7)); c.lineTo(d.X(.7), d.Y(.14)); c.lineTo(d.X(.1), d.Y(.14)); c.fill(); d.r(.37, .3, .06, .16, '#1c1c1c'); d.linea(.4, .32, .32, .19, '#1c1c1c', .045); d.linea(.4, .32, .49, .19, '#1c1c1c', .045); c.beginPath(); c.arc(d.X(.4), d.Y(.52), .045 * d.sx, 0, 7); c.fill(); });
  A.add('chev', 1.8, .6, 70, d => { d.rr(0, 0, 1.8, .6, '#1c1c1c'); for (let k = 0; k < 3; k++) { const c = d.c, x = .12 + k * .56; c.fillStyle = '#eab818'; c.beginPath(); for (const [a, b] of [[0, .54], [.26, .54], [.46, .3], [.26, .06], [0, .06], [.2, .3]]) c.lineTo(d.X(x + a), d.Y(b)); c.fill(); } d.luz(0, 0, 1.8, .6, '#2c2612'); });
  A.add('via', 5.2, 2.2, 70, d => { d.rr(0, 0, 5.2, 2.2, '#f2f2ee'); d.rr(.06, .06, 5.08, 2.08, '#14694a'); const t = (s, x, y, h) => d.texto(s, x, y, h || .4, '#f2f2ee', '700', PALO); t('Pereira', 2.6, 1.55); t('Calle 9', 1.05, .8); t('Calle 15', 4.15, .8); d.aro(2.6, .72, .27, '#f2f2ee', .09); d.linea(2.6, 1, 2.6, 1.4, '#f2f2ee', .09); d.linea(2.33, .72, 1.98, .72, '#f2f2ee', .09); d.linea(2.87, .72, 3.22, .72, '#f2f2ee', .09); d.linea(2.6, .45, 2.6, .2, '#f2f2ee', .09); d.luz(0, 0, 5.2, 2.2, '#30302c'); });
  A.add('tren', 3, .5, 70, d => { d.rr(0, 0, 3, .5, '#1f2a44'); d.texto('PASO DEL TREN', 1.5, .14, .27, '#f4f4f0', '700', PALO); });
  return A;
}

/* ───────── la obra ───────── */
export function buildGloMakro() {
  if (!GMAK.listo || GMAK.ready) return;
  const O = new Obra('glomakro'), M = materiales(), A = calcas(), cal = A.mat(.9), K = kit(O); TRK.nightMats = (TRK.nightMats || []).concat([cal, M.charco, M.foco, M.mon]);
  const Ba = O.buf(M.asf, false, 2), Bc = O.buf(M.con, false, 3), Bv = O.buf(M.pas, false, 2), Bi = O.buf(M.isla, false, 2), Bt = O.buf(M.tie, false, 1), Bp = O.buf(M.pint, false, 4), Bm = O.buf(M.muro), Bk = O.buf(cal, false, 4), Bw = O.buf(M.pared), Bz = O.buf(M.charco, false, 9), Bs = O.buf(M.seto), Bn = O.buf(M.mon);
  const BLA = tinte('#e9e8e0'), AMA = tinte('#d8a52c'), GRIS = tinte('#d3d0c6'), SOMB = tinte('#a9a79f'), ZC = .11, ZP = .15, ZA = .27, zs = p => suelo(p[0], p[1]), p3 = (p, z) => [p[0], p[1], z], mx = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], un = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const poli = (B, Q, dz, t, H, zf, mL) => drape(B, Q, H || [], dz, (x, y) => [x / t, y / t], mL || 3, zf || suelo);
  /* línea paralela, d metros a la derecha (hacia fuera de la calzada) */
  const lado = (Q, d) => Q.map((p, k) => { const u = k ? un(Q[k - 1], p) : un(p, Q[1]), v = k < Q.length - 1 ? un(p, Q[k + 1]) : u, nx = u[1] + v[1], ny = -u[0] - v[0], l = nx * nx + ny * ny, f = 2 / Math.max(l, 1.2); return [p[0] + nx * f * d, p[1] + ny * f * d]; });
  const fina = (Q, paso) => { const R = [Q[0]]; for (let k = 1; k < Q.length; k++) { const n = Math.max(1, Math.ceil(Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]) / (paso || 2.5))); for (let i = 1; i <= n; i++) R.push(mx(Q[k - 1], Q[k], i / n)); } return R; };
  /* cinta entre dos líneas de igual número de puntos: a a la izquierda, b a la derecha */
  const cinta = (B, a, b, dz, t, col, zf) => { const z = zf || zs; let s = 0; for (let k = 1; k < a.length; k++) { const l = Math.hypot(a[k][0] - a[k - 1][0], a[k][1] - a[k - 1][1]), w = Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1]), q = t || 2; B.quad(p3(b[k - 1], z(b[k - 1]) + dz), p3(b[k], z(b[k]) + dz), p3(a[k], z(a[k]) + dz), p3(a[k - 1], z(a[k - 1]) + dz), [w / q, s / q, w / q, (s + l) / q, 0, (s + l) / q, 0, s / q], col); s += l; } };
  const canto = (B, a, z0, z1, col, der) => { for (let k = 1; k < a.length; k++) { const p = der ? a[k - 1] : a[k], q = der ? a[k] : a[k - 1], l = Math.hypot(p[0] - q[0], p[1] - q[1]) / 2, y = zs(p), x = zs(q); B.quad(p3(p, y + z0), p3(q, x + z0), p3(q, x + z1), p3(p, y + z1), [0, 0, l, 0, l, .2, 0, .2], col); } };

  /* respaldo gris de una señal rectangular: por detrás no se lee al revés */
  const dorso = (c, n, w, h, z0) => box(O.parts, [c[0] - n[0] * .035, c[1] - n[1] * .035], z0, w, .03, h, [-n[1], n[0]], M.galv, false);

  /* ── 1. calzadas ── */
  poli(Ba, PISO, ZC, 14, [ISLA]);
  /* sardineles de los siete bordes y de la isla, y la cuneta de concreto que corre a su pie */
  for (const Q0 of BORDES) { const Q = fina(Q0), F = lado(Q, .22), N = lado(Q, -.38); cinta(Bm, Q, F, ZA, 2, GRIS); canto(Bm, Q, ZC - .05, ZA, GRIS); canto(Bm, F, -.35, ZA, GRIS, true); cinta(Bm, N, Q, ZC + .015, 2, SOMB); }
  { const Q = fina(arco(RI, 0, 360, 4), 9), F = arco(RI - .22, 0, 360, 4), N = arco(RI + .38, 0, 360, 4); cinta(Bm, F, Q, ZA + .04, 2, GRIS); canto(Bm, Q, ZC - .05, ZA + .04, GRIS, true); cinta(Bm, Q, N, ZC + .015, 2, SOMB); }

  /* ── 2. prados, andenes y tierra ── */
  const RR = RI - .22, domo = (x, y) => suelo(x, y) + .75 * (1 - Math.pow(Math.min(1, Math.hypot(x - C[0], y - C[1]) / RR), 2));
  poli(Bi, arco(RR, 0, 355, 5), ZA + .03, 9, null, domo, 2.5);
  poli(Bv, lado(B_O, .22).concat(BC9), ZA - .02, 9); poli(Bv, lado(B_S, .22), ZA - .02, 9);
  /* el separador norte: entero hasta el dintel de la boca del tren; de ahí en adelante, lo que queda a cada lado del foso */
  { const F = T.fosos.find(f => Math.abs(T.X[f.t1] - 3911) < 25 && Math.abs(T.Y[f.t1] - 4725) < 40), t1 = F ? F.t1 : 400, ex = 4.05, off = (i, o) => { const y = T.YAW[i]; return [T.X[i] + Math.cos(y) * o, T.Y[i] - Math.sin(y) * o]; }, b = lado(B_N, .22), fr = [Math.sin(T.YAW[t1]), Math.cos(T.YAW[t1])], atr = (p, m) => [p[0] - fr[0] * m, p[1] - fr[1] * m], dE = atr(off(t1, ex + .1), .25), dO = atr(off(t1, -ex - .1), .25);   /* las dos esquinas del dintel */
    const iE = b.findIndex(p => p[1] < dE[1]), iO = b.length - 1 - b.slice().reverse().findIndex(p => p[1] < dO[1]), corta = (p, q, y) => mx(p, q, (y - p[1]) / (q[1] - p[1])), cE = corta(b[iE - 1], b[iE], dE[1]), cO = corta(b[iO], b[iO + 1], dO[1]);
    GMAK.boca = [off(t1, 0), t1]; poli(Bv, [cE].concat(b.slice(iE, iO + 1), [cO, dO, dE]), ZA - .02, 9);
    const LE = [dE], LO = [dO]; for (let i = t1 + 1; i <= t1 + 3; i++) { LE.push(off(i, ex)); LO.push(off(i, -ex)); }
    const topa = (L, y1) => { const R = []; for (let k = 0; k < L.length; k++) { if (L[k][1] <= y1) R.push(L[k]); else { R.push(mx(L[k - 1], L[k], (y1 - L[k - 1][1]) / (L[k][1] - L[k - 1][1]))); break; } } return R; };
    poli(Bv, b.slice(0, iE).concat([cE], topa(LE, 4740.5)), ZA - .02, 9, null, null, 2); poli(Bv, [cO].concat(b.slice(iO + 1), topa(LO, 4738.4).reverse()), ZA - .02, 9, null, null, 2); }
  /* franja verde entre la avenida y el seto de la bodega, y tierra pisada frente a la bodega blanca y junto a la reja del Makro */
  poli(Bv, lado(B_NE, .22).concat([[3944.5, 4736], [3939.4, 4725], [3930.8, 4706], [3923.2, 4686], [3919.2, 4672], [3917.5, 4659], [3919.8, 4654], [3922.4, 4653]]), ZA - .03, 9);
  poli(Bt, PATIO, .07, 6);
  poli(Bt, lado(B_SE, .22).concat([[3921, 4641.5], [3913, 4637], [3911.5, 4620], [3909.5, 4596]]), .06, 6);
  /* andenes: la esquina de las casas azules y el borde de la bodega blanca */
  { const an = (Q0, a, b, w) => { const Q = fina(lado(Q0.slice(a, b), .22)), F = lado(Q, w); cinta(Bc, Q, F, ZA, 2.4); canto(Bm, F, -.5, ZA, GRIS, true); }; an(B_SO, 2, 14, 1.5); an(B_NO, 0, 11, 1.6); an(B_O, 1, 12, 1.3); }

  /* ── 3. resaltos de concreto, cebras y pintura ── */
  const resalto = (c, u, a, l) => { const v = [-u[1], u[0]], q = (s, o) => [c[0] + u[0] * s + v[0] * o, c[1] + u[1] * s + v[1] * o], n = Math.round(a / 1.6); for (let i = 0; i < n; i++) { const o0 = -a / 2 + a * i / n, o1 = -a / 2 + a * (i + 1) / n; for (const [s0, s1, h0, h1] of [[-l / 2 - .9, -l / 2, .015, .09], [-l / 2, 0, .09, .09], [0, l / 2, .09, .09], [l / 2, l / 2 + .9, .09, .015]]) { const P = [[s0, o0, h0], [s1, o0, h1], [s1, o1, h1], [s0, o1, h0]].map(r => { const p = q(r[0], r[1]); return p3(p, zs(p) + ZC + r[2]); }); Bc.quad(...P, [s0 / 2, o0 / 2, s1 / 2, o0 / 2, s1 / 2, o1 / 2, s0 / 2, o1 / 2], s0 < -l / 2 || s1 > l / 2 ? AMA : null); } } };
  const UN2 = un([3916.6, 4684.5], [3924, 4710]); resalto([3916.4, 4684.4], UN2, 7, 4.2); resalto([3874.3, 4631.4], un([3873.9, 4615], [3874.3, 4633]), 7, 4.6); resalto([3901.5, 4628.4], un([3900, 4615], [3902.4, 4640]), 6.8, 5.6); resalto([3919, 4646.6], [.92, -.39], 5.4, 2.6);
  const faja = (a, b, g, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = un(a, b), n = Math.max(1, Math.ceil(L / 2)), x = -u[1] * g / 2, y = u[0] * g / 2; for (let i = 0; i < n; i++) { const p = mx(a, b, i / n), q = mx(a, b, (i + 1) / n), z = (r, sx) => { const w = [r[0] + x * sx, r[1] + y * sx]; return p3(w, zs(w) + ZP); }; Bp.quad(z(p, -1), z(q, -1), z(q, 1), z(p, 1), null, col); } };
  const linea = (Q, d, g, col, trazo, hueco, s0) => { const L = d ? lado(Q, -d) : Q; let s = s0 || 0; const c = trazo ? trazo + hueco : 0; for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!c) { faja(a, b, g, col); continue; } let t = 0; while (t < l) { const f = (s + t) % c, r = f < trazo ? Math.min(trazo - f, l - t) : Math.min(c - f, l - t); if (f < trazo && r > .05) faja(mx(a, b, t / l), mx(a, b, (t + r) / l), g, col); t += r + 1e-6; } s += l; } };
  linea(arco(RI + .75, 0, 360, 4), 0, .13, AMA); linea(arco(RM - .1, 0, 360, 3), 0, .13, BLA, 2.6, 3.9);
  linea(arco(RO - .6, 34, 64), 0, .14, BLA); linea(arco(RO - .6, -100, -63), 0, .14, BLA);
  /* ceda el paso: trazos cortos donde cada calle entra al anillo */
  linea(arco(RO + .1, 68, 97), 0, .34, BLA, .7, .55); linea(arco(RO + .1, -60, -46), 0, .34, BLA, .7, .55); linea([[3853.6, 4683.4], [3857.4, 4688.6], [3860.4, 4692.2]], 0, .34, BLA, .7, .55); linea([[3911, 4643.4], [3913.2, 4648.6], [3914.4, 4652.6]], 0, .34, BLA, .7, .55);
  linea(B_NO.slice(0, 3).concat([[3892.4, 4712]]), .55, .13, BLA); linea([[3899.8, 4709.6]].concat(B_N.slice(-3)), .55, .13, AMA); linea(B_N.slice(0, 4), .55, .13, AMA); linea(B_NE.slice(6), .55, .13, BLA); linea(B_S.slice(0, 4), .55, .13, AMA); linea(B_S.slice(-4), .55, .13, AMA); linea(B_SO.slice(-4), .55, .13, BLA); linea(B_SE.slice(0, 4), .55, .13, BLA); linea(B_O.slice(-6), .5, .13, BLA); linea(B_SO.slice(0, 5), .5, .13, BLA); linea(B_O.slice(0, 4), .5, .13, BLA); linea(B_NO.slice(-3), .5, .13, BLA);
  for (const Q of [[[3896.2, 4711.5], [3899.4, 4720], [3909.5, 4740]], [[3917.8, 4688.5], [3924, 4710], [3933.4, 4731.3], [3937.8, 4738.4]], [[3874.2, 4627.5], [3873.9, 4615], [3872, 4595]], [[3901, 4624], [3900, 4615], [3898.1, 4595]]]) linea(Q, 0, .13, BLA, 3, 4.5);
  for (const o of [-.16, .16]) linea([[3860, 4692.4], [3843, 4703], [3814.4, 4721.3]].map(p => [p[0] + o * .55, p[1] + o * .83]), 0, .12, AMA);   /* doble línea entre los dos sentidos de la calle 9 */
  const cebra = (a, b, u, l) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1), v = un(a, b); for (let k = 0; k < n; k++) { const s = (k + .5) * L / n, p = [a[0] + v[0] * s, a[1] + v[1] * s]; faja([p[0] - u[0] * l / 2, p[1] - u[1] * l / 2], [p[0] + u[0] * l / 2, p[1] + u[1] * l / 2], .5, BLA); } };
  { const u = un([3893.5, 4706], [3899.3, 4720]); cebra([3890.1, 4706], [3897.6, 4702.9], u, 4.4); faja([3892.2, 4709.9], [3899, 4707.1], .45, BLA); }
  { const u = un([3856.6, 4657], [3851.3, 4649.6]); cebra([3848.9, 4654], [3855, 4649.8], u, 3.6); }

  /* ── 4. el monumento: dos velas de concreto que se apoyan una en otra y el mástil ── */
  { const zb = domo(3886.5, 4669) + ZA, V = [[3882.4, 4674.6, 0], [3887.7, 4666.2, 0], [3886.2, 4670.8, 7.6]], U = [[3884.4, 4666, 0], [3892, 4672.4, 0], [3887.6, 4669.9, 5.4]], g = .32;
    /* una vela: triángulo con espesor */
    const vela = (Q, n) => { const a = Q.map(p => [p[0] + n[0] * g, p[1] + n[1] * g, zb + p[2] - (p[2] ? 0 : .3)]), b = Q.map(p => [p[0] - n[0] * g, p[1] - n[1] * g, zb + p[2] - (p[2] ? 0 : .3)]), uv = Q.map(p => Math.hypot(p[0] - Q[0][0], p[1] - Q[0][1]) / 3), t = [uv[0], 0, uv[1], 0, uv[2], Q[2][2] / 3]; Bn.tri(a[0], a[1], a[2], t); Bn.tri(b[1], b[0], b[2], [t[2], 0, t[0], 0, t[4], t[5]]); for (let k = 0; k < 3; k++) { const j = (k + 1) % 3; Bn.quad(b[k], b[j], a[j], a[k], null, SOMB); } };
    vela(V, [.846, .533]); vela(U, [-.644, .765]);
    /* zócalo de grava clara con su borde, y placa */
    const Z = arco(6.4, 0, 340, 20).map(p => [p[0] + 2, p[1] + 3.6]); poli(Bt, Z, ZA + .06, 4, null, domo, 2); { const F = Z.concat([Z[0]]); for (let k = 1; k < F.length; k++) Bm.wall(F[k - 1], F[k], domo(...F[k - 1]) + ZA + .2, domo(...F[k]) + ZA + .2, domo(...F[k - 1]), domo(...F[k]), .2, 2, GRIS); }
    box(O.parts, [3889.3, 4664.6], zb - .3, 1.6, .5, 1.15, un([3889.3, 4664.6], [3892, 4666.8]), O.M.hormigon);
    /* mástil: 14 m, por el largo de su sombra, con corona de proyectores */
    const p = [3883.1, 4667.4], z = domo(...p) + ZA; cyl(O.parts, p, z - .3, .5, .5, .55, O.M.hormigon, 12); cyl(O.parts, p, z, .17, .09, 14, M.galv, 10); for (let k = 0; k < 6; k++) { const a = k * 1.0472, q = [p[0] + Math.cos(a) * .75, p[1] + Math.sin(a) * .75]; beam(O.parts, p3(p, z + 13.5), p3(q, z + 13.7), .05, .05, M.galv, false); box(O.parts, q, z + 13.5, .3, .42, .34, [Math.cos(a), Math.sin(a)], M.foco, false); }
    /* reflectores al pie y los ocho bolardos de luz del borde */
    for (const [x, y] of [[3880.6, 4669.6], [3890.4, 4666.4], [3886.4, 4674.8], [3893, 4670]]) box(O.parts, [x, y], domo(x, y) + ZA + .05, .4, .3, .3, un([x, y], [3886.6, 4670]), M.foco, false);
    for (let k = 0; k < 8; k++) { const q = pol(18.6, 12 + k * 45), zq = domo(...q) + ZA; cyl(O.parts, q, zq - .1, .1, .1, .95, M.poste, 8, false); cyl(O.parts, q, zq + .85, .13, .13, .22, M.foco, 8, false); }
    /* chebrones frente a cada entrada */
    for (const g0 of [80, 162, -52, -28]) { const q = pol(RI - 1.1, g0), n = un(C, q), zq = domo(...q) + ZA; for (const s of [-.75, .75]) cyl(O.parts, [q[0] - n[1] * s, q[1] + n[0] * s], zq - .2, .035, .035, 1.35, M.galv, 6, false); K.rotulo(Bk, A, 'chev', [q[0] + n[0] * .05, q[1] + n[1] * .05], n, 1.8, .6, zq + .6); dorso([q[0] + n[0] * .05, q[1] + n[1] * .05], n, 1.8, .6, zq + .6); } }
  /* matas de flores alrededor del zócalo, en arcos, y palmas jóvenes */
  const mata = (x, y, h, e, z) => { arbol(x, y, h, e, z === undefined ? null : { z }); GMAK.arboles++; }, DE = (x, y) => domo(x, y) + ZA;
  for (let k = 0; k < 40; k++) { const a = k / 40 * 360, q = pol(k & 1 ? 13.1 : 12.3, a); mata(q[0], q[1], .5 + hash(k) * .3, k % 4 ? 'flor' : 'mata', DE(...q)); }
  for (let k = 0; k < 28; k++) { const a = hash(k * 3.1) * 6.283, r = 7 * Math.sqrt(hash(k * 1.7)), x = C[0] + 2 + Math.cos(a) * r, y = C[1] + 3.6 + Math.sin(a) * r; if (r > 5.2) mata(x, y, .5 + hash(k) * .3, 'mata', DE(x, y)); }

  /* ── 5. el separador norte: los dos arcos claros y la boca del tren ── */
  const aro = (c, r, dir, alto) => { let a = null; const z = zs(c) + ZA - .1; for (let k = 0; k <= 14; k++) { const t = Math.PI * k / 14, p = [c[0] + dir[0] * Math.cos(t) * r, c[1] + dir[1] * Math.cos(t) * r, z - .2 + Math.sin(t) * alto]; if (a) beam(O.parts, a, p, .26, .26, M.ama); a = p; } for (const s of [-1, 1]) cyl(O.parts, [c[0] + dir[0] * r * s, c[1] + dir[1] * r * s], z - .3, .32, .32, .45, O.M.hormigon, 10); };
  aro([3907.2, 4707.4], 3.1, un([3904, 4706], [3910.6, 4708.6]), 3.6); aro([3919.8, 4725.6], 2.7, un([3917.6, 4727], [3922.4, 4723.6]), 3.3);
  if (GMAK.boca) { const [c, i] = GMAK.boca, y = T.YAW[i], nr = [Math.sin(y), Math.cos(y)], z = zs([c[0] - nr[0] * 1.6, c[1] - nr[1] * 1.6]); K.rotulo(Bk, A, 'tren', [c[0] + nr[0] * .06, c[1] + nr[1] * .06], nr, 3, .5, z + .35); }

  /* ── 6. alumbrado, postes de concreto con sus cables y señales ── */
  const charco = (p, r) => { const n = 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = (a, b) => { const w = [p[0] + (a / n * 2 - 1) * r, p[1] + (b / n * 2 - 1) * r]; return p3(w, zs(w) + ZP + .03); }; Bz.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), [i / n, j / n, (i + 1) / n, j / n, (i + 1) / n, (j + 1) / n, i / n, (j + 1) / n]); } };
  const baculo = (p, hacia, h, l) => { const z = zs(p), d = un(p, hacia), e = [p[0] + d[0] * l, p[1] + d[1] * l]; cyl(O.parts, p, z - .3, .2, .2, .55, O.M.hormigon, 8, false); cyl(O.parts, p, z, .12, .07, h, M.galv, 8); beam(O.parts, p3(p, z + h - .05), p3(e, z + h + .3), .07, .07, M.galv, false); box(O.parts, e, z + h + .22, .72, .3, .13, d, O.M.luz, false); charco([p[0] + d[0] * (l + 1.5), p[1] + d[1] * (l + 1.5)], 9.5); };
  for (const g of [48, -82]) baculo(pol(RO + 1.6, g), C, 9.5, 2.2);
  for (const [p, h] of [[[3916.6, 4666.5], C], [[3853, 4672.5], C], [[3882.2, 4699.6], C], [[3863.2, 4646.6], C], [[3909, 4643.2], C], [[3921.8, 4699], [3916, 4701]], [[3931, 4726], [3925, 4728.6]], [[3890.4, 4714.6], [3896.5, 4712]], [[3899.8, 4734.6], [3906, 4731.6]], [[3869.2, 4622], [3874, 4622]], [[3868.4, 4603], [3873, 4602.6]], [[3903.6, 4606], [3899, 4606.4]], [[3845.6, 4694.6], [3848.6, 4699]], [[3828, 4707.4], [3831, 4712]], [[3835, 4643], [3837, 4639.4]]]) baculo(p, h, 9, 1.9);
  /* red eléctrica por el costado occidental: su sombra se ve en la foto */
  { const L = [[3866, 4606], [3868.2, 4628], [3858.8, 4652.2], [3851.4, 4666], [3846, 4695.8], [3833, 4704.6], [3817, 4715.6]].map(p => [p[0], p[1]]), F = [[3898.8, 4748], [3888.2, 4722], [3880.4, 4700.6], [3857.6, 4703.4], [3839, 4715.4]];
    for (const Q of [L, F]) { let ant = null; for (const p0 of Q) { let p = p0; if (enObra(p[0], p[1], .4)) p = [p0[0] - 1.6, p0[1]]; const z = zs(p), u = ant ? un(ant.p, p) : un(Q[0], Q[1]), v = [-u[1], u[0]]; cyl(O.parts, p, z - .4, .18, .11, 10.6, M.poste, 8); for (const h of [8.7, 9.8]) box(O.parts, p, z + h, 1.9, .1, .1, v, M.poste, false); if (hash(p[0]) < .35) { cyl(O.parts, [p[0] + v[0] * .5, p[1] + v[1] * .5], z + 7, .3, .3, .95, M.galv, 10, false); }
        if (ant) for (const [h, d] of [[8.8, -.85], [8.8, .85], [9.9, -.85], [9.9, 0], [9.9, .85], [6.6, .1]]) { let a = null; for (let k = 0; k <= 4; k++) { const t = k / 4, q = [lerp(ant.p[0] + ant.v[0] * d, p[0] + v[0] * d, t), lerp(ant.p[1] + ant.v[1] * d, p[1] + v[1] * d, t), lerp(ant.z, z, t) + h - 2.4 * t * (1 - t)]; if (a) beam(O.parts, a, q, .03, .03, M.negro, false); a = q; } }
        ant = { p, z, v }; } } }
  const senal = (k, p, hacia, h, w, hh) => { const z = zs(p), n = un(p, hacia); cyl(O.parts, p, z - .1, .035, .035, h + hh + .1, M.galv, 6, false); K.rotulo(Bk, A, k, [p[0] + n[0] * .06, p[1] + n[1] * .06], n, w, hh, z + h); if (k === 'peaton') dorso([p[0] + n[0] * .06, p[1] + n[1] * .06], n, w, hh, z + h); };
  senal('ceda', [3888, 4704.8], [3895, 4722], 2.1, .9, .8); senal('ceda', [3906.8, 4637], [3903, 4618], 2.1, .9, .8); senal('ceda', [3850.4, 4684.6], [3838, 4696], 2.1, .9, .8); senal('ceda', [3917.4, 4652], [3930, 4645], 2.1, .9, .8);
  senal('peaton', [3891.6, 4712.4], [3900, 4730], 2.1, .8, .8); senal('peaton', [3853, 4659.6], [3858, 4668], 2.1, .8, .8); senal('peaton', [3921.6, 4686.4], [3915, 4670], 2.1, .8, .8); senal('peaton', [3869.4, 4633.8], [3873, 4650], 2.1, .8, .8); senal('peaton', [3906, 4625], [3902, 4606], 2.1, .8, .8);
  senal('rombo', [3899.7, 4738], [3908, 4755], 2.1, .9, .9); senal('rombo', [3904.6, 4600.5], [3901, 4586], 2.1, .9, .9);
  { const p = [3899.4, 4731], z = zs(p), d = un(p, [3905.6, 4728.2]), nr = [.45, .89]; cyl(O.parts, p, z - .3, .17, .13, 7.8, M.galv, 10); for (const h of [5.6, 7.2]) beam(O.parts, p3(p, z + h), p3([p[0] + d[0] * 5.6, p[1] + d[1] * 5.6], z + h), .1, .1, M.galv, false); K.rotulo(Bk, A, 'via', [p[0] + d[0] * 3.1 + nr[0] * .12, p[1] + d[1] * 3.1 + nr[1] * .12], nr, 5.2, 2.2, z + 5.3); dorso([p[0] + d[0] * 3.1 + nr[0] * .12, p[1] + d[1] * 3.1 + nr[1] * .12], un([0, 0], nr), 5.2, 2.2, z + 5.3); }

  /* ── 7. las construcciones ── */
  const cuerpo = (q, mat, tile) => { const P = q.P, n = P.length, z = Math.max(...P.map(zs)) + .12, col = q.col ? tinte(q.col) : null, zt = z + q.h, cj = caja(P); for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); (col ? Bw : O.buf(M.blanca)).quad(p3(a, zs(a) - .6), p3(b, zs(b) - .6), p3(b, zt), p3(a, zt), [0, 0, L / 2.4, 0, L / 2.4, q.h / 2.4, 0, q.h / 2.4], col); } return { z, zt, cj }; };
  /* calca pegada al lado k, centrada */
  const frente = (k, a, b, z, w) => { const u = un(a, b), n = [u[1], -u[0]], c = mx(a, b, .5), L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = A.m[k]; K.rotulo(Bk, A, k, [c[0] + n[0] * .05, c[1] + n[1] * .05], n, Math.min(w || m[0], L - .02), m[1], z); };
  NAVES.forEach((q, i) => { if (q.cob) { const P = q.P, z = Math.max(...P.map(zs)), cj = caja(P); for (const p of P) cyl(O.parts, p, zs(p) - .3, .1, .1, z + q.h - zs(p) + .3, M.galv, 8); const m = mx(P[0], P[1], .5), m2 = mx(P[2], P[3], .5); for (const p of [m, m2]) cyl(O.parts, p, zs(p) - .3, .1, .1, z + q.h - zs(p) + .3, M.galv, 8); O.tapa(P, null, z + q.h, M.blanca, 2.4, cj); return; }
    const c = cuerpo(q), n = q.P.length; O.dosAguas(c.cj, c.zt, M.blanca, 2.4, 1, null, { vuelo: .35, pend: .3 }); const L = [0, 1, 2, 3].map(k => [k, (q.P[k][0] + q.P[(k + 1) % n][0]) / 2 - (q.P[k][1] + q.P[(k + 1) % n][1]) / 2]).sort((a, b) => b[1] - a[1])[0][0], a = q.P[L], b = q.P[(L + 1) % n]; frente('nave' + i, a, b, c.z);
    const half = c.cj.W / 2, hz = Math.min(half * .3, 3.4), B = O.buf(M.blanca), u = [c.cj.ux, c.cj.uy], v = [-u[1], u[0]]; for (const s of [-1, 1]) { const e = [c.cj.cx + u[0] * s * c.cj.L / 2, c.cj.cy + u[1] * s * c.cj.L / 2], p = [e[0] + v[0] * half, e[1] + v[1] * half], r = [e[0] - v[0] * half, e[1] - v[1] * half]; B.tri(p3(p, c.zt), p3(r, c.zt), p3(e, c.zt + hz), [0, 0, half / 1.2, 0, half / 2.4, hz / 2.4]); }
    for (const t of [.2, .5, .8]) { const e = c.cj.pt((t - .5) * c.cj.L, 0); cyl(O.parts, e, c.zt + hz - .15, .28, .28, .5, M.galv, 10, false); cyl(O.parts, e, c.zt + hz + .35, .4, .1, .28, M.galv, 10, false); } });
  ESQ.forEach((q, i) => { const c = cuerpo(q), zz = c.zt + .02, mat = M[q.r]; if (q.P.length === 4) O.dosAguas(c.cj, zz, mat, 2.4, 1, null, { vuelo: .5, pend: .22 }); else O.cuatroAguas(q.P, null, zz, mat, 2.4, c.cj, { pend: .25, alto: 1.4 });
    if (q.P.length === 4) { const half = c.cj.W / 2, hz = half * .22, u = [c.cj.ux, c.cj.uy], v = [-u[1], u[0]]; for (const s of [-1, 1]) { const e = [c.cj.cx + u[0] * s * c.cj.L / 2, c.cj.cy + u[1] * s * c.cj.L / 2], p = [e[0] + v[0] * half, e[1] + v[1] * half], r = [e[0] - v[0] * half, e[1] - v[1] * half]; Bw.tri(p3(p, zz), p3(r, zz), p3(e, zz + hz), null, tinte(q.col)); } }
    /* la fachada, en el lado que mira a la calle más cercana */
    let b = 0, bd = 1e9; const n = q.P.length; for (let k = 0; k < n; k++) { const a = q.P[k], e = q.P[(k + 1) % n], L = Math.hypot(e[0] - a[0], e[1] - a[1]); if (L < 5) continue; const u = un(a, e), m = mx(a, e, .5), d = dlinea(m[0] + u[1] * 2, m[1] - u[0] * 2, PISO, true) - L * .02; if (d < bd) { bd = d; b = k; } } frente(q.F, q.P[b], q.P[(b + 1) % n], c.z); });
  cyl(O.parts, [3863.4, 4636.6], zs([3863.4, 4636.6]) + 6.4, .6, .55, 1.5, M.negro, 12);

  /* ── 8. seto, árboles y carros ── */
  { const Q = fina(SETO, 2.5), I = lado(Q, -.7), F = lado(Q, .7), hs = Q.map((p, k) => 1.9 + hash(k * 2.3) * .35), za = Q.map(zs); for (let k = 1; k < Q.length; k++) { const a = k - 1, L = 1; const g = tinte(hash(k) < .5 ? '#ffffff' : '#e2ead8'); for (const [X, r] of [[I, 0], [F, 1]]) { const p = r ? X[a] : X[k], q = r ? X[k] : X[a], ia = r ? a : k, ib = r ? k : a; Bs.quad(p3(p, zs(p) - .2), p3(q, zs(q) - .2), p3(q, za[ib] + hs[ib]), p3(p, za[ia] + hs[ia]), [0, 0, L, 0, L, 1, 0, 1], g); } Bs.quad(p3(F[a], za[a] + hs[a]), p3(F[k], za[k] + hs[k]), p3(I[k], za[k] + hs[k]), p3(I[a], za[a] + hs[a]), [0, 0, 1, 0, 1, .6, 0, .6], g); } }
  const F0 = (x, y, h, e) => mata(x, y, h, e);
  for (const [x, y, h, e] of [[3829.5, 4692, 8, 'mango'], [3826.6, 4683.4, 7, 'ficus'], [3828.6, 4676.5, 7.5, 'mango'], [3822.6, 4664, 6.5, 'guayacan'], [3830.4, 4657.6, 5, 'casco'], [3819, 4650, 7, 'mango'], [3897, 4738, 6, 'almendro'], [3892.6, 4731.4, 5.5, 'guayacan'], [3890.6, 4726.6, 4.6, 'gualanday'], [3937.6, 4708, 6.5, 'mango'], [3936, 4702.6, 5.5, 'ficus'], [3837, 4617, 7, 'mango'], [3828.6, 4620.4, 6, 'ficus'], [3823, 4611, 7, 'mango'], [3886.6, 4621, 5.5, 'real'], [3885.4, 4609, 6.5, 'real'], [3886.4, 4630.4, 5, 'real'], [3844.6, 4676, 5, 'plumosa'], [3845, 4668, 6, 'plumosa'], [3915.4, 4706, 5, 'real'], [3909.4, 4694.6, 4.6, 'real']]) F0(x, y, h, e);
  for (let k = 0; k < 16; k++) { const t = k / 15, p = mx([3921, 4639.4], [3911.6, 4634], t); if (k & 1) mata(p[0] + hash(k), p[1] + hash(k * 2.2), 1 + hash(k) * .8, 'arbusto'); }
  { const P0 = (x, y, dx, dy) => { auto(O, M, [x, y], [dx, dy], 0); GMAK.carros++; };
    for (const [x, y, dx, dy] of [[3867.4, 4700.6, 1, -.35], [3882.8, 4707.4, .55, -.84], [3877.6, 4716.6, .5, .87], [3886.6, 4735.4, .82, -.57], [3891, 4738.6, .82, -.57], [3834.4, 4721.4, -.82, .57], [3850.6, 4712.4, -.82, .57]]) P0(x, y, dx, dy); }

  GMAK.group = O.fin(); GMAK.tri = O.tri; GMAK.ready = true; G.scene.add(GMAK.group);
}
