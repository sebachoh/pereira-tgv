/* ───────── Universidad Autónoma de las Américas, sede Pereira (avenida de las Américas n.º 98-56) ─────────
   El campus de la esquina de la avenida con la calle 98, pegado a la Universidad Libre. Queda fuera del mapa común, sobre el suelo que
   comparten las dos universidades.

   · Plantas y cotas de cubierta: cartografía 1:1.000 del IGAC (capas Construccion_R, Muro y Zona_Dura). Las naves blancas y las filas del
     parqueadero, que el IGAC no trae, de la foto aérea de Esri.
   · Fachadas: Street View de abril de 2024 y febrero de 2026.
   · El bloque alto: caja blanca de cuatro pisos sobre una planta baja de vidrio negro. Hacia la avenida, el marco blanco con el ventanal
     girado (se hunde hacia la calle 98) y la aleta suelta con el escudo; a los lados, paneles grises con ranuras y filos verde limón.
   · Detrás, los pabellones de ladrillo con sus aleros y el lucernario, las naves blancas, la cancha en su jaula y el parqueadero.
   Aproximado: el dibujo del escudo (en las fotos no se lee), las fachadas que no dan a la calle, el uso de cada pabellón y el arbolado del
   interior. Ningún edificio se recorre por dentro. */
import * as THREE from 'three';
import { lerp } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { drape, beam, box, cyl } from './victoria.js';
import { Obra, dentro, dlinea, bbox, rnd, suelo, corrido, caja as rect, areaP } from './bloques.js';
import { kit } from './plazasol.js';
import { arbol } from './arboles.js';
import { poner } from './carros.js';
import { ACCESO } from './unilibreplan.js';

export const AUT = { ready: false, listo: false, group: null, tri: 0, carros: 0, pad: null };

/* ───────── ejes del bloque alto: u, de la avenida hacia adentro; v, de la calle 98 hacia el campus ───────── */
const A0 = [-4608.9, 2651.9], EU = [.5777, .8162], EV = [-.8162, .5777];
const P = (u, v) => [A0[0] + u * EU[0] + v * EV[0], A0[1] + u * EU[1] + v * EV[1]];
const uv = (x, y) => { const a = x - A0[0], b = y - A0[1]; return [a * EU[0] + b * EU[1], a * EV[0] + b * EV[1]]; };
export const Z0 = 1234.3;                                   /* la explanada del campus */
const ZB = Z0 + 4.3, HP = 3.95, ZR = ZB + 4 * HP, ZT = 1255.3;   /* vientre de la caja, alto de piso, losa y pretil */
const LU = 43.6, LV = 16.5;

/* el lote (antihorario) y lo que se allana */
const LOTE = [[-4611, 2643.5], [-4600.5, 2650.5], [-4583.5, 2674], [-4571.5, 2692], [-4569.5, 2700], [-4577, 2712], [-4575, 2738], [-4577, 2751], [-4590, 2763], [-4633, 2790], [-4650, 2788], [-4671, 2784], [-4688, 2768], [-4702, 2746], [-4714, 2722], [-4700, 2707.5], [-4662, 2681], [-4634, 2661.5]];
const BB = bbox(LOTE, 16);
/* el suelo de alrededor es el de unilibre.js, que deja el lote 0,4 m por debajo de estos pisos */
const top = (x, y, z) => (x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3] && dentro(x, y, LOTE) ? Z0 : z), cut = (x, y, z) => z;
export function padAutonoma() { AUT.pad = { x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], calles: true, top, cut }; (W.pads = W.pads || []).push(AUT.pad); }
export const enAutonoma = (x, y, m) => x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3] && (dentro(x, y, LOTE) || (m > 0 && dlinea(x, y, LOTE, true) < m));

/* ───────── plantas ───────── */
const PAB = [[-4639, 2732.4], [-4632, 2732.5], [-4629.9, 2730.9], [-4621.7, 2742.1], [-4610.1, 2733.7], [-4617.7, 2722.4], [-4612.1, 2718.3], [-4612.7, 2717.4], [-4604.8, 2711.8], [-4614.1, 2698.7], [-4616.1, 2700.1], [-4612.5, 2696.8], [-4611.4, 2697.4], [-4604.2, 2692], [-4612.6, 2680.4], [-4623.9, 2688.4], [-4627.3, 2684.1], [-4631.5, 2686.9], [-4640.9, 2674.1], [-4651.9, 2682], [-4638.3, 2700.9], [-4652.8, 2711.3], [-4648.3, 2717.6], [-4676.6, 2737.8], [-4669.4, 2749.5]];
const LUCERNA = [[-4634.6, 2719.8], [-4637.4, 2715.8], [-4632.4, 2712.4], [-4629.6, 2716.4]];
/* naves blancas: planta, cota del alero, naves */
const NAVES = [[[[-4668.6, 2776.6], [-4680.2, 2760.4], [-4665.4, 2750], [-4653.4, 2766]], 1240.6, 2], [[[-4652.6, 2765], [-4658.4, 2756.8], [-4634.4, 2739.8], [-4628.2, 2748.4]], 1239.4, 1], [[[-4657.6, 2754.6], [-4662.4, 2747.6], [-4639.6, 2731.6], [-4634.8, 2738.6]], 1238, 1], [[[-4627, 2748.8], [-4632.4, 2741], [-4628.1, 2737.8], [-4622.6, 2745.6]], 1237.6, 1]];
const PLANAS = [[[[-4612.6, 2716.6], [-4621, 2704.6], [-4614.1, 2699.4], [-4605.4, 2711.6]], 1239.2], [[[-4631.7, 2685.5], [-4639.7, 2674.1], [-4631.8, 2668.5], [-4623.8, 2679.8]], 1238.2]];
const CANCHA = [[-4686.3, 2741.8], [-4701.9, 2719.6], [-4687.2, 2709.2], [-4671.4, 2731.2]];
const CASETAS = [[[-4654, 2696.6], [-4658.8, 2696], [-4658, 2691], [-4653.2, 2691.8]], [[-4664.3, 2705.2], [-4669.3, 2704.4], [-4667.6, 2694.5], [-4662.7, 2695.4]], [[-4674.7, 2713.6], [-4679.6, 2712.7], [-4677.7, 2702.9], [-4672.8, 2703.9]]];
const MENORES = [[[[-4605.4, 2730.4], [-4610.1, 2722.7], [-4602.4, 2718.2], [-4597.8, 2725.8]], 1237], [[[-4693.3, 2747.9], [-4698.5, 2740.5], [-4693.7, 2737.1], [-4688.4, 2744.4]], 1236.9], [[[-4676.3, 2753.1], [-4681.7, 2745.2], [-4677, 2741.6], [-4670.4, 2750]], 1238.3]];
const PARQ = [[-4583, 2716], [-4578.5, 2737], [-4580, 2748], [-4592, 2759], [-4633, 2785], [-4639, 2785], [-4652, 2768], [-4627, 2750.5], [-4609.5, 2735], [-4597, 2727], [-4595, 2719]];
const MOTOS = [[-4639.5, 2785], [-4652, 2784], [-4668, 2778.5], [-4653, 2767.5]];
const PLAZA = [[-4572, 2701], [-4583, 2714], [-4595, 2718.5], [-4603.8, 2712], [-4613.6, 2699], [-4603.4, 2691], [-4597.6, 2697.6], [-4583, 2687.4], [-4573, 2692.6]];
/* cerramiento: barrotes negros (avenida, calle 98 y plaza) y malla sobre murete de ladrillo (hacia el occidente y el fondo) */
const REJA = [[-4641, 2667.4], [-4611.2, 2646.6], [-4602, 2652.6], [-4585, 2676], [-4573, 2694.2]];
const MALLA = [[-4641, 2667.4], [-4662, 2682], [-4700, 2708.4], [-4712.5, 2722], [-4701, 2745], [-4687.5, 2766.5], [-4671, 2782.6], [-4650, 2787], [-4634, 2788.6], [-4591, 2761.8], [-4578.4, 2750.6], [-4576.4, 2738], [-4578.6, 2717.4]];

/* ───────── antes de levantar la ciudad: árboles ───────── */
export function prepAutonoma() {
  if (!AUT.pad) return; const R = rnd(9856);
  /* la hilera de arecas frente a la reja y las palmas altas del costado occidental */
  for (let k = 0; k < 17; k++) { const t = k / 16, w = 1.6 + R() * 1.6, x = lerp(-4615.5, -4668, t), y = lerp(2647.4, 2684.2, t); arbol(x - w * .57, y - w * .82, 5.6 + R() * 1.9, 'areca'); }
  for (const [x, y, h] of [[-4653, 2675.6, 9.5], [-4656.5, 2679, 8.6], [-4676, 2693.5, 8.2], [-4683, 2698.6, 7.6]]) arbol(x, y, h, 'real');
  /* calle 98: los mangos del andén, el pino de la esquina y el resedá de la entrada */
  for (const [x, y, h, e] of [[-4603.4, 2644.8, 14.5, 'araucaria'], [-4597, 2652.2, 8.6, 'mango'], [-4590.2, 2662.4, 8.2, 'mango'], [-4584, 2671.6, 7, 'mango'], [-4576.4, 2682.6, 5.2, 'almendro'], [-4570.4, 2691.4, 6.4, 'reina']]) arbol(x, y, h, e);
  /* adentro: la plazoleta, los patios entre pabellones y el borde del parqueadero */
  for (const [x, y, h, e] of [[-4599, 2706.5, 6, 'mango'], [-4594, 2709, 5, 'ficus'], [-4589.5, 2707.6, 4.6, 'ficus'], [-4585, 2700.8, 4.4, 'guayacan'], [-4657, 2716.4, 6.6, 'mango'], [-4652, 2706.6, 6.2, 'mango'], [-4663.5, 2721.4, 6.4, 'ficus'], [-4648, 2700, 6.8, 'mango'], [-4644.4, 2693.6, 5.8, 'ficus'], [-4668.6, 2725.8, 5.6, 'guayacan'], [-4648.6, 2689, 5, 'areca'], [-4608.6, 2738.6, 4.4, 'ficus'], [-4618, 2747, 4.2, 'ficus']]) arbol(x, y, h, e);
  /* el lindero de monte del noroccidente y del fondo */
  for (let k = 0; k < MALLA.length - 1; k++) { if (k < 3) continue; const a = MALLA[k], b = MALLA[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; for (let s = 2; s < L; s += 4.6 + R() * 2.4) { const w = 2 + R() * 2.4; arbol(lerp(a[0], b[0], s / L) - nx * w, lerp(a[1], b[1], s / L) - ny * w, 6 + R() * 5, ['mango', 'ficus', 'casco', 'matorral', 'yarumo'][(R() * 5) | 0]); } }
  AUT.listo = true;
}

/* ───────── la obra ───────── */
export function buildAutonoma() {
  if (!AUT.listo) return;
  const O = new Obra('autonoma'), Om = new Obra('autonoma-menudo'), K = kit(O), { p3, mix, pano } = K, R = rnd(2024), DS = THREE.DoubleSide, SL = O.S, LUCES = [];
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, metalness: 0 }, o || {})), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const sucio = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .6 ? `rgba(50,50,46,${a * R()})` : `rgba(255,255,255,${a * R()})`; c.fillRect(R() * w, R() * h, 1 + R() * 5, 1 + R() * 5); } };
  const noche = (m, n) => { m.userData.night = n; TRK.nightMats = (TRK.nightMats || []).concat([m]); return m; };
  /* panel compuesto blanco: juntas cada 1,5 m y a media altura de piso (una vuelta, 6 × 7,9 m) */
  const tPan = (base, jun, nx, ny) => rep(tex(512, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(80,84,84,${R() * .045})`; c.fillRect(R() * w, 0, 3 + R() * 18, h); } for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (R() < .4) { c.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},.025)`; c.fillRect(i * w / nx, j * h / ny, w / nx, h / ny); } c.fillStyle = jun; for (let i = 0; i < nx; i++) c.fillRect(i * w / nx, 0, 2, h); for (let j = 0; j < ny; j++) c.fillRect(0, j * h / ny, w, 2); sucio(c, w, h, 500, .035); }));
  const mBla = std(0xffffff, { map: tPan('#f1f2f1', 'rgba(70,74,76,.15)', 4, 4), roughness: .55, side: DS }), mGri = std(0xffffff, { map: tPan('#8d9294', 'rgba(30,34,36,.5)', 5, 2), roughness: .5, metalness: .12, side: DS }), mGrO = std(0x6d7274, { roughness: .6, metalness: .15, side: DS });
  const mLim = std(0x9cc31f, { roughness: .5, side: DS }), mNeg = std(0x17191b, { roughness: .55, metalness: .2, side: DS }), mCie = std(0xd9dbda, { side: DS }), mAce = std(0x9aa0a4, { roughness: .4, metalness: .5 }), mCon = std(0xa9a69d, { side: DS }), mMar = std(0x2b2c2e, { roughness: .7, side: DS }), mOli = std(0x7d8c3c, { roughness: .6, side: DS });
  /* vidrio oscuro de los ventanales: un piso por vuelta, tres paños; de noche, algunas luces */
  const vent = n => rep(tex(512, 1024, (c, w, h) => { for (let j = 0; j < 4; j++) { const y = j * h / 4, q = c.createLinearGradient(0, y, 0, y + h / 4); if (n) { c.fillStyle = '#000'; c.fillRect(0, y, w, h / 4); for (let i = 0; i < 4; i++) if ((i * 3 + j * 5) % 7 < 4) { q.addColorStop(0, '#ffeec8'); q.addColorStop(1, '#6d5c38'); c.fillStyle = q; c.fillRect(i * w / 4, y + 26, w / 4, h / 4 - 40); } }
    else { q.addColorStop(0, '#3a4a5c'); q.addColorStop(.5, '#1d2936'); q.addColorStop(1, '#141c26'); c.fillStyle = q; c.fillRect(0, y, w, h / 4); c.fillStyle = 'rgba(190,205,215,.09)'; for (let i = 0; i < 4; i++) c.fillRect(i * w / 4 + 10, y + 34, w / 4 - 22, 92); c.fillStyle = 'rgba(215,225,230,.4)'; for (let i = 0; i < 5; i++) c.fillRect(30 + i * 96, y + 26, 34, 3); }
    c.fillStyle = n ? '#000' : '#0d1116'; c.fillRect(0, y, w, 16); c.fillStyle = n ? '#000' : 'rgba(150,165,175,.5)'; c.fillRect(0, y + 16, w, 2); for (let i = 0; i < 4; i++) { c.fillStyle = n ? '#000' : '#0f141a'; c.fillRect(i * w / 4, y, 5, h / 4); } } }));
  const mVen = noche(std(0xffffff, { map: vent(false), emissiveMap: vent(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .12, metalness: .45, side: DS }), .7);
  const VT = [7.2, 4 * HP];           /* metros por vuelta */
  /* ladrillo a la vista con ventanas de marco oscuro: un vano de 3,6 m por vuelta, de 2,9 m de alto */
  const lad = (c, w, h) => { c.fillStyle = '#96664f'; c.fillRect(0, 0, w, h); for (let j = 0; j < 40; j++) for (let i = -1; i < 16; i++) { const q = R(); c.fillStyle = `rgb(${138 + q * 34 | 0},${86 + q * 24 | 0},${66 + q * 18 | 0})`; c.fillRect((i + (j & 1) * .5) * w / 16 + 1, j * h / 40 + 1, w / 16 - 2, h / 40 - 2); } sucio(c, w, h, 900, .1); };
  const pabe = n => rep(tex(1024, 512, (c, w, h) => { if (n) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd99a'; c.fillRect(70, 130, 330, 190); return; } lad(c, w, h); c.fillStyle = '#8d8a82'; c.fillRect(0, h - 26, w, 26);
    c.fillStyle = '#1c1f21'; c.fillRect(60, 120, 350, 210); for (let i = 0; i < 3; i++) { const q = c.createLinearGradient(0, 130, 0, 320); q.addColorStop(0, '#56676d'); q.addColorStop(1, '#27323a'); c.fillStyle = q; c.fillRect(70 + i * 114, 130, 104, 190); } c.fillStyle = '#c3beb2'; c.fillRect(50, 330, 370, 12);
    c.fillStyle = '#232527'; c.fillRect(600, 100, 180, h - 126); c.fillStyle = '#3a3126'; c.fillRect(612, 112, 74, h - 138); c.fillRect(694, 112, 74, h - 138); }));
  const mPab = noche(std(0xffffff, { map: pabe(false), emissiveMap: pabe(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .92, side: DS }), .8), mLad = std(0xffffff, { map: rep(tex(512, 512, lad)), roughness: .95, side: DS });
  /* cubierta de fibrocemento envejecido de los pabellones y lámina blanca de las naves */
  const mTej = std(0xffffff, { roughness: .92, side: DS, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#5d5a55'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, 0, 6, h); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x + 8, 0, 4, h); } for (let y = 0; y < h; y += 170) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, y, w, 3); } for (let k = 0; k < 160; k++) { c.fillStyle = ['rgba(120,112,96,.16)', 'rgba(35,38,30,.18)'][k & 1]; c.fillRect(R() * w, R() * h, 6 + R() * 40, 4 + R() * 30); } })) });
  const mLam = std(0xffffff, { roughness: .5, metalness: .2, side: DS, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#e6e8e7'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 3, 0, 2, h); } sucio(c, w, h, 400, .06); })) });
  /* suelos */
  const pis = (base, f, o) => std(0xffffff, Object.assign({ roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); sucio(c, w, h, 4000, .13); f(c, w, h); })) }, o || {}));
  const mLaj = pis('#b9a184', (c, w, h) => { c.strokeStyle = 'rgba(70,55,40,.4)'; c.lineWidth = 2; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 64 + (j & 1) * 20, y = j * 64; c.strokeRect(x + 1, y + 1, 62, 62); } }), mAnd = pis('#a19f97', (c, w, h) => { c.fillStyle = 'rgba(50,48,44,.35)'; c.fillRect(0, 0, 2, h); c.fillRect(0, 0, w, 2); }), mPin = std(0xe9e6dc, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), mCes = pis('#3f7a3a', (c, w, h) => { for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(20,50,20,.12)'; c.fillRect(x, 0, 3, h); } });
  /* reja de barrotes, malla eslabonada y malla de la cancha */
  const cal = (w, h, f, o) => std(0xffffff, Object.assign({ side: DS, alphaTest: .35, map: rep(tex(w, h, c => { c.clearRect(0, 0, w, h); f(c, w, h); })) }, o || {}));
  const mRej = cal(512, 256, (c, w, h) => { c.fillStyle = '#141618'; for (let x = 0; x < w; x += 20) c.fillRect(x, 0, 9, h); c.fillRect(0, 4, w, 12); c.fillRect(0, h - 26, w, 12); }), mMal = cal(256, 256, (c, w, h) => { c.strokeStyle = '#7f8586'; c.lineWidth = 2.6; for (let k = -w; k < w * 2; k += 21.33) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + w, h); c.moveTo(k, h); c.lineTo(k + w, 0); c.stroke(); } }), mRed = cal(256, 256, (c, w, h) => { c.strokeStyle = '#20282a'; c.lineWidth = 4.4; for (let k = 0; k <= w; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, h); c.moveTo(0, k); c.lineTo(w, k); c.stroke(); } });

  const pared = (mat, a, b, z0, za, zb, t) => pano(O.buf(mat), P(...a), P(...b), z0, za, zb === undefined ? za : zb, t || 6);
  const plano = (mat, Q, z, t, M) => { const B = (M || O).buf(mat), V = Q.map(q => new THREE.Vector2(q[0], q[1])); for (const f of THREE.ShapeUtils.triangulateShape(V, [])) { let q = f.map(i => Q[i]); if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0) q = [q[0], q[2], q[1]]; B.tri(...q.map(k => p3(k, z)), q.flatMap(k => [k[0] / t, k[1] / t])); } };
  const planoL = (mat, Q, z, t) => plano(mat, Q.map(q => P(...q)), z, t);
  const cj = (mat, u, v, z, a, b, h, s) => box(O.parts, P(u, v), z, a, b, h, EU, mat, s);
  /* ventanal entre dos puntos (u, v), con la textura contada desde la losa de abajo */
  const vid = (a, b, z0, z1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) / VT[0]; O.buf(mVen).quad(p3(P(...a), z0), p3(P(...b), z0), p3(P(...b), z1), p3(P(...a), z1), [0, (z0 - ZB) / VT[1], L, (z0 - ZB) / VT[1], L, (z1 - ZB) / VT[1], 0, (z1 - ZB) / VT[1]]); };

  /* ── 1. el suelo ── */
  { O.losa(corrido(LOTE, -.2), null, .02, SL.pas, 5, null, 8);
    O.losa(PARQ, null, .06, SL.asf, 4, null, 8); O.losa(MOTOS, null, .07, SL.con, 4, null, 8); O.losa(PLAZA, null, .08, mLaj, 3.2, null, 8);
    O.losa(corrido(PAB, 1.6), null, .05, mLaj, 3.2, null, 8);
    O.losa([[-1.5, -1.5], [LU + 2, -1.5], [LU + 2, LV + 3], [-1.5, LV + 3]].map(q => P(...q)), null, .09, mAnd, 1.8, null, 8);
    O.losa(CANCHA, null, .09, mCes, 4, null, 8);
    /* la entrada de carros, de la calle 98 al parqueadero */
    { /* entrada: rampa del 14 % que salva el escalón del lote */ const zr = (x, y) => { let z = suelo(x, y); for (let k = 0; k < 8; k++) for (let r = .4; r < 3.7; r += .4) z = Math.max(z, suelo(x + r * Math.cos(k * .7854), y + r * Math.sin(k * .7854)) - .14 * r); return z; }; drape(O.bs(SL.asf), [[-4561.6, 2701.6], [-4565.6, 2694.2], [-4569.8, 2697.4], [-4575.2, 2700.8], [-4585, 2710.4], [-4590, 2718], [-4583, 2719], [-4578.3, 2710], [-4574.9, 2706.8], [-4570.4, 2711.7], [-4567.4, 2708.6]], [], .13, (x, y) => [x / 2, y / 2], 1.3, zr); }
    /* rayas de la cancha */
    { const m = (s, t) => mix(mix(CANCHA[0], CANCHA[1], s), mix(CANCHA[3], CANCHA[2], s), t); for (const [a, b] of [[[.05, .07], [.95, .07]], [[.95, .07], [.95, .93]], [[.95, .93], [.05, .93]], [[.05, .93], [.05, .07]], [[.5, .07], [.5, .93]]]) O.cinta([m(...a), m(...b)], .06, .12, mPin, 4); const c = m(.5, .5), Q = []; for (let k = 0; k <= 24; k++) Q.push([c[0] + 2.6 * Math.cos(k * .2618), c[1] + 2.6 * Math.sin(k * .2618)]); O.cinta(Q, .06, .12, mPin, 4);
      for (const s of [.05, .95]) { const a = m(s, .4), b = m(s, .6); for (const p of [a, b]) cyl(O.parts, p, Z0, .06, .06, 2.1, O.M.blanco, 8); beam(O.parts, p3(a, Z0 + 2.1), p3(b, Z0 + 2.1), .1, .1, O.M.blanco); } } }

  /* ── 2. el bloque alto ── */
  /* planta baja retirada: vidrio negro entre columnas blancas */
  { const Q = [[1.6, 1.4], [LU - 1.6, 1.4], [LU - 1.6, 15], [1.6, 15]]; for (let k = 0; k < 4; k++) vid(Q[k], Q[(k + 1) % 4], Z0, ZB);
    for (let u = 2; u < LU; u += 5.6) for (const v of [.7, 15.8]) cj(mNeg, u, v, Z0, .5, .5, ZB - Z0); planoL(mCie, [[0, 0], [LU, 0], [LU, LV], [0, LV]], ZB + .01, 4); LUCES.push([...P(10, -2), Z0, 6], [...P(26, -2), Z0, 6], [...P(LU + 3, 9), Z0, 8], [...P(-2.5, 6), Z0, 6]);
    /* puertas hacia la plazoleta, con su marquesina */
    cj(mMar, LU + .9, 9.2, Z0 + 3, 2.6, 7, .22); for (const v of [7.2, 8.6, 10, 11.4]) beam(O.parts, p3(P(LU - 1.52, v), Z0), p3(P(LU - 1.52, v), Z0 + 2.9), .07, .07, mAce, false); }
  /* frente de la avenida: el marco y el ventanal girado, hondo hacia la calle 98 */
  { const JA = 10.55, JB = 1, FO = 3.1, zs = ZB + 1.15, zt = ZT - 1.95, B = O.buf(mBla), q3 = (u, v, z) => p3(P(u, v), z), T = 6;
    pared(mBla, [0, JB], [0, 0], ZB, ZT); pared(mBla, [0, 11.5], [0, JA], ZB, ZT); pared(mBla, [0, JA], [0, JB], ZB, zs); pared(mBla, [0, JA], [0, JB], zt, ZT);
    B.quad(q3(0, JB, zs), q3(FO, JB, zs), q3(FO, JB, zt), q3(0, JB, zt), [0, 0, FO / T, 0, FO / T, 2.4, 0, 2.4]);          /* la jamba honda */
    B.tri(q3(0, JA, zs), q3(0, JB, zs), q3(FO, JB, zs), [0, 0, 1.6, 0, 1.6, .5]); B.tri(q3(0, JA, zt), q3(FO, JB, zt), q3(0, JB, zt), [0, 0, 1.6, .5, 1.6, 0]);
    vid([.12, JA], [FO, JB], zs, zt); for (let k = 1; k < 4; k++) { const z = ZB + k * HP; beam(O.parts, q3(.05, JA, z), q3(FO - .07, JB, z), .1, .16, mNeg, false); } for (const t of [.34, .67]) beam(O.parts, q3(lerp(.12, FO, t) - .06, lerp(JA, JB, t), zs), q3(lerp(.12, FO, t) - .06, lerp(JA, JB, t), zt), .08, .1, mNeg, false);
    /* la ranura de vidrio y la aleta del escudo */
    pared(mBla, [1.8, 11.5], [0, 11.5], ZB, ZT); vid([1.8, 14.9], [1.8, 11.5], Z0, ZT - .5); for (let k = 0; k < 5; k++) beam(O.parts, q3(1.72, 14.9, ZB + k * HP), q3(1.72, 11.5, ZB + k * HP), .1, .14, mNeg, false);
    const za = ZT + 1; pared(mBla, [.15, LV], [.15, 14.9], Z0, za, za - .25); pared(mBla, [7, LV], [.15, LV], Z0, za - .9, za); pared(mBla, [.15, 14.9], [7, 14.9], Z0, za - .25, za - 1); pared(mBla, [7, 14.9], [7, LV], Z0, za - .9); B.quad(q3(.15, 14.9, za - .25), q3(7, 14.9, za - 1), q3(7, LV, za - .9), q3(.15, LV, za));
    /* escudo en relieve: aro doble, letras que no se alcanzan a leer y la figura */
    const mEsc = std(0xffffff, { roughness: .6, side: DS, alphaTest: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, map: tex(512, 512, (c, w) => { const m = w / 2; c.clearRect(0, 0, w, w); c.translate(m, m); c.fillStyle = '#7d8181'; c.beginPath(); c.arc(0, 0, 250, 0, 7); c.fill(); c.fillStyle = '#a3a8a8'; c.beginPath(); c.arc(-3, -3, 240, 0, 7); c.fill(); c.fillStyle = '#e8eae9'; c.beginPath(); c.arc(0, 0, 166, 0, 7); c.fill(); c.strokeStyle = '#8d9191'; c.lineWidth = 6; for (const r of [240, 170]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
      c.fillStyle = '#f3f4f3'; for (const [a0, a1] of [[-2.75, -.4], [.4, 2.75]]) for (let a = a0; a < a1; a += .115) { if (R() < .12) continue; c.save(); c.rotate(a); c.fillRect(190, -7, 34, 5); c.fillRect(190, 4, 34, 4); c.fillRect(R() < .5 ? 190 : 218, -7, 6, 14); c.restore(); }
      c.strokeStyle = '#a9adad'; c.lineCap = 'round'; c.lineWidth = 17; c.beginPath(); c.moveTo(-8, 128); c.quadraticCurveTo(22, 20, 4, -66); c.stroke(); c.lineWidth = 11; c.beginPath(); c.moveTo(34, 128); c.quadraticCurveTo(38, 60, 12, 6); c.moveTo(4, -52); c.quadraticCurveTo(50, -66, 74, -122); c.moveTo(4, -48); c.quadraticCurveTo(-34, -40, -60, -86); c.stroke(); c.beginPath(); c.fillStyle = '#a9adad'; c.arc(6, -98, 20, 0, 7); c.fill(); c.lineWidth = 8; c.beginPath(); c.arc(-14, 0, 128, 1.9, 4.4); c.stroke(); }) });
    const r = 1.75, uc = 3.7, zc = ZT - 2.3; { const Bd = O.buf(mBla), n = 32; for (let k = 0; k < n; k++) { const a = k * 6.28318 / n, b = (k + 1) * 6.28318 / n, f = (t, d) => q3(uc - Math.cos(t) * r, LV + d, zc + Math.sin(t) * r); Bd.quad(f(a, 0), f(b, 0), f(b, .14), f(a, .14)); } O.buf(mEsc, false).quad(q3(uc + r, LV + .14, zc - r), q3(uc - r, LV + .14, zc - r), q3(uc - r, LV + .14, zc + r), q3(uc + r, LV + .14, zc + r)); } }
  /* costados: paneles grises abiertos como persianas; cada ranura cambia de ancho de un piso a otro. s = 1, calle 98; s = -1, el campus */
  const costado = (s, ua, ub, n, semilla) => { const Q = rnd(semilla), v0 = s > 0 ? 0 : LV, w = (ub - ua) / n, f = (u, d) => [u, v0 - s * d], pn = (m, a, b, z0, z1) => (s > 0 ? pared(m, a, b, z0, z1, z1, 6) : pared(m, b, a, z0, z1, z1, 6));
    pn(mNeg, f(ua, -.55), f(ub, -.55), ZB, ZR);
    for (let i = 0; i < n; i++) { const a = ua + i * w, zt = ZT - [0, .35, 0, .6, .15][(Q() * 5) | 0]; let an = .45 + Q() * .4;
      for (let k = 0; k < 4; k++) { if (Q() < .35) an = [.12, .5, .75, .95][(Q() * 4) | 0]; const z0 = ZB + k * HP, z1 = k === 3 ? zt : z0 + HP, b = a + w - an;
        /* el panel sale hacia el lado de la ranura: canto, cara y filo */
        pn(mGri, f(a, .02), f(b, .42), z0, z1); pn(mGrO, f(b, .42), f(b, -.55), z0, z1);
        if (an > .2) { vid(...(s > 0 ? [f(b, -.3), f(a + w, -.3)] : [f(a + w, -.3), f(b, -.3)]), z0 + .15, Math.min(z1, ZR) - .1); if (Q() < .5) pn(mLim, f(a + w - .09, -.02), f(a + w, -.02), z0, z1); if (Q() < .55) { pn(mLim, f(b, -.1), f(a + w, -.1), z0 + .02, z0 + .16); } } }
      O.buf(mGrO).quad(p3(P(...f(a, .02)), ZT - .7), p3(P(...f(a + w, .42)), ZT - .7), p3(P(...f(a + w, -.6)), ZT - .7), p3(P(...f(a, -.6)), ZT - .7)); } };
  pared(mBla, [0, 0], [5.8, 0], ZB, ZT); pared(mNeg, [5.8, .4], [6.3, .4], ZB, ZT - .4); costado(1, 6.3, LU - .05, 11, 98); pared(mNeg, [8, 15.8], [7, 15.8], Z0, ZT - .4); costado(-1, 8, 35.8, 8, 56);
  /* cabeza del nororiente: muro blanco hasta el suelo, con su ranura junto a la calle 98 */
  pared(mBla, [LU, LV + .5], [35.8, LV + .5], Z0, ZT); pared(mBla, [35.8, LV + .5], [35.8, 15], Z0, ZT); pared(mBla, [LU, 5.2], [LU, LV + .5], ZB, ZT); pared(mBla, [LU, 14.4], [LU, LV + .5], Z0, ZB); pared(mBla, [41.5, 5.2], [LU, 5.2], ZB, ZT); vid([41.5, 1.3], [41.5, 5.2], ZB, ZT - .5); pared(mGri, [LU, 0], [LU, 1.3], ZB, ZT); pared(mGri, [LU, 1.3], [41.5, 1.3], ZB, ZT);
  /* cubierta: losa, pretil por dentro, cuarto de máquinas de persianas, faja blanca y equipos */
  planoL(O.T.losa, [[0, 0], [LU, 0], [LU, LV], [0, LV]], ZR, 8); planoL(mCie, [[LU, 5.2], [LU, LV + .5], [35.8, LV + .5], [35.8, 5.2]], ZT - .8, 6);
  for (const [a, b] of [[[.3, .35], [LU - .3, .35]], [[LU - .3, 5.4], [LU - .3, 16]], [[LU - .3, 16.1], [.3, 16.1]], [[.35, 11.3], [.35, .35]]]) O.buf(mBla).wall(P(...a), P(...b), ZT - .02, ZT - .02, ZR - .1, ZR - .1, .22, 6);
  { cj(mGrO, 18, 7.6, ZR, 9.5, 5.2, 3.4); for (let k = 0; k < 9; k++) cj(mMar, 18, 7.6, ZR + .5 + k * .32, 9.6, 5.3, .07, false); cj(mMar, 18, 7.6, ZR + 3.4, 9.9, 5.6, .16); cj(mBla, 29.6, 7.8, ZR, 13, 4, 1.5); for (let k = 0; k < 7; k++) cj(mAce, 9 + (k % 4) * 1.9, 5.4 + (k >> 2) * 3.4, ZR, 1.3, 1.1, 1.1, false); }

  /* ── 3. los pabellones ── */
  /* muros por vanos detrás del alero, cubierta que sube desde todo el contorno y cenefa de lámina oscura */
  const muroV = (Q, z1) => { const n = Q.length, B = O.buf(mPab); for (let k = 0; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 3) { pano(O.buf(mLad), a, b, Z0, z1, z1, 3.2); continue; } const m = Math.max(1, Math.round(L / 7.2)); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = mix(a, b, (i + 1) / m); B.quad(p3(p, Z0), p3(q, Z0), p3(q, z1), p3(p, z1)); } } };
  const cenefa = (Q, z, h) => { const n = Q.length; for (let k = 0; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n]; O.buf(mMar).wall(a, b, z + .06, z + .06, z - h, z - h, .12, 4); } };
  { const Q = areaP(PAB) > 0 ? PAB : PAB.slice().reverse(), M = corrido(Q, -1.3), c = rect(Q), H = areaP(LUCERNA) > 0 ? LUCERNA.slice().reverse() : LUCERNA;
    muroV(M, 1237); plano(O.S.mad, Q, 1236.96, 3); cenefa(Q, 1237.1, .34); O.cuatroAguas(Q, [H], 1237.1, mTej, 3.4, c, { pend: .3, alto: 3.2, malla: 2.6 });
    for (let k = 0; k < H.length; k++) O.buf(mMar).wall(H[k], H[(k + 1) % H.length], 1238.6, 1238.6, 1236.8, 1236.8, .14, 4); plano(O.T.vid, H, 1238.5, 1.6);
    /* postes negros de los corredores, bajo el alero de los patios */
    for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 8) continue; const nx = -(b[1] - a[1]) / L * .35, ny = (b[0] - a[0]) / L * .35; for (let s = 1.5; s < L - 1; s += 4.2) { const p = mix(a, b, s / L); cyl(O.parts, [p[0] + nx, p[1] + ny], Z0, .07, .07, 2.7, mNeg, 6, false); } } }
  /* naves blancas, cubiertas planas claras y el patio cubierto de vidrio oscuro junto al bloque alto */
  for (const [Q0, z, n] of NAVES) { const Q = areaP(Q0) > 0 ? Q0 : Q0.slice().reverse(), c = rect(Q); for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4]; pano(O.buf(mLad), a, b, Z0, Z0 + 2.2, Z0 + 2.2, 3.2); pano(O.buf(mLam), a, b, Z0 + 2.2, z, z, 2.4); } O.dosAguas(c, z, mLam, 2.4, n, null, { pend: .16, vuelo: .5 });
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const vc = -c.W / 2 + (i + .5) * c.W / n, h = c.W / (2 * n), a = c.pt(s * c.L / 2, vc - h), b = c.pt(s * c.L / 2, vc + h), m = c.pt(s * c.L / 2, vc); O.buf(mLam).tri(p3(a, z), p3(b, z), p3(m, z + h * .16), [0, 0, 1, 0, .5, .2]); } }
  for (const [Q0, z] of PLANAS) { const Q = areaP(Q0) > 0 ? Q0 : Q0.slice().reverse(); plano(mLam, corrido(Q, .3), z, 2.4); cenefa(corrido(Q, .3), z, .4); muroV(corrido(Q, -.4), z - .1); }
  { const Q = [[-4623.8, 2679.8], [-4631.8, 2668.5], [-4623.7, 2662.8], [-4615.8, 2674.1]]; plano(O.T.vid, Q, 1238, 1.6); cenefa(Q, 1238.05, .3); for (const p of corrido(areaP(Q) > 0 ? Q : Q.slice().reverse(), -.3)) cyl(O.parts, p, Z0, .1, .1, 3.7, mNeg, 8); }
  for (const Q0 of CASETAS) { const Q = areaP(Q0) > 0 ? Q0 : Q0.slice().reverse(), c = rect(Q); muroV(corrido(Q, -.5), Z0 + 2.6); O.dosAguas(c, Z0 + 2.6, mTej, 3.4, 1, null, { pend: .32, vuelo: .3 }); }
  for (const [Q0, z] of MENORES) { const Q = areaP(Q0) > 0 ? Q0 : Q0.slice().reverse(); muroV(Q, z); plano(O.T.losa, corrido(Q, .35), z + .02, 6); cenefa(corrido(Q, .35), z + .02, .25); }

  /* ── 4. la cancha en su jaula ── */
  { const Q = areaP(CANCHA) > 0 ? CANCHA : CANCHA.slice().reverse(), zc = 1241.7, B = Om.buf(mRed, false); for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.round(L / 5); O.buf(mCon).wall(a, b, Z0 + .6, Z0 + .6, Z0 - .8, Z0 - .8, .3, 3); B.quad(p3(a, Z0 + .6), p3(b, Z0 + .6), p3(b, zc), p3(a, zc), [0, 0, L / 2, 0, L / 2, 3.4, 0, 3.4]); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m); beam(O.parts, p3(p, Z0), p3(p, zc), .16, .16, O.M.blanco); } for (const z of [zc, Z0 + 3.9]) beam(O.parts, p3(a, z), p3(b, z), .3, .22, O.M.blanco); }
    B.quad(p3(Q[0], zc), p3(Q[1], zc), p3(Q[2], zc), p3(Q[3], zc), [0, 0, 13, 0, 13, 9, 0, 9]); for (let i = 1; i < 5; i++) beam(O.parts, p3(mix(Q[0], Q[1], i / 5), zc), p3(mix(Q[3], Q[2], i / 5), zc), .12, .2, mAce, false); }

  /* ── 5. el cerramiento ── */
  { const L = REJA; let s = 0; for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 2.5); for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), zp = suelo(...p), zq = suelo(...q), d = l / n; O.buf(mRej).quad(p3(p, zp + .12), p3(q, zq + .12), p3(q, zq + 2.75), p3(p, zp + 2.75), [s, 0, s + d / 2.5, 0, s + d / 2.5, 1, s, 1]); s += d / 2.5; box(O.parts, p, zp - .4, .14, .2, 3.3, [(b[0] - a[0]) / l, (b[1] - a[1]) / l], mNeg, i % 2 === 0); O.buf(mCon).wall(p, q, zp + .14, zq + .14, zp - .8, zq - .8, .25, 3); } } }
  { const L = MALLA; let s = 0; for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 3); for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), zp = suelo(...p), zq = suelo(...q), d = l / n; O.buf(mLad).wall(p, q, zp + .55, zq + .55, zp - 1, zq - 1, .2, 3.2); Om.buf(mMal, false).quad(p3(p, zp + .55), p3(q, zq + .55), p3(q, zq + 2.5), p3(p, zp + 2.5), [s, 0, s + d / 1.4, 0, s + d / 1.4, 1.4, s, 1.4]); s += d / 1.4; box(O.parts, p, zp - .4, .16, .16, 3.1, EU, mCon, false); const w = [(b[1] - a[1]) / l * .4, -(b[0] - a[0]) / l * .4]; beam(O.parts, p3(p, zp + 2.65), p3([p[0] - w[0], p[1] - w[1]], zp + 3.1), .12, .12, mCon, false); } } }
  /* portería: caseta blanca de losa plana, portones verde oliva abiertos y talanquera */
  { const Q = [[-4573.8, 2714.6], [-4578.2, 2709.9], [-4575, 2706.9], [-4570.6, 2711.6]], D = [-.683, -.73], N = [.73, -.683], c = [-4574.4, 2710.8]; for (let k = 0; k < 4; k++) pano(O.buf(mBla), Q[k], Q[(k + 1) % 4], Z0 - .5, Z0 + 2.7, Z0 + 2.7, 6); plano(mCie, corrido(Q, .35), Z0 + 2.72, 4); cenefa(corrido(Q, .35), Z0 + 2.74, .22); box(O.parts, [c[0] + D[1] * -2.2 * 0 + N[0] * 0 - .73 * -2.25, c[1] - .683 * 2.2], Z0 + 1, 1.5, .1, 1, D, mNeg, false);
    for (const [p, d] of [[[-4575.6, 2701], [-.75, .66]], [[-4571, 2706.6], [-.75, .66]]]) { box(O.parts, [p[0] + d[0] * 1.9, p[1] + d[1] * 1.9], Z0 + .12, 3.8, .09, 2.3, d, mOli); for (let k = 0; k < 8; k++) box(O.parts, [p[0] + d[0] * (.25 + k * .48), p[1] + d[1] * (.25 + k * .48)], Z0 + .1, .06, .16, 2.4, d, mOli, false); }
    cyl(O.parts, [-4579, 2707.6], Z0, .16, .16, 1.1, O.M.rojo, 8); beam(O.parts, p3([-4579, 2707.6], Z0 + 1), p3([-4582.4, 2711.8], Z0 + 1.05), .07, .1, O.M.blanco, false); LUCES.push([-4577, 2704.5, Z0, 9]); }

  /* ── 6. carros, motos, bancas y luces ── */
  { /* filas del parqueadero, a lo largo de EU: centro del arranque, largo y si es doble */
    for (const [x, y, l, dob] of [[-4646.6, 2764.8, 17, 0], [-4637.8, 2757.6, 18, 1], [-4625.4, 2751.6, 19, 1], [-4612.6, 2744.2, 19, 1], [-4599.6, 2737.2, 18, 1], [-4590, 2727.6, 13, 0]]) for (const s of dob ? [-1, 1] : [0]) for (let i = 0; i * 2.55 < l; i++) { const p = [x + EU[0] * (i * 2.55 + 1.3) + EV[0] * s * 2.55, y + EU[1] * (i * 2.55 + 1.3) + EV[1] * s * 2.55], q = [p[0] - EU[0] * 1.27, p[1] - EU[1] * 1.27]; O.cinta([[q[0] - EV[0] * 2.3, q[1] - EV[1] * 2.3], [q[0] + EV[0] * 2.3, q[1] + EV[1] * 2.3]], .05, .1, mPin, 4); if (!dentro(p[0], p[1], PARQ) || R() < .16) continue; const d = s || (R() < .5 ? 1 : -1); poner(p, [EV[0] * -d, EV[1] * -d], Z0 + .08); AUT.carros++; }
    /* carros parados en la calle 98 */
    for (const t of [.12, .27, .42, .57, .7]) { const q = mix(ACCESO[6], ACCESO[4], t), p = [q[0] - 2.6 * .87, q[1] + 2.6 * .49]; poner(p, [R() < .7 ? 1 : -1, 0].map((k, i, o) => o[0] * (i ? .87 : .49))); AUT.carros++; } }
  for (const [x, y] of [[-4591, 2702], [-4596.6, 2703.4], [-4588, 2696.6]]) { box(O.parts, [x, y], Z0 + .08, 2.2, .5, .44, EV, mCon); }
  for (const p of [[-4584, 2708], [-4600, 2714.8], [-4606, 2698.8], [-4650, 2694], [-4660, 2714]]) { O.farola(p, 4.2); LUCES.push([p[0], p[1], Z0, 8]); }
  for (const [p, d] of [[[-4631, 2784], [.3, -.95]], [[-4608, 2770.8], [-.5, -.86]], [[-4584, 2753.6], [-.7, -.7]], [[-4611, 2737.6], [.4, .9]]]) { K.luminaria(p, Z0, d, 7.5, 1.8, O.M.poste); LUCES.push([p[0] + d[0] * 2, p[1] + d[1] * 2, Z0, 12]); }
  K.charcos(LUCES);

  const g1 = O.fin(), g2 = Om.fin(), root = new THREE.Group(); root.name = 'autonoma-americas'; g1.traverse(o => { if (o.isMesh) o.userData.lejos = 3200; }); g2.traverse(o => { if (o.isMesh) o.userData.lejos = 700; }); root.add(g1, g2);
  root.traverse(o => { if (o.isMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); AUT.tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  G.scene.add(root); AUT.group = root; AUT.ready = true;
}
