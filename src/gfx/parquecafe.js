/* Parque Metropolitano del Café (Metroparque del Café, Pereira): la mesa de la calle 50 con carrera 13, entre la quebrada La Parida y los
   barrios El Jardín. No es el Parque del Café de Montenegro (Quindío). Cae sobre el borde occidental del mapa: de x = -470 a 0 el suelo es el
   del anexo del aeropuerto (matecana.js) y de 0 a 118, el del mapa; aquí se le ponen al uno y al otro las mismas terrazas.

   De dónde sale cada cosa:
   · Foto aérea de Esri (30 cm por píxel), a mano y a ±1 m: piscinas y sus playas de ladrillo, la pista de BMX con sus lomos, la cancha de rugby con
     sus líneas, las canchas de arena, la de tenis y la múltiple, cubiertas, quioscos, vías de adentro, parqueadero y copas sueltas.
   · OpenStreetMap: el quiosco en equis, el quiosco cuadrado, los toboganes, la entrada por la calle 50 y parte de los árboles.
   · Relieve del anexo (cartografía 1:1.000 del IGAC), con cada terraza a nivel.
   · Alcaldía de Pereira y El Diario: el quiosco principal es de guadua con cubierta liviana de PVC; el centro deportivo de 2023 tiene cancha
     múltiple, tenis, gimnasio, juegos infantiles y auditorio.
   Estimado: alturas, fachadas, el dibujo de la estructura de guadua, la portada y su letrero, la especie de los árboles, las luces, y la cota de las
   terrazas de las piscinas (en el sitio bajan más hacia el occidente). Las piscinas son una lámina de agua, sin fondo. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { W, M as MAPA, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { aguaViva } from './post.js';
import { tex } from './landmarks.js';
import { cyl, box, beam, drape } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, areaP, bbox, caja, corrido, rnd, cancha, suelo } from './bloques.js';
import { arbol } from './arboles.js';
import { MAT, aplana } from './matecana.js';

export const PCAF = { ready: false, group: null, tri: 0, arboles: 0, ocultos: 0 };
const PI = Math.PI, cc = P => (areaP(P) > 0 ? P : P.slice().reverse()), LAZO = P => P.concat([P[0]]), RT = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const aro = (x, y, r, n, a0, a1) => Array.from({ length: n + 1 }, (_, k) => { const a = lerp(a0 || 0, a1 === undefined ? 2 * PI : a1, k / n); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), disco = (x, y, r, n) => aro(x, y, r, n || 24).slice(0, -1);

/* ───────── la planta (metros del juego) ───────── */
const LIND = [[-470, 2988], [-440, 2980], [-392, 2968], [-320, 2982], [-255, 2988], [-238, 2984], [-206, 2948], [-165, 2934], [-52, 2934], [-38, 2990], [0, 3012], [75, 3028], [118, 3026], [118, 3100], [76, 3086], [34, 3090], [0, 3098], [-13, 3122], [-115, 3124], [-128, 3121], [-216, 3074], [-256, 3064], [-330, 3055], [-440, 3040], [-470, 3028]];
/* terrazas: contorno, cota y metros de talud. La oriental cruza el borde del mapa */
const ZE = 1348.7, TERR_E = [[-120, 2984], [-40, 2984], [-34, 3000], [8, 3024], [118, 3027], [118, 3100], [76, 3088], [10, 3096], [-8, 3124], [-122, 3124]];
const TERRAZAS = [[TERR_E, ZE, 12], [[[-148, 2932], [-84, 2932], [-84, 2990], [-148, 2990]], ZE, 10], [[[-424, 2976], [-318, 2976], [-318, 3042], [-424, 3042]], 1339.4, 14], [[[-311, 2988], [-256, 2988], [-256, 3052], [-311, 3052]], 1343, 9], [[[-254, 3006], [-210, 3006], [-210, 3052], [-254, 3052]], 1345.8, 10]];
const RUGBY = RT(-115, 3010, -39, 3120.5), TRIB = RT(-96.5, 2990.5, -48.5, 3008.5), ARENA = [RT(-31.5, 3031.5, -15, 3058), RT(-31.5, 3058.8, -15, 3085), RT(-31.5, 3085.8, -15, 3111)], TECHOS = [RT(-37.3, 3037, -31.6, 3095.5), RT(-37.3, 3097.5, -31.6, 3113), RT(-37.5, 3012, -10.4, 3029.5)];
const TENIS = RT(-9, 3053, 10.4, 3084.4), MULTI = RT(12, 3052.6, 31, 3083.6), GIM = [0, 3039.5, 9.6], JUEGOS = [25.2, 3041, 7.4], CENTRO = [[36.4, 3045.5], [64, 3045.5], [68.4, 3047.6], [70, 3060], [68, 3071], [36.4, 3070.4]], AUDI = RT(48, 3071.6, 61, 3079.4), CAFE = RT(64.4, 3034.6, 74, 3046.6);
const CASA = RT(83.5, 3041.5, 111, 3059), PARQ = [[72, 3060], [82, 3060.5], [112, 3060.5], [116, 3064], [115.5, 3097], [100, 3094], [78, 3084], [71, 3083]];
/* quiosco principal, en equis: la planta de OpenStreetMap */
const XC = [-111, 2960.5], EQUIS = [[-106, 2949], [-110, 2948], [-115, 2949], [-125, 2938], [-129, 2941], [-133, 2945], [-123, 2956], [-124, 2960], [-123, 2965], [-135, 2976], [-132, 2980], [-128, 2984], [-116, 2972], [-111, 2973], [-107, 2973], [-96, 2984], [-92, 2981], [-88, 2977], [-99, 2966], [-98, 2961], [-99, 2957], [-88, 2947], [-92, 2943], [-95, 2940]];
const BRAZOS = [[-129, 2942], [-131.5, 2980], [-92, 2980.5], [-91.5, 2943.5]].map(p => { const l = Math.hypot(p[0] - XC[0], p[1] - XC[1]); return { p, l, d: [(p[0] - XC[0]) / l, (p[1] - XC[1]) / l] }; });
const PATIO_O = [[-139, 2971], [-127, 2962], [-125, 2957], [-127, 2951], [-138, 2940.5], [-143, 2948], [-145, 2957], [-143, 2965]], PATIO_N = [[-119, 2970], [-104, 2970], [-107, 2981], [-111, 2983.5], [-116, 2981]];
const CUADRO = [[-250, 3029.3], [-231.5, 3010.6], [-212.5, 3029.6], [-231.6, 3048]];
/* piscinas */
const RINON = [[-411.5, 3017], [-411.5, 3010], [-408.5, 3006], [-404.5, 3005], [-401, 3007.5], [-399.8, 3012], [-398, 3016], [-394, 3018], [-389, 3018], [-385.5, 3020], [-383.8, 3024], [-385.2, 3028], [-389, 3030.6], [-394.5, 3031.5], [-400.5, 3030], [-406, 3026], [-409.8, 3021.5]];
const PLAYA_R = [[-416, 3018], [-416, 3008], [-411.5, 3002.5], [-405, 3000.4], [-399, 3000.6], [-393, 2999], [-387, 2999], [-382.4, 3003], [-382, 3008], [-384.5, 3012.5], [-381.5, 3016], [-379, 3024], [-380.5, 3031], [-386, 3035], [-394, 3036.2], [-402, 3034.8], [-409.5, 3030.4], [-414, 3024.5]];
const ABANICO = [[-357.2, 3009.4], [-349.6, 2998.2], [-338, 3001.4], [-330.6, 3002.6], [-329, 3007], [-331.6, 3013], [-336.5, 3020.4], [-343.6, 3028]], OLIMPICA = [[-374.4, 2994.4], [-367.2, 2984.6], [-349.6, 2998.2], [-357.2, 3009.4]];
const PLAYA_A = [[-357.6, 3012], [-359, 3009.8], [-376, 2996], [-366.8, 2983.4], [-349.6, 2996], [-337, 2990.6], [-326, 2988], [-321.4, 2996], [-321, 3004], [-323.6, 3012], [-330, 3024], [-338, 3032.5], [-346.4, 3038.4]];
const VESTIER = [[-384, 2996.6], [-378.6, 3000.6], [-366.6, 2984.4], [-372, 2980.4]];
const CHICAS = [[-281, 3040, 6.2], [-297, 3031, 6.2], [-281.2, 3021.4, 7.6], [-291, 3005.6, 6.4], [-271.4, 3006.4, 5.4], [-306.6, 3007.6, 3.4]], CANAL = [[-299, 3026], [-302, 3021], [-302.5, 3016], [-304.5, 3010]];
const CAMERINOS = [[-448, 2989], [-459, 3002], [-467, 3004], [-469, 3012], [-461, 3021], [-448, 3024], [-446, 3018], [-453, 3011], [-439, 2995]];
const TOBOGANES = [[[-354, 2962], [-354.5, 2950], [-354, 2942], [-358, 2930], [-362, 2918], [-365, 2911], [-369, 2907], [-375, 2908], [-380, 2909], [-383, 2907], [-383, 2903], [-380, 2900], [-376, 2898], [-373, 2893], [-370, 2887]], [[-357, 2962], [-360, 2956], [-361, 2948], [-364, 2944], [-372, 2940.5], [-384, 2935], [-385, 2932.5], [-382.5, 2928], [-373, 2915.5], [-369, 2912.8], [-363, 2915], [-355, 2919], [-347.5, 2921.5], [-346, 2917.5], [-354, 2908.5], [-363, 2901.5], [-368, 2895.5], [-368.5, 2888]]];
/* BMX: el eje, desde el partidor */
const BMX = [[-136.5, 3026], [-135.6, 3040], [-131.6, 3075], [-126.4, 3102], [-125.6, 3110], [-129, 3115.4], [-135, 3115], [-144, 3107], [-160, 3096.4], [-176, 3086], [-192, 3076.4], [-200, 3071], [-202, 3066], [-198.6, 3062.4], [-192, 3064], [-176, 3072.4], [-160, 3082.4], [-152.4, 3086.6], [-147.4, 3085.6], [-145.4, 3080], [-147, 3068], [-150.4, 3050], [-153.4, 3036]];
/* vías y senderos de adentro */
const VIA = [[-222.6, 3079], [-224, 3066], [-222, 3054.5], [-213, 3043.6], [-204, 3033], [-194, 3021], [-184, 3009.4], [-175, 3002.6], [-165, 2998.6], [-152, 2996.4], [-130, 2996], [-112, 2996.4], [-98, 2996]], VIA2 = [[-249, 3071], [-241, 3062.4], [-232, 3058], [-223, 3056]], PLAZOLETA = [[-129, 2999.4], [-129, 2992.6], [-119, 2987], [-103, 2987], [-97, 2990.4], [-97, 3003], [-108, 3003]];
const SENDAS = [[[-211, 3028], [-200, 3019], [-186, 3004], [-172, 2995], [-152, 2992.2], [-128, 2991.4]], [[-226, 3015], [-215, 3001], [-206, 2988], [-196, 2968], [-184, 2956], [-168, 2947], [-146, 2946]], [[-251, 3021], [-266, 3016], [-276, 3016]], [[-311, 3019], [-332, 3019]], [[-359, 3012.6], [-383, 3013]], [[-416, 3012], [-446, 3010]], [[-366, 2981], [-360, 2970], [-355, 2964]], [[-88, 2962], [-74, 2958], [-62, 2954]], [[-48, 2994], [-40, 2998], [-22, 3009], [-4, 3022], [10, 3031], [34, 3033], [64, 3033], [84, 3033.6]], [[-12, 3030], [-12, 3050], [-12.4, 3088], [-12.6, 3110]], [[-10, 3050.6], [33, 3050.6], [33.4, 3034]], [[33.4, 3050], [33.4, 3086]]];
const EN_OBRA = [RUGBY, TRIB, ...ARENA, ...TECHOS, TENIS, MULTI, CENTRO, AUDI, CAFE, CASA, PARQ, PATIO_O, PATIO_N, CUADRO, PLAYA_R, PLAYA_A, VESTIER, CAMERINOS, PLAZOLETA, EQUIS];

/* ───────── suelo ───────── */
const MIAS = [76225257, 76650066, 1012011158, 517780701, 529539949];
/* el mapa, al oriente de x = 0: antes de armar el relieve. Empieza en -1 porque el borde de una explanada no cuenta y el nudo de x = 0 quedaría sin nivelar */
export function padParqueCafe() {
  const P = TERR_E, b = 12, B = bbox(P, b), f = (x, y, z) => { if (dentro(x, y, P)) return ZE; const d = dlinea(x, y, P, true); return d >= b ? z : lerp(ZE, z, smooth(0, b, d)); };
  (W.pads = W.pads || []).push({ x0: -1, y0: B[1], x1: B[2], y1: B[3], top: f, cut: f, calles: true }); PCAF.pad = true;
}
/* el anexo: después de prepMatecana() y antes de las avenidas, que empalman con lo que encuentren */
export function sueloParqueCafe() {
  if (!MAT.listo || !MAT.H) return;
  for (const [P, z, b] of TERRAZAS) aplana(P, z, b);
  MAT.omiteVias = new Set([...(MAT.omiteVias || []), ...MIAS]);
  const o = MAT.ajeno, bb = bbox(LIND, 0), tob = (x, y) => x > -400 && x < -335 && y > 2880 && y < 2975 && TOBOGANES.some(T => dlinea(x, y, T, false) < 6);
  MAT.ajeno = (x, y, m) => (m === undefined && ((x > bb[0] && y > bb[1] && y < bb[3] && dentro(x, y, LIND)) || tob(x, y))) || (o ? o(x, y, m) : false);
  /* prado donde el mapa de usos traía monte o barrio */
  for (let j = 0; j < 211; j++) for (let i = 300; i < 369; i++) { const x = -3680 + i * 10, y = 2460 + j * 10; if (x > bb[0] && y > bb[1] && y < bb[3] && dentro(x, y, LIND)) MAT.U[j * 369 + i] = 4; }
  PCAF.suelo = true;
}

/* ───────── árboles ───────── */
export function prepParqueCafe() {
  if (!PCAF.suelo || !PCAF.pad || !W.cellPT) return;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x < 118 && y > 3012 && y < 3100 && dentro(x, y, LIND)) { W.bHide[b] = 1; PCAF.ocultos++; } }
  const u = new Mascara(-480, 2870, 130, 3135, 2); for (const P of EN_OBRA) u.poli(P, 1.6); for (const [x, y, r] of CHICAS) u.poli(disco(x, y, r + 2, 12)); for (const [x, y, r] of [GIM, JUEGOS]) u.poli(disco(x, y, r + 1, 12));
  u.linea(BMX, 6.4); u.poli(RT(-145, 3010, -129, 3030), 1); u.linea(VIA, 5); u.linea(VIA2, 5); for (const s of SENDAS) u.linea(s, 1.8); for (const T of TOBOGANES) u.linea(T, 2.6);
  { const e = new Mascara(0, 3012, 118, 3100, 2); e.poli(LIND, 0); e.aplica(); }
  const R = rnd(1950), pon = (x, y, h, e, o) => { if (u.en(x, y)) return; arbol(x, y, h, e, o); PCAF.arboles++; };
  /* copas de la foto: x, y, radio */
  for (const [x, y, r] of [[-184, 3036, 9], [-170, 3036, 7], [-176, 3022, 6], [-163, 3024, 5], [-182, 3059, 6], [-172, 3062, 5], [-172, 2972, 8.5], [-180, 2966, 5], [-206, 3001, 5], [-201, 2978, 4.6], [-80, 2977, 9], [-68, 2981, 7], [-72, 2968, 6], [-137, 3098, 5], [-145, 3096, 4.6], [-400, 2986, 6], [-331, 2981.5, 4], [-424, 3033, 5.4], [-262, 3047, 4.6], [-60, 2938, 5], [16, 3030, 6.4], [26, 3020, 7.6], [48, 3022, 8.4], [66, 3026, 6], [88, 3026, 6], [12, 3040, 4], [84, 3066, 4], [102, 3066, 4], [-6, 3026, 4], [-50, 2966, 6]]) pon(x, y, 5 + r * 1.35, r > 6.5 ? 'saman' : r > 4.8 ? (R() < .5 ? 'mango' : 'ficus') : ['guayacan', 'almendro', 'casco'][(R() * 3) | 0], { ancho: r * 2.2 });
  for (const [x, y] of [[-303, 3047], [-255, 3051], [-325, 3036], [-316, 3042], [-433, 3032], [-424, 3000], [-412, 2994], [-314, 3004], [-314, 2996], [-262, 3012], [-257, 3005], [-252, 3011], [-370, 3026], [-377, 3020], [-366, 3034], [-360, 3030], [-430, 3020], [-436, 3004], [-311, 3034], [-246, 3009]]) pon(x, y, 6 + R() * 5, R() < .55 ? 'real' : 'plumosa');
  /* setos: orilla de la vía y taludes de las canchas; cafetos en hileras junto a la entrada, que para eso es su parque */
  for (let k = 0; k < 26; k++) pon(-181 + k * 2, k < 9 ? 3004.4 - k * 1.05 : 2992.4 + (k - 9) * .02, .9 + R() * .3, 'duranta');
  for (let f = 0; f < 4; f++) for (let k = 0; k < 11; k++) pon(-232 + k * 2.1 + f * 1.1, 2992 + f * 2.6 + k * .5, 1.5 + R() * .4, 'arbusto');
  /* el guadual que cierra el parque por los cuatro costados, por fuera del lindero */
  { const L = LAZO(LIND); for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; for (let s = 3, f = 0; s < l; s += 3.4, f++) { const o = 3 + (f % 3) * 6 + R() * 5, x = a[0] + (b[0] - a[0]) * s / l + nx * o, y = a[1] + (b[1] - a[1]) * s / l + ny * o;
    if (dentro(x, y, LIND) || (x < -110 && y > 3036) || x > 108 || (MAT.ajeno && x < 0 && y < 2912)) continue; const q = R(); pon(x, y, q < .72 ? 10 + R() * 5 : 8 + R() * 4, q < .72 ? 'guadua' : q < .86 ? 'yarumo' : 'mango'); } } }
  if (MAPA.labels && !MAPA.labels.some(l => /Parque del Café/.test(l[0]))) MAPA.labels.push(['Parque del Café', 40, 3060, 2]);
  PCAF.ready = true;
}

/* ───────── obra ───────── */
export function buildParqueCafe() {
  if (!PCAF.ready) return;
  const O = new Obra('parque-del-cafe'), g = O.parts, R = rnd(50), DS = THREE.DoubleSide, S = O.S, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .88, metalness: 0 }, o)), piso = (o, f) => std(Object.assign({ polygonOffset: true, polygonOffsetFactor: f || -2, polygonOffsetUnits: (f || -2) * 2 }, o));
  const noche = (m, k) => { m.userData.night = k; TRK.nightMats = (TRK.nightMats || []).concat(m); return m; };
  const grano = (base, a, b) => rep(tex(128, 128, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let k = 0; k < 1700; k++) { c.fillStyle = k & 1 ? a : b; c.fillRect(R() * w, R() * h, 1 + R() * 4, 1 + R() * 3); } }));
  const mAsf = piso({ map: grano('#5a5b5f', 'rgba(20,20,24,.15)', 'rgba(170,170,175,.1)') }), mLad = piso({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#7d4a3a'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { c.fillStyle = ['#a8694f', '#9c5f48', '#b3745a'][(R() * 3) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } })) }), mAre = piso({ map: grano('#dcc6a0', 'rgba(130,100,60,.14)', 'rgba(255,245,220,.18)') }), mBla = piso({ color: 0xf0efe9 }, -3), mPint = piso({ color: 0xf2f0e8 }, -5), mAma = piso({ color: 0xe6bd35 }, -5), mGom = piso({ color: 0x3f6f5b }), mGomA = piso({ color: 0x2f5f9e }, -3), mGomR = piso({ color: 0xb9543c }, -4);
  const agua = c => aguaViva(piso({ color: c, roughness: .07, metalness: .05, envMapIntensity: 1.1 }, -5), .35, .04), mAg = agua(0x3fb4d8), mAgA = agua(0x3f86d8), mAgC = agua(0x55c8e4);
  const C = Object.fromEntries([['rojo', 0xc8372d], ['azul', 0x2f63b5], ['amar', 0xe9b92f], ['verde', 0x3d8f4e], ['blan', 0xf0f1ee], ['gris', 0x8b9094], ['neg', 0x25282c], ['gua', 0xc9a55a], ['tob', 0x4f9fdc]].map(([k, v]) => [k, std({ color: v, roughness: .55, side: DS })]));
  const lamina = (c, o) => std(Object.assign({ side: DS, roughness: .5, metalness: .1, map: rep(tex(64, 64, (k, w, h) => { k.fillStyle = c; k.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { k.fillStyle = 'rgba(0,0,0,.16)'; k.fillRect(x, 0, 2, h); k.fillStyle = 'rgba(255,255,255,.14)'; k.fillRect(x + 2, 0, 2, h); } })) }, o || {}));
  const tVer = lamina('#2b6460'), tBla = lamina('#f3f4f2'), tCaf = lamina('#6d4a3a', { roughness: .9, metalness: 0 }), tTer = lamina('#a3664a', { roughness: .85, metalness: 0 });
  const mMalla = std({ map: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(60,84,72,.8)'; c.lineWidth = 1.2; for (let k = -h; k < w + h; k += 11) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h, h); c.moveTo(k + h, 0); c.lineTo(k, h); c.stroke(); } })), transparent: true, side: DS, depthWrite: false });
  const cinta = (P, w, m, t, dz) => O.cinta(P, w / 2, dz || .07, m, t || 4), losa = (P, m, t, dz, cj) => O.losa(cc(P), null, dz || .07, m, cj ? 0 : t || 4, cj);
  const malla = (P, h, cerr) => { const B = O.buf(mMalla, false, 3), Q = cerr ? LAZO(P) : P; for (let k = 1; k < Q.length; k++) { const a = Q[k - 1], b = Q[k], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], zp = suelo(...p), zq = suelo(...q), L = Math.hypot(p[0] - q[0], p[1] - q[1]) / 2.5; B.quad([...p, zp], [...q, zq], [...q, zq + h], [...p, zp + h], [0, 0, L, 0, L, h / 2.5, 0, h / 2.5]); cyl(g, p, zp - .2, .04, .04, h + .25, O.M.poste, 4, false); } } };
  const zmax = P => Math.max(...P.map(p => suelo(...p)));
  /* cubierta liviana sobre postes, con las aguas a lo largo de su lado largo */
  const techo = (P, h, mat, col, pend) => { const cj = caja(cc(P)), z = zmax(P) + h, n = Math.max(1, Math.round(cj.L / 7)); O.dosAguas(cj, z, mat, 2.4, 1, null, { vuelo: .5, pend: pend || .16 }); for (let k = 0; k <= n; k++) { const a = []; for (const s of [-1, 1]) { const p = cj.pt((k / n - .5) * (cj.L - .4), s * (cj.W / 2 - .2)); cyl(g, p, suelo(...p) - .3, .1, .1, z - suelo(...p) + .3, col || C.blan, 6); a.push([...p, z - .05]); } beam(g, a[0], a[1], .1, .22, col || C.blan, false); } return { cj, z }; };

  /* 1. vías, senderos y pisos */
  cinta(VIA, 6.2, mAsf, 6, .2); cinta(VIA2, 6, mAsf, 6, .19); cinta(VIA.slice(3), .14, mAma, 4, .23); losa(PLAZOLETA, mAsf, 6, .16); for (const s of SENDAS) cinta(s, 2, S.con, 3, .1); losa(PARQ, mAsf, 6, .1); for (const P of [PATIO_O, PATIO_N]) losa(P, mLad, 2, .1);

  /* 2. rugby: las líneas se leen en la foto; arcos en hache, graderías y mallas */
  { const [[x0, y0], , [x1, y1]] = RUGBY, W0 = x1 - x0, H0 = y1 - y0; const t = tex(1024, 1408, (c, w, h) => { const X = x => (x - x0) / W0 * w, Y = y => h - (y - y0) / H0 * h; for (let k = 0; k < 22; k++) { c.fillStyle = k & 1 ? '#2b5638' : '#28502f'; c.fillRect(0, k * h / 22, w, h / 22 + 1); } for (let k = 0; k < 9000; k++) { c.fillStyle = k & 1 ? 'rgba(10,30,14,.12)' : 'rgba(120,160,110,.08)'; c.fillRect(R() * w, R() * h, 2, 4); }
      c.strokeStyle = 'rgba(240,244,238,.85)'; c.lineWidth = 2.6; const ln = (a, b, d, e) => { c.beginPath(); c.moveTo(X(a), Y(b)); c.lineTo(X(d), Y(e)); c.stroke(); }; const a = -111, b = -43; c.strokeRect(X(a), Y(3117.6), X(b) - X(a), Y(3010.8) - Y(3117.6)); for (const y of [3016.2, 3038.6, 3064, 3089.4, 3111.6]) ln(a, y, b, y); for (const y of [3021.4, 3053.6, 3074.2, 3106.6]) for (const x of [-106, -96, -87.5, -77, -66.5, -58, -48]) { ln(x - 1.6, y, x + 1.6, y); if (x === -106 || x === -96 || x === -58 || x === -48) ln(x, y - 1.6, x, y + 1.6); } });
    t.anisotropy = 8; losa(RUGBY, piso({ map: t }), 0, .08, { uv: (x, y) => [x - (x0 + x1) / 2, y - (y0 + y1) / 2], L: W0, W: H0 });
    for (const y of [3016.2, 3111.6]) { const z = suelo(-77, y); for (const s of [-2.8, 2.8]) cyl(g, [-77 + s, y], z - .2, .08, .06, 8.2, C.blan, 6); beam(g, [-79.8, y, z + 3], [-74.2, y, z + 3], .1, .1, C.blan, false); } malla(RUGBY, 4, true);
    for (const [x, y] of [[-116.8, 3096], [-117.2, 3034], [-38, 3096.6], [-38.6, 3033]]) { const z = suelo(x, y), s = x < -77 ? 1 : -1; cyl(g, [x, y], z - .5, .24, .12, 18.5, O.M.poste, 8); box(g, [x + s * .3, y], z + 17.4, .3, 3.4, 1.1, [1, 0], O.M.poste); box(g, [x + s * .5, y], z + 17.5, .08, 3.1, .9, [1, 0], O.M.luz, false); } }
  { const q = techo(TRIB, 7.5, tBla), z = suelo(-72, 3000); losa(TRIB, S.con, 4, .1); for (let k = 0; k < 5; k++) box(g, [-72.5, 3002.6 - k * .95], z, 44, .95, .45 + k * .42, [1, 0], O.M.hormigon); box(g, [-72.5, 2994.2], z, 44, 6, 2.9, [1, 0], O.M.blanco); }
  /* 3. arena, corredores cubiertos y centro deportivo */
  for (const P of ARENA) { losa(P, mAre, 5, .1); const cy = (P[0][1] + P[2][1]) / 2, z = suelo(-23, cy), L = [[-27.2, cy - 8], [-19.2, cy - 8], [-19.2, cy + 8], [-27.2, cy + 8]]; cinta(LAZO(L), .08, mGomA, 4, .13); for (const x of [-28, -18.4]) cyl(g, [x, cy], z, .06, .05, 2.5, C.azul, 6); O.buf(mMalla, false, 3).quad([-28, cy, z + 1.4], [-18.4, cy, z + 1.4], [-18.4, cy, z + 2.4], [-28, cy, z + 2.4], [0, 0, 5, 0, 5, .5, 0, .5]); const B = LAZO(P); for (let k = 1; k < B.length; k++) beam(g, [...B[k - 1], z + .12], [...B[k], z + .12], .25, .25, O.M.hormigon, false); }
  TECHOS.forEach((P, i) => { losa(P, S.con, 4, .11); techo(P, i < 2 ? 3.2 : 6.5, tBla); if (i < 2) { const cj = caja(cc(P)); for (let k = 0; k < 2; k++) box(g, [-35.8 + k * .9, cj.cy], suelo(cj.cx, cj.cy), .9, cj.L - 2, .85 - k * .42, [1, 0], O.M.hormigon); } });
  { const a = [[-4.2, 3056.4], [7.6, 3056.4], [7.6, 3081.6], [-4.2, 3081.6]]; losa(TENIS, mGom, 4, .1); losa(a, mGomA, 4, .13); const rec = (x0, y0, x1, y1, m) => cinta([[x0, y0], [x1, y1]], .07, m || mPint, 4, .16), z = suelo(1.6, 3069); /* 23,77 × 10,97 m */
    const x0 = -3.8, x1 = 7.2, y0 = 3057.1, y1 = 3080.9, m = 1.37, cy = 3069; for (const x of [x0, x0 + m, x1 - m, x1]) rec(x, y0, x, y1); for (const y of [y0, y1]) rec(x0, y, x1, y); for (const s of [-6.4, 6.4]) rec(x0 + m, cy + s, x1 - m, cy + s); rec(1.7, cy - 6.4, 1.7, cy + 6.4); beam(g, [x0 - .8, cy, z + .98], [x1 + .8, cy, z + .98], .05, .08, C.blan, false); O.buf(mMalla, false, 3).quad([x0 - .8, cy, z], [x1 + .8, cy, z], [x1 + .8, cy, z + .95], [x0 - .8, cy, z + .95], [0, 0, 6, 0, 6, .5, 0, .5]); malla(TENIS, 3.4, true);
    losa(MULTI, cancha('azul'), 0, .1, caja(MULTI)); malla(MULTI, 3.4, true); for (const [y, s] of [[3053.8, 1], [3082.4, -1]]) { const p = [21.5, y], zz = suelo(...p); cyl(g, p, zz, .1, .09, 3.4, O.M.poste, 8); beam(g, [...p, zz + 3.2], [21.5, y + s * 1.2, zz + 3.2], .09, .09, O.M.poste, false); box(g, [21.5, y + s * 1.25], zz + 2.8, .06, 1.8, 1.05, [0, 1], C.blan); const A = aro(21.5, y + s * 1.6, .24, 10); for (let k = 1; k < A.length; k++) beam(g, [...A[k - 1], zz + 3.05], [...A[k], zz + 3.05], .03, .03, C.rojo, false); } }
  /* gimnasio al aire libre y juegos infantiles bajo su cubierta redonda */
  { const [x, y, r] = GIM; losa(disco(x, y, r), S.con, 4, .1); losa(disco(x, y, r - 2.2), mGom, 4, .13); losa(disco(x, y, 3), mGomA, 4, .16); for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI, p = [x + Math.cos(a) * 5.2, y + Math.sin(a) * 5.2], z = suelo(...p), d = [Math.cos(a), Math.sin(a)], m = [C.amar, C.azul, C.verde][k % 3]; cyl(g, p, z, .06, .06, 1.9, m, 6); beam(g, [p[0] - d[1] * .7, p[1] + d[0] * .7, z + 1.5], [p[0] + d[1] * .7, p[1] - d[0] * .7, z + 1.5], .06, .06, m, false); box(g, [p[0] - d[0] * .6, p[1] - d[1] * .6], z + .45, .5, .5, .08, d, C.neg, false); } }
  { const [x, y, r] = JUEGOS, z = suelo(x, y), B = O.buf(tBla); losa(disco(x, y, r), mGomR, 4, .1); losa(disco(x, y, r - 3), mGomA, 4, .13); const n = 24, q = (a, d, h) => [x + Math.cos(a) * d, y + Math.sin(a) * d, z + h]; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI; B.quad(q(a, 2, 5.4), q(a, r, 4), q(b, r, 4), q(b, 2, 5.4)); B.tri(q(a, 2, 5.4), q(b, 2, 5.4), [x, y, z + 5.7]); if (k % 4 === 0) { const p = q(a, r - .5, 0); cyl(g, p, z - .3, .1, .1, 4.35, C.blan, 6); } }
    box(g, [x - 1, y], z + 1.3, 1.6, 1.6, .12, [1, 0], C.azul); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cyl(g, [x - 1 + a * .75, y + b * .75], z, .05, .05, 2.7, C.amar, 6); beam(g, [x - .2, y, z + 1.4], [x + 2.4, y, z + .25], .7, .06, C.rojo); for (let k = 0; k < 5; k++) beam(g, [x - 2.5 + k * .12, y - .4, z + .2 + k * .26], [x - 2.5 + k * .12, y + .4, z + .2 + k * .26], .05, .05, C.verde, false); }
  { const cj = caja(cc(CENTRO)), z = zmax(CENTRO); O.muros(cc(CENTRO), 'con', z + 7, 2, z, { pp: .3, sem: 5 }); drape(O.buf(tTer), cc(corrido(cc(CENTRO), .5)), [], 0, (x, y) => [x / 2.4, y / 2.4], 3, (x, y) => z + 7.5 + 2.4 * (1 - Math.min(1, Math.abs(y - 3058.4) / 13)));
    { const k = (x, y) => [x, y, z + 7.62 + 2.4 * (1 - Math.min(1, Math.abs(y - 3058.4) / 13))], B = O.buf(tBla); for (const [y0, y1] of [[3045.2, 3058.4], [3058.4, 3071.2]]) B.quad(k(62.4, y0), k(y0 < 3050 ? 65 : 70, y0), k(y1 > 3065 ? 68 : 70, y1), k(62.4, y1), [0, 0, 3, 0, 3, 6, 0, 6]); }
    O.edificio(cc(AUDI), null, { n: 1, e: 'bla', r: 'met' }, 3); O.edificio(cc(CAFE), null, { n: 1, e: 'gua', r: 'cua', m: 'teja' }, 4); O.edificio(cc(CASA), null, { n: 1, e: 'cas', r: 'cua', m: 'teja' }, 8); losa(RT(87, 3035.6, 107, 3041.5), mLad, 2, .1);
    for (let k = 0; k < 9; k++) if (R() < .75) { const p = [80 + k * 3, 3065]; O.carro(p, [0, 1], 0, suelo(...p) + .1); } }

  /* 4. quiosco principal: guadua y cubierta liviana; la equis sale de cuatro naves que mueren en un cono central */
  { const z = zmax(EQUIS), P = cc(corrido(cc(EQUIS), 1.1)), alto = (x, y) => { let h = 3.6; const dx = x - XC[0], dy = y - XC[1]; for (const b of BRAZOS) { const u = dx * b.d[0] + dy * b.d[1], v = Math.abs(-dx * b.d[1] + dy * b.d[0]); if (u > 0) h = Math.max(h, 3.6 + (1 - Math.min(1, v / 6.6)) * lerp(4.4, 2.8, clamp(u / b.l, 0, 1))); } return z + Math.max(h, 9.4 - Math.hypot(dx, dy) * .44); };
    losa(EQUIS, S.con, 3, .12); drape(O.buf(tVer), P, [], 0, (x, y) => [x / 2, y / 2], 1.5, alto); const gua = (a, b, r) => beam(g, a, b, r || .14, r || .14, C.gua);
    for (const b of BRAZOS) { const q = (u, v) => [XC[0] + b.d[0] * u - b.d[1] * v, XC[1] + b.d[1] * u + b.d[0] * v]; for (let u = 12; u < b.l + .5; u += (b.l - 12) / 3 - .01) for (const v of [-4.6, 4.6]) { const p = q(u, v), h = alto(...p); cyl(g, p, z - .2, .26, .26, .7, O.M.hormigon, 8); for (const s of [-.14, .14]) gua([p[0] + b.d[0] * s, p[1] + b.d[1] * s, z + .4], [p[0] + b.d[0] * s, p[1] + b.d[1] * s, h - .1]); for (const [du, dv] of [[2.2, 0], [-2.2, 0], [0, -Math.sign(v) * 2.4]]) { const e = q(u + du, v + dv); gua([...p, z + 1.6], [...e, Math.min(alto(...e), h + 1.6) - .15], .11); } }
        for (const v of [-4.6, 0, 4.6]) { const a = q(9, v), e = q(b.l, v); gua([...a, alto(...a) - .42], [...e, alto(...e) - .3], .16); } }
    for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI, p = [XC[0] + Math.cos(a) * 9, XC[1] + Math.sin(a) * 9]; cyl(g, p, z - .2, .26, .26, .7, O.M.hormigon, 8); gua([...p, z + .4], [...p, alto(...p) - .1], .2); gua([...p, z + 2], [XC[0] + Math.cos(a) * 4, XC[1] + Math.sin(a) * 4, alto(XC[0] + Math.cos(a) * 4, XC[1] + Math.sin(a) * 4) - .15], .13); }
    for (const b of BRAZOS) { const p = [XC[0] + b.d[0] * 20, XC[1] + b.d[1] * 20]; box(g, p, z + 3.2, .5, .5, .25, b.d, O.M.luz, false); } box(g, XC, z + .1, 6, 4, .7, [1, 0], O.M.madera); }
  /* 5. quiosco cuadrado de la entrada, abierto y con el núcleo de servicios */
  { const P = cc(CUADRO), z = zmax(P), cj = caja(P), N = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => cj.pt(a * 5, b * 5)); O.cuatroAguas(corrido(P, .9), null, z + 3.3, tCaf, 2.4, cj, { pend: .42, alto: 5.8, malla: 2 }); losa(P, S.con, 3, .12); O.muros(cc(N), 'gua', z + 3.6, 1, z, { pp: 0, sem: 2 }); for (let k = 0; k < 4; k++) for (let q = 0; q < 5; q++) { const a = P[k], b = P[(k + 1) % 4], p = [lerp(a[0], b[0], q / 5), lerp(a[1], b[1], q / 5)]; cyl(g, [p[0] + (cj.cx - p[0]) * .04, p[1] + (cj.cy - p[1]) * .04], suelo(...p) - .3, .16, .16, z + 3.6 - suelo(...p) + .3, O.M.madera, 7); } }
  /* portada: machones y vigas color guadua y letrero (el texto es el nombre oficial; el diseño, supuesto) */
  { const a = [-227.8, 3066.4], b = [-219.4, 3067.2], z = suelo(-224, 3066.8), l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (const p of [a, b]) { box(g, p, z - .6, .9, .9, 5.6, d, C.gua); O.farola([p[0] + (p === a ? -1.4 : 1.4), p[1] - 1], 4); } for (const h of [4.5, 6]) beam(g, [...a, z + h], [...b, z + h], .24, .24, C.gua);
    const t = tex(1024, 176, (c, w, h) => { c.fillStyle = '#4a2c1c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3e6c8'; c.textAlign = 'center'; c.font = '700 74px "Barlow Condensed", Arial, sans-serif'; c.fillText('PARQUE METROPOLITANO', w / 2, 78, 960); c.fillText('DEL CAFÉ', w / 2, 154, 960); }), m = noche(std({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }), .5), Bf = O.buf(m, false, 3); for (const s of [1, -1]) { const n = [-d[1] * .16 * s, d[0] * .16 * s], p = s > 0 ? b : a, q = s > 0 ? a : b; Bf.quad([p[0] + n[0], p[1] + n[1], z + 4.6], [q[0] + n[0], q[1] + n[1], z + 4.6], [q[0] + n[0], q[1] + n[1], z + 5.95], [p[0] + n[0], p[1] + n[1], z + 5.95], [0, 0, 1, 0, 1, 1, 0, 1]); } }

  /* 6. piscinas */
  const pileta = (P, m, bor) => { const Q = cc(P), cj = caja(Q), z = zmax(Q); O.tapa(Q, null, z + .17, m, 4, cj); const L = LAZO(Q); for (let k = 1; k < L.length; k++) beam(g, [...L[k - 1], z + .13], [...L[k], z + .13], bor || .4, .16, C.blan, false); return z; };
  losa(PLAYA_R, mLad, 2, .08); losa(PLAYA_A, mLad, 2, .08); pileta(RINON, mAg); pileta(disco(-390.4, 3006, 4.6, 20), mAg); pileta(ABANICO, mAgA);
  { const z = pileta(OLIMPICA, mAgC), cj = caja(cc(OLIMPICA)), B = O.bs(mGomA); for (let k = 0; k < 6; k++) { const v = (k - 2.5) * cj.W / 6, p = (u, w) => [...cj.pt(u, v + w), z + .185]; B.quad(p(-cj.L / 2 + 1.5, -.12), p(cj.L / 2 - 1.5, -.12), p(cj.L / 2 - 1.5, .12), p(-cj.L / 2 + 1.5, .12)); } } pileta(disco(-333.4, 2996.4, 4.7, 20), mAgA);
  O.edificio(cc(VESTIER), null, { n: 1, e: 'bla', r: 'losa' }, 6); O.edificio(cc(CAMERINOS), null, { n: 1, e: 'cas', r: 'cua', m: 'teja' }, 9);
  for (const [x, y, r] of CHICAS) { losa(disco(x, y, r + 1.7), mBla, 4, .09); pileta(disco(x, y, r, 20), x === -281.2 ? mAgA : mAg, .3); } cinta(CANAL, 3.4, mBla, 4, .08); cinta(CANAL, 2, mAgA, 4, .16); cinta([[-291.4, 3033.6], [-286.4, 3037.4]], 4.4, mAgA, 4, .2); cinta([[-284, 3006], [-277, 3006]], 2.4, mBla, 4, .12);
  { const z = suelo(-281.2, 3021.4); cyl(g, [-281.2, 3021.4], z, .16, .16, 3, C.azul, 8); cyl(g, [-281.2, 3021.4], z + 2.9, 2.1, .3, .7, C.rojo, 16); } O.kiosco(RT(-265.6, 3017.4, -261.2, 3022.6), { m: 'teja' });
  { const p = [-385, 2990.6]; for (const [x, y] of [[-405, 3034.6], [-392, 3035], [-380.6, 3027], [-414.6, 3012], [-325, 3018], [-322.6, 3007], [-335, 3033], [-324, 2992]]) { const q = [x, y], z = suelo(x, y); cyl(g, q, z, .04, .04, 2.4, O.M.poste, 5, false); cyl(g, q, z + 2.1, 1.5, .05, .5, [C.amar, C.rojo, C.azul, C.blan][(Math.abs(x) | 0) % 4], 10); } }
  /* toboganes: canal en U que baja la ladera sobre postes */
  for (const T of TOBOGANES) { const Q = []; let s = 0; for (let k = 1; k < T.length; k++) { const a = T[k - 1], b = T[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i < n; i++) Q.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); } Q.push(T[T.length - 1]);
    let h = suelo(...Q[0]) + 4; Q.forEach((p, i) => { h = Math.max(Math.min(h - (i < 10 ? .22 : .03), suelo(...p) + 1.5), suelo(...p) + .35); p[2] = h; }); for (let it = 0; it < 3; it++) for (let i = 1; i < Q.length - 1; i++) Q[i][2] = Math.max((Q[i - 1][2] + Q[i][2] * 2 + Q[i + 1][2]) / 4, suelo(Q[i][0], Q[i][1]) + .2);
    const B = O.buf(C.tob), sec = i => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; return Array.from({ length: 6 }, (_, k) => { const t = PI + k / 5 * PI; return [Q[i][0] + nx * Math.cos(t) * .62, Q[i][1] + ny * Math.cos(t) * .62, Q[i][2] + .62 + Math.sin(t) * .62]; }); }; let v = sec(0);
    for (let i = 1; i < Q.length; i++) { const w = sec(i); for (let k = 0; k < 5; k++) B.quad(v[k], v[k + 1], w[k + 1], w[k]); v = w; if (i % 5 === 0) { const z = suelo(Q[i][0], Q[i][1]); cyl(g, Q[i], z - .4, .09, .09, Q[i][2] - z + .4, O.M.poste, 6); } } }
  { const z = suelo(-355.5, 2963.4); box(g, [-355.5, 2964], z + 3.6, 5, 3, .2, [1, 0], O.M.hormigon); for (const [a, b] of [[-2.3, -1.3], [2.3, -1.3], [2.3, 1.3], [-2.3, 1.3]]) cyl(g, [-355.5 + a, 2964 + b], z - .4, .12, .12, 4, C.azul, 6); for (let k = 0; k < 12; k++) box(g, [-355.5, 2965.7 + k * .3], z - .2, 1.6, .3, 3.8 - k * .31, [1, 0], O.M.hormigon); pileta(disco(-369, 2882.6, 5, 18), mAg); }

  /* 7. BMX: cinta de tierra con lomos; en la foto los lomos van forrados de asfalto. En las curvas, el borde de fuera sube */
  { const Q = []; let s = 0; for (let k = 1; k < BMX.length; k++) { const a = BMX[k - 1], b = BMX[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l)); for (let i = 0; i < n; i++) Q.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); } Q.push(BMX[BMX.length - 1].slice()); for (let it = 0; it < 5; it++) for (let i = 1; i < Q.length - 1; i++) for (const e of [0, 1]) Q[i][e] = (Q[i - 1][e] + Q[i][e] * 2 + Q[i + 1][e]) / 4;
    const mT = std({ vertexColors: true, map: grano('#ffffff', 'rgba(60,50,40,.14)', 'rgba(255,255,255,.1)'), side: DS }), B = O.buf(mT), n = Q.length, asf = [.1, .105, .115], tie = [.6, .48, .32], esp = [], cur = []; for (let i = 0; i < n; i++) { const a = Q[Math.max(0, i - 4)], b = Q[i], c = Q[Math.min(n - 1, i + 4)]; let d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); d = Math.atan2(Math.sin(d), Math.cos(d)); cur.push(i < 5 || i > n - 6 ? 0 : clamp(d * 1.5, -1, 1)); }
    const H = i => { const recta = 1 - Math.min(1, Math.abs(cur[i]) * 2.5), t = (i % 15) / 15; return .12 + (i < 14 ? 3.4 * (1 - smooth(0, 14, i)) : recta * (t < .62 ? 1.15 * Math.sin(t / .62 * PI) ** 2 : 0)); };
    for (let i = 0; i < n; i++) { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, z = suelo(...Q[i]), h = H(i), p = v => [Q[i][0] + nx * v, Q[i][1] + ny * v]; const f = [[-5.2, -.25], [-3.8, h + Math.max(0, cur[i]) * 1.7], [-1.6, h + Math.max(0, cur[i]) * .4], [1.6, h + Math.max(0, -cur[i]) * .4], [3.8, h + Math.max(0, -cur[i]) * 1.7], [5.2, -.25]].map(([v, e]) => { const q = p(v); return [...q, e < 0 ? suelo(...q) + e : Math.max(z, suelo(...q)) + e]; }); esp.push({ f, c: h > .3 || i < 14 ? asf : tie }); }
    for (let i = 1; i < n; i++) for (let k = 0; k < 5; k++) { const a = esp[i - 1], b = esp[i]; B.quad(a.f[k], a.f[k + 1], b.f[k + 1], b.f[k], [k * .7, i / 3, k * .7 + .7, i / 3, k * .7 + .7, i / 3 + .33, k * .7, i / 3 + .33], k === 0 || k === 4 ? [.17, .24, .08] : a.c); }
    /* partidor y su cubierta blanca */ const z = suelo(-137, 3021); box(g, [-137, 3018.6], z - .6, 11, 13.4, 4.1, [.996, -.09], O.M.hormigon); for (let k = 0; k < 12; k++) box(g, [-137, 3011.8 - k * .32], z - .6, 3, .34, 3.9 - k * .32, [1, 0], O.M.hormigon); const T = RT(-143.4, 3012.6, -130.6, 3022), cj = caja(T); O.dosAguas(cj, z + 6.7, tBla, 2.4, 1, null, { vuelo: .4, pend: .14 }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cyl(g, [-137 + a * 5.3, 3018 + b * 3.6], z + 3.4, .09, .09, 3.5, C.blan, 6); box(g, [-136.8, 3025], z + 3.4, 9, .12, .5, [1, 0], C.rojo); }
  O.kiosco([[-132, 3006.6], [-126, 3000.6], [-120.4, 3008.4], [-125.4, 3013.6]], { m: 'teja', h: 3 }); O.kiosco([[-190, 2977], [-184, 2971.6], [-180, 2980], [-184.6, 2984]], { m: 'teja', h: 3, barra: true }); O.kiosco(RT(-68.6, 2940.4, -62, 2946), { m: 'roja' });
  /* juegos de prado, bancas y faroles */
  { const z = suelo(-158, 2982); for (const x of [-164, -160, -156]) { for (const s of [-1, 1]) beam(g, [x, 2982 + s * 1.2, z - .1], [x, 2982, z + 2.6], .09, .09, C.rojo); } beam(g, [-164, 2982, z + 2.6], [-156, 2982, z + 2.6], .09, .09, C.amar); for (const x of [-162.6, -161.2, -158.6, -157.2]) { beam(g, [x, 2982, z + 2.55], [x, 2982, z + .55], .03, .03, C.neg, false); box(g, [x, 2982], z + .5, .5, .24, .06, [1, 0], C.azul, false); } }
  for (const [x, y, a] of [[-198, 3014, .75], [-176, 2996, .5], [-150, 2989.4, 0], [-214, 2994, 2.2], [-190, 2960, .6], [-76, 2955, .2], [-320, 3021.4, 0], [-374, 3015, 0], [-10.6, 3046, 1.57], [36, 3034.6, 0], [56, 3034.6, 0]]) { const z = suelo(x, y), d = [Math.cos(a), Math.sin(a)]; box(g, [x, y], z + .42, 1.8, .45, .08, d, O.M.madera, false); for (const s of [-.7, .7]) box(g, [x + d[0] * s, y + d[1] * s], z - .1, .12, .4, .53, d, O.M.hormigon, false); }
  for (const p of [[-207.6, 3042], [-190, 3024], [-170, 3004.6], [-146, 3000.4], [-214, 3010], [-201, 2974], [-172, 2953], [-150, 2975], [-84, 2956], [-309, 3022.4], [-334, 3036], [-318, 3014], [-372, 3018], [-419, 3014], [-378, 3036], [-262, 3030], [-13.6, 3044], [-13.6, 3072], [-13.6, 3098], [11.2, 3048.6], [34.6, 3040], [60, 3040], [78, 3056]]) O.farola(p, 4.6);
  malla([[-218, 3070], [-208, 3066], [-208, 3058], [-216, 3050]], 1.8);

  const gr = O.fin(); gr.traverse(o => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); if (o.material === mMalla) o.userData.lejos = 700; } }); G.scene.add(gr); PCAF.group = gr; PCAF.tri = O.tri;
}
