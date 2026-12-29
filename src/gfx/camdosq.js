/* CAM, Centro Administrativo Municipal de Dosquebradas (avenida Simón Bolívar n.º 36-44): la manzana entre la avenida, la calle
   35B, la carrera 19 y la calle 36. El mapa la traía como un potrero con árboles sueltos.
   · Planta y cotas de cubierta de la cartografía 1:1.000 del IGAC (camdosqdata.js, de tools/camdosq.py): el bloque de occidente y
     el ala sur, a 12,2 m sobre la plazoleta; el cuerpo central y la galería, a 8,7 m; la biblioteca, a 13,1 m, con su frente a 8,4; el
     cuerpo bajo de la carrera 19, a 4,9 m; la torre redonda y la escalera del oriente. OpenStreetMap da los usos y las calles.
   · Fachadas vistas en las fotos y panorámicas de Google Maps (2019 a 2024): ladrillo a la vista con ventanas hundidas bajo un dintel
     de concreto, el testero de occidente pintado de naranja, la torre con su rendija de vidrio, la BIBLIOTECA MUNICIPAL con el
     segundo piso volado, la puerta del CONCEJO, los toldos de la entrada y de la NOTARÍA.
   · La plazoleta de ladrillo, a nivel (1445,4 m): anillos alrededor de la fuente de la figura de hierro, las tres banderas en su
     isleta, el letrero CAM, las jardineras de ladrillo, y al suroccidente la escalinata granate que baja a la explanada de los
     árboles. Es la de antes de las obras de la Plaza Central, que empezaron a demolerla en diciembre de 2026.
   · La rampa del sótano, con los muros y las cotas del IGAC: baja 3 m desde la calle 35B hasta meterse bajo el edificio.
   · El suelo sigue un plano ajustado al sardinel de la manzana; el relieve del juego subía aquí hasta 4 m sobre las calles.
   · Los lados de la calle 36, la carrera 19 y la calle 35B, vistos en Street View (abril de 2024): la coronación inclinada de la
     biblioteca con su torrecilla de rendija, el mirador curvo, el pórtico de pilares con rejas grises y la reja de barrotes.
   Estimado: la cubierta de la entrada del patio, el sitio exacto y
   la especie de cada árbol, los carros y las luminarias. */
import * as THREE from 'three';
import { lerp, smooth, clamp } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { beam, box, cyl, drape } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, areaP, centro, bbox, caja, corrido, rnd } from './bloques.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO, auto } from './coomnes.js';
import { arbol } from './arboles.js';
import { CAM_PLANO, CAM_EJES, CAM_ENTRADA, CAM_RAMPA_N, CAM_RAMPA_S } from './camdosqdata.js';

export const CAMD = { ready: false, group: null, tri: 0, mallas: 0, arboles: 0, palmas: 0, ocultos: 0, vias: 0, carros: 0 };

/* ───────── medidas ───────── */
const ZP = 1445.42, ZS = .22;   /* la plazoleta y la planta baja, a nivel; los andenes, 22 cm sobre la calzada */
const ccw = P => (areaP(P) > 0 ? P : P.slice().reverse()), dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), uni = (a, b) => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const p3 = (p, z) => [p[0], p[1], z], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
/* esquinas redondeadas con radio r allí donde el contorno quiebra más de 40° */
function redondea(P, r) { const n = P.length, out = []; for (let k = 0; k < n; k++) { const a = P[(k + n - 1) % n], b = P[k], c = P[(k + 1) % n], u = uni(b, a), v = uni(b, c); if (u[0] * v[0] + u[1] * v[1] < -.76) { out.push(b); continue; } const d = Math.min(r, dist(a, b) * .45, dist(b, c) * .45), p = [b[0] + u[0] * d, b[1] + u[1] * d], q = [b[0] + v[0] * d, b[1] + v[1] * d]; for (let i = 0; i <= 4; i++) { const t = i / 4, s = 1 - t; out.push([p[0] * s * s + 2 * b[0] * s * t + q[0] * t * t, p[1] * s * s + 2 * b[1] * s * t + q[1] * t * t]); } } return out; }
/* el bordillo de la manzana: hasta aquí llega el andén, que tiende este módulo */
const PLC = redondea(corrido(CAM_EJES, -3.45), 4.5), BB = bbox(PLC, 0);
const plano = (x, y) => CAM_PLANO.z0 + CAM_PLANO.gx * (x - CAM_PLANO.x0) + CAM_PLANO.gy * (y - CAM_PLANO.y0);

/* los cuerpos del edificio (contornos antihorarios) y la cota de su coronación según el IGAC */
const OESTE = [[5459.9, 5644.8], [5465.7, 5643.9], [5471, 5643.6], [5477.6, 5644.3], [5483, 5645.3], [5482.5, 5661.7], [5484, 5668.3], [5477.8, 5665.9], [5472.1, 5664.9], [5464, 5665.4], [5462.2, 5656]];
const SUR = [[5483, 5645.3], [5485.8, 5640.8], [5522.1, 5673.9], [5510, 5687], [5482.5, 5661.7]];
const FAJA = [[5485.8, 5640.8], [5493.4, 5633.6], [5523.2, 5661.2], [5520.1, 5664.7], [5525.2, 5669.5], [5522.1, 5673.9]];
const BAJO = [[5525.2, 5669.5], [5529.7, 5673.7], [5524.2, 5679.7], [5526.4, 5683.9], [5516.4, 5694.9], [5515.2, 5693.5], [5510, 5687], [5522.1, 5673.9]];
const GALERIA = [[5482.5, 5661.7], [5510, 5687], [5515.2, 5693.5], [5505.2, 5688.4], [5501, 5684.5], [5496.6, 5680.4], [5487.5, 5671.8], [5484, 5668.3]];
const CENTRO = [[5481.1, 5698], [5492.5, 5697.6], [5490.8, 5695.2], [5496.5, 5689.2], [5501, 5684.5], [5505.2, 5688.4], [5515.2, 5693.5], [5499.1, 5710.5], [5492.9, 5704.2], [5481.7, 5704.8]];
const BIBLIO = [[5473.3, 5712.8], [5481.7, 5704.8], [5492.9, 5704.2], [5501.3, 5712.8], [5488.1, 5727.2]];
const VESTIB = [[5468.8, 5709.8], [5471.2, 5707.1], [5477.6, 5701.7], [5481.1, 5698], [5481.7, 5704.8], [5473.3, 5712.8], [5469.1, 5713.3]];
const redondo = (c, r, n) => Array.from({ length: n }, (_, k) => [c[0] + Math.cos(k / n * 6.2832) * r, c[1] + Math.sin(k / n * 6.2832) * r]);
const TORRE = redondo([5484, 5671.6], 2.9, 18), ESCALERA = redondo([5508.2, 5701], 2.8, 16);
const CASETA = [[5478.3, 5634.6], [5488.4, 5635], [5486, 5641], [5478.1, 5643.6]];
/* el jardín interior, entre la plazoleta, la torre, la galería y el cuerpo central */
const JARDIN = ccw([[5486.6, 5677.6], [5489, 5676.2], [5491.9, 5678.9], [5490.8, 5684.8], [5494.9, 5689], [5489.5, 5694.8], [5486.8, 5692.4], [5484.6, 5689], [5483.4, 5684.6]]);
/* todo lo que va a nivel: plazoleta, edificio y jardín */
const PLAT = ccw([[5459.9, 5644.8], [5465.7, 5643.9], [5471, 5643.6], [5478.1, 5643.6], [5478.3, 5634.6], [5493.4, 5633.6], [5523.2, 5661.2], [5520.1, 5664.7], [5529.7, 5673.7], [5524.2, 5679.7], [5526.4, 5683.9], [5516.4, 5694.9], [5515.2, 5693.5], [5511, 5698.3], [5511.2, 5701.5], [5508.6, 5703.9], [5506.2, 5703.2], [5499.1, 5710.5], [5501.3, 5712.8], [5488.1, 5727.2], [5473.3, 5712.8], [5469.1, 5713.3],
  [5462.5, 5714.8], [5452, 5712], [5428, 5694.6], [5437.9, 5683.3], [5446.9, 5677.5], [5456.7, 5670.6], [5464, 5665.4], [5462.2, 5656]]);
/* la rampa del sótano: estaciones de sus dos muros, con la cota media de los dos */
const enY = (L, x) => { for (let k = 1; k < L.length; k++) if (x <= L[k][0] || k === L.length - 1) { const t = clamp((x - L[k - 1][0]) / (L[k][0] - L[k - 1][0]), 0, 1); return [lerp(L[k - 1][1], L[k][1], t), lerp(L[k - 1][2], L[k][2], t)]; } };
const BOCA = [[5446.6, 5645.7], [5453.6, 5637.2]];
const RAMPA = [0, .15, .3, .45, .6, .75, .9, 1].map(t => { const xn = lerp(BOCA[0][0], 5478.2, t), xs = lerp(BOCA[1][0], 5478.2, t), n = enY(CAM_RAMPA_N, xn), s = enY(CAM_RAMPA_S, xs); return { n: [xn, t === 1 ? 5643.4 : n[0]], s: [xs, s[0]], z: t === 0 ? plano(5450, 5641) + .05 : (n[1] + s[1]) / 2 }; });
const RAMPAP = ccw(RAMPA.map(r => r.n).concat(RAMPA.slice().reverse().map(r => r.s))), EJER = RAMPA.map(r => mix(r.n, r.s, .5));
const enRampa = (x, y) => { let b = 1e9, z = 0; for (let k = 1; k < RAMPA.length; k++) { const a = EJER[k - 1], c = EJER[k], l = dist(a, c), t = clamp(((x - a[0]) * (c[0] - a[0]) + (y - a[1]) * (c[1] - a[1])) / (l * l), 0, 1), q = mix(a, c, t), d = Math.hypot(x - q[0], y - q[1]); if (d < b) { b = d; z = lerp(RAMPA[k - 1].z, RAMPA[k].z, t); } } return z; };
/* la escalinata del suroccidente (borde de la plazoleta, de la avenida al edificio) y la rampa peatonal a su lado */
const ESCAL = [[5428, 5694.6], [5437.9, 5683.3], [5446.9, 5677.5]], RAMPITA = [[5448.4, 5675.8], [5441.4, 5667.6]];
/* suelos de la manzana, leídos de la foto aérea */
const CESPED_O = ccw([[5443.6, 5666.4], [5450.2, 5674.2], [5456, 5670], [5462.9, 5665], [5461.4, 5657.6], [5457.3, 5657.6], [5455.3, 5650.8], [5459, 5649], [5447.8, 5649.6], [5437.6, 5661.6]]);
const CESPED_N = ccw([[5454.4, 5714.6], [5462.6, 5716.6], [5472.2, 5714.2], [5488, 5729.2], [5503, 5713], [5501, 5710.6], [5507, 5704.8], [5511.4, 5703.4], [5513.4, 5698.6], [5517, 5696.4], [5527.6, 5685], [5531.4, 5685.4], [5486.6, 5750], [5478.6, 5749], [5455.6, 5725.4], [5449.6, 5719.2]]);
const CESPED_S = ccw([[5455.6, 5634.8], [5464.6, 5634], [5476.6, 5634.6], [5476.6, 5630.4], [5463, 5629]]);
const BAHIA = ccw([[5426.4, 5668], [5430.4, 5673.9], [5418.6, 5687.4], [5413.8, 5683.4]]);
const C19 = [5512.1, 5634.8], DC = [.7095, .7047], NC = [-.7047, .7095], FC = (s, o) => [C19[0] + DC[0] * s + NC[0] * o, C19[1] + DC[1] * s + NC[1] * o];   /* s por la carrera 19, o hacia el edificio */
const PARQ = ccw([FC(-3, 3.5), FC(39, 3.5), FC(39, 8.6), FC(-3, 8.6)]), PATIO = ccw([[5478, 5627.5], [5490.6, 5630.2], [5489.6, 5634.2], [5478, 5634.2]]);
/* el centro de los anillos, los discos de gravilla del piso, la isleta de las banderas, el letrero y el respiradero del sótano */
const FU = [5470, 5695.8], RESPIRA = [5443, 5655.2], ISLETA = [5447.5, 5694.2], PILON = [5461.8, 5716.6];
const DISCOS = [[5456.8, 5683.4, 1.9], [5462.9, 5678.9, 1.7], [5468.4, 5677.8, 1.8], [5455.8, 5706.6, 1.8], [5452.6, 5700.6, 1.6]];
/* jardineras de ladrillo: la larga al pie del bloque de occidente, la de la lámpara y la del letrero */
const JARDINERAS = [[[5448.2, 5678.6], [5457, 5672.4], [5465.4, 5669.4], [5466, 5671.4], [5458.2, 5674.4], [5449.6, 5680.4]], [[5450.2, 5684.6], [5453.6, 5683], [5455, 5685.6], [5453.8, 5688.4], [5451.2, 5688.6]], [[5458.4, 5715.4], [5465.2, 5716.6], [5464.8, 5719], [5458, 5717.8]]].map(ccw);
/* el atrio de la entrada, dos peldaños por encima de la plazoleta */
const ATRIO = ccw([[5464, 5665.4], [5472.1, 5664.9], [5477.8, 5665.9], [5481.6, 5668.6], [5481, 5672], [5482, 5674.6], [5484.4, 5677.2], [5479, 5677], [5472.4, 5673.4], [5466.6, 5671], [5465.6, 5669]]);

/* ───────── el relieve ───────── */
const fuera = (x, y) => (dentro(x, y, PLC) ? 0 : dlinea(x, y, PLC, true));
const nivel = (x, y) => (dentro(x, y, PLAT) ? ZP : dentro(x, y, RAMPAP) ? enRampa(x, y) : plano(x, y));
const alto = (x, y, z) => { const t = 1 - smooth(11, 44, fuera(x, y)); return t <= 0 ? z : lerp(z, nivel(x, y), t); };
export function padCamDosq() {
  const pad = { x0: BB[0] - 46, y0: BB[1] - 46, x1: BB[2] + 46, y1: BB[3] + 46, calles: true, top: alto,
    /* el terreno que se dibuja va hundido bajo la manzana, y junto a la rampa lo bastante para que esta quepa */
    cut: (x, y, z) => { if (!dentro(x, y, PLC)) return alto(x, y, z); const d = dlinea(x, y, PLC, true); return plano(x, y) - .4 * smooth(0, .6, d) - 6.2 * smooth(.6, 9, d) * (1 - smooth(9, 20, dlinea(x, y, EJER, false))); } };
  (W.pads = W.pads || []).push(pad); CAMD.pad = pad;
}

/* ───────── antes de levantar la ciudad ───────── */
export function prepCamDosq() {
  if (!CAMD.pad || !W.cellPT || !W.bHide) return;
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && dentro(W.bCx[b], W.bCy[b], PLC)) { W.bHide[b] = 1; CAMD.ocultos++; }
  /* la calle de servicio de la rampa la tiende este módulo */
  if (W.ways) for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || !(Q.cls >= 5)) continue; let ok = true; for (let k = 0; k < n && ok; k++) if (!dentro(Q[k * 2], Q[k * 2 + 1], PLC) && dlinea(Q[k * 2], Q[k * 2 + 1], PLC, true) > 5) ok = false;
    if (ok) { Q.park = 1; CAMD.vias++; for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; } }
  if (W.junc) for (const J of W.junc) if (dentro(J.x, J.y, PLC) && dlinea(J.x, J.y, PLC, true) > 2) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || dentro(x, y, PLC); }
  const m = new Mascara(BB[0] - 3, BB[1] - 3, BB[2] + 3, BB[3] + 3, 2); m.poli(PLC, 1); m.aplica();
  siembra(); CAMD.listo = true;
}
const planta = (p, h, esp, o) => { const x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2);
  W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 });
  arbol(x, y, h, esp, Object.assign({ z: nivel(x, y) + (dentro(x, y, PLAT) ? .05 : ZS + .04) }, o || {})); if (esp === 'real' || esp === 'plumosa') CAMD.palmas++; else if (h > 3) CAMD.arboles++; };
function siembra() {
  /* las palmas entre la plazoleta y la avenida */
  for (const [x, y, h] of [[5465.4, 5733.4, 11], [5475.8, 5734.2, 12], [5466.7, 5727.4, 10], [5457, 5722.6, 8.5], [5470.8, 5722.4, 10.5], [5482, 5738, 11.5], [5478.4, 5727.6, 9.5]]) planta([x, y], h, 'real');
  for (const [x, y, h, e] of [[5483, 5745.6, 9.5, 'mango'], [5489.6, 5741, 8, 'ficus'], [5474, 5741.4, 8.5, 'mango'], [5500.8, 5724.6, 5, 'guayacan'], [5507, 5710.8, 6, 'almendro'], [5524.6, 5691, 5.5, 'guayacan'],
    /* la explanada de los árboles, junto a la calle 35B */ [5423.6, 5691.6, 8.5, 'saman'], [5427.4, 5685, 9, 'saman'], [5432.6, 5672.6, 8, 'saman'], [5438, 5666.6, 7.5, 'saman'], [5467, 5631.6, 4.5, 'almendro']]) planta([x, y], h, e);
  for (const [x, y, h] of [[5499.6, 5636], [5501, 5637.2], [5500.8, 5635.6]].map((q, k) => [...q, 7.5 + k * .5])) planta([x, y], h, 'real');
  /* arecas del jardín interior y de las jardineras */
  for (const [x, y, h] of [[5486, 5680.6, 5.4], [5488.6, 5683.6, 6], [5485.6, 5686, 5], [5489.6, 5688.6, 5.6], [5487.6, 5691.4, 5], [5458, 5673.4, 5.2], [5462.4, 5671.8, 5.8], [5464.6, 5670.6, 4.8]]) planta([x, y], h, 'plumosa');
  for (const [x, y] of [[5450.4, 5678.4], [5453.6, 5676], [5456, 5674.4], [5459.8, 5672.8], [5459.4, 5716.6], [5461.8, 5715.8], [5464, 5717.6]]) planta([x, y], .95, 'duranta');
  for (const [x, y] of [[5452.2, 5684.8], [5453.6, 5686.6], [5491.4, 5688.4], [5488.4, 5679.6], [5459.6, 5632.4], [5472.4, 5632.4], [5463, 5633], [5509.6, 5706.6], [5519.4, 5696.6]]) planta([x, y], 1.6, 'flor', { ancho: 2 });
  for (let k = 0; k < 7; k++) planta(mix([5444.6, 5666.4], [5451, 5673.8], k / 6), .9, 'duranta');
}

/* ───────── texturas y calcas ───────── */
const LAD = ['#b85c3e', '#ae5438', '#c06545', '#a84f35', '#b4593c'], NAR = '#cc7748', VO = 3.5, PI = 4.1;
function calcas() {
  const A = new Lienzo(2048, 2560), R = rnd(3644), Q = 100, LZ = ['#ffe2b4', '#ffd9a0', '#e6ecff'];
  const ladrillo = (P, x, y, a, b) => { P.r(x, y, a, b, '#93503c'); for (let j = 0, yy = y; yy < y + b; j++, yy += .1) for (let xx = x - (j & 1) * .14; xx < x + a; xx += .28) { const x0 = Math.max(x, xx) + .006, w = Math.min(xx + .27, x + a) - x0; if (w > .01) P.r(x0, yy + .007, w, .084, LAD[(R() * 5) | 0]); } };
  const parado = (P, y) => { for (let x = 0; x < P.Wm; x += .1) P.r(x + .008, y, .084, .26, LAD[(R() * 5) | 0]); P.r(0, y - .015, P.Wm, .015, 'rgba(70,30,20,.6)'); };
  const curso = (P, y) => { P.r(0, y, P.Wm, .11, '#9a958b'); };
  /* ventana hundida: vidrio oscuro con aluminio, dintel de concreto y otra franja de vidrio encima */
  const ventana = (P, x, y, a, b, luz, n) => { const h = b * .68, d = b * .17; P.r(x - .04, y - .08, a + .08, .08, '#4d2c22'); P.grad(x, y, a, b, '#141a1f', '#3a464c'); const m = n || 2; for (let i = 0; i < m; i++) { if (R() < .45) P.r(x + a * i / m, y + h * (.35 + R() * .3), a / m, h * .4, 'rgba(214,206,188,.8)'); if (luz) P.luz(x + a * i / m, y, a / m, h, luz); }
    for (let i = 0; i <= m; i++) P.rr(x + (a - .045) * i / m, y, .045, h, '#6f6a62'); P.rr(x, y + h, a, d, '#a5a196'); P.rr(x, y + b - .06, a, .06, 'rgba(10,8,8,.7)'); P.rr(x, y, .05, b, 'rgba(20,10,8,.35)'); };
  [LZ[0], 0, LZ[2], 0].forEach((lz, k) => A.add('v' + k, VO, PI, Q, P => { ladrillo(P, 0, 0, VO, PI); ventana(P, .45, 1.05, 2.6, 2.05, lz, 3); parado(P, 3.5); }));
  A.add('b0', VO, PI, Q, P => { ladrillo(P, 0, 0, VO, PI); ventana(P, .4, .45, 2.7, 2.75, LZ[0], 2); parado(P, 3.5); });
  A.add('b1', VO, PI, Q, P => { ladrillo(P, 0, 0, VO, PI); P.grad(.5, 0, 2.5, 2.9, '#12171b', '#333d42'); P.luz(.5, 0, 2.5, 2.7, LZ[1]); for (const x of [.5, 1.3, 1.72, 2.14, 2.95]) P.rr(x, 0, .05, 2.9, '#5b4a3b'); P.rr(.5, 2.2, 2.5, .06, '#5b4a3b'); parado(P, 3.5); });
  A.add('m', VO, PI, Q, P => { ladrillo(P, 0, 0, VO, PI); });
  A.add('mc', VO, PI, Q, P => { ladrillo(P, 0, 0, VO, PI); curso(P, 3.72); });
  /* ventanas pequeñas: las de la biblioteca (tres por vano) y las altas del ala sur */
  A.add('s', VO, PI, Q, P => { ladrillo(P, 0, 0, VO, PI); for (const x of [.4, 1.45, 2.5]) ventana(P, x, 1.35, .62, 1.3, LZ[1], 1); curso(P, 3.72); });
  A.add('q', VO, 3.4, Q, P => { ladrillo(P, 0, 0, VO, 3.4); for (const x of [.35, 1.95]) ventana(P, x, 1.35, 1.2, 1.05, LZ[0], 2); });
  A.add('h', VO, PI, Q, P => { ladrillo(P, 0, 0, VO, PI); ventana(P, .6, 2, 2.3, 1.15, LZ[1], 3); });
  /* el testero de occidente, pintado: liso abajo y con ventanas arriba */
  const pinta = P => { P.r(0, 0, VO, PI, NAR); for (let k = 0; k < 40; k++) P.r(R() * VO, R() * PI, .3 + R(), .02 + R() * .3, 'rgba(120,50,20,.05)'); };
  A.add('o', VO, PI, Q, pinta); A.add('ow', VO, PI, Q, P => { pinta(P); ventana(P, .3, 1.15, 2.9, 1.95, LZ[0], 2); });
  /* la rendija de vidrio de la torre */
  A.add('t', 1, 4, 80, P => { ladrillo(P, 0, 0, 1, 4); P.grad(.12, 0, .76, 4, '#10161a', '#2b363c'); P.luz(.12, 0, .76, 4, LZ[0]); for (const x of [.12, .84]) P.rr(x, 0, .05, 4, '#4a4640'); P.rr(.12, 1.95, .76, .06, '#4a4640'); });
  /* la biblioteca: zaguán con su aviso, y la vidriera corrida del segundo piso */
  A.add('zag', 5.6, 3.7, Q, P => { P.r(0, 0, 5.6, 3.7, '#241c19'); P.r(1.9, 0, 3.5, 2.7, '#d9d6cd'); P.r(3.1, .7, 2, 1.5, '#7fb08a'); P.r(3.1, 1.6, 2, .6, '#dfe9e6'); P.r(2.2, 1.3, .6, .8, '#37424a'); P.luz(1.9, 0, 3.5, 2.7, '#b89a66'); P.rr(.1, 2.85, 5.4, .75, '#d8d6d2'); P.r(.25, 2.93, .5, .6, '#8a2c2c'); P.texto('BIBLIOTECA MUNICIPAL', 3.12, 3.08, .36, '#1d1d1f', '700', PALO); P.luz(.1, 2.85, 5.4, .75, '#55514a'); });
  A.add('vid', 6.6, 2.1, Q, P => { P.grad(0, 0, 6.6, 2.1, '#1c2227', '#5a656a'); for (let i = 0; i < 12; i++) { if (R() < .5) P.r(i * .55, .1, .55, 1.95, 'rgba(206,198,184,.5)'); P.rr(i * .55, 0, .05, 2.1, '#4a433c'); if (R() < .6) P.luz(i * .55, 0, .55, 2.1, LZ[0]); } P.rr(0, 2.04, 6.6, .06, '#4a433c'); P.rr(0, 0, 6.6, .06, '#4a433c'); });
  /* la puerta del Concejo */
  A.add('conc', 5.6, 3.5, Q, P => { P.r(0, 0, 5.6, 3.5, '#a9a599'); P.grad(0, 0, 5.6, 3.05, '#14181b', '#30373b'); P.luz(0, 0, 5.6, 1.95, LZ[1]); for (const x of [0, 1, 1.95, 2.9, 3.8, 4.75, 5.54]) P.rr(x, 0, .06, x === 0 || x > 5 || x === 1 || x === 4.75 ? 3.05 : 2, '#4d3a2a'); for (const y of [0, 2, 3]) P.rr(0, y, 5.6, .06, '#4d3a2a'); P.r(1, 0, 3.8, .45, '#4d3a2a'); P.texto('CONCEJO', 2.9, 2.55, .34, '#e2574c', '800', PALO); P.texto('DOSQUEBRADAS', 2.9, 2.2, .24, '#efeae2', '800', PALO); });
  const aviso = (k, w, h, f) => A.add(k, w, h, 100, f);
  aviso('not', 2.6, .75, P => { P.rr(0, 0, 2.6, .75, '#2b2c2f'); P.r(.12, .42, .75, .2, '#c8302b'); P.texto('NOTARÍA', .5, .45, .14, '#fff', '700', PALO); P.texto('DOSQUEBRADAS', 1.45, .16, .22, '#e8e6e0', '700', PALO); });
  aviso('toldo', 2.6, 1, P => { P.rr(0, 0, 2.6, 1, '#c22a30'); P.texto('NOTARÍA', 1.3, .48, .42, '#1b1b1d', '800', PALO); P.r(1.05, .12, .5, .24, '#fff'); });
  /* pórtico de la carrera 19: pilares de ladrillo con rejas grises entre ellos y el fondo en sombra */
  const barras = (P, y, h) => { for (let x = .06; x < P.Wm; x += .165) P.rr(x, y, .06, h - (Math.round(x / .165) % 2) * .12, '#8f9290'); for (const f of [.12, .8]) P.rr(0, y + h * f, P.Wm, .06, '#7c7f7e'); };
  A.add('reja', VO, PI, Q, P => { P.grad(0, 0, VO, 3, '#1b1614', '#3a2620'); P.luz(0, 0, VO, 2.9, '#3a2c1c'); barras(P, .25, 2.45); P.rr(0, 0, VO, .25, '#8b8478'); for (const x of [0, VO - .3]) { ladrillo(P, x, 0, .3, 3); P.luz(x, 0, .3, 3, '#000'); } ladrillo(P, 0, 2.95, VO, PI - 2.95); parado(P, 3.75); });
  A.add('bar', VO, 2.1, 80, P => barras(P, 0, 2.1));
  /* paño del mirador curvo y ventana suelta del piso alto de la biblioteca */
  A.add('mir', 1.1, 4.6, Q, P => { ladrillo(P, 0, 0, 1.1, 4.6); P.grad(0, 1.2, 1.1, 1.9, '#1a2126', '#4a5559'); P.luz(0, 1.2, 1.1, 1.9, LZ[0]); P.rr(0, 1.2, .05, 1.9, '#4a433c'); P.rr(0, 1.12, 1.1, .08, '#4d2c22'); P.rr(0, 3.1, 1.1, .3, '#b9ab7d'); });
  A.add('w1', VO, PI, Q, P => { ladrillo(P, 0, 0, VO, PI); ventana(P, 1.1, 1.5, 1.25, 1.25, 0, 2); });
  aviso('par', 7.6, .42, P => { P.rr(0, 0, 7.6, .42, '#e8bf2e'); P.texto('PARQUEADERO  ·  ALTURA MÁX. 2,20 m', 3.8, .11, .24, '#1c1c1c', '700', PALO); });
  A.add('pilon', 1.9, 7, 60, P => { P.r(0, 0, 1.9, 7, '#a7a69d'); for (let k = 0; k < 120; k++) P.r(R() * 1.9, R() * 7, .02 + R() * .3, .1 + R() * .7, 'rgba(70,72,66,.06)'); ['M', 'A', 'C'].forEach((t, i) => P.texto(t, .95, 1.55 + i * 1.75, 1.15, '#8f7434', '800', PALO)); });
  A.add('band', 1.5, 1, 80, d => { d.r(0, .5, 1.5, .5, '#f2c500'); d.r(0, .25, 1.5, .25, '#1d3f9a'); d.r(0, 0, 1.5, .25, '#c8102e'); });
  A.add('bris', 1.5, 1, 80, d => { d.r(0, 0, 1.5, 1, '#14804a'); for (let k = 0; k < 14; k++) { const u = k / 13; d.r(.2 + u * 1.1, .28 + Math.sin(u * 3.14) * .4, .07, .07, '#f2f2ee'); } });   /* Risaralda: verde con sus estrellas */
  A.add('bdos', 1.5, 1, 80, d => { d.r(0, .5, 1.5, .5, '#2c9a4b'); d.r(0, 0, 1.5, .5, '#f0c419'); });   /* la verde y amarilla, tal como se ve en las fotos */
  A.add('teja', 2, 2, 60, P => { P.r(0, 0, 2, 2, '#b0623f'); for (let x = 0; x < 2; x += .2) { P.r(x, 0, .05, 2, 'rgba(60,20,10,.35)'); P.r(x + .09, 0, .05, 2, 'rgba(255,205,170,.2)'); } for (let y = 0; y < 2; y += .4) P.r(0, y, 2, .03, 'rgba(50,20,10,.3)'); });
  return A;
}
/* el piso de la plazoleta, entero en un lienzo: ladrillo con los anillos de la foto aérea */
const BP = bbox([[5427.5, 5664], [5491, 5716]], 0);
function piso() {
  const t = tex(1536, 1258, (c, w, h) => { const k = w / (BP[2] - BP[0]), X = x => (x - BP[0]) * k, Y = y => h - (y - BP[1]) * k, R = rnd(909); c.fillStyle = '#8f5b48'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(60,34,26,.28)'; c.lineWidth = 1.5; for (let q = -80; q < 80; q += 2) { for (const [dx, dy] of [[.78, .62], [-.62, .78]]) { const ox = FU[0] - dy * q, oy = FU[1] + dx * q; c.beginPath(); c.moveTo(X(ox - dx * 90), Y(oy - dy * 90)); c.lineTo(X(ox + dx * 90), Y(oy + dy * 90)); c.stroke(); } }
    for (const [r, col] of [[18.4, '#6f4437'], [18, '#a8715a'], [13.2, '#8a5746'], [12, '#ac765e'], [10.3, '#84513f'], [8.9, '#a66f58'], [7.4, '#7f4e3e'], [5.8, '#b3806a']]) { c.fillStyle = col; c.beginPath(); c.arc(X(FU[0]), Y(FU[1]), r * k, 0, 6.2832); c.fill(); }
    for (const [x, y, q] of DISCOS) for (const [m, col] of [[1.75, '#a8715a'], [1.45, '#94594a'], [1, '#6f675c']]) { c.fillStyle = col; c.beginPath(); c.arc(X(x), Y(y), q * m * k, 0, 6.2832); c.fill(); }
    c.strokeStyle = 'rgba(55,30,24,.16)'; for (let r = 4; r < 18; r += .5) { c.beginPath(); c.arc(X(FU[0]), Y(FU[1]), r * k, 0, 6.2832); c.stroke(); } for (let a = 0; a < 48; a++) { const u = a / 48 * 6.2832; c.beginPath(); c.moveTo(X(FU[0] + Math.cos(u) * 4), Y(FU[1] + Math.sin(u) * 4)); c.lineTo(X(FU[0] + Math.cos(u) * 18), Y(FU[1] + Math.sin(u) * 18)); c.stroke(); }
    for (let i = 0; i < 26000; i++) { c.fillStyle = i & 1 ? 'rgba(45,25,18,.13)' : 'rgba(240,205,185,.1)'; c.fillRect(R() * w, R() * h, 2 + R() * 5, 1 + R() * 3); } for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(40,34,30,.06)'; c.beginPath(); c.ellipse(R() * w, R() * h, 20 + R() * 70, 14 + R() * 40, R() * 3, 0, 6.3); c.fill(); } });
  return new THREE.MeshStandardMaterial({ map: t, roughness: .9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
}

/* ───────── la obra ───────── */
export function buildCamDosq() {
  if (!CAMD.listo) return;
  const O = new Obra('cam-dosquebradas'), Om = new Obra('cam-muebles'), K = kit(O), LUCES = [], A = calcas(), mA = A.mat(.85), S = O.S, DS = THREE.DoubleSide; TRK.nightMats = (TRK.nightMats || []).concat([mA]);
  const std = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, metalness: 0 }, o || {}));
  const mCrema = std(0xd9d2bf), mMuro = std(0xa9a498, { side: DS }), mLad = std(0xb4593c), mGranate = std(0x6e3226), mCop = std(0x4a3a34), mHierro = std(0x1d1f22, { roughness: .45, metalness: .5 }), mAgua = std(0xb9cf9a, { roughness: .12, metalness: .05 }), mVerde = std(0x3c5a34), mAzul = std(0x2f7fc4), mRama = std(0x3a6038, { side: DS }), mTronco = std(0x5b4c3d), mToldo = std(0x3a3c40, { side: DS }), mAmar = std(0xe8bf2e, { roughness: .6 }), mBlanco = std(0xf0efea, { roughness: .6 }), mNegro = std(0x17191b, { side: DS }), mTierra = std(0x5a4632), M = { pintura: std(0xffffff, { vertexColors: true, roughness: .4, metalness: .25, side: DS }) };
  const zN = (x, y) => plano(x, y), z = p => nivel(p[0], p[1]) + (dentro(p[0], p[1], PLAT) || dentro(p[0], p[1], RAMPAP) ? 0 : ZS);
  const tiende = (P, H, dz, mat, tile, zf, maxL) => drape(O.bs(mat), P, (H || []).map(h => h.slice().reverse()), dz, (x, y) => [x / tile, y / tile], maxL || 9, zf || zN), aPlomo = () => ZP;

  /* 1. suelos: andén de concreto en toda la manzana, prados, bahías y la plataforma con sus muros */
  const HUECO = ccw(PLAT.slice(4).concat([PLAT[0]], RAMPA.map(r => r.n).slice(0, 1), RAMPA.map(r => r.s)));   /* plataforma y rampa, de un solo trazo */
  tiende(PLC, [HUECO], ZS, S.con, 2.4);
  for (const P of [CESPED_O, CESPED_N, CESPED_S]) tiende(P, null, ZS + .06, S.pas, 5);
  for (const P of [BAHIA, PARQ, PATIO]) tiende(P, null, ZS + .035, S.asf, 6);
  { const mP = piso(); drape(O.bs(mP), PLAT, [JARDIN.slice().reverse()], .01, (x, y) => [(x - BP[0]) / (BP[2] - BP[0]), (y - BP[1]) / (BP[3] - BP[1])], 60, aPlomo); tiende(JARDIN, null, .06, S.pas, 5, aPlomo); }
  { const B = O.buf(mMuro), n = PLAT.length; for (let k = 0; k < n; k++) { const a = PLAT[k], b = PLAT[(k + 1) % n], bajo = Math.max(a[1], b[1]) < 5646 && Math.min(a[0], b[0]) < 5479 ? 1440 : 0; B.quad(p3(a, bajo || zN(a[0], a[1]) - .5), p3(b, bajo || zN(b[0], b[1]) - .5), p3(b, ZP + .01), p3(a, ZP + .01)); }
    const C = O.buf(O.M.hormigon); for (let k = 0; k < PLC.length; k++) { const a = PLC[k], b = PLC[(k + 1) % PLC.length], m = Math.max(1, Math.ceil(dist(a, b) / 7)); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = mix(a, b, (i + 1) / m), zp = zN(p[0], p[1]), zq = zN(q[0], q[1]); C.wall(p, q, zp + ZS + .015, zq + ZS + .015, zp - .15, zq - .15, .16, 1); } }
    /* bordillo del jardín interior */
    for (let k = 0; k < JARDIN.length; k++) C.wall(JARDIN[k], JARDIN[(k + 1) % JARDIN.length], ZP + .3, ZP + .3, ZP, ZP, .2, 1); }
  /* la escalinata del suroccidente: peldaños granates con la arista amarilla arriba y abajo */
  { const nr = ESCAL.slice(1).map((b, k) => { const d = uni(ESCAL[k], b); return [-d[1] * -1, d[0] * -1]; }), n = [[-nr[0][0], -nr[0][1]], [-nr[1][0], -nr[1][1]]].map(q => (dentro(5437.9 + q[0] * 2, 5683.3 + q[1] * 2, PLAT) ? [-q[0], -q[1]] : q)), mi = 1 / (1 + n[0][0] * n[1][0] + n[0][1] * n[1][1]);
    const lin = e => [[ESCAL[0][0] + n[0][0] * e, ESCAL[0][1] + n[0][1] * e], [ESCAL[1][0] + (n[0][0] + n[1][0]) * mi * e, ESCAL[1][1] + (n[0][1] + n[1][1]) * mi * e], [ESCAL[2][0] + n[1][0] * e, ESCAL[2][1] + n[1][1] * e]], B = O.buf(mGranate), Ba = O.buf(mAmar), m = 8, HU = .36, base = zN(5437, 5680) + ZS - .12, pie = lin(m * HU).map(q => zN(q[0], q[1]) + ZS + .02), zj = (k, j) => ZP + .015 - (ZP + .015 - pie[k]) * j / m;
    for (let j = 0; j < m; j++) { const a = lin(j * HU), b = lin((j + 1) * HU); for (let k = 0; k < 2; k++) { const l = k + 1, u = zj(k, j), v = zj(l, j), u1 = zj(k, j + 1), v1 = zj(l, j + 1); B.quad(p3(b[k], u), p3(b[l], v), p3(a[l], v), p3(a[k], u)); (j === 0 || j === m - 1 ? Ba : B).quad(p3(b[k], u - .06), p3(b[l], v - .06), p3(b[l], v), p3(b[k], u)); B.quad(p3(b[k], u1 - (j === m - 1 ? .3 : 0)), p3(b[l], v1 - (j === m - 1 ? .3 : 0)), p3(b[l], v - .06), p3(b[k], u - .06)); } }
    /* los costados: muro de concreto junto a la rampa peatonal y muro de ladrillo del lado de la avenida */
    const f = lin(m * HU), z0 = base - .3; O.buf(mMuro).wall(ESCAL[2], f[2], ZP + .45, base + .5, z0, z0, .3, 2); O.buf(mLad).wall(ESCAL[0], f[0], ZP + .5, base + .6, z0, z0, .3, 2); }
  /* la rampa peatonal, con sus barandas */
  { const [a, b] = RAMPITA, d = uni(a, b), q = (p, s, h) => [p[0] - d[1] * s, p[1] + d[0] * s, h], zb = zN(b[0], b[1]) + ZS + .03, B = O.bs(S.con), L = dist(a, b); B.quad(q(a, -.95, ZP + .01), q(b, -.95, zb), q(b, .95, zb), q(a, .95, ZP + .01), [0, 0, L / 2.4, 0, L / 2.4, .8, 0, .8]);
    for (const s of [-1, 1]) { const u = q(a, s, 0), v = q(b, s, 0); O.buf(mMuro).wall(u, v, ZP + .12, zb + .12, zN(a[0], a[1]), zN(b[0], b[1]), .16, 2); for (const h of [.55, 1]) beam(Om.parts, p3(u, ZP + h), p3(v, zb + h), .05, .05, O.M.poste, false); for (let k = 0; k <= 5; k++) { const w = mix(u, v, k / 5), zw = lerp(ZP, zb, k / 5); beam(Om.parts, p3(w, zw), p3(w, zw + 1), .05, .05, O.M.poste, false); } } }
  /* la explanada de los árboles: cuadros de prado con bordillo */
  for (const [x, y, w] of [[5423.6, 5691.6, 3], [5427.4, 5685, 3.4], [5432.6, 5672.6, 3.2], [5438, 5666.6, 2.6], [5433.6, 5680, 3.2]]) { const d = uni([0, 0], [.66, -.75]), zc = zN(x, y) + ZS; box(O.parts, [x, y], zc - .2, w, w, .36, d, O.M.hormigon); box(O.parts, [x, y], zc + .1, w - .3, w - .3, .1, d, mVerde, false); }
  /* la araucaria */
  { const p = [5433.6, 5680], z0 = zN(p[0], p[1]) + ZS; cyl(O.parts, p, z0, .32, .06, 14.5, mTronco, 8); const Br = O.buf(mRama); for (let k = 0; k < 17; k++) { const t = k / 16, L = lerp(3.1, .45, Math.pow(t, 1.3)), zr = z0 + lerp(4.2, 14.3, t), n = 9 - (t * 3 | 0); for (let i = 0; i < n; i++) { const u = (i / n + k * .37) * 6.2832, c = Math.cos(u), v = Math.sin(u), w = .1 + L * .11, P = (d, e, h) => p3([p[0] + c * d - v * e, p[1] + v * d + c * e], zr + h); Br.quad(P(.1, -w * .4, 0), P(L * .6, -w, -.12), P(L * .6, w, -.12), P(.1, w * .4, 0)); Br.quad(P(L * .6, -w, -.12), P(L, -w * .25, .16), P(L, w * .25, .16), P(L * .6, w, -.12)); Br.quad(P(.1, 0, .05), P(L * .6, 0, -.32), P(L, 0, .16), P(L * .6, 0, .12)); } } }
  { const a = PLAT[PLAT.length - 8], b = PLAT[PLAT.length - 7], d = uni(a, b), n = [d[1], -d[0]], c = mix(a, b, .5), h = ZP - zN(c[0], c[1]) - ZS, m = Math.max(2, Math.round(h / .17)); for (let k = 0; k < m; k++) box(O.parts, [c[0] + n[0] * (k + .5) * .34, c[1] + n[1] * (k + .5) * .34], ZP - h - .4, 9, .34, h + .4 - (k + 1) * h / (m + 1), d, O.M.hormigon); CAMD.gradas = m; }
  /* murete de ladrillo a los lados de la gradería de la avenida */
  { const n = PLAT.length, a = PLAT[n - 8], b = PLAT[n - 7], L = dist(a, b), t = 5 / L, Bm = O.buf(mLad), Bk = O.buf(mAmar), mu = (p, q) => { Bm.wall(p, q, ZP + .1, ZP + .1, ZP - .1, ZP - .1, .3, 2); Bk.wall(p, q, ZP + .14, ZP + .14, ZP - .02, ZP - .02, .34, 2); }; mu(a, mix(a, b, .5 - t)); mu(mix(a, b, .5 + t), b); }
  /* jardineras y atrio */
  for (const [k, P] of JARDINERAS.entries()) { const zb = k === 2 ? zN(P[0][0], P[0][1]) + ZS : ZP, h = .62; for (let i = 0; i < P.length; i++) { O.buf(mLad).wall(P[i], P[(i + 1) % P.length], zb + h, zb + h, zb - .2, zb - .2, .28, 2); O.buf(mCop).wall(P[i], P[(i + 1) % P.length], zb + h + .05, zb + h + .05, zb + h, zb + h, .34, 2); } O.tapa(P, null, zb + h - .08, mTierra, 3, caja(P)); }
  { const mAt = std(0x9c5542), n = ATRIO.length; for (const [e, h] of [[0, .17], [-.38, .34]]) { const P = corrido(ATRIO, e), Bh = O.buf(mLad), Ba = O.buf(mAmar); O.tapa(P, null, ZP + h, mAt, 3, caja(P)); for (let k = 5; k < n; k++) { const a = P[k], b = P[(k + 1) % n]; Bh.quad(p3(a, ZP + h - .17), p3(b, ZP + h - .17), p3(b, ZP + h - .05), p3(a, ZP + h - .05)); Ba.quad(p3(a, ZP + h - .05), p3(b, ZP + h - .05), p3(b, ZP + h), p3(a, ZP + h)); } } }

  /* 2. la rampa del sótano */
  { const B = O.bs(S.con), Bm = O.buf(mMuro); for (let k = 1; k < RAMPA.length; k++) { const a = RAMPA[k - 1], b = RAMPA[k]; B.quad(p3(a.s, a.z), p3(b.s, b.z), p3(b.n, b.z), p3(a.n, a.z), [0, k - 1, 0, k, 3, k, 3, k - 1]);
      for (const [q, r] of [[a.n, b.n], [b.s, a.s]]) { const zq = q === a.n || q === a.s ? a.z : b.z, zr = r === a.n || r === a.s ? a.z : b.z; Bm.quad(p3(q, zq - .2), p3(r, zr - .2), p3(r, zN(r[0], r[1]) + ZS + .02), p3(q, zN(q[0], q[1]) + ZS + .02)); } }
    for (let k = 2; k < RAMPA.length; k++) { const a = RAMPA[k - 1].s, b = RAMPA[k].s; Bm.wall(a, b, zN(a[0], a[1]) + .75, zN(b[0], b[1]) + .75, zN(a[0], a[1]) + .1, zN(b[0], b[1]) + .1, .2, 2); }
    /* la boca bajo el edificio y el pórtico amarillo de la entrada */
    const f = RAMPA[RAMPA.length - 1], x = 5478.05; O.buf(mNegro).quad([x, 5643.3, f.z - .2], [x, 5636.2, f.z - .2], [x, 5636.2, f.z + 2.7], [x, 5643.3, f.z + 2.7]); Bm.quad([x, 5643.4, f.z + 2.7], [x, 5634.6, f.z + 2.7], [x, 5634.6, ZP], [x, 5643.4, ZP]);
    const zb = zN(5450, 5641) + ZS, [n, s] = BOCA; for (const p of [n, s]) cyl(O.parts, p, zb - .3, .09, .09, 3.1, mAmar, 8); beam(O.parts, p3(n, zb + 2.7), p3(s, zb + 2.7), .3, .42, mAmar); const d = uni(s, n), nr = [-d[1], d[0]], c = mix(n, s, .5); K.rotulo(O.buf(mA), A, 'par', [c[0] + nr[0] * .17, c[1] + nr[1] * .17], nr, 7.6, .42, zb + 2.49); }

  /* 3. los cuerpos del edificio. tipo de cada lado: v ventanas, m muro ciego, s ventanas pequeñas, h altas, o testero pintado */
  const Bf = O.buf(mA), Bc = O.buf(mCrema), Bl = O.buf(mLad), Bk = O.buf(mCop), Tg = O.T.gris;
  const paño = (p, q, z0, z1, c, fr) => { const U = A.uv(c), f = fr === undefined ? 1 : fr; Bf.quad(p3(p, z0), p3(q, z0), p3(q, z1), p3(p, z1), [U[0], U[1], lerp(U[0], U[2], f), U[3], lerp(U[0], U[4], f), U[5], U[6], U[7]]); };
  const pretil = (a, b, zT) => { const d = uni(a, b), nr = [d[1], -d[0]], off = (p, e) => [p[0] + nr[0] * e, p[1] + nr[1] * e]; Bl.wall(off(a, -.17), off(b, -.17), zT - .02, zT - .02, zT - .7, zT - .7, .26, 2); Bk.wall(off(a, -.1), off(b, -.1), zT + .07, zT + .07, zT - .05, zT - .05, .42, 2); };
  const cuerpo = (P, zT, o) => { const n = P.length, np = o.n, hp = (zT - ZP) / np;
    for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], L = dist(a, b), t = (o.lados && o.lados[k]) || o.t || 'v'; if (t !== '-') { const nv = o.tubo ? 1 : Math.max(1, Math.round(L / VO));
        for (let f = 0; f < np; f++) for (let i = 0; i < nv; i++) { const corto = L / nv < 1.9; let c = o.curso ? 'mc' : 'm';
          if (o.tubo) c = o.mir && o.mir(a, b) ? 'mir' : 'm'; else if (t === 'h' || t === 's' || t === 'q' || t === 'reja') c = corto ? c : t; else if (t === 'w') c = corto ? c : f === np - 1 ? 'w1' : 's'; else if (t === 'o') c = f === np - 1 && !corto ? 'ow' : 'o'; else if (t === 'v' && !corto) c = f === 0 ? (o.puertas && o.puertas.includes(k * 10 + i) ? 'b1' : 'b0') : 'v' + ((i * 7 + f * 3 + k * 5) % 4);
          paño(mix(a, b, i / nv), mix(a, b, (i + 1) / nv), ZP + f * hp, ZP + (f + 1) * hp, c, c === 'm' || c === 'mc' || c === 'o' ? Math.min(1, L / nv / VO) : 1); } }
      if (!o.inclinada && (t !== '-' || (o.pretil && o.pretil.includes(k)))) pretil(a, b, zT); }
    if (!o.inclinada) O.tapa(P, null, zT - .55, o.techo || Tg, 3, caja(P)); };
  /* los lados que dan a otro cuerpo igual de alto o más no se dibujan */
  cuerpo(OESTE, 1457.6, { n: 3, puertas: [60, 80], lados: { 4: '-', 5: '-', 9: 'o', 10: 'o', 0: 'm' } });
  cuerpo(SUR, 1457.6, { n: 3, lados: { 4: '-', 0: 'm', 1: 'q', 3: '-' }, pretil: [3] });
  /* sobre la galería asoma el último piso del ala sur, con sus ventanas pequeñas */
  { const a = SUR[3], b = SUR[4], nv = Math.round(dist(a, b) / VO); for (let i = 0; i < nv; i++) paño(mix(a, b, i / nv), mix(a, b, (i + 1) / nv), 1453.6, 1457.6, 'q'); }
  cuerpo(GALERIA, 1454.2, { n: 2, lados: { 0: '-', 1: '-', 2: '-', 3: '-' }, puertas: [50] });
  cuerpo(CENTRO, 1454.1, { n: 2, lados: { 4: '-', 5: '-', 0: 's', 8: '-', 9: '-' } });
  /* la biblioteca: la cubierta sube hacia la esquina de la avenida con la calle 36, y con ella las bandas de concreto */
  { const z0 = 1457.2, zc = q => z0 + 2.5 * clamp((q[1] - 5704.2) / 23, 0, 1), n = BIBLIO.length, U = A.uv('m'), Br = O.buf(mMuro); cuerpo(BIBLIO, z0, { n: 3, t: 's', curso: true, inclinada: true, lados: { 3: 'w' } });
    for (let k = 0; k < n; k++) { const a = BIBLIO[k], b = BIBLIO[(k + 1) % n], d = uni(a, b), nr = [d[1], -d[0]], o = (q, e) => [q[0] + nr[0] * e, q[1] + nr[1] * e]; Bf.quad(p3(a, z0), p3(b, z0), p3(b, zc(b) + .3), p3(a, zc(a) + .3), U); Bl.wall(o(a, -.17), o(b, -.17), zc(a) + .3, zc(b) + .3, zc(a) - .4, zc(b) - .4, .26, 2); Br.quad(p3(o(a, .03), zc(a) - .75), p3(o(b, .03), zc(b) - .75), p3(o(b, .03), zc(b) - .3), p3(o(a, .03), zc(a) - .3)); Bk.wall(o(a, -.1), o(b, -.1), zc(a) + .4, zc(b) + .4, zc(a) + .27, zc(b) + .27, .42, 2); if (k && k < n - 1) O.buf(Tg).tri(p3(BIBLIO[0], zc(BIBLIO[0])), p3(a, zc(a)), p3(b, zc(b)), [0, 0, 5, 0, 5, 5]); }
    /* la torrecilla con su rendija, sobre la calle 36 */
    const c = [5500.2, 5714.8], T = redondo(c, 1.35, 12), h = [.737, .676]; cuerpo(T, ZP + 8.9, { n: 2, tubo: true }); let m = 0, v = -9; T.forEach((e, k) => { const f = T[(k + 1) % 12], w = ((e[0] + f[0]) / 2 - c[0]) * h[0] + ((e[1] + f[1]) / 2 - c[1]) * h[1]; if (w > v) { v = w; m = k; } }); const g = q => [c[0] + (q[0] - c[0]) * 1.03, c[1] + (q[1] - c[1]) * 1.03]; for (let j = 0; j < 2; j++) paño(g(T[m]), g(T[(m + 1) % 12]), ZP + .9 + j * 3.6, ZP + 4.5 + j * 3.6, 't'); }
  cuerpo(VESTIB, 1453.8, { n: 2, curso: true, lados: { 0: 'm', 1: 'm', 2: 's', 3: 'm', 4: '-', 5: '-', 6: 'm' } });
  cuerpo(FAJA, 1450.3, { n: 1, t: 'reja', lados: { 5: '-' } });
  cuerpo(BAJO, 1448.9, { n: 1, t: 'reja', lados: { 7: '-', 6: '-' } });
  cuerpo(TORRE, 1459.2, { n: 4, tubo: true }); cuerpo(ESCALERA, 1454.6, { n: 2, tubo: true, mir: (a, b) => ((a[0] + b[0]) / 2 - 5508.2) * .737 + ((a[1] + b[1]) / 2 - 5701) * .676 > .4 });
  /* las rendijas de vidrio de la torre, hacia la plazoleta */
  for (const k of [6]) { const e = TORRE[k], f = TORRE[k + 1], c = [5484, 5671.6], q = p => [c[0] + (p[0] - c[0]) * 1.012, c[1] + (p[1] - c[1]) * 1.012]; for (let j = 0; j < 3; j++) paño(q(e), q(f), ZP + 1 + j * 3.8, ZP + 4.8 + j * 3.8, 't'); }
  /* el cuarto de máquinas detrás de la torre */
  { const P = [[5485.4, 5656.6], [5490.8, 5661.6], [5487.6, 5665.2], [5482.7, 5660.7]], zc = 1459.6; for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4]; paño(a, b, 1457, zc, 'm'); pretil(a, b, zc); } O.tapa(P, null, zc - .3, Tg, 3, caja(P)); }
  /* la biblioteca: segundo piso volado con su vidriera corrida sobre el zaguán, y la rendija de la esquina */
  { const a = VESTIB[1], b = VESTIB[2], d = uni(a, b), nr = [d[1], -d[0]], q = (s, e) => [a[0] + d[0] * s + nr[0] * e, a[1] + d[1] * s + nr[1] * e], z1 = ZP + 3.75, z2 = 1453.8, s0 = 1.1, s1 = 8, V = .9;
    paño(q(1.7, .03), q(7.3, .03), ZP + .1, ZP + 3.8, 'zag'); for (const [u, v] of [[q(s0, 0), q(s0, V)], [q(s0, V), q(s1, V)], [q(s1, V), q(s1, 0)]]) { const L = dist(u, v), m = Math.max(1, Math.round(L / VO)); for (let i = 0; i < m; i++) paño(mix(u, v, i / m), mix(u, v, (i + 1) / m), z1, z2, 'mc', Math.min(1, L / m / VO)); pretil(u, v, z2); }
    const base = [q(s0, 0), q(s1, 0), q(s1, V), q(s0, V)]; O.tapa(base, null, z1, mCrema, 3, caja(base)); O.tapa(base, null, z2 - .1, Tg, 3, caja(base)); paño(q(s0 + .12, V + .03), q(s1 - .12, V + .03), z1 + 1.35, z1 + 3.35, 'vid');
    /* gradas y rampa del zaguán */
    for (let k = 0; k < 3; k++) box(O.parts, q(2.7, .3 + (2 - k) * .32), ZP - .05, 2, .34, .12 + k * .13, d, O.M.hormigon); box(O.parts, q(5.8, .75), ZP - .05, 4, 1.1, .32, d, mLad); for (const h of [.8, 1.25]) beam(Om.parts, p3(q(3.8, 1.25), ZP + h), p3(q(8, 1.25), ZP + h - .2), .05, .05, O.M.poste, false); for (const s of [3.8, 5.2, 6.6, 8]) beam(Om.parts, p3(q(s, 1.25), ZP), p3(q(s, 1.25), ZP + 1.2 - (s - 3.8) * .05), .05, .05, O.M.poste, false);
    const e = VESTIB[0], f = VESTIB[1], g = uni(e, f), n2 = [g[1], -g[0]], w = s => [e[0] + g[0] * s + n2[0] * .03, e[1] + g[1] * s + n2[1] * .03]; paño(w(.5), w(1.35), ZP + 3.2, ZP + 7.2, 't'); LUCES.push(q(4.5, 2.5).concat([ZP, 5])); }
  /* la puerta del Concejo */
  { const a = CENTRO[0], b = CENTRO[1], d = uni(a, b), nr = [d[1], -d[0]], q = s => [a[0] + d[0] * s + nr[0] * .04, a[1] + d[1] * s + nr[1] * .04]; paño(q(3.6), q(9.2), ZP + .12, ZP + 3.62, 'conc'); box(O.parts, [q(6)[0], q(6)[1] + nr[1] * .7], ZP - .05, 3.6, 1.4, .17, d, O.M.hormigon); LUCES.push(q(6.4).concat([ZP, 5])); }
  /* toldos de la entrada principal y de la notaría, y la franja roja del banco en la esquina */
  { const toldo = (a, b, f0, f1, clave) => { const d = uni(a, b), nr = [d[1], -d[0]], L = dist(a, b), q = (s, e) => [a[0] + d[0] * s + nr[0] * e, a[1] + d[1] * s + nr[1] * e], s0 = L * f0, s1 = L * f1, zt = ZP + 3.75, zb = ZP + 2.95, V = 1.15, B = O.buf(mToldo);
      if (clave) { const U = A.uv(clave); Bf.quad(p3(q(s0, V), zb), p3(q(s1, V), zb), p3(q(s1, .05), zt), p3(q(s0, .05), zt), U); } else B.quad(p3(q(s0, V), zb), p3(q(s1, V), zb), p3(q(s1, .05), zt), p3(q(s0, .05), zt)); for (const s of [s0, s1]) Bc.quad(p3(q(s - .25, V), zb), p3(q(s + .25, V), zb), p3(q(s + .25, .05), zt + .03), p3(q(s - .25, .05), zt + .03)); return q; };
    toldo(OESTE[6], OESTE[7], .16, .86); const q = toldo(OESTE[8], OESTE[9], .2, .5, 'toldo'); K.rotulo(Bf, A, 'not', q(2.85, .1), [-.06, 1], 2.6, .75, ZP + 3.85); }
  /* el cajón bajo de ladrillo contra el testero, con los equipos de aire */
  { const P = ccw([[5455.6, 5650.9], [5460.8, 5649.5], [5462.2, 5656], [5457.5, 5657.3]]), zt = ZP + 1.5, B = O.buf(mLad); for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4]; B.quad(p3(a, zN(a[0], a[1]) - .3), p3(b, zN(b[0], b[1]) - .3), p3(b, zt), p3(a, zt)); } O.tapa(P, null, zt, S.con, 3, caja(P)); const d = uni(OESTE[9], OESTE[10]); for (const y of [5651.6, 5653.4]) box(O.parts, [5460.2 + (y - 5651.6) * .25, y], zt, .9, .4, .7, d, mBlanco); }
  /* la caseta de teja sobre la boca de la rampa y la cubierta de teja del costado oriental */
  { const teja = (P, zb, h) => { const c = centro(P), B = Bf, U = A.uv('teja'); for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; B.quad(p3(a, zb), p3(b, zb), p3(mix(b, c, .85), zb + h), p3(mix(a, c, .85), zb + h), U); } };
    cuerpo(CASETA, ZP + 3.3, { n: 1, t: 'h', techo: O.T.teja }); teja(corrido(CASETA, .5), ZP + 3.32, 1.2);
    { const P = ccw([[5524.4, 5676.6], [5530.6, 5674.4], [5533.6, 5678.6], [5526.6, 5684.6]]), zt = 1448.6; O.tapa(P, null, zt, mToldo, 3, caja(P)); O.tapa(P, null, zt - .12, mToldo, 3, caja(P)); for (const p of [[5530.2, 5675], [5533, 5678.8], [5527, 5684]]) cyl(O.parts, p, zN(p[0], p[1]), .06, .06, zt - zN(p[0], p[1]), mToldo, 6); } }
  /* la reja de barrotes de la calle 36, sobre su murete de ladrillo */
  { const R = [[5487, 5727.9], [5490.4, 5729.4], [5531.6, 5684.5], [5533.8, 5679], [5530.8, 5674.6]], U = A.uv('bar'); for (let k = 0; k < R.length - 1; k++) { const a = R[k], b = R[k + 1], m = Math.max(1, Math.round(dist(a, b) / VO)); for (let i = 0; i < m; i++) { const p = mix(a, b, i / m), q = mix(a, b, (i + 1) / m), zp = zN(p[0], p[1]) + ZS, zq = zN(q[0], q[1]) + ZS; O.buf(mLad).wall(p, q, zp + .4, zq + .4, zp - .3, zq - .3, .25, 2); Bf.quad(p3(p, zp + .4), p3(q, zq + .4), p3(q, zq + 2.4), p3(p, zp + 2.4), U); } } }
  /* el puesto azul de la bahía de la carrera 19 */
  { const q = (s, o) => { const p = FC(s, o); return p3(p, z(p) + .06); }, B = O.buf(mAzul), s0 = -1.4 + 11 * 2.75; B.quad(q(s0 - 1.3, 3.7), q(s0 + 1.3, 3.7), q(s0 + 1.3, 8.3), q(s0 - 1.3, 8.3)); }
  /* la entrada: cubierta cuadrada del IGAC sobre dos columnas, con el nombre del edificio */
  { const P = ccw(CAM_ENTRADA.slice(0, 4).map(p => [p[0], p[1]])), c = centro(P), sale = [-.71, -.02], Q = P.map(p => [p[0] + sale[0] * 1.2, p[1] + sale[1]]), zc = 1449.9;
    O.tapa(Q, null, zc, mCrema, 4, caja(Q)); O.tapa(Q, null, zc - .4, mCrema, 4, caja(Q)); for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4]; Bc.quad(p3(a, zc - .4), p3(b, zc - .4), p3(b, zc), p3(a, zc)); }
    const o = Q.reduce((m, p) => (p[0] < m[0] ? p : m)); for (const p of Q) if (p[0] < c[0] + .5) cyl(O.parts, mix(p, c, .12), ZP, .22, .22, zc - .4 - ZP, mLad, 12); LUCES.push([c[0] - 2, c[1], ZP, 6]); CAMD.entrada = o; }
  /* cuartos de máquinas y equipos de aire en las cubiertas */
  for (const [x, y, w, d, h, zt] of [[5472, 5655, 4, 3, 1.5, 1457.1], [5488, 5714.6, 3.4, 2.6, 1.3, 1458], [5478, 5650, 1.4, 1, .8, 1457.1], [5492, 5657, 1.4, 1, .8, 1457.1], [5508, 5673, 1.4, 1, .8, 1457.1], [5503, 5699, 1.6, 1.1, .8, 1453.6]]) box(O.parts, [x, y], zt, w, d, h, DC, mCrema);

  /* 4. la fuente: pileta redonda de ladrillo y la figura de hierro que sostiene el plato */
  { const F = (r0, r1, h, zb, mat, n) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, n || 32), mat); m.position.set(FU[0], zb + h / 2, -FU[1]); m.castShadow = m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); }, aro = (r, zb, g) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, g, 6, 36).rotateX(Math.PI / 2), mHierro); m.position.set(FU[0], zb, -FU[1]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); };
    F(4.15, 4.15, .02, ZP + .005, mHierro); F(3.8, 3.8, .035, ZP, mLad); const Bm = O.buf(mLad), Bi = O.buf(mCop), N = 36, c = redondo(FU, 3.25, N); for (let k = 0; k < N; k++) { const a = c[k], b = c[(k + 1) % N]; Bm.wall(a, b, ZP + .72, ZP + .72, ZP, ZP, .42, 2); Bi.wall(a, b, ZP + .76, ZP + .76, ZP + .72, ZP + .72, .48, 2); } F(3.05, 3.05, .03, ZP + .5, mAgua, 36);
    aro(1.9, ZP + .72, .035); aro(1, ZP + .8, .035); for (let k = 0; k < 10; k++) { const u = k / 10 * 6.2832; for (const [r, h] of [[1.9, .72], [1, .8]]) cyl(O.parts, [FU[0] + Math.cos(u) * r, FU[1] + Math.sin(u) * r], ZP + .5, .02, .02, h - .4, mHierro, 5, false); }
    F(.55, .4, .3, ZP + .5, mHierro, 16); F(.16, .22, .55, ZP + .8, mHierro, 10); F(.22, .16, .35, ZP + 1.35, mHierro, 10); F(.16, .24, .4, ZP + 1.7, mHierro, 10); F(.11, .12, .28, ZP + 2.1, mHierro, 10); F(.25, .95, .22, ZP + 2.35, mHierro, 20); F(.9, .9, .02, ZP + 2.56, mAgua, 20); F(.09, .02, .45, ZP + 2.58, mBlanco, 8);
    for (const s of [-1, 1]) { const x = FU[0] + s * .45; beam(O.parts, [FU[0] + s * .2, FU[1], ZP + 1.98], [x, FU[1], ZP + 2.1], .09, .09, mHierro); beam(O.parts, [x, FU[1], ZP + 2.1], [FU[0] + s * .3, FU[1], ZP + 2.42], .08, .08, mHierro); } LUCES.push([FU[0], FU[1], ZP, 7]); }
  /* el letrero: losa de concreto con las letras CAM, por las dos caras */
  { const nr = uni(PILON, [5455, 5700]), d = [-nr[1], nr[0]], zp = zN(PILON[0], PILON[1]) + ZS; box(O.parts, PILON, zp - .3, 1.9, .42, 7.3, d, O.M.hormigon); for (const s of [1, -1]) K.rotulo(Bf, A, 'pilon', [PILON[0] + nr[0] * .23 * s, PILON[1] + nr[1] * .23 * s], [nr[0] * s, nr[1] * s], 1.9, 7, zp); }
  /* bancas de concreto alrededor del círculo */
  for (let k = 0; k < 9; k++) { const u = 2 + k * .36, p = [FU[0] + Math.cos(u) * 16.4, FU[1] + Math.sin(u) * 16.4]; if (dentro(p[0], p[1], PLAT) && dlinea(p[0], p[1], PLAT, true) > 1) box(Om.parts, p, ZP, 2, .5, .45, [-Math.sin(u), Math.cos(u)], O.M.hormigon); }
  /* el respiradero del sótano en el prado */
  { const d = [.67, -.74], zr = zN(RESPIRA[0], RESPIRA[1]) + ZS; box(O.parts, RESPIRA, zr - .2, 6.4, 4.4, .75, d, mBlanco); box(O.parts, RESPIRA, zr + .5, 5.2, 3.2, .08, d, mNegro, false); }
  /* la isleta de las banderas: Colombia en el centro, y a los lados las de Risaralda y Dosquebradas */
  { const N = 22, c = Array.from({ length: N }, (_, k) => { const u = k / N * 6.2832, x = Math.cos(u) * 3.4, y = Math.sin(u) * 1.7; return [ISLETA[0] + x * .5 - y * .866, ISLETA[1] + x * .866 + y * .5]; }), Bm = O.buf(mLad); for (let k = 0; k < N; k++) Bm.wall(c[k], c[(k + 1) % N], ZP + .24, ZP + .24, ZP, ZP, .3, 2), O.buf(mAmar).wall(c[k], c[(k + 1) % N], ZP + .28, ZP + .28, ZP + .2, ZP + .2, .34, 2); O.tapa(c, null, ZP + .16, S.tie, 3, caja(c));
    ['bris', 'band', 'bdos'].forEach((b, k) => { const s = (k - 1) * 1.9, p = [ISLETA[0] + s * .5, ISLETA[1] + s * .866], H = k === 1 ? 10.5 : 9.6; cyl(Om.parts, p, ZP, .07, .05, H, mHierro, 8); const w = 2.4, h = 1.6, q = i => [p[0] - .87 * w * i / 4, p[1] + .5 * w * i / 4 + (i & 1 ? .16 : -.06) * (i ? 1 : 0)], U = A.uv(b), B = Om.buf(mA), z0 = i => ZP + H - .2 - h - i * .1; for (let i = 0; i < 4; i++) { const u0 = lerp(U[0], U[2], i / 4), u1 = lerp(U[0], U[2], (i + 1) / 4); B.quad(p3(q(i), z0(i)), p3(q(i + 1), z0(i + 1)), p3(q(i + 1), z0(i + 1) + h), p3(q(i), z0(i) + h), [u0, U[1], u1, U[1], u1, U[5], u0, U[5]]); } }); }
  /* 5. luminarias de la plazoleta y de los andenes */
  for (const [x, y, dx, dy] of [[5456.6, 5710.4, .5, -.85], [5439.6, 5691.4, .9, .4], [5452.4, 5686, .9, .3], [5441, 5702, .6, -.8], [5461, 5729.6, .7, .7], [5497, 5727.4, -.8, -.55], [5520.6, 5693.6, -.7, -.7], [5444.6, 5662, .8, .6], [5470, 5629.6, 0, 1]].concat([[4, 9], [20, 9], [36, 9]].map(q => FC(q[0], q[1]).concat([-NC[0], -NC[1]])))) {
    const p = [x, y], zp = z(p), l = Math.hypot(dx, dy); K.luminaria(p, zp, [dx / l, dy / l], 7, 1.2, O.M.poste); LUCES.push([x + dx * 1.2, y + dy * 1.2, zp, 8.5]); }
  /* 6. carros: en batería contra el edificio por la carrera 19, y en la bahía de la calle 35B */
  { const R = rnd(71), pon = (p, d, k) => { auto(Om, M, p, d, k, z(p) + .04); CAMD.carros++; }; for (let k = 0; k < 14; k++) { if (R() < .2 || k === 11) continue; const p = FC(-1.4 + k * 2.75, 6); pon(p, R() < .8 ? NC : [-NC[0], -NC[1]], k); }
    const a = [5426.6, 5672.2], b = [5418.8, 5681.2], d = uni(a, b), n = [-d[1], d[0]]; for (const [t, k] of [[0, 1], [.3, 4], [.62, 2], [.95, 5]]) pon(mix(a, b, t), [-n[0], -n[1]], k); }
  K.charcos(LUCES);

  const g = O.fin(), gm = Om.fin(), root = new THREE.Group(); root.name = 'cam-dosquebradas';
  g.traverse(o => { if (o.isMesh) o.userData.lejos = 3200; }); gm.traverse(o => { if (o.isMesh) o.userData.lejos = 1000; });
  root.add(g); root.add(gm); root.traverse(o => { if (o.isMesh) { CAMD.mallas++; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } });
  G.scene.add(root); CAMD.group = root; CAMD.tri = O.tri + Om.tri; CAMD.ready = true;
}
