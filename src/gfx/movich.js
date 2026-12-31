/* Hotel Movich Pereira (carrera 13 n.º 15-73: avenida Circunvalar entre las calles 15 y 16), pieza por pieza.
   La planta y la piscina son las de OpenStreetMap; la altura total es la del IGAC (cubierta a
   unos 1 445 m, 44 m sobre la calle 16). Tal como se ve en Street View (2023-2025) y en la foto aérea de Esri:
   · una torre larga de estuco blanco, de 60 × 35 m, con un vacío central (dos lucernarios oscuros en la cubierta) y nueve pisos
     de habitaciones sobre el basamento; en las dos fachadas largas, nueve columnas de ventanas: bandeja y dintel de concreto
     gris, baranda negra de barrotes y dos paños de vidrio con marco de bronce separados por un machón blanco;
   · el testero de la calle 16: dos machones blancos en talud (el frente se recoge unos 4,5 m al subir) a los lados de una
     hendidura con los antepechos de los balcones apilados y un cielo raso pardo arriba; abajo, tres cajas blancas con ranuras
     de vidrio y jardineras de lenguas de suegra, y la lavandería a ras de la calle;
   · el frente a la avenida (zócalo con su terraza y toldo verde, marquesina, escalinata, vestíbulo, jardines, vía de ladrillo y
     avisos) está en movichentrada.js, y el marco y las cotas que comparten los dos, en movichbase.js;
   · detrás, la terraza de la piscina (su planta es la del mapa) con el antepecho blanco en V sobre el centro comercial.
   Lo que no se ve desde la calle es estimado: la cota de la terraza de la piscina, las alturas de piso (2,9 m) y del basamento,
   el talud de los machones y lo que hay en la cubierta. Pereira Plaza, al sur y al oriente, está en pereiraplaza.js.
   Los nombres de los avisos son los reales, en letra corriente; el emblema es un dibujo sencillo. */
import * as THREE from 'three';
import { W, gz } from '../world.js';
import { TRK } from './trackgfx.js';
import { FU, FV, XY, xy, uvm, g2, ZW, UE, UT, C, rep, P3, pano, caj, pon } from './movichbase.js';
import { VIA, HV, JARDIN, SETO, ISLA_O, ISLA_E, MATAS, ACERA, padEntrada, materialesE, calcasE, buildEntrada } from './movichentrada.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { box, cyl } from './victoria.js';
import { Obra, Mascara, corrido, caja, dentro, rnd, suelo } from './bloques.js';
import { lado, Lienzo, CURSIVA, PALO, auto } from './coomnes.js';

export const MOV = { ready: false, tri: 0, ocultos: 0, plantas: 0 };

/* cotas: arranque del estuco sobre las cajas del testero, primer piso de habitaciones, nueve pisos de 2,9 m, cubierta y antepecho; la terraza de la piscina;
   el arranque del talud y la caja central del testero. Las del frente a la avenida están en movichbase.js */
const Z1 = 1413.6, Z2 = 1417, HP = 2.9, NP = 9, ZR = Z2 + NP * HP, ZT = ZR + .8, ZP = ZR + 1.9, ZD = Z1, ZB = 1410.2, ZC = 1414.6, ZG = 1401.5;
const UF = 62.1, VS = -34.7, UR = 6.5;                                      /* testero oriental, fachada sur y fondo de la hendidura */
const uw = z => -2 + (UT + 2) * Math.max(0, z - ZB) / (ZP - ZB);            /* el frente en talud de los machones */
const MN = [-15.1, 0], MS = [VS, -22.6];                                    /* los dos machones (v) */
/* plantas del mapa: el hotel, la marquesina, la piscina y la terraza (antihoraria; su borde norte es la fachada sur de la torre) */
const FP = [[3152.3, 2926.1], [3154.5, 2927.4], [3154.8, 2929.7], [3178.7, 2926.8], [3183.5, 2926.2], [3214.9, 2922.4], [3214.6, 2920.4], [3216.2, 2920.2], [3215.2, 2911.9], [3216.7, 2911.7], [3214.9, 2896], [3213.4, 2896.2], [3212.2, 2886],
  [3165.6, 2891.2], [3165.9, 2893.4], [3158.5, 2894.3], [3150.5, 2895.4], [3148.8, 2896.5], [3149.7, 2904.2], [3151, 2904.1], [3151.2, 2906.4], [3150, 2906.5], [3151.2, 2916.1], [3152.4, 2916], [3152.7, 2918.9], [3151.4, 2919]];
const MARQ = [[3178.7, 2926.8], [3179.4, 2933], [3180.2, 2938.8], [3185, 2938.2], [3184.3, 2932.4], [3183.5, 2926.2]];
const PISC = [[3167.1, 2879.5], [3172.5, 2879.1], [3173.8, 2877.5], [3176.5, 2877.1], [3177.8, 2875.7], [3182.4, 2875.1], [3183.8, 2875.8], [3184.5, 2877], [3184.5, 2879.1], [3182, 2883], [3180.3, 2883.3], [3178.8, 2885.1], [3175.5, 2885.2], [3173.4, 2883.6],
  [3171.5, 2884], [3169.7, 2886.1], [3168.3, 2886.3], [3165.6, 2884.3], [3164.9, 2882], [3165.5, 2880.6]];
const TSE = xy(UF, VS), TSO = xy(7.9, VS);
const DECK = [[3159.1, 2867.4], [3163.9, 2871.2], [3166.7, 2870.9], [3167.9, 2869.6], [3172.8, 2869.1], [3181.5, 2858], [3188.3, 2857.4], [3199.8, 2866], [3210.2, 2873.8], [3211, 2881.8], [3211.8, 2881.8], [3212.2, 2886], TSE, TSO, [3157.8, 2888.1], [3156.3, 2888.3], [3154.5, 2872.7]];
const JARD = [[3176.5, 2868.6], [3183.2, 2860.2], [3187.6, 2859.9], [3198.6, 2868.2], [3190, 2871.5]];   /* la jardinera del vértice de la V */
/* la vía de servicio del mapa, para quitar la genérica: la dibuja movichentrada.js */
const VOSM = [[3158.4, 2957.6], [3167.3, 2939.2], [3171.9, 2935.2], [3179.4, 2933], [3184.3, 2932.4], [3195.5, 2931], [3202.9, 2932.7], [3208.9, 2936.6], [3212.7, 2941.4]];
/* la jardinera sur de la calle 16 y el patio de la lavandería */
const ISLAS = [[[-8.5, -33], [-2.2, -33], [-2.2, -25.2], [-8.5, -25.2]]], HI = .5;
const PATIO = [[-8.5, -24.6], [-2.05, -24.6], [-2.05, -13.2], [-8.5, -13.2]];
const BLA = C('#f1f0ea'), GRB = C('#aaa69b'), CON = C('#9f998c'), GRC = C('#d6d3cb'), TEC = C('#8b8c88'), OSC = C('#35322f'), MAR = C('#8a6b4c'), AZU = C('#a8dbe0'), BOR = C('#efece3'), SOM = C('#5f5b55');
const DS = THREE.DoubleSide;
const dseg = (x, y, a, b) => { const sx = b[0] - a[0], sy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * sx + (y - a[1]) * sy) / (sx * sx + sy * sy || 1))); return Math.hypot(a[0] + sx * t - x, a[1] + sy * t - y); };
const enVia = (x, y) => { for (let k = 1; k < VOSM.length; k++) if (dseg(x, y, VOSM[k - 1], VOSM[k]) < 4) return true; return false; };

/* ───────── el relieve de la entrada ───────── */
export function padMovich() { MOV.pad = padEntrada(); }

/* una mata puesta a mano (veg.js lee de W.forceTree la silueta, el alto, la especie y el resalto sobre el relieve) */
const planta = (x, y, h, sp, mas) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), Object.assign({ sp, h }, mas)); MOV.plantas++; };

/* ───────── antes de levantar la ciudad: fuera los volúmenes genéricos, la vía de servicio y los árboles del mapa; el jardín ───────── */
export function prepMovich() {
  if (!W.cellPT || !W.bHide) return; let nh = 0;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x > 3140 && x < 3225 && y > 2850 && y < 2945 && (dentro(x, y, FP) || dentro(x, y, DECK) || dentro(x, y, MARQ))) { W.bHide[b] = 1; nh++; } }
  /* la vía de servicio del mapa (asfalto de 3,5 m) la sustituye el adoquín */
  if (W.roads) W.roads.forEach(r => { if (r.cls < 5 || !r.P || r.a === undefined) return; const Q = r.P; for (let k = r.a; k <= r.b; k++) if (!enVia(Q[k * 2], Q[k * 2 + 1])) return; if (Q.movich) return; Q.movich = 1; const prev = Q.sinCalzada; Q.sinCalzada = (x, y) => (prev && prev(x, y)) || enVia(x, y); });
  const m = new Mascara(3130, 2845, 3230, 2965, 2); m.poli(FP, 1.5); m.poli(DECK, .5); m.poli(MARQ, 1); m.linea(XY(VIA), HV + 1.6); for (const Q of [PATIO, JARDIN, SETO, ISLA_O, ISLA_E]) m.poli(XY(Q), .3); m.aplica();
  /* matas: (u, v, alto, silueta, especie, cota del pie si no es el suelo) */
  const mata = (u, v, h, sp, esp, z) => { const p = xy(u, v), q = [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2]; planta(q[0], q[1], h, sp, { esp, dz: z === undefined ? 0 : z - gz(q[0], q[1]) + .1 }); };
  const enIsla = (u, v, h, sp, esp) => { const p = xy(u, v); mata(u, v, h, sp, esp, suelo(p[0], p[1]) + HI - .1); };
  for (const q of MATAS) mata(...q); for (const [u, v, h, e] of ACERA) mata(u, v, h, 0, e, g2(u, v) + .15);   /* las de la entrada y las aceras */
  for (const [u, v, h, sp, e] of [[-6.5, -27.5, 3.6, 5, 'platano'], [-4, -31, 1.8, 4, 'matorral'], [-7, -31.4, 5.5, 2, 'plumosa'], [-5, -28.6, 1.2, 4, 'arbusto']]) enIsla(u, v, h, sp, e);
  for (const [x, y, h, sp, e] of [[3181.5, 2864.5], [3187, 2862.5], [3193.5, 2867]].map(p => p.concat([6, 2, 'plumosa'])).concat([[3184, 2866, 1.4, 4, 'arbusto'], [3190, 2866, 3.2, 4, 'platano'], [3179.5, 2867.5, 1.3, 4, 'arbusto'], [3195, 2869, 1.2, 4, 'mata']])) planta(x, y, h, sp, { esp: e, dz: ZD + .4 - gz(x, y) });   /* la jardinera de la piscina */
  MOV.ocultos = nh; MOV.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(5151), M = {}, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, side: DS }, o));
  const grano = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'; c.fillRect(R() * w, R() * h, 2 + R() * 10, 2 + R() * 26); } };
  M.est = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f7f6f2'; c.fillRect(0, 0, w, h); grano(c, w, h, 260, .016); for (let k = 0; k < 9; k++) { const x = R() * w, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(90,86,76,0)'); g.addColorStop(.5, 'rgba(90,86,76,.05)'); g.addColorStop(1, 'rgba(90,86,76,0)'); c.fillStyle = g; c.fillRect(x, 0, 1 + R() * 5, h); } c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(0, 0, w, 1); })), vertexColors: true });   /* estuco: una vuelta son 3 m; el color lo pone cada paño */
  /* concreto a la vista: juntas de formaleta cada 60 cm y cada 1,2 m (una vuelta son 2,4 m) */
  M.hor = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f3f2ee'; c.fillRect(0, 0, w, h); grano(c, w, h, 520, .035); c.fillStyle = 'rgba(0,0,0,.17)'; for (let j = 0; j < 4; j++) c.fillRect(0, j * 64, w, 1.6); for (let i = 0; i < 2; i++) c.fillRect(i * 128 + ((R() * 6) | 0), 0, 1.4, h); })), vertexColors: true, roughness: .92 });
  M.techo = std({ color: 0xffffff, vertexColors: true, roughness: .85 });
  M.toldo = std({ map: rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#27805f'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, 0, 2, h); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(30, 0, 2, h); })), roughness: .8 });   /* lona verde: una vuelta es 1 m */
  M.cris = std({ color: 0xbfe0dc, transparent: true, opacity: .28, roughness: .08, metalness: .3, depthWrite: false });
  /* lenguas de suegra de las jardineras: hojas recortadas (una vuelta son 1,6 m) y el verde tupido de las jardineras (3 m) */
  M.sans = std({ map: rep(tex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); for (let k = 0; k < 46; k++) { const x = R() * w, t = (R() - .5) * 26, a = 34 + R() * 90; c.fillStyle = R() < .5 ? '#3f7a3a' : '#2f6a33'; c.beginPath(); c.moveTo(x - 4, h); c.lineTo(x + 4, h); c.lineTo(x + t, h - a); c.fill(); c.strokeStyle = '#c9c45a'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 4, h); c.lineTo(x + t, h - a); c.stroke(); } })), alphaTest: .4, roughness: .8 });
  M.jard = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#2c5a26'; c.fillRect(0, 0, w, h); const cs = ['#34602a', '#274d21', '#47752f', '#1f3f1b', '#5d8a3a', '#38693a']; for (let k = 0; k < 2600; k++) { c.fillStyle = cs[(R() * cs.length) | 0]; c.beginPath(); c.ellipse(R() * w, R() * h, 2 + R() * 5, 1.5 + R() * 3, R() * 3, 0, 6.3); c.fill(); } })), roughness: .95 });
  M.deck = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#c8b28f'; c.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const q = (R() - .5) * 16; c.fillStyle = `rgb(${224 + q},${203 + q},${168 + q})`; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } grano(c, w, h, 120, .03); })), roughness: .9 });   /* baldosa beige: una vuelta son 2 m */
  M.luc = std({ map: rep(tex(64, 64, (c, w, h) => { c.fillStyle = '#3a2620'; c.fillRect(0, 0, w, h); c.fillStyle = '#5c4236'; c.fillRect(0, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(8, 0, 20, h); })), roughness: .3, metalness: .3 });   /* lucernario oscuro con sus nervios cada 1,2 m */
  M.negro = std({ color: 0x232527, roughness: .5, metalness: .3 }); M.blan = std({ color: 0xeeede7 }); M.acero = std({ color: 0xb8bcc0, roughness: .35, metalness: .7 }); M.pintura = std({ vertexColors: true, roughness: .42, metalness: .3 });
  return materialesE(M);
}

/* ───────── calcas: ventanas, vidrieras y avisos, cada una a su tamaño, con su luz de noche ───────── */
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(6262), LZ = ['#ffd9a0', '#ffe2b4', '#f6cf96'], CONC = '#a29c8f', BRON = '#2c2620';
  const letras = (d, t, x, y, alto, col, fam, est, luz) => { for (const [c, k] of [[d.c, col], [d.e, luz === undefined ? col : luz]]) { if (!k) continue; c.fillStyle = k; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = (est || '700') + ' ' + Math.round(alto * d.sy) + 'px ' + (fam || PALO); c.fillText(t, d.X(x), d.Y(y)); } };
  const suelta = (d, t, x, y, alto, paso, col, est, luz) => t.split('').forEach((ch, i) => letras(d, ch, x + (i - (t.length - 1) / 2) * paso, y, alto, col, PALO, est, luz));
  /* el emblema: una eme de trazo fino */
  const eme = (d, x, y, a, col, luz) => { for (const [c, k] of [[d.c, col], [d.e, luz === undefined ? col : luz]]) { if (!k) continue; c.strokeStyle = k; c.lineWidth = Math.max(1.5, a * .12 * d.sx); c.lineJoin = 'miter'; c.beginPath(); c.moveTo(d.X(x - a / 2), d.Y(y)); c.lineTo(d.X(x - a / 2), d.Y(y + a * .8)); c.lineTo(d.X(x), d.Y(y + a * .25)); c.lineTo(d.X(x + a / 2), d.Y(y + a * .8)); c.lineTo(d.X(x + a / 2), d.Y(y)); c.stroke(); } };
  /* una ventana de habitación con su piso entero (2,9 m): bandeja, baranda, dos paños de vidrio y el machón, dintel. luz: qué paños están encendidos */
  const unidad = (k, w, luz, abre) => A.add(k, w, HP, 60, d => {
    d.rr(0, 0, w, HP, CONC); d.r(0, 0, w, .06, '#8f897d'); d.r(0, .41, w, .04, '#d2ccbf'); d.r(0, 2.42, w, .04, '#8f897d'); d.r(0, 2.86, w, .04, '#a59f92');
    const mw = .42, g = (w - .28 - mw) / 2;
    for (let i = 0; i < 2; i++) { const x0 = .14 + i * (g + mw), np = g > 2 ? 3 : 2, pw = (g - .05 * (np + 1)) / np, enc = (luz >> i) & 1; d.rr(x0, .45, g, 1.97, BRON);
      for (let q = 0; q < np; q++) { const x = x0 + .05 + q * (pw + .05), r = R(); d.grad(x, .5, pw, 1.87, '#52646b', '#222d33');
        if (enc || !abre || r < .45) { const cw = enc || r < .2 ? pw : pw * (.35 + R() * .4), cx = R() < .5 ? x : x + pw - cw; d.r(cx, .5, cw, 1.87, enc ? 'rgba(244,236,214,.96)' : 'rgba(232,228,218,.9)'); for (let p = cx + .06; p < cx + cw - .01; p += .09) d.r(p, .5, .02, 1.87, 'rgba(70,64,52,.13)'); }
        if (enc) d.luz(x, .5, pw, 1.87, LZ[(R() * 3) | 0]); d.r(x, 2.3, pw, .07, 'rgba(0,0,0,.28)'); }
      for (let p = x0 + .06; p < x0 + g; p += .12) d.r(p, .45, .022, .98, 'rgba(14,14,14,.5)'); d.r(x0, 1.4, g, .04, 'rgba(14,14,14,.6)'); }
    d.rr(.14 + g, .45, mw, 1.97, CONC); d.r(.14 + g, .45, .03, 1.97, 'rgba(0,0,0,.14)'); d.r(.14 + g + mw - .03, .45, .03, 1.97, 'rgba(0,0,0,.14)');
  });
  unidad('u0', 4.2, 0, 0); unidad('u1', 4.2, 1, 0); unidad('u2', 4.2, 3, 0); unidad('u3', 4.2, 0, 1); unidad('u4', 4.2, 2, 1); unidad('w0', 5, 0, 0); unidad('w1', 5, 1, 1); unidad('w2', 5, 2, 0);
  const reja = (k, w) => A.add(k, w, 1, 60, d => { for (let x = .07; x < w; x += .13) d.rr(x - .017, 0, .034, .98, '#17181a'); d.rr(0, .93, w, .06, '#17181a'); d.rr(0, .06, w, .04, '#17181a'); });
  reja('r4', 4.4); reja('r5', 5.2);
  A.add('vent', 1.2, 1.3, 56, d => { d.rr(0, 0, 1.2, 1.3, BRON); d.grad(.07, .07, .5, 1.16, '#52646b', '#222d33'); d.grad(.63, .07, .5, 1.16, '#52646b', '#222d33'); });
  /* vidrieras del basamento (np paños; enc: cuántos se encienden) */
  const vidriera = (k, w, h, np, enc, tono) => A.add(k, w, h, 40, d => { d.rr(0, 0, w, h, '#26221e'); const pw = (w - .08 * (np + 1)) / np; for (let q = 0; q < np; q++) { const x = .08 + q * (pw + .08); d.grad(x, .08, pw, h - .52, tono[0], tono[1]); d.grad(x, h - .36, pw, .28, tono[0], tono[1]); if (R() < enc) { d.luz(x, .08, pw, h - .52, LZ[(R() * 3) | 0]); d.luz(x, h - .36, pw, .28, '#caa878'); } } });
  vidriera('rest', 6, 2.6, 4, .6, ['#6d858c', '#2c3b42']);
  A.add('ranura', 7, 1.3, 40, d => { d.rr(0, 0, 7, 1.3, '#1d2023'); for (let q = 0; q < 5; q++) { d.grad(.06 + q * 1.39, .06, 1.33, 1.18, '#3d4c52', '#182024'); if (R() < .3) d.luz(.06 + q * 1.39, .06, 1.33, 1.18, '#c9a876'); } });
  A.add('cinta', 6, 1.1, 40, d => { d.rr(0, 0, 6, 1.1, '#23262a'); for (let q = 0; q < 5; q++) { d.grad(.06 + q * 1.19, .06, 1.13, .98, '#4c5d64', '#1d272c'); if (R() < .25) d.luz(.06 + q * 1.19, .06, 1.13, .98, '#d8d2c0'); } });
  A.add('balc', 7.3, 2.2, 36, d => { d.rr(0, 0, 7.3, 2.2, '#2a2622'); for (let q = 0; q < 5; q++) { const x = .08 + q * 1.444; d.grad(x, .06, 1.38, 2.06, '#46555b', '#1b2327'); if (R() < .3) d.luz(x, .06, 1.38, 2.06, '#e6c38e'); } });
  A.add('lav', 2.4, .6, 96, d => { d.rr(0, 0, 2.4, .6, '#b9c79a'); d.r(0, 0, 2.4, .04, '#8fa070'); letras(d, 'LAVANDERÍA', 1.2, .17, .3, '#4d5a34', PALO, '600', null); });
  A.add('vlav', 3, 2.2, 48, d => { d.rr(0, 0, 3, 2.2, '#2a2d30'); d.grad(.07, .07, 2.86, 2.06, '#c9c6bb', '#a9a69b'); for (let x = .12; x < 2.9; x += .11) d.r(x, .07, .02, 2.06, 'rgba(60,60,55,.35)'); });
  A.add('pvid', 1.1, 2.2, 48, d => { d.rr(0, 0, 1.1, 2.2, '#1f2225'); d.grad(.08, .08, .94, 2.04, '#44535a', '#1a2226'); d.r(.86, 1, .05, .3, '#c8c8c4'); });
  A.add('movich', 5.2, 1.9, 64, d => { eme(d, 2.6, 1.02, .9, '#55534f', '#e9e4d6'); suelta(d, 'MOVICH', 2.6, .3, .58, .82, '#55534f', '500', '#e9e4d6'); suelta(d, 'HOTELS', 2.6, .04, .17, .3, '#77746e', '400', '#a8a498'); });
  const totem = (k, pie) => A.add(k, 1.3, 3, 72, d => { d.rr(0, 0, 1.3, 3, '#2a2c2f'); eme(d, .65, 1.95, .5, '#f1efe8'); suelta(d, 'MOVICH', .65, 1.5, .2, .19, '#f1efe8', '500'); suelta(d, 'HOTELS', .65, 1.33, .07, .1, '#c9c6bd', '400');
    if (pie) { d.rr(0, 0, 1.3, .62, '#ecebe5'); letras(d, pie, .65, .36, .14, '#2a2c2f', PALO, '700', '#8a8a86'); letras(d, '→', .65, .08, .24, '#2a2c2f', PALO, '700', '#8a8a86'); } });
  totem('parq', 'PARQUEADERO');
  /* banderas: Colombia, Risaralda (verde, con sus catorce estrellas en arco) y la del hotel */
  A.add('col', 1.8, 1.2, 40, d => { d.rr(0, .6, 1.8, .6, '#f5cf1c'); d.rr(0, .3, 1.8, .3, '#1f3f95'); d.rr(0, 0, 1.8, .3, '#c8202c'); });
  A.add('ris', 1.8, 1.2, 40, d => { d.rr(0, 0, 1.8, 1.2, '#2f8a3c'); for (let k = 0; k < 14; k++) { const a = Math.PI * (.12 + .76 * k / 13); d.r(.9 - Math.cos(a) * .62 - .03, .3 + Math.sin(a) * .5 - .03, .06, .06, '#f4f4ee'); } });
  A.add('ban', 1.8, 1.2, 40, d => { d.rr(0, 0, 1.8, 1.2, '#f3f1ea'); eme(d, .9, .38, .55, '#2a2c2f', null); });
  calcasE(A, letras, suelta);
  return A;
}

/* ───────── geometría ───────── */
/* ───────── el hotel ───────── */
export function buildMovich() {
  if (!MOV.ready) return; const O = new Obra('movich'), M = materiales(), A = calcas(), cal = A.mat(.9), D = O.buf(cal, false, 1);
  TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const Be = O.buf(M.est), Bh = O.buf(M.hor), Bt = O.buf(M.toldo), Bg = O.buf(M.cris, false, 3), Bz = O.buf(M.sans, false), Bj = O.buf(M.jard, false), Bk = O.buf(M.negro), Bl = O.buf(M.luc);
  /* 1. la torre: fachadas largas (el basamento del norte está en movichentrada.js), testero oriental con su núcleo saliente y cubierta */
  pano(Bh, FU, 0, UT, 0, ZG, ZB, GRB, 2.4); pano(Be, FU, UT, UE, 0, ZW, ZP, BLA); pano(Be, FU, UT, UF, VS, ZG, ZP, BLA); pano(Be, FU, 0, UT, VS, ZG, ZB, BLA);
  pano(Be, FV, -3.9, 0, 0, ZG, ZB, BLA); pano(Be, FV, VS, -33.7, 0, ZG, ZB, BLA);
  pano(Be, FV, -2, 0, UE, ZG, ZP, BLA); pano(Be, FU, UE, UF, -2, ZG, ZP, BLA); pano(Be, FV, -10.4, -2, UF, ZG, ZP, BLA); pano(Be, FU, UF, 63.6, -10.4, ZG, ZP, BLA); pano(Be, FV, -26.2, -10.4, 63.6, ZG, ZP, BLA); pano(Be, FU, UF, 63.6, -26.2, ZG, ZP, BLA); pano(Be, FV, VS, -26.2, UF, ZG, ZP, BLA);
  { const RF = XY([[UT, VS], [UF, VS], [UF, -26.2], [63.6, -26.2], [63.6, -10.4], [UF, -10.4], [UF, -2], [UE, -2], [UE, 0], [UT, 0]]), RI = corrido(RF, -.35), cj = caja(RF);
    O.tapa(RI, null, ZT, M.techo, 6, cj, TEC); O.tapa(RF, [RI], ZP, M.techo, 6, cj, BLA); for (let k = 0; k < RI.length; k++) { const a = RI[k], b = RI[(k + 1) % RI.length]; Be.quad([a[0], a[1], ZT], [b[0], b[1], ZT], [b[0], b[1], ZP], [a[0], a[1], ZP], null, BLA); }
    /* los lucernarios del vacío central, los cuartos de máquinas, los tanques y las antenas */
    const luc = (u0, u1, v0, v1) => { const zb = ZT + .45, zr = zb + 1.5, vc = (v0 + v1) / 2, L = (u1 - u0) / 1.2; caj(Be, FU, u0 - .2, u1 + .2, v0 - .2, v1 + .2, ZT - .2, zb, GRC, 1);
      Bl.quad(P3(FU, u0, v0, zb), P3(FU, u1, v0, zb), P3(FU, u1, vc, zr), P3(FU, u0, vc, zr), [0, 0, L, 0, L, 1, 0, 1]); Bl.quad(P3(FU, u1, v1, zb), P3(FU, u0, v1, zb), P3(FU, u0, vc, zr), P3(FU, u1, vc, zr), [0, 0, L, 0, L, 1, 0, 1]);
      Bl.tri(P3(FU, u0, v1, zb), P3(FU, u0, v0, zb), P3(FU, u0, vc, zr)); Bl.tri(P3(FU, u1, v0, zb), P3(FU, u1, v1, zb), P3(FU, u1, vc, zr)); };
    luc(10, 29, -24.3, -11.3); luc(40.6, 51.4, -24.3, -11.3);
    caj(Be, FU, 30.6, 39, -24.4, -11.2, ZT, ZT + 3.4, GRC, 1); caj(Be, FU, 52.6, 59.6, -27.5, -8.5, ZT, ZT + 2.7, GRC, 1); caj(Bh, FU, 41, 44.5, -31, -27.5, ZT, ZT + 1.6, GRB, 1); caj(Bh, FU, 14, 18, -6.5, -3.5, ZT, ZT + 1.3, GRB, 1);
    for (const p of [[46.5, -6], [49.4, -6.2]]) cyl(O.parts, xy(p[0], p[1]), ZT, 1.15, 1.15, 2.1, O.M.blanco, 14);
    for (const [u, v, z, h] of [[4, -4, ZP, 4.2], [4.2, -31, ZP, 3.6], [34, -18, ZT + 3.4, 5.5], [36, -16, ZT + 3.4, 3.2], [56, -20, ZT + 2.7, 4]]) cyl(O.parts, xy(u, v), z, .05, .03, h, O.M.poste, 5, false); }

  /* 2. las ventanas: nueve columnas (las de los extremos, más anchas) por nueve pisos en cada fachada larga; cada una con su
     bandeja de concreto, sus dos aletas y su baranda. En el testero oriental, las ventanas pequeñas de la franja remetida y del núcleo */
  { const US = [[4.3, 5, 'w']]; for (let j = 0; j < 7; j++) US.push([11.33 + j * 6.233, 4.2, 'u']); US.push([54.9, 5, 'w']);
    const Rf = rnd(909), cual = t => { const r = Rf(); return t === 'u' ? (r < .34 ? 'u0' : r < .58 ? 'u3' : r < .74 ? 'u1' : r < .88 ? 'u4' : 'u2') : (r < .5 ? 'w0' : r < .75 ? 'w1' : 'w2'); };
    for (const [v, sg] of [[0, 1], [VS, -1]]) for (const [u0, w, t] of US) for (let k = 0; k < NP; k++) { const zf = Z2 + k * HP, uc = u0 + w / 2;
      pon(D, A, FU, cual(t), uc, zf - .35, v + sg * .03, w, sg > 0); caj(Be, FU, u0 - .08, u0 + w + .08, Math.min(v, v + sg * .55), Math.max(v, v + sg * .55), zf - .35, zf + .08, CON, 2); for (const u of [u0 - .08, u0 + w - .06]) caj(Be, FU, u, u + .14, Math.min(v, v + sg * .46), Math.max(v, v + sg * .46), zf + .08, zf + HP - .35, CON, 0);
      pon(D, A, FU, t === 'w' ? 'r5' : 'r4', uc, zf + .08, v + sg * .5, w + .16, sg > 0); }
    for (let k = 0; k < NP; k++) { const zf = Z2 + k * HP; pon(D, A, FU, 'vent', 61.3, zf + .8, -1.97, 1, true); pon(D, A, FV, 'vent', -18.3, zf + .8, 63.63, 1.2); } }

  /* 3. el testero de la calle 16: los dos machones en talud, la hendidura con sus balcones y, abajo, las tres cajas */
  { const LT = Math.hypot(UT + 2, ZP - ZB), pS = (v, z) => P3(FU, uw(z) - .04, v, z);
    for (const [va, vb] of [MN, MS]) {
      Be.quad(P3(FU, -2, vb, ZB), P3(FU, -2, va, ZB), P3(FU, UT, va, ZP), P3(FU, UT, vb, ZP), [vb / 3, 0, va / 3, 0, va / 3, LT / 3, vb / 3, LT / 3], BLA);                                  /* el frente en talud */
      for (const v of [va, vb]) { const dentroH = v === MN[0] || v === MS[1], u1 = dentroH ? UR : UT; Be.quad(P3(FU, -2, v, ZB), P3(FU, u1, v, ZB), P3(FU, u1, v, ZP), P3(FU, UT, v, ZP), [-2 / 3, 0, u1 / 3, 0, u1 / 3, 12, UT / 3, 12], BLA); }   /* los costados */
      Be.quad(P3(FU, -2, va, ZB), P3(FU, UR, va, ZB), P3(FU, UR, vb, ZB), P3(FU, -2, vb, ZB), null, GRC);                                                                                     /* el vuelo sobre las cajas */
    }
    /* el único aviso de la torre: arriba del machón norte, pegado a la esquina de la Circunvalar */
    { const vc = -2.7, z0 = ZP - 4.1; D.quad(pS(vc + 1.8, z0), pS(vc - 1.8, z0), pS(vc - 1.8, z0 + 1.32), pS(vc + 1.8, z0 + 1.32), A.uv('movich')); }
    pano(Be, FV, MS[1], MN[0], UR, ZC, ZP, OSC);
    for (let k = 0; k < NP; k++) { const zf = Z2 + k * HP, z0 = zf - .25, z1 = zf + .95, u0 = uw(z0) + 1.4, u1 = uw(z1) + 1.4;
      Be.quad(P3(FU, u0, MN[0], z0), P3(FU, u0, MS[1], z0), P3(FU, u1, MS[1], z1), P3(FU, u1, MN[0], z1), null, BLA); Be.quad(P3(FU, u0, MS[1], z0), P3(FU, u0, MN[0], z0), P3(FU, UR, MN[0], z0), P3(FU, UR, MS[1], z0), null, SOM); pon(D, A, FV, 'balc', (MN[0] + MS[1]) / 2, zf + .05, UR - .03, 7.3, true); }
    { const z = ZP - 1.3, u = uw(z); Be.quad(P3(FU, u, MN[0], z), P3(FU, u, MS[1], z), P3(FU, UT, MS[1], ZP), P3(FU, UT, MN[0], ZP), null, BLA); Be.quad(P3(FU, u, MS[1], z), P3(FU, u, MN[0], z), P3(FU, UR, MN[0], z), P3(FU, UR, MS[1], z), null, MAR); }
    const gW = g2(-3, -19);
    for (const [v0, v1, uf, zt] of [[-11.2, -3.9, -2, ZB], [-23.7, -14.1, -2.8, ZC], [-33.7, -26, -2, ZB]]) { const vc = (v0 + v1) / 2, w = v1 - v0;
      caj(Be, FV, v0, v1, uf, UR, ZG, zt, BLA, zt > ZB ? 1 : 0); pon(D, A, FV, 'ranura', vc, 1407.05, uf - .03, w - .8, true);
      caj(Be, FV, v0 + .3, v1 - .3, uf - .55, uf, 1406.5, 1407.05, BLA, 2); pano(Bz, FV, v0 + .4, v1 - .4, uf - .28, 1407, 1407.75, null, 1.6, .75, 1407);
      if (zt > ZB) { pon(D, A, FV, 'lav', -17.3, gW + 2.42, uf - .03, 2.4, true); pon(D, A, FV, 'vlav', -17.6, gW + .2, uf - .03, 3, true); pon(D, A, FV, 'pvid', -20.7, gW + .05, uf - .03, 1.1, true); } else pon(D, A, FV, 'cinta', vc, gW + 1.1, uf - .03, 4.4, true); }
    O.losa(XY(PATIO), null, .05, O.S.ado, 1.6); }

  /* 4. el frente a la avenida, con la marquesina, la escalinata y los jardines */
  buildEntrada(O, M, A, { D, Be, Bh, Bt, Bg, Bz, Bk });

  /* 5. la jardinera sur de la calle 16, el tótem del parqueadero y una farola */
  {
    for (const Q of ISLAS) { const P = XY(Q), n = P.length; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), za = suelo(a[0], a[1]), zb = suelo(b[0], b[1]); Bh.quad([a[0], a[1], za - .6], [b[0], b[1], zb - .6], [b[0], b[1], zb + HI], [a[0], a[1], za + HI], [0, 0, L / 2.4, 0, L / 2.4, (HI + .6) / 2.4, 0, (HI + .6) / 2.4], GRB); } O.losa(P, null, HI - .1, M.jard, 3); }
    const totem = (u, v, k, F, lejos) => { const g = F === FU ? g2(u, v) : g2(v, u); caj(Bk, F, u - .62, u + .62, v - .1, v + .1, g - .3, g + 2.9, null, 1); pon(D, A, F, k, u, g + .02, v + .13, 1.24, lejos); pon(D, A, F, k, u, g + .02, v - .13, 1.24, !lejos); };
    { const q = uvm(3240.5, 2866.5); totem(q[1], q[0], 'parq', FV, false); }                                          /* el del parqueadero, en la calle 15 */
    O.farola(xy(-6, -12.9), 4.2); }

  /* 6. la terraza de la piscina: muros blancos hasta el antepecho, piso de baldosa, la piscina con su borde, la tina redonda,
     la jardinera del vértice, asoleadoras y sombrillas; las ventanas corridas hacia la calle 16 y las vidrieras de la torre */
  { const cj = caja(DECK), n = DECK.length, borde = corrido(PISC, .4);
    for (let k = 0; k < n; k++) { const a = DECK[k], b = DECK[(k + 1) % n]; if (a === TSE && b === TSO) continue; const F = lado(a, b); pano(Be, F, 0, F.L, 0, ZG, ZD, BLA); caj(Be, F, 0, F.L, -.6, 0, ZD, ZD + 1.05, BLA, 1); }
    O.tapa(DECK, [borde], ZD, M.deck, 2, cj); O.tapa(borde, [PISC], ZD + .04, M.techo, 3, cj, BOR); O.tapa(PISC, null, ZD - .14, O.S.agua, 3, cj);
    for (let k = 0; k < PISC.length; k++) { const a = PISC[k], b = PISC[(k + 1) % PISC.length]; Be.quad([a[0], a[1], ZD - .14], [b[0], b[1], ZD - .14], [b[0], b[1], ZD + .04], [a[0], a[1], ZD + .04], null, AZU); }
    { const c = [3166.5, 2877], Q = []; for (let k = 0; k < 16; k++) Q.push([c[0] + Math.cos(k / 16 * 6.2832) * 1.35, c[1] + Math.sin(k / 16 * 6.2832) * 1.35]); cyl(O.parts, c, ZD, 1.7, 1.7, .5, O.M.blanco, 20); O.tapa(Q, null, ZD + .52, O.S.agua, 3, cj); }
    for (let k = 0; k < JARD.length; k++) { const a = JARD[k], b = JARD[(k + 1) % JARD.length]; Be.quad([a[0], a[1], ZD], [b[0], b[1], ZD], [b[0], b[1], ZD + .5], [a[0], a[1], ZD + .5], null, BLA); } O.tapa(JARD, null, ZD + .42, M.jard, 3, caja(JARD));
    for (const [x, y, a] of [[3170, 2873.6, .1], [3172.4, 2873.2, .1], [3187.5, 2881, 1.2], [3188.4, 2878.4, 1.2], [3193, 2876.5, 1.3], [3160.5, 2881, 1.5], [3160.2, 2883.6, 1.5], [3200, 2879, 1.4]]) box(O.parts, [x, y], ZD + .12, 1.9, .65, .22, [Math.cos(a), Math.sin(a)], O.M.blanco, false);
    for (const p of [[3171.2, 2872.2], [3190.4, 2879.8], [3158.8, 2882.3], [3203, 2877]]) { cyl(O.parts, p, ZD, .03, .03, 2.2, O.M.poste, 5, false); cyl(O.parts, p, ZD + 2, 1.35, .06, .45, M.blan, 10); }
    { const F = lado(DECK[15], DECK[16]); for (const z of [ZD - 2.7, ZD - 5.7]) for (const s of [4.2, 11.4]) pon(D, A, F, 'cinta', s, z, .03, 6); }
    for (let q = 0; q < 8; q++) pon(D, A, FU, 'rest', 9 + (q + .5) * 6.1, ZD + .1, VS - .03, 6.1); }


  const g = O.fin(); G.scene.add(g); MOV.group = g; MOV.tri = O.tri; MOV.pt = xy;
}
