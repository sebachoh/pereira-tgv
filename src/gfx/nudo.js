/* El intercambiador de La Popa: la entrada a Dosquebradas al salir del viaducto César Gaviria Trujillo.

   Sobre la cartografía 1:1.000 del IGAC (vías, bordes de vía y muros con su cota), la foto aérea y Street View (2024 y 2026):
   · la avenida Simón Bolívar no sube al salir del viaducto: sigue casi a nivel (1.422–1.423 m) por un desmonte de taludes de pasto,
     con defensa de concreto en el separador, y pasa siete metros y medio por debajo del puente de la calle 8 (tablero a 1.431);
   · al occidente, los dos ramales que la unen con la calle 8 rodean la bodega blanca subiendo del 1.422 al 1.431; al oriente, el lazo
     que baja de la calle 8 a la avenida, el retorno a La Popa y San Judas y la calzada que baja hacia el barrio junto a la carrera 16;
   · pasado el puente, la calzada que viene del norte baja del 1.431 al 1.423 pegada a un muro pintado, y antes cruza en puente
     sobre el ramal que lleva de la avenida a la del Ferrocarril, que pasa por debajo (el «desbajo») y sube en curva hasta el 1.431;
   · los peatones cruzan por arriba: la pasarela de concreto sobre los ramales de occidente, la rampa en zigzag con su cercha sobre
     el lazo de oriente, la cercha pegada al puente de la calle 8 y la losa sobre el enlace de la avenida del Ferrocarril.

   El relieve de 30 m promedia todo eso en una loma: la avenida quedaba a 1.428 bajo un puente a 1.430 (cruzaban casi a nivel) y la
   calzada del norte, mal leída su capa en el mapa, volaba a 12 m. Aquí el suelo de verdad sale de una explanada de corredores
   (explanada.js), como en la glorieta de la calle 17: cada calzada con su eje, su perfil y lo que pasa a cada lado (talud o muro);
   city.js tiende los tableros entre estribos. Este módulo dibuja el suelo fino, el pasto de los taludes y de las isletas, los muros,
   las vigas, pilas y barandas de los dos puentes, las cuatro pasarelas y las sendas que llevan a ellas, la defensa del separador,
   las cebras, los mástiles de alumbrado con su luz de noche, los rótulos y la plazoleta de ladrillo del estribo. */
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise } from '../util.js';
import { W, gz, gzDraw, groundColor, nearRoad } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { CITY } from './city.js';
import { PROPS } from './props.js';
import { mergeStatic } from './merge.js';
import { Buf, drape, beam, box, cyl } from './victoria.js';
import { tex } from './landmarks.js';
import { explanada, cerca } from './explanada.js';
import { atlasMuros, uvB } from './glorieta.js';
import { texPrado, enCasa } from './talud6a.js';

export const NUDO = { sendas: null, listo: false, ready: false, group: null, tri: 0, celdas: 0, casas: 0, arboles: 0, plantas: 0, muros: 0, pasto: 0, vias: 0 };

const lin = v => Math.pow(clamp(v, 0, 1), 2.2);
const TH = .35;      /* grueso de los muros */
const PASO = 1.6;    /* paso de las estaciones a lo largo de un muro */
const PS = 2;        /* malla del suelo fino */
const CANTO = 1.05;  /* canto de la losa que city.js pone bajo un tablero */
const REG = [3740, 3985, 4140, 4530];   /* la zona: aquí ninguna calle conserva las rampas genéricas */
/* la plazoleta de ladrillo junto al estribo del viaducto (su contorno, de la foto aérea) */
const PLAZA_P = [3911.1, 4095.5, 3919.5, 4098, 3931.4, 4099, 3941.4, 4096.5, 3949.3, 4091.1, 3951.5, 4082.2, 3947.8, 4075.7, 3942.4, 4071.3, 3937.4, 4070.8, 3935.4, 4076.2, 3925.5, 4082.2, 3919.5, 4083.2, 3913.6, 4090.1];
const enPoli = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > y) !== (P[j + 1] > y) && x < (P[j] - P[i]) * (y - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const via = (ax, ay, bx, by) => W.ways.find(P => { const n = P.length / 2; return P.cls <= 2 && Math.hypot(P[0] - ax, P[1] - ay) < 3.5 && Math.hypot(P[n * 2 - 2] - bx, P[n * 2 - 1] - by) < 3.5; });

/* ── los corredores (cotas del IGAC) ─────────────────────────────────────────────────────────────────────────────────
   p: eje (el de la calle tal como la trae el juego) · z: perfil [distancia, cota] (null: la del relieve) · f: peso · rl, rr: ancho del
   talud a izquierda y derecha del sentido del eje (0: muro) · w: medio ancho de la plataforma · xl, xr: donde hay muro, lo que la
   plataforma se prolonga a ese lado a su misma cota hasta topar con la del vecino (el separador entre dos calzadas a distinto
   nivel) · ml, mr: cómo es el muro (franja del lienzo de murales, alto del pretil, baranda) · plano: acaba en seco (estribo). */
const DEF = {
  /* la avenida Simón Bolívar, las dos calzadas juntas, del estribo del viaducto hasta pasar el puente de la calle 8 */
  av: { plano: true, p: [3887.4, 4077.2, 3889.2, 4083.5, 3894.1, 4100, 3899, 4115, 3905.6, 4137, 3913.6, 4160, 3921, 4182, 3927.3, 4200, 3935.1, 4222], w: [[0, 11.5]],
    z: [[0, 1422.2], [6.5, 1422.25], [24, 1422.3], [40, 1422.4], [62.5, 1422.6], [87, 1422.9], [110, 1423.1], [129, 1423.25], [-1, 1423.4]],
    /* bajo el puente de la calle 8 el talud sube hasta el estribo, por debajo de los vanos de los extremos */
    rl: [[0, 5], [46, 5], [62, 9], [110, 9], [119, 5.5], [127, 5.5], [140, 7]], rr: [[0, 5], [52, 5], [66, 7], [110, 7], [120, 10.5], [132, 10.5], [145, 8]] },
  /* la calzada hacia el norte: sigue abajo y sube despacio hasta el 1.426 */
  avN: { p: [3941.2, 4222, 3955, 4261, 3969, 4285, 4009, 4319, 4048, 4357, 4073, 4390, 4082, 4409, 4098, 4459], w: [[0, 6], [25, 5], [52, 4.8]],
    z: [[0, 1423.4], [41, 1423.9], [69, 1424.15], [80, 1424.2], [122, 1424.5], [150, 1425.3], [176, 1426.0], [196, 1426.5], [238, 1426.4], [-1, null]], f: [[0, 1], [266, 1], [-1, 0]],
    rl: [[0, 0], [60, 0], [68, 6]], rr: [[0, 8]], xl: [[0, 8], [58, 8], [64, 0]] },
  /* la calzada hacia el viaducto: baja del estribo del puente norte (1.430) a la avenida, entre el muro pintado y el del separador */
  avS: { plano: true, p: [3929, 4222, 3963, 4308, 3972, 4324, 3989, 4343], w: [[0, 4.9]],
    z: [[0, 1423.4], [21.5, 1424.0], [43, 1425.4], [73, 1427.2], [92.5, 1428.2], [111, 1429.3], [-1, 1430.15]],
    rl: [[0, 3], [16, 0], [100, 0], [108, 5]], rr: [[0, 0], [70, 0], [78, 7]], ml: { b: 0, pret: .3, bar: 1 }, mr: { b: 0, pret: .85 } },
  /* y su llegada desde el norte, en terraplén hasta el otro estribo */
  avS2: { plano: true, p: [4008, 4356, 4030, 4369, 4039, 4375, 4052, 4388, 4060, 4402, 4083, 4463], w: [[0, 4.9]],
    z: [[0, 1430.75], [12, 1430.85], [25.6, 1430.6], [36.4, 1430.2], [54.8, 1429.4], [70.9, 1428.5], [100, 1428.0], [-1, null]], f: [[0, 1], [112, 1], [-1, 0]], rl: [[0, 7]], rr: [[0, 7]] },
  /* el ramal de la avenida a la del Ferrocarril: pasa bajo el puente y sube en curva junto al centro comercial */
  ferro: { p: [3977, 4293, 3992, 4316, 3995, 4326, 3996, 4347, 3992, 4362, 3984, 4372, 3978, 4377, 3926, 4399, 3906, 4415], w: [[0, 4.6]],
    z: [[0, 1424.2], [27.5, 1424.45], [58.9, 1424.7], [74.4, 1425.3], [95, 1426.8], [125, 1428.9], [151.5, 1430.2], [-1, null]], f: [[0, 1], [165, 1], [-1, 0]], rl: [[0, 3], [22, 7]], rr: [[0, 3], [30, 6], [60, 8]] },
  /* el enlace que baja de la avenida del Ferrocarril a la calzada del viaducto */
  ferroS: { p: [3929, 4222, 3931, 4235, 3930, 4258, 3924, 4276, 3904, 4313, 3890, 4341, 3880, 4375, 3878, 4391], w: [[0, 4.6]],
    z: [[0, 1423.4], [13, 1423.9], [36, 1424.8], [55, 1425.3], [76, 1426.6], [97, 1427.8], [112, 1428.9], [128.5, 1429.8], [146, 1430.6], [164, 1431.4], [-1, null]], f: [[0, 1], [168, 1], [-1, 0]],
    rl: [[0, 4], [20, 5]], rr: [[0, 3], [22, 6]] },
  /* los dos ramales de occidente, juntos: salen de la avenida, rodean la bodega y suben a la calle 8 */
  oeste: { p: [3895, 4118, 3873.5, 4122.5, 3838, 4132, 3803, 4141.5, 3795, 4147, 3787.5, 4157, 3785.5, 4175.5, 3790, 4200, 3792, 4212], w: [[0, 12], [22, 9.2], [95, 8.7], [136, 8.2], [-1, 9.5]],
    z: [[0, 1422.45], [22, 1422.65], [58.9, 1424.5], [95, 1426.6], [117, 1427.6], [136, 1428.5], [161, 1429.6], [-1, null]], f: [[0, 1], [158, 1], [-1, 0]], rl: [[0, 6], [12, 5.5], [42, 5.5], [50, 6]], rr: [[0, 5], [10, 5.5], [42, 5.5], [56, 9], [117, 9], [140, 6]] },
  /* del puente de la calle 8 hacia el sur por oriente: baja a la glorieta del lazo y sigue hacia La Popa */
  este: { plano: true, p: [3949, 4194, 3961, 4189, 3973, 4176, 3976, 4158, 3972, 4142, 3966, 4117, 3962, 4100, 3958, 4083, 3956, 4075, 3957, 4060, 3962, 4045, 3970, 4034, 3984, 4021, 3999, 4009, 4021, 3991], w: [[0, 4.7]],
    z: [[0, 1430.4], [13, 1429.9], [30.7, 1429.1], [48.9, 1428.2], [65.4, 1426.9], [91, 1425.0], [108.6, 1423.9], [126, 1422.7], [134, 1422.0], [149, 1420.75], [165, 1419.35], [178.7, 1418.4], [197.8, 1415.5], [217, 1413.0], [231, 1411.8], [-1, null]],
    f: [[0, 1], [233, 1], [-1, 0]], rl: [[0, 5]], rr: [[0, 7], [60, 7], [70, 4], [140, 4], [150, 7], [180, 7], [190, 3]] },
  /* la carrera 16, que sube de La Popa pegada a la anterior */
  c16: { p: [4029, 3993, 4012, 4008, 4000, 4019, 3990, 4027, 3981, 4036, 3973, 4045, 3968, 4057, 3968, 4079, 3971, 4096, 3974, 4122, 3978, 4147, 3991, 4163], w: [[0, 4.7]],
    z: [[0, null], [22.7, 1412.5], [39, 1414.2], [51.8, 1415.2], [64.5, 1416.4], [76.5, 1418.0], [89.5, 1419.2], [111.5, 1421.4], [128.8, 1423.4], [155, 1425.6], [180, 1427.7], [-1, null]], f: [[0, 0], [14, 1], [185, 1], [-1, 0]], rl: [[0, 3], [60, 4]], rr: [[0, 6]] },
  /* el lazo: de la glorieta de oriente a la calzada norte de la avenida */
  lazo: { p: [3972, 4142, 3961, 4129, 3950, 4125, 3940, 4125, 3928, 4132, 3922, 4141, 3921, 4147, 3927, 4182], w: [[0, 4.6]],
    z: [[0, 1426.9], [17, 1425.4], [28.7, 1424.2], [38.7, 1423.6], [52.6, 1423.05], [69.5, 1423.0], [-1, 1423.1]], rl: [[0, 4]],
    /* donde desembarca la cercha de la pasarela, la isleta cae a la calzada con un muro */
    rr: [[0, 8], [31, 8], [36, 0], [56, 0], [61, 8]], mr: { b: 3, pret: .25 } },
  /* el retorno a La Popa y San Judas, que rodea la plazoleta */
  ret: { p: [3899, 4093, 3910, 4100, 3921, 4104, 3934, 4105, 3946, 4099, 3958, 4085], w: [[0, 3.4]],
    z: [[0, 1422.35], [13, 1422.6], [24.7, 1422.8], [37.7, 1423.0], [51, 1422.9], [-1, 1422.65]], rl: [[0, 4]], rr: [[0, 4]] },
  /* la salida de la calzada norte hacia la calle 8, rodeando la isleta */
  offE: { p: [3955, 4261, 3971, 4269, 3983, 4270, 3996, 4263, 4000, 4253, 3999, 4243, 3989, 4212, 3978, 4201, 3963, 4197], w: [[0, 4.6]],
    z: [[0, 1423.9], [17.9, 1424.2], [29.9, 1424.8], [44.7, 1425.6], [55.5, 1426.4], [65.5, 1427.1], [98, 1428.9], [113.6, 1429.5], [-1, 1430.1]], rl: [[0, 6]], rr: [[0, 7]] },
  /* los dos accesos del puente de la calle 8, hasta sus estribos */
  c8o: { plano: true, p: [3862, 4217, 3880, 4212.9, 3912, 4205.7], w: [[0, 7.8]], z: [[0, null], [14, 1430.3], [30, 1430.35], [-1, 1430.75]], f: [[0, 0], [12, 1]], rl: [[0, 5]], rr: [[0, 5]] },
  c8e: { plano: true, p: [3948.3, 4197.6, 3956, 4195.8, 3966, 4196.5, 3980, 4195, 3992, 4188], w: [[0, 6.6]], z: [[0, 1430.4], [18, 1430.2], [32, 1429.9], [-1, null]], f: [[0, 1], [32, 1], [-1, 0]], rl: [[0, 5]], rr: [[0, 5]] },
};
/* retoques del relieve de fondo [x, y, radio x, radio y, metros], donde el de 30 m se queda corto frente a las cotas del IGAC: la franja
   alta entre la calzada del viaducto y el enlace del Ferrocarril (1.430), el otro extremo de su pasarela, la isleta de oriente (1.430) con
   el desembarco de la cercha, y los dos extremos de la pasarela de occidente (1.428 y 1.429) */
const BULTOS = [[3940, 4277, 9, 20, 4.2], [3945, 4298, 12, 18, 1.6], [3913.5, 4265, 9, 11, 2.5], [3947, 4153, 17, 27, 2.6], [3937, 4135, 9, 10, 3.9], [3866.5, 4109.5, 9, 7.5, 3.1], [3873, 4141, 8, 6, 1]];

const EXT = [];
/* donde un muro separa dos calzadas, el suelo de fuera sigue a la cota de la de abajo hasta el muro */
function post(x, y, r, plat) {
  if (plat) return r;
  for (const c of EXT) { const b = c.bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); if (c.qx || c.qs < 0) continue; const m = c.xl(c.qd); if (m > 0 && c.qr < c.w(c.qd) + m) return c.z(c.qd); }
  return r;
}
const EXP = explanada({ bultos: BULTOS, post, local: true }), COR = EXP.COR, PAD = EXP.PAD;
const tablaDe = (t, L) => { const T = t.map(e => [e[0] < 0 ? L : e[0], e[1]]); return d => { if (d <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (d <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (d - T[i - 1][0]) / (T[i][0] - T[i - 1][0] || 1)); return T[T.length - 1][1]; }; };

/* se llama con el relieve recién cargado, antes de asentar calles y casas */
export function padNudo() {
  if (!W.H) return;
  EXP.init(DEF); EXT.length = 0; for (const c of COR) if (DEF[c.id].xl) { c.xl = tablaDe(DEF[c.id].xl, c.L); EXT.push(c); }
  (W.pads = W.pads || []).push({ x0: PAD.x0, y0: PAD.y0, x1: PAD.x1, y1: PAD.y1, top: EXP.suelo, cut: EXP.corte, calles: true });
  NUDO.suelo = EXP.suelo; NUDO.dominio = EXP.dominio; NUDO.cor = COR; NUDO.pad = PAD; NUDO.listo = true;
}

/* ── las calles del mapa ───────────────────────────────────────────────────────────────────────────────────────────── */
const V = {};
/* ¿cae (x, y) en una plataforma (con m metros de margen)? */
const enPlat = (x, y, m) => { for (const c of COR) { const b = c.bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); if (c.f(c.qd) > .5 && c.qr < c.w(c.qd) + m && !(c.plano && c.qx)) return true; } return false; };
const enReg = (x, y) => x > REG[0] && x < REG[2] && y > REG[1] && y < REG[3];
const planta = (x, y, h, sp, mas) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), Object.assign({ sp, h }, mas)); NUDO.plantas++; };
/* el tablero de una vía en puente, como lo tiende city.js: punto del eje a la distancia d, su cota y la tangente */
function eje(P) {
  const n = P.length / 2, D = [0]; for (let k = 1; k < n; k++) D.push(D[k - 1] + Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]));
  const tot = D[n - 1], zA = gz(P[0], P[1]), zB = gz(P[n * 2 - 2], P[n * 2 - 1]);
  const at = d => { const dc = clamp(d, 0, tot); let k = 1; while (k < n - 1 && D[k] < dc) k++; const l = D[k] - D[k - 1] || 1, t = (d - D[k - 1]) / l, x = lerp(P[k * 2 - 2], P[k * 2], t), y = lerp(P[k * 2 - 1], P[k * 2 + 1], t);
    return [x, y, lerp(zA, zB, dc / tot) + .35 + lerp(P.lift[k - 1], P.lift[k], clamp(t, 0, 1)), (P[k * 2] - P[k * 2 - 2]) / l, (P[k * 2 + 1] - P[k * 2 - 1]) / l]; };
  return { P, tot, at, half: Math.max(P.hw, 1.1) + .35 };
}
const lado = (E, d, off, sg) => { const a = E.at(d); return [a[0] - a[4] * off * sg, a[1] + a[3] * off * sg, a[2], a[3], a[4]]; };

export function prepNudo() {
  if (!NUDO.listo || !W.ways || !W.cellPT) return;
  const Q = { c8a: [3910, 4203, 3949, 4194], c8b: [3951, 4200, 3911, 4209], pte: [4008, 4356, 3989, 4343], c8w1: [3774, 4233, 3910, 4203], c8w2: [3911, 4209, 3792, 4237], c8e1: [3963, 4197, 3951, 4200], c16b: [3968, 4057, 3991, 4163] };
  for (const k in Q) V[k] = via(...Q[k]);
  if (!V.c8a || !V.c8b || !V.pte) return;
  /* las rampas genéricas sobran: cada calzada va a su cota (la del norte subía a 12 m, y la calle 8 llegaba con un escalón) */
  const mias = [];
  for (const P of W.ways) { if (!P.lift || (P.cls > 2 && P.cls !== 6)) continue; const n = P.length / 2; let dentro = 0, plat = 0;
    for (let k = 0; k < n; k++) if (enReg(P[k * 2], P[k * 2 + 1])) { P.lift[k] = 0; dentro++; if (enPlat(P[k * 2], P[k * 2 + 1], .5)) plat++; }
    if (dentro) NUDO.vias++; if (plat >= 2 || (plat && n === 2)) mias.push(P); }
  /* los cruces: sin subida, sin andén los de abajo y, donde el disco del cruce alcanzaría un muro o un talud, plano a la cota de su centro */
  { const JJ = W.junc.filter(J => enReg(J.x, J.y)); for (const J of JJ) { J.lift = 0; if (!enPlat(J.x, J.y, 0)) continue; J.sinAnden = true; const zc = gz(J.x, J.y), R = J.r + 1.1; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832; if (Math.abs(gz(J.x + Math.cos(a) * R, J.y + Math.sin(a) * R) - zc) > .8) J.plano = true; } } }
  /* los puentes: pretil bajo (la baranda la pone este módulo) y nada de pilas genéricas */
  for (const P of [V.c8a, V.c8b, V.pte]) { P.pret = .32; P.noPier = true; }
  /* en el desmonte no hay andenes ni farolas (alumbran los mástiles); arriba, la calle 8 y la carrera 16 los conservan */
  const arriba = new Set([V.c8w1, V.c8w2, V.c8e1, V.c16b]);
  for (const P of mias) { if (arriba.has(P)) continue; const f = (x, y) => enPlat(x, y, 1); P.sinAnden = P === V.c8a || P === V.c8b ? () => false : f; P.sinFarola = f; }
  /* las pasarelas las pone este módulo, cada una como es */
  for (const P of W.ways) if (P.cls === 5 && (P.fl & 2) && P[0] > 3850 && P[0] < 3960 && P[1] > 4085 && P[1] < 4290 && Math.hypot(P[0] - P[P.length - 2], P[1] - P[P.length - 1]) < 60) P.park = 1;
  /* las sendas a pie de suelo que pisan el suelo nuevo: el mapa las dibuja con un punto cada varios metros y quedaban a trozos bajo los
     taludes; las pone buildNudo con un punto por metro, y sus puntas van a las bocas de las pasarelas de este módulo */
  { const BOCAS = [[3872.9, 4138.2], [3866.1, 4109.1], [3916.7, 4266.5], [3939.1, 4274.9], [3929.8, 4123.2], [3936, 4133.3]]; NUDO.sendas = [];
    for (const P of W.ways) { if (P.cls !== 5 || (P.fl & 2) || P.park) continue; const n = P.length / 2; let dentro = true, toca = false;
      for (let i = 0; i < n; i++) { const x = P[i * 2], y = P[i * 2 + 1]; if (!enReg(x, y)) dentro = false; if (i) for (let t = 0; t <= 1; t += .25) if (EXP.dominio(lerp(P[i * 2 - 2], x, t), lerp(P[i * 2 - 1], y, t)) > .02) toca = true; }
      if (!dentro || !toca) continue; P.park = 1; let S = []; for (let i = 0; i < n; i++) S.push([P[i * 2], P[i * 2 + 1]]);
      for (const fin of [0, 1]) { const e = fin ? S[S.length - 1] : S[0], bo = BOCAS.find(q => Math.hypot(q[0] - e[0], q[1] - e[1]) < 4.5); if (!bo) continue;
        S = S.filter(p => p === e || Math.hypot(p[0] - bo[0], p[1] - bo[1]) > 2.2); e[0] = bo[0]; e[1] = bo[1]; }
      if (S.length > 1) NUDO.sendas.push(S); } }
  /* ni casas ni árboles del mapa sobre las calzadas */
  { const VV = W.V; for (let b = 0; b < W.nb; b++) { const cx = W.bCx[b], cy = W.bCy[b]; if (cx < PAD.x0 - 40 || cx > PAD.x1 + 40 || cy < PAD.y0 - 40 || cy > PAD.y1 + 40 || W.bHide[b]) continue; const o = W.bOff[b] * 2, n = W.bN[b]; let hit = enPlat(cx, cy, .6) || enPoli(cx, cy, PLAZA_P);
      for (let k = 0; k < n && !hit; k++) { const k2 = (k + 1) % n; hit = enPlat(VV[o + k * 2], VV[o + k * 2 + 1], .6) || enPlat((VV[o + k * 2] + VV[o + k2 * 2]) / 2, (VV[o + k * 2 + 1] + VV[o + k2 * 2 + 1]) / 2, .6); }
      if (hit) { W.bHide[b] = 1; NUDO.casas++; } } }
  for (let j = Math.max(0, (PAD.y0 / 60) | 0); j <= Math.min(W.ly - 1, (PAD.y1 / 60) | 0); j++) for (let i = Math.max(0, (PAD.x0 / 60) | 0); i <= Math.min(W.lx - 1, (PAD.x1 / 60) | 0); i++) { const TT = W.cellPT[j * W.lx + i]; if (!TT) continue;
    const out = []; for (let k = 0; k < TT.length; k += 2) { if (enPlat(TT[k], TT[k + 1], 1.6) || NUDO.dominio(TT[k], TT[k + 1]) > .55) { NUDO.arboles++; continue; } out.push(TT[k], TT[k + 1]); } W.cellPT[j * W.lx + i] = out; }
  for (const c of COR) { const izq = [], der = []; for (let d = 0; ; d += 5) { const dd = Math.min(d, c.L), q = c.en(dd), w = c.w(dd) + 1.2; if (c.f(dd) > .5) { izq.push([q[0] - q[3] * w, q[1] + q[2] * w]); der.push([q[0] + q[3] * w, q[1] - q[2] * w]); } if (d >= c.L) break; }
    const P = izq.concat(der.reverse()); if (P.length < 3) continue; P.bb = [c.bb[0], c.bb[1], c.bb[2], c.bb[3]]; W.open = (W.open || []).concat([P]); }
  /* la siembra que se ve en las fotos: la hilera de palmas reales sobre el talud de occidente, los samanes de las isletas y del
     cuchillo del ramal, y alguna palma suelta */
  for (const [x, y, h] of [[3891.6, 4165, 16], [3894, 4172, 18], [3896.4, 4179, 17], [3898.8, 4186, 18.5], [3901.2, 4193, 16.5], [3889, 4158, 15]]) planta(x, y, h, 2, { esp: 'real' });
  for (const [x, y, h, w] of [[3951, 4152, 12, 15], [3957, 4168, 13, 16], [3945, 4174, 11, 13], [3976, 4240, 13, 16], [3972, 4254, 11, 13], [3986.5, 4329.5, 13, 14], [3948, 4286, 10, 12]]) planta(x, y, h, 0, { esp: 'saman', w });
  for (const [x, y, h] of [[3941, 4162, 7], [3984, 4228, 8], [3939, 4272, 7]]) planta(x, y, h, 0, { esp: 'mango' });
  NUDO.ready = true;
}

/* ── texturas ──────────────────────────────────────────────────────────────────────────────────────────────────────── */
/* los rótulos: dos verdes del puente, el marrón del Paisaje Cultural Cafetero y el letrero de la viga */
function texRotulos() {
  return tex(1024, 512, (c, w, h) => { c.fillStyle = '#8f8b82'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
    const verde = (x, y, a, b, f) => { c.fillStyle = '#eef2ee'; c.fillRect(x + 6, y + 6, a - 12, b - 12); c.fillStyle = '#0f7a4a'; c.fillRect(x + 14, y + 14, a - 28, b - 28); c.fillStyle = '#f4f7f2'; f(); };
    verde(0, 0, 512, 256, () => { c.font = 'bold 62px sans-serif'; c.fillText('SANTA ROSA', 300, 84); c.fillText('MANIZALES', 300, 172); c.save(); c.translate(84, 128); c.rotate(-.78); c.fillRect(-12, -6, 24, 70); c.beginPath(); c.moveTo(0, -62); c.lineTo(40, -2); c.lineTo(-40, -2); c.fill(); c.restore(); });
    verde(512, 0, 512, 256, () => { c.font = 'bold 50px sans-serif'; c.fillText('CENTRO COMERCIAL', 728, 84); c.font = 'bold 66px sans-serif'; c.fillText('ÚNICO', 728, 170); c.fillRect(944, 96, 22, 104); c.beginPath(); c.moveTo(955, 44); c.lineTo(996, 110); c.lineTo(914, 110); c.fill(); });
    c.fillStyle = '#f1ece4'; c.fillRect(0, 256, 512, 256); c.fillStyle = '#7a3b2c'; c.fillRect(10, 266, 492, 236); c.fillStyle = '#f6efe6'; c.strokeStyle = '#f6efe6'; c.lineWidth = 7;
    c.beginPath(); c.arc(256, 318, 30, 0, 7); c.stroke(); c.save(); c.translate(256, 318); c.rotate(.785); c.strokeRect(-12, -12, 24, 24); c.restore();
    c.font = 'bold 54px sans-serif'; c.fillText('DOSQUEBRADAS', 256, 390); c.font = 'bold 38px sans-serif'; c.fillText('Paisaje Cultural', 256, 438); c.fillText('Cafetero', 256, 478);
    c.fillStyle = '#a5a197'; c.fillRect(512, 256, 512, 128); c.fillStyle = '#3d3b37'; c.font = 'bold 34px sans-serif'; c.fillText('VIADUCTO CÉSAR GAVIRIA TRUJILLO', 768, 322); });
}
/* el ladrillo de la plazoleta: aparejo a soga, se repite cada 3,2 × 1,6 m */
function texLadrillo() {
  const t = tex(256, 128, (c, w, h) => { c.fillStyle = '#6e4034'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const x = i * 32 + (j % 2) * 16, y = j * 16, g = 104 + ((i * 7 + j * 13) % 9 + 9) % 9 * 5; c.fillStyle = `rgb(${g + 34},${(g * .62) | 0},${(g * .5) | 0})`; c.fillRect(x + 1, y + 1, 30, 14); if (x + 32 > w) c.fillRect(x - w + 1, y + 1, 30, 14); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* ── construcción ──────────────────────────────────────────────────────────────────────────────────────────────────── */
/* baranda de tubos sobre una línea de puntos [x, y, z, tx, ty]: postes cada `paso` metros y largueros a las alturas de `rails` */
function baranda(g, at, d0, d1, o) {
  const L = d1 - d0; if (L < 1) return; const NR = Math.max(1, Math.ceil(L / 5)), NP = Math.max(1, Math.round(L / o.paso));
  for (let k = 0; k <= NP; k++) { const p = at(d0 + L * k / NP); box(g, p, p[2] + o.base, o.wp, o.wp, o.h - o.base, [p[3], p[4]], o.mat, false); }
  for (let k = 0; k < NR; k++) { const a = at(d0 + L * k / NR), b = at(d0 + L * (k + 1) / NR); for (const [hr, wr, hh] of o.rails) beam(g, [a[0], a[1], a[2] + hr], [b[0], b[1], b[2] + hr], wr, hh || wr, o.mat, false); }
}
/* una línea de puntos [x, y, z] como camino: punto y tangente a la distancia d */
function camino(pts) {
  const n = pts.length, D = [0]; for (let k = 1; k < n; k++) D.push(D[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  return { tot: D[n - 1], D, at: d => { d = clamp(d, 0, D[n - 1]); let k = 1; while (k < n - 1 && D[k] < d) k++; const l = D[k] - D[k - 1] || 1, t = (d - D[k - 1]) / l, a = pts[k - 1], b = pts[k]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), (b[0] - a[0]) / l, (b[1] - a[1]) / l]; } };
}
const desv = (C, off) => d => { const p = C.at(d); return [p[0] - p[4] * off, p[1] + p[3] * off, p[2], p[3], p[4]]; };

export function buildNudo() {
  if (!NUDO.ready || !TERR.mat) return;
  const L = c => new THREE.MeshLambertMaterial({ color: c }), M = { nar: L(0xd9822b), ama: L(0xe0ae1a), horm: L(0xb3afa4), viga: L(0xa39f95), gris: L(0x8d9499), acero: L(0x6f8a80), azul: L(0x5aa3c7), oscuro: L(0x54585c), foco: new THREE.MeshBasicMaterial({ color: 0xfff3cf }) };
  const mMuro = new THREE.MeshStandardMaterial({ map: atlasMuros(), vertexColors: true, roughness: .93, metalness: 0, side: THREE.DoubleSide });
  const parts = new THREE.Group(), root = new THREE.Group(); root.name = 'nudo';
  const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
  const cor = id => COR.find(c => c.id === id);

  /* 1. los muros: donde un corredor tiene muro a un lado, y los estribos de los dos puentes */
  const RUN = [];
  for (const c of COR) for (const sg of [1, -1]) { const spec = sg > 0 ? c.ml : c.mr; if (!spec) continue; let cur = null;
    for (let d = 0; ; d += PASO) { const dd = Math.min(d, c.L), R = sg > 0 ? c.rl(dd) : c.rr(dd), on = c.f(dd) >= 1 && R < .75;
      if (on) { const q = c.en(dd), w = c.w(dd), nx = -q[3] * sg, ny = q[2] * sg, x = q[0] + nx * w, y = q[1] + ny * w; (cur || (cur = { spec, st: [] })).st.push({ x, y, nx, ny, zi: c.z(dd), zo: gz(x + nx * (TH + .5), y + ny * (TH + .5)) }); } else if (cur) { RUN.push(cur); cur = null; }
      if (d >= c.L) break; }
    if (cur) RUN.push(cur); }
  /* estribo: un muro de través en el extremo de una plataforma (p, hacia el vano t), de medio ancho hw */
  const estribo = (p, tx, ty, hw, zi, b) => { const st = [], n = Math.ceil(hw * 2 / PASO); for (let k = 0; k <= n; k++) { const o = -hw + hw * 2 * k / n, x = p[0] - ty * o + tx * .15, y = p[1] + tx * o + ty * .15; st.push({ x, y, nx: tx, ny: ty, zi: zi - .12, zo: Math.min(zi - .12, gz(x + tx * 1.1, y + ty * 1.1)) }); } RUN.push({ spec: { b, pret: 0, estribo: 1 }, st }); };
  const EA = eje(V.c8a), EB = eje(V.c8b), EP = eje(V.pte);
  { const o = cor('c8o'), e = cor('c8e'), qo = o.en(o.L), qe = e.en(0); estribo([qo[0], qo[1]], qo[2], qo[3], 9.2, o.z(o.L), 3); estribo([qe[0], qe[1]], -qe[2], -qe[3], 9.2, e.z(0), 3);
    const s = cor('avS'), n = cor('avS2'), qs = s.en(s.L), qn = n.en(0); estribo([qs[0], qs[1]], qs[2], qs[3], 6.2, s.z(s.L), 3); estribo([qn[0], qn[1]], -qn[2], -qn[3], 6.2, n.z(0), 3); }
  const bm = new Buf(), SEG = [];
  for (const r of RUN) { const st = r.st, sp = r.spec; let s = 0;
    for (let k = 0; k < st.length; k++) { const e = st[k]; if (k) s += Math.hypot(e.x - st[k - 1].x, e.y - st[k - 1].y); e.s = s; e.lo = Math.min(e.zi, e.zo); e.hi = Math.max(e.zi, e.zo); e.zt = e.hi + sp.pret; e.m = e.hi - e.lo > .3; }
    for (let k = 0; k < st.length - 1; k++) { const a = st[k], b = st[k + 1]; if (!a.m && !b.m) continue; SEG.push([a.x, a.y, b.x, b.y]); NUDO.muros += Math.hypot(b.x - a.x, b.y - a.y);
      const ua = a.s / 40, ub = b.s / 40, a1 = [a.x + a.nx * TH, a.y + a.ny * TH], b1 = [b.x + b.nx * TH, b.y + b.ny * TH], va = (a.zt - a.lo) / 5, vb = (b.zt - b.lo) / 5, v0 = uvB(sp.b, -.07);
      bm.quad([a.x, a.y, a.lo - .4], [b.x, b.y, b.lo - .4], [b.x, b.y, b.zt], [a.x, a.y, a.zt], [ua, v0, ub, v0, ub, uvB(sp.b, vb), ua, uvB(sp.b, va)]);
      bm.quad([b1[0], b1[1], b.lo - .4], [a1[0], a1[1], a.lo - .4], [a1[0], a1[1], a.zt], [b1[0], b1[1], b.zt], [ub, v0, ua, v0, ua, uvB(sp.b, va), ub, uvB(sp.b, vb)]);
      bm.quad([a.x, a.y, a.zt], [b.x, b.y, b.zt], [b1[0], b1[1], b.zt], [a1[0], a1[1], a.zt], [ua, uvB(3, .52), ub, uvB(3, .52), ub, uvB(3, .58), ua, uvB(3, .58)]); }
    for (const k of [0, st.length - 1]) { const e = st[k]; if (!e.m) continue; bm.quad([e.x, e.y, e.lo - .4], [e.x + e.nx * TH, e.y + e.ny * TH, e.lo - .4], [e.x + e.nx * TH, e.y + e.ny * TH, e.zt], [e.x, e.y, e.zt], [0, uvB(3, .2), .01, uvB(3, .2), .01, uvB(3, .3), 0, uvB(3, .3)]); }
    /* baranda naranja sobre el muro del lado alto */
    if (sp.bar) { let a = -1; for (let k = 0; k <= st.length; k++) { const ok = k < st.length && st[k].m; if (ok && a < 0) a = k; if (!ok && a >= 0) { if (k - a >= 3) { const C = camino(st.slice(a, k).map(e => [e.x + e.nx * TH / 2, e.y + e.ny * TH / 2, e.zt])); baranda(parts, C.at, 0, C.tot, { base: 0, h: 1.05, paso: 2, wp: .08, rails: [[1.02, .09], [.68, .06], [.36, .06]], mat: M.nar }); } a = -1; } } } }
  /* el murete de concreto al pie del talud de occidente, del puente de la calle 8 hacia el viaducto */
  { const c = cor('av'); let a = null; for (let d = 60; d <= 119.01; d += 2) { const q = c.en(d), w = c.w(d) + .05, b = { x: q[0] - q[3] * w, y: q[1] + q[2] * w, nx: -q[3], ny: q[2], z0: c.z(d), zt: c.z(d) + 1.35 * smooth(60, 72, d), s: d };
      if (a) { const ua = a.s / 40, ub = b.s / 40, v0 = uvB(3, 0), a1 = [a.x + a.nx * .3, a.y + a.ny * .3], b1 = [b.x + b.nx * .3, b.y + b.ny * .3];
        bm.quad([a.x, a.y, a.z0 - .3], [b.x, b.y, b.z0 - .3], [b.x, b.y, b.zt], [a.x, a.y, a.zt], [ua, v0, ub, v0, ub, uvB(3, (b.zt - b.z0) / 5), ua, uvB(3, (a.zt - a.z0) / 5)]);
        bm.quad([a.x, a.y, a.zt], [b.x, b.y, b.zt], [b1[0], b1[1], b.zt], [a1[0], a1[1], a.zt], [ua, uvB(3, .52), ub, uvB(3, .52), ub, uvB(3, .58), ua, uvB(3, .58)]);
        bm.quad([b1[0], b1[1], b.z0 - .3], [a1[0], a1[1], a.z0 - .3], [a1[0], a1[1], a.zt], [b1[0], b1[1], b.zt], [ub, v0, ua, v0, ua, uvB(3, (a.zt - a.z0) / 5), ub, uvB(3, (b.zt - b.z0) / 5)]); NUDO.muros += 2; }
      a = b; } }
  { const m = bm.mesh(mMuro, true); if (m) { m.name = 'muros'; NUDO.tri += bm.i.length / 3; root.add(m); } }

  /* 2. el suelo fino: una malla de 2 m con el material del relieve allí donde manda la explanada. Los nudos a menos de 1 m del borde
     de una plataforma se corren hasta él; las celdas que corta un muro se quitan y en su lugar van dos franjas, una a cada lado */
  { const x0 = Math.floor(PAD.x0 / PS) * PS, y0 = Math.floor(PAD.y0 / PS) * PS, nx = Math.ceil((PAD.x1 - x0) / PS) + 1, ny = Math.ceil((PAD.y1 - y0) / PS) + 1, nv = nx * ny;
    const pos = new Array(nv * 3).fill(0), col = new Array(nv * 3).fill(0), idx = [], wd = new Float32Array(nv), c3 = [0, 0, 0], VERDE = [lin(.3), lin(.44), lin(.2)], GRIS = [lin(.36), lin(.36), lin(.35)];
    const tinte = (x, y, z, w, pl) => { groundColor(x, y, z, 0, c3); const t = clamp(w * 2 - .6, 0, 1), b = pl ? GRIS : VERDE; return [lerp(lin(c3[0]), b[0], t), lerp(lin(c3[1]), b[1], t), lerp(lin(c3[2]), b[2], t)]; };
    const pinta = (q, x, y, z, w, pl) => { const t = tinte(x, y, z, w, pl); col[q * 3] = t[0]; col[q * 3 + 1] = t[1]; col[q * 3 + 2] = t[2]; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i; let x = x0 + i * PS, y = y0 + j * PS; const w = wd[q] = EXP.dominio(x, y);
      if (w > 0) { let be = 1, sx = x, sy = y; for (const c of COR) { const b = c.bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); if (c.qx || c.qr < .5 || c.f(c.qd) <= .5) continue; const wc = c.w(c.qd), e = Math.abs(c.qr - wc); if (e < be) { be = e; const k = wc / c.qr; sx = c.qfx + (x - c.qfx) * k; sy = c.qfy + (y - c.qfy) * k; } } x = sx; y = sy; }
      const z = w > 0 ? gz(x, y) : 0; pos[q * 3] = x; pos[q * 3 + 1] = z; pos[q * 3 + 2] = -y; if (w > 0) pinta(q, x, y, z, w, enPlat(x, y, -.2)); }
    const cortada = new Uint8Array((nx - 1) * (ny - 1));
    for (const s of SEG) { const i0 = Math.max(0, Math.floor((Math.min(s[0], s[2]) - 2.5 - x0) / PS)), i1 = Math.min(nx - 2, Math.floor((Math.max(s[0], s[2]) + 2.5 - x0) / PS)), j0 = Math.max(0, Math.floor((Math.min(s[1], s[3]) - 2.5 - y0) / PS)), j1 = Math.min(ny - 2, Math.floor((Math.max(s[1], s[3]) + 2.5 - y0) / PS)), sx = s[2] - s[0], sy = s[3] - s[1], l2 = sx * sx + sy * sy || 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { let hit = false; for (const [u, v] of [[.5, .5], [0, 0], [1, 0], [0, 1], [1, 1]]) { const k = (j + v) * nx + i + u, cx = u === .5 ? x0 + (i + .5) * PS : pos[k * 3], cy = u === .5 ? y0 + (j + .5) * PS : -pos[k * 3 + 2], t = clamp(((cx - s[0]) * sx + (cy - s[1]) * sy) / l2, 0, 1); if (Math.hypot(s[0] + sx * t - cx, s[1] + sy * t - cy) < (u === .5 ? PS * .73 : .5)) hit = true; } if (hit) cortada[j * (nx - 1) + i] = 1; } }
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i, k1 = k + 1, kn = k + nx, kd = kn + 1; if (cortada[j * (nx - 1) + i] || !(wd[k] > 0 || wd[k1] > 0 || wd[kn] > 0 || wd[kd] > 0)) continue;
      for (const q of [k, k1, kn, kd]) if (!(wd[q] > 0)) { const x = pos[q * 3], y = -pos[q * 3 + 2]; pos[q * 3 + 1] = gz(x, y); pinta(q, x, y, pos[q * 3 + 1], 0, false); wd[q] = 1e-6; }
      const zc = gz((pos[k * 3] + pos[k1 * 3] + pos[kn * 3] + pos[kd * 3]) / 4, -(pos[k * 3 + 2] + pos[k1 * 3 + 2] + pos[kn * 3 + 2] + pos[kd * 3 + 2]) / 4);
      if (Math.abs((pos[k * 3 + 1] + pos[kd * 3 + 1]) / 2 - zc) <= Math.abs((pos[k1 * 3 + 1] + pos[kn * 3 + 1]) / 2 - zc)) idx.push(k, k1, kd, k, kd, kn); else idx.push(k, k1, kn, k1, kd, kn);
      NUDO.celdas++; }
    /* franjas junto a los muros: tres metros a cada lado, con sus filas a la cota de su lado */
    const FILAS = [-3.4, -2.2, -1.1, -.02, TH + .02, TH + 1.1, TH + 2.2, TH + 3.4];
    for (const r of RUN) { const st = r.st, base = pos.length / 3; if (!st.some(e => e.m)) continue;
      for (const e of st) { let prev = e.zo; for (let q = 0; q < 8; q++) { const o = FILAS[q], x = e.x + e.nx * o, y = e.y + e.ny * o; let z = q === 3 ? e.zi : q === 4 ? e.zo : gz(x, y);
          if (q < 3 && Math.abs(z - e.zi) > .7) z = e.zi; if (q > 4 && Math.abs(z - prev) > 1.2) z = prev; if (q >= 4) prev = z; if (r.spec.estribo && q < 4) z = e.zi + .12;
          pos.push(x, z + .03, -y); const t = tinte(x, y, z, 1, q < 4 && !r.spec.estribo); col.push(t[0], t[1], t[2]); } }
      for (let k = 0; k < st.length - 1; k++) { const a = st[k], b = st[k + 1]; if (!(a.m || b.m || (k > 0 && st[k - 1].m) || (k < st.length - 2 && st[k + 2].m))) continue;
        for (const q of [0, 1, 2, 4, 5, 6]) { const v0 = base + k * 8 + q, v1 = base + (k + 1) * 8 + q, v2 = v1 + 1, v3 = v0 + 1;
          const ax = pos[v1 * 3] - pos[v0 * 3], az = pos[v1 * 3 + 2] - pos[v0 * 3 + 2], bx = pos[v3 * 3] - pos[v0 * 3], bz = pos[v3 * 3 + 2] - pos[v0 * 3 + 2]; if (az * bx - ax * bz > 0) idx.push(v0, v1, v2, v0, v2, v3); else idx.push(v0, v2, v1, v0, v3, v2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -8; m.userData.keep = true; m.name = 'suelo'; NUDO.tri += idx.length / 3; root.add(m); }

  /* 3. el pasto: los taludes (una banda a cada lado de cada corredor, de su borde a donde acaba el talud o empieza otra calzada,
     una casa o una calle de las de arriba) y las isletas */
  const BP = new Buf(), XY = [];
  const ajena = (x, y) => { const c = nearRoad(x, y, 4, 14); return !!c && c.d < c.hw + 2.2 && !enPlat(c.px, c.py, .6); };
  const libre = (x, y) => !enPlat(x, y, .3) && !enCasa(x, y) && !ajena(x, y);
  const tri = (a, b, c) => { const ax = XY[a * 2], ay = XY[a * 2 + 1]; if ((XY[b * 2] - ax) * (XY[c * 2 + 1] - ay) - (XY[b * 2 + 1] - ay) * (XY[c * 2] - ax) > 0) BP.i.push(a, b, c); else BP.i.push(a, c, b); NUDO.pasto++; };
  const mata = (x, y, z, borde) => { const n1 = vnoise(x / 3.1 + 5.3, y / 3.1), n2 = vnoise(x / 9 + 1.7, y / 9 + 4.2), g = .84 + .26 * n2 + .14 * n1; XY.push(x, y); return BP.v([x, y, z + (borde ? .07 : .16 + .1 * n1)], x / 6, y / 6, [g * 1.02, g * 1.2, g * .8]); };
  for (const c of COR) for (const sg of [1, -1]) { let prev = null, pb = 0;
    for (let d = 0; d <= c.L + .01; d += 3) { const dd = Math.min(d, c.L), R = sg > 0 ? c.rl(dd) : c.rr(dd); if (c.f(dd) < 1 || R < 2) { prev = null; continue; }
      const q = c.en(dd), ux = -q[3] * sg, uy = q[2] * sg, a = c.w(dd) - .12; let o = a + .9; for (; o <= a + R + 1.5; o += .8) if (!libre(q[0] + ux * o, q[1] + uy * o)) break; let b = o - .8; if (prev) b = Math.min(b, pb + 2.2); pb = b;
      if (b - a < 1.3) { prev = null; continue; } const NC = 5, fila = [];
      for (let k = 0; k <= NC; k++) { const oo = lerp(a, b, k / NC), x = q[0] + ux * oo, y = q[1] + uy * oo; fila.push(mata(x, y, k === 0 || k === NC ? gt(x, y) : Math.max(gt(x, y), gt(x + ux * .7, y + uy * .7), gt(x - ux * .7, y - uy * .7)), k === 0 || k === NC)); }
      if (prev) for (let k = 0; k < NC; k++) { tri(prev[k], prev[k + 1], fila[k + 1]); tri(prev[k], fila[k + 1], fila[k]); } prev = fila; } }
  /* las isletas: la de oriente (dentro de los lazos), la gota de la salida, el cuchillo del ramal y la franja alta del muro */
  const ISLAS = [{ P: [3932, 4140, 3938, 4132, 3952, 4131, 3964, 4138, 3969, 4150, 3970, 4168, 3964, 4182, 3950, 4190, 3938, 4190, 3930, 4172, 3927, 4152] },
    { P: [3950, 4212, 3960, 4204, 3975, 4206, 3984, 4216, 3992, 4240, 3993, 4256, 3984, 4264, 3970, 4263, 3961, 4257, 3953, 4238] },
    { P: [3966, 4292, 3974, 4300, 3986, 4320, 3990, 4338, 3984, 4337, 3972, 4318, 3964, 4300] }, { P: [3936, 4262, 3942, 4262, 3957, 4300, 3960, 4312, 3950, 4312, 3940, 4296, 3932, 4276] },
    { P: [3906, 4086, 3914, 4078, 3924, 4070, 3930, 4062, 3952, 4064, 3954, 4080, 3948, 4094, 3936, 4101, 3922, 4100, 3910, 4096] },
    /* la isleta entre los dos ramales de occidente, sobre la propia plataforma */
    { P: [3873, 4122.6, 3880, 4124.6, 3888, 4125.6, 3894, 4131.5, 3897, 4128, 3892.5, 4112, 3889, 4108, 3885, 4114.5, 3878, 4118.5, 3873, 4120.5], paso: 1, plat: true }];
  const juntoACalle = (x, y) => { const c = nearRoad(x, y, 2, 14); return !!c && c.d < c.hw + 1.1; };
  for (const I of ISLAS) { const P = I.P, ps = I.paso || PS; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = 0; k < P.length; k += 2) { x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]); y0 = Math.min(y0, P[k + 1]); y1 = Math.max(y1, P[k + 1]); }
    x0 = Math.floor(x0 / ps) * ps; y0 = Math.floor(y0 / ps) * ps; const nx = Math.ceil((x1 - x0) / ps) + 1, ny = Math.ceil((y1 - y0) / ps) + 1, id = new Int32Array(nx * ny).fill(-1);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * ps, y = y0 + j * ps; if (enPoli(x, y, P) && (I.plat ? !juntoACalle(x, y) : !enPlat(x, y, 1.4)) && !enCasa(x, y) && !ajena(x, y) && !enPoli(x, y, PLAZA_P)) id[j * nx + i] = mata(x, y, gt(x, y), false); }
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = id[j * nx + i], b = id[j * nx + i + 1], c = id[(j + 1) * nx + i + 1], d = id[(j + 1) * nx + i]; if (a >= 0 && b >= 0 && c >= 0 && d >= 0) { tri(a, b, c); tri(a, c, d); } } }
  { const m = BP.mesh(new THREE.MeshStandardMaterial({ map: texPrado(), vertexColors: true, roughness: .96, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), false, -9); if (m) { m.name = 'pasto'; NUDO.tri += BP.i.length / 3; root.add(m); } }

  /* 4. el puente de la calle 8: dos tableros de vigas de cuatro vanos, con pilas de fustes azules al borde de cada calzada y en el
     separador (los vanos de los extremos pasan sobre el talud, que sube hasta el estribo), barandas naranjas por fuera, los rótulos
     verdes de cara a quien llega del viaducto y el letrero de la viga del otro lado */
  const vigas = (E, d0, d1, offs, al) => { const n = Math.max(1, Math.round((d1 - d0) / 7)), h = al || .7; for (const off of offs) for (let k = 0; k < n; k++) { const a = lado(E, d0 + (d1 - d0) * k / n, off, 1), b = lado(E, d0 + (d1 - d0) * (k + 1) / n, off, 1); beam(parts, [a[0], a[1], a[2] - CANTO - h / 2 + .04], [b[0], b[1], b[2] - CANTO - h / 2 + .04], .5, h, M.viga); } };
  const TUBO = { base: .3, h: 1.42, paso: 2, wp: .09, rails: [[1.4, .1], [1.04, .07], [.7, .07]], mat: M.nar }, OFF5 = [-3, -1.5, 0, 1.5, 3], OFF6 = [-3.6, -2.2, -.8, .6, 2, 3.4];
  const BR = new Buf(), AV = cor('av');
  /* a qué distancia del arranque del tablero E queda el punto que cae a `o` metros del eje de la avenida (positivo: a su izquierda) */
  const dDe = (E, o) => { const f = d => { const p = E.at(d); cerca(AV, p[0], p[1]); return AV.qr * AV.qs - o; }, s0 = f(0) > 0; let lo = 0, hi = E.tot; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if ((f(m) > 0) === s0) lo = m; else hi = m; } return (lo + hi) / 2; };
  { const VG = 1, PIL = [12.3, 0, -12.3];
    for (const E of [EA, EB]) { const c = [-.3, ...PIL.map(o => dDe(E, o)), E.tot + .3].sort((a, b) => a - b); for (let k = 0; k < 4; k++) vigas(E, c[k], c[k + 1], OFF6, VG); }
    for (const o of PIL) { const a = EA.at(dDe(EA, o)), b = EB.at(dDe(EB, o)), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], zt = Math.min(a[2], b[2]) - CANTO - VG, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, px = (b[0] - a[0]) / l, py = (b[1] - a[1]) / l, hl = l / 2 + 4;
      box(parts, c, zt - .8, hl * 2, 1.2, .8, [px, py], M.horm); for (const t of [-hl + 1.3, -hl / 3 + .4, hl / 3 - .4, hl - 1.3]) { const p = [c[0] + px * t, c[1] + py * t], zg = gz(p[0], p[1]); cyl(parts, p, zg - .6, .5, .5, zt - .8 - zg + .6, M.azul, 14); } }
    /* barandas: lado sur del tablero que va al oriente, lado norte del que vuelve */
    baranda(parts, d => lado(EA, d, EA.half - .12, -1), -7, EA.tot + 7, TUBO); baranda(parts, d => lado(EB, d, EB.half - .12, -1), -7, EB.tot + 7, TUBO);
    /* rótulos verdes en la viga de borde sur, sobre la calzada que va al norte */
    const dn = dDe(EA, -5.7), ds = dDe(EB, 5.7);
    const rot = (d, u0, v0, u1, v1, an, al) => { const p = lado(EA, d, EA.half + .12, -1), tx = p[3], ty = p[4], z0 = p[2] - 1.95; BR.quad([p[0] - tx * an / 2, p[1] - ty * an / 2, z0], [p[0] + tx * an / 2, p[1] + ty * an / 2, z0], [p[0] + tx * an / 2, p[1] + ty * an / 2, z0 + al], [p[0] - tx * an / 2, p[1] - ty * an / 2, z0 + al], [u0, v0, u1, v0, u1, v1, u0, v1]); };
    rot(dn - 1.9, 0, .5, .5, 1, 3.3, 1.65); rot(dn + 1.9, .5, .5, 1, 1, 3.3, 1.65);
    /* y el letrero de la viga norte, de cara a quien baja hacia el viaducto */
    { const p = lado(EB, ds, EB.half + .12, -1), tx = p[3], ty = p[4], z0 = p[2] - 1.8, an = 7.2; BR.quad([p[0] - tx * an / 2, p[1] - ty * an / 2, z0], [p[0] + tx * an / 2, p[1] + ty * an / 2, z0], [p[0] + tx * an / 2, p[1] + ty * an / 2, z0 + .9], [p[0] - tx * an / 2, p[1] - ty * an / 2, z0 + .9], [.5, .25, 1, .25, 1, .5, .5, .5]); } }

  /* 5. el puente de la calzada del viaducto sobre el ramal del Ferrocarril: vigas, imposta amarilla y barandas naranjas */
  { vigas(EP, -.3, EP.tot + .3, OFF5);
    for (const sg of [1, -1]) { const a = lado(EP, -.2, EP.half + .06, sg), b = lado(EP, EP.tot + .2, EP.half + .06, sg); beam(parts, [a[0], a[1], a[2] - .35], [b[0], b[1], b[2] - .35], .14, .75, M.ama); baranda(parts, d => lado(EP, d, EP.half - .12, sg), -9, EP.tot + 9, TUBO); } }

  /* 6. las pasarelas */
  /* cercha de acero entre a y b (cota del piso): dos planos de cordones, montantes y diagonales, piso y arriostrado de arriba */
  const cercha = (a, b, an, al, mat) => { const dx = b[0] - a[0], dy = b[1] - a[1], Lh = Math.hypot(dx, dy), tx = dx / Lh, ty = dy / Lh, n = Math.max(2, Math.round(Lh / 2.4)), P = (f, o, dz) => [a[0] + dx * f - ty * o, a[1] + dy * f + tx * o, lerp(a[2], b[2], f) + dz];
    beam(parts, P(0, 0, -.08), P(1, 0, -.08), an - .1, .14, M.horm);
    for (const o of [-an / 2, an / 2]) { beam(parts, P(0, o, -.02), P(1, o, -.02), .14, .18, mat); beam(parts, P(0, o, al), P(1, o, al), .12, .14, mat); beam(parts, P(0, o, 1.05), P(1, o, 1.05), .05, .06, mat);
      for (let k = 0; k <= n; k++) { beam(parts, P(k / n, o, 0), P(k / n, o, al), .08, .08, mat, false); if (k < n) beam(parts, k % 2 ? P(k / n, o, al) : P(k / n, o, 0), k % 2 ? P((k + 1) / n, o, 0) : P((k + 1) / n, o, al), .07, .07, mat, false); } }
    for (let k = 0; k <= n; k += 2) beam(parts, P(k / n, -an / 2, al), P(k / n, an / 2, al), .07, .07, mat, false); };
  /* losa de concreto con su viga y barandas de tubo a los dos lados, sobre una línea de puntos [x, y, z] */
  const losa = (pts, an, bar, viga) => { const C = camino(pts); for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1]; beam(parts, [a[0], a[1], a[2] - .13], [b[0], b[1], b[2] - .13], an, .26, M.horm); if (viga) beam(parts, [a[0], a[1], a[2] - .26 - viga / 2], [b[0], b[1], b[2] - .26 - viga / 2], .55, viga, M.viga); }
    for (const o of [-an / 2 + .08, an / 2 - .08]) baranda(parts, desv(C, o), 0, C.tot, bar); return C; };
  const pila = (p, zt, r, mat) => { const zg = gz(p[0], p[1]); if (zt - zg > .6) cyl(parts, p, zg - .5, r, r, zt - zg + .5, mat || M.horm, 10); };
  const BARP = { base: 0, h: 1.1, paso: 1.8, wp: .06, rails: [[1.08, .07], [.72, .05], [.38, .05]], mat: M.nar }, BARG = { base: 0, h: 1.05, paso: 1.8, wp: .06, rails: [[1.03, .06], [.55, .05]], mat: M.gris };
  /* a) sobre los ramales de occidente: de la acera del viaducto al andén de arriba */
  { const a = [3872.9, 4138.2], b = [3866.1, 4109.1], za = Math.max(gt(a[0], a[1]) + .3, 1428.6), zb = Math.max(gt(b[0], b[1]) + .3, 1428.3), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (za + zb) / 2];
    losa([[a[0], a[1], za], m, [b[0], b[1], zb]], 2.3, BARP, .8); pila(m, m[2] - 1.0, .4);
    for (const [p, z] of [[a, za], [b, zb]]) pila(p, z - .3, .45); }
  /* b) al norte, sobre el enlace del Ferrocarril: losa de un vano */
  { const a = [3916.7, 4266.5], b = [3939.1, 4274.9], za = Math.max(gt(a[0], a[1]), 1430.1) + .2, zb = Math.max(gt(b[0], b[1]), 1430.1) + .2; losa([[a[0], a[1], za], [b[0], b[1], zb]], 2.4, BARP, .9); pila(a, za - .3, .5); pila(b, zb - .3, .5); }
  /* c) a oriente: rampa de concreto en zigzag desde la plazoleta y cercha sobre el lazo hasta la isleta */
  { const N = [[3929.8, 4123.2], [3921.3, 4130.8], [3919.2, 4129.3], [3924.4, 4124.4], [3925.6, 4121.7], [3916.7, 4120.6], [3916.8, 4118.1], [3930.9, 4119.5]], FIN = [3936, 4133.3];
    let tot = 0; const D = [0]; for (let k = 1; k < N.length; k++) D.push(tot += Math.hypot(N[k][0] - N[k - 1][0], N[k][1] - N[k - 1][1]));
    const z0 = gt(N[0][0], N[0][1]) + .15, z1 = Math.max(gt(FIN[0], FIN[1]), 1429.6) + .3, pts = N.map((p, k) => [p[0], p[1], lerp(z0, z1, D[k] / tot)]);
    losa(pts, 1.9, BARG, .45); for (let k = 1; k < pts.length; k++) pila(pts[k], pts[k][2] - .6, .32); pila([(pts[6][0] + pts[7][0]) / 2, (pts[6][1] + pts[7][1]) / 2], (pts[6][2] + pts[7][2]) / 2 - .7, .32);
    cercha(pts[7], [FIN[0], FIN[1], z1], 2, 2.2, M.acero); pila([pts[7][0] + .6, pts[7][1] + 1.2], z1 - .3, .5); pila(FIN, z1 - .3, .5);
    /* el rótulo marrón, en su poste junto a la rampa, de cara a quien sale del viaducto */
    const p = [3909.9, 4117.9], zg = gz(p[0], p[1]), rx = .957, ry = -.29, an = 3.3, al = 2.3, zr = zg + 5.6; cyl(parts, [p[0] + rx * 1.9, p[1] + ry * 1.9], zg - .3, .13, .13, 8.3, M.gris, 8); beam(parts, [p[0] - rx * 1.6, p[1] - ry * 1.6, zr + al + .12], [p[0] + rx * 1.9, p[1] + ry * 1.9, zr + al + .12], .1, .12, M.gris, false); beam(parts, [p[0] - rx * 1.6, p[1] - ry * 1.6, zr - .1], [p[0] + rx * 1.9, p[1] + ry * 1.9, zr - .1], .1, .12, M.gris, false);
    BR.quad([p[0] - rx * an / 2, p[1] - ry * an / 2, zr], [p[0] + rx * an / 2, p[1] + ry * an / 2, zr], [p[0] + rx * an / 2, p[1] + ry * an / 2, zr + al], [p[0] - rx * an / 2, p[1] - ry * an / 2, zr + al], [0, 0, .5, 0, .5, .5, 0, .5]);
    BR.quad([p[0] + rx * an / 2, p[1] + ry * an / 2, zr], [p[0] - rx * an / 2, p[1] - ry * an / 2, zr], [p[0] - rx * an / 2, p[1] - ry * an / 2, zr + al], [p[0] + rx * an / 2, p[1] + ry * an / 2, zr + al], [.52, .3, .6, .3, .6, .4, .52, .4]); }
  /* d) la cercha pegada al puente de la calle 8 por el norte */
  { const a = lado(EB, EB.tot + 1.5, EB.half + 1.6, -1), b = lado(EB, -1.5, EB.half + 1.6, -1); cercha([a[0], a[1], a[2] - .05], [b[0], b[1], b[2] - .05], 2, 2.3, M.acero); for (const p of [a, b]) pila(p, p[2] - .4, .5); }

  /* 7. la defensa de concreto del separador, del estribo del viaducto al arranque del muro */
  { const c = cor('av'), DEF_ = [[-.3, 0], [-.3, .22], [-.1, .86], [.1, .86], [.3, .22], [.3, 0]], BC = new Buf(); let pd = null;
    for (let d = 3; d <= c.L + 15; d += 3) { const q = c.en(Math.min(d, c.L)), e = Math.max(0, d - c.L), x = q[0] + q[2] * e, y = q[1] + q[3] * e, zb = gz(x, y), g = .9 + .2 * vnoise(x / 2 + 3.1, y / 2), hf = clamp((d - 3) / 5, 0, 1);
      const fd = DEF_.map(([o, dz], k) => { const s = (k === 2 || k === 3 ? 1.08 : k === 0 || k === 5 ? .66 : .9) * g; return BC.v([x - q[3] * o, y + q[2] * o, zb - .03 + (dz + .03) * hf], d / 3, dz, [.19 * s, .186 * s, .172 * s]); });
      if (pd) for (let k = 0; k < 5; k++) BC.i.push(pd[k], pd[k + 1], fd[k + 1], pd[k], fd[k + 1], fd[k]); pd = fd; }
    const m = BC.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, side: THREE.DoubleSide }), true); if (m) { m.name = 'defensa'; NUDO.tri += BC.i.length / 3; root.add(m); } }

  /* 7b. el tercer carril: las calzadas del mapa son de dos y dejan un separador ancho; aquí el asfalto sigue hasta la defensa, con su
     línea amarilla, como en la avenida */
  { const BA = new Buf(), BY = new Buf(), ways = [[3894, 4082, 3927, 4182], [3927, 4182, 3955, 4261], [3929, 4222, 3899, 4137], [3899, 4137, 3884, 4085]].map(q => via(...q)).filter(Boolean);
    /* dónde corta a una de esas calzadas la normal al eje en (x, y): distancia con signo (sg: de qué lado se busca) */
    const cruce = (x, y, nx, ny, sg) => { let best = null; for (const P of ways) for (let k = 2; k < P.length; k += 2) { const ax = P[k - 2], ay = P[k - 1], sx = P[k] - ax, sy = P[k + 1] - ay, den = sx * ny - sy * nx; if (Math.abs(den) < 1e-6) continue; const u = ((x - ax) * ny - (y - ay) * nx) / den; if (u < -.02 || u > 1.02) continue; const t = (ax + sx * u - x) * nx + (ay + sy * u - y) * ny; if (t * sg > 1 && (best === null || Math.abs(t) < Math.abs(best))) best = t; } return best; };
    const U0 = (896 + 320 * .6) / 2048, U1 = (896 + 320 * .9) / 2048, Y0 = 248.2 / 2048, Y1 = 251.4 / 2048; let prev = null;
    /* junto al estribo del viaducto, donde las calzadas del mapa aún no han empezado, el asfalto va de lado a lado */
    for (let d = -1; d <= AV.L + .01; d += 2.5) { const q = AV.en(Math.max(d, 0)), nx = -q[3], ny = q[2], junta = d < 9.5, zj = d < 1 ? AV.z(0) : null; if (d < 0) { q[0] += q[2] * d; q[1] += q[3] * d; }
      let oS = cruce(q[0], q[1], nx, ny, 1), oN = cruce(q[0], q[1], nx, ny, -1); if (junta) { oS = 12.7; oN = -12.7; } else if (oS === null || oN === null || oS > 9 || oN < -9 || oS < 4.2 || oN > -4.2) { prev = null; continue; }
      const P = (t, dz) => { const x = q[0] + nx * t, y = q[1] + ny * t; return [x, y, (zj === null ? gz(x, y) : zj) + dz]; }, cur = { d, a: P(oS - 3.42, .1), b: P(.33, .1), c: P(-.33, .1), e: P(oN + 3.42, .1), y1: P(.64, .12), y2: P(.5, .12), y3: P(-.5, .12), y4: P(-.64, .12) };
      if (prev) { const v0 = prev.d / 12, v1 = d / 12; BA.quad(prev.a, prev.b, cur.b, cur.a, [U0, v0, U1, v0, U1, v1, U0, v1]); BA.quad(prev.c, prev.e, cur.e, cur.c, [U1, v0, U0, v0, U0, v1, U1, v1]);
        BY.quad(prev.y1, prev.y2, cur.y2, cur.y1, [Y0, v0, Y1, v0, Y1, v1, Y0, v1]); BY.quad(prev.y3, prev.y4, cur.y4, cur.y3, [Y0, v0, Y1, v0, Y1, v1, Y0, v1]); }
      prev = cur; }
    for (const [B, n, fo] of [[BA, 'tercer-carril', -7], [BY, 'linea-amarilla', -10]]) { const m = B.mesh(new THREE.MeshStandardMaterial({ map: CITY.roadTex, roughness: .9, metalness: 0, polygonOffset: true, polygonOffsetFactor: fo, polygonOffsetUnits: fo * 3 }), false, 1); if (m) { m.name = n; m.userData.keep = true; NUDO.tri += B.i.length / 3; root.add(m); } } }

  /* 8. los mástiles de alumbrado del desmonte (su sitio, estimado sobre las fotos) y, de noche, el charco de luz que deja cada uno
     en las calzadas de abajo, donde las farolas de la ciudad no entran */
  { const MAST = [[3892, 4147, [[3908, 4143]]], [3899.5, 4197, [[3925, 4193]]], [3944, 4157, [[3923, 4168], [3944, 4127]]], [3864, 4104, [[3874, 4122], [3893, 4098]]], [3941, 4070, [[3927, 4102], [3958, 4078]]],
      [3974, 4248, [[3951, 4250], [3996, 4247]]], [3984, 4326, [[3986, 4304], [3962, 4304]]]], pp = [], pu = [], pi = [], hp = [];
    for (const [x, y, charcos] of MAST) { const p = [x, y], z = gz(x, y); cyl(parts, p, z - .3, .3, .16, 26, M.gris, 10); cyl(parts, p, z + 25.6, 1.1, 1.1, .22, M.gris, 12);
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832, q = [x + Math.cos(a) * 1.05, y + Math.sin(a) * 1.05]; box(parts, q, z + 25.1, .5, .34, .32, [Math.cos(a), Math.sin(a)], M.foco, false); if (k % 2 === 0) hp.push(q[0], z + 25.2, -q[1]); }
      for (const [cx, cy] of charcos) { const zc = gz(cx, cy) + .35, o = pp.length / 3, R = 23; pp.push(cx - R, zc, -(cy - R), cx + R, zc, -(cy - R), cx + R, zc, -(cy + R), cx - R, zc, -(cy + R)); pu.push(0, 0, 1, 0, 1, 1, 0, 1); pi.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
    if (PROPS.mPool && PROPS.mHalo) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2)); g.setIndex(pi); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, PROPS.mPool); m.renderOrder = 9; m.matrixAutoUpdate = false; m.name = 'charcos'; m.userData.keep = true; root.add(m);
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.computeBoundingSphere(); const h = new THREE.Points(hg, PROPS.mHalo); h.renderOrder = 10; h.matrixAutoUpdate = false; h.name = 'halos'; h.userData.keep = true; root.add(h); } }

  /* 9. las cebras: en la calle 8 a los dos lados del puente y donde los peatones cruzan el retorno y el lazo */
  { const BZ = new Buf(), cebra = (x, y, tx, ty, hw, dz) => { for (let o = -hw + .45; o <= hw - .45; o += 1.05) { const cx = x - ty * o, cy = y + tx * o, P = (s, e) => { const px = cx + tx * s - ty * e, py = cy + ty * s + tx * e; return [px, py, gz(px, py) + (dz || .2)]; }; BZ.quad(P(-1.6, -.25), P(1.6, -.25), P(1.6, .25), P(-1.6, .25), null, [.86, .86, .82]); } };
    const tA = [EA.at(0)[3], EA.at(0)[4]]; cebra(3900.5, 4205.2, tA[0], tA[1], 3.3, .5); cebra(3901.8, 4211.3, tA[0], tA[1], 3.3, .5); cebra(3958.5, 4198.3, tA[0], tA[1], 3.3, .5);
    const r = cor('ret'), qr = r.en(40), l = cor('lazo'), ql = l.en(33); cebra(qr[0], qr[1], qr[2], qr[3], 1.9); cebra(ql[0], ql[1], ql[2], ql[3], 3.3);
    /* las sendas: losa de concreto de 2 m con una junta por metro (un punto cada medio metro), pegada al suelo de diseño (el rumbo se toma a 1,5 m a cada lado, para que
       los quiebros no abran cuñas) */
    for (const S of NUDO.sendas || []) { const C = camino(S.map(p => [p[0], p[1], 0])), n = Math.max(1, Math.round(C.tot * 2)); let pa = null;
      for (let k = 0; k <= n; k++) { const d = C.tot * k / n, q = C.at(d), u = C.at(Math.max(0, d - 1.5)), v = C.at(Math.min(C.tot, d + 1.5)), l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = -(v[1] - u[1]) / l, ny = (v[0] - u[0]) / l;
        const rd = nearRoad(q[0], q[1], 4, 9); if (rd && rd.d < rd.hw + .15) { pa = null; continue; }   /* en la calzada manda la cebra */
        const fila = [1, .5, 0, -.5, -1].map(o => { const x = q[0] - nx * o, y = q[1] - ny * o; return [x, y, gt(x, y) + .12]; });   /* de derecha a izquierda: cinco puntos, que la loma no asome por el medio */
        /* donde la senda trepa un talud (más del 22 %) se lee como escalinata: huella clara y contrahuella en sombra, cada medio metro */
        if (pa) { const esc = Math.abs(fila[2][2] - pa[2][2]) > .11, g = esc ? (k % 2 ? .47 : .2) : (k & 2 ? .43 : .39); for (let i = 0; i < 4; i++) BZ.quad(pa[i], fila[i], fila[i + 1], pa[i + 1], null, [g, g * .985, g * .94]); } pa = fila; } }
    const m = BZ.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -24 }), false, 1); if (m) { m.name = 'cebras'; m.userData.keep = true; root.add(m); } }

  /* 10. la plazoleta de ladrillo del estribo: una media torta, con su bordillo por fuera, el muro curvo que separa la terraza del
     ruedo y la tarima redonda; y los rótulos */
  { const BL = new Buf(), C = []; for (let k = 0; k < PLAZA_P.length; k += 2) C.push([PLAZA_P[k], PLAZA_P[k + 1]]);
    drape(BL, C, [], .1, (x, y) => [x / 3.2, y / 1.6], 3, gt);
    for (let k = 0; k < 8; k++) { const a = C[k], b = C[k + 1]; beam(parts, [a[0], a[1], gt(a[0], a[1]) + .14], [b[0], b[1], gt(b[0], b[1]) + .14], .3, .4, M.horm, false); }
    { const Wc = [[3920, 4096.5], [3920.4, 4090.5], [3922.3, 4086.3], [3927.5, 4084], [3934, 4082.4], [3939.6, 4080.6]]; for (let k = 0; k < Wc.length - 1; k++) { const a = Wc[k], b = Wc[k + 1]; beam(parts, [a[0], a[1], gt(a[0], a[1]) + .45], [b[0], b[1], gt(b[0], b[1]) + .45], .35, 1.1, M.horm); }
      for (const f of [.42, .7]) for (let k = 1; k < 6; k++) { const m = [3930, 4084], a = C[k], b = C[k + 1], pa = [lerp(m[0], a[0], f), lerp(m[1], a[1], f)], pb = [lerp(m[0], b[0], f), lerp(m[1], b[1], f)]; beam(parts, [pa[0], pa[1], gt(pa[0], pa[1]) + .22], [pb[0], pb[1], gt(pb[0], pb[1]) + .22], .5, .36, M.horm, false); }
      const t = [3940.4, 4074.3]; cyl(parts, t, gt(t[0], t[1]) - .3, 3.6, 3.6, .85, M.horm, 20, false); }
    const ml = new THREE.MeshStandardMaterial({ map: texLadrillo(), roughness: .9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const mr = new THREE.MeshStandardMaterial({ map: texRotulos(), roughness: .8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    for (const [B, n, mt] of [[BL, 'plazoleta', ml], [BR, 'rotulos', mr]]) { const m = B.mesh(mt, false); if (m) { m.name = n; NUDO.tri += B.i.length / 3; root.add(m); } } }

  parts.traverse(o => { if (o.isMesh) NUDO.tri += 12; });
  root.add(mergeStatic(parts));
  G.scene.add(root); NUDO.group = root;
}
