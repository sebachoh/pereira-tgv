/* Puente Mosquera: el puente de la carrera 21 sobre el río Otún, por donde se sube de la avenida del Río (Pereira) a La Popa (Dosquebradas).
   Se hizo en 1924, puente vial y peatonal de estructura metálica con placa de concreto; se amplió en 1989 y fue por más de medio siglo el
   paso principal entre Pereira y Dosquebradas (en 1997 cruzaban por él unos 30 000 vehículos al día), hasta que abrió el viaducto César
   Gaviria Trujillo, 575 m río abajo.

   De dónde sale cada cosa:
   · Planta y cotas, de la cartografía 1:1.000 del IGAC (bordes de vía, muros, construcciones y drenajes con su cota): tablero de 29 m de
     largo y 16,5 m de baranda a baranda, calzada de doble sentido de 10,25 m y andenes de 3 m (occidente) y 3,25 m (oriente), casi a nivel
     entre 1 378,5 y 1 378,75 m; el agua, unos 6 m más abajo, en un cauce de 27 m entre muros. Al norte la carrera 21 sigue hacia La Popa y
     salen las dos calles 1A: la de oriente baja 2,5 m pegada al muro del río; la de occidente cae de golpe (un 28 %) entre la esquina y las
     casas. Al sur, la avenida del Río y la carrera 5.
   · Lo que se ve, de Street View: calzada de asfalto con doble línea amarilla y bordes blancos; andenes con bordillo; barandas amarillas de
     tubo con aro en las puntas; por debajo, al occidente una viga de alma llena amarilla con sus atiesadores y al oriente una celosía azul
     delante de una viga amarilla; estribos de hormigón. En la esquina noroccidental, la casa de apuestas de un piso al nivel del puente, con
     sus pisos de ladrillo bajando al río y la escalera por la calle; en la nororiental, la baranda que dobla sobre la bajada, el toldo de un
     vendedor y el muro del río con sus bancas rojas; al sur, la señal verde «VIADUCTO / MANIZALES» y los árboles grandes de la orilla.
   · Supuesto: las vigas de dentro y la pila de en medio (desde la calle no se ven bien; una estructura metálica de 1924 con vigas de 1,45 m
     de canto pide un apoyo a mitad de los 28 m), las farolas y el lecho fuera del agua, que aquí es una playa de cantos.

   El relieve del juego traía las dos orillas entre 1 y 3,5 m bajas: `padMosquera` las lleva a su cota y `buildMosquera` tiende alrededor
   del puente un suelo fino de 1,5 m (el de 6 m no sabe de muros). La ciudad (city.js) ponía aquí una losa genérica: queda fuera (`park`) y
   el puente es de este módulo, con las calles del mapa empalmadas en las dos puntas. El agua sigue siendo la del río del juego (unos 18 m
   de ancho frente a los 27 m del cauce entre muros); lo demás son playas de cantos al pie de los muros. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as MAPA, gz, groundColor } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { TRK } from './trackgfx.js';
import { lin } from './style.js';
import { tex } from './landmarks.js';
import { cyl } from './victoria.js';
import { Obra, Mascara, rnd, dentro } from './bloques.js';

export const MOSQ = { ready: false, tri: 0, plantas: 0, ocultos: 0 };

/* el marco del puente: s a lo largo del eje, de Pereira a Dosquebradas, desde la punta sur del tablero; e hacia el oriente (aguas arriba) */
const O0 = [4157.45, 3583.62], DU = [.44141, .8973], DV = [.8973, -.44141];
const xy = (s, e) => [O0[0] + DU[0] * s + DV[0] * e, O0[1] + DU[1] * s + DV[1] * e];
const loc = (x, y) => { const dx = x - O0[0], dy = y - O0[1]; return [dx * DU[0] + dy * DU[1], dx * DV[0] + dy * DV[1]]; };
const P3 = (s, e, z) => { const q = xy(s, e); return [q[0], q[1], z]; };
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const tab = T => v => { const n = T.length; if (v <= T[0][0]) return T[0][1]; if (v >= T[n - 1][0]) return T[n - 1][1]; let i = 1; while (T[i][0] < v) i++; const a = T[i - 1], b = T[i]; return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0])); };
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const DS = THREE.DoubleSide, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ───────── planta (IGAC) ───────── */
const S0 = -.2, S1 = 28.8, SS = .3, SP = 13.9;           /* puntas del tablero, cara del estribo sur y pila de en medio (supuesta) */
const sNA = e => 27.2 + .085 * e;                         /* cara del estribo norte, sesgada como la orilla */
const KW = -5.25, KE = 5, EW = -8.3, EE = 8.3, EJE = -.12;   /* bordillos, cantos del tablero y doble línea */
const ZS = .2, ZT = .32, CV = 1.45;                       /* alto del andén, losa con su carpeta y canto de las vigas */
/* rasante de la carrera 21: la avenida del Río, el tablero casi a nivel y la subida a La Popa, que baja primero hacia el norte */
const zD = tab([[-40, 1378.85], [-14, 1378.62], [-4, 1378.55], [0, 1378.55], [SP, 1378.72], [S1, 1378.65], [38, 1378.6], [48, 1378.3], [60, 1378.1], [67, 1377.8], [78, 1377.2], [85, 1376.8], [100, 1375.8]]);
/* el agua del río del juego, que baja hacia el occidente */
const ZW = tab([[-60, 1369.8], [-46, 1370.4], [-32, 1371.2], [-18, 1371.8], [-4, 1372.4], [3, 1372.67], [10, 1372.93], [17, 1373.09], [30, 1373.21], [100, 1373.23]]);
/* las orillas: pie (donde empieza el lecho) y borde de arriba. Al sur, muro bajo el puente y talud de hierba río abajo; al norte, el estribo
   y el muro de la calle 1A de oriente ([e, s]); río abajo de la esquina, las casas bajan hasta el agua */
const pieS = tab([[-100, -4.5], [-46, -4.5], [-17, -3.4], [-12.5, SS], [9.5, SS], [12, 4], [17, 7], [30, 9], [60, 15]]);
const topS = tab([[-100, -9.5], [-17, -9.5], [-12.5, SS - 1.6], [9.5, SS - 1.6], [12, 1], [100, 1]]);
const MURO = [[-100, 19.5], [-44, 20.9], [-17, 24.9], [-9.5, 26.4], [8.3, 27.9], [12.1, 30.4], [23.2, 32.7], [26.2, 33.1], [42.8, 39.8], [62.8, 48.4], [79.5, 56.1], [94.8, 64.1], [130, 80]];
const pieN = tab(MURO);
/* niveles de las calles de alrededor */
const eS = tab([[-100, -2], [-93, -1.85], [-77, -1.35], [-67, -.95], [-44, -.95], [-15, -.2], [-8.3, 0], [8.3, 0], [15, .45], [36, 1.25], [50, .85], [100, .85]]);
const zE1A = tab([[5, 1378.6], [7, 1378.55], [13.5, 1377.45], [23.5, 1376.1], [29, 1375.85], [40, 1375.9], [52, 1376.15], [80, 1376.3], [120, 1376.3]]);
const kerbE = tab([[5.8, 37.1], [13.8, 37.5], [24.2, 38.5], [29.2, 38.8], [39, 42.6], [52.7, 48.5], [72.5, 57.8], [120, 80]]);
const zW1A = tab([[-100, 1372.6], [-60, 1373.3], [-45, 1373.7], [-40, 1373.8], [-25, 1374.6], [-19.5, 1375], [-14, 1376.5], [-10.5, 1377.7], [-8, 1378.4], [-6, 1378.6]]);   /* las tablas van de menor a mayor */
const s1A = e => 42.2 + (-1.2 - e) * .2563;               /* eje de la calle 1A de occidente */

/* ───────── el relieve ───────── */
/* nivel de verdad del suelo pisable (calles, andenes, solares); z: el del juego, para lo que se deja como estaba */
function nivel(s, e, z) {
  if (s < (pieS(e) + pieN(e)) / 2) {   /* orilla sur: la avenida y la carrera 5; río arriba, las casas bajan al agua */
    const t = zD(s) + eS(e); if (e <= 9.5) return t;
    return lerp(t, lerp(t, ZW(e) + 1.2, sm((s - 1) / Math.max(1.5, pieS(e) - 1))), sm((e - 9.5) / 3));
  }
  if (e >= -9.5) {   /* orilla norte: la carrera 21 y las bocas de las dos calles 1A */
    let t = zD(s);
    if (e > 5) { const k = s < kerbE(e) + 1 ? 1 : 1 - sm((s - kerbE(e) - 1) / 14); t = lerp(t, zE1A(e), k * sm((e - 5) / 2.5)); }
    if (e < -6) { const sc = s1A(e), k = s < sc + 2.6 ? 1 : 1 - sm((s - sc - 2.6) / 15); t = lerp(t, zW1A(e), k * sm((-6 - e) / 3.5) * sm((s - 37) / 4)); }
    return t;
  }
  /* al occidente de la esquina: de la calle 1A se baja al río entre casas */
  const sc = s1A(e) - 2.6, zs = zW1A(e), f1 = pieN(e);
  if (s < sc) return lerp(ZW(e) + 1, zs, sm((s - f1) / Math.max(2, sc - f1)));
  const k = sm((s - sc - 5.2) / 12), t = lerp(zs, z, k);
  return lerp(t, zD(s), (1 - sm((-e - 8) / 12)) * sm((s - sc - 5.2) / 10));
}
/* el suelo: las calles del mapa se dibujan 8 cm por encima del relieve, así que éste va 8 cm por debajo del nivel de verdad. Los muros son
   verticales: el relieve baja detrás de ellos (en 1,6 m), y la obra los tapa */
function objetivo(s, e, z) {
  const f0 = pieS(e), f1 = pieN(e), zw = ZW(e);
  if (s > f0 && s < f1) { const d = Math.min(s - f0, f1 - s); return Math.min(z, zw + .2 + .6 * (1 - sm(d / 7))); }   /* el cauce: el lecho del juego y, al pie de las orillas, playas de cantos */
  if (s <= f0) { const t0 = topS(e), n0 = nivel(Math.min(s, t0), e, z) - .08; return s <= t0 ? n0 : lerp(n0, zw + .75, sm((s - t0) / (f0 - t0))); }
  if (e < -9.5) return nivel(s, e, z) - .08;
  const t1 = f1 + 1.6, n1 = nivel(Math.max(s, t1), e, z) - .08; return s >= t1 ? n1 : lerp(zw + .75, n1, sm((s - f1) / 1.6));
}
const peso = (s, e) => sm((s + 38) / 8) * (1 - sm((s - 80) / 12)) * (1 - sm((-e - 66) / 22)) * (1 - sm((e - lerp(28, 60, sm(s / 30))) / 20));
function terreno(x, y, z) {
  const q = loc(x, y), s = q[0], e = q[1]; if (s < -38 || s > 92 || e < -88 || e > 80) return z;
  const w = peso(s, e); return w > 0 ? lerp(z, objetivo(s, e, z), w) : z;
}
/* el suelo fino: malla de 1,5 m con el material del relieve, orientada con el puente. Debajo, el relieve de siempre (malla de 6 m) se rebaja
   hasta quedar por debajo de todo lo que haya a 9 m a la redonda */
const PS = 1.5, FS0 = -36, FS1 = 66, FE0 = -62, FE1 = 58;
const dom = (s, e) => clamp(1 - Math.max(-30 - s, s - 58, -54 - e, e - 50, 0) / 8, 0, 1);
const ANILLO = [[0, 0]]; for (const [r, m] of [[4.5, 8], [9, 12]]) for (let k = 0; k < m; k++) ANILLO.push([Math.cos(k / m * 6.2832) * r, Math.sin(k / m * 6.2832) * r]);
const CORTE = new Map();
function corte(x, y, z) {
  const fijo = x % 6 === 0 && y % 6 === 0, key = fijo ? x * 8192 + y : 0; if (fijo) { const v = CORTE.get(key); if (v !== undefined) return z + v; }
  const q = loc(x, y), wd = dom(q[0], q[1]), d = terreno(x, y, z); let r = d;
  if (wd > 0) { let m = d; for (const a of ANILLO) { const v = gz(x + a[0], y + a[1]); if (v < m) m = v; } r = lerp(d, m - .5, Math.min(1, wd * 4)); }
  if (fijo) CORTE.set(key, r - z); return r;
}
export function padMosquera() {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [s, e] of [[-38, -88], [-38, 80], [92, -88], [92, 80]]) { const p = xy(s, e); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const pad = { x0, y0, x1, y1, top: terreno, cut: corte, calles: true };
  (W.pads = W.pads || []).push(pad); MOSQ.pad = pad;
}

/* una planta puesta a mano (veg.js lee de W.forceTree el alto y la especie: 0 árbol de copa ancha, 3 guadual) */
const planta = (x, y, h, sp) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp, h }); MOSQ.plantas++; };
/* la casa de apuestas de la esquina noroccidental: su planta (marco del puente) */
const APO = [[27.4, -9.3], [39.6, -9.2], [42.4, -18.9], [27, -19]];
/* el tablero y sus dos losas de llegada: aquí el pavimento es de este módulo */
const enLosa = (x, y) => { const q = loc(x, y); return q[0] > -7.5 && q[0] < 41.5 && q[1] > -9.8 && q[1] < 9.8; };

/* ───────── antes de levantar la ciudad: fuera la losa genérica; las calles de las dos puntas ceden su tramo ───────── */
export function prepMosquera() {
  if (!W.cellPT || !W.ways) return;
  const nudo = (P, s, e) => { for (let k = 0; k < P.length / 2; k++) { const q = loc(P[k * 2], P[k * 2 + 1]); if (Math.hypot(q[0] - s, q[1] - e) < 2.6) return k; } return -1; }, hay = (P, s, e) => nudo(P, s, e) >= 0;
  const gancho = (P, k, f) => { const prev = P[k]; P[k] = (x, y) => !!(prev && prev(x, y)) || f(x, y); if (k === 'sinAnden') { const pv = P.sinAndenSeg; P.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || f(a, b) || f(c, d); } }, mueve = (P, k, s, e) => { const q = xy(s, e); P[k * 2] = q[0]; P[k * 2 + 1] = q[1]; };
  const n = MOSQ.vias = { puente: 0, fuera: 0, calles: 0, movidos: 0, rampas: 0 };
  /* El mapa termina el puente en el cauce (s 2): con el lecho rebajado, su cota oficial le daba 5,6 m de altura sobre el suelo en esa punta
     y las calles del cruce sur heredaban la rampa (3–5 m al pie del puente, 1 m a 65 m), flotando sobre muros grises por encima de una
     explanada que ya está a la cota del tablero. Toda elevación que venga de esa punta (5,6 m menos el 7 % por metro) se anula. */
  { const fin = (s, e) => 5.65 - .07 * Math.hypot(s - 2, e + 3.7);
    for (const P of W.ways) { if (!P.lift || (P.fl & 2) || P.cls === 3 || P.cls === 4) continue;
      for (let k = 0; k < P.length / 2; k++) { if (P.lift[k] < .05) continue; const q = loc(P[k * 2], P[k * 2 + 1]), f = fin(q[0], q[1]); if (f > 0 && P.lift[k] <= f + .1) { P.lift[k] = 0; n.rampas++; } } }
    if (W.junc) for (const J of W.junc) { const q = loc(J.x, J.y); if (J.lift > 0 && J.lift <= fin(q[0], q[1]) + .1) J.lift = 0; } }
  /* El cruce del sur, ya a nivel, es un nudo de calzadas dobles y ramales de un sentido a pocos metros unas de otras: el andén de cada una
     caía sobre el asfalto de la vecina. Un tramo de andén que pise la calzada de otra calle del nudo no se tiende. */
  { const Z = (x, y) => { const q = loc(x, y); return q[0] > -50 && q[0] < -3 && q[1] > -48 && q[1] < 18; };
    const nodo = W.ways.filter(P => P.cls <= 2 && !P.rio && P.hw && (() => { for (let k = 0; k < P.length; k += 2) if (Z(P[k], P[k + 1])) return true; return false; })());
    const dist = (P, x, y) => { let m = 1e9; for (let k = 0; k < P.length - 2; k += 2) { const ax = P[k], ay = P[k + 1], sx = P[k + 2] - ax, sy = P[k + 3] - ay, t = clamp(((x - ax) * sx + (y - ay) * sy) / (sx * sx + sy * sy || 1), 0, 1); m = Math.min(m, Math.hypot(ax + sx * t - x, ay + sy * t - y)); } return m; };
    const pisa = (yo, x, y) => nodo.some(P => P !== yo && !P.park && dist(P, x, y) < P.hw - .15);
    for (const P of nodo) { const pv = P.sinAndenSeg;
      P.sinAndenSeg = (a, b, c, d) => { if (pv && pv(a, b, c, d)) return true; if (!Z((a + c) / 2, (b + d) / 2)) return false; const l = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / l, ny = (c - a) / l;
        for (const f of [0, .5, 1]) for (const o of [P.hw + .3, P.hw + 1.9]) for (const sg of [1, -1]) { const x = lerp(a, c, f) + nx * o * sg, y = lerp(b, d, f) + ny * o * sg; if (pisa(P, x, y)) { n.andenes = (n.andenes || 0) + 1; return true; } }
        return false; }; } }
  for (const P of W.ways) { if (P.length < 4 || P.rio || P.park) continue;
    if ((P.fl & 2) && hay(P, 34.1, -1.7) && hay(P, 2, -3.7)) { P.park = 1; n.puente++; continue; }
    let todo = true, toca = false; for (let k = 0; k < P.length; k += 2) { if (!enLosa(P[k], P[k + 1])) todo = false; const q = loc(P[k], P[k + 1]); if (q[0] > -30 && q[0] < 60 && q[1] > -40 && q[1] < 95) toca = true; }
    if (todo) { P.park = 1; n.fuera++; continue; }   /* el tramo corto del sur y los senderos que duplican los andenes */
    if (!toca || (P.cls > 2 && P.cls !== 6)) continue;
    gancho(P, 'sinAnden', enLosa); gancho(P, 'sinCalzada', enLosa); n.calles++;
    /* la calle 1A de oriente: angosta, con el andén de las bancas entre ella y el muro del río */
    if (P.cls === 2 && hay(P, 34.1, -1.7) && hay(P, 34.9, 12.4)) {
      for (let k = 0; k < P.length / 2; k++) { const q = loc(P[k * 2], P[k * 2 + 1]); if (q[1] > 10 && q[1] < 95) { const s = Math.max(q[0], pieN(q[1]) + 1.4 + 2.2); if (s > q[0] + .05) { mueve(P, k, s, q[1]); n.movidos++; } } }
      gancho(P, 'sinAnden', (x, y) => loc(x, y)[1] < 95);
      for (const r of W.roads) if (r.P === P && r.a === 0) r.hw = 2.2;
    }
    /* la calle 1A de occidente: arranca en medio de la carrera 21; por su lado sur baja la escalera de la casa de apuestas */
    if (P.cls === 2 && hay(P, 42.2, -1.2)) gancho(P, 'sinAnden', (x, y) => loc(x, y)[1] > -21); }
  if (W.junc) for (const J of W.junc) for (const [s, e] of [[34.1, -1.7], [-1.2, -3.3]]) { const q = loc(J.x, J.y); if (Math.hypot(q[0] - s, q[1] - e) < 4.5) { J.sinAnden = true; J.plano = true; J.lift = -10; } }   /* su disco de asfalto, plano y enterrado bajo el lecho: siguiendo el suelo bajaba por el talud hasta el agua */
  /* las casas genéricas que caían sobre el puente o en la esquina de la casa de apuestas */
  if (W.bHide) for (let b = 0; b < W.nb; b++) { const q = loc(W.bCx[b], W.bCy[b]); if (dentro(q[0], q[1], APO) || (q[0] > -7 && q[0] < 41 && Math.abs(q[1]) < 9)) { if (!W.bHide[b]) MOSQ.ocultos++; W.bHide[b] = 1; } }
  /* sin árboles del mapa sobre el puente, las calles de las puntas, la esquina y el muro del río */
  const R = (s0, e0, s1, e1) => [[s0, e0], [s1, e0], [s1, e1], [s0, e1]].map(p => xy(p[0], p[1])), pd = MOSQ.pad, m = new Mascara(pd.x0, pd.y0, pd.x1, pd.y1, 2);
  m.poli(R(-8, -10.5, 42, 10.5), 0); m.poli(APO.map(p => xy(p[0], p[1])), .8); m.linea(MURO.filter(p => p[0] > 8 && p[0] < 96).map(p => xy(p[1] + 2.6, p[0])), 3.4); m.aplica();
  /* los árboles grandes de la orilla sur, el de la esquina sur oriental y las cañas al pie del muro de la calle 1A */
  for (const [s, e, h, sp] of [[-6.5, -15, 15, 0], [-7, -27, 13, 0], [1.6, 11.8, 10, 0], [27.3, 15.5, 8, 3], [29.3, 20.5, 9, 3]]) { const p = xy(s, e); planta(p[0], p[1], h, sp); }
  if (MAPA.labels && !MAPA.labels.some(l => l[0] === 'Puente Mosquera')) { const p = xy(SP, 0); MAPA.labels.push(['Puente Mosquera', p[0], p[1], 2]); }
  MOSQ.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(1924), M = {}, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .88, metalness: 0, side: DS }, o));
  const grano = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'; c.fillRect(R() * w, R() * h, 2 + R() * 9, 2 + R() * 12); } };
  /* hormigón (una vuelta son 4 m): tablas del encofrado y chorreras; el color lo pone cada paño */
  M.hor = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f2f1ec'; c.fillRect(0, 0, w, h); grano(c, w, h, 700, .03); c.fillStyle = 'rgba(40,40,30,.1)'; for (let j = 0; j < 8; j++) c.fillRect(0, j * 32 + 30, w, 1.3);
    for (let k = 0; k < 24; k++) { const l = 30 + R() * 130, g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(50,60,36,.3)'); g.addColorStop(1, 'rgba(50,60,36,0)'); c.save(); c.translate(R() * w, R() * h * .5); c.fillStyle = g; c.fillRect(0, 0, 3 + R() * 9, l); c.restore(); } })), vertexColors: true });
  /* asfalto (una vuelta son 4 m): grano, las dos rodadas de cada carril y parches */
  M.asf = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#4c4c4a'; c.fillRect(0, 0, w, h); grano(c, w, h, 2600, .04); c.fillStyle = 'rgba(15,15,15,.1)'; for (const x of [.1, .32, .58, .8]) c.fillRect(w * x, 0, w * .09, h);
    for (let k = 0; k < 7; k++) { c.fillStyle = R() < .5 ? 'rgba(20,20,20,.16)' : 'rgba(110,108,100,.1)'; c.fillRect(R() * w, R() * h, 20 + R() * 70, 14 + R() * 50); } })), roughness: .94, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  M.pin = std({ vertexColors: true, roughness: .55, metalness: .15 });
  M.raya = std({ vertexColors: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5 });
  /* andén de concreto en paños de 1 m */
  M.piso = std({ map: rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#b4b1a8'; c.fillRect(0, 0, w, h); grano(c, w, h, 120, .03); c.fillStyle = 'rgba(40,40,36,.25)'; c.fillRect(0, 0, w, 1.2); c.fillRect(0, 0, 1.2, h); })), roughness: .93, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 });
  /* ladrillo a la vista (una vuelta son 4 m: hiladas de 7,7 cm) */
  M.lad = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8f8a83'; c.fillRect(0, 0, w, h); const ch = h / 52; for (let j = 0; j < 52; j++) { const off = (j & 1) * 7; for (let i = -1; i < 19; i++) { const v = 150 + R() * 55 | 0; c.fillStyle = 'rgb(' + v + ',' + (v * .56 | 0) + ',' + (v * .43 | 0) + ')'; c.fillRect(i * 14 + off + .7, j * ch + .7, 12.6, ch - 1.4); } } grano(c, w, h, 300, .04); })), vertexColors: true });
  /* el letrero de la casa de apuestas: rojo con su nombre y azul con el de los giros. De noche se ilumina */
  const L = tex(1024, 96, (c, w, h) => { c.fillStyle = '#c8202a'; c.fillRect(0, 0, w * .62, h); c.fillStyle = '#1f4fa3'; c.fillRect(w * .62, 0, w * .38, h); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center';
    c.font = 'italic bold 70px Arial, sans-serif'; c.fillText('Apostar', w * .31, h * .54); c.font = 'bold 50px Arial, sans-serif'; c.fillText('SuperGIROS', w * .81, h * .54); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, h - 4, w, 4); });
  M.letrero = std({ map: L, emissive: 0xffffff, emissiveMap: L, emissiveIntensity: 0, roughness: .5 }); M.letrero.userData.night = .55; TRK.nightMats = (TRK.nightMats || []).concat(M.letrero);
  /* la señal verde de la esquina sur oriental */
  M.senal = std({ map: tex(256, 160, (c, w, h) => { c.fillStyle = '#16683a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f4f4f0'; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#f4f4f0'; c.textBaseline = 'middle';
    c.font = 'bold 34px Arial, sans-serif'; c.fillText('↑ VIADUCTO', 22, h * .33); c.fillText('↑ MANIZALES', 22, h * .7); }), roughness: .45, metalness: .2 });
  return M;
}

/* ───────── geometría ───────── */
const K = 4;   /* metros por vuelta de las texturas */
/* pieza recta de sección w × h entre dos puntos (vigas, tubos, barras de la celosía) */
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
/* paño vertical entre dos puntos del marco, con pie y coronación propios en cada uno; u0: dónde empieza la textura a lo largo */
function pano(B, s0, e0, s1, e1, zb0, zb1, zt0, zt1, col, u0) { const l = Math.hypot(s1 - s0, e1 - e0), u = u0 || 0; B.quad(P3(s0, e0, zb0), P3(s1, e1, zb1), P3(s1, e1, zt1), P3(s0, e0, zt0), [u / K, zb0 / K, (u + l) / K, zb1 / K, (u + l) / K, zt1 / K, u / K, zt0 / K], col); }
/* franja por estaciones: en cada s, de e0(s) a e1(s), a la cota zf(s, e) + dz; nd divisiones a lo ancho (para seguir el bombeo y las bocas) */
function franja(B, Sx, e0, e1, zf, dz, nd, col) {
  for (let k = 0; k < Sx.length - 1; k++) { const a = Sx[k], b = Sx[k + 1];
    for (let d = 0; d < nd; d++) { const ta = d / nd, tb = (d + 1) / nd, a0 = lerp(e0(a), e1(a), ta), a1 = lerp(e0(a), e1(a), tb), b0 = lerp(e0(b), e1(b), ta), b1 = lerp(e0(b), e1(b), tb);
      B.quad(P3(a, a0, zf(a, a0) + dz), P3(b, b0, zf(b, b0) + dz), P3(b, b1, zf(b, b1) + dz), P3(a, a1, zf(a, a1) + dz), [a0 / K, a / K, b0 / K, b / K, b1 / K, b / K, a1 / K, a / K], col); } } }
/* cota de lo pisable: en el tablero, su rasante; fuera, el nivel de la calle */
const zR = (s, e) => (s >= S0 && s <= S1) ? zD(s) : nivel(s, e, zD(s));

export function buildMosquera() {
  if (!MOSQ.ready) return; const O = new Obra('mosquera'), M = materiales();
  const Bh = O.buf(M.hor), Ba = O.buf(M.asf, false), Bp = O.buf(M.pin), Bk = O.buf(M.piso, false), Bl = O.buf(M.lad), Br = O.buf(M.raya, false), Bs = O.buf(M.letrero, false), Bn = O.buf(M.senal, false);
  const HOR = C('#b4b0a6'), HOS = C('#8e8b82'), SOF = C('#6c6a63'), MUR = C('#a29f97'), BOR = C('#c9c6bd'), AMA = C('#e0b22a'), AMO = C('#c19a26'), AZU = C('#2d5fa6'), ACE = C('#4c5356');
  const BLC = C('#efeee8'), AMR = C('#e5b521'), ROJ = C('#b3302b'), GRF = C('#8c8f8e'), GRC = C('#a9aba8'), VID = C('#20262b'), LAD = C('#c9b7a8'), GRI = C('#7b7f82');

  /* 0. el suelo fino, con el color y el material del relieve (la foto aérea sigue encima); junto al agua, grava y cantos */
  let fino = null;
  if (TERR.mat) { const ni = Math.round((FS1 - FS0) / PS) + 1, nj = Math.round((FE1 - FE0) / PS) + 1, nv = ni * nj, pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), wd = new Float32Array(nv), idx = [], c3 = [0, 0, 0], Z = q => pos[q * 3 + 1];
    const GRAVA = [lin(.47), lin(.46), lin(.43)];
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const q = j * ni + i, s = FS0 + i * PS, e = FE0 + j * PS, p = xy(s, e); wd[q] = dom(s, e); pos[q * 3] = p[0]; pos[q * 3 + 1] = gz(p[0], p[1]); pos[q * 3 + 2] = -p[1]; }
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const q = j * ni + i, ds = (Z(j * ni + Math.min(ni - 1, i + 1)) - Z(j * ni + Math.max(0, i - 1))) / (2 * PS), de = (Z(Math.min(nj - 1, j + 1) * ni + i) - Z(Math.max(0, j - 1) * ni + i)) / (2 * PS);
      groundColor(pos[q * 3], -pos[q * 3 + 2], Z(q), Math.min(Math.hypot(ds, de), .8), c3);
      const s = FS0 + i * PS, e = FE0 + j * PS, t = s > pieS(e) - .8 && s < pieN(e) + .8 ? 1 - sm((Z(q) - ZW(e) - .9) / 1.4) : 0; for (let c = 0; c < 3; c++) col[q * 3 + c] = lerp(lin(c3[c]), GRAVA[c], t); }
    for (let j = 0; j < nj - 1; j++) for (let i = 0; i < ni - 1; i++) { const k = j * ni + i, k1 = k + 1, kn = k + ni, kd = kn + 1; if (!(wd[k] > 0 || wd[k1] > 0 || wd[kn] > 0 || wd[kd] > 0)) continue;
      if (Math.abs(Z(k) - Z(kd)) <= Math.abs(Z(k1) - Z(kn))) idx.push(k, kn, kd, k, kd, k1); else idx.push(k, kn, k1, k1, kn, kd); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ge.setAttribute('color', new THREE.BufferAttribute(col, 3)); ge.setIndex(idx); ge.computeVertexNormals(); ge.computeBoundingSphere();
    fino = new THREE.Mesh(ge, TERR.mat); fino.receiveShadow = true; fino.matrixAutoUpdate = false; fino.renderOrder = -8; fino.userData.keep = true; fino.name = 'suelo'; MOSQ.celdas = idx.length / 6; }

  /* 1. calzada, andenes y bordillos, de la llegada sur a la boca de las calles 1A */
  const ST = [-7.5, -6, -4.5, -3, -1.5, S0, 2, 4.5, 7, 9.5, 12, SP, 16, 18.5, 21, 23.5, 26, S1, 29.4, 30, 30.6, 31.7, 33, 34.5, 36, 37.1, 37.8, 38.5, 39.5, 40.5, 41.5];
  const cw = s => s < S0 ? lerp(KW, -7, sm((-2 - s) / 4)) : s <= S1 ? KW : lerp(KW, -5.7, clamp((s - S1) / 9.7, 0, 1));
  const ceN = tab([[29.4, KE], [30, 6.4], [30.6, 7.7], [31.7, 8.8], [37.1, 8.8], [37.8, 6.6], [38.5, 4.6], [45, 4.6]]);
  const ce = s => s < S0 ? lerp(KE, 6.8, sm((-2 - s) / 4)) : s <= 29.4 ? KE : ceN(s);
  franja(Ba, ST, cw, ce, zR, .04, 6);
  /* rayas: la doble amarilla de punta a punta y los bordes blancos sobre el tablero */
  { const SR = ST.filter(s => s >= -6 && s <= 40.5), SB = ST.filter(s => s >= S0 && s <= S1), k = e => () => e;
    for (const e0 of [EJE - .2, EJE + .08]) franja(Br, SR, k(e0), k(e0 + .12), zR, .05, 1, AMR);
    for (const e0 of [KW + .18, KE - .3]) franja(Br, SB, k(e0), k(e0 + .12), zR, .05, 1, BLC); }
  /* andenes: en el tablero, de bordillo a canto; en las puntas, hasta las esquinas */
  const anden = (Sx, e0, e1) => { franja(Bk, Sx, e0, e1, zR, ZS + .02, 2); for (let k = 0; k < Sx.length - 1; k++) { const a = Sx[k], b = Sx[k + 1]; pano(Bh, a, e0(a), b, e0(b), zR(a, e0(a)) + .02, zR(b, e0(b)) + .02, zR(a, e0(a)) + ZS + .02, zR(b, e0(b)) + ZS + .02, BOR); } };
  const SW = [-7.5, -6, -4.5, -3, -1.5, S0], SBr = ST.filter(s => s >= S0 && s <= S1);
  anden(SW, cw, tab([[-7.5, -10.6], [-6, -10.6], [-2, EW], [S0, EW]])); anden(SBr, () => KW, () => EW);
  anden([-4.5, -3, -1.5, S0], ce, () => EE); anden(SBr, () => KE, () => EE);
  anden([S1, 29.2, 31, 34, 37, 38.5, 39.5, 40.2], tab([[S1, KW], [38.5, -5.7], [39.5, -6.5], [40.2, -7.2]]), tab([[S1, EW], [29.2, -9.3], [40.2, -9.2]]));
  /* la esquina nororiental: entre la baranda que dobla y el bordillo de la calle 1A */
  { const OUT = [[S1, KE], [S1, EE], [30.4, 12.1], [31.6, 13.9]], IN = [[29.4, KE], [30, 6.4], [30.6, 7.7], [31.7, 13.3]], z = p => zR(p[0], p[1]) + ZS + .02;
    for (let k = 0; k < 3; k++) { const a = OUT[k], b = OUT[k + 1], c = IN[k + 1], d = IN[k]; Bk.quad(P3(a[0], a[1], z(a)), P3(b[0], b[1], z(b)), P3(c[0], c[1], z(c)), P3(d[0], d[1], z(d)), [a[1] / K, a[0] / K, b[1] / K, b[0] / K, c[1] / K, c[0] / K, d[1] / K, d[0] / K]);
      pano(Bh, d[0], d[1], c[0], c[1], z(d) - ZS, z(c) - ZS, z(d), z(c), BOR); } }
  /* la escalera de la calle 1A de occidente, a lo largo de la casa de apuestas */
  { const A = [39.6, -9.2], B = [42.4, -18.9], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ns = (B[1] - A[1]) / -L, ne = (B[0] - A[0]) / L, N = 14, za = zR(39.9, -8.4) + ZS, zb = zW1A(-19.5) + ZS, F = (t, o) => [lerp(A[0], B[0], t) + ns * o, lerp(A[1], B[1], t) + ne * o];
    for (let k = 0; k < N; k++) { const t0 = k / N, t1 = (k + 1) / N, z = lerp(za, zb, (k + .5) / N), p = [F(t0, 0), F(t1, 0), F(t1, 1.7), F(t0, 1.7)];
      Bk.quad(P3(p[0][0], p[0][1], z), P3(p[1][0], p[1][1], z), P3(p[2][0], p[2][1], z), P3(p[3][0], p[3][1], z), null);
      const zp = k ? lerp(za, zb, (k - .5) / N) : z; Bh.quad(P3(p[0][0], p[0][1], z), P3(p[3][0], p[3][1], z), P3(p[3][0], p[3][1], zp), P3(p[0][0], p[0][1], zp), null, BOR);
      const zg = zW1A(lerp(A[1], B[1], t1)) - .1; Bh.quad(P3(p[3][0], p[3][1], z), P3(p[2][0], p[2][1], z), P3(p[2][0], p[2][1], zg), P3(p[3][0], p[3][1], zg), null, HOS); }
    for (let k = 0; k <= 7; k++) { const t = k / 7, p = F(t, 1.6), z = lerp(za, zb, clamp(t, .03, .97)); viga(Bp, P3(p[0], p[1], z), P3(p[0], p[1], z + .95), .05, .05, AMA);
      if (k < 7) { const q = F((k + 1) / 7, 1.6), z2 = lerp(za, zb, clamp((k + 1) / 7, .03, .97)); viga(Bp, P3(p[0], p[1], z + .92), P3(q[0], q[1], z2 + .92), .05, .05, AMA); } } }

  /* 2. el canto del tablero (pintado de amarillo, como sus vigas), la losa por debajo y las vigas: al occidente la de alma llena con sus
     atiesadores; al oriente la viga de fachada y, delante, la celosía azul; por dentro, cuatro vigas metálicas (supuestas) */
  const SV = [S0, 2, 4.5, 7, 9.5, 12, SP, 16, 18.5, 21, 23.5, 26, S1], zv = s => zD(s) - ZT;
  for (let k = 0; k < SV.length - 1; k++) { const a = SV[k], b = SV[k + 1];
    Bh.quad(P3(a, EW, zv(a)), P3(b, EW, zv(b)), P3(b, EE, zv(b)), P3(a, EE, zv(a)), [0, a / K, 0, b / K, 4, b / K, 4, a / K], SOF);
    for (const e of [EW, EE]) pano(Bp, a, e, b, e, zv(a), zv(b), zD(a) + ZS + .02, zD(b) + ZS + .02, AMA); }
  const span = [[S0 + .15, SP - .55], [SP + .55, S1 - .6]];
  for (const [a, b] of span) {
    /* la de occidente: alma, alas y atiesadores cada 1,6 m */
    const zt = s => zv(s), zb = s => zv(s) - CV, n = Math.max(2, Math.round((b - a) / 1.6));
    pano(Bp, a, EW + .2, b, EW + .2, zb(a), zb(b), zt(a), zt(b), AMA); viga(Bp, P3(a, EW + .2, zb(a) + .03), P3(b, EW + .2, zb(b) + .03), .42, .06, AMO); viga(Bp, P3(a, EW + .2, zt(a) - .03), P3(b, EW + .2, zt(b) - .03), .42, .06, AMO);
    for (let q = 0; q <= n; q++) { const s = lerp(a, b, q / n); for (const sg of [-1, 1]) viga(Bp, P3(s, EW + .2 + .09 * sg, zb(s) + .06), P3(s, EW + .2 + .09 * sg, zt(s) - .06), .17, .025, AMO); }
    /* la de oriente: viga de fachada y la celosía de montantes y diagonales en cruz */
    pano(Bp, a, EE - .12, b, EE - .12, zt(a) - .6, zt(b) - .6, zt(a), zt(b), AMA); Bp.quad(P3(a, EE - .12, zt(a) - .6), P3(b, EE - .12, zt(b) - .6), P3(b, EE - .4, zt(b) - .6), P3(a, EE - .4, zt(a) - .6), null, AMO);
    const ec = EE + .1, H = 1.3, np = Math.max(2, Math.round((b - a) / 1.36)), T = s => zt(s) - .06, Bo = s => zt(s) - .06 - H;
    viga(Bp, P3(a, ec, T(a)), P3(b, ec, T(b)), .14, .12, AZU); viga(Bp, P3(a, ec, Bo(a)), P3(b, ec, Bo(b)), .14, .12, AZU);
    for (let q = 0; q <= np; q++) { const s = lerp(a, b, q / np); viga(Bp, P3(s, ec, Bo(s)), P3(s, ec, T(s)), .1, .09, AZU);
      if (q < np) { const s2 = lerp(a, b, (q + 1) / np); viga(Bp, P3(s, ec, Bo(s)), P3(s2, ec, T(s2)), .07, .06, AZU); viga(Bp, P3(s, ec, T(s)), P3(s2, ec, Bo(s2)), .07, .06, AZU); } }
    /* las de dentro, oscuras, con riostras */
    for (const e of [-4.6, -1.5, 1.6, 4.7]) viga(Bp, P3(a, e, zt(a) - CV / 2), P3(b, e, zt(b) - CV / 2), .3, CV, ACE);
    for (let q = 1; q < 4; q++) { const s = lerp(a, b, q / 4); viga(Bp, P3(s, EW + .3, zt(s) - .7), P3(s, EE - .3, zt(s) - .7), .14, .9, ACE); } }

  /* 3. estribos y pila. Los estribos de hormigón llevan las vigas sobre una repisa; la pila, un muro con tajamares y su cabezal */
  const seat = s => zv(s) - CV, zbed = e => ZW(e) - 1.4;
  caj(Bh, -1.7, SS, -8.9, 8.9, zbed(0), seat(SS), HOR, 1); pano(Bh, S0 + .1, EW - .6, S0 + .1, EE + .6, seat(0), seat(0), zv(0), zv(0), HOR);
  caj(Bh, -1.7, SS, -12.5, -8.9, zbed(-10), nivel(-1.7, -10, 0) + .1, HOS, 1); caj(Bh, -1.7, SS, 8.9, 9.7, zbed(9), zR(-1, 9.3) + .1, HOS, 1);   /* las alas, a ras del andén */
  { const e0 = -9.4, e1 = 8.9, a0 = sNA(e0), a1 = sNA(e1), zt = seat(S1 - .5), zn = zbed(0);
    pano(Bh, a0, e0, a1, e1, zn, zn, zt, zt, HOR); pano(Bh, a0 + 1.7, e0, a1 + 1.7, e1, zn, zn, zt, zt, HOR); pano(Bh, a0, e0, a0 + 1.7, e0, zn, zn, zt, zt, HOR); pano(Bh, a1, e1, a1 + 1.7, e1, zn, zn, zt, zt, HOR);
    Bh.quad(P3(a0, e0, zt), P3(a1, e1, zt), P3(a1 + 1.7, e1, zt), P3(a0 + 1.7, e0, zt), null, HOR); pano(Bh, S1 - .6, EW - .6, S1 - .6, EE + .6, zt, zt, zv(S1), zv(S1), HOR); }
  { const zc = seat(SP), zp = zbed(0) + .2; caj(Bh, SP - .75, SP + .75, EW - .55, EE + .55, zc - .75, zc, HOR, 2); caj(Bh, SP - .5, SP + .5, -7.6, 7.6, zp, zc - .75, HOS, 0);
    for (const sg of [-1, 1]) { const eb = 7.6 * sg, et = 9.1 * sg; Bh.quad(P3(SP - .5, eb, zp), P3(SP, et, zp), P3(SP, et, zc - .75), P3(SP - .5, eb, zc - .75), null, HOS); Bh.quad(P3(SP + .5, eb, zp), P3(SP, et, zp), P3(SP, et, zc - .75), P3(SP + .5, eb, zc - .75), null, HOS); } }

  /* 4. barandas amarillas de tubo: postes cada 2,2 m, tres tubos y un aro en la punta sur */
  const baranda = (L, aro) => {
    const pts = []; for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 2.2)); for (let q = k ? 1 : 0; q <= m; q++) pts.push([lerp(a[0], b[0], q / m), lerp(a[1], b[1], q / m)]); }
    const zb = p => zR(p[0], p[1]) + ZS + .02;
    for (let k = 0; k < pts.length; k++) { const p = pts[k], z = zb(p); viga(Bp, P3(p[0], p[1], z), P3(p[0], p[1], z + 1.1), .08, .08, AMA);
      if (k < pts.length - 1) { const q = pts[k + 1], z2 = zb(q); for (const h of [.38, .72, 1.06]) viga(Bp, P3(p[0], p[1], z + h), P3(q[0], q[1], z2 + h), .05, .05, AMA); } }
    if (aro) { const p = pts[0], q = pts[1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), us = (p[0] - q[0]) / l, ue = (p[1] - q[1]) / l, z = zb(p), N = 7; let prev = null;
      for (let k = 0; k <= N; k++) { const a = Math.PI * k / N, c = P3(p[0] + us * Math.sin(a) * .5, p[1] + ue * Math.sin(a) * .5, z + .56 + Math.cos(a) * .5); if (prev) viga(Bp, prev, c, .05, .05, AMA); prev = c; } } };
  baranda([[S0 + .1, EW + .15], [S1 - 1, EW + .15], [29.1, -9.1]], true);
  baranda([[S0 + .1, EE - .15], [S1, EE - .15], [29.7, 9.7], [30.25, 11.3], [30.45, 12.3]], true);

  /* 5. el muro del río por la calle 1A de oriente: cara al agua, antepecho de un metro, el andén angosto y las bancas rojas */
  { const zA = e => zR(pieN(e) + 1.6, e) + .12, E = []; for (let e = 12.1; e < 94; e += 3) E.push(e); E.push(94);
    for (let k = 0; k < E.length - 1; k++) { const a = E[k], b = E[k + 1], sa = pieN(a), sb = pieN(b), za = zA(a), zb = zA(b), ta = za + 1.15, tb = zb + 1.15;
      pano(Bh, sa, a, sb, b, zbed(a) + .4, zbed(b) + .4, ta, tb, MUR); pano(Bh, sa + .4, a, sb + .4, b, za, zb, ta, tb, MUR);
      Bh.quad(P3(sa, a, ta), P3(sb, b, tb), P3(sb + .4, b, tb), P3(sa + .4, a, ta), null, BOR);
      Bk.quad(P3(sa + .4, a, za), P3(sb + .4, b, zb), P3(sb + 1.6, b, zb), P3(sa + 1.6, a, za), [a / K, 0, b / K, 0, b / K, .3, a / K, .3]);
      pano(Bh, sa + 1.6, a, sb + 1.6, b, za - .24, zb - .24, za, zb, BOR); }
    for (let e = 15; e < 70; e += 6.5) { const a = e - .8, b = e + .8, z = zA(e); viga(Bp, P3(pieN(a) + .62, a, z + .43), P3(pieN(b) + .62, b, z + .43), .45, .1, ROJ);
      for (const o of [a + .15, b - .15]) viga(Bp, P3(pieN(o) + .62, o, z), P3(pieN(o) + .62, o, z + .38), .3, .32, ROJ); }
    /* la esquina, bajo la baranda que dobla: la cara del muro hasta el andén */
    const Q = [[S1 - .6, 8.9], [29.7, 9.85], [30.25, 11.4], [pieN(12.1), 12.1]];
    for (let k = 0; k < Q.length - 1; k++) { const a = Q[k], b = Q[k + 1]; pano(Bh, a[0], a[1], b[0], b[1], zbed(a[1]) + .4, zbed(b[1]) + .4, zR(a[0], a[1]) + ZS, zR(b[0], b[1]) + ZS, MUR); } }

  /* 6. la casa de apuestas: los pisos de ladrillo que bajan al río y, al nivel del puente, el local con columnas, mostradores y su letrero */
  { const zb = ZW(-14) - .3, zf = zD(S1) + ZS, zr = zf + 2.75, zm = zr - .9, A = APO, cara = (i, z0a, z0b, z1a, z1b, B, col, u0) => { const a = A[i], b = A[(i + 1) % 4]; pano(B, a[0], a[1], b[0], b[1], z0a, z0b, z1a, z1b, col, u0); };
    cara(3, zb, zb, zr, zr, Bl, LAD); cara(2, zb, zb, zr, zr, Bl, LAD);                       /* al río y a la casa vecina: ladrillo */
    cara(1, zf - .2, zW1A(-18.9) - .15, zf, zf, Bh, GRF); cara(1, zf, zf, zr, zr, Bh, GRC);   /* por la calle 1A: zócalo y muro */
    cara(0, zf - .2, zf - .2, zf + 1.05, zf + 1.05, Bh, GRC); cara(0, zm - .05, zm - .05, zr, zr, Bh, GRC);   /* el frente, de cara a la carrera 21: antepecho y fachada alta */
    pano(Bp, A[0][0], A[0][1] - .45, A[1][0], A[1][1] - .45, zf, zf, zm, zm, VID); Bh.quad(P3(A[0][0], A[0][1], zm - .05), P3(A[1][0], A[1][1], zm - .05), P3(A[1][0], A[1][1] - .45, zm - .05), P3(A[0][0], A[0][1] - .45, zm - .05), null, GRF);
    Bh.quad(P3(A[0][0], A[0][1], zr), P3(A[1][0], A[1][1], zr), P3(A[2][0], A[2][1], zr), P3(A[3][0], A[3][1], zr), null, GRF);
    for (let i = 0; i < 4; i++) { const a = A[i], b = A[(i + 1) % 4]; pano(Bh, a[0], a[1], b[0], b[1], zr, zr, zr + .3, zr + .3, GRF); }
    /* el local: columnas y vanos con su mostrador bajo, a lo largo del frente */
    const n = 4; for (let k = 0; k <= n; k++) { const s = lerp(A[0][0] + .3, A[1][0] - .3, k / n); caj(Bp, s - .2, s + .2, -9.42, -9.1, zf, zm, GRC, 0); }
    for (let k = 0; k < n; k++) { const s0 = lerp(A[0][0] + .3, A[1][0] - .3, k / n) + .2, s1 = lerp(A[0][0] + .3, A[1][0] - .3, (k + 1) / n) - .2;
      caj(Bp, s0, s1, -9.42, -9.12, zf + 1.02, zf + 1.1, BLC, 2); }
    /* el letrero rojo y azul, de corrido por el frente y doblando la esquina */
    { const off = .07, a = A[0], b = A[1], c = A[2], L2 = Math.hypot(c[0] - b[0], c[1] - b[1]), ns = (c[1] - b[1]) / -L2, ne = (c[0] - b[0]) / L2, t = 5 / L2, d = [lerp(b[0], c[0], t), lerp(b[1], c[1], t)];
      Bs.quad(P3(a[0], a[1] + off, zm), P3(b[0], b[1] + off, zm), P3(b[0], b[1] + off, zr), P3(a[0], a[1] + off, zr), [0, 0, 1, 0, 1, 1, 0, 1]);
      Bs.quad(P3(b[0] + ns * off, b[1] + ne * off, zm), P3(d[0] + ns * off, d[1] + ne * off, zm), P3(d[0] + ns * off, d[1] + ne * off, zr), P3(b[0] + ns * off, b[1] + ne * off, zr), [0, 0, .62, 0, .62, 1, 0, 1]); }
    /* ventanas de los pisos de abajo, de cara al río */
    { const a = A[3], b = A[0], L3 = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (const z of [zb + 1.6, zb + 4.4, zf + .9]) for (let k = 0; k < 3; k++) { const t0 = (k + .25) / 3, t1 = (k + .7) / 3; Bp.quad(P3(lerp(a[0], b[0], t0) - .05, lerp(a[1], b[1], t0), z), P3(lerp(a[0], b[0], t1) - .05, lerp(a[1], b[1], t1), z), P3(lerp(a[0], b[0], t1) - .05, lerp(a[1], b[1], t1), z + 1.25), P3(lerp(a[0], b[0], t0) - .05, lerp(a[1], b[1], t0), z + 1.25), null, VID); } MOSQ.apo = L3; } }

  /* 7. la esquina nororiental: el carrito del vendedor con su toldo rosado y azul */
  { const s = 30.1, e = 9, z = zR(s, e) + ZS + .02, ROS = C('#e2629a'), AZC = C('#3f7fd0'), r = 1.05, zt = z + 2.25;
    caj(Bp, s - .4, s + .4, e - .55, e + .55, z, z + .92, BLC, 1); caj(Bp, s - .42, s + .42, e - .57, e + .57, z + .92, z + .97, ROJ, 1);
    viga(Bp, P3(s, e, z + .97), P3(s, e, zt + .3), .04, .04, GRI);
    for (let k = 0; k < 8; k++) { const a0 = k / 8 * 6.2832, a1 = (k + 1) / 8 * 6.2832; Bp.tri(P3(s, e, zt + .38), P3(s + Math.cos(a0) * r, e + Math.sin(a0) * r, zt), P3(s + Math.cos(a1) * r, e + Math.sin(a1) * r, zt), null, k & 1 ? AZC : ROS); } }

  /* 8. la señal verde de la esquina sur oriental, de cara a quien sube al puente */
  { const s = -2.6, e = 7.9, z = zR(s, e) + ZS; viga(Bp, P3(s + .1, e, z), P3(s + .1, e, z + 3.35), .08, .08, GRI);
    Bn.quad(P3(s, e - .75, z + 2.4), P3(s, e + .75, z + 2.4), P3(s, e + .75, z + 3.35), P3(s, e - .75, z + 3.35), [0, 0, 1, 0, 1, 1, 0, 1]); Bp.quad(P3(s + .04, e - .75, z + 2.4), P3(s + .04, e + .75, z + 2.4), P3(s + .04, e + .75, z + 3.35), P3(s + .04, e - .75, z + 3.35), null, GRI); }

  /* 9. farolas de brazo curvo en las dos puntas, en diagonal */
  for (const [s, e, sg] of [[-1.6, EW + .45, 1], [28.9, 7.9, -1]]) { const p = xy(s, e), z = zR(s, e) + ZS, zt = z + 8.2; cyl(O.parts, p, z - .2, .11, .08, 8.4, O.M.poste, 8);
    const a = P3(s, e, zt), b = P3(s, e + .9 * sg, zt + .45), c = P3(s, e + 2.1 * sg, zt + .35); viga(Bp, a, b, .08, .08, GRI); viga(Bp, b, c, .08, .08, GRI); viga(Bp, P3(s, e + 1.9 * sg, zt + .3), P3(s, e + 2.5 * sg, zt + .3), .28, .14, GRI);
    const l = xy(s, e + 2.2 * sg), m = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), O.M.luz); m.scale.set(1.5, .5, 1); m.position.set(l[0], zt + .18, -l[1]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); }

  const g = O.fin(), raiz = new THREE.Group(); raiz.add(g); if (fino) raiz.add(fino); G.scene.add(raiz); MOSQ.group = raiz; MOSQ.tri = O.tri + (MOSQ.celdas || 0) * 2;
  Object.assign(MOSQ, { pt: xy, loc, zD, zR, nivel, pieN, pieS });
}
