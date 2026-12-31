/* Casino Río, McDonald's y el centro comercial Uniplex (Pereira): la manzana de la avenida Circunvalar entre las calles 13 y 14, frente al
   Parque La Libertad, hasta la carrera 12 Bis. El mapa la traía como diez cajas genéricas de apartamentos.

   · Plantas: OpenStreetMap. Fachadas: Street View de febrero de 2026 (Circunvalar), abril de 2024 (calle 14 y carrera 12 Bis) y julio de 2019
     (calle 13). Cubiertas: foto aérea.
   · Casino Río, sobre la calle 14: caja naranja con el nicho morado del aviso (cintas de colores, «RIO» y «CASINO»), la franja crema, las puertas
     de vidrio oscuro y la marquesina blanca colgada de tirantes.
   · McDonald's, en la esquina: zócalo de ladrillo con la terraza y sus sombrillas, cubierta blanca, celosías, pilono rojo con la eme, letrero del
     AutoMac, entrada del parqueadero y, por la calle 14, el cubo rojo, la valla y el muro gris con el nombre. En la avenida, el poste alto de la eme.
   · Detrás, el volumen blanco de Bodytech, con sus vidrieras y parasoles a los dos lados; en medio, la plazoleta con su pérgola de acero negro, la
     rampa entre jardineras y los locales; al oriente, la torre de ladrillo de la calle 13.

   Los avisos llevan el nombre en letra corriente y un dibujo sencillo, no el logotipo. A ojo: las alturas (medidas sobre las fotos, con un error
   de un metro o así), lo que hay dentro de la plazoleta, las cubiertas y el reparto de los vidrios. */
import * as THREE from 'three';
import { W, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { cyl } from './victoria.js';
import { Obra, Mascara, caja, corrido, dentro, rnd, suelo } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { planta, rep, ruido, tinte } from './plazasol.js';

export const CRIO = { ready: false, group: null, tri: 0, ocultos: 0, arboles: 0 };

/* ───────── ejes: u al oriente por el frente de la Circunvalar desde la esquina de la calle 14; v al norte, manzana adentro ───────── */
const O0 = [3343.1, 2923.3], DU = [.9917, -.1288], DV = [.1288, .9917];
const xy = (u, v) => [O0[0] + DU[0] * u + DV[0] * v, O0[1] + DU[1] * u + DV[1] * v], uv = (x, y) => { const a = x - O0[0], b = y - O0[1]; return [a * DU[0] + b * DU[1], a * DV[0] + b * DV[1]]; };
const FU = { pt: xy }, FV = { pt: (s, e) => xy(e, s) }, XY = Q => Q.map(p => xy(p[0], p[1])), R4 = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/* cotas: pie de los muros, piso de la plazoleta, zócalo de ladrillo (y terraza), cubierta blanca, casino, volumen blanco, torre de ladrillo y pérgola */
const ZB = 1407.4, ZP = 1409.95, ZT = 1414.2, ZR = 1417.5, ZC = 1418, ZW = 1427, ZE = 1428, ZG = 1415.7, ZF = 1413.5;
/* la manzana construida y el andén de adoquín que la rodea */
const LOTE = [[-2.2, 0], [15.8, -.2], [24, -6.4], [32, -8.2], [62.4, -8.6], [62.4, 28], [33, 39], [1, 39.6], [-2.2, 19]];
const ANDEN = [[-6.8, -8.3], [66.2, -19.2], [66.2, 27.6], [33, 41.8], [-.6, 43], [-2.8, 36], [-5.8, 26], [-7, 12]];
const CAJON = [3334, 2888, 3414, 2972];

/* ───────── antes de levantar la ciudad ───────── */
export function prepCasinoRio() {
  if (!W.cellPT || !W.bHide) return; const L = XY(LOTE);
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (!W.bHide[b] && x > CAJON[0] && x < CAJON[2] && y > CAJON[1] && y < CAJON[3] && dentro(x, y, L)) { W.bHide[b] = 1; CRIO.ocultos++; } }
  /* el ramal de servicio que entraba al edificio */
  if (W.ways) W.ways.forEach(Q => { if (!(Q.cls >= 5) || Q.rio) return; for (let k = 0; k < Q.length; k += 2) { const q = uv(Q[k], Q[k + 1]); if (q[0] < 8 || q[0] > 22 || q[1] < -27 || q[1] > 4) return; } Q.park = 1; for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; });
  /* la calle 14: el mapa la hacía trepar al puente desde la propia Circunvalar y tapaba con un muro la fachada del casino. Aquí va a ras hasta la
     mitad de la manzana y sube después, con el carril de la derecha a nivel, como en la foto. Lo mismo la calle 13, que levantaba la avenida. */
  if (W.ways) { const sube = v => Math.max(0, (v - 20) / 37.4) * 6.61, nudo = new Set();
    for (const Q of W.ways) { const n = Q.length / 2; if (!Q.lift || Q.rio || n < 2 || Q.over) continue; const P = []; let toca = 0; for (let k = 0; k < n; k++) { const q = uv(Q[k * 2], Q[k * 2 + 1]); P.push(q); if (q[0] > -24 && q[0] < 79 && q[1] > -33 && q[1] < 57.6) toca = 1; } if (!toca) continue;
      const lat = P.filter(q => q[0] < -13.1 && q[0] > -24 && q[1] > -20 && q[1] < 57.6).length === n, carril = Math.abs(P[n - 1][0] + 13.2) < .5 && Math.abs(P[n - 1][1]) < .6 && n > 6 && P[0][0] > -1 && Q.cls === 1;
      for (let k = 0; k < n; k++) { const q = P[k], sur = q[1] < -14 && q[1] > -33 && q[0] > -24 && q[0] < 79; if (sur || (q[1] < 1 && q[1] > -33 && q[0] < -10 && q[0] > -24) || carril) Q.lift[k] = 0; else if (lat && n > 5) Q.lift[k] = Math.min(Q.lift[k], sube(q[1])); if (Q.nid && Q.nid[k] >= 0 && Q.lift[k] === 0) nudo.add(Q.nid[k]); }
      if (carril) { Q.hw = 2; CRIO.carril = 1; for (let k = 1; k < n - 1; k++) { const v = P[k][1], d = v > 10 && v < 38 ? 1.5 : v < 45 ? .7 : 0; Q[k * 2] += DU[0] * d; Q[k * 2 + 1] += DU[1] * d; } } }
    if (W.junc) for (const J of W.junc) if (J.lift > 0 && nudo.has(J.nid)) J.lift = 0; }
  { const A = XY(ANDEN), prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || (x > CAJON[0] - 6 && x < CAJON[2] + 6 && y > CAJON[1] - 6 && y < CAJON[3] + 6 && dentro(x, y, A)); }
  const m = new Mascara(3326, 2888, 3424, 2980, 1); m.poli(XY(LOTE), .5); m.poli(XY(ANDEN), 0); m.aplica();
  for (const [u, v, h, e] of [[12.5, 41, 3.4, 'areca'], [15.5, 40.6, 2.8, 'areca'], [19, 40.4, 3.6, 'areca'], [22.5, 40.2, 3, 'areca'], [-.6, 39.4, 1.7, 'arbusto'], [.2, 36.4, 2.1, 'arbusto'], [.1, 34.4, 1.5, 'arbusto'],
    [64.4, 2, 5.4, 'casco'], [64.4, 11, 6, 'casco'], [64.4, 20, 5.6, 'casco'], [17.4, 1.5, 1.7, 'arbusto'], [18.4, 4.5, 1.9, 'arbusto'], [17.2, 7.2, 1.5, 'arbusto'], [44.6, -9.4, 1.8, 'arbusto'], [43, -9.2, 1.5, 'arbusto']]) planta(xy(u, v), h, e, CRIO);
  CRIO.ready = true;
}

/* ───────── materiales: el tono lo pone cada paño ───────── */
function materiales() {
  const R = rnd(7741), DS = THREE.DoubleSide, M = {}, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .86, metalness: 0, side: DS, vertexColors: true }, o));
  /* ladrillo a la vista (una vuelta, 2 m) y muro liso (3 m) */
  M.lad = std({ map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#a58a78'; c.fillRect(0, 0, w, h); const C = ['#c4714a', '#b96643', '#cd7b54', '#b05f3e', '#c8764f', '#bb6a46'], nh = 24, nb = 8, bh = h / nh, bw = w / nb; for (let j = 0; j < nh; j++) for (let i = -1; i < nb; i++) { c.fillStyle = C[(R() * 6) | 0]; c.fillRect((i + (j & 1) * .5) * bw + 1, j * bh + 1, bw - 2, bh - 2.4); } ruido(R, c, w, h, 800, ['rgba(60,25,15,.07)', 'rgba(255,210,180,.05)'], 14); })), roughness: .93 });
  M.est = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#f6f5f1'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 900, ['rgba(60,60,55,.018)', 'rgba(255,255,255,.04)'], 12); c.fillStyle = 'rgba(0,0,0,.05)'; for (let j = 0; j < 12; j++) c.fillRect(0, j * h / 12, w, 1); })) });
  M.liso = std({ roughness: .5, metalness: .25 });
  M.cris = new THREE.MeshStandardMaterial({ color: 0xc4dcdc, transparent: true, opacity: .26, roughness: .08, metalness: .3, depthWrite: false, side: DS });
  const piso = (n, f, o) => new THREE.MeshStandardMaterial(Object.assign({ map: rep(tex(n, n, f)), roughness: .94, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3 }, o));
  M.ado = piso(256, (c, w, h) => { c.fillStyle = '#7d675c'; c.fillRect(0, 0, w, h); const C = ['#a5786a', '#9b6f62', '#ae8272', '#946a5e', '#a98074']; for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = C[(R() * 5) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } });
  return M;
}

/* ───────── calcas ───────── */
const SERIF = 'Georgia, "Times New Roman", serif', GORDA = '"Arial Black", "Helvetica Neue", Arial, sans-serif', ROJO = '#d8231f', ORO = '#ffc21c';
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(2214), LZ = ['#a08050', '#a8946c', '#84909a'];
  /* texto ajustado a un ancho y un alto, en metros; [x, y]: su base izquierda. bor: contorno */
  const letra = (d, t, x, y, an, al, col, o) => { o = o || {}; for (const [c, k, b] of [[d.c, col, o.bor], [d.e, o.luz === undefined ? col : o.luz, null]]) { if (!k) continue; c.save(); c.font = (o.est || '900') + ' 200px ' + (o.fam || PALO); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const m = c.measureText(t); c.translate(d.X(x), d.Y(y)); c.scale(an * d.sx / m.width, al * d.sy / (m.actualBoundingBoxAscent || 145)); if (b) { c.strokeStyle = b; c.lineJoin = 'round'; c.lineWidth = o.gr || 24; c.strokeText(t, 0, 0); } c.fillStyle = k; c.fillText(t, 0, 0); c.restore(); } };
  /* la eme: dos arcos dorados */
  const eme = (d, x, y, a, b, luz) => { for (const [c, k] of [[d.c, ORO], [d.e, luz === null ? null : '#ffc935']]) { if (!k) continue; c.strokeStyle = k; c.lineCap = 'butt'; c.lineWidth = a * .15 * d.sx; for (const s of [0, 1]) { const x0 = x + a * (.08 + s * .42); c.beginPath(); c.moveTo(d.X(x0), d.Y(y)); c.bezierCurveTo(d.X(x0 + a * .03), d.Y(y + b * 1.3), d.X(x0 + a * .39), d.Y(y + b * 1.3), d.X(x0 + a * .42), d.Y(y)); c.stroke(); } } };
  /* vidrio con montantes; enc: parte de los paños encendida */
  const vidrio = (d, x, y, a, b, n, enc, mar, t0, t1) => { d.rr(x, y, a, b, mar || '#8d9396'); const g = .06, pw = (a - g * (n + 1)) / n; for (let q = 0; q < n; q++) { const X = x + g + q * (pw + g); d.grad(X, y + g, pw, b - 2 * g, t0 || '#53646c', t1 || '#27333a'); d.r(X, y + b * .62, pw, b * .16, 'rgba(200,218,226,.12)'); if (R() < enc) d.luz(X, y + g, pw, b - 2 * g, LZ[(R() * 3) | 0]); } };
  /* un piso de vidriera de Bodytech y de la torre: antepecho de aluminio, vidrio y dintel (6 × 3 m) */
  for (let k = 0; k < 3; k++) A.add('pv' + k, 6, 3, 40, d => { d.rr(0, 0, 6, 3, '#a9aeb0'); vidrio(d, 0, .1, 6, .85, 4, .12, '#8d9396', '#46565e', '#2a363c'); vidrio(d, 0, 1.05, 6, 1.85, 4, [.25, .55, .8][k]); });
  /* celosía: lamas blancas sobre vidrio oscuro (4 × 3 m) */
  A.add('cel', 4, 3, 56, d => { d.grad(0, 0, 4, 3, '#3c484e', '#20292e'); d.luz(0, 0, 4, 3, '#6b5a3c'); for (let y = .05; y < 3; y += .27) d.rr(0, y, 4, .1, '#dcdedc'); for (const x of [0, 1.98, 3.94]) d.rr(x, 0, .06, 3, '#c4c8c8'); });
  A.add('per', 4, 3, 40, d => { d.rr(0, 0, 4, 3, '#33363a'); for (let y = .04; y < 3; y += .14) d.rr(0, y, 4, .06, '#7b8084'); });
  /* el aviso del casino: nicho morado con sus cintas, las estrellas, el tablero verde, RIO y CASINO (5 × 3,8 m) */
  A.add('rio', 5, 3.8, 110, d => {
    d.grad(0, 0, 5, 3.8, '#7c2f5c', '#6a2650'); d.luz(0, 0, 5, 3.8, '#3a1230'); for (const y of [.95, 1.9, 2.85]) d.r(0, y, 5, .02, 'rgba(30,5,25,.4)'); for (const x of [1.66, 3.33]) d.r(x, 0, .02, 3.8, 'rgba(30,5,25,.25)');
    const pol = (P, col, luz) => { for (const [c, k] of [[d.c, col], [d.e, luz === undefined ? col : luz]]) { c.fillStyle = k; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(d.X(p[0]), d.Y(p[1])) : c.moveTo(d.X(p[0]), d.Y(p[1])))); c.closePath(); c.fill(); } };
    /* tablero verde de listones */
    pol([[.45, 1.95], [4.35, 2.75], [4.55, 1.05], [3.2, 1.28]], '#1c4a30', '#0e3a20'); { const c = d.c; for (const k of [d.c, d.e]) { k.save(); k.beginPath(); [[.55, 1.95], [4.27, 2.68], [4.45, 1.12], [3.2, 1.36]].forEach((p, i) => (i ? k.lineTo(d.X(p[0]), d.Y(p[1])) : k.moveTo(d.X(p[0]), d.Y(p[1])))); k.clip(); k.fillStyle = k === c ? '#3f9a5e' : '#2fae58'; for (let y = 1; y < 2.8; y += .19) k.fillRect(0, d.Y(y + .1), d.Wm * d.sx, .1 * d.sy); k.restore(); } }
    /* cintas en arco */
    const cinta = (x, y, r, a0, a1, col) => { for (const c of [d.c, d.e]) { for (const [k, g] of [['#f2efe6', .4], [col, .32]]) { c.strokeStyle = k; c.lineCap = 'butt'; c.lineWidth = g * d.sx; c.beginPath(); c.arc(d.X(x), d.Y(y), r * d.sx, -a1, -a0); c.stroke(); } } };
    cinta(1.05, 1.95, .62, .7, 2.95, '#f0b020'); cinta(1.25, 2.55, .68, .25, 1.9, '#2f9c5a'); cinta(1.95, 2.55, .62, -.15, 1.75, '#2f6fd0'); cinta(3.55, 2.45, .66, 1.1, 2.9, '#d8302c'); cinta(3.85, 1.95, .62, .25, 2.2, '#e2452f'); cinta(4.05, 1.5, .55, .1, 1.7, '#2f6fd0');
    const estrella = (x, y, r) => { for (const [q, col] of [[1.35, '#1d2f5a'], [1, '#f4f4f0']]) { const P = []; for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, s = r * q * (k & 1 ? .45 : 1); P.push([x + Math.cos(a) * s, y + Math.sin(a) * s]); } pol(P, col); } }; estrella(.7, 2.75, .13); estrella(3.05, 3.15, .13); estrella(4.55, 2.35, .13); estrella(.95, 1.72, .12); estrella(4.1, 1.05, .11);
    /* la corona del bufón sobre la I */
    pol([[2.2, 2.45], [2.12, 2.95], [2.38, 2.7], [2.55, 3.05], [2.72, 2.7], [2.98, 2.95], [2.9, 2.45]], '#f0c030'); for (const [x, y] of [[2.12, 2.97], [2.55, 3.07], [2.98, 2.97]]) for (const c of [d.c, d.e]) { c.fillStyle = '#d8302c'; c.beginPath(); c.arc(d.X(x), d.Y(y), .08 * d.sx, 0, 6.3); c.fill(); }
    letra(d, 'RIO', 1.05, 1.42, 2.95, 1.08, '#f6f4ec', { fam: SERIF, est: 'italic 900', bor: '#2a2a2c', gr: 34 });
    for (const c of [d.c, d.e]) { for (const [k, g] of [['#c8281f', .62], ['#f6f1e4', .5]]) { c.strokeStyle = k; c.lineCap = 'round'; c.lineWidth = g * d.sx; c.beginPath(); c.moveTo(d.X(1.45), d.Y(.72)); c.lineTo(d.X(3.6), d.Y(.72)); c.stroke(); } } letra(d, 'CASINO', 1.4, .56, 2.25, .33, '#c8281f', { fam: GORDA }); });
  /* puertas del casino: dintel morado, vidrio oscuro con reja y dos franjas verdes (5 × 3 m) */
  A.add('pcas', 5, 3, 80, d => { d.rr(0, 0, 5, 3, '#5a1f42'); d.rr(0, 0, 5, 2.35, '#17191b'); for (const x of [.08, 3.45]) { d.grad(x, .08, 1.47, 2.2, '#3b4246', '#191d20'); d.luz(x, .08, 1.47, 2.2, '#8a5a3c'); for (let q = .1; q < .85; q += .11) d.linea(x, q, x + 1.47, q + .02, 'rgba(120,125,120,.5)', .015); d.rr(x + .1, 1.3, 1.27, .26, '#6fc83a'); d.luz(x + .1, 1.3, 1.27, .26, '#7fe040'); letra(d, 'BIENVENIDOS', x + .18, 1.37, 1.1, .12, '#163a12', { luz: '#163a12' }); }
    for (const x of [1.65, 2.55]) { d.grad(x, .05, .82, 2.25, '#5b5048', '#2a2622'); d.luz(x, .05, .82, 2.25, '#ffd08a'); d.rr(x + (x < 2 ? .72 : .06), 1, .04, .4, '#c8c8c4'); } d.rr(1.95, .9, .3, 1, '#e8b83a'); });
  A.add('afi', 1.2, 2.2, 110, d => { d.grad(0, 0, 1.2, 2.2, '#48b33a', '#2f8f33'); d.luz(0, 0, 1.2, 2.2, '#2c6a26'); letra(d, 'PREMIOS', .15, 1.85, .9, .17, '#ffffff'); letra(d, '$450', .1, 1.35, 1, .38, '#ffe23a', { bor: '#1c5a1a', gr: 22 }); letra(d, 'MILLONES', .12, 1.1, .96, .17, '#ffffff'); for (const x of [.14, .48, .82]) d.rr(x, .5, .26, .3, '#eef4ea'); d.r(.15, .2, .9, .1, '#e6f2e0'); });
  A.add('plq', .6, 1.2, 110, d => { d.rr(0, 0, .6, .68, '#c8232a'); d.r(.1, .1, .4, .08, '#f0f0ee'); letra(d, 'S', .18, .26, .24, .32, '#ffffff', { est: 'italic 900', luz: null }); d.rr(0, .78, .6, .42, '#e6e5e0'); d.r(.06, .95, .48, .06, '#55585c'); });
  /* McDonald's: nombre suelto (gris del día, blanco de noche), eme suelta, valla de combos, afiche de 24 horas y pancarta de la terraza */
  A.add('mcd', 5.4, 1.1, 90, d => letra(d, "McDonald's", .08, .16, 5.2, .8, '#f1f1ee', { bor: '#5b5f62', gr: 16, luz: '#ffffff' }));
  A.add('eme', 2, 1.8, 110, d => eme(d, 0, .02, 2, 1.62));
  const combo = (d, x, y, s) => { const c = d.c, el = (a, b, p, q, k) => { c.fillStyle = k; c.beginPath(); c.ellipse(d.X(x + a * s), d.Y(y + b * s), p * s * d.sx, q * s * d.sy, 0, 0, 6.3); c.fill(); }; el(.5, .5, .42, .2, '#c98a3a'); d.r(x + .1 * s, y + .3 * s, .8 * s, .1 * s, '#5a3018'); d.r(x + .08 * s, y + .4 * s, .84 * s, .06 * s, '#f0b92a'); el(.5, .22, .42, .12, '#d69a4a'); d.r(x + 1.05 * s, y + .1 * s, .4 * s, .42 * s, ROJO); for (let k = 0; k < 6; k++) d.r(x + (1.07 + k * .065) * s, y + .5 * s, .045 * s, (.18 + R() * .16) * s, '#f3cd55'); d.r(x + 1.6 * s, y + .1 * s, .3 * s, .65 * s, '#eeeae2'); d.r(x + 1.58 * s, y + .72 * s, .34 * s, .06 * s, '#4a2a20'); };
  A.add('combos', 6, 3.4, 90, d => { d.grad(0, 0, 6, 3.4, '#eceae6', '#dedbd6'); d.luz(0, 0, 6, 3.4, '#8f8a80'); d.r(.95, 2.65, .5, .5, ROJO); eme(d, 1, 2.75, .4, .3, null); letra(d, 'McCombos', .3, 1.75, 1.9, .36, '#3a2a22', { luz: null }); letra(d, 'APETITOSOS', .5, 1.45, 1.5, .18, ROJO, { luz: null }); letra(d, 'Mi app', .55, .5, 1.1, .3, '#3a2a22', { luz: null });
    letra(d, '$17.900', 2.5, 2.1, 1.35, .34, ROJO, { luz: null }); letra(d, '$19.900', 2.5, .6, 1.35, .34, ROJO, { luz: null }); d.r(2.5, 2.6, 1.35, .14, ROJO); d.r(2.5, 1.1, 1.35, .14, ROJO); combo(d, 4, 2.1, .95); combo(d, 4, .55, .95); for (let y = .5; y < 3.4; y += .56) d.rr(0, y, 6, .035, '#b9bcbb'); });
  A.add('h24', 3.8, 2.1, 90, d => { d.grad(0, 0, 3.8, 2.1, '#d8432a', '#c23420'); d.luz(0, 0, 3.8, 2.1, '#8a2414'); letra(d, 'ABIERTO', .2, 1.62, 1.35, .22, '#ffd23a'); letra(d, '24', .2, .62, 1.35, .86, '#ffd23a'); letra(d, 'HORAS', .2, .28, 1.35, .24, '#ffd23a'); letra(d, 'Felicidad', 1.85, 1.4, 1.6, .32, '#fff4e0'); letra(d, 'AutoMáctica', 1.85, 1.02, 1.7, .28, '#fff4e0'); d.r(2.3, .3, .8, .5, '#f0e6d6'); d.r(2.5, .8, .4, .1, '#8a2414'); });
  A.add('panc', 7.8, .95, 90, d => { d.rr(0, 0, 7.8, .95, '#f2efe8'); d.luz(0, 0, 7.8, .95, '#6a675f'); d.r(.1, .28, .38, .4, ROJO); eme(d, .14, .34, .3, .24, null); letra(d, 'McCOMBO', .6, .5, .95, .22, '#3a2a22', { luz: null }); d.r(.6, .22, .95, .14, ORO); letra(d, '$19.900', 1.7, .28, 1.3, .42, ROJO, { luz: null }); d.r(3.15, .1, .9, .75, ORO); for (let k = 0; k < 4; k++) { combo(d, 4.25 + k * .88, .22, .4); } });
  A.add('deliv', 4, 1.6, 80, d => { d.rr(0, 0, 4, 1.6, '#eeedea'); d.luz(0, 0, 4, 1.6, '#5a5955'); d.r(.25, .2, .8, 1.2, ROJO); eme(d, .4, .6, .5, .4, null); letra(d, 'McDelivery', 1.4, .95, 2.2, .3, '#4a3a32', { luz: null }); d.r(1.4, .45, 2.1, .16, ROJO); });
  A.add('auto', 4.4, .6, 90, d => { d.rr(0, 0, 4.4, .6, ROJO); d.luz(0, 0, 4.4, .6, '#7a1210'); letra(d, 'AUTO-MAC', 1, .15, 2.4, .32, '#ffffff'); eme(d, 3.6, .12, .5, .34); letra(d, '↓', .35, .1, .3, .38, ORO); });
  A.add('parq', 4.3, .5, 90, d => { d.rr(0, 0, 4.3, .5, '#2a4a8c'); d.luz(0, 0, 4.3, .5, '#1a2f5e'); letra(d, 'PARQUEADERO PÚBLICO', .35, .14, 3.3, .22, '#ffffff'); d.r(3.75, .08, .45, .34, '#e6eef6'); });
  A.add('post', 2.6, 2.6, 80, d => { d.rr(0, 0, 2.6, 2.6, '#e9e7e1'); d.grad(.15, .8, 1.5, 1.2, '#c9a878', '#7a5a3c'); d.luz(.15, .8, 1.5, 1.2, '#ffe2aa'); d.r(.15, .1, 1.5, .65, '#4f9fd0'); d.rr(1.8, .05, .7, 2, '#7a4a2e'); d.rr(0, 2.12, 2.6, .48, '#f4f3ee'); letra(d, 'postres', .15, 2.24, 1.4, .24, '#2f7fc0'); eme(d, 1.9, 2.2, .42, .3); });
  A.add('boca', 4.2, 2.9, 40, d => { d.rr(0, 0, 4.2, 2.9, '#121315'); d.luz(.3, 2.5, 3.6, .1, '#d8dcd8'); d.r(.3, 2.5, 3.6, .1, '#c8ccc8'); d.luz(.9, 1.9, 2.4, .06, '#8a8c88'); d.r(0, 0, 4.2, .5, '#2a2b2c'); });
  A.add('tott', 1, 5.2, 60, d => { d.rr(0, 0, 1, 5.2, '#d9a59a'); d.luz(0, 0, 1, 5.2, '#4a2a26'); d.r(.1, 4.3, .8, .7, ROJO); eme(d, .22, 4.42, .56, .4, null); combo(d, .12, 2.8, .4); d.r(.15, 2.2, .7, .14, '#ffffff'); d.r(.15, .5, .7, 1.3, '#f3ece2'); });
  A.add('caja', 2.8, 1.3, 90, d => { d.rr(0, 0, 2.8, 1.3, ROJO); d.luz(0, 0, 2.8, 1.3, '#9a1612'); letra(d, "McDonald's", .15, .72, 2.5, .42, '#ffffff'); d.r(.1, .55, 2.6, .05, '#ffffff'); letra(d, 'AUTO-MAC', .6, .14, 1.6, .28, '#ffffff'); });
  /* el piso bajo de la calle 14: puertas y vidriera tapada con papel */
  A.add('ptas', 3.3, 2.7, 70, d => { d.rr(0, 0, 3.3, 2.7, '#c9ccca'); for (let k = 0; k < 3; k++) { const x = .08 + k * 1.07; d.grad(x, 2.1, 1, .52, '#545e62', '#30383c'); d.grad(x, .06, 1, 1.96, '#59686e', '#262f34'); d.luz(x, .06, 1, 1.96, '#8a7a58'); if (k) d.r(x + .06, 1, .04, .4, '#e2e4e2'); d.r(x + .25, 1.1, .5, .4, '#2f5fa0'); } });
  A.add('papel', 6.8, 2.7, 60, d => { d.rr(0, 0, 6.8, 2.7, '#c9ccca'); d.grad(.06, 1.95, 6.68, .68, '#4d585d', '#2b3337'); for (const y of [.05, .72, 1.34]) { d.r(.06, y, 6.68, .58, ['#8a7456', '#93795a', '#7f6b50'][(y * 1.5) | 0]); d.luz(.06, y, 6.68, .58, '#3a3020'); } letra(d, 'DISPONIBLE', .9, 1.42, 1.5, .34, '#2f5fa0', { luz: null }); d.r(2.6, 1.38, 3, .48, '#2f5fa0'); letra(d, 'LOCAL EN ARRIENDO', 2.75, 1.5, 2.7, .22, '#ffffff', { luz: null }); });
  /* Bodytech y los avisos de la torre: letras sueltas */
  const suelta = (k, t, an, al, col, o) => A.add(k, an, al * 1.4, 80, d => letra(d, t, an * .015, al * .25, an * .97, al, col, o));
  suelta('body', 'BODYTECH', 5.6, .62, '#34383b', { fam: GORDA, luz: '#ffffff' }); suelta('udl', 'UDL', 2.6, 1, '#f4f3ee', { fam: SERIF, est: '400' }); suelta('derma', 'dermatología', 2.7, .3, '#f4f3ee', { est: '700' }); suelta('andi', 'ANDI', 3, .85, '#f4f3ee', { fam: SERIF }); suelta('colm', 'Colmena Seguros', 4.4, .5, '#f4f3ee', { est: '700' });
  A.add('palma', 1.8, 1.2, 80, d => { for (const c of [d.c, d.e]) { c.strokeStyle = '#f4f3ee'; c.lineWidth = .09 * d.sx; c.lineCap = 'round'; for (let k = 0; k < 7; k++) { const a = .25 + k * .44; c.beginPath(); c.moveTo(d.X(.9), d.Y(.5)); c.quadraticCurveTo(d.X(.9 + Math.cos(a) * .5), d.Y(.55 + Math.sin(a) * .65), d.X(.9 + Math.cos(a) * .8), d.Y(.4 + Math.sin(a) * .45)); c.stroke(); } for (const y of [.12, .26]) { c.beginPath(); c.moveTo(d.X(.4), d.Y(y)); c.lineTo(d.X(1.4), d.Y(y)); c.stroke(); } } });
  /* plazoleta: locales, y las vitrinas de la calle 13 */
  const local = (k, t, col, fam) => A.add(k, 6, 3.2, 50, d => { d.rr(0, 0, 6, 3.2, '#26221f'); vidrio(d, .1, .05, 5.8, 2.4, 4, 1, '#1d1a18', '#6a5a46', '#2e2822'); for (let q = 0; q < 9; q++) { const x = .3 + q * .62; d.r(x, .3, .35, .5 + R() * .6, 'rgba(30,20,14,.5)'); d.luz(x, .3, .35, .5 + R() * .5, 'rgba(60,34,18,.6)'); } d.rr(.1, 2.5, 5.8, .62, col); letra(d, t, 1.6, 2.64, 2.8, .32, '#fbf6ea', { fam }); });
  local('l0', 'CAFÉ', '#4a2f22', SERIF); local('l1', 'RESTAURANTE', '#1f3f34'); local('l2', 'HELADOS', '#a8486a'); local('l3', 'UNIPLEX', '#2c3138', GORDA);
  A.add('esc', 5, 9.5, 36, d => { d.rr(0, 0, 5, 9.5, '#e9e8e3'); for (let k = 0; k < 3; k++) { const y = .3 + k * 3.1; d.grad(.2, y, 4.6, 2.7, '#4a5358', '#22292d'); d.luz(.2, y, 4.6, 2.7, '#8f8468'); d.linea(.3, y + .2, 4.6, y + 2.4, '#8a8f90', .22); for (let x = 1.1; x < 4.7; x += .9) d.rr(x, y, .05, 2.7, '#33393c'); } });
  A.add('v13', 4, 2.6, 60, d => { vidrio(d, 0, 0, 4, 2.6, 3, .5, '#c9ccca', '#5f7476', '#30403f'); });
  A.add('orto', 4, 2.6, 60, d => { d.rr(0, 0, 4, 2.6, '#c9ccca'); d.grad(.06, .06, 3.88, 2.48, '#5fb0a8', '#3f948e'); d.luz(.06, .06, 3.88, 2.48, '#2f5f5a'); d.c.strokeStyle = '#b01f4a'; d.c.lineWidth = .5 * d.sx; d.c.beginPath(); d.c.moveTo(d.X(.8), d.Y(0)); d.c.quadraticCurveTo(d.X(1.7), d.Y(1.2), d.X(1.6), d.Y(2.7)); d.c.stroke(); d.r(2, .9, 1.8, .7, '#eef4f2'); letra(d, 'ortopedia', 2.12, 1.15, 1.55, .26, '#3a4a4c', { luz: null }); });
  /* suelo: franjas azules y blancas del paso, y la eme no: solo rayas (6 × 3 m) */
  A.add('raya', 6, 3, 40, d => { d.rr(0, 0, 6, 3, '#3f73b0'); for (let k = 0; k < 9; k++) { const c = d.c, x = -1 + k * .8; c.fillStyle = '#e6eaec'; c.beginPath(); c.moveTo(d.X(x), d.Y(0)); c.lineTo(d.X(x + .4), d.Y(0)); c.lineTo(d.X(x + 1.4), d.Y(3)); c.lineTo(d.X(x + 1), d.Y(3)); c.fill(); } });
  return A;
}

/* ───────── geometría ───────── */
const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
/* cajas de un pincel: u0 < u1, v0 < v1, z0 < z1. tapas: 0 ninguna, 1 la de arriba, 2 las dos; t: metros por vuelta */
function caj(B, u0, u1, v0, v1, z0, z1, col, tapas, t) {
  const k = t || 3, p = (u, v, z) => P3(FU, u, v, z), q = (a, b, c, d) => [a / k, (c - ZB) / k, b / k, (c - ZB) / k, b / k, (d - ZB) / k, a / k, (d - ZB) / k], U = q(u0, u1, z0, z1), V = q(v0, v1, z0, z1), T = [u0 / k, v0 / k, u1 / k, v0 / k, u1 / k, v1 / k, u0 / k, v1 / k];
  B.quad(p(u0, v0, z0), p(u1, v0, z0), p(u1, v0, z1), p(u0, v0, z1), U, col); B.quad(p(u1, v1, z0), p(u0, v1, z0), p(u0, v1, z1), p(u1, v1, z1), U, col);
  B.quad(p(u1, v0, z0), p(u1, v1, z0), p(u1, v1, z1), p(u1, v0, z1), V, col); B.quad(p(u0, v1, z0), p(u0, v0, z0), p(u0, v0, z1), p(u0, v1, z1), V, col);
  if (tapas) B.quad(p(u0, v0, z1), p(u1, v0, z1), p(u1, v1, z1), p(u0, v1, z1), T, col); if (tapas === 2) B.quad(p(u0, v1, z0), p(u1, v1, z0), p(u1, v0, z0), p(u0, v0, z0), T, col);
}

export function buildCasinoRio() {
  if (!CRIO.ready) return;
  const O = new Obra('casino-rio'), M = materiales(), A = calcas(), cal = A.mat(.95), D = O.buf(cal, false, 1), Bl = O.buf(M.lad), Be = O.buf(M.est), Bk = O.buf(M.liso), Bg = O.buf(M.cris, false, 3), C = tinte;
  TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const LAD = [1, 1, 1], BLA = C('#f0efea'), BEI = C('#cdbfa3'), NAR = C('#cf7f45'), GRI = C('#8b8c80'), ROJ = C('#d2352c'), NEG = C('#23262a'), ALU = C('#b9bec0'), TEC = C('#dcdcd6'), GRC = C('#a7a8a4'), AMA = C('#e8b41c'), OSC = C('#33302d'), BLP = C('#e6e5e0');
  const zs = (u, v) => { const p = xy(u, v); return suelo(p[0], p[1]); };
  /* una calca: cara al sur (S), norte (N), occidente (O) u oriente (E); c: centro a lo largo, e: el plano, z: el pie */
  const pon = (k, cara, c, e, z, w, h) => { const F = cara === 'S' || cara === 'N' ? FU : FV, m = A.m[k], a = w || m[0], b = h || (w ? m[1] * a / m[0] : m[1]), o = cara === 'S' || cara === 'O' ? e - .04 : e + .04; D.quad(P3(F, c - a / 2, o, z), P3(F, c + a / 2, o, z), P3(F, c + a / 2, o, z + b), P3(F, c - a / 2, o, z + b), A.uv(k, cara === 'N' || cara === 'O')); };
  /* pisos de vidriera entre s0 y s1, n pisos de alto hp desde z0; parasol: lamas voladas en cada piso */
  const R = rnd(313), pisos = (cara, s0, s1, e, z0, n, hp, sol) => { const m = Math.max(1, Math.round((s1 - s0) / 6)), w = (s1 - s0) / m, sg = cara === 'S' || cara === 'O' ? -1 : 1, F = (a0, a1, b0, b1, za, zb, col, t) => (cara === 'S' || cara === 'N' ? caj(Bk, a0, a1, b0, b1, za, zb, col, t) : caj(Bk, b0, b1, a0, a1, za, zb, col, t));
    for (let k = 0; k < n; k++) { for (let q = 0; q < m; q++) pon('pv' + ((R() * 3) | 0), cara, s0 + (q + .5) * w, e, z0 + k * hp, w, hp); if (sol) for (let q = 0; q < 3; q++) { const a = e + sg * (.2 + q * .28), b = a + sg * .12; F(s0, s1, Math.min(a, b), Math.max(a, b), z0 + (k + 1) * hp - .12, z0 + (k + 1) * hp - .06, ALU, 2); } } };
  /* cubierta con antepecho sobre una planta */
  const cubre = (Q, z, col, mat) => { const P = XY(Q), I = corrido(P, -.3), cj = caja(P); O.tapa(I, null, z - .45, M.est, 6, cj, TEC); O.tapa(P, [I], z, mat || M.est, 3, cj, col); const B = O.buf(mat || M.est); for (let k = 0; k < I.length; k++) { const a = I[k], b = I[(k + 1) % I.length]; B.quad([b[0], b[1], z - .45], [a[0], a[1], z - .45], [a[0], a[1], z], [b[0], b[1], z], null, col); } };
  /* muros de una planta (antihoraria) */
  const muros = (B, Q, z0, z1, col, t) => { const P = XY(Q); let s = 0; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), y0 = (z0 - ZB) / t, y1 = (z1 - ZB) / t; B.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [s / t, y0, (s + l) / t, y0, (s + l) / t, y1, s / t, y1], col); s += l; } };

  /* 1. McDonald's. Zócalo de ladrillo con la terraza encima; al fondo y al oriente, el cuerpo cerrado; delante, la bahía cubierta del AutoMac */
  caj(Bl, -2, 5.9, 0, 19, ZB, ZT, LAD, 1, 2); caj(Be, 5.9, 15.5, 5, 19, ZB, ZR - .8, BEI, 0); caj(Be, 5.9, 15.5, 2.8, 5, 1412.95, ZR - .8, BLP, 2);
  for (const u of [5.9, 14.9]) caj(Be, u, u + .6, 2.4, 3.1, ZB, ZR - .8, BLA, 0); caj(Be, .2, .7, 2.6, 3.1, ZT, ZR - .8, BLA, 0); caj(Be, -.1, 5.9, 4.4, 18.9, ZT, ZR - .8, BLP, 0);
  caj(Be, .1, 16, 2.1, 19.2, ZR - .8, ZR, BLA, 2); caj(Bk, 5.6, 6.8, 9, 10.6, ZR, ZR + 1, GRC, 1); caj(Bk, 9, 11.4, 12, 14, ZR, ZR + 1.1, GRC, 1);
  pon('cel', 'S', 2.9, 4.4, ZT + .1, 5.8, 2.3); for (const c of [7.6, 12.8]) pon('cel', 'S', c, 2.8, 1413.9, c < 8 ? 2.3 : 4.2, 2.75); pon('h24', 'S', 12.8, 2.72, 1414.1, 3.6);
  pon('v13', 'S', 2, 0, 1410.6, 4.8, 1.9); caj(Be, -.6, 4.6, -.12, 0, 1412.55, 1413.05, BEI, 2);
  pon('post', 'S', 7.7, 5, ZP - .15, 2.5, 2.9); pon('boca', 'S', 12.75, 5, ZP - .2, 4.2, 3.1); pon('auto', 'S', 8.3, 2.74, 1413.02, 4.4); pon('parq', 'S', 12.75, 2.74, 1413.05, 4.2);
  { const f = zs(9.6, 1.8); caj(Bk, 8.7, 10.5, .9, 2.7, f - .6, 1420.4, ROJ, 1); pon('eme', 'S', 9.6, .9, 1418.1, 1.3); pon('eme', 'E', 1.8, 10.5, 1418.1, 1.3); pon('eme', 'O', 1.8, 8.7, 1418.1, 1.3); }
  /* terraza: pancartas, baranda y sombrillas; el nombre sobre la cubierta */
  caj(Bk, -2, 5.9, 0, .1, ZT, ZT + .95, BLA, 1); caj(Bk, -2, -1.9, 0, 3, ZT, ZT + .95, BLA, 1); pon('panc', 'S', 1.95, 0, ZT, 7.8); pon('panc', 'O', 1.5, -2, ZT, 3, .93);
  for (const u of [-.6, 1.4, 3.4, 5.1]) { const p = xy(u, 1.35); cyl(O.parts, p, ZT, .03, .03, 2.1, O.M.poste, 5, false); cyl(O.parts, p, ZT + 1.75, 1.05, .05, .42, O.M.blanco, 8); cyl(O.parts, p, ZT + .68, .38, .38, .05, O.M.blanco, 8, false); }
  pon('mcd', 'S', 3, 2.2, ZR, 4.9);
  /* costado de la calle 14: muro gris con su ventanal, la valla en su marco blanco y el cubo rojo con la eme; debajo, puertas y vidriera */
  caj(Be, -2, -.1, 3, 8.6, ZT, 1417.75, GRI, 1); pon('cel', 'O', 5.8, -2, ZT + .15, 4, 2); pon('deliv', 'O', 5.9, -2.05, ZT + .15, 3); pon('mcd', 'O', 5.8, -2, 1416.6, 4.4);
  caj(Be, -3.4, -.1, 8.6, 14.8, 1413.45, 1418.45, BLA, 2); pon('combos', 'O', 11.7, -3.4, 1414.3, 5.9); caj(Bk, -3.6, -.1, 14.8, 18, 1413.45, 1418.8, ROJ, 2); pon('eme', 'O', 16.4, -3.6, 1417.2, 1.5); pon('eme', 'N', -2.6, 18, 1417.3, 1.1);
  caj(Bl, -2, -.1, 18, 19, ZT, 1418, LAD, 1, 2); caj(Bl, -.1, 5.9, 18.4, 19, ZT, 1418, LAD, 1, 2);
  { const f = zs(-2.4, 10) + .12; caj(Be, -2.08, -2, 2.2, 16.2, f - .8, 1412.75, BEI, 0); pon('papel', 'O', 5.8, -2.08, f, 6.8, 2.6); pon('ptas', 'O', 10.1, -2.08, f, 1.7, 2.6); pon('ptas', 'O', 14.3, -2.08, f, 3.3, 2.6); } caj(Bk, -3.9, -2, 3.4, 21.4, 1412.8, 1412.98, BLA, 2);

  /* 2. el casino, con el paso de carros entre los dos; la marquesina cuelga de tirantes */
  { const f = zs(1, 27) + .12, z1 = ZC, u = 1.3, n = u + .45; caj(Bl, n, 10, 22, 33, ZB, z1 - .02, NAR, 1, 2);
    for (const [a, b] of [[22, 23.7], [30, 33]]) caj(Be, u, n, a, b, ZB, z1, NAR, 1); caj(Be, u, n, 23.7, 30, 1417.05, z1, NAR, 2); caj(Be, u + .3, 5, 22.3, 32.7, z1, z1 + .05, GRC, 1); caj(Be, u + .25, n, 23.7, 25, ZB, 1417.05, BEI, 0);
    pon('rio', 'O', 27.5, n - .06, 1413.25, 5, 3.8); pon('pcas', 'O', 27.5, n - .06, f, 5, 1413.25 - f); pon('afi', 'O', 22.85, u, f + .25, 1.25, 2.4); pon('plq', 'O', 24.35, u + .25, f + 1.05, .7);
    caj(Bk, u - 2.7, u, 20.9, 31.6, 1412.95, 1413.4, BLA, 2); caj(Bk, u - 2.5, u, 21.1, 31.4, 1412.78, 1412.96, GRC, 2);
    for (const v of [22.6, 25.2, 28.4, 31]) { const a = xy(u - 2.2, v), b = xy(u + .02, v), k = .025; Bk.quad([a[0], a[1], 1413.4], [b[0], b[1], 1414.5], [b[0], b[1], 1414.5 + k * 2], [a[0], a[1], 1413.4 + k * 2], null, ALU); const c = xy(u - 2.2, v + .05), d = xy(u + .02, v + .05); Bk.quad([a[0], a[1], 1413.42], [c[0], c[1], 1413.42], [d[0], d[1], 1414.52], [b[0], b[1], 1414.52], null, ALU); }
    caj(Be, 5, 12, 19, 22, ZB, ZB + .1, OSC, 1); caj(Be, 12, 12.3, 19, 22, ZB, 1413.4, OSC, 0); pon('boca', 'O', 20.5, 12, f - .1, 3, 3.2); caj(Be, 5.4, 12.3, 19, 22, 1413.2, 1413.5, GRC, 2);
    for (const [a, b] of [[-.6, 21.6], [-2, 21.4], [-3.4, 21.2]]) { const p = xy(a, b), g = suelo(p[0], p[1]); caj(Bk, a - .07, a + .07, b - .07, b + .07, g, g + .95, AMA, 1); }
    /* el remate del norte: vidrio negro inclinado, machón blanco, balcón con baranda de vidrio y jardinera de ladrillo */
    caj(Be, 1.9, 6, 33, 38.6, ZB, 1416.3, BLP, 1); pon('pv1', 'O', 34.4, 1.9, 1410.6, 2.6, 5.5); pon('pv2', 'O', 37, 1.9, 1410.6, 2.6, 5.5); caj(Be, .9, 5.6, 38.2, 38.9, ZB, 1415.9, BLA, 1); caj(Be, .6, 6, 35.4, 40.2, 1415.7, 1416.2, BLP, 2); for (const q of [[P3(FU, .7, 35.5, 1416.2), P3(FU, .7, 40.1, 1416.2)], [P3(FU, .7, 40.1, 1416.2), P3(FU, 5.4, 40.1, 1416.2)]]) Bg.quad(q[0], q[1], [q[1][0], q[1][1], 1417.2], [q[0][0], q[0][1], 1417.2]);
    pon('per', 'N', 3.2, 38.9, ZP - .6, 3, 5.2); const g = zs(-.2, 36.5); caj(Bl, -1.4, .5, 33.6, 41.2, g - .5, g + .5, LAD, 1, 2); }

  /* 3. el volumen blanco de Bodytech: zócalo crema, muros blancos en voladizo, vidrieras con parasoles y la ranura de persianas del occidente */
  caj(Be, 5, 33, 22, 37.2, ZB, ZF, BEI, 0); caj(Be, 5, 33, 20.6, 38.6, ZF, ZW, BLA, 2); cubre(R4(5, 20.6, 33, 38.6), ZW + .45, BLA); muros(Be, R4(5, 20.6, 33, 38.6), ZW, ZW + .45, BLA, 3);
  pon('per', 'O', 28.6, 5, ZC + .1, 1.9, 7.6); pisos('S', 6.6, 22, 20.6, 1414.2, 4, 2.95, 1); caj(Bl, 22, 25, 20.45, 20.6, 1414, ZW - .9, LAD, 2, 2); pisos('S', 26.2, 33, 20.6, 1414.2, 4, 2.95, 1); pon('body', 'S', 10.6, 20.6, ZW - .55, 5.6);
  pisos('N', 10.4, 29.6, 38.6, 1414.4, 4, 2.95, 1); caj(Bl, 5, 9.8, 38.6, 39.6, ZB, 1421, LAD, 1, 2); caj(Bl, 5, 9.8, 35, 38.6, ZB, ZF, LAD, 0, 2);
  { const g = zs(20, 40); caj(Be, 11, 30, 39.6, 39.8, g - .8, g + .9, C('#c6ccd2'), 1); caj(Bk, 10.6, 14, 37.2, 37.3, g, g + 3, OSC, 0); for (let u = 11; u < 30; u += .35) caj(Bk, u, u + .1, 39.66, 39.74, g + .9, g + 1.5, BLA, 1); }
  /* la cuña del nororiente, con la ventana de la escalera sobre la carrera 12 Bis */
  { const Q = [[33, 21], [47, 21], [47, 24.8], [62.2, 24.8], [62.2, 27.7], [33, 38.6]], K = [[33, 22], [61.6, 22], [61.6, 27], [33, 37.6]]; muros(Be, Q, ZF, ZW, BLA, 3); cubre(Q, ZW, BLA); muros(Be, K, ZB, ZF, BEI, 3); O.tapa(XY(Q), null, ZF, M.est, 3, caja(XY(Q)), BLP); pisos('S', 33.4, 46.8, 21, 1414.2, 4, 2.95, 0);
    const a = xy(62.2, 27.7), b = xy(33, 38.6), l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = (s, z) => [a[0] + t[0] * s + t[1] * .05, a[1] + t[1] * s - t[0] * .05, z]; D.quad(q(15, 1415), q(21, 1415), q(21, 1425.4), q(15, 1425.4), A.uv('esc')); }

  /* 4. la torre de ladrillo de la calle 13 */
  caj(Be, 47.3, 61.8, -6.6, 24.6, ZB, 1414.1, BEI, 0); caj(Bl, 46.9, 62.2, -8.3, 24.8, 1414.1, ZE, LAD, 2, 2); cubre(R4(46.9, -8.3, 62.2, 24.8), ZE + .5, LAD, M.lad); muros(Bl, R4(46.9, -8.3, 62.2, 24.8), ZE, ZE + .5, LAD, 2);
  caj(Bk, 46.6, 51.4, -9.1, -8.3, 1417.1, 1425.9, NEG, 2); pisos('S', 51.4, 54.9, -8.3, 1416.3, 4, 2.65, 1); pon('pv1', 'S', 49, -8.3, 1416, 4.6, 1.05); caj(Bk, 47, 55, -8.9, -8.3, 1426.95, 1427.05, ALU, 2);
  pon('palma', 'S', 58.6, -8.3, 1423.6, 2); pon('udl', 'S', 58.8, -8.3, 1419.6, 2.8); pon('derma', 'S', 58.9, -8.3, 1419.2, 2.9); pon('andi', 'S', 59.2, -8.3, 1416.9, 3.3); pon('colm', 'S', 51.2, -8.3, 1414.65, 4.6);
  { const f = zs(54, -8) + .7; pon('v13', 'S', 51.6, -6.6, f, 6.8, 1414 - f); pon('v13', 'S', 59.4, -6.6, f + .2, 2, 2); caj(Bl, 46.9, 62.2, -9.2, -8.9, f - 2.4, f, LAD, 1, 2); caj(Be, 46.9, 62.2, -8.9, -6.6, f - 2.4, f - .1, GRC, 1); Bg.quad(P3(FU, 47, -9, f), P3(FU, 56, -9, f), P3(FU, 56, -9, f + .8), P3(FU, 47, -9, f + .8)); }
  /* calle 13: vidrieras altas con parasoles, el pórtico crema con su persiana y las vitrinas del zócalo */
  pisos('E', 1.6, 19.6, 62.2, 1421.2, 2, 2.95, 1); pisos('E', 1.6, 6.2, 62.2, 1415.3, 2, 2.95, 0); pisos('E', 16.2, 19.6, 62.2, 1415.3, 2, 2.95, 0); caj(Be, 62.2, 62.9, 5.8, 6.5, 1412.9, 1421.1, BEI, 2); caj(Be, 62.2, 62.9, 15.7, 16.4, 1412.9, 1421.1, BEI, 2); caj(Be, 62.2, 62.9, 5.8, 16.4, 1420.5, 1421.1, BEI, 2); pon('per', 'E', 11.1, 62.45, 1414.9, 9.2, 5.6);
  for (const [v, k] of [[-3.6, 'v13'], [1.4, 'v13'], [6.4, 'v13'], [11.2, 'v13'], [16, 'v13'], [21, 'v13']]) pon(k, 'E', v, 61.8, 1412.2, 3.8, 1.8); for (const [v, k] of [[8.4, 'v13'], [13, 'orto'], [18, 'orto']]) pon(k, 'E', v, 61.8, Math.min(1409.5, 1411.9 - 2.4), 3.9, 2.4);
  pisos('O', -7, 19.5, 46.9, 1416.4, 4, 2.65, 1); caj(Bk, 50, 54, 4, 9, ZE + .05, ZE + 1.7, GRC, 1); caj(Bk, 55, 58, 13, 16, ZE + .05, ZE + 1.4, GRC, 1); caj(Bk, 12, 15, 26, 30, ZW, ZW + 1.5, GRC, 1); caj(Bk, 22, 27, 28, 32, ZW, ZW + 1.8, GRC, 1);

  /* 5. la plazoleta: la pérgola escalonada, sus vigas y columnas; el entrepiso con baranda, los locales, la rampa entre jardineras y las mesas */
  { const T = [[16, 23.8, 0, 20.6, ALU], [23.8, 32, -6.4, 20.6, C('#aeb6b8')], [32, 46.9, -8.4, 20.6, C('#3c444a')]];
    for (const [u0, u1, v0, v1, col] of T) { caj(Bk, u0, u1, v0, v1, ZG, ZG + .12, col, 2); caj(Bk, u0, u1, v0, v0 + .22, ZG - .5, ZG + .2, NEG, 2); for (let u = u0; u <= u1 - .1; u += (u1 - u0) / Math.round((u1 - u0) / 2)) caj(Bk, u, u + .12, v0, v1, ZG - .38, ZG, NEG, 2); for (const v of [4, 12]) caj(Bk, u0, u1, v, v + .2, ZG - .55, ZG - .1, NEG, 2); }
    for (const [u, v] of [[24.2, -5.8], [31.6, -7.4], [32.3, -7.4], [39.2, -7.6], [46.2, -7.6], [24.2, 4], [32.2, 4], [39.4, 4], [32.2, 12], [39.4, 12]]) { const g = zs(u, v); caj(Bk, u - .14, u + .14, v - .14, v + .14, g - .5, ZG, NEG, 0); }
    { const Bz = O.buf(O.M.luz, false); for (const v of [4, 12]) for (const u of [18.6, 26.6, 33.6, 38, 42.4]) caj(Bz, u, u + 1.6, v + .04, v + .16, ZG - .6, ZG - .56, undefined, 2); }
    caj(Be, 24, 46.9, 14, 21, 1413.05, 1413.35, BLP, 2); caj(Be, 15.5, 46.9, 20.4, 21, ZB, ZG, BEI, 0); Bg.quad(P3(FU, 24, 14.05, 1413.35), P3(FU, 46.9, 14.05, 1413.35), P3(FU, 46.9, 14.05, 1414.4), P3(FU, 24, 14.05, 1414.4)); caj(Bk, 24, 46.9, 14.02, 14.08, 1414.4, 1414.46, ALU, 2);
    caj(Be, 24, 46.9, 17, 20.4, ZB, 1413.05, BEI, 0); ['l0', 'l1', 'l2'].forEach((k, i) => pon(k, 'S', 28 + i * 7.3, 17, ZP + .05, 6.6, 3)); ['l3', 'l1', 'l0'].forEach((k, i) => pon(k, 'S', 28 + i * 7.3, 20.4, 1413.4, 6.6, 2.1));
    caj(Bl, 15.7, 19.4, -1.4, 9.5, ZB, zs(17.5, 0) + .75, LAD, 0, 2); caj(Be, 15.95, 19.15, -1.15, 9.3, ZB, zs(17.5, 0) + .6, C('#4c6a35'), 1); caj(Bl, 23.4, 23.8, 0, 14, ZB, ZP + 1, LAD, 1, 2);
    { const z0 = zs(21, -1) + .15, q = (u, v, z) => P3(FU, u, v, z); Be.quad(q(19.4, -1.4, z0), q(23.4, -1.4, z0), q(23.4, 14, 1413.35), q(19.4, 14, 1413.35), [0, 0, 1.3, 0, 1.3, 5, 0, 5], GRC); caj(Be, 16, 24, 14, 20.4, 1413.05, 1413.35, BLP, 2); for (const u of [19.45, 23.35]) Bk.quad(q(u, -1.4, z0 + .85), q(u, 14, 1414.2), q(u, 14, 1414.28), q(u, -1.4, z0 + .93), null, ALU); }
    for (const [u, v] of [[27, 0], [30, 2.4], [34.6, .5], [37.4, 3], [41.4, 1], [44, 4], [27.4, 7], [35, 8], [42, 9]]) { const p = xy(u, v), g = Math.max(ZP, suelo(p[0], p[1]) + .12); cyl(O.parts, p, g, .04, .04, .72, O.M.poste, 5, false); cyl(O.parts, p, g + .72, .42, .42, .04, O.M.madera, 10, false); for (const s of [-1, 1]) caj(Bk, u + s * .75 - .2, u + s * .75 + .2, v - .2, v + .2, g, g + .45, OSC, 1); }
    { const g = Math.max(ZP, zs(36, -4)); caj(Bk, 34.4, 37.6, -5.4, -3.4, g, g + 1.05, C('#d99ab0'), 1); caj(Bk, 34.2, 37.8, -5.6, -3.2, g + 2.45, g + 2.6, C('#f0d8de'), 2); for (const [u, v] of [[34.5, -5.3], [37.5, -5.3], [34.5, -3.5], [37.5, -3.5]]) caj(Bk, u - .04, u + .04, v - .04, v + .04, g, g + 2.5, BLA, 0); }
    caj(Bl, 41.9, 45.7, -10, -8.7, zs(44, -9.5) - .5, zs(44, -9.5) + .7, LAD, 1, 2); }

  /* 6. el suelo: adoquín alrededor, el paso a rayas del parqueadero, el poste alto de la eme y el tótem rosado */
  O.losa(XY(ANDEN), null, .16, M.ado, 1.6, null, 3);
  for (let k = 0; k < 2; k++) { const a = 6.2 + k * 5.6, q = (u, v) => P3(FU, u, v, zs(u, v) + .2); D.quad(q(a, -4.4), q(a + 5.6, -4.4), q(a + 5.6, -1.7), q(a, -1.7), A.uv('raya')); }
  { const u = 17.2, v = -2.6, g = zs(u, v); caj(Bk, u - .14, u + .14, v - .14, v + .14, g - .5, 1421.2, NEG, 1); caj(Bk, u - .22, u + .22, v - 1.45, v + 1.45, 1420, 1421.4, ROJ, 2); pon('caja', 'O', v, u - .22, 1420.03, 2.85, 1.34); pon('caja', 'E', v, u + .22, 1420.03, 2.85, 1.34); for (const s of ['O', 'E']) pon('eme', s, v, s === 'O' ? u - .1 : u + .1, 1421.4, 2.5); caj(Bk, u - 1.5, u - .5, v - .1, v + .1, 1412.2, 1417.4, C('#d9a59a'), 2); pon('tott', 'S', u - 1, v - .1, 1412.2, 1); pon('tott', 'N', u - 1, v + .1, 1412.2, 1); }
  for (const u of [11, 13.4]) { const g = zs(u, .6); caj(Bk, u - .3, u + .3, .5, .75, g - .2, g + 2.4, NEG, 1); }
  for (const p of [[-5, 6], [-4.4, 32.4], [30, -11], [55, -14]]) O.farola(xy(p[0], p[1]), 6);
  const g = O.fin(); G.scene.add(g); CRIO.group = g; CRIO.tri = O.tri; CRIO.pt = xy;
}
