/* Avenida Circunvalar (Pereira), de la calle 14 a la clínica Comfamiliar: 1,4 km rehechos con su sección de verdad.
   El mapa del juego la trae como una vía de 10 m con las curvas en quiebros; aquí el eje es el de OpenStreetMap, suavizado, y la
   sección la que se mide en la foto aérea de Esri y se ve en Street View (2024-2026). De sur a norte:
   · andén de adoquín rojizo con su franja verde y los árboles (samanes, guayacanes, palmas: la especie de cada uno es la del mapa);
   · sardinel y tres carriles de asfalto en sentido único hacia el oriente, con sus líneas de trazos;
   · doble línea blanca con bolardos y tachones amarillos y, detrás, la ciclorruta de doble sentido con su eje amarillo de trazos (roja al
     cruzar cada bocacalle);
   · sardinel, franja verde y andén del costado norte; donde hay fachada cerca, el antejardín duro llega hasta ella (frente al
     Parque Arboleda es la plazoleta del centro comercial).
   En cada bocacalle el andén se abre con sus esquinas en curva y el sardinel pintado de amarillo. Las cebras son las del mapa
   (azules y blancas con línea de pare y semáforo de ménsula donde lo hay), los paraderos van con su caseta al costado sur, y los
   bolardos, canecas, bancas y aparcabicis donde OpenStreetMap los tiene. Las farolas son las del juego, llevadas a la franja verde
   del sur. Los carros están quietos: hacen cola en los semáforos en rojo y el resto va repartido por los carriles.
   No se rehacen las fachadas (salvo el Parque Arboleda, en arboleda.js) ni las bahías de parqueo en batería. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, gz, gzDraw, inPoly } from '../world.js';
import { G } from './scene.js';
import { caraSem } from './semaforos.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, hash } from './bloques.js';
import { arbol } from './arboles.js';
import { Lienzo, PALO, auto } from './coomnes.js';
import { enArboleda } from './arboleda.js';
import { EJE, ARBOLES, CEBRAS, PARADEROS, BOLARDOS, CANECAS, BANCAS, APARCABICIS } from './circunvalardata.js';

export const CIRC = { ready: false, listo: false, L: 0, tri: 0, bocas: [], cebras: [], arboles: 0, carros: 0, vias: 0 };
/* el tramo (abscisas sobre el eje) y la sección: o > 0 es el costado izquierdo según se avanza (el norte casi siempre) */
const S0 = 12, S1 = 1430, PASO = 3, BORD = .15, ZC = .15, ZA = .32, RADIO = 2.4, MAXA = 16.5, ANDEN = 3.2, VERDE = 1.15;
const CS = -4.6, CN = 7.6, SEP = 4.7, CIC = 5.2, CARRIL = [-3.05, .05, 3.15], FAROLA = -5.28;
const eK = sd => (sd < 0 ? -CS : CN), gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y)), cerca = (x, y) => x > 3290 && x < 4720 && y > 2600 && y < 2950;
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
let AX = null, AD = null, TG = null, CH = null;

/* ───────── el eje: el de OpenStreetMap, a un punto cada 2 m y suavizado ───────── */
function eje() {
  let P = [EJE[0]];
  for (let k = 1; k < EJE.length; k++) { const a = EJE[k - 1], b = EJE[k], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let i = 1; i <= n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); }
  for (let v = 0; v < 8; v++) P = P.map((p, i) => (i === 0 || i === P.length - 1 ? p : [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4]));
  AX = P; AD = [0]; for (let k = 1; k < P.length; k++) AD.push(AD[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  TG = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  CH = []; for (let k = 1; k < P.length; k += 12) { const e = Math.min(P.length - 1, k + 11); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = k - 1; i <= e; i++) { x0 = Math.min(x0, P[i][0]); y0 = Math.min(y0, P[i][1]); x1 = Math.max(x1, P[i][0]); y1 = Math.max(y1, P[i][1]); } CH.push([k, e, x0, y0, x1, y1]); }
  CIRC.L = AD[AD.length - 1];
}
/* punto y tangente en la abscisa s */
function at(s) {
  let a = 1, b = AX.length - 1; while (a < b) { const m = (a + b) >> 1; if (AD[m] < s) a = m + 1; else b = m; }
  const t = clamp((s - AD[a - 1]) / (AD[a] - AD[a - 1] || 1), 0, 1), p = AX[a - 1], q = AX[a], u = TG[a - 1], v = TG[a], tx = lerp(u[0], v[0], t), ty = lerp(u[1], v[1], t), l = Math.hypot(tx, ty) || 1;
  return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), tx / l, ty / l];
}
const pt = (s, o) => { const q = at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; };
const p3 = (s, o, dz) => { const p = pt(s, o); return [p[0], p[1], gt(p[0], p[1]) + dz]; };
/* abscisa y desvío de un punto (null si queda a más de lim metros del eje) */
function st(x, y, lim) {
  const m = lim || 40; let bd = m * m, bs = -1, bo = 0;
  for (const c of CH) { if (x < c[2] - m || x > c[4] + m || y < c[3] - m || y > c[5] + m) continue;
    for (let k = c[0]; k <= c[1]; k++) { const a = AX[k - 1], b = AX[k], sx = b[0] - a[0], sy = b[1] - a[1], l2 = sx * sx + sy * sy || 1, t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / l2, 0, 1), dx = x - a[0] - sx * t, dy = y - a[1] - sy * t, d = dx * dx + dy * dy;
      if (d < bd) { const l = Math.sqrt(l2); bd = d; bs = AD[k - 1] + l * t; bo = (sx * dy - sy * dx) / l; } } }
  return bs < 0 ? null : [bs, bo];
}
const dentro = (x, y, a, b) => { if (!cerca(x, y)) return false; const q = st(x, y, 18); return !!q && q[0] > S0 - .5 && q[0] < S1 + .5 && q[1] > a && q[1] < b; };
const enCorredor = (x, y) => dentro(x, y, CS - ANDEN - .1, CN + ANDEN + .1), enNucleo = (x, y) => dentro(x, y, CS - 1.7, CN + 1.7);
const boca = (s, sd) => { for (const b of CIRC.bocas) if (b.sd === sd && Math.abs(s - b.s) < b.hb) return b; return null; };
const dBoca = (s, sd) => { let d = 1e9; for (const b of CIRC.bocas) if (b.sd === sd) d = Math.min(d, Math.abs(s - b.s) - b.hb); return d; };
/* cuánto se retira el sardinel en la curva de una esquina */
const retiro = (s, sd) => { const d = dBoca(s, sd); if (d >= RADIO) return 0; const q = Math.max(0, d) - RADIO; return RADIO - Math.sqrt(Math.max(0, RADIO * RADIO - q * q)); };

/* ───────── antes de levantar la ciudad: sus vías, las bocacalles, y fuera lo genérico del tramo ───────── */
export function prepCircunvalar() {
  if (!W.roads || !W.cellPT) return; eje(); if (Math.abs(CIRC.L - 1519) > 40) return;
  const vias = new Set(), otros = new Set(), M = [];
  W.roads.forEach(r => { if (r.cls > 1) return; const Q = r.P; let s0 = 1e9, s1 = -1e9; for (let k = r.a; k <= r.b; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (!cerca(x, y)) return; const q = st(x, y, 7); if (!q) return; s0 = Math.min(s0, q[0]); s1 = Math.max(s1, q[0]); } if (s1 - s0 > 1.5) vias.add(Q); });
  if (vias.size < 12) return;
  /* las calles que llegan a la avenida: dónde, por qué costado, con qué ancho y qué tan de sesgo (las sendas y escaleras no abren el andén) */
  W.roads.forEach(r => {
    const Q = r.P; if (vias.has(Q) || r.cls > 4) return; let toca = false;
    for (let k = r.a; k <= r.b && !toca; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (!cerca(x, y)) continue; const q = st(x, y, 14); toca = !!q && q[0] > S0 - 4 && q[0] < S1 + 4; }
    if (!toca) return; otros.add(Q); if (r.cls > 3) return;
    for (const [k, dk] of [[r.a, 1], [r.b, -1]]) { const q = st(Q[k * 2], Q[k * 2 + 1], 4); if (!q || q[0] < S0 + 6 || q[0] > S1 - 6) continue;
      let len = 0, j = k, f = q; while (j + dk >= r.a && j + dk <= r.b && len < 25) { len += Math.hypot(Q[(j + dk) * 2] - Q[j * 2], Q[(j + dk) * 2 + 1] - Q[j * 2 + 1]); j += dk; f = st(Q[j * 2], Q[j * 2 + 1], 400) || f; }
      if (Math.abs(f[1]) < 6) continue; const sd = f[1] > 0 ? 1 : -1, pend = clamp((f[0] - q[0]) / Math.abs(f[1]), -1.1, 1.1);
      M.push({ s: q[0] + pend * (eK(sd) + 1.6), sd, hb: r.hw + .5 + Math.abs(pend) * 1.2, hw: r.hw, cls: r.cls }); } });
  M.sort((a, b) => a.sd - b.sd || a.s - b.s); const B = [];
  for (const m of M) { const u = B[B.length - 1]; if (u && u.sd === m.sd && m.s - m.hb < u.s + u.hb + 2 * RADIO + .5) { const a = Math.min(u.s - u.hb, m.s - m.hb), b = Math.max(u.s + u.hb, m.s + m.hb); u.s = (a + b) / 2; u.hb = (b - a) / 2; u.hw = Math.max(u.hw, m.hw); u.cls = Math.min(u.cls, m.cls); } else B.push(m); }
  CIRC.bocas = B.filter(b => b.s - b.hb > S0 + 3 && b.s + b.hb < S1 - 3); CIRC.vias = vias.size;
  /* los ganchos: en el tramo no van la calzada, los andenes, los carros ni los postes de siempre; las farolas, a la franja verde del sur */
  const gancho = (Q, k, f) => { const prev = Q[k]; Q[k] = (x, y) => (prev && prev(x, y)) || f(x, y); };
  for (const Q of vias) {
    gancho(Q, 'sinAnden', enCorredor); gancho(Q, 'sinPoste', enCorredor); gancho(Q, 'sinCalzada', (x, y) => { const q = st(x, y, 9); return !!q && q[0] > S0 + 1 && q[0] < S1 - 1; });
    const n = Q.length, a = st(Q[0], Q[1], 9), b = st(Q[n - 2], Q[n - 1], 9); Q.ladoFarola = a && b && b[0] < a[0] ? -1 : 1;
    Q.ponFarola = (x, y) => { const q = st(x, y, 14); if (!q || q[0] < S0 + 1 || q[0] > S1 - 1) return null; let s = q[0]; const m = CIRC.bocas.find(v => v.sd < 0 && Math.abs(s - v.s) < v.hb + RADIO + .6); if (m) s = m.s + (s < m.s ? -1 : 1) * (m.hb + RADIO + .8); return pt(s, FAROLA); };
  }
  for (const Q of otros) { gancho(Q, 'sinAnden', enNucleo); gancho(Q, 'sinPoste', enCorredor); gancho(Q, 'sinFarola', enCorredor);
    /* el andén de la bocacalle se corta por tramos: si una punta ya pisa la avenida, ese tramo no va (hacia el 3878, 2736 se metía a la calzada) */
    const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || enNucleo(a, b) || enNucleo(c, d); }
  /* los senderos del mapa que cruzan la avenida: sobre la calzada quedaban como losas sueltas */
  const enAvenida = (x, y) => dentro(x, y, CS - .2, CN + .2);
  for (const r of W.roads) { const Q = r.P; if (!Q || r.cls < 5 || vias.has(Q)) continue; let hay = false; for (let k = r.a; k <= r.b && !hay; k++) hay = cerca(Q[k * 2], Q[k * 2 + 1]); if (hay) gancho(Q, 'sinCalzada', enAvenida); }
  if (W.junc) for (const J of W.junc) if (enCorredor(J.x, J.y)) J.sinAnden = true;
  { const prev = W.sinSenal; W.sinSenal = (x, y) => (prev && prev(x, y)) || dentro(x, y, CS - 7.5, CN + 6.5); }   /* semáforos, señales y casetas: los pone este módulo */
  /* los árboles del mapa que caen en el corredor: se vuelven a sembrar por especie al levantar */
  { const m = new Mascara(3290, 2600, 4720, 2950, 2), ln = []; for (let s = S0; s <= S1; s += 5) ln.push(pt(s, 1.5)); m.linea(ln, 10.6); m.aplica(); }
  CIRC.at = at; CIRC.pt = pt; CIRC.st = st; CIRC.listo = true;
}

/* ───────── materiales ───────── */
export function materiales() {
  const R = rnd(505), M = {}, DS = THREE.DoubleSide;
  const std = (o, f) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .93, metalness: 0, side: DS }, f ? { polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f } : {}, o));
  const ruido = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4)); } };
  /* asfalto: una vuelta son 12 m, con sus parches y grietas selladas */
  M.asf = std({ vertexColors: true, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#4a4a4c'; c.fillRect(0, 0, w, h); ruido(c, w, h, 22000, ['rgba(20,20,22,.2)', 'rgba(165,165,165,.09)'], 3);
    for (let k = 0; k < 7; k++) { c.fillStyle = 'rgba(' + (R() < .6 ? '22,22,24' : '120,120,120') + ',' + (.07 + R() * .1) + ')'; c.fillRect(R() * w, R() * h, 30 + R() * 110, 50 + R() * 170); }
    c.strokeStyle = 'rgba(14,14,15,.4)'; c.lineWidth = 1.6; for (let k = 0; k < 5; k++) { c.beginPath(); let x = R() * w, y = R() * h; c.moveTo(x, y); for (let i = 0; i < 7; i++) { x += (R() - .5) * 46; y += 16 + R() * 44; c.lineTo(x, y); } c.stroke(); } })) }, 1.4);
  /* adoquín rojizo a soga (2,4 m), losas de concreto (3 m) y prado (4 m) */
  M.and = std({ vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6a4636'; c.fillRect(0, 0, w, h); const K = ['#a8604a', '#9c5642', '#b26a52', '#93503d', '#a9654c', '#b87458'];
    for (let j = 0; j < 24; j++) for (let i = -1; i < 12; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * (w / 12) + .7, j * (h / 24) + .7, w / 12 - 1.4, h / 24 - 1.4); } ruido(c, w, h, 1400, ['rgba(30,20,16,.14)', 'rgba(230,210,190,.08)']); })) }, 1.4);
  M.con = std({ vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#c4c1b8'; c.fillRect(0, 0, w, h); ruido(c, w, h, 5000, ['rgba(60,60,55,.1)', 'rgba(250,250,240,.1)']); c.fillStyle = 'rgba(0,0,0,.2)'; for (const v of [0, .5]) { c.fillRect(0, v * h, w, 2); c.fillRect(v * w, 0, 2, h); } })) }, 1.4);
  M.pas = std({ vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5d8f45'; c.fillRect(0, 0, w, h); ruido(c, w, h, 7000, ['rgba(30,70,25,.22)', 'rgba(165,195,95,.16)', 'rgba(110,90,50,.1)']); })) }, 1.4);
  /* pintura de la calzada, algo gastada */
  M.pint = std({ vertexColors: true, roughness: .78, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h); ruido(c, w, h, 900, ['rgba(60,60,60,.16)', 'rgba(255,255,255,.2)'], 5); })) }, 3.2);
  M.galv = std({ color: 0x8e9396, roughness: .5, metalness: .55 }); M.negro = std({ color: 0x1d1f21, roughness: .55, metalness: .2 }); M.tach = std({ color: 0xe7b716, roughness: .65 }); M.verde = std({ color: 0x2c4a36, roughness: .6, metalness: .2 });
  M.mad = std({ color: 0x8a6842, roughness: .8 }); M.cris = std({ color: 0xbfd9dc, transparent: true, opacity: .32, roughness: .08, metalness: .3, depthWrite: false });
  M.pintura = std({ vertexColors: true, roughness: .42, metalness: .3 });
  return M;
}
/* calcas: flechas y bicicletas del piso, las caras de los semáforos, la señal del paradero y el cartel de la caseta */
function calcos() {
  const A = new Lienzo(1024, 512), B = '#f1f1ec';
  const poli = (d, P, col) => { const c = d.c; c.fillStyle = col; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(d.X(p[0]), d.Y(p[1])) : c.moveTo(d.X(p[0]), d.Y(p[1])))); c.closePath(); c.fill(); };
  const disco = (c, d, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(d.X(x), d.Y(y), r * d.sx, 0, 6.2832); c.fill(); };
  A.add('flecha', 1, 4, 64, d => { d.r(.41, 0, .18, 2.6, B); poli(d, [[.5, 4], [.95, 2.5], [.05, 2.5]], B); });
  A.add('bici', 1, 2.4, 96, d => { for (const x of [.24, .76]) d.aro(x, .34, .19, B, .05); for (const [a, b, e, f] of [[.24, .34, .42, .66], [.42, .66, .68, .66], [.68, .66, .76, .34], [.42, .66, .52, .34], [.52, .34, .68, .66], [.52, .34, .24, .34], [.4, .76, .46, .66], [.68, .66, .64, .8], [.58, .82, .7, .8]]) d.linea(a, b, e, f, B, .05);
    d.r(.455, 1.15, .09, .72, B); poli(d, [[.5, 2.3], [.76, 1.82], [.24, 1.82]], B); });
  A.add('semaforo', .32, .98, 160, d => { d.rr(0, 0, .32, .98, '#141516'); for (const [y, col, luz] of [[.8, '#ff3b2a', '#ff2a18'], [.49, '#4a3a0c', '#000'], [.18, '#0f3a1a', '#000']]) { disco(d.c, d, .16, y, .105, col); disco(d.e, d, .16, y, .105, luz); } });
  A.add('bus', .6, .6, 128, d => { d.rr(0, 0, .6, .6, '#1d4fa3'); d.r(.13, .17, .34, .31, B); d.r(.16, .31, .28, .12, '#1d4fa3'); for (const x of [.2, .4]) disco(d.c, d, x, .15, .045, B); d.r(.1, .5, .4, .035, B); });
  A.add('mupi', 1.2, 1.75, 96, d => { d.grad(0, 0, 1.2, 1.75, '#f4a63a', '#2f7d6b'); d.luz(0, 0, 1.2, 1.75, '#8f8a78'); for (const [x, w, h, col] of [[.05, .22, .5, '#1f5a50'], [.3, .16, .78, '#17463f'], [.5, .26, .6, '#1f5a50'], [.8, .18, .92, '#17463f'], [1, .2, .44, '#1f5a50']]) d.r(x, .32, w, h, col);
    d.r(0, 0, 1.2, .34, '#f4f1e6'); d.texto('PEREIRA', .6, .12, .2, '#1f3d37', '900', PALO); d.texto('querendona, trasnochadora y morena', .6, 1.55, .062, '#fffdf2', '700', PALO); });
  return A;
}

/* ───────── la avenida ───────── */
export function buildCircunvalar() {
  if (!CIRC.listo || CIRC.ready) return;
  const O = new Obra('circunvalar'), R = rnd(1313), M = materiales(), A = calcos(), cal = A.mat(1); cal.polygonOffsetFactor = -5; cal.polygonOffsetUnits = -10; TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const Ba = O.buf(M.asf, false, 2), Bn = O.buf(M.and, false, 2), Bc = O.buf(M.con, false, 2), Bv = O.buf(M.pas, false, 2), Bp = O.buf(M.pint, false, 3), D = O.buf(cal, false, 4), Bg = O.buf(M.cris, false, 5), B = CIRC.bocas;
  const BLA = C('#ecece6'), AMA = C('#e3b21c'), AZU = C('#2c63b8'), ROJ = C('#b64a34'), GRIS = C('#cfcdc5'), SARD = C('#e0b526'), LOSA = C('#d8d5cb'), CICLO = C('#d9d9dc');

  /* 1. las cebras del mapa (las que caen juntas son una) y los paraderos */
  const Z = [];
  for (const c of CEBRAS) { const q = st(c[0], c[1], 6); if (!q || q[0] < S0 + 5 || q[0] > S1 - 5) continue; const u = Z[Z.length - 1], k = c[2] === 1 ? 1 : 0; if (u && q[0] - u.s < 7) { u.s = (u.s + q[0]) / 2; u.k = Math.max(u.k, k); } else Z.push({ s: q[0], k }); }
  { const q = st(4500.3, 2842.8, 8); if (q) for (const z of Z) if (Math.abs(z.s - q[0]) < 6) z.k = 1; }   /* frente a Comfamiliar hay semáforo (Street View), aunque el mapa no lo diga */
  for (let i = 1; i < Z.length; i++) if (Z[i].k && Z[i].s - Z[i - 1].s < 20) Z[i].sal = 1;   /* la cebra de salida de un cruce: sin línea de pare, sin cola y sin semáforo propio */
  CIRC.cebras = Z; const PE = CIRC.paso, enCebra = (s, m) => Z.some(z => Math.abs(s - z.s) < m) || (!!PE && s > PE[0] - m && s < PE[1] + m);   /* CIRC.paso: el paso elevado que tiende parquejulia.js */
  const PAR = [];
  for (const p of PARADEROS) { const q = st(p[0], p[1], 14); if (!q || q[0] < S0 + 8 || q[0] > S1 - 8) continue; let s = q[0]; const m = B.find(v => v.sd < 0 && Math.abs(s - v.s) < v.hb + RADIO + 3.5); if (m) s = m.s + (s < m.s ? -1 : 1) * (m.hb + RADIO + 4); const z = Z.find(v => Math.abs(s - v.s) < 5.5); if (z) s = z.s - 7; { const c = pt(s, CS - 2.1); if (CIRC.ajeno && CIRC.ajeno(c[0], c[1])) continue; }
    if (!PAR.some(v => Math.abs(v.s - s) < 26)) PAR.push({ s, caseta: p[2] }); else if (p[2]) { const v = PAR.find(v => Math.abs(v.s - s) < 26); v.caseta = 1; } }

  /* 2. los cortes: cada 3 m y, además, en los bordes y las curvas de cada bocacalle y en cada cebra */
  const esp = []; for (const b of B) for (const g of [-1, 1]) for (const f of [0, .1, .3, .6, 1]) esp.push(b.s + g * (b.hb + RADIO * f)); for (const z of Z) esp.push(z.s - 2.3, z.s + 2.3);
  let SS = esp.filter(s => s > S0 + .3 && s < S1 - .3); const n0 = Math.round((S1 - S0) / PASO); for (let i = 0; i <= n0; i++) { const s = S0 + (S1 - S0) * i / n0; if (i === 0 || i === n0 || !esp.some(e => Math.abs(e - s) < .7)) SS.push(s); }
  SS.sort((a, b) => a - b); { const T = [SS[0]]; for (const s of SS) if (s - T[T.length - 1] > .06) T.push(s); SS = T; }

  /* 3. hasta dónde llega el andén: la primera fachada que se encuentra hacia fuera (0 si no hay ninguna a menos de 16,5 m) */
  const enEdif = (x, y) => { if (enArboleda(x, y) || (CIRC.frente && CIRC.frente(x, y))) return true; const li = clamp((x / 60) | 0, 0, W.lx - 1), lj = clamp((y / 60) | 0, 0, W.ly - 1);
    for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const lc = j * W.lx + i; for (let k = W.bStart[lc]; k < W.bStart[lc + 1]; k++) { const b = W.bIdx[k]; if (W.bHide[b]) continue; const rr = W.bR[b]; if (Math.abs(x - W.bCx[b]) < rr && Math.abs(y - W.bCy[b]) < rr && inPoly(b, x, y)) return true; } } return false; };
  const fach = (s, sd) => { for (let e = eK(sd) + 1; e <= MAXA; e += .5) { const p = pt(s, sd * e); if (enEdif(p[0], p[1])) return e; } return 0; };
  const FA = { [-1]: SS.map(s => fach(s, -1)), [1]: SS.map(s => fach(s, 1)) };

  /* 4. el suelo: bandas entre dos distancias al eje (a la interior, b la exterior), tendidas sobre el relieve */
  const banda = (Bf, sd, s0, s1, a0, a1, b0, b1, dz, t, col) => { const A0 = p3(s0, sd * a0, dz), A1 = p3(s1, sd * a1, dz), B1 = p3(s1, sd * b1, dz), B0 = p3(s0, sd * b0, dz);
    if (sd > 0) Bf.quad(A0, A1, B1, B0, [a0 / t, s0 / t, a1 / t, s1 / t, b1 / t, s1 / t, b0 / t, s0 / t], col); else Bf.quad(B0, B1, A1, A0, [b0 / t, s0 / t, b1 / t, s1 / t, a1 / t, s1 / t, a0 / t, s0 / t], col); };
  /* cara vertical a lo largo (mira hacia el eje si dentro; si no, hacia fuera) */
  const cara = (Bf, sd, s0, s1, e0, e1, zA, zB, col, fuera) => { const a = pt(s0, sd * e0), b = pt(s1, sd * e1), ga = gt(a[0], a[1]), gb = gt(b[0], b[1]), A0 = [a[0], a[1], ga + zA], A1 = [b[0], b[1], gb + zA], B1 = [b[0], b[1], gb + zB], B0 = [a[0], a[1], ga + zB], uv = [s0 / 3, 0, s1 / 3, 0, s1 / 3, .1, s0 / 3, .1];
    if ((sd > 0) !== !!fuera) Bf.quad(A0, A1, B1, B0, uv, col); else Bf.quad(A1, A0, B0, B1, uv, col); };
  /* cara vertical de través, en la abscisa s */
  const testa = (Bf, s, sd, e0, e1, zA, zB, col) => { if (e1 - e0 < .05) return; const a = pt(s, sd * e0), b = pt(s, sd * e1), ga = gt(a[0], a[1]), gb = gt(b[0], b[1]); Bf.quad([a[0], a[1], ga + zA], [b[0], b[1], gb + zA], [b[0], b[1], gb + zB], [a[0], a[1], ga + zB], [0, 0, (e1 - e0) / 3, 0, (e1 - e0) / 3, .1, 0, .1], col); };
  const sinVerde = (s, sd) => enCebra(s, 4.5) || (sd < 0 && PAR.some(p => Math.abs(s - p.s) < 6.5));
  const CAL = [CS, -1.5, 1.6, SEP, CIC, CN], EXT = { [-1]: [], [1]: [] };
  for (let j = 0; j < SS.length - 1; j++) {
    const s0 = SS[j], s1 = SS[j + 1], sm = (s0 + s1) / 2;
    for (let k = 0; k < 5; k++) banda(Ba, 1, s0, s1, CAL[k], CAL[k], CAL[k + 1], CAL[k + 1], ZC, 12, k === 4 ? CICLO : null);
    for (const sd of [-1, 1]) {
      const k0 = eK(sd), eA = k0 + ANDEN;
      if (boca(sm, sd)) { banda(Ba, sd, s0, s1, k0, k0, eA + .8, eA + .8, ZC, 12); EXT[sd].push(0); continue; }
      const w0 = retiro(s0, sd), w1 = retiro(s1, sd), esq = dBoca(sm, sd) < 7, col = esq ? SARD : GRIS, i0 = k0 + w0 + BORD, i1 = k0 + w1 + BORD;
      if (w0 > .01 || w1 > .01) banda(Ba, sd, s0, s1, k0, k0, k0 + w0, k0 + w1, ZC, 12);
      cara(Bc, sd, s0, s1, k0 + w0, k0 + w1, ZC - .03, ZA, col); banda(Bc, sd, s0, s1, k0 + w0, k0 + w1, i0, i1, ZA, 3, col);
      const f0 = FA[sd][j], f1 = FA[sd][j + 1], f = f0 && f1 ? Math.max(f0, f1) : f0 || f1; let eO = eA, eF = 0; if (f && f < eA) eO = Math.max(f + .3, k0 + 1.4); else if (f) eF = f + .3;
      const pm = f ? pt(sm, sd * (f + .3)) : null, gris = !!pm && enArboleda(pm[0], pm[1]), Bx = gris ? Bc : Bn, tx = gris ? 3 : 2.4, cx = gris ? LOSA : null;   /* frente al centro comercial el andén es de losas grises */
      if (dBoca(sm, sd) > 5 && !sinVerde(sm, sd) && eO > k0 + 2.4) { banda(Bv, sd, s0, s1, i0, i1, k0 + VERDE, k0 + VERDE, ZA - .03, 4); banda(Bx, sd, s0, s1, k0 + VERDE, k0 + VERDE, eO, eO, ZA, tx, cx); }
      else banda(Bx, sd, s0, s1, Math.min(i0, eO - .1), Math.min(i1, eO - .1), eO, eO, ZA, tx, cx);
      if (eF > eO + .3) banda(Bc, sd, s0, s1, eO, eO, eF, eF, ZA - .01, 3, LOSA);
      const ext = Math.max(eO, eF); EXT[sd].push(ext); if (!f) cara(Bc, sd, s0, s1, ext, ext, -.25, ZA, GRIS, true);   /* borde libre: no queda al aire */
    }
  }
  /* testas: donde el andén cambia de ancho de un corte a otro y en los bordes de cada bocacalle */
  for (const sd of [-1, 1]) { const E = EXT[sd], k0 = eK(sd); for (let j = 1; j < E.length; j++) { const a = E[j - 1], b = E[j]; if (!a && !b) continue; if (!a || !b) testa(Bc, SS[j], sd, k0 + RADIO, a || b, -.25, ZA, GRIS); else if (Math.abs(a - b) > .4) testa(Bc, SS[j], sd, Math.min(a, b), Math.max(a, b), -.25, ZA, GRIS); } }

  /* 5. la pintura: bordes, trazos de carril, doble línea y tachones de la ciclorruta, su eje amarillo, cebras y líneas de pare */
  const pinta = (s0, s1, o0, o1, col, dz) => { const a = Math.min(o0, o1), b = Math.max(o0, o1), n = Math.max(1, Math.ceil((s1 - s0) / 3)), m = Math.max(1, Math.ceil((b - a) / 3.2)), z = ZC + (dz || .016);
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const u0 = lerp(s0, s1, i / n), u1 = lerp(s0, s1, (i + 1) / n), v0 = lerp(a, b, k / m), v1 = lerp(a, b, (k + 1) / m); Bp.quad(p3(u0, v0, z), p3(u1, v0, z), p3(u1, v1, z), p3(u0, v1, z), [u0 / 2, v0 / 2, u1 / 2, v0 / 2, u1 / 2, v1 / 2, u0 / 2, v1 / 2], col); } };
  for (let j = 0; j < SS.length - 1; j++) { const s0 = SS[j], s1 = SS[j + 1], sm = (s0 + s1) / 2, zb = enCebra(sm, 2.4);
    if (!zb && !boca(sm, -1)) pinta(s0, s1, CS + .2, CS + .32, BLA);
    if (boca(sm, 1)) pinta(s0, s1, CIC, CN, ROJ); else if (!zb) { pinta(s0, s1, SEP + .02, SEP + .12, BLA); pinta(s0, s1, CIC - .12, CIC - .02, BLA); pinta(s0, s1, CN - .22, CN - .12, BLA); } }
  for (let s = S0 + 2; s < S1 - 3.5; s += 9) if (!enCebra(s + 1.5, 6)) for (const o of [-1.5, 1.6]) pinta(s, s + 3, o - .06, o + .06, BLA);
  for (let s = S0 + 1; s < S1 - 1.5; s += 3) if (!enCebra(s + .5, 3) && !boca(s + .5, 1)) pinta(s, s + 1, 6.35, 6.45, AMA);
  { let n = 0; for (let s = S0 + 1.5; s < S1 - 1.5; s += 2, n++) { if (enCebra(s, 3.2) || dBoca(s, 1) < .8) continue; const q = at(s), p = pt(s, (SEP + CIC) / 2), z = gt(p[0], p[1]) + ZC; if (n & 1) box(O.parts, p, z, 1, .17, .08, [q[2], q[3]], M.tach, false); else { cyl(O.parts, p, z, .062, .05, .86, M.tach, 6, false); cyl(O.parts, p, z + .5, .066, .066, .13, M.negro, 6, false); } } }   /* un bolardo cada 4 m y un tachón entre dos */
  for (const z of Z) { for (let o = CS + .3; o < CN - .55; o += 1) { pinta(z.s - 2, z.s + 2, o, o + .5, BLA); if (z.k && o + 1 < CN - .3) pinta(z.s - 2, z.s + 2, o + .5, o + 1, AZU); }
    if (z.k) { pinta(z.s - 2.3, z.s - 2, CS + .3, CN - .3, AZU); pinta(z.s + 2, z.s + 2.3, CS + .3, CN - .3, AZU); }
    if (z.k && !z.sal) { pinta(z.s - 3.9, z.s - 3.5, CS + .2, SEP - .1, BLA); for (const o of CARRIL) for (const ds of [-13, -34]) { const s = z.s + ds; if (s > S0 + 2) calco('flecha', s, o, 1, 4); } } }
  /* cebras de las bocacalles */
  for (const b of B) if (b.cls <= 2) { const k0 = eK(b.sd); for (let s = b.s - b.hw + .3; s < b.s + b.hw - .55; s += 1) pinta(s, s + .5, b.sd * (k0 + .75), b.sd * (k0 + ANDEN + .2), BLA); }
  /* bicicletas pintadas en los dos sentidos de la ciclorruta */
  function calco(k, s, o, w, l, vuelta) { const z = ZC + .03, a = p3(s, o + w / 2, z), b = p3(s, o - w / 2, z), c = p3(s + l, o - w / 2, z), d = p3(s + l, o + w / 2, z); if (vuelta) D.quad(c, d, a, b, A.uv(k)); else D.quad(a, b, c, d, A.uv(k)); }
  for (let s = S0 + 24; s < S1 - 12; s += 64) { if (enCebra(s + 1, 7) || dBoca(s + 1, 1) < 3 || dBoca(s + 7, 1) < 3) continue; calco('bici', s, 5.8, .8, 1.92); calco('bici', s + 6, 7, .8, 1.92, true); }

  /* 6. semáforos de ménsula antes de cada cebra con semáforo: poste al sur, brazo sobre los carriles y dos caras colgadas */
  const cabeza = (s, o, z0, dir) => { box(O.parts, pt(s, o), z0, .26, .36, 1.02, dir, M.negro); const a = pt(s - .14, o + .16), b = pt(s - .14, o - .16); D.quad([a[0], a[1], z0 + .02], [b[0], b[1], z0 + .02], [b[0], b[1], z0 + 1], [a[0], a[1], z0 + 1], A.uv('semaforo')); const m = pt(s - .145, o); caraSem(m[0], m[1], [z0 + .82, z0 + .51, z0 + .2], -dir[0], -dir[1], .112); };
  for (const z of Z) if (z.k && !z.sal) { const s = z.s - 3.7, q = at(s), dir = [q[2], q[3]], p = pt(s, CS - .7), zb = gt(p[0], p[1]) + ZA, h = 6.2, e = pt(s, 2.4);
    cyl(O.parts, p, zb, .12, .085, h + .25, M.galv, 8); cyl(O.parts, p, zb, .13, .13, 1.5, O.M.blanco, 8, false); for (const u of [.3, .9]) cyl(O.parts, p, zb + u, .135, .135, .3, M.negro, 8, false); beam(O.parts, [p[0], p[1], zb + h], [e[0], e[1], zb + h + .2], .11, .11, M.galv); for (const o of [-1.5, 1.6]) cabeza(s, o, zb + h - 1.08, dir); cabeza(s, CS - .42, zb + 2.5, dir);
    const pn = pt(s, CN + .55), zn = gt(pn[0], pn[1]) + ZA; cyl(O.parts, pn, zn, .07, .06, 3.5, M.galv, 8); cabeza(s, CN + .3, zn + 2.45, dir); }

  /* 7. paraderos: caseta de techo oscuro con fondo de vidrio, banca y cartel, y la señal azul junto al sardinel */
  for (const P of PAR) { const s = P.s, q = at(s), dir = [q[2], q[3]], eC = 6.75, c = pt(s, -eC), z = gt(c[0], c[1]) + ZA;
    const ps = pt(s - 2.7, CS - .55), zs = gt(ps[0], ps[1]) + ZA; cyl(O.parts, ps, zs, .035, .035, 2.9, M.galv, 6, false); { const a = pt(s - 2.72, CS - .25), b = pt(s - 2.72, CS - .85); D.quad([a[0], a[1], zs + 2.3], [b[0], b[1], zs + 2.3], [b[0], b[1], zs + 2.9], [a[0], a[1], zs + 2.9], A.uv('bus')); }
    if (!P.caseta) continue;
    for (const u of [-1.75, 1.75]) cyl(O.parts, pt(s + u, -eC - .62), z, .05, .05, 2.42, M.negro, 6); box(O.parts, c, z + 2.42, 4.3, 1.6, .1, dir, M.negro);
    { const a = pt(s - 1.7, -eC - .62), b = pt(s + 1.7, -eC - .62); Bg.quad([a[0], a[1], z + .3], [b[0], b[1], z + .3], [b[0], b[1], z + 2.15], [a[0], a[1], z + 2.15]); }
    box(O.parts, pt(s - .5, -eC - .3), z + .42, 2.3, .4, .06, dir, M.mad, false); for (const u of [-1.45, .45]) box(O.parts, pt(s + u, -eC - .3), z, .06, .34, .42, dir, M.negro, false);
    box(O.parts, pt(s + 2.02, -eC), z + .25, .12, 1.3, 1.95, dir, M.negro); for (const g of [-1, 1]) { const a = pt(s + 2.02 + g * .07, -eC + g * .6), b = pt(s + 2.02 + g * .07, -eC - g * .6); D.quad([a[0], a[1], z + .34], [b[0], b[1], z + .34], [b[0], b[1], z + 2.1], [a[0], a[1], z + 2.1], A.uv('mupi')); } }

  /* 8. lo que el mapa trae suelto: bolardos, canecas, bancas y aparcabicis (los que caen dentro de los carriles no se ponen) */
  const sitio = (p, lim) => { if (CIRC.ajeno && CIRC.ajeno(p[0], p[1])) return null; const q = st(p[0], p[1], lim || 22); if (!q || q[0] < S0 || q[0] > S1) return null; const o = q[1], enAnden = (o < CS && o > CS - ANDEN) || (o > CN && o < CN + ANDEN); return { s: q[0], o, z: gt(p[0], p[1]) + (o > CS && o < CN ? ZC : enAnden || (o < 0 ? -o : o) < MAXA ? ZA : .02), q: at(q[0]) }; };
  let sb0 = 1e9, sb1 = -1e9;
  for (const p of BOLARDOS) { const v = sitio(p); if (!v || (v.o > CS + 2.6 && v.o < SEP)) continue; if (v.o > CS && v.o < SEP) { sb0 = Math.min(sb0, v.s); sb1 = Math.max(sb1, v.s); } cyl(O.parts, p, v.z, .075, .06, .86, M.tach, 8, false); cyl(O.parts, p, v.z + .52, .08, .08, .1, M.negro, 8, false); }
  for (const p of CANECAS) { const v = sitio(p); if (!v || (v.o > CS - .3 && v.o < CN + .3)) continue; cyl(O.parts, p, v.z + .12, .2, .24, .72, M.verde, 10, false); cyl(O.parts, p, v.z, .04, .04, .14, M.negro, 6, false); }
  for (const p of BANCAS) { const v = sitio(p); if (!v || (v.o > CS - .3 && v.o < CN + .3)) continue; const dir = [v.q[2], v.q[3]]; box(O.parts, p, v.z + .4, 1.6, .46, .07, dir, M.mad, false); for (const u of [-.6, .6]) box(O.parts, [p[0] + dir[0] * u, p[1] + dir[1] * u], v.z, .08, .4, .4, dir, O.M.hormigon, false); }
  for (const p of APARCABICIS) { const v = sitio(p); if (!v || (v.o > CS - .3 && v.o < CN + .3)) continue; const t = [v.q[2], v.q[3]], n = [-t[1], t[0]]; for (const u of [-.7, 0, .7]) { const c = [p[0] + t[0] * u, p[1] + t[1] * u], a = [c[0] - n[0] * .36, c[1] - n[1] * .36], b = [c[0] + n[0] * .36, c[1] + n[1] * .36]; cyl(O.parts, a, v.z, .022, .022, .8, M.galv, 6, false); cyl(O.parts, b, v.z, .022, .022, .8, M.galv, 6, false); beam(O.parts, [a[0], a[1], v.z + .8], [b[0], b[1], v.z + .8], .045, .045, M.galv, false); } }

  /* 9. los árboles del corredor, cada uno con su especie (los que el mapa no nombra: sobre todo samanes, que son los de la avenida) */
  const ESPN = ['ficus', 'mango', 'saman', 'guayacan', 'rosado', 'almendro', 'real', 'plumosa', 'arbusto'], ALT = { ficus: [8, 11], mango: [8, 11], saman: [11, 15], guayacan: [7, 10], rosado: [8, 11], almendro: [7, 9], real: [12, 16], plumosa: [7, 10], arbusto: [1.4, 2.2] };
  for (const a of ARBOLES) { const q = st(a[0], a[1], 13); if (!q || q[0] < S0 || q[0] > S1 || q[1] < -9 || q[1] > 12) continue; let s = q[0], o = q[1];
    if (o > CS - .5 && o < CN + .5) o = o < (CS + CN) / 2 ? CS - .72 : CN + .72;   /* el que el mapa pone sobre la calzada va a la franja verde de su lado */
    const sd = o < 0 ? -1 : 1, m = B.find(v => v.sd === sd && Math.abs(s - v.s) < v.hb + RADIO + 1); if (m) s = clamp(m.s + (s < m.s ? -1 : 1) * (m.hb + RADIO + 1.6), S0 + 1, S1 - 1);
    const h1 = hash(a[0] * 7.1 + a[1] * 3.3), h2 = hash(a[0] * 1.3 + a[1] * 9.7), e = a[2] < 0 ? (h1 < .42 ? 'saman' : h1 < .6 ? 'ficus' : h1 < .76 ? 'guayacan' : h1 < .9 ? 'mango' : 'rosado') : ESPN[a[2]], r = ALT[e], p = pt(s, o); if (CIRC.ajeno && CIRC.ajeno(p[0], p[1])) continue;
    arbol(p[0], p[1], lerp(r[0], r[1], h2), e, { z: gt(p[0], p[1]) + (o > CS - ANDEN && o < CN + ANDEN ? ZA - .06 : 0) }); CIRC.arboles++; }

  /* 10. los carros: cola en cada semáforo y el resto repartido por los tres carriles (uno de cada cinco, taxi) */
  const color = () => (R() < .2 ? 7 : (R() * 7) | 0), carro = (s, li) => { const q = at(s), p = pt(s, CARRIL[li] + (R() - .5) * .3); auto(O, M, p, [q[2], q[3]], color(), gt(p[0], p[1]) + ZC); CIRC.carros++; };
  for (const z of Z) if (z.k && !z.sal) for (let li = 0; li < 3; li++) { const n = 1 + ((R() * 3) | 0); for (let i = 0; i < n; i++) { const s = z.s - 6.6 - i * (5.5 + R() * .9); if (s > S0 + 4) carro(s, li); } }
  for (let li = 0; li < 3; li++) for (let s = S0 + 8 + R() * 50; s < S1 - 8; s += 30 + R() * 88) { if (Z.some((z, i) => s > (z.sal ? Z[i - 1].s : z.s - (z.k ? 30 : 7)) && s < z.s + 7)) continue; if (li === 0 && s > sb0 - 5 && s < sb1 + 5) continue; carro(s, li); }

  const g = O.fin(); G.scene.add(g); CIRC.group = g; CIRC.tri = O.tri; CIRC.at = at; CIRC.pt = pt; CIRC.st = st; CIRC.ready = true;
}
