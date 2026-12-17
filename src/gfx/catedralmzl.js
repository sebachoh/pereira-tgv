/* Catedral Basílica Metropolitana de Nuestra Señora del Rosario (Manizales) y la Plaza de Bolívar que tiene delante.
   El mapa traía el templo como un bloque de apartamentos de 33 m y la plaza como una loma pelada con dos pedestales.
   · Planta: la de OpenStreetMap (contorno y «partes de edificio»): cruz de naves altas con el ábside poligonal al sur
     (carrera 23), los cuatro cuerpos bajos de las esquinas con su torre cada uno y la torre central sobre el crucero. Mide
     60 × 43 m y está girada 2,8° respecto al norte; el frente da al norte, a la plaza.
   · Alturas: medidas en Street View (2019-2025) desde el extremo norte de la plaza, con la cámara calibrada contra el ancho
     de la fachada: cruz de la aguja central a ~105 m sobre el piso del templo (las fuentes publican 106 m «desde el piso
     hasta la cruz»; otras, 113-119 m, parecen contar desde la calle baja), arranque de esa aguja a ~48 m, galería del
     Corredor Polaco con su franja roja y blanca a ~88 m, torres laterales a ~52 m con su santo (se publican 62 m, que es
     lo que da contar desde la carrera 21, unos once metros más abajo), cumbrera a ~35 m, aleros a ~27 m, galerías de arquillos
     de los cuerpos bajos entre 10,7 y 16,7 m, rosetón del frente de 9 m con el centro a ~19 m.
   · Lo que se ve en la calle: hormigón a la vista, claro en los muros y ennegrecido en las agujas; frente con portada
     ojival, galería de lancetas, rosetón en arco apuntado, hastial de aletas y machones con pináculo; brazos del crucero
     con pórtico de tres ojivas, ventanal de tres rosas en arco de medio punto y hastial de arquillos; ábside de tres
     caras con su portón de madera claveteado; reloj solo en la torre nororiental; atrio en terraza con balaustrada, seis
     esculturas y dos tramos de gradas paralelos a la fachada; palmas de cera a los costados.
   · La plaza baja unos siete metros de la carrera 22 a la 21: terraza alta de adoquín, gradería central entre los dos murales
     cerámicos, piso inclinado de franjas y el Bolívar Cóndor sobre su pilón, delante del mural occidental.
   · Los vecinos: el mapa se queda sin edificios justo al occidente y al norte de la plaza, así que aquí van, con la huella de
     OpenStreetMap y fachadas genéricas, el costado occidental, la manzana del noroccidente, la Licorera y la Gobernación.
   Estimado: el despiece de vanos y tracerías, el fondo de galerías y pórticos, la forma del cimborrio bajo la aguja (desde
     la plaza lo tapa el hastial), las cubiertas (la foto aérea de la zona es vieja y oblicua), el dibujo de los murales
     y de las esculturas (son figuras sencillas, no copias), la posición del pilón (a ±5 m) y el perfil de la plaza, que se
     dedujo de las fotos: el relieve de 30 m del mapa no distingue la gradería.
   El templo se modela entero. Tras el sismo del 10 de agosto de 2026 la torre nororiental quedó inclinada sobre la nave
   y está apuntalada mientras se desmonta; aquí figura como estaba antes y como se piensa reconstruir. */
import * as THREE from 'three';
import { clamp } from '../util.js';
import { W, M } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { PROPS } from './props.js';
import { tex } from './landmarks.js';
import { cyl, box } from './victoria.js';
import { Obra, Mascara, dentro } from './bloques.js';
import { arbol } from './arboles.js';
import { Luces } from './matecanaeje.js';

export const CMZ = { ready: false, tri: 0, ocultos: 0 };

/* ───────── marco: u hacia el oriente por la fachada, v hacia el norte por el eje de la nave, desde el centro del crucero ───────── */
const C0 = [22546.4, 31503.3], AX = [.99877, .04955], AY = [-.04955, .99877], ZF = 2135.5;   /* ZF: piso del templo */
const xy = (u, v) => [C0[0] + AX[0] * u + AY[0] * v, C0[1] + AX[1] * u + AY[1] * v];
const aUV = (x, y) => [(x - C0[0]) * AX[0] + (y - C0[1]) * AX[1], (x - C0[0]) * AY[0] + (y - C0[1]) * AY[1]];
const P3 = (u, v, h) => { const p = xy(u, v); return [p[0], p[1], ZF + h]; };
const PI2 = Math.PI * 2, R8 = a => a / Math.cos(Math.PI / 8);
const rnd = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const tabla = T => v => { if (v <= T[0][0]) return T[0][1]; for (let k = 1; k < T.length; k++) if (v <= T[k][0]) return T[k - 1][1] + (T[k][1] - T[k - 1][1]) * (v - T[k - 1][0]) / (T[k][0] - T[k - 1][0]); return T[T.length - 1][1]; };

/* medidas del templo (m; las alturas, sobre su piso) */
const HN = 8.8, HT = 11.75, UT = 21.7, VN = 29.2, VB = 28.6, VS = 29.2, VA = -27.6, RET = .6, HE = 26.9, HR = 34.7, HL = 10.7, HB = 16.7;

/* ───────── el suelo: calles en rampa del sur (carrera 23) al norte (carrera 21) y la plaza hundida entre sus gradas ───────── */
const sCalle = tabla([[-40, .5], [-31.5, -.1], [0, -1.4], [34.6, -4.3], [46.5, -4.6], [107.5, -11.3], [116, -11.6], [186, -12.3]]);
const sPlaza = tabla([[46.5, -4.6], [58, -5.3], [70, -9.4], [107.5, -11.3]]);
const UW = -31, UE = 29.5, BANCA = 6.05, V0P = 46.5, V1P = 107.5, VG0 = 58, VG1 = 70;   /* bordes de la plaza, ancho de sus gradas laterales y gradería */
const enPlaza = (u, v) => (v <= V0P || v >= V1P ? 0 : clamp(Math.min(u - UW, UE - u) / BANCA, 0, 1));
const cota = (u, v) => { const s = sCalle(v), w = enPlaza(u, v); return w ? s + (sPlaza(v) - s) * w : s; };

export function padCatedralMzl() {
  const B = 14, RR = [[-41, -40, 39.5, 116], [-112, 38, 39.5, 186]];   /* templo y plaza · manzanas del occidente y del norte de la plaza */
  const f = hondo => (x, y, z) => { const q = aUV(x, y), u = q[0], v = q[1]; let d = 1e9, cu = u, cv = v; for (const r of RR) { const e = Math.max(r[0] - u, u - r[2], r[1] - v, v - r[3], 0); if (e < d) { d = e; cu = clamp(u, r[0], r[2]); cv = clamp(v, r[1], r[3]); } } if (d >= B) return z;
    let h = ZF + cota(cu, cv);
    /* bajo la gradería y el piso de la plaza el relieve se hunde: la malla de 6 m no sigue sus quiebros y asomaría */
    if (hondo) h -= 1.2 * clamp((v - VG0) / 3, 0, 1) * clamp((106 - v) / 6, 0, 1) * clamp((u - UW - BANCA) / 6, 0, 1) * clamp((UE - BANCA - u) / 6, 0, 1);
    const t = 1 - d / B; return z + (h - z) * t * t * (3 - 2 * t); };
  const E = [xy(-112 - B, -40 - B), xy(39.5 + B, -40 - B), xy(39.5 + B, 186 + B), xy(-112 - B, 186 + B)];
  (W.pads = W.pads || []).push({ x0: Math.min(...E.map(p => p[0])), y0: Math.min(...E.map(p => p[1])), x1: Math.max(...E.map(p => p[0])), y1: Math.max(...E.map(p => p[1])), top: f(false), cut: f(true), calles: true });
  CMZ.pad = true;
}

export function prepCatedralMzl() {
  if (!W.cellPT || !W.bHide || !CMZ.pad) return; let nh = 0;
  const Q = [[-22.5, -32], [22.5, -32], [22.5, 35.5], [-22.5, 35.5]].map(p => xy(p[0], p[1]));
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (Math.abs(x - C0[0]) < 70 && Math.abs(y - C0[1]) < 70 && dentro(x, y, Q)) { W.bHide[b] = 1; nh++; } }
  /* ni árboles del mapa ni monte en el atrio y la plaza; el pedestal genérico del Bolívar Cóndor sobra: aquí va con su pilón */
  const L = [[-33.5, -33], [32, -33], [32, 107.5], [-33.5, 107.5]].map(p => xy(p[0], p[1])), L2 = [[-110, 41], [39, 41], [39, 184], [-110, 184]].map(p => xy(p[0], p[1])), LL = L.concat(L2), m = new Mascara(Math.min(...LL.map(p => p[0])) - 2, Math.min(...LL.map(p => p[1])) - 2, Math.max(...LL.map(p => p[0])) + 2, Math.max(...LL.map(p => p[1])) + 2, 2); m.poli(L, 0); m.poli(L2, 0); m.aplica();
  if (M.mon) M.mon = M.mon.filter(e => !/Bol[ií]var C[oó]ndor/.test(e[0]));
  CMZ.ocultos = nh; CMZ.ready = true;
}

/* ───────── pincel ───────── */
const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/* paleta: de día, el color tal cual; en el mapa de luz, la piedra en la penumbra cálida de los reflectores y el vidrio encendido */
const paleta = emi => ({ emi, p: h => (emi ? hex(parseInt(h.slice(1, 3), 16) * .4, parseInt(h.slice(3, 5), 16) * .37, parseInt(h.slice(5, 7), 16) * .31) : h), v: (dia, noche) => (emi ? noche : dia) });
const CLARO = '#e9dfc6', PIEDRA = '#d6c9ab', FONDO = '#bcb196';
const piedra = (c, t, R, x, y, w, h, tono) => { c.fillStyle = t.p(tono || PIEDRA); c.fillRect(x, y, w, h); c.fillStyle = 'rgba(40,34,24,.07)'; for (let yy = y + 9; yy < y + h; yy += 18) c.fillRect(x, yy, w, 1.5);
  for (let k = 0; k < w * h / 2600; k++) { c.fillStyle = R() < .5 ? 'rgba(50,44,32,.06)' : 'rgba(30,28,22,.05)'; c.fillRect(x + R() * w, y + R() * h, 3 + R() * 9, 8 + R() * 30); } };
const ojiva = (c, cx, yb, w, h, k) => { const ys = yb - h * (k === undefined ? .6 : k), yt = yb - h; c.beginPath(); c.moveTo(cx - w / 2, yb); c.lineTo(cx - w / 2, ys); c.quadraticCurveTo(cx - w / 2, yt + (ys - yt) * .3, cx, yt); c.quadraticCurveTo(cx + w / 2, yt + (ys - yt) * .3, cx + w / 2, ys); c.lineTo(cx + w / 2, yb); c.closePath(); };
/* vitral: oscuro de día, con sus colores apagados; encendido desde dentro de noche */
const vidrio = (c, t, R, traza, bb) => { c.save(); traza(); c.clip(); c.fillStyle = t.v('#232b35', '#ffc56a'); c.fillRect(bb[0], bb[1], bb[2], bb[3]);
  const D = ['#34507c', '#6a2f3a', '#356048', '#7a6a30', '#2c3440'], N = ['#3f82ff', '#ff4b3c', '#35c873', '#ffd83e', '#fff3d6'], n = Math.max(6, bb[2] * bb[3] / 60), q = Math.max(2.5, Math.sqrt(bb[2] * bb[3]) / 9);
  for (let k = 0; k < n; k++) { const i = (R() * 5) | 0; c.globalAlpha = t.emi ? .8 : .75; c.fillStyle = t.emi ? N[i] : D[i]; c.fillRect(bb[0] + R() * bb[2], bb[1] + R() * bb[3], q * (.6 + R()), q * (.6 + R())); } c.globalAlpha = 1; c.restore(); };
const lanceta = (c, t, R, cx, yb, w, h, marco) => { if (marco) { ojiva(c, cx, yb, w + marco * 2, h + marco); c.fillStyle = t.p(CLARO); c.fill(); } vidrio(c, t, R, () => ojiva(c, cx, yb, w, h), [cx - w / 2, yb - h, w, h]); };
const roseta = (c, t, R, cx, cy, r, n) => { c.fillStyle = t.p(CLARO); c.beginPath(); c.arc(cx, cy, r * 1.09, 0, 7); c.fill(); vidrio(c, t, R, () => { c.beginPath(); c.arc(cx, cy, r, 0, 7); }, [cx - r, cy - r, 2 * r, 2 * r]);
  c.strokeStyle = t.p('#d9d2c0'); c.lineWidth = Math.max(1.5, r * .05);
  for (let k = 0; k < n; k++) { const a = k / n * PI2, b = a + Math.PI / n; c.beginPath(); c.moveTo(cx + Math.cos(a) * r * .22, cy + Math.sin(a) * r * .22); c.lineTo(cx + Math.cos(a) * r * .66, cy + Math.sin(a) * r * .66); c.stroke(); c.beginPath(); c.arc(cx + Math.cos(b) * r * .82, cy + Math.sin(b) * r * .82, r * .17, 0, 7); c.stroke(); }
  c.beginPath(); c.arc(cx, cy, r * .22, 0, 7); c.stroke(); c.beginPath(); c.arc(cx, cy, r * .66, 0, 7); c.stroke(); };
const hueco = (c, traza) => { c.save(); c.globalCompositeOperation = 'destination-out'; traza(); c.fillStyle = '#000'; c.fill(); c.restore(); };
const celosia = (c, t, x, y, w, h) => { c.fillStyle = t.p('#8f8a7e'); for (let yy = y + 4; yy < y + h; yy += 7) c.fillRect(x, yy, w, 2); };

/* lámina con todas las calcas (color y luz); devuelve la caja de cada una en coordenadas de textura */
class Lamina {
  constructor(n) { this.n = n; const mk = s => { const cv = document.createElement('canvas'); cv.width = cv.height = s; return cv; }; this.cv = mk(n); this.ce = mk(n / 2); this.c = this.cv.getContext('2d'); this.e = this.ce.getContext('2d'); this.e.fillStyle = '#000'; this.e.fillRect(0, 0, n / 2, n / 2); this.x = 0; this.y = 0; this.alto = 0; this.R = {}; }
  pon(nombre, w, h, pinta) {
    if (this.x + w + 4 > this.n) { this.x = 0; this.y += this.alto + 4; this.alto = 0; } const x = this.x + 2, y = this.y + 2; this.x += w + 4; this.alto = Math.max(this.alto, h);
    for (const [c, k, emi] of [[this.c, 1, false], [this.e, .5, true]]) { c.save(); c.scale(k, k); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); pinta(c, w, h, paleta(emi)); c.restore(); }
    this.R[nombre] = [(x + .5) / this.n, 1 - (y + h - .5) / this.n, (x + w - .5) / this.n, 1 - (y + .5) / this.n];
  }
  fin() { const mk = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }; this.tex = mk(this.cv); this.emi = mk(this.ce); return this; }
}

function calcas() {
  const A = new Lamina(2048);
  /* frente: galería de lancetas y rosetón en arco apuntado (12,4 × 17,3 m, de 9,6 a 26,9) */
  A.pon('rosaN', 384, 536, (c, w, h, t) => { const R = rnd(11), s = w / 12.4, Y = m => h - m * s, cx = w / 2; piedra(c, t, R, 0, 0, w, h);
    c.fillStyle = t.p(FONDO); c.fillRect(s * .5, Y(4.9), w - s, Y(.8) - Y(4.9)); for (let k = 0; k < 7; k++) lanceta(c, t, R, s * (1.45 + k * 1.583), Y(1.05), s * 1.0, s * 3.55, 3);
    c.fillStyle = t.p(CLARO); c.fillRect(0, Y(.8), w, s * .32); c.fillRect(0, Y(5.3), w, s * .32); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, Y(.48), w, 3); c.fillRect(0, Y(4.98), w, 3);
    ojiva(c, cx, Y(5.3), s * 11.5, s * 10.4, .4); c.fillStyle = t.p(CLARO); c.fill(); ojiva(c, cx, Y(5.3), s * 10.7, s * 9.95, .4); c.fillStyle = t.p(FONDO); c.fill();
    roseta(c, t, R, cx, Y(10.1), s * 4.45, 12);
    c.fillStyle = t.p(CLARO); c.fillRect(0, 0, w, s * .45); for (let k = 0; k < 16; k++) { ojiva(c, s * (.4 + k * .775), Y(16.05), s * .45, s * .7); c.fillStyle = t.v('#4d483f', '#000000'); c.fill(); } });
  /* brazos del crucero: ventanal de tres rosas en arco de medio punto (18,1 × 16,2 m, de 10,7 a 26,9) */
  A.pon('rosaEO', 512, 460, (c, w, h, t) => { const R = rnd(12), s = w / 18.1, Y = m => h - m * s, cx = w / 2, ra = s * 8.35; piedra(c, t, R, 0, 0, w, h);
    c.fillStyle = t.p(CLARO); c.fillRect(0, Y(.95), w, s * .95); c.fillStyle = t.v('#544f45', '#000000'); for (let k = 0; k < 30; k++) { c.beginPath(); c.arc(s * (.45 + k * .593), Y(.45), s * .17, 0, 7); c.fill(); } c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, Y(0) - 3, w, 3);
    const arco = r => { c.beginPath(); c.moveTo(cx - r, Y(1.15)); c.lineTo(cx - r, Y(7.3)); c.arc(cx, Y(7.3), r, Math.PI, 0); c.lineTo(cx + r, Y(1.15)); c.closePath(); };
    arco(ra); c.fillStyle = t.p(CLARO); c.fill(); arco(ra - s * .45); c.fillStyle = t.p(FONDO); c.fill();
    roseta(c, t, R, cx, Y(11.4), s * 3.05, 10); roseta(c, t, R, cx - s * 4.0, Y(5.3), s * 3.45, 10); roseta(c, t, R, cx + s * 4.0, Y(5.3), s * 3.45, 10);
    for (const [dx, m, r] of [[0, 7.0, .8], [-6.6, 10.0, .75], [6.6, 10.0, .75], [-3.9, 12.9, .6], [3.9, 12.9, .6], [0, 2.2, .7]]) roseta(c, t, R, cx + s * dx, Y(m), s * r, 5);
    c.fillStyle = t.p(CLARO); c.fillRect(0, 0, w, s * .42); for (let k = 0; k < 23; k++) { ojiva(c, s * (.52 + k * .775), Y(15.05), s * .45, s * .7); c.fillStyle = t.v('#4d483f', '#000000'); c.fill(); } });
  /* portada del frente (12,4 × 9,6 m) */
  A.pon('portalN', 384, 298, (c, w, h, t) => { const R = rnd(13), s = w / 12.4, Y = m => h - m * s, cx = w / 2; piedra(c, t, R, 0, 0, w, h);
    for (const [a, b, col] of [[7.2, 8.9, CLARO], [6.5, 8.45, FONDO], [5.8, 8.0, CLARO], [5.1, 7.55, '#9d9685']]) { ojiva(c, cx, Y(0), s * a, s * b, .5); c.fillStyle = t.p(col); c.fill(); }
    c.fillStyle = t.p('#5b4832'); c.fillRect(cx - s * 2.3, Y(4.7), s * 4.6, s * 4.7); c.strokeStyle = t.p('#8a7450'); c.lineWidth = 2; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) c.strokeRect(cx - s * 2.2 + i * s * 1.12, Y(4.55) + j * s * 1.13, s * .98, s * 1.0); c.fillStyle = t.v('#1c1610', '#000000'); c.fillRect(cx - 1.5, Y(4.7), 3, s * 4.7);
    c.fillStyle = t.p(CLARO); c.fillRect(cx - s * 2.55, Y(4.95), s * 5.1, s * .28); roseta(c, t, R, cx, Y(6.05), s * .95, 6);
    for (const d of [-5.05, 5.05]) { ojiva(c, cx + s * d, Y(1.3), s * 1.15, s * 3.6); c.fillStyle = t.p(CLARO); c.fill(); ojiva(c, cx + s * d, Y(1.4), s * .8, s * 3.25); c.fillStyle = t.p('#a39c8a'); c.fill(); }
    c.fillStyle = t.p(CLARO); c.fillRect(0, 0, w, s * .4); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, s * .4, w, 3); c.fillStyle = t.p('#bdb6a4'); c.fillRect(0, Y(.5), w, s * .5); });
  /* pórtico de los brazos: tres ojivas abiertas sobre columnas (recortada; 18,1 × 10,2 m) y su fondo en sombra */
  A.pon('arcoEO', 512, 288, (c, w, h, t) => { const R = rnd(14), s = w / 18.1, Y = m => h - m * s, cx = w / 2; piedra(c, t, R, 0, 0, w, h);
    for (const d of [-5.6, 0, 5.6]) { hueco(c, () => ojiva(c, cx + s * d, Y(0), s * 4.7, s * 8.8, .62)); c.strokeStyle = t.p(CLARO); c.lineWidth = 4; ojiva(c, cx + s * d, Y(0) + 6, s * 4.7, s * 8.8 + 6, .62); c.stroke(); }
    c.fillStyle = t.p(CLARO); for (const d of [-8.5, -2.8, 2.8, 8.5]) c.fillRect(cx + s * d - s * .5, Y(5.6), s * 1.0, s * .3); c.fillRect(0, 0, w, s * .5); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, s * .5, w, 3); });
  A.pon('fondoEO', 384, 216, (c, w, h, t) => { const R = rnd(15), s = w / 18.1, Y = m => h - m * s, cx = w / 2; piedra(c, t, R, 0, 0, w, h, '#a39d8d');
    for (const [d, a, b] of [[0, 3.0, 5.0], [-5.6, 2.2, 4.2], [5.6, 2.2, 4.2]]) { ojiva(c, cx + s * d, Y(0), s * (a + .5), s * (b + .3)); c.fillStyle = t.p('#beb8a8'); c.fill(); ojiva(c, cx + s * d, Y(0), s * a, s * b); c.fillStyle = t.p('#6a4831'); c.fill(); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(cx + s * d - 1, Y(b * .8), 2, s * b * .8); }
    roseta(c, t, R, cx, Y(7.3), s * 1.1, 6);
    if (t.emi) for (const d of [-2.8, 2.8]) { const g = c.createRadialGradient(cx + s * d, Y(6.2), 2, cx + s * d, Y(6.2), s * 5); g.addColorStop(0, 'rgba(255,196,120,.85)'); g.addColorStop(1, 'rgba(255,196,120,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } });
  /* hastiales: aletas del frente (17,6 × 7,8 m) y arquillos de los brazos (23,5 × 7,8 m) */
  A.pon('aletas', 512, 228, (c, w, h, t) => { const R = rnd(16), s = w / 17.6; piedra(c, t, R, 0, 0, w, h);
    for (let i = -7; i <= 7; i++) { const x = w / 2 + i * 1.1 * s, yT = h * Math.abs(x - w / 2) / (w / 2) + s * .95, yb = h - s * .55; if (yb - yT > s * .7) { ojiva(c, x, yb, s * .56, yb - yT, .82); c.fillStyle = t.v('#39362f', '#000000'); c.fill(); } }
    c.strokeStyle = t.p(CLARO); c.lineWidth = s * .55; c.beginPath(); c.moveTo(0, h); c.lineTo(w / 2, 0); c.lineTo(w, h); c.stroke(); c.fillStyle = t.p(CLARO); c.fillRect(0, h - s * .4, w, s * .4); });
  A.pon('friso', 512, 170, (c, w, h, t) => { const R = rnd(17), s = w / 23.5; piedra(c, t, R, 0, 0, w, h);
    for (let i = -10; i <= 10; i++) { const x = w / 2 + i * 1.07 * s, yR = h * Math.abs(x - w / 2) / (w / 2); c.fillStyle = t.v('#48443b', '#000000'); c.fillRect(x - s * .2, yR + s * .5, s * .4, s * 1.0); }
    roseta(c, t, R, w / 2, h - s * 2.3, s * .95, 6); c.strokeStyle = t.p(CLARO); c.lineWidth = s * .6; c.beginPath(); c.moveTo(0, h); c.lineTo(w / 2, 0); c.lineTo(w, h); c.stroke(); c.fillStyle = t.p(CLARO); c.fillRect(0, h - s * .4, w, s * .4); });
  /* murales cerámicos de la gradería (7,5 × 3,6 m): figuras sencillas, a la manera de los que hay */
  const mural = sem => (c, w, h, t) => { const R = rnd(sem), P = t.p, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, P('#c8743c')); g.addColorStop(1, P('#a8482a')); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = P('#e8dcc0'); c.fillRect(0, 0, w, 7); c.fillStyle = P('#5c2a1c'); c.fillRect(0, h - 12, w, 12);
    const COL = ['#f1ebdc', '#e9dcc0', '#f1ebdc', '#e3b53a', '#2a2622', '#f1ebdc', '#d9c9a0', '#7c2a20'], PIEL = ['#e8d8bc', '#c9a27e', '#f1ebdc'];
    c.fillStyle = P('#f2c84a'); c.beginPath(); c.arc(w * (.1 + R() * .1), h * .26, h * .13, 0, 7); c.fill();
    for (let k = 0; k < 11; k++) { const x = w * (.06 + k * .085 + R() * .02), s = h * (.5 + R() * .16), yb = h - 12, col = COL[(R() * COL.length) | 0], a1 = .78 + R() * .2, a2 = .5 + R() * .4, piel = PIEL[(R() * 3) | 0];
      if (k === (sem % 2 ? 2 : 4) || k === (sem % 2 ? 7 : 9)) { c.fillStyle = P('#f1ebdc'); c.beginPath(); c.ellipse(x, yb - s * .55, s * .42, s * .2, 0, 0, 7); c.fill(); c.fillRect(x - s * .34, yb - s * .5, s * .08, s * .5); c.fillRect(x + s * .26, yb - s * .5, s * .08, s * .5); c.beginPath(); c.moveTo(x + s * .3, yb - s * .62); c.lineTo(x + s * .52, yb - s * 1.02); c.lineTo(x + s * .66, yb - s * .92); c.lineTo(x + s * .44, yb - s * .5); c.fill(); continue; }
      c.fillStyle = P(col); c.beginPath(); c.moveTo(x - s * .16, yb); c.lineTo(x - s * .11, yb - s * .62); c.lineTo(x + s * .11, yb - s * .62); c.lineTo(x + s * .16, yb); c.fill();
      c.strokeStyle = P(col); c.lineWidth = s * .06; c.beginPath(); c.moveTo(x - s * .1, yb - s * .58); c.lineTo(x - s * .26, yb - s * a1); c.moveTo(x + s * .1, yb - s * .58); c.lineTo(x + s * .26, yb - s * a2); c.stroke();
      c.fillStyle = P(piel); c.beginPath(); c.arc(x, yb - s * .72, s * .09, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(40,20,12,.25)'; c.lineWidth = 1; for (let x = 0; x < w; x += 17) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 17) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } };
  A.pon('mural1', 512, 244, mural(31)); A.pon('mural2', 512, 244, mural(42));
  /* portón del ábside (5 × 8 m), claveteado */
  A.pon('puertaS', 128, 206, (c, w, h, t) => { const R = rnd(18), s = w / 5; piedra(c, t, R, 0, 0, w, h); ojiva(c, w / 2, h, s * 4.9, s * 7.95, .52); c.fillStyle = t.p(CLARO); c.fill(); ojiva(c, w / 2, h, s * 4.2, s * 7.45, .52); c.fillStyle = t.p('#7e5235'); c.fill();
    c.save(); ojiva(c, w / 2, h, s * 4.2, s * 7.45, .52); c.clip(); c.fillStyle = 'rgba(30,16,8,.28)'; for (let x = 8; x < w; x += 9) c.fillRect(x, 0, 1.5, h); for (const m of [.4, 2.5, 4.6, 6.0]) { c.fillStyle = 'rgba(30,16,8,.3)'; c.fillRect(0, h - s * m - 5, w, 5); c.fillStyle = t.p('#b89a6a'); for (let x = 6; x < w; x += 9) c.fillRect(x, h - s * m - 4, 2.5, 2.5); } c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(w / 2 - 1, 0, 2, h); c.restore(); });
  /* frente del atrio hacia la carrera 22 (4,6 × 4 m): arco rebajado con reja */
  A.pon('atrio', 128, 110, (c, w, h, t) => { const R = rnd(19), s = w / 4.6; piedra(c, t, R, 0, 0, w, h, '#b3ad9c'); c.beginPath(); c.moveTo(s * .7, h); c.lineTo(s * .7, h - s * 1.9); c.quadraticCurveTo(w / 2, h - s * 3.3, w - s * .7, h - s * 1.9); c.lineTo(w - s * .7, h); c.closePath(); c.fillStyle = t.v('#1b1d20', '#000000'); c.fill();
    c.save(); c.clip(); c.strokeStyle = t.p('#5b5d5e'); c.lineWidth = 1; for (let k = -12; k < 26; k++) { c.beginPath(); c.moveTo(k * 8, h); c.lineTo(k * 8 + h, 0); c.moveTo(k * 8, 0); c.lineTo(k * 8 + h, h); c.stroke(); } c.restore();
    c.fillStyle = t.p(CLARO); c.fillRect(0, 0, w, s * .3); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, s * .3, w, 2); c.fillStyle = t.p('#9a9484'); c.fillRect(0, h - s * .35, s * .7, s * .35); c.fillRect(w - s * .7, h - s * .35, s * .7, s * .35); });
  /* ── recortadas ── */
  /* ventana geminada de los cuerpos bajos (2,6 × 5,2 m) */
  A.pon('bifora', 96, 192, (c, w, h, t) => { const R = rnd(20), s = w / 2.6, cx = w / 2; ojiva(c, cx, h, s * 2.55, s * 5.15, .55); c.fillStyle = t.p(CLARO); c.fill(); ojiva(c, cx, h - s * .1, s * 2.15, s * 4.8, .55); c.fillStyle = t.p('#c3bcaa'); c.fill();
    lanceta(c, t, R, cx - s * .52, h - s * .3, s * .78, s * 2.9, 0); lanceta(c, t, R, cx + s * .52, h - s * .3, s * .78, s * 2.9, 0); roseta(c, t, R, cx, h - s * 3.75, s * .5, 3); });
  /* tramo de la galería de arquillos (1,6 × 5,4 m) y de balaustrada (1,6 × 1,1 m) */
  A.pon('logia', 64, 216, (c, w, h, t) => { const R = rnd(21), s = w / 1.6; piedra(c, t, R, 0, 0, w, h, CLARO); hueco(c, () => ojiva(c, w / 2, h - s * 1.0, w - 11, s * 4.05, .74));
    for (const x of [w * .3, w * .7]) hueco(c, () => { c.beginPath(); c.arc(x, h - s * .5, s * .2, 0, 7); }); c.fillStyle = t.p('#bfb8a6'); c.fillRect(0, h - s * 1.0, w, 3); c.fillRect(0, h - 4, w, 4); c.fillRect(0, h - s * 4.0, 6, 4); c.fillRect(w - 6, h - s * 4.0, 6, 4); });
  A.pon('baranda', 64, 44, (c, w, h, t) => { const R = rnd(22); piedra(c, t, R, 0, 0, w, h, CLARO); for (let k = 0; k < 4; k++) hueco(c, () => { c.beginPath(); c.rect(5 + k * 15, 9, 9, 26); }); c.fillStyle = t.p('#bfb8a6'); c.fillRect(0, 7, w, 2); });
  /* reloj de la torre nororiental (3,3 m) */
  A.pon('reloj', 128, 128, (c, w, h, t) => { c.fillStyle = t.p(CLARO); c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = t.p('#8d8676'); c.beginPath(); c.arc(64, 64, 55, 0, 7); c.fill(); c.fillStyle = t.v('#f2efe3', '#fff1c4'); c.beginPath(); c.arc(64, 64, 50, 0, 7); c.fill();
    c.strokeStyle = t.v('#1e1e1e', '#000000'); c.lineCap = 'butt'; for (let k = 0; k < 12; k++) { const a = k / 12 * PI2; c.lineWidth = k % 3 ? 3 : 5; c.beginPath(); c.moveTo(64 + Math.cos(a) * 37, 64 + Math.sin(a) * 37); c.lineTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); c.stroke(); }
    c.lineWidth = 5; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 - 20, 64 - 14); c.stroke(); c.lineWidth = 3.5; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + 30, 64 - 22); c.stroke(); c.fillStyle = t.v('#1e1e1e', '#000000'); c.beginPath(); c.arc(64, 64, 4, 0, 7); c.fill(); });
  /* vano de campanario con celosía (2,2 × 6,2 m), buhardilla de las agujas, ventanal alto de las naves y vanos menores */
  A.pon('lancetaT', 80, 224, (c, w, h, t) => { const s = w / 2.2, cx = w / 2; ojiva(c, cx, h, w - 2, h - 2, .7); c.fillStyle = t.p(CLARO); c.fill(); for (const d of [-.5, .5]) { ojiva(c, cx + s * d, h - s * .25, s * .78, h - s * .9, .8); c.fillStyle = t.v('#26282a', '#000000'); c.fill(); c.save(); c.clip(); celosia(c, t, 0, 0, w, h); c.restore(); } });
  A.pon('lucarna', 96, 288, (c, w, h, t) => { const R = rnd(23), s = w / 3.4; c.save(); c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * .38); c.lineTo(w / 2, 0); c.lineTo(w, h * .38); c.lineTo(w, h); c.closePath(); c.clip(); piedra(c, t, R, 0, 0, w, h);
    ojiva(c, w / 2, h - s * .5, s * 1.9, h * .68, .7); c.fillStyle = t.p(CLARO); c.fill(); ojiva(c, w / 2, h - s * .7, s * 1.4, h * .62, .7); c.fillStyle = t.v('#26282a', '#000000'); c.fill(); c.save(); c.clip(); celosia(c, t, 0, 0, w, h); c.restore();
    c.strokeStyle = t.p(CLARO); c.lineWidth = 5; c.beginPath(); c.moveTo(0, h * .38); c.lineTo(w / 2, 0); c.lineTo(w, h * .38); c.stroke(); c.restore(); });
  A.pon('clerestorio', 64, 192, (c, w, h, t) => { const R = rnd(24), s = w / 2, cx = w / 2; ojiva(c, cx, h, w - 2, h - 2, .62); c.fillStyle = t.p(CLARO); c.fill(); ojiva(c, cx, h - s * .12, w - 12, h - 14, .62); c.fillStyle = t.p('#c3bcaa'); c.fill(); lanceta(c, t, R, cx - s * .36, h - s * .3, s * .56, s * 3.7, 0); lanceta(c, t, R, cx + s * .36, h - s * .3, s * .56, s * 3.7, 0); roseta(c, t, R, cx, h - s * 4.55, s * .42, 4); });
  A.pon('ventA', 64, 112, (c, w, h, t) => { const arco = (m) => { c.beginPath(); c.moveTo(m, h); c.lineTo(m, w / 2); c.arc(w / 2, w / 2, w / 2 - m, Math.PI, 0); c.lineTo(w - m, h); c.closePath(); }; arco(1); c.fillStyle = t.p(CLARO); c.fill(); arco(7); c.fillStyle = t.v('#2a3038', '#ffcf7a'); c.fill(); c.save(); c.clip(); c.strokeStyle = t.p('#bdb6a4'); c.lineWidth = 1.5; for (let k = -10; k < 20; k++) { c.beginPath(); c.moveTo(k * 9, h); c.lineTo(k * 9 + h, 0); c.moveTo(k * 9, 0); c.lineTo(k * 9 + h, h); c.stroke(); } c.restore(); });
  A.pon('puertaL', 72, 104, (c, w, h, t) => { ojiva(c, w / 2, h, w - 2, h - 2, .6); c.fillStyle = t.p(CLARO); c.fill(); ojiva(c, w / 2, h, w - 16, h - 12, .6); c.fillStyle = t.p('#4a3524'); c.fill(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(w / 2 - 1, h * .25, 2, h); });
  /* frente de la Gobernación de Caldas hacia la plaza (34,3 × 11,8 m): siete calles, portal central y balcones (figurado) */
  A.pon('gob', 768, 264, (c, w, h, t) => { const R = rnd(25), s = w / 34.3, Y = m => h - m * s, bay = 4.9 * s; c.fillStyle = t.p('#ece3cb'); c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(70,60,40,.10)'; for (let m = .55; m < 5.3; m += .55) c.fillRect(0, Y(m), w, 1.5);
    for (let k = 0; k < 7; k++) { const cx = (k + .5) * bay, mid = k === 3, aw = (mid ? 3.0 : 1.8) * s, ah = (mid ? 4.7 : 3.4) * s, yb = Y(mid ? 0 : 1.0);
      const arco = (ww, hh, yy) => { c.beginPath(); c.moveTo(cx - ww / 2, yy); c.lineTo(cx - ww / 2, yy - hh + ww / 2); c.arc(cx, yy - hh + ww / 2, ww / 2, Math.PI, 0); c.lineTo(cx + ww / 2, yy); c.closePath(); };
      arco(aw + s * .5, ah + s * .25, yb); c.fillStyle = t.p('#f8f4e8'); c.fill(); arco(aw, ah, yb); c.fillStyle = mid ? t.p('#4a3624') : t.v('#2a3138', R() < .5 ? '#ffd08a' : '#000000'); c.fill();
      if (!mid) { c.save(); arco(aw, ah, yb); c.clip(); c.strokeStyle = t.p('#d8d2c2'); c.lineWidth = 1.5; for (let x = cx - aw / 2; x < cx + aw / 2; x += aw / 3) { c.beginPath(); c.moveTo(x, yb); c.lineTo(x, yb - ah); c.stroke(); } c.beginPath(); c.moveTo(cx - aw, yb - ah * .55); c.lineTo(cx + aw, yb - ah * .55); c.stroke(); c.restore(); }
      const ww = (mid ? 2.2 : 1.5) * s, wh = 3.2 * s, y2 = Y(6.45);
      c.fillStyle = t.p('#f8f4e8'); c.fillRect(cx - ww / 2 - s * .25, y2 - wh - s * .25, ww + s * .5, wh + s * .25); c.beginPath(); c.moveTo(cx - ww / 2 - s * .45, y2 - wh - s * .25); c.lineTo(cx, y2 - wh - s * (mid ? 1.05 : .85)); c.lineTo(cx + ww / 2 + s * .45, y2 - wh - s * .25); c.closePath(); c.fill();
      c.fillStyle = t.v('#2a3138', R() < .6 ? '#ffd08a' : '#000000'); c.fillRect(cx - ww / 2, y2 - wh, ww, wh); c.fillStyle = t.p('#d8d2c2'); c.fillRect(cx - 1, y2 - wh, 2, wh); c.fillRect(cx - ww / 2, y2 - wh * .7, ww, 2);
      c.fillStyle = t.p('#f8f4e8'); c.fillRect(cx - ww / 2 - s * .4, y2 - 2, ww + s * .8, s * .22); c.strokeStyle = t.p('#3a3a38'); c.lineWidth = 1; for (let x = cx - ww / 2 - s * .3; x <= cx + ww / 2 + s * .3; x += 4) { c.beginPath(); c.moveTo(x, y2); c.lineTo(x, y2 - s * .9); c.stroke(); } c.beginPath(); c.moveTo(cx - ww / 2 - s * .3, y2 - s * .9); c.lineTo(cx + ww / 2 + s * .3, y2 - s * .9); c.stroke(); }
    for (let k = 0; k <= 7; k++) { const x = clamp(k * bay, s * .35, w - s * .35); c.fillStyle = t.p('#f6f1e2'); c.fillRect(x - s * .35, Y(11), s * .7, s * 11); c.fillStyle = 'rgba(60,50,30,.14)'; c.fillRect(x + s * .35, Y(11), 2, s * 11); }
    c.fillStyle = t.p('#f8f4e8'); c.fillRect(0, Y(5.75), w, s * .4); c.fillRect(0, 0, w, s * .85); c.fillStyle = 'rgba(60,50,30,.22)'; c.fillRect(0, Y(5.35), w, 2); c.fillRect(0, s * .85, w, 3); c.fillStyle = t.p('#cfc7b2'); for (let x = 3; x < w; x += 9) c.fillRect(x, s * .5, 4, s * .25);
    c.fillStyle = t.p('#b9b09a'); c.fillRect(0, Y(.5), w, s * .5); });
  return A.fin();
}

/* texturas que se repiten */
const hormigon = (c, w, h) => { const R = rnd(7); c.fillStyle = '#d4c7a9'; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 900; k++) { c.fillStyle = R() < .5 ? 'rgba(70,62,48,.05)' : 'rgba(255,250,235,.05)'; c.fillRect(R() * w, R() * h, 2 + R() * 10, 2 + R() * 6); }
  for (let k = 0; k < 26; k++) { c.fillStyle = 'rgba(58,52,42,' + (.03 + R() * .05).toFixed(3) + ')'; const x = R() * w, a = 3 + R() * 14; c.fillRect(x, 0, a, h); if (x + a > w) c.fillRect(x - w, 0, a, h); }   /* chorreras */
  c.fillStyle = 'rgba(40,34,26,.10)'; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 1.5); c.fillStyle = 'rgba(40,34,26,.06)'; for (let x = 0; x < w; x += 128) c.fillRect(x, 0, 1.5, h); };   /* tablas del encofrado */
const teja = (c, w, h) => { const R = rnd(9), n = 8, a = w / n; c.fillStyle = '#85847d'; c.fillRect(0, 0, w, h);
  for (let j = n; j >= 0; j--) for (let i = -1; i <= n; i++) { const x = (i + (j % 2) * .5) * a, y = j * a; c.fillStyle = ['#8f8e86', '#7d7c75', '#96958c', '#84837b'][(R() * 4) | 0]; c.beginPath(); c.moveTo(x, y - a); c.lineTo(x + a, y - a); c.lineTo(x + a, y - a * .35); c.arc(x + a / 2, y - a * .35, a / 2, 0, Math.PI); c.closePath(); c.fill(); c.strokeStyle = 'rgba(30,30,28,.35)'; c.lineWidth = 1; c.stroke(); } };
const piso = (c, w, h) => { const R = rnd(21); c.fillStyle = '#96938b'; c.fillRect(0, 0, w, h); for (let k = 0; k < 260; k++) { c.fillStyle = R() < .5 ? 'rgba(60,58,52,.07)' : 'rgba(235,232,222,.07)'; c.fillRect(R() * w, R() * h, 2 + R() * 7, 2 + R() * 7); }
  c.fillStyle = '#a9664b'; c.fillRect(w * .39, 0, w * .22, h); c.fillStyle = 'rgba(70,30,18,.3)'; for (let y = 0; y < h; y += 8) c.fillRect(w * .39, y, w * .22, 1); for (let k = 0; k < 40; k++) { c.fillStyle = R() < .5 ? 'rgba(90,40,24,.18)' : 'rgba(240,170,130,.14)'; c.fillRect(w * .39 + R() * w * .2, R() * h, 3, 7); }
  c.fillStyle = 'rgba(50,48,44,.35)'; c.fillRect(0, 0, w, 1.5); c.fillRect(0, 0, 1, h); };
const ladrillo = (c, w, h) => { const R = rnd(22); c.fillStyle = '#75655c'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 2; i++) { c.fillStyle = ['#9a6a58', '#a27462', '#8f6253', '#a87a68', '#96705f'][(R() * 5) | 0]; c.fillRect((i + (j % 2) * .5) * 32 + 1, j * 8 + 1, 30, 6.4); } };
const loseta = (c, w, h) => { const R = rnd(23); c.fillStyle = '#9d988c'; c.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const g = (R() - .5) * 16; c.fillStyle = hex(160 + g, 155 + g, 143 + g); c.fillRect(i * 16 + .7, j * 16 + .7, 14.6, 14.6); } };

/* fachadas de los vecinos de la plaza: cuatro franjas de cuatro vanos (12,8 m de ancho): portal y piso de las casas republicanas, local y piso de los edificios modernos */
function fachadas() {
  const mk = emi => { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'), R = rnd(51), P = h => (emi ? '#070605' : h), V = (dia, p) => (emi ? (R() < p ? ['#ffcf7a', '#ffe2a8', '#f3c98a'][(R() * 3) | 0] : '#000000') : dia), Q = 128;
    c.fillStyle = P('#ece6d8'); c.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 4; k++) { const x = k * Q, cx = x + Q / 2; let y = 512;
      /* franja 0: portal con arco de medio punto entre pilares almohadillados (4,6 m) */
      c.fillStyle = P('#ded7c6'); c.fillRect(x, y - Q, Q, Q); c.fillStyle = emi ? '#000' : 'rgba(60,50,35,.13)'; for (let j = 10; j < Q; j += 14) c.fillRect(x, y - j, Q, 1.5);
      c.beginPath(); c.moveTo(cx - 42, y); c.lineTo(cx - 42, y - 62); c.arc(cx, y - 62, 42, Math.PI, 0); c.lineTo(cx + 42, y); c.closePath(); c.fillStyle = P('#f4efe2'); c.fill();
      c.beginPath(); c.moveTo(cx - 36, y); c.lineTo(cx - 36, y - 62); c.arc(cx, y - 62, 36, Math.PI, 0); c.lineTo(cx + 36, y); c.closePath(); c.fillStyle = emi ? (R() < .7 ? '#8a6230' : '#2a1c0c') : '#2b2a28'; c.fill();
      if (!emi) { c.fillStyle = '#4c4a45'; c.fillRect(cx - 30, y - 56, 60, 56); c.fillStyle = '#6f8492'; c.fillRect(cx - 26, y - 52, 24, 44); c.fillRect(cx + 2, y - 52, 24, 44); }
      c.fillStyle = P('#f4efe2'); c.fillRect(x, y - Q, Q, 7); c.fillStyle = emi ? '#000' : 'rgba(50,40,25,.25)'; c.fillRect(x, y - Q + 7, Q, 2);
      y -= Q;
      /* franja 1: piso con balcón (3,9 m) */
      c.fillStyle = P('#f6f1e4'); c.fillRect(cx - 27, y - 104, 54, 88); c.beginPath(); c.moveTo(cx - 32, y - 104); c.lineTo(cx, y - 116); c.lineTo(cx + 32, y - 104); c.closePath(); c.fill();
      c.fillStyle = V('#2c353d', .38); c.fillRect(cx - 21, y - 98, 42, 80); c.fillStyle = P('#e6e0d0'); c.fillRect(cx - 1.5, y - 98, 3, 80); c.fillRect(cx - 21, y - 74, 42, 2.5);
      c.fillStyle = P('#f6f1e4'); c.fillRect(cx - 34, y - 18, 68, 6); c.strokeStyle = P('#34332f'); c.lineWidth = 1.2; for (let i = -30; i <= 30; i += 5) { c.beginPath(); c.moveTo(cx + i, y - 18); c.lineTo(cx + i, y - 44); c.stroke(); } c.beginPath(); c.moveTo(cx - 31, y - 44); c.lineTo(cx + 31, y - 44); c.stroke();
      c.fillStyle = P('#f4efe2'); c.fillRect(x, y - 5, Q, 5); c.fillStyle = P('#f6f1e4'); c.fillRect(x, y - Q, 7, Q); c.fillRect(x + Q - 7, y - Q, 7, Q);
      y -= Q;
      /* franja 2: local con vitrina y alero (4,2 m) */
      c.fillStyle = P('#d9d5cc'); c.fillRect(x, y - Q, Q, Q); c.fillStyle = emi ? (R() < .8 ? '#9a8a5a' : '#30281a') : '#39424a'; c.fillRect(x + 8, y - 88, Q - 16, 84); if (!emi) { c.fillStyle = '#5d6d78'; c.fillRect(x + 12, y - 84, 50, 76); c.fillRect(x + 66, y - 84, 50, 76); }
      c.fillStyle = P(['#7a3b32', '#2f5a78', '#3d6b4a', '#8a6a2a'][k]); c.fillRect(x + 4, y - 104, Q - 8, 15); c.fillStyle = P('#efece4'); c.fillRect(x, y - Q, Q, 8);
      y -= Q;
      /* franja 3: piso de ventanas corridas (3,2 m) */
      c.fillStyle = P('#eeeae0'); c.fillRect(x, y - Q, Q, Q); c.fillStyle = V('#34414c', .42); c.fillRect(x + 10, y - 98, 50, 58); c.fillStyle = V('#34414c', .42); c.fillRect(x + 68, y - 98, 50, 58);
      c.fillStyle = P('#d4d0c6'); c.fillRect(x + 6, y - 102, Q - 12, 4); c.fillRect(x + 6, y - 40, Q - 12, 4); c.fillRect(x + 34, y - 98, 2, 58); c.fillRect(x + 92, y - 98, 2, 58); c.fillStyle = emi ? '#000' : 'rgba(50,48,44,.18)'; c.fillRect(x, y - 3, Q, 3); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  return { map: mk(false), emi: mk(true) };
}

/* ───────── construcción ───────── */
export function buildCatedralMzl() {
  if (!CMZ.ready) return;
  const O = new Obra('catedral-manizales'), A = calcas(), R = A.R;
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .92, metalness: 0 }, o)), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, suelo = o => std(Object.assign({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, o));
  const tCon = rep(tex(256, 256, hormigon)), luz = { emissive: 0xffffff, emissiveMap: A.emi, emissiveIntensity: 0, vertexColors: true, map: A.tex };
  const mCon = std({ map: tCon, vertexColors: true, emissive: 0xffe2b8, emissiveMap: tCon, emissiveIntensity: 0 }), mSeco = std({ map: tCon, vertexColors: true }), mTeja = std({ map: rep(tex(128, 128, teja)), roughness: .8 });
  const mCal = std(Object.assign({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }, luz)), mCalA = std(Object.assign({ alphaTest: .5, side: THREE.DoubleSide }, luz));
  const mLos = suelo({ map: rep(tex(64, 64, loseta)) }), mPis = suelo({ map: rep(tex(64, 128, piso)) }), mLad = suelo({ map: rep(tex(64, 64, ladrillo)) }), mVerde = std({ color: 0x7f9a8e, roughness: .55, metalness: .35 });
  mCon.userData.night = .2; mCal.userData.night = 1.6; mCalA.userData.night = 1.6; TRK.nightMats = (TRK.nightMats || []).concat([mCon, mCal, mCalA]);
  const B = O.buf(mCon), BS = O.buf(mSeco), BT = O.buf(mTeja), BC = O.buf(mCal, true, 1), BA = O.buf(mCalA, false, 1), BL = O.bs(mLos), BP = O.bs(mPis), BR = O.bs(mLad), BZ = O.buf(O.M.bronce);
  const BLA = [1, 1, 1], SOM = C('#bdb8ac'), HON = C('#77726a'), OSC = C('#9a958c'), NIV = C('#f4f1ea'), ROJO = C('#b3312a'), S = 4;

  /* cara plana de 3 o 4 puntos [u, v, h]; hint: hacia dónde mira; U: pares de textura por vértice (si no, hormigón por metros) */
  const cara = (buf, pts, hint, col, U, esc) => { const a = pts[0], b = pts[1], c = pts[2], n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    let Q = U; if (!Q) { const k = esc || S, l = Math.hypot(n[0], n[1], n[2]) || 1; if (Math.abs(n[2]) / l > .5) Q = pts.map(p => [p[0] / k, p[1] / k]); else { const m = Math.hypot(n[0], n[1]) || 1, tx = -n[1] / m, ty = n[0] / m; Q = pts.map(p => [(p[0] * tx + p[1] * ty) / k, p[2] / k]); } }
    let P = pts; if (n[0] * hint[0] + n[1] * hint[1] + n[2] * (hint[2] || 0) < 0) { P = pts.slice().reverse(); Q = Q.slice().reverse(); }
    const q = P.map(p => P3(p[0], p[1], p[2])), f = [].concat(...Q); if (q.length === 3) buf.tri(q[0], q[1], q[2], f, col); else buf.quad(q[0], q[1], q[2], q[3], f, col); };
  /* muro vertical de a a b entre dos alturas; Rc: caja de una calca (si no, hormigón). Quien lo mira tiene a su izquierda el extremo que toca */
  const muro = (buf, a, b, h0, h1, hint, col, Rc) => { if (hint[0] * (b[1] - a[1]) - hint[1] * (b[0] - a[0]) < 0) { const t = a; a = b; b = t; } const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    buf.quad(P3(a[0], a[1], h0), P3(b[0], b[1], h0), P3(b[0], b[1], h1), P3(a[0], a[1], h1), Rc ? [Rc[0], Rc[1], Rc[2], Rc[1], Rc[2], Rc[3], Rc[0], Rc[3]] : [0, h0 / S, l / S, h0 / S, l / S, h1 / S, 0, h1 / S], col); };
  const rc = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const prisma = (buf, P, h0, h1, col, tapa, fondo) => { let ar = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) ar += P[j][0] * P[i][1] - P[i][0] * P[j][1]; const s = ar > 0 ? 1 : -1;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; muro(buf, a, b, h0, h1, [(b[1] - a[1]) * s, -(b[0] - a[0]) * s], col); }
    const cap = (h, up) => { for (let i = 1; i < P.length - 1; i += 2) { const q = i + 2 < P.length ? [P[0], P[i], P[i + 1], P[i + 2]] : [P[0], P[i], P[i + 1]]; cara(buf, q.map(p => [p[0], p[1], h]), [0, 0, up], col); } }; if (tapa) cap(h1, 1); if (fondo) cap(h0, -1); };
  const caja = (buf, u0, v0, u1, v1, h0, h1, col, tapa, fondo) => prisma(buf, rc(u0, v0, u1, v1), h0, h1, col, tapa, fondo);
  const tronco = (buf, cu, cv, r0, r1, h0, h1, n, rot, col) => { for (let k = 0; k < n; k++) { const a0 = rot + k * PI2 / n, a1 = a0 + PI2 / n, am = (a0 + a1) / 2, p = (r, a, h) => [cu + r * Math.cos(a), cv + r * Math.sin(a), h], hint = [Math.cos(am), Math.sin(am), .2];
    if (r1 < .02) cara(buf, [p(r0, a0, h0), p(r0, a1, h0), [cu, cv, h1]], hint, col); else cara(buf, [p(r0, a0, h0), p(r0, a1, h0), p(r1, a1, h1), p(r1, a0, h1)], hint, col); } };
  const pinaculo = (buf, u, v, h0, lado, hc, hp, col) => { caja(buf, u - lado / 2, v - lado / 2, u + lado / 2, v + lado / 2, h0, h0 + hc, col); tronco(buf, u, v, lado * .8, 0, h0 + hc, h0 + hc + hp, 4, Math.PI / 4, col); };
  const estatua = (buf, u, v, h, alto, col) => { const k = alto / 2.2; tronco(buf, u, v, .4 * k, .27 * k, h, h + 1.5 * k, 6, 0, col); tronco(buf, u, v, .3 * k, .12 * k, h + 1.5 * k, h + 1.78 * k, 6, 0, col); tronco(buf, u, v, .17 * k, .15 * k, h + 1.78 * k, h + 2.1 * k, 6, .5, col); tronco(buf, u, v, .15 * k, 0, h + 2.1 * k, h + 2.2 * k, 6, .5, col); };
  const cruz = (buf, u, v, h, s, eu, col) => { caja(buf, u - .11 * s, v - .11 * s, u + .11 * s, v + .11 * s, h, h + 2.6 * s, col, true); if (eu) caja(buf, u - .75 * s, v - .1 * s, u + .75 * s, v + .1 * s, h + 1.7 * s, h + 1.92 * s, col, true, true); else caja(buf, u - .1 * s, v - .75 * s, u + .1 * s, v + .75 * s, h + 1.7 * s, h + 1.92 * s, col, true, true); };
  /* calca de ancho dado centrada a d metros del medio de la cara a-b, a 7 cm del muro; y tira de tramos iguales a lo largo de a-b */
  const calca = (buf, a, b, hint, d, ancho, h0, h1, Rc, col) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, m = [(a[0] + b[0]) / 2 + tx * d + hint[0] * .07, (a[1] + b[1]) / 2 + ty * d + hint[1] * .07];
    muro(buf, [m[0] - tx * ancho / 2, m[1] - ty * ancho / 2], [m[0] + tx * ancho / 2, m[1] + ty * ancho / 2], h0, h1, hint, col, Rc); };
  const tira = (buf, a, b, hint, h0, h1, Rc, paso) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / paso)); for (let k = 0; k < n; k++) muro(buf, [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], h0, h1, hint, null, Rc); };
  /* faldón de cubierta: alero e0-e1, cumbrera r1-r0; la teja corre a lo largo del alero */
  const faldon = (e0, e1, r1, r0) => { const d = [e1[0] - e0[0], e1[1] - e0[1], e1[2] - e0[2]], l = Math.hypot(d[0], d[1], d[2]), uvp = p => { const w = [p[0] - e0[0], p[1] - e0[1], p[2] - e0[2]], a = (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / l; return [a / 2.4, Math.hypot(w[0] - d[0] / l * a, w[1] - d[1] / l * a, w[2] - d[2] / l * a) / 2.4]; }, P = [e0, e1, r1, r0]; cara(BT, P, [0, 0, 1], null, P.map(uvp)); };
  /* piso en malla sobre una cota; ku, kv: metros por vuelta de textura */
  const losa = (buf, u0, u1, v0, v1, hf, ku, kv, du, dv) => { const nu = Math.max(1, Math.ceil((u1 - u0) / (du || 1e9) - 1e-6)), nv = Math.max(1, Math.ceil((v1 - v0) / (dv || 1e9) - 1e-6));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = u0 + (u1 - u0) * i / nu, b = u0 + (u1 - u0) * (i + 1) / nu, c = v0 + (v1 - v0) * j / nv, d = v0 + (v1 - v0) * (j + 1) / nv; buf.quad(P3(a, c, hf(a, c)), P3(b, c, hf(b, c)), P3(b, d, hf(b, d)), P3(a, d, hf(a, d)), [a / ku, c / kv, b / ku, c / kv, b / ku, d / kv, a / ku, d / kv]); } };
  /* gradas a lo largo de un eje, de (p0, h0) arriba a (p1, h1) abajo, entre t0 y t1 en el otro eje */
  const gradas = (buf, eje, p0, p1, t0, t1, h0, h1, n, K) => { const dp = (p1 - p0) / n, dh = (h1 - h0) / n, sg = Math.sign(dp), pt = (p, t, h) => (eje === 'u' ? [p, t, h] : [t, p, h]), hint = eje === 'u' ? [sg, 0, 0] : [0, sg, 0];
    for (let k = 0; k < n; k++) { const pa = p0 + dp * k, pb = pa + dp, ha = h0 + dh * k, hb = ha + dh; cara(buf, [pt(pa, t0, hb), pt(pa, t1, hb), pt(pa, t1, ha), pt(pa, t0, ha)], hint, null, null, K); cara(buf, [pt(pa, t0, hb), pt(pb, t0, hb), pt(pb, t1, hb), pt(pa, t1, hb)], [0, 0, 1], null, null, K); } };

  const GB = -5.6, vb = VN - RET, ub = UT - RET;   /* pie enterrado de los muros · plano del paño del frente · plano de los paños de los brazos */

  /* ═════ naves altas ═════ */
  /* frente norte: paño entre machones (portada, galería, rosetón) y hastial de aletas */
  muro(BC, [-6.2, vb], [6.2, vb], 0, 9.6, [0, 1], null, R.portalN); muro(BC, [-6.2, vb], [6.2, vb], 9.6, HE, [0, 1], null, R.rosaN);
  cara(BC, [[8.8, vb, HE], [-8.8, vb, HE], [0, vb, HR]], [0, 1, 0], null, [[R.aletas[0], R.aletas[1]], [R.aletas[2], R.aletas[1]], [(R.aletas[0] + R.aletas[2]) / 2, R.aletas[3]]]);
  cruz(B, 0, vb, HR - .2, 1.1, true, BLA);
  for (const s of [-1, 1]) { caja(B, s * 6.2, vb - .4, s * 8.8, VN + .6, GB, HE + .35, BLA, true); caja(B, s * 6.45, VN + .6, s * 8.55, VN + 1.15, GB, 13.5, BLA); cara(B, [[s * 6.45, VN + 1.15, 13.5], [s * 8.55, VN + 1.15, 13.5], [s * 8.55, VN + .6, 15.4], [s * 6.45, VN + .6, 15.4]], [0, 1, 1], BLA);
    pinaculo(B, s * 7.5, VN, HE + .35, 1.5, 2.3, 3.3, BLA); estatua(B, s * 7.5, VN + .1, HE + 5.95, 1.6, NIV);
    /* muros altos de la nave del norte y del ábside sobre las terrazas, con sus ventanales y su cornisa */
    for (const [v0, v1] of [[HT, vb], [VA, -HT]]) { muro(B, [s * HN, v0], [s * HN, v1], HB - .4, HE, [s, 0], BLA); caja(B, s * HN, v0, s * (HN + .35), v1, HE - .55, HE + .2, BLA, true, true); for (const d of [-5, 0, 5]) calca(BA, [s * HN, v0], [s * HN, v1], [s, 0], d, 2, 18.6, 24.6, R.clerestorio); for (const d of [-2.5, 2.5]) pinaculo(B, s * (HN + .3), (v0 + v1) / 2 + d, HB - .4, .7, HE + .7 - HB, 1.5, BLA); } }
  /* brazos del crucero */
  for (const su of [-1, 1]) { const u1 = su * ub, u2 = su * (ub - 3.2);
    muro(BA, [u1, -9.05], [u1, 9.05], 0, 10.2, [su, 0], null, R.arcoEO); muro(B, [u1, -9.05], [u1, 9.05], 10.2, 10.7, [su, 0], BLA); muro(BC, [u1, -9.05], [u1, 9.05], 10.7, HE, [su, 0], null, R.rosaEO); muro(B, [u1, -9.05], [u1, 9.05], GB, 0, [su, 0], BLA);
    muro(BC, [u2, -9.05], [u2, 9.05], 0, 10.2, [su, 0], null, R.fondoEO); for (const sv of [-1, 1]) muro(B, [u1, sv * 9.05], [u2, sv * 9.05], 0, 10.2, [0, -sv], SOM);
    cara(B, [[u1, -9.05, 10.2], [u1, 9.05, 10.2], [u2, 9.05, 10.2], [u2, -9.05, 10.2]], [0, 0, -1], SOM); losa(BL, Math.min(u1, u2), Math.max(u1, u2), -9.05, 9.05, () => .02, 2, 2);
    caja(B, su * (ub - .1), -9.05, su * (ub + .4), 9.05, 10.15, 10.75, BLA, true, true); tira(BA, [su * (ub + .35), -9.05], [su * (ub + .35), 9.05], [su, 0], 10.75, 11.85, R.baranda, 1.6);
    cara(BC, [[u1, -HT, HE], [u1, HT, HE], [u1, 0, HR]], [su, 0, 0], null, su > 0 ? [[R.friso[2], R.friso[1]], [R.friso[0], R.friso[1]], [(R.friso[0] + R.friso[2]) / 2, R.friso[3]]] : [[R.friso[0], R.friso[1]], [R.friso[2], R.friso[1]], [(R.friso[0] + R.friso[2]) / 2, R.friso[3]]]);
    cruz(B, u1, 0, HR - .2, 1.1, false, BLA);
    for (const sv of [-1, 1]) { caja(B, su * (ub - .4), sv * 9.05, su * (UT + .6), sv * HT, GB, HE + .35, BLA, true); caja(B, su * (UT + .6), sv * 9.3, su * (UT + 1.15), sv * 11.5, GB, 13.5, BLA); cara(B, [[su * (UT + 1.15), sv * 9.3, 13.5], [su * (UT + 1.15), sv * 11.5, 13.5], [su * (UT + .6), sv * 11.5, 15.4], [su * (UT + .6), sv * 9.3, 15.4]], [su, 0, 1], BLA);
      pinaculo(B, su * UT, sv * 10.4, HE + .35, 1.5, 2.3, 3.3, BLA);
      muro(B, [su * HN, sv * HT], [su * ub, sv * HT], HB - .4, HE, [0, sv], BLA); caja(B, su * HN, sv * HT, su * ub, sv * (HT + .35), HE - .55, HE + .2, BLA, true, true); for (const d of [-3, 3]) calca(BA, [su * HN, sv * HT], [su * ub, sv * HT], [0, sv], d, 2, 18.6, 24.6, R.clerestorio); pinaculo(B, su * (HN + ub) / 2, sv * (HT + .3), HB - .4, .7, HE + .7 - HB, 1.5, BLA); }
    /* gradas del pórtico hasta el andén */
    caja(B, su * ub, -9.05, su * (UT + 1.4), 9.05, -3, 0, NIV, true); for (let k = 1; k <= 14; k++) caja(B, su * (UT + 1.4 + (k - 1) * .32), -9.05 - k * .12, su * (UT + 1.4 + k * .32), 9.05 + k * .12, -3, -k * .155, NIV, true); }
  /* ábside: tres caras, cornisa, portón y ventanas */
  { const Q = [[-HN, VA], [-3.5, -31.1], [3.5, -31.1], [HN, VA]];
    for (let k = 0; k < 3; k++) { const a = Q[k], b = Q[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), hint = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; muro(B, a, b, GB, HE, hint, BLA);
      if (k === 1) { calca(BC, a, b, hint, 0, 5, -.12, 7.9, R.puertaS); for (const d of [-1.5, 1.5]) calca(BA, a, b, hint, d, 1.7, 12.6, 15.7, R.ventA); calca(BA, a, b, hint, 0, 2.4, 18.2, 22.6, R.ventA); } else { calca(BA, a, b, hint, 0, 1.7, 12.6, 15.7, R.ventA); calca(BA, a, b, hint, 0, 1.7, 18.6, 21.7, R.ventA); calca(BA, a, b, hint, 0, 2.2, 2.2, 6.4, R.bifora); } }
    prisma(B, [[-HN - .3, VA + .2], [-3.65, -31.45], [3.65, -31.45], [HN + .3, VA + .2]], 10.45, 10.95, BLA, true, true); prisma(B, [[-HN - .3, VA + .2], [-3.65, -31.45], [3.65, -31.45], [HN + .3, VA + .2]], HE - .55, HE + .2, BLA, true, true); }
  /* cubiertas de teja de escama: cuatro brazos a dos aguas con la cumbrera a 34,7 m y el ábside a tres paños */
  for (const s of [-1, 1]) { faldon([s * HN, vb, HE], [s * HN, 0, HE], [0, 0, HR], [0, vb, HR]); faldon([s * HN, 0, HE], [s * HN, VA, HE], [0, -26, HR], [0, 0, HR]);
    for (const sv of [-1, 1]) faldon([s * ub, sv * HT, HE], [0, sv * HT, HE], [0, 0, HR], [s * ub, 0, HR]);
    cara(BT, [[s * HN, VA, HE], [s * 3.5, -31.1, HE], [0, -26, HR]], [0, 0, 1]); }
  cara(BT, [[-3.5, -31.1, HE], [3.5, -31.1, HE], [0, -26, HR]], [0, 0, 1]);

  /* ═════ torre central: cimborrio, pináculos, buhardillas, aguja, Corredor Polaco y cruz ═════ */
  /* buhardilla: frente recortado a r del eje, costados y tejadillo hasta el paño de la aguja */
  const buhardilla = (hx, hy, r, fondo, w, h0, hAl, hT, col) => { const tx = -hy, ty = hx, c = [hx * r, hy * r], cb = [hx * (r - fondo), hy * (r - fondo)], a = [c[0] - tx * w / 2, c[1] - ty * w / 2], b = [c[0] + tx * w / 2, c[1] + ty * w / 2], ab = [cb[0] - tx * w / 2, cb[1] - ty * w / 2], bb = [cb[0] + tx * w / 2, cb[1] + ty * w / 2];
    muro(BA, a, b, h0, hT, [hx, hy], col, R.lucarna); muro(B, a, ab, h0, hAl, [-tx, -ty], col); muro(B, b, bb, h0, hAl, [tx, ty], col);
    cara(B, [[a[0], a[1], hAl], [ab[0], ab[1], hAl], [cb[0], cb[1], hT], [c[0], c[1], hT]], [-tx, -ty, 1], col); cara(B, [[b[0], b[1], hAl], [bb[0], bb[1], hAl], [cb[0], cb[1], hT], [c[0], c[1], hT]], [tx, ty, 1], col); };
  { const HC = 47.4, rA = h => 5.3 - (h - HC) * 4 / 40.6;
    caja(B, -6.05, -6.05, 6.05, 6.05, 27, HC - .8, BLA); caja(B, -6.45, -6.45, 6.45, 6.45, HC - .8, HC, BLA, true);
    for (const [hx, hy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = [hx * 6.05 - hy * 6.05, hy * 6.05 + hx * 6.05], b = [hx * 6.05 + hy * 6.05, hy * 6.05 - hx * 6.05]; for (const d of [-2.7, 2.7]) calca(BA, a, b, [hx, hy], d, 2.7, 36.2, 45.4, R.lancetaT);
      buhardilla(hx, hy, 5.75, 2.6, 3.4, HC, 54.2, 58.6, BLA); for (const [h, w, al] of [[62.5, 1.5, 2.9], [71, 1.3, 2.5], [79, 1.1, 2.1]]) buhardilla(hx, hy, rA(h) + .5, 1.3, w, h, h + al * .55, h + al, OSC); }
    for (const su of [-1, 1]) for (const sv of [-1, 1]) { pinaculo(B, su * 5.35, sv * 5.35, HC, 1.8, 6.0, 4.8, BLA); estatua(B, su * 5.35, sv * 5.35 + sv * 1.15, HC, 1.9, NIV); }
    tronco(B, 0, 0, R8(5.3), R8(1.3), HC, 88, 8, Math.PI / 8, OSC);
    /* nervios de las ocho aristas */
    for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * PI2 / 8, c = Math.cos(a), s = Math.sin(a), q = (r, da, h) => [(R8(r) + .12) * Math.cos(a + da), (R8(r) + .12) * Math.sin(a + da), h]; cara(B, [q(5.3, -.05, HC), q(5.3, .05, HC), q(1.3, .16, 88), q(1.3, -.16, 88)], [c, s, .2], C('#b5b0a5')); }
    prisma(B, [0, 1, 2, 3, 4, 5, 6, 7].map(k => [R8(2.3) * Math.cos(Math.PI / 8 + k * PI2 / 8), R8(2.3) * Math.sin(Math.PI / 8 + k * PI2 / 8)]), 87.85, 88.3, BLA, true, true);
    for (const [h0, h1, col] of [[88.3, 88.7, ROJO], [88.7, 89.1, NIV], [89.1, 89.45, ROJO]]) tronco(B, 0, 0, R8(2.2), R8(2.2), h0, h1, 8, Math.PI / 8, col);
    prisma(B, [0, 1, 2, 3, 4, 5, 6, 7].map(k => [R8(2.2) * Math.cos(Math.PI / 8 + k * PI2 / 8), R8(2.2) * Math.sin(Math.PI / 8 + k * PI2 / 8)]), 89.44, 89.45, ROJO, true);
    tronco(B, 0, 0, R8(.95), R8(.16), 89.45, 101.2, 8, Math.PI / 8, OSC);
    caja(B, -.14, -.14, .14, .14, 101.2, 105.3, NIV, true); caja(B, -1.05, -.12, 1.05, .12, 103.7, 103.98, NIV, true, true); caja(B, -.22, .14, .22, .34, 102.1, 103.85, NIV, true, true); caja(B, -.8, .14, .8, .3, 103.45, 103.7, NIV, true, true); }

  /* ═════ cuerpos bajos de las esquinas, con su galería de arquillos, su terraza y su torre ═════ */
  for (const su of [-1, 1]) for (const sv of [-1, 1]) { const ui = su * HN, uo = su * UT, vi = sv * HT, vo = sv * (sv > 0 ? VB : VS), nor = sv > 0, ne = su > 0 && nor;
    muro(B, [ui, vo], [uo, vo], GB, HL, [0, sv], BLA); muro(B, [uo, vi], [uo, vo], GB, HL, [su, 0], BLA);
    { const a = [ui, vo], b = [uo, vo], hb = nor ? 3.4 : 2.6; calca(BA, a, b, [0, sv], -3.65 * su * Math.sign(b[0] - a[0]), 2.6, hb, hb + 5.2, R.bifora); calca(BA, a, b, [0, sv], 2.65 * su * Math.sign(b[0] - a[0]), 2.6, hb, hb + 5.2, R.bifora); if (nor) calca(BA, a, b, [0, sv], -3.65 * su * Math.sign(b[0] - a[0]), 1.9, -.45, 2.3, R.puertaL); }
    { const hb = nor ? 1.7 : 2.6; for (const d of [-5.2, 0, 5.2]) calca(BA, [uo, vi], [uo, vo], [su, 0], d, 2.6, hb, hb + 5.2, R.bifora); }
    for (const d of [-2.6, 2.6]) { const vc = (vi + vo) / 2 + d; caja(B, uo, vc - .4, uo + su * .55, vc + .4, GB, HL - 1.2, BLA); cara(B, [[uo + su * .55, vc - .4, HL - 1.2], [uo + su * .55, vc + .4, HL - 1.2], [uo, vc + .4, HL - .3], [uo, vc - .4, HL - .3]], [su, 0, 1], BLA); }
    prisma(B, rc(ui, vi, uo + su * .35, vo + sv * .35), HL - .3, HL + .2, BLA, true, true);
    muro(B, [ui, vo - sv * 1.3], [uo - su * 1.3, vo - sv * 1.3], HL + .2, HB - .3, [0, sv], HON); muro(B, [uo - su * 1.3, vi], [uo - su * 1.3, vo - sv * 1.3], HL + .2, HB - .3, [su, 0], HON);
    tira(BA, [ui + su * .1, vo], [uo - su, vo], [0, sv], HL + .2, HB - .3, R.logia, 1.6); tira(BA, [uo, vi + sv * .1], [uo, vo - sv], [su, 0], HL + .2, HB - .3, R.logia, 1.6); caja(B, uo - su, vo - sv, uo, vo, HL + .2, HB - .3, BLA);
    prisma(B, rc(ui, vi, uo + su * .3, vo + sv * .3), HB - .3, HB + .12, BLA, true, true);
    tira(BA, [ui, vo + sv * .2], [uo + su * .2, vo + sv * .2], [0, sv], HB + .12, HB + 1.22, R.baranda, 1.6); tira(BA, [uo + su * .2, vi], [uo + su * .2, vo + sv * .2], [su, 0], HB + .12, HB + 1.22, R.baranda, 1.6);
    /* la torre: fuste, cornisa, linterna ochavada con cuatro pináculos, aguja y santo */
    const tu = su * 15.6, tv = sv * (nor ? 22.6 : 22.9); caja(B, tu - 4, tv - 4.3, tu + 4, tv + 4.3, HB, 27.6, BLA); caja(B, tu - 4.35, tv - 4.65, tu + 4.35, tv + 4.65, 27.6, 28.3, BLA, true, true); for (const a of [-1, 1]) for (const b of [-1, 1]) caja(B, tu + a * 4.2 - .45, tv + b * 4.5 - .45, tu + a * 4.2 + .45, tv + b * 4.5 + .45, HB, 27.6, BLA);
    for (const [hx, hy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = hx ? [tu + hx * 4, tv - 4.3] : [tu - 4, tv + hy * 4.3], b = hx ? [tu + hx * 4, tv + 4.3] : [tu + 4, tv + hy * 4.3];
      if (ne) calca(BA, a, b, [hx, hy], 0, 3.3, 20.15, 23.45, R.reloj); else calca(BA, a, b, [hx, hy], 0, 1.9, 19.3, 24.5, R.lancetaT);
      const c = [tu + hx * 3.1, tv + hy * 3.1], p = [c[0] - (-hy) * 1.28, c[1] - hx * 1.28], q = [c[0] + (-hy) * 1.28, c[1] + hx * 1.28]; calca(BA, p, q, [hx, hy], 0, 2.2, 28.4, 32.3, R.lancetaT);
      cara(B, [[p[0] + hx * .06, p[1] + hy * .06, 32.4], [q[0] + hx * .06, q[1] + hy * .06, 32.4], [c[0] + hx * .06, c[1] + hy * .06, 35.2]], [hx, hy, 0], BLA); }
    tronco(B, tu, tv, R8(3.1), R8(3.1), 28.3, 32.4, 8, Math.PI / 8, BLA);
    for (const a of [-1, 1]) for (const b of [-1, 1]) pinaculo(B, tu + a * 3.5, tv + b * 3.8, 28.3, 1.0, 3.5, 2.7, BLA);
    tronco(B, tu, tv, R8(3.1), R8(.24), 32.4, 50, 8, Math.PI / 8, OSC); caja(B, tu - .3, tv - .3, tu + .3, tv + .3, 49.6, 50.3, BLA, true); estatua(B, tu, tv, 50.3, 2.3, NIV); }

  /* ═════ atrio del norte: terraza con balaustrada y esculturas, descanso y dos tramos de gradas hacia la carrera 22 ═════ */
  { const HA = -.45, V1 = 32.2, V2 = 34.6, UD = 9.2, UP = 16, n = 25, hp = sCalle(V2) + .0;
    losa(BL, -UT, UT, VB, V1, () => HA, 2, 2); losa(BL, -UD, UD, V1, V2, () => HA, 2, 2);
    for (let k = 0; k < 4; k++) muro(BC, [-UD + k * 4.6, V2], [-UD + (k + 1) * 4.6, V2], HA - 4, HA, [0, 1], null, R.atrio); muro(B, [-UD, V2], [UD, V2], GB, HA - 4, [0, 1], SOM);
    for (const s of [-1, 1]) { muro(B, [s * UD, V1], [s * UT, V1], GB, HA, [0, 1], BLA); muro(B, [s * UT, VB], [s * UT, V1], GB, HA, [s, 0], BLA);
      gradas(B, 'u', s * UD, s * UP, V1, V2, HA, hp, n);
      cara(B, [[s * UD, V2, GB], [s * UP, V2, GB], [s * UP, V2, hp + 1], [s * UD, V2, HA + 1]], [0, 1, 0], BLA); cara(B, [[s * UD, V2 - .25, HA - .2], [s * UP, V2 - .25, hp - .2], [s * UP, V2 - .25, hp + 1], [s * UD, V2 - .25, HA + 1]], [0, -1, 0], BLA); cara(B, [[s * UD, V2, HA + 1], [s * UP, V2, hp + 1], [s * UP, V2 - .25, hp + 1], [s * UD, V2 - .25, HA + 1]], [0, 0, 1], BLA);
      tira(BA, [s * UD, V1], [s * UT, V1], [0, 1], HA, HA + 1.1, R.baranda, 1.6); tira(BA, [s * UT, VB], [s * UT, V1], [s, 0], HA, HA + 1.1, R.baranda, 1.6);
      for (const u of [6.1, 9.6, 13.1]) { caja(B, s * u - .45, 31.25, s * u + .45, 32.15, HA, HA + 1.4, BLA, true); estatua(B, s * u, 31.7, HA + 1.4, 2.0, NIV); } }
    tira(BA, [-UD, V2], [UD, V2], [0, 1], HA, HA + 1.1, R.baranda, 1.6);
    for (let k = 0; k < 3; k++) caja(B, -6.2 - k * .4, vb, 6.2 + k * .4, VN + .7 + k * .35, -.6, -k * .15, NIV, true); }

  /* ═════ andenes del templo y plaza ═════ */
  const sobre = (u, v) => cota(u, v) + .06;
  losa(BL, -33.6, 32, -33, 39.4, sobre, 2, 2, 0, 3);
  losa(BR, UW, UE, V0P + .1, VG0, sobre, 1.2, 1.2, BANCA, 3); for (const [a, b] of [[UW, UW + BANCA], [UE - BANCA, UE]]) losa(BR, a, b, VG0, V1P - .1, sobre, 1.2, 1.2, 0, 3.3);
  losa(BP, UW + BANCA, UE - BANCA, VG1, V1P - .1, (u, v) => sPlaza(v) + .06, 2.2, 4.4, 0, 3.75);
  /* gradería: tramo central entre los dos cuerpos de los murales y tramos de los costados */
  { const B = BS, h0 = sPlaza(VG0) + .08, h1 = sPlaza(VG1) + .08, VM = 66, hm = h0 + .9, zm = sPlaza(VM) - .2;
    for (const [a, b] of [[-10.5, 10.5], [UW + BANCA, -18], [18, UE - BANCA]]) gradas(BR, 'v', VG0, VG1, a, b, h0, h1, 27, 1.2);
    for (const [a, b, Rm] of [[-18, -10.5, R.mural1], [10.5, 18, R.mural2]]) { losa(BR, a, b, VG0, VM, () => h0, 1.2, 1.2); muro(BC, [a, VM], [b, VM], zm, hm, [0, 1], null, Rm);
      for (const [u, s] of [[a, -1], [b, 1]]) { cara(B, [[u, VG0, h0 - .2], [u, VM, zm], [u, VM, hm], [u, VG0, hm]], [s, 0, 0], BLA); cara(B, [[u - s * .3, VG0, h0], [u - s * .3, VM - .3, h0], [u - s * .3, VM - .3, hm], [u - s * .3, VG0, hm]], [-s, 0, 0], BLA); cara(B, [[u, VG0, hm], [u, VM, hm], [u - s * .3, VM, hm], [u - s * .3, VG0, hm]], [0, 0, 1], BLA); }
      muro(B, [a + .3, VM - .3], [b - .3, VM - .3], h0, hm, [0, -1], BLA); cara(B, [[a, VM - .3, hm], [b, VM - .3, hm], [b, VM, hm], [a, VM, hm]], [0, 0, 1], BLA); } }
  /* calles peatonales a los lados de la plaza y andén de la Gobernación */
  losa(BR, -43.3, UW, 43.5, V1P + .2, sobre, 1.2, 1.2, 0, 3); losa(BR, UE, 38.3, V0P + .1, V1P + .2, sobre, 1.2, 1.2, 0, 3); losa(BL, -34.2, 31, 114.9, 117.3, sobre, 2, 2);

  /* ═════ vecinos de la plaza que el mapa no traía: costado occidental, Gobernación, Licorera y la manzana del noroccidente ═════
     Huellas de OpenStreetMap y pisos de sus etiquetas (donde las hay); fachadas genéricas de portal y balcón o de ventana corrida */
  { const B = BS, F = fachadas(), mF = std({ map: F.map, vertexColors: true, emissive: 0xffffff, emissiveMap: F.emi, emissiveIntensity: 0 }), BF = O.buf(mF); mF.userData.night = 1.1; TRK.nightMats.push(mF);
    const ZOC = C('#8f8b82'), TEC = C('#6e6b65'), V2 = q => q.map(p => new THREE.Vector2(p[0], p[1]));
    const techo = (P, H, h) => { const all = P.concat(H || []); for (const t of THREE.ShapeUtils.triangulateShape(V2(P), H ? [V2(H)] : [])) cara(B, t.map(i => [all[i][0], all[i][1], h]), [0, 0, 1], TEC); };
    const fach = (a, b, z0, hg, hp, n, est, hint, col, sem) => { if (hint[0] * (b[1] - a[1]) - hint[1] * (b[0] - a[0]) < 0) { const t = a; a = b; b = t; } const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u1 = Math.max(1, Math.round(l / 3.2)) / 4, e = .004;
      for (let k = 0; k < n; k++) { const h0 = k ? z0 + hg + (k - 1) * hp : z0, h1 = k ? h0 + hp : z0 + hg, v0 = est * .5 + (k ? .25 : 0) + e, v1 = v0 + .25 - 2 * e, uo = ((k * 3 + sem) % 4) / 4; BF.quad(P3(a[0], a[1], h0), P3(b[0], b[1], h0), P3(b[0], b[1], h1), P3(a[0], a[1], h1), [uo, v0, uo + u1, v0, uo + u1, v1, uo, v1], col); } };
    /* est 0: republicano · est 1: moderno. Devuelve la cota del piso y la de la cubierta */
    const edificio = (P, pisos, est, col, o) => { o = o || {}; const hg = o.hg || (est ? 4.2 : 4.6), hp = o.hp || (est ? 3.2 : 3.9); let ar = 0, zmin = 1e9, zmax = -1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { ar += P[j][0] * P[i][1] - P[i][0] * P[j][1]; const z = cota(P[i][0], P[i][1]); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
      const s = ar > 0 ? 1 : -1, z0 = (zmin + zmax) / 2, top = z0 + hg + (pisos - 1) * hp, rem = col.map(x => x * .93);
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], hint = [(b[1] - a[1]) * s, -(b[0] - a[0]) * s]; muro(B, a, b, zmin - .8, z0, hint, ZOC);
        if (o.frente && o.frente[0] === i) muro(BC, a, b, z0, top + .8, hint, null, o.frente[1]); else { fach(a, b, z0, hg, hp, pisos, est, hint, col, i + (o.sem || 0)); muro(B, a, b, top, top + .8, hint, rem); } }
      techo(P, o.patio, top + .8); return [z0, top + .8]; };
    const N2 = P => P.map(p => [p[0], p[1] + 2]);   /* la manzana del norte, 2 m atrás: el eje de la carrera 21 del mapa le pisaría el andén */
    const CRE = C('#f3e6c2'), AMA = C('#f1d48c'), BLN = [1, 1, 1], BEI = C('#dccaa6'), OCR = C('#cfb78c'), GRI = C('#cfd2d6'), ROS = C('#e8cdb8');
    edificio([[-75.4, 70.3], [-57.7, 70.3], [-57.8, 62.1], [-43.5, 61.7], [-43.4, 44.5], [-45.3, 42.1], [-75.8, 42.5]], 4, 0, CRE, { sem: 1 });
    edificio([[-75.1, 82.5], [-43.2, 82.1], [-43.5, 61.7], [-57.8, 62.1], [-57.7, 70.3], [-75.4, 70.3]], 4, 0, AMA, { sem: 2 });
    edificio([[-75.1, 82.5], [-74.8, 96.0], [-43.0, 95.8], [-43.2, 82.1]], 3, 0, BLN, { sem: 3 });
    edificio([[-74.6, 106.2], [-44.8, 106.1], [-42.9, 104.3], [-43.0, 95.8], [-74.8, 96.0]], 3, 0, AMA, { sem: 0 });
    edificio([[-92.1, 42.6], [-75.8, 42.5], [-75.4, 70.3], [-75.3, 76.5], [-91.6, 76.9]], 3, 1, ROS, { sem: 1 });
    edificio([[-107.1, 77.2], [-108.1, 43.2], [-92.1, 42.6], [-91.6, 76.9]], 4, 1, GRI, { sem: 2 });
    edificio([[-94.3, 68.6], [-105.6, 68.9], [-106.2, 48.7], [-94.8, 48.5]], 20, 1, BEI, { sem: 3, hp: 2.95 });   /* torre del Banco de Caldas */
    edificio([[-74.6, 106.2], [-103.4, 106.9], [-106.5, 104.2], [-107.1, 77.2], [-91.6, 76.9], [-75.3, 76.5], [-75.1, 82.5], [-74.8, 96.0]], 5, 1, CRE, { sem: 0 });   /* Hotel Escorial */
    edificio(N2([[5.2, 164.3], [30.7, 164.3], [30.8, 114.4], [5.2, 114.3]]), 5, 0, OCR, { sem: 1, hp: 3.6 });   /* Edificio de la Licorera */
    edificio(N2([[5.2, 164.3], [5.1, 178.4], [30.7, 178.4], [30.7, 164.3]]), 2, 1, GRI, { sem: 2 });
    edificio(N2([[-71.5, 143.5], [-44.1, 143.9], [-43.9, 133.2], [-57.8, 133.0], [-57.5, 117.3], [-71.1, 117.1]]), 3, 0, ROS, { sem: 3 });
    edificio(N2([[-88.8, 143.2], [-71.5, 143.5], [-71.1, 117.1], [-88.3, 116.8]]), 4, 1, BEI, { sem: 0 });
    edificio(N2([[-104.8, 143.0], [-88.8, 143.2], [-88.3, 116.8], [-104.3, 116.5]]), 13, 1, BLN, { sem: 1 });
    edificio(N2([[-44.1, 143.9], [-71.5, 143.5], [-71.9, 164.8], [-44.5, 165.2]]), 3, 0, CRE, { sem: 2 });
    edificio(N2([[-104.8, 143.0], [-105.1, 159.1], [-71.8, 159.7], [-71.5, 143.5]]), 3, 1, GRI, { sem: 3 });
    /* Gobernación de Caldas: dos cuerpos altos alrededor de un patio, frente de siete calles hacia la plaza y balaustrada */
    { const Po = N2([[-33.8, 179.2], [-34.1, 115.3], [.2, 115.1], [.5, 179.1]]), Pi = N2([[-22.2, 161.8], [-22.3, 134.1], [-10.3, 134.0], [-10.2, 161.8]]), zz = edificio(Po, 2, 0, CRE, { hg: 5.6, hp: 5.4, frente: [1, R.gob], patio: Pi, sem: 1 });
      for (let i = 0; i < 4; i++) { const a = Pi[i], b = Pi[(i + 1) % 4], hint = [-16.25 - (a[0] + b[0]) / 2, 149.9 - (a[1] + b[1]) / 2]; fach(a, b, zz[0], 5.6, 5.4, 2, 0, hint, CRE, i); muro(B, a, b, zz[1] - .8, zz[1], hint, CRE); }
      cara(BL, Pi.map(p => [p[0], p[1], zz[0] + .05]), [0, 0, 1]);
      for (let i = 0; i < 4; i++) tira(BA, Po[i], Po[(i + 1) % 4], [[-1, 0], [0, -1], [1, 0], [0, 1]][i], zz[1], zz[1] + 1.0, R.baranda, 1.6); } }

  /* Bolívar Cóndor: pilón de hormigón con la máscara al costado y el bronce del hombre cóndor encima (figura sencilla) */
  { const B = BS, pu = -15, pv = 71.5, z0 = sPlaza(pv), hT = z0 + 9.6; prisma(B, rc(pu - 1.5, pv - 1.3, pu + 1.5, pv + 1.3), z0 - .5, hT, BLA, true); caja(B, pu - 1.9, pv - 1.7, pu + 1.9, pv + 1.7, z0 - .5, z0 + .45, SOM, true); caja(B, pu - .3, pv + 1.3, pu + .3, pv + 1.36, z0 + 2.4, z0 + 7.4, C('#6d695f'));
    const mk = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), mVerde), pm = P3(pu + 1.95, pv - .4, z0 + 6.6); mk.scale.set(.58, .86, .28); mk.position.set(pm[0], pm[2], -pm[1]); mk.rotation.y = Math.atan2(AX[0], -AX[1]); mk.castShadow = true; mk.updateMatrix(); mk.matrixAutoUpdate = false; O.parts.add(mk);
    box(O.parts, xy(pu + 1.68, pv - .4), ZF + z0 + 6.5, .5, .12, .12, AX, O.M.oscuro, false);
    const F = [.5, .866], D = [.866, -.5], pt = (f, d, h) => [pu + F[0] * f + D[0] * d, pv + F[1] * f + D[1] * d, hT + h], hoja = P => { const q = P.map(p => P3(p[0], p[1], p[2])); if (q.length === 3) { BZ.tri(q[0], q[1], q[2]); BZ.tri(q[2], q[1], q[0]); } else { BZ.quad(q[0], q[1], q[2], q[3]); BZ.quad(q[3], q[2], q[1], q[0]); } };
    /* cuerpo lanzado hacia adelante, una pierna atrás, un brazo al frente, la cabeza y las dos alas alzadas */
    for (const [a, b] of [[[-.3, -.3], [.3, -.3]], [[.3, -.3], [.3, .3]], [[.3, .3], [-.3, .3]], [[-.3, .3], [-.3, -.3]]]) hoja([pt(a[0], a[1], 0), pt(b[0], b[1], 0), pt(1.0 + b[0] * 1.2, b[1] * 1.3, 2.4), pt(1.0 + a[0] * 1.2, a[1] * 1.3, 2.4)]);
    hoja([pt(.64, -.4, 2.4), pt(1.36, -.4, 2.4), pt(1.36, .4, 2.4), pt(.64, .4, 2.4)]); hoja([pt(.8, -.25, 2.4), pt(1.3, 0, 2.4), pt(1.7, 0, 3.2)]); hoja([pt(.8, .25, 2.4), pt(1.3, 0, 2.4), pt(1.7, 0, 3.2)]); hoja([pt(.8, -.25, 2.4), pt(.8, .25, 2.4), pt(1.7, 0, 3.2)]);
    hoja([pt(-.1, -.2, 1.2), pt(-.1, .2, 1.2), pt(-1.5, 0, .25)]); hoja([pt(1.2, -.15, 2.2), pt(1.2, .15, 2.2), pt(2.3, 0, 2.8)]);
    for (const s of [-1, 1]) { const dh = s < 0 ? .7 : 0; hoja([pt(1.15, s * .3, 2.35), pt(.5, s * 1.4, 3.9 + dh), pt(-.5, s * 1.2, 2.9 + dh), pt(.45, s * .3, 1.7)]); hoja([pt(.5, s * 1.4, 3.9 + dh), pt(-.5, s * 2.1, 5.0 + dh), pt(-1.4, s * 1.7, 3.6 + dh), pt(-.5, s * 1.2, 2.9 + dh)]); } }
  /* mástiles de alumbrado de la plaza, con su halo y su charco de luz */
  { const L = new Luces(4.4, 3), pp = [], pu = [], pi = [], charco = (u, v, T) => { const o0 = pp.length / 3; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const a = u + (i - .5) * T, b = v + (j - .5) * T, p = P3(a, b, cota(clamp(a, UW, UE), clamp(b, V0P, V1P)) + .3); pp.push(p[0], p[2], -p[1]); pu.push(i, j); } pi.push(o0, o0 + 1, o0 + 2, o0 + 1, o0 + 3, o0 + 2); };
    for (const s of [-1, 1]) for (const v of [52, 76, 99]) { const u = s < 0 ? UW + 2.2 : UE - 2.2, p = xy(u, v), z = ZF + cota(u, v); cyl(O.parts, p, z - .3, .17, .12, 11.3, O.M.oscuro, 6, false);
      for (const k of [0, 1, 2]) { const q = xy(u - s * (.9 + k * .15), v + (k - 1) * .9); box(O.parts, q, z + 10.2 + k * .35, .55, .32, .16, AX, O.M.luz, false); L.pon(q[0], q[1], z + 10.1 + k * .35, [1, .88, .66]); } charco(u - s * 9, v, 30); }
    for (const [u, v] of [[-12, 39.6], [12, 39.6], [-27, 12], [27, 12], [-27, -14], [27, -14], [0, -34.5]]) { const p = xy(u, v), z = ZF + cota(u, v); cyl(O.parts, p, z - .3, .09, .07, 6.3, O.M.oscuro, 6, false); box(O.parts, p, z + 6, .5, .5, .3, AX, O.M.luz, false); L.pon(p[0], p[1], z + 6.1, [1, .86, .62]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2)); g.setIndex(pi); g.computeBoundingSphere(); const mp = new THREE.Mesh(g, PROPS.mPool); mp.renderOrder = 9; mp.matrixAutoUpdate = false; mp.name = 'charcos-plaza'; O.extra.push(mp);
    const ml = L.mesh('luces-plaza-bolivar', 7000); if (ml) O.extra.push(ml); }
  /* palmas de cera a los costados del templo y dos árboles en las esquinas del atrio */
  for (const s of [-1, 1]) { let k = 0; for (const v of [-25, -17.5, -9.5, 9.5, 17.5, 25]) { const p = xy(s * 27.3, v); arbol(p[0], p[1], 16.5 + ((k++ * 7 + (s > 0 ? 3 : 0)) % 5) * .9, 'cera'); } const q = xy(s * 26.5, 36.6); arbol(q[0], q[1], 11.5 + s, 'almendro'); }

  const g = O.fin(); g.traverse(o => { if (o.isMesh || o.isPoints) o.userData.lejos = 16000; }); G.scene.add(g); CMZ.group = g; CMZ.tri = O.tri; CMZ.pt = xy; CMZ.zf = ZF;
}
