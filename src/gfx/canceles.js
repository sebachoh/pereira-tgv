/* ───────── Cerro Canceles (Pereira) ─────────
   El mirador del suroriente de Pereira: un cono de 1.599 m, unos 200 m por encima de la vía del tren y a 1,6 km de ella, con la
   plazoleta en la cima, el asta de la bandera, la fila de kioscos de teja roja y la subida que lo rodea.

   · La subida sale de la vía a Canceles y da una vuelta al cono en sentido contrario al reloj hasta el patio de los carros, al
     occidente de la cima. Su eje es la línea media de los dos bordes de vía de la cartografía 1:1.000 del IGAC (cancelesdata.js);
     el último tramo, de la foto aérea, porque el IGAC la levantó cuando aún daba una vuelta más y acababa arriba.
   · La cima se aplana: plazoleta de concreto estampado, jardín con su árbol, terraza del asta, kioscos en el borde del suroriente,
     baranda de tubo, cruz azul, guirnaldas de bombillas, bancas y materas de colores, y la escalera de madera que baja al patio.
   · El monte: OpenStreetMap trae bosque al occidente y al norte; al oriente es potrero y al sur rastrojo. El relieve del juego
     venía con todo el cerro arbolado.

   El relieve de 30 m no sabe de la banca de la subida ni de la explanada: van como corredores de explanada.js (padCanceles) y
   encima se tiende una malla propia de 2 m con el material del relieve.

   Aproximado: las cotas. El IGAC no trae alturas en el cerro (el punto acotado más cercano queda a 323 m), así que la plazoleta va
   a 1.597,5 m y el patio a 1.594,2 m, lo que pide el relieve del juego, y la rasante de la subida se ajusta a él (hasta unos 4 m de
   corte o de terraplén, pendiente máxima del 18 %). También el alto del asta (18 m), el de la cruz, el número de kioscos y el
   sitio exacto de bancas, postes y materas. Los rótulos son letra de palo y los rincones de fotos (el corazón, el arco de flores
   con el nombre, la piedra labrada) son figuras lisas, no copias de las obras que hay arriba. */
import * as THREE from 'three';
import { clamp, lerp, vnoise } from '../util.js';
import { W, M as META, gz, groundColor } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, caja, dentro, dlinea, rnd } from './bloques.js';
import { arbol } from './arboles.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO } from './coomnes.js';
import { explanada, cerca, tabla } from './explanada.js';
import { CAND as D } from './cancelesdata.js';

export const CAN = { listo: false, ready: false, group: null, tri: 0, celdas: 0, arboles: 0, ocultos: 0, bombillas: 0, puestos: 0 };

/* ───────── trazado ─────────
   La plazoleta es un corredor corto de sur a norte con el ancho variable: sale un óvalo de 34 × 52 m. S(s, t): s metros a lo largo de
   su eje desde el sur y t hacia el occidente. */
const ZP = 1597.5, ZY = 1594.2, HW = 2, ASTA = 18, C0 = [5232, 2145];
const PA = [5228.8, 2127.2], PB = [5236.2, 2163];
const LP = Math.hypot(PB[0] - PA[0], PB[1] - PA[1]), U = [(PB[0] - PA[0]) / LP, (PB[1] - PA[1]) / LP], N = [-U[1], U[0]];
const WP = [[0, 7], [6, 12.5], [12, 16], [18, 17], [24, 16], [30, 13], [-1, 9]], wP = tabla(WP, LP);
const S = (s, t) => [PA[0] + U[0] * s + N[0] * t, PA[1] + U[1] * s + N[1] * t];
const borde = (s, m) => S(s, wP(s) - m), bordeE = (s, m) => S(s, -(wP(s) - m));   /* borde occidental y oriental, metidos m metros */
/* casquetes: a = 0 en el arranque (norte: al oriente; sur: al occidente) y π en el otro lado */
const capN = (a, m) => { const r = wP(LP) - m; return [PB[0] + (-N[0] * Math.cos(a) + U[0] * Math.sin(a)) * r, PB[1] + (-N[1] * Math.cos(a) + U[1] * Math.sin(a)) * r]; };
const capS = (a, m) => { const r = wP(0) - m; return [PA[0] + (N[0] * Math.cos(a) - U[0] * Math.sin(a)) * r, PA[1] + (N[1] * Math.cos(a) - U[1] * Math.sin(a)) * r]; };
const limpia = P => { const o = []; for (const p of P) if (!o.length || Math.hypot(p[0] - o[o.length - 1][0], p[1] - o[o.length - 1][1]) > .05) o.push(p); if (o.length > 1 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < .05) o.pop(); return o; };
/* el borde de la explanada metido m metros (negativo: hacia fuera), en sentido antihorario */
function contorno(m) {
  const o = [];
  for (let d = 0; d <= LP; d += 1.5) o.push(bordeE(d, m));
  for (let k = 0; k <= 12; k++) o.push(capN(Math.PI * k / 12, m));
  for (let d = LP; d >= 0; d -= 1.5) o.push(borde(d, m));
  for (let k = 0; k <= 10; k++) o.push(capS(Math.PI * k / 10, m));
  return limpia(o);
}
const E0 = borde(12.4, 1.2), E1 = [5200.8, 2134.6];                         /* la escalera: de la plazoleta al patio */
const JARDIN = [[5231.5, 2137], [5237, 2135.5], [5239.2, 2140], [5238.8, 2146.5], [5235.5, 2150], [5231, 2148.5], [5229.8, 2142.5]];
const TERRAZA = [[5232.5, 2160.5], [5239.5, 2155.2], [5245.6, 2155.4], [5244.6, 2160.2], [5241.2, 2165.5], [5236.2, 2169.4], [5232.2, 2167.2]];
const MASTIL = [5238.2, 2162.3];
const MATERAS = [borde(4.2, 2), borde(9.6, 2), borde(16.2, 2), borde(22.6, 2), borde(30.2, 2), capN(2.2, 2), [5230.4, 2152.2], [5240.6, 2151.6]];

const plano = P => { const o = []; for (const p of P) o.push(p[0], p[1]); return o; };
const DEF = {
  /* la cuesta (a la izquierda) se corta y la ladera (a la derecha) se rellena */
  subida: { p: plano(D.eje), z: [[0, null], [24, 1562.2], [48, 1565], [72, 1569], [96, 1573.2], [120, 1576.6], [144, 1578.2], [168, 1578.8], [192, 1579.8], [216, 1582.8], [240, 1586.4], [264, 1589], [288, 1590], [312, 1590.6], [336, 1591.6], [360, 1593.6], [372, ZY], [-1, ZY]],
    rl: [[0, 6]], rr: [[0, 8]], w: [[0, HW], [358, HW], [370, 5.6], [-1, 5.6]] },
  escalera: { p: [E0[0], E0[1], E1[0], E1[1]], z: [[0, ZP], [1.8, ZP], [16.3, ZY], [-1, ZY]], rl: [[0, 2.5]], rr: [[0, 2.5]], w: [[0, 1.25]] },
  plaza: { p: [PA[0], PA[1], PB[0], PB[1]], z: [[0, ZP], [-1, ZP]], rl: [[0, 9]], rr: [[0, 9]], w: WP },
};
const EXP = explanada({ local: true, w: HW });
/* ¿cae (x, y) en una plataforma, con m metros de margen? Devuelve cuál */
function enPlat(x, y, m) { for (const c of EXP.COR) { const b = c.bb; if (x < b[0] - m || x > b[2] + m || y < b[1] - m || y > b[3] + m) continue; cerca(c, x, y); if (c.qr <= c.w(c.qd) + m) return c.id; } return null; }

export function padCanceles() {
  if (!W.H) return;
  EXP.init(DEF); const P = EXP.PAD;
  (W.pads = W.pads || []).push({ x0: P.x0, y0: P.y0, x1: P.x1, y1: P.y1, top: EXP.suelo, cut: EXP.corte, calles: true });
  CAN.suelo = EXP.suelo; CAN.dominio = EXP.dominio; CAN.cor = EXP.COR; CAN.pad = P; CAN.listo = true;
}

/* ───────── el monte ─────────
   Dónde no hay bosque: fuera de los montes de OpenStreetMap, el potrero del oriente (todo despejado), la franja del norte entre la
   plazoleta y el bosque, y el rastrojo del sur (a claros). Al occidente los árboles llegan hasta la baranda. */
function abierto(x, y) {
  const dx = x - C0[0], dy = y - C0[1], r = Math.hypot(dx, dy); if (r > 190) return false;
  for (const Q of D.bosque) if (dentro(x, y, Q)) return false;
  const a = Math.atan2(dy, dx) * 57.29578, n = vnoise(x * .06, y * .06);
  if (a > -70 && a < 82) return r < 158 + n * 30;
  if (a >= 82 && a < 108) return r < 60 + (108 - a) / 26 * 95 + n * 24;
  if (a <= -70 && a > -150) return r < 150 + n * 30 && vnoise(x * .11 + 7, y * .11 + 3) > -.06;
  return false;
}
export function prepCanceles() {
  if (!CAN.listo || !W.cellPT || !W.bHide) return;
  const OUT = contorno(-3), OUT7 = contorno(-7);
  /* la caseta genérica que el mapa trae en la cima */
  for (let b = 0; b < W.nb; b++) { if (W.bHide[b]) continue; const x = W.bCx[b], y = W.bCy[b]; if (Math.abs(x - C0[0]) > 70 || Math.abs(y - C0[1]) > 70) continue; if (dentro(x, y, OUT) || enPlat(x, y, 3)) { W.bHide[b] = 1; CAN.ocultos++; } }
  const MK = new Mascara(5040, 1950, 5430, 2340, 3);
  MK._caja([5040, 1950, 5430, 2340], (x, y) => enPlat(x, y, 3.5) !== null || dentro(x, y, OUT7) || abierto(x, y));
  MK.aplica(); CAN.mascara = MK;
  /* lo sembrado a mano */
  const R = rnd(9917); let n = 0; const pon = (x, y, h, e) => { arbol(x, y, h, e); n++; };
  pon(5234.3, 2144.4, 8.5, 'ficus'); pon(5232.2, 2139.4, 1.2, 'duranta'); pon(5236.8, 2138.2, 1.1, 'duranta'); pon(5237.4, 2147.6, 1, 'flor'); pon(5232.4, 2147.4, .9, 'flor'); pon(5235.2, 2137.6, .9, 'flor'); pon(5231.4, 2143.4, 1, 'flor'); pon(5237.6, 2142.2, 1.3, 'arbusto');
  for (const p of MATERAS) pon(p[0], p[1], 1.5, 'duranta');
  /* árboles sueltos del potrero y del rastrojo */
  for (let k = 0, t = 0; k < 36 && t < 600; t++) { const a = (-150 + R() * 258) / 57.29578, r = 46 + R() * 110, x = C0[0] + Math.cos(a) * r, y = C0[1] + Math.sin(a) * r, u = R(), h = R(); if (!abierto(x, y) || enPlat(x, y, 6) || dlinea(x, y, D.eje) < 7) continue; k++;
    if (u < .3) pon(x, y, 9 + h * 3, 'yarumo'); else if (u < .44) pon(x, y, 7 + h * 2.5, 'guayacan'); else if (u < .56) pon(x, y, 7 + h * 2, 'mango'); else pon(x, y, 1.5 + h * .9, 'arbusto'); }
  /* los árboles que arropan el patio y el costado occidental (al noroccidente, solo arbustos: por ahí se mira la ciudad) */
  for (const q of [[5205.5, 2125, 9, 'mango'], [5209.5, 2119, 8, 'ficus'], [5204, 2114.5, 10, 'yarumo'], [5212.5, 2112, 8, 'mango'], [5219, 2113.5, 7, 'guayacan'], [5208.5, 2147.5, 8, 'ficus'], [5209.6, 2154.2, 7, 'mango'], [5200.5, 2112, 9, 'ficus'], [5212.5, 2163, 2.2, 'arbusto'], [5216.5, 2169.5, 2, 'arbusto'], [5222, 2174, 2.3, 'arbusto']]) if (!enPlat(q[0], q[1], 2.5)) pon(q[0], q[1], q[2], q[3]);
  /* guaduales */
  for (const c of [[5263, 2208], [5301, 2177], [5263, 2075], [5184.5, 2143.5], [5318, 2112]]) for (const o of [[0, 0], [2.6, 1.1], [-1.4, 2.4], [1.2, -2.5]]) { const x = c[0] + o[0], y = c[1] + o[1]; if (!enPlat(x, y, 4)) pon(x, y, 12 + R() * 4, 'guadua'); }
  /* matas del talud, alrededor de la explanada */
  { const O8 = contorno(-8.5), O1 = contorno(-1.3); for (let k = 0, t = 0; k < 70 && t < 900; t++) { const x = 5200 + R() * 62, y = 2108 + R() * 74; if (!dentro(x, y, O8) || dentro(x, y, O1) || enPlat(x, y, 1.6)) continue; k++; pon(x, y, R() < .25 ? 1.3 + R() * .5 : .7 + R() * .4, R() < .25 ? 'arbusto' : 'mata'); } }
  CAN.arboles = n;
}

/* ───────── suelo fino ─────────
   Malla de 2 m con el material del relieve allí donde manda la explanada; los nudos a menos de 1 m del borde de una plataforma se
   corren hasta él, para que la banca de la subida y el canto de la plazoleta salgan limpios. */
const PS = 2, lin = v => Math.pow(clamp(v, 0, 1), 2.2);
function mallaSuelo(root) {
  const PAD = EXP.PAD, COR = EXP.COR, x0 = Math.floor(PAD.x0 / PS) * PS, y0 = Math.floor(PAD.y0 / PS) * PS, nx = Math.ceil((PAD.x1 - x0) / PS) + 1, ny = Math.ceil((PAD.y1 - y0) / PS) + 1, nv = nx * ny;
  const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), wd = new Float32Array(nv), idx = [], c3 = [0, 0, 0], VERDE = [lin(.31), lin(.45), lin(.2)], TIERRA = [lin(.5), lin(.46), lin(.37)];
  const pinta = (q, x, y, z, w, pl) => { groundColor(x, y, z, 0, c3); const t = clamp(w * 2 - .6, 0, 1), b = pl ? TIERRA : VERDE; col[q * 3] = lerp(lin(c3[0]), b[0], t); col[q * 3 + 1] = lerp(lin(c3[1]), b[1], t); col[q * 3 + 2] = lerp(lin(c3[2]), b[2], t); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i; let x = x0 + i * PS, y = y0 + j * PS; const w = wd[q] = EXP.dominio(x, y);
    if (w > 0) { let be = 1, sx = x, sy = y; for (const c of COR) { const b = c.bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); if (c.qr < .5) continue; const wc = c.w(c.qd), e = Math.abs(c.qr - wc); if (e < be) { be = e; const k = wc / c.qr; sx = c.qfx + (x - c.qfx) * k; sy = c.qfy + (y - c.qfy) * k; } } x = sx; y = sy; }
    const z = w > 0 ? gz(x, y) : ZP - 25; pos[q * 3] = x; pos[q * 3 + 1] = z; pos[q * 3 + 2] = -y; if (w > 0) { const id = enPlat(x, y, -.2); pinta(q, x, y, z, w, id === 'subida' || id === 'escalera'); } }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i, k1 = k + 1, kn = k + nx, kd = kn + 1; if (!(wd[k] > 0 || wd[k1] > 0 || wd[kn] > 0 || wd[kd] > 0)) continue;
    for (const q of [k, k1, kn, kd]) if (!(wd[q] > 0)) { const x = pos[q * 3], y = -pos[q * 3 + 2]; pos[q * 3 + 1] = gz(x, y); pinta(q, x, y, pos[q * 3 + 1], 0, false); wd[q] = 1e-6; }
    const zc = gz((pos[k * 3] + pos[k1 * 3] + pos[kn * 3] + pos[kd * 3]) / 4, -(pos[k * 3 + 2] + pos[k1 * 3 + 2] + pos[kn * 3 + 2] + pos[kd * 3 + 2]) / 4);
    if (Math.abs((pos[k * 3 + 1] + pos[kd * 3 + 1]) / 2 - zc) <= Math.abs((pos[k1 * 3 + 1] + pos[kn * 3 + 1]) / 2 - zc)) idx.push(k, k1, kd, k, kd, kn); else idx.push(k, k1, kn, k1, kd, kn);
    CAN.celdas++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -8; m.userData.keep = true; m.userData.lejos = 7000; m.name = 'suelo'; CAN.tri += idx.length / 3; root.add(m);
}

/* ───────── texturas ───────── */
function texturas() {
  const R = rnd(7713), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const ruido = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 3), 1 + R() * (a || 3)); } };
  return {
    /* concreto estampado: losas a tresbolillo con su junta */
    piso: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#74766f'; c.fillRect(0, 0, w, h); const T = ['#96978f', '#8b8d86', '#9c9c92', '#8f918a', '#939489']; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { c.fillStyle = T[(R() * T.length) | 0]; c.fillRect((i + (j & 1) * .5) * 64 + 1.5, j * 32 + 1.5, 61, 29); } ruido(c, w, h, 2600, ['rgba(40,40,36,.1)', 'rgba(235,235,225,.08)']); })),
    /* la subida: tierra y piedra apisonadas, con la hierba que crece en el medio y en las orillas */
    pista: rep(tex(128, 256, (c, w, h) => { c.fillStyle = '#84775f'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(92,112,58,.6)'); g.addColorStop(.13, 'rgba(92,112,58,0)'); g.addColorStop(.42, 'rgba(100,116,62,0)'); g.addColorStop(.5, 'rgba(100,116,62,.4)'); g.addColorStop(.58, 'rgba(100,116,62,0)'); g.addColorStop(.87, 'rgba(92,112,58,0)'); g.addColorStop(1, 'rgba(92,112,58,.6)'); c.fillStyle = g; c.fillRect(0, 0, w, h); ruido(c, w, h, 3800, ['rgba(60,52,40,.2)', 'rgba(215,205,185,.2)', 'rgba(125,115,98,.25)'], 4); })),
    terraza: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#d9d7cd'; c.fillRect(0, 0, w, h); ruido(c, w, h, 1400, ['rgba(90,90,84,.1)', 'rgba(255,255,250,.12)']); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); })),
    /* baranda de tubo: pasamanos, dos travesaños, un poste cada 2 m y un balaustre entre medias */
    baranda: rep(tex(128, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#2a2d31'; c.fillRect(0, 0, w, 5); c.fillRect(0, 26, w, 3); c.fillRect(0, 46, w, 3); c.fillRect(0, 0, 6, h); c.fillRect(w / 2 - 1.5, 5, 3, h); })),
    franjas: rep(tex(8, 64, (c, w, h) => { for (let k = 0; k < 8; k++) { c.fillStyle = k & 1 ? '#f1efe8' : '#c4342c'; c.fillRect(0, k * 8, w, 8); } })),
    guadua: rep(tex(8, 64, (c, w, h) => { c.fillStyle = '#b9a45c'; c.fillRect(0, 0, w, h); c.fillStyle = '#7f7038'; for (let k = 0; k < 4; k++) c.fillRect(0, k * 16 + 6, w, 2); })),
    /* la bandera de la ciudad, lisa: triángulo rojo sobre amarillo, sin el emblema */
    bandera: tex(256, 168, (c, w, h) => { c.fillStyle = '#f4c20d'; c.fillRect(0, 0, w, h); c.fillStyle = '#cf2027'; c.beginPath(); c.moveTo(w / 2, h * .18); c.lineTo(w / 2 + h * .37, h * .82); c.lineTo(w / 2 - h * .37, h * .82); c.closePath(); c.fill(); }),
    flores: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#3f7a34'; c.fillRect(0, 0, w, h); ruido(c, w, h, 900, ['#2f6428', '#4f8f3c', '#356d2d'], 6); const F = ['#e8455a', '#f2c230', '#f39ac0', '#ffffff', '#e2582a', '#b05ad0']; for (let k = 0; k < 150; k++) { c.fillStyle = F[(R() * F.length) | 0]; c.beginPath(); c.arc(R() * w, R() * h, 2 + R() * 3, 0, 6.2832); c.fill(); } })),
  };
}
const ROTULOS = [['CAFÉ', '#5a3a22', '#f6ead2'], ['HELADOS', '#d9486e', '#ffffff'], ['JUGOS', '#e08a1e', '#ffffff'], ['AREPAS', '#b3402a', '#fdf2d8'], ['OBLEAS', '#2f7d5b', '#ffffff'], ['EMPANADAS', '#8a5a1e', '#fff3cf'], ['CHOCLO', '#c9a21c', '#3a2a10']];
function calcas() {
  const A = new Lienzo(1024, 512);
  ROTULOS.forEach((r, k) => A.add('r' + k, 2.6, .46, 110, d => { d.rr(0, 0, 2.6, .46, r[1]); d.texto(r[0], 1.3, .11, .27, r[2], '700', PALO); d.luz(0, 0, 2.6, .46, '#4a4a4a'); }));
  /* el nombre, en letras de palo de colores */
  A.add('nom', 6, 1.05, 120, d => { d.rr(0, 0, 6, 1.05, '#f4f2ea'); const T = 'CANCELES', C = ['#d83a34', '#f0a81c', '#2f8f58', '#2a6fb8', '#d9486e', '#e2582a', '#7a4fb0', '#1f9aa0']; for (let k = 0; k < T.length; k++) d.texto(T[k], .48 + k * .72, .14, 1.04, C[k], '800', PALO); d.luz(0, 0, 6, 1.05, '#3c3c3c'); });
  A.add('bien', 3.2, .8, 110, d => { d.rr(0, 0, 3.2, .8, '#2f6b45'); d.texto('MIRADOR', 1.6, .47, .25, '#f4f6f1', '700', PALO); d.texto('CERRO CANCELES', 1.6, .13, .25, '#f4f6f1', '700', PALO); d.luz(0, 0, 3.2, .8, '#333'); });
  return A;
}

/* ───────── el mirador ───────── */
function mirador(root) {
  const O = new Obra('mirador-canceles'), Om = new Obra('muebles-canceles'), K = kit(O), R = rnd(5521), T = texturas(), DS = THREE.DoubleSide, LUCES = [];
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), noche = (m, n) => { m.userData.night = n; TRK.nightMats = (TRK.nightMats || []).concat([m]); return m; };
  const SUE = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const mPiso = std(Object.assign({ map: T.piso }, SUE)), mPista = std(Object.assign({ map: T.pista, roughness: 1 }, SUE)), mTerr = std({ map: T.terraza }), mBar = std({ map: T.baranda, alphaTest: .5, side: DS, roughness: .5, metalness: .4 });
  T.franjas.repeat.set(1, 2); const mFranja = std({ map: T.franjas }), mGuadua = std({ map: T.guadua }), mFlores = std({ map: T.flores }), mAzul = std({ color: 0x2456a6, roughness: .7 }), mVerde = std({ color: 0x3d8a4e, roughness: .8 }), mCorazon = std({ color: 0xc8262e, roughness: .5, metalness: .2 }), mVidrio = std({ color: 0xa9cdd4, roughness: .15, metalness: .2, transparent: true, opacity: .4 }), mCable = std({ color: 0x1c1c1c, side: DS });
  const mCruz = noche(std({ color: 0x1f5fbf, roughness: .5, emissive: 0x2d7dff, emissiveIntensity: 0 }), .8), mBomb = noche(std({ color: 0xf6e2b0, emissive: 0xffcf78, emissiveIntensity: 0, side: DS }), 3.2), mBandera = noche(std({ map: T.bandera, emissive: 0xffffff, emissiveMap: T.bandera, emissiveIntensity: 0, side: DS, roughness: .8 }), .32);
  const mPint = [0xe8b21e, 0xc8372e, 0x2a6fb8, 0x2f8f58, 0xe2742a].map(c => std({ color: c, roughness: .7 })), mPl = [0xc8372e, 0xf1efe8, 0x2a6fb8].map(c => std({ color: c, roughness: .5 }));
  const A = calcas(), cal = noche(A.mat(.4), .4), BC = O.buf(cal, false);
  const zs = (x, y) => gz(x, y), un = K.un, rect = (c, L, Wd, d) => { const n = [-d[1], d[0]], q = (u, v) => [c[0] + d[0] * u + n[0] * v, c[1] + d[1] * u + n[1] * v]; return [q(-L / 2, -Wd / 2), q(L / 2, -Wd / 2), q(L / 2, Wd / 2), q(-L / 2, Wd / 2)]; };
  /* aviso a dos caras sobre su tablero */
  const aviso = (k, c, nr, w, h, z0) => { box(O.parts, c, z0 - .04, w + .1, .05, h + .08, [-nr[1], nr[0]], O.M.oscuro, false); K.rotulo(BC, A, k, [c[0] + nr[0] * .04, c[1] + nr[1] * .04], nr, w, h, z0); };

  /* 1. la subida: una cinta por la banca, del empalme con la vía a Canceles a la entrada del patio */
  const cS = EXP.COR.find(c => c.id === 'subida');
  { const B = O.bs(mPista), hw = HW - .12, D1 = 362.4, st = [];
    for (let d = -.6; d < D1 + 2; d += 2) { const dd = Math.min(d, D1), q = cS.en(Math.max(0, dd)), ex = dd < 0 ? dd : 0; st.push([q[0] + q[2] * ex, q[1] + q[3] * ex, -q[3], q[2], dd]); }
    const pt = (s, sg) => { const x = s[0] + s[2] * hw * sg, y = s[1] + s[3] * hw * sg; return [x, y, zs(x, y) + .06]; };
    for (let k = 0; k < st.length - 1; k++) { const a = st[k], b = st[k + 1]; B.quad(pt(a, -1), pt(b, -1), pt(b, 1), pt(a, 1), [1, a[4] / 4, 1, b[4] / 4, 0, b[4] / 4, 0, a[4] / 4]); } }
  /* 2. el patio de los carros: tierra apisonada */
  { const Q = [], L = cS.L, w = d => cS.w(d) - .15; for (let d = 362; d < L; d += 2) { const q = cS.en(d); Q.push([q[0] + q[3] * w(d), q[1] - q[2] * w(d)]); }
    const e = cS.en(L), r = w(L); for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8, c = Math.cos(a), s = Math.sin(a); Q.push([e[0] + (e[3] * c + e[2] * s) * r, e[1] + (-e[2] * c + e[3] * s) * r]); }
    for (let d = L - .01; d >= 362; d -= 2) { const q = cS.en(d); Q.push([q[0] - q[3] * w(d), q[1] + q[2] * w(d)]); }
    O.losa(limpia(Q), null, .05, O.S.tie, 4, null, 4);
    [[5191.5, 2131.6], [5191.1, 2127.4], [5190.9, 2123.2]].forEach((p, k) => O.carro(p, [1, .06], k * 2 + 1));
    O.kiosco(rect([5193.3, 2113.9], 2.6, 2.2, [1, 0]), { m: 'roja', h: 2.5, barra: true }); O.farola([5198.6, 2124.6], 4.6); LUCES.push([5196.5, 2125, ZY, 9]);
    { const c = [5201.6, 2138.2], nr = un(c, [5194, 2130]); for (const s of [-1.45, 1.45]) cyl(O.parts, [c[0] - nr[1] * s, c[1] + nr[0] * s], zs(c[0], c[1]) - .2, .06, .06, 2.7, O.M.madera, 6); aviso('bien', c, nr, 3.2, .8, zs(c[0], c[1]) + 1.6); } }
  /* 3. la escalera de madera, con sus peldaños de tabla y los pasamanos de guadua */
  { const dir = un(E0, E1), n = [-dir[1], dir[0]], L = Math.hypot(E1[0] - E0[0], E1[1] - E0[1]), en = s => [E0[0] + dir[0] * s, E0[1] + dir[1] * s];
    O.cinta([en(.4), en(L / 2), en(L - .3)], 1.1, .04, O.S.tie, 3);
    for (let s = 1.9; s < 16.4; s += .76) { const p = en(s); box(Om.parts, p, zs(p[0], p[1]) + .02, 2.2, .14, .15, n, Om.M.madera, false); }
    for (const sg of [-1, 1]) { let a = null; for (let s = 1.2; s <= L - .6; s += 2.35) { const q = en(s), p = [q[0] + n[0] * 1.2 * sg, q[1] + n[1] * 1.2 * sg], z = zs(q[0], q[1]); cyl(Om.parts, p, z - .2, .05, .05, 1.2, mGuadua, 6, false); if (a) beam(Om.parts, a, [p[0], p[1], z + .95], .07, .07, mGuadua, false); a = [p[0], p[1], z + .95]; } } }

  /* 4. la plazoleta: concreto estampado, con el jardín en hueco */
  O.losa(contorno(.9), [JARDIN], .05, mPiso, 3, null, 6);
  { Om.losa(JARDIN, null, .17, Om.S.pas, 3, null, 6); const B = Om.buf(Om.M.piedra); for (let k = 0; k < JARDIN.length; k++) B.wall(JARDIN[k], JARDIN[(k + 1) % JARDIN.length], ZP + .26, ZP + .26, ZP - .1, ZP - .1, .22, 2); }
  /* 5. la terraza del asta: 30 cm más alta, con dos escalones hacia la plazoleta */
  { O.tapa(TERRAZA, null, ZP + .3, mTerr, 3, caja(TERRAZA)); const B = O.buf(mTerr); for (let k = 0; k < TERRAZA.length; k++) K.pano(B, TERRAZA[k], TERRAZA[(k + 1) % TERRAZA.length], ZP - .1, ZP + .3, ZP + .3, 3);
    const a = TERRAZA[0], b = TERRAZA[1], d = un(a, b), c = [(a[0] + b[0]) / 2 + d[1] * .22, (a[1] + b[1]) / 2 - d[0] * .22]; box(O.parts, c, ZP, 6, .44, .15, d, O.M.hormigon, false);
    /* el asta: peana verde, dado azul y fuste blanco que adelgaza hacia arriba */
    const zt = ZP + .3; box(O.parts, MASTIL, zt, 3.4, 3.4, .28, U, mVerde); box(O.parts, MASTIL, zt + .28, 2.3, 2.3, 1, U, mAzul); box(O.parts, MASTIL, zt + 1.28, 2.5, 2.5, .12, U, O.M.blanco);
    cyl(O.parts, MASTIL, zt + 1.4, .21, .08, ASTA, O.M.blanco, 12); cyl(O.parts, MASTIL, zt + 1.4 + ASTA, .16, .02, .34, mPint[0], 8, false);
    /* la bandera ondea: una malla de 14 × 6 que se mueve al pintarla */
    const FW = 4.6, FH = 3, fx = 14, fy = 6, wd = [-.64, .768], sd = [-.768, -.64], z1 = zt + 1.4 + ASTA - .2, nv = (fx + 1) * (fy + 1), pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [];
    const pon = t => { for (let j = 0; j <= fy; j++) for (let i = 0; i <= fx; i++) { const q = j * (fx + 1) + i, a = i / fx, s = (Math.sin(a * 7.5 - t * 4.2 + j * .35) * .34 + Math.sin(a * 3.1 - t * 2.3) * .2) * a, l = .1 + a * FW; pos[q * 3] = MASTIL[0] + wd[0] * l + sd[0] * s; pos[q * 3 + 1] = z1 - j / fy * FH - a * a * .45; pos[q * 3 + 2] = -(MASTIL[1] + wd[1] * l + sd[1] * s); } };
    pon(0); for (let j = 0; j <= fy; j++) for (let i = 0; i <= fx; i++) { const q = j * (fx + 1) + i; uv[q * 2] = i / fx; uv[q * 2 + 1] = 1 - j / fy; if (i < fx && j < fy) idx.push(q, q + fx + 1, q + 1, q + 1, q + fx + 1, q + fx + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius += 1.2;
    const m = new THREE.Mesh(g, mBandera); m.castShadow = true; m.matrixAutoUpdate = false; m.name = 'bandera'; m.userData.keep = 1; m.onBeforeRender = () => { pon(performance.now() / 1000); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }; O.extra.push(m); CAN.bandera = m;
    /* el kiosco de la terraza */
    O.kiosco(rect([5242.4, 2158], 4, 3, un(TERRAZA[1], TERRAZA[2])), { m: 'gris', h: 3, barra: true }); LUCES.push([5240.5, 2159.5, ZP + .3, 8]); }

  /* 6. los kioscos del borde del suroriente: postes de madera, cubierta roja a un agua, mostrador hacia la plazoleta y antepecho
     de tabla hacia el valle */
  { const MP = 2.7, BT = O.buf(O.T.roja), BW = O.buf(O.S.mad), L2 = 2.25, F2 = 1.6;
    const puesto = (c, tg, k) => { const ni = [-tg[1], tg[0]], P = (u, v) => [c[0] + tg[0] * u + ni[0] * v, c[1] + tg[1] * u + ni[1] * v], p3 = (u, v, z) => { const q = P(u, v); return [q[0], q[1], z]; };
      for (const u of [-L2 + .1, L2 - .1]) { cyl(O.parts, P(u, F2 - .1), ZP - .1, .07, .07, 2.8, O.M.madera, 6); cyl(O.parts, P(u, -F2 + .1), ZP - .1, .07, .07, 2.3, O.M.madera, 6); }
      const zf = ZP + 2.78, zb = ZP + 2.12, vf = F2 + .85, vb = -F2 - .35, ue = L2 + .25, sl = Math.hypot(vf - vb, zf - zb) / 2.4;
      BT.quad(p3(-ue, vb, zb), p3(ue, vb, zb), p3(ue, vf, zf), p3(-ue, vf, zf), [0, 0, 2 * ue / 2.4, 0, 2 * ue / 2.4, sl, 0, sl]);
      BW.wall(P(-L2, -F2), P(L2, -F2), ZP + 1.05, ZP + 1.05, ZP - .1, ZP - .1, .07, 1); for (const u of [-L2, L2]) BW.wall(P(u, -F2), P(u, .3), ZP + 2, ZP + 2, ZP - .1, ZP - .1, .07, 1);
      box(O.parts, P(0, F2 - .35), ZP, 2 * L2 - 1.1, .6, 1, tg, mPint[k % mPint.length]); box(O.parts, P(0, F2 - .3), ZP + 1, 2 * L2 - .9, .78, .06, tg, O.M.madera, false);
      box(O.parts, P(-L2 + .9, -F2 + .55), ZP, 1.1, .6, 1.75, tg, O.M.blanco); box(O.parts, P(0, .3), ZP + 2.36, 2.6, .1, .06, tg, O.M.luz, false);
      aviso('r' + k % ROTULOS.length, P(0, vf - .08), ni, 2.6, .46, ZP + 2.14);
      /* mesas y butacas de plástico */
      for (const u of [-1.15, 1.15]) { const p = P(u + (R() - .5) * .3, F2 + 2.1 + (R() - .5) * .4), mt = mPl[(k + (u > 0 ? 1 : 0)) % 3]; cyl(Om.parts, p, ZP + .7, .44, .44, .04, mt, 10, false); cyl(Om.parts, p, ZP, .05, .05, .7, Om.M.oscuro, 6, false); for (let q = 0; q < 3; q++) { const a = q * 2.1 + R() * .5; cyl(Om.parts, [p[0] + Math.cos(a) * .75, p[1] + Math.sin(a) * .75], ZP, .15, .17, .45, mt, 8, false); } }
      const lz = P(0, F2 + 1); LUCES.push([lz[0], lz[1], ZP, 6.5]); CAN.puestos++; };
    const Q = []; for (let d = .4; d <= 24.6; d += .6) Q.push(bordeE(d, MP)); const SQ = [0]; for (let k = 1; k < Q.length; k++) SQ.push(SQ[k - 1] + Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]));
    const LQ = SQ[SQ.length - 1], NP = Math.floor(LQ / 5.05), enQ = s => { let k = 1; while (k < Q.length - 1 && SQ[k] < s) k++; const t = (s - SQ[k - 1]) / (SQ[k] - SQ[k - 1] || 1), a = Q[Math.max(0, k - 3)], b = Q[Math.min(Q.length - 1, k + 2)]; return [lerp(Q[k - 1][0], Q[k][0], t), lerp(Q[k - 1][1], Q[k][1], t), un(a, b)]; };
    for (let k = 0; k < NP; k++) { const q = enQ((k + .5) * LQ / NP); puesto([q[0], q[1]], q[2], k + 1); }
    { const a = Math.PI * .74, c = capS(a, MP); puesto(c, [-N[0] * Math.sin(a) - U[0] * Math.cos(a), -N[1] * Math.sin(a) - U[1] * Math.cos(a)], 0); } }

  /* 7. la baranda de tubo, que se abre en la escalera y deja a los kioscos su antepecho */
  { const B = O.buf(mBar, false), MB = .45, r1 = [], r2 = [], zb = () => ZP;
    for (let d = 26.2; d < LP; d += 1.5) r1.push(bordeE(d, MB)); for (let k = 0; k <= 12; k++) r1.push(capN(Math.PI * k / 12, MB)); for (let d = LP - 1.5; d > 14.4; d -= 1.5) r1.push(borde(d, MB)); r1.push(borde(14.3, MB));
    r2.push(borde(10.6, MB)); for (let d = 9.5; d > 0; d -= 1.5) r2.push(borde(d, MB)); for (let k = 0; k <= 5; k++) r2.push(capS(Math.PI * .44 * k / 5, MB));
    K.valla(B, limpia(r1), 1.08, 2, zb); K.valla(B, limpia(r2), 1.08, 2, zb); }

  /* 8. la cruz azul del borde occidental */
  { const c = borde(18.6, 2.3); box(O.parts, c, ZP, 1.5, 1.5, .55, U, O.M.blanco); box(O.parts, c, ZP + .55, .5, .5, 8.4, U, mCruz); box(O.parts, c, ZP + 6.3, 3.8, .5, .5, U, mCruz); LUCES.push([c[0] + 1.5, c[1], ZP, 5]); }

  /* 9. rincones de fotos: figuras lisas en el sitio de las obras de arriba */
  { /* el corazón de tubo con su banca */
    const c = borde(25, 2.5), nr = un(c, S(20, 0)), tg = [-nr[1], nr[0]], H = 2.3, pts = [];
    for (let k = 0; k <= 24; k++) { const t = k / 24 * 6.2832, hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); pts.push([c[0] + tg[0] * hx / 32 * H * 1.05, c[1] + tg[1] * hx / 32 * H * 1.05, ZP + .55 + (hy + 17) / 29 * H]); }
    for (let k = 0; k < 24; k++) beam(Om.parts, pts[k], pts[k + 1], .09, .09, mCorazon); cyl(Om.parts, c, ZP, .06, .06, .6, mCorazon, 6); banca([c[0] + nr[0] * .7, c[1] + nr[1] * .7], tg, mPint[1], nr); }
  { /* el arco de flores y el nombre en letras de palo */
    const c = borde(32.2, 2.2), nr = un(c, S(22, 0)), tg = [-nr[1], nr[0]], RA = 1.9, HA = 2.3;
    for (const s of [-RA, RA]) box(Om.parts, [c[0] + tg[0] * s, c[1] + tg[1] * s], ZP, .3, .3, HA, tg, mFlores);
    let a = null; for (let k = 0; k <= 10; k++) { const t = Math.PI * k / 10, p = [c[0] + tg[0] * Math.cos(t) * RA, c[1] + tg[1] * Math.cos(t) * RA, ZP + HA + Math.sin(t) * RA]; if (a) beam(Om.parts, a, p, .32, .32, mFlores); a = p; }
    const l = [c[0] + nr[0] * 2.6, c[1] + nr[1] * 2.6]; for (const s of [-2.4, 2.4]) box(O.parts, [l[0] + tg[0] * s, l[1] + tg[1] * s], ZP, .12, .12, .35, tg, O.M.oscuro, false); aviso('nom', l, nr, 6, 1.05, ZP + .32); }
  { /* la piedra labrada y la vitrina */
    const p = S(5.4, 6.6); box(Om.parts, p, ZP, .95, .75, .26, U, Om.M.hormigon); box(Om.parts, p, ZP + .26, .56, .36, 1.5, U, Om.M.oscuro);
    const v = S(8.8, 9.9); box(Om.parts, v, ZP, .95, .55, .8, U, Om.M.madera); box(Om.parts, v, ZP + .8, .9, .5, .85, U, mVidrio, false); box(Om.parts, v, ZP + 1.65, 1, .6, .06, U, Om.M.madera, false); for (const s of [-.25, 0, .25]) cyl(Om.parts, [v[0] + U[0] * s, v[1] + U[1] * s], ZP + .82, .07, .1, .22, Om.M.bronce, 8, false); }

  /* 10. bancas y materas de colores */
  function banca(p, dir, mat, mira) { const n = mira || [-dir[1], dir[0]]; box(Om.parts, p, ZP + .4, 1.7, .42, .07, dir, mat, false); box(Om.parts, [p[0] - n[0] * .22, p[1] - n[1] * .22], ZP + .5, 1.7, .06, .42, dir, mat, false); for (const s of [-.7, .7]) box(Om.parts, [p[0] + dir[0] * s, p[1] + dir[1] * s], ZP, .08, .4, .4, dir, Om.M.oscuro, false); }
  [2.4, 6.8, 21, 28.4].forEach((d, k) => { const p = borde(d, 2), q = borde(d + 1, 2); banca(p, un(p, q), mPint[k % mPint.length], N); });
  { const p = capN(2.55, 2.2); banca(p, un(capN(2.45, 2.2), capN(2.65, 2.2)), mPint[2], un(PB, p)); banca([5229.2, 2139.6], U, mPint[3], [-N[0], -N[1]]); banca([5229, 2146.4], U, mPint[0], [-N[0], -N[1]]); }
  MATERAS.forEach((p, k) => cyl(Om.parts, p, ZP, .34, .4, .52, mPint[(k + 1) % mPint.length], 10, false));

  /* 11. las guirnaldas: de un mástil central a los postes del borde (guadua y palos a franjas rojas y blancas) */
  { const M0 = S(17, 4.2), HM = 6, HP = 4, BB = O.buf(mBomb, false), BK = O.buf(mCable, false), PO = [];
    for (const d of [1.5, 8.4, 15.9, 22.3, 29.6]) PO.push(borde(d, 1.5)); PO.push(capN(2.2, 1.5)); for (const d of [3, 10, 17, 24]) PO.push(bordeE(d, 5.1));
    cyl(O.parts, M0, ZP - .2, .09, .06, HM + .2, mFranja, 8); PO.forEach((p, k) => cyl(O.parts, p, ZP - .2, .06, .05, HP + .2, k & 1 ? mFranja : mGuadua, 6));
    const bomb = (x, y, z) => { const s = .045; BB.quad([x - s, y, z - s], [x + s, y, z - s], [x + s, y, z + s], [x - s, y, z + s]); BB.quad([x, y - s, z - s], [x, y + s, z - s], [x, y + s, z + s], [x, y - s, z + s]); CAN.bombillas++; };
    const tira = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(4, Math.round(L / .85)), sag = L * .055; let p = null; for (let k = 0; k <= n; k++) { const t = k / n, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - sag * 4 * t * (1 - t)]; if (p) BK.quad([p[0], p[1], p[2] - .012], [q[0], q[1], q[2] - .012], [q[0], q[1], q[2] + .012], [p[0], p[1], p[2] + .012]); if (k > 0 && k < n) bomb(q[0], q[1], q[2] - .09); p = q; } };
    for (const p of PO) tira([M0[0], M0[1], ZP + HM - .1], [p[0], p[1], ZP + HP - .05]); for (let k = 7; k < PO.length; k++) tira([PO[k - 1][0], PO[k - 1][1], ZP + HP - .05], [PO[k][0], PO[k][1], ZP + HP - .05]);
    LUCES.push([M0[0], M0[1], ZP, 13], [S(8, 2)[0], S(8, 2)[1], ZP, 10], [S(27, 3)[0], S(27, 3)[1], ZP, 10]); }
  /* 12. farolas y charcos de luz */
  for (const p of [borde(11.2, 1.3), borde(26.8, 1.3), capN(1.2, 1.3), capS(.5, 1.3)]) { O.farola(p, 4.6); LUCES.push([p[0], p[1], ZP, 8]); }
  K.charcos(LUCES);
  /* 13. la casa de la falda del sur (IGAC) */
  for (const P of D.casas) O.edificio(P, null, { e: 'cas', n: 1, r: 'dos', m: 'teja' }, 31);

  const g = O.fin(), gm = Om.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 5200; }); gm.traverse(o => { if (o.isMesh) o.userData.lejos = 1500; });
  CAN.tri += O.tri + Om.tri; root.add(g); root.add(gm);
}

export function buildCanceles() {
  if (!CAN.listo || !TERR.mat) return;
  const root = new THREE.Group(); root.name = 'cerro-canceles';
  mallaSuelo(root); mirador(root);
  if (META.labels) { const L = META.labels; if (!L.some(l => /cerro canceles/i.test(l[0]))) L.push(['Cerro Canceles', C0[0], C0[1], 2]); }
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  CAN.tri = Math.round(CAN.tri); G.scene.add(root); CAN.group = root; CAN.ready = true;
}
