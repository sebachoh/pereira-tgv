/* Edificio Pinamar (Pereira, calle 3A n.º 20-70, al lado de La Julita y sobre la ladera de la avenida Juan B. Gutiérrez).
   Medido: la planta y las cotas son las del plano 1:1.000 del IGAC (construcción 8420: cubierta a 1.515,5 m; el parqueadero, a 1.441), con sus
   entrantes, la terraza curva y la piscina. Son dos alas unidas en una esquina en diagonal.
   Visto (Street View de julio de 2019 y febrero de 2024, y fotos de la fachada):
   · la portería de doble altura y diecinueve pisos blancos; la torre de vidrio de la esquina, de arriba abajo entre dos aletas café, con tres
     cipreses al pie; las columnas de ventanas de distinto tamaño, los balcones de antepecho café en pisos salteados y el cajón café del remate;
   · la entrada: marquesina blanca, abanico de varas café, muro con el nombre, puerta de vidrio oscuro, gradas, rampa y jardineras;
   · el cuerpo bajo del garaje al norte con su boca, la franja café del testero, los balcones blancos del poniente y la terraza de la piscina;
   · el parqueadero de concreto con las marcas de no parquear, las rayas amarillas y los bolardos.
   Estimado: la altura de cada piso (3,45 m, repartiendo la cota del IGAC), el fondo de los balcones, los sótanos que asoman a la ladera, el dibujo
   exacto de las ventanas del sur y del poniente, los muebles de la piscina y las cortinas. El nombre va en letra corriente. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { W } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { cyl, beam, box } from './victoria.js';
import { Obra, Mascara, caja, dentro, rnd, suelo } from './bloques.js';
import { lado, Lienzo, PALO } from './coomnes.js';
import { arbol } from './arboles.js';
import { poner } from './carros.js';

export const PINM = { ready: false, tri: 0, ocultos: 0 };

/* ───────── cotas ───────── */
const ZP = 1441, ZL = 1441.9, HP = 3.45, Z1 = 1447.25, NP = 19, ZC = 1514.1, ZR = 1515.5, ZTE = 1442.9, ZG = 1439.65;
const zk = k => Z1 + (k - 1) * HP;
/* ───────── planta, antihoraria, en metros del mapa ───────── */
const F0 = lado([3983.9, 1882.8], [3976.7, 1887.6]);
const PT = [[3983.9, 1882.8], [3976.7, 1887.6], F0.pt(8.65, -1.05), F0.pt(15.4, -1.05), [3968.2, 1894], [3973.8, 1915.1], [3971.9, 1915.6], [3972.5, 1917.5], [3959.3, 1921.5], [3958.1, 1916.8], [3959.2, 1916.2], [3957.7, 1913.5], [3959.4, 1912.5], [3958.9, 1911.3], [3956.9, 1911.2],
  [3955.7, 1904.4], [3957, 1904.1], [3957.4, 1903.5], [3956.1, 1898.7], [3955.4, 1898.9], [3952.6, 1890.2], [3954, 1886.7], [3951.6, 1886], [3952.9, 1882.4], [3955, 1883.3], [3956, 1881.3], [3960.2, 1883.3], [3965.3, 1880.9], [3964.7, 1880], [3969.6, 1875.8], [3970.8, 1877.3], [3973.3, 1875.8], [3972.3, 1874.1],
  [3976.6, 1870.8], [3980, 1876.1], [3980.5, 1875.7], [3982.9, 1879.2], [3981.8, 1879.8]];
const cara = i => lado(PT[i], PT[(i + 1) % PT.length]);
/* el cuerpo bajo del garaje */
const GAR = [[3972.3, 1917.3], [3973.2, 1920.9], [3970.4, 1922], [3958.8, 1924.6], [3959.3, 1921.5]], BOCA = [3973.4, 1919.1];
/* el parqueadero, con la rampa que baja a la boca del garaje, y la calle que sube de la calle 3A */
const PK = [[3971.9, 1896.4], [3972.2, 1895], [3974.6, 1892.7], [3977.8, 1891.4], [3981.3, 1890.7], [3982.4, 1890.2], [3982.9, 1889.3], [3988.2, 1889.6], [3988.3, 1891.5], [3992.6, 1892.6], [3995.1, 1895.6], [3996.8, 1899.8], [3996.5, 1905.1], [3993.4, 1906.2], [3995.1, 1913.2], [3993.6, 1913.7], [3993.2, 1916.8], [3989.9, 1917.6], [3984.2, 1919.3], [3980.5, 1921.2], [3973.2, 1920.9], [3972.4, 1917.4], [3978.4, 1915.4], [3978.1, 1909.1], [3973.2, 1900.9]];
const CALLE = [[3987, 1917.4], [3990, 1932], [3993, 1947], [3996.2, 1962], [3999.6, 1977], [4002.6, 1992], [4005.4, 2007], [4008.4, 2016.4], [4013.6, 2022.6], [4019.4, 2027]];
/* lo que se allana delante del edificio: el parqueadero y las jardineras hasta la fachada */
const LLANO = [[3969.4, 1892.6], [3984.5, 1883.4], [3988.6, 1884.6], [3990.4, 1889.4], [3994.6, 1892.4], [3998, 1899.4], [3997.6, 1905.8], [3995, 1907], [3996.2, 1914], [3993.8, 1917.4], [3984.4, 1920.4], [3980.6, 1922.4], [3973, 1922.2], [3971.6, 1916]];
/* la terraza de la piscina: el borde curvo, de poniente a oriente, y el cierre contra la torre */
const CUR = [[3956.2, 1881.7], [3955.6, 1879], [3955, 1873.8], [3955.6, 1871.4], [3958.4, 1867.5], [3961.3, 1865.6], [3966.1, 1864.9], [3969, 1865.7], [3972.1, 1867.7], [3976.4, 1871]];
const POOL = [[3958.6, 1879.3], [3957.2, 1877], [3956.5, 1876], [3956.4, 1873.9], [3957.2, 1871.8], [3958.6, 1869.9], [3960.2, 1868.9], [3961.4, 1869.3], [3963.6, 1868.3], [3967.1, 1868.8], [3968.4, 1869.4], [3970.1, 1871.2], [3969.1, 1873], [3967.8, 1873.9], [3965.4, 1874.6], [3964.3, 1875.9], [3963.3, 1876.1], [3961.3, 1877.5]];
const dseg = (x, y, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = clamp(((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1), 0, 1); return Math.hypot(x - a[0] - u * t, y - a[1] - v * t); };
const dpol = (x, y, P) => { if (dentro(x, y, P)) return 0; let d = 1e9; for (let k = 0; k < P.length; k++) d = Math.min(d, dseg(x, y, P[k], P[(k + 1) % P.length])); return d; };
/* curva suave que pasa por los puntos */
const suave = (P, m) => { const o = [], n = P.length; for (let k = 0; k < n - 1; k++) { const a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(n - 1, k + 2)]; for (let i = 0; i < m; i++) { const t = i / m, q = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([q(0), q(1)]); } } o.push(P[n - 1]); return o; };
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
let ROJO = null; const rojo = () => (ROJO = ROJO || new THREE.MeshStandardMaterial({ color: 0xb3262c, roughness: .8 }));
const BLA = C('#f1eee8'), HUE = C('#d5d1c9'), SOM = C('#a19d96'), CAF = C('#82614f'), CAO = C('#5b433c'), PIE = C('#c6c0b3'), LOS = C('#b4b0a8'), BEI = C('#cdbfa4'), NEG = C('#2a2a2c'), BL1 = [1, 1, 1];
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ───────── el suelo: el lote se nivela a la cota del IGAC y baja hacia la ladera por debajo del edificio ───────── */
const zPark = (x, y) => ZP + clamp((x - 3978) * .012, -.05, .2) - (ZP - ZG) * (1 - smooth(1.2, 10, Math.hypot(x - BOCA[0], y - BOCA[1])));
export function padPinamar() {
  const f = (x, y, z) => { const d = dpol(x, y, LLANO); if (d > 14) return z; const v = zPark(x, y); return clamp(z, v - d * (x < 3975 && d > 0 ? 1.1 : .55), v + d * .5); };
  (W.pads = W.pads || []).push({ x0: 3944, y0: 1866, x1: 4014, y1: 1938, calles: true, top: f, cut: (x, y, z) => { const v = f(x, y, z); return dpol(x, y, LLANO) < .3 ? v - .22 : v; } }); PINM.pad = true;
}

/* ───────── antes de levantar la ciudad ───────── */
export function prepPinamar() {
  if (!PINM.pad) return;
  const m = new Mascara(3940, 1855, 4045, 2040, 1); m.poli(PT, 1.5); m.poli(LLANO, 1); m.poli(GAR, 1.5); m.poli([...CUR, [3965, 1882]], 1.5); m.linea(CALLE, 4.2); m.aplica(); PINM.ready = true;
  /* sin postes ni farolas donde entra la calle del edificio */
  const boca = (x, y) => Math.hypot(x - 4018, y - 2026) < 4; for (const { P: Q } of W.roads || []) { let c = false; for (let k = 0; k < Q.length && !c; k += 2) c = Math.hypot(Q[k] - 4018, Q[k + 1] - 2026) < 40; if (c) for (const h of ['sinPoste', 'sinFarola']) { const pv = Q[h]; Q[h] = (x, y) => (pv && pv(x, y)) || boca(x, y); } }
}

/* ───────── calcas: ventanas, puertas, vidrios y letreros ───────── */
function calcas() {
  const A = new Lienzo(2048, 1024), R = rnd(2070), AL = '#b4b6b5', LZ = ['#ffd9a0', '#ffe2b4', '#f6cf96', '#e9edf4'], CORT = ['rgba(232,228,218,.94)', 'rgba(208,199,180,.93)', 'rgba(150,140,128,.9)'];
  /* vidrio oscuro con el reflejo del cielo arriba, persiana o cortina, y luz de noche */
  const vidrio = (d, x, y, a, b, o) => { d.grad(x, y, a, b, '#55656d', '#1d262b'); d.c.save(); d.c.globalAlpha = .16; d.c.fillStyle = '#c9dbe4'; d.c.beginPath(); d.c.moveTo(d.X(x), d.Y(y + b)); d.c.lineTo(d.X(x + a * .55), d.Y(y + b)); d.c.lineTo(d.X(x), d.Y(y + b * .35)); d.c.fill(); d.c.restore();
    if (o.per) { const h = b * o.per; d.r(x, y + b - h, a, h, CORT[o.c || 0]); for (let q = y + b - h; q < y + b; q += .07) d.r(x, q, a, .018, 'rgba(70,64,54,.28)'); }
    else if (o.cor) { const w = a * o.cor; d.r(x, y, w, b, CORT[o.c || 0]); for (let q = x + .05; q < x + w - .01; q += .09) d.r(q, y, .02, b, 'rgba(70,64,54,.2)'); }
    if (o.luz) { d.luz(x, y, a, b, o.luz); if (o.per) d.luz(x, y + b * (1 - o.per), a, b * o.per, '#b98f5c'); else if (o.cor) d.luz(x, y, a * o.cor, b, '#c39a66'); } };
  const vent = (k, w, h, n, trav) => { for (let v = 0; v < 4; v++) A.add(k + v, w, h, 72, d => { d.rr(0, 0, w, h, AL); const g = .045, pw = (w - g * (n + 1)) / n, luz = v === 3 ? LZ[(R() * 4) | 0] : v === 2 && R() < .5 ? LZ[3] : 0; for (let q = 0; q < n; q++) { const o = v === 0 ? {} : v === 1 ? { per: .25 + R() * .4, c: (R() * 3) | 0 } : { cor: (q + v) % 2 ? .75 : .35, c: (R() * 2) | 0 }; o.luz = luz; const x = g + q * (pw + g); if (trav) { vidrio(d, x, h * .3, pw, h * .7 - g, o); vidrio(d, x, g, pw, h * .3 - g * 2, { luz }); } else vidrio(d, x, g, pw, h - g * 2, o); } }); };
  vent('m', 1.5, 1.5, 2); vent('a', 1.5, 2, 2, 1); vent('c', .9, .95, 1); vent('g', 2.1, 1.7, 3); vent('l', 2.4, 2.15, 3, 1); vent('r', .55, .95, 1);
  /* puerta-ventana de balcón */
  for (let v = 0; v < 4; v++) A.add('b' + v, 3.2, 2.75, 60, d => { d.rr(0, 0, 3.2, 2.75, '#b9b4ab'); d.r(0, 2.45, 3.2, .3, '#99948b'); d.rr(.2, 0, 2.8, 2.4, '#8f9291'); const luz = v === 3 ? LZ[1] : v === 2 ? LZ[0] : 0; for (let q = 0; q < 4; q++) vidrio(d, .25 + q * .69, .05, .63, 2.3, { cor: (q + v) % 3 === 0 ? 1 : 0, c: v % 2, luz: v === 2 && q > 1 ? 0 : luz }); });
  /* un piso de la torre de vidrio: dos hojas de ancho y tres de alto; la escalera se adivina detrás */
  for (let v = 0; v < 3; v++) A.add('t' + v, 3.5, HP, 72, d => { d.rr(0, 0, 3.5, HP, '#8f9494'); for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const x = .06 + i * 1.72, y = .04 + j * HP / 3, a = 1.64, b = HP / 3 - .08; d.grad(x, y, a, b, i ? '#5f727c' : '#6b7f89', i ? '#2c383f' : '#35434b'); if (v < 2) d.luz(x, y, a, b, v ? '#6f6a5c' : '#c9b689'); } for (let q = 0; q < 9; q++) d.linea(.1 + q * .37, q * .38 % HP, .1 + (q + 1) * .37, (q + 1) * .38 % HP > q * .38 % HP ? (q + 1) * .38 % HP : HP, 'rgba(210,214,212,.16)', .06); d.r(0, HP - .16, 3.5, .1, 'rgba(180,184,182,.35)'); });
  /* vitrales de la portería: retícula de aluminio oscuro */
  const reja = (k, w, h, nx, ny, luz) => A.add(k, w, h, 60, d => { d.rr(0, 0, w, h, '#33312f'); const pw = w / nx, ph = h / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { d.grad(i * pw + .035, j * ph + .035, pw - .07, ph - .07, '#4d5b61', '#1b2226'); if (luz) d.luz(i * pw + .035, j * ph + .035, pw - .07, ph - .07, (i + j) % 3 ? luz : '#d9ae74'); } });
  reja('v0', 4.6, 3.1, 5, 3, '#c8a26c'); reja('v1', 4.8, 3.9, 4, 3, '#c8a26c'); reja('v2', 2, 1.1, 3, 1, 0); reja('v3', 2, 1.1, 3, 1, '#e8c996');
  A.add('pta', 3.6, 3.1, 80, d => { d.rr(0, 0, 3.6, 3.1, '#2a2322'); for (const [x, a] of [[.08, .8], [.94, .84], [1.82, .84], [2.72, .8]]) { d.grad(x, .06, a, 2.35, '#4a565b', '#20272a'); d.luz(x, .06, a, 2.35, '#e0bd86'); d.grad(x, 2.5, a, .52, '#55636a', '#333d42'); d.luz(x, 2.5, a, .52, '#c8a26c'); } for (const x of [1.7, 1.87]) d.rr(x, .8, .05, .9, '#c9c6bd'); });
  A.add('rej', 2.6, 1.2, 64, d => { d.rr(0, 0, 2.6, 1.2, '#22262a'); for (let x = 0; x < 2.6; x += .13) d.r(x, 0, .035, 1.2, '#cfd0ce'); for (const y of [0, .58, 1.16]) d.r(0, y, 2.6, .04, '#cfd0ce'); });
  A.add('per', 3, 1.1, 64, d => { d.rr(0, 0, 3, 1.1, '#17191b'); for (let y = .03; y < 1.1; y += .13) { d.r(0, y, 3, .075, '#dad8d2'); d.r(0, y, 3, .02, '#9c9a94'); } });
  A.add('boca', 3.2, 2.45, 64, d => { d.rr(0, 0, 3.2, 2.45, '#0f1113'); d.grad(.1, 0, 3, 2.35, '#0c0d0f', '#26282a'); d.r(.1, 0, .35, 2.35, '#1d1f21'); d.r(1.2, 1.9, .9, .07, '#e9efe8'); d.luz(1.2, 1.9, .9, .07, '#eef4ff'); d.luz(.3, .1, 2.6, 1.7, '#2b2d2c'); d.r(0, 2.3, 3.2, .15, '#e2b51d'); for (let x = 0; x < 3.2; x += .5) d.r(x, 2.3, .25, .15, '#1c1c1c'); });
  /* el nombre: minúsculas de metal gris con el retoño sobre la última letra */
  A.add('nom', 3.3, 1.35, 150, d => { const T = (c, dx, col) => { c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '600 ' + Math.round(.74 * d.sy) + 'px ' + PALO; c.fillText('pinamar', d.X(1.62) + dx, d.Y(.5) + dx); }; T(d.c, 2, 'rgba(60,56,52,.4)'); T(d.c, 0, '#5d6164'); T(d.e, 0, '#8d8f8c');
    for (const [c, col] of [[d.c, '#6f8a5c'], [d.e, '#55644a']]) { c.fillStyle = col; for (const [x, y, r] of [[2.86, 1.12, -.7], [3.03, 1.14, .6]]) { c.beginPath(); c.ellipse(d.X(x), d.Y(y), .13 * d.sx, .055 * d.sy, r, 0, 6.29); c.fill(); } c.fillRect(d.X(2.94), d.Y(1.1), .02 * d.sx, .12 * d.sy); }
    d.texto('Apartamentos', 1.62, .16, .22, '#5d6164', '500', PALO); });
  A.add('dir', 2.4, .36, 150, d => d.texto('Calle 3A N.º 20-70', 1.2, .08, .25, '#5f6366', '600', PALO));
  A.add('foco', .5, .5, 64, d => { d.c.fillStyle = '#f6f2e6'; d.c.beginPath(); d.c.arc(d.X(.25), d.Y(.25), .2 * d.sx, 0, 6.29); d.c.fill(); d.e.fillStyle = '#ffe6b8'; d.e.beginPath(); d.e.arc(d.X(.25), d.Y(.25), .2 * d.sx, 0, 6.29); d.e.fill(); });
  /* marcas del piso */
  A.add('nop', 1.7, 1.7, 80, d => { d.rr(0, 0, 1.7, 1.7, '#26272a'); d.aro(.85, .85, .66, '#e8e6e0', .1); d.texto('P', .85, .45, 1.1, '#e8e6e0', '800', PALO); d.linea(.4, 1.3, 1.3, .4, '#e8e6e0', .11); });
  A.add('raya', 3, 3, 40, d => { for (let q = -3; q < 3; q += .9) d.linea(q, 0, q + 3, 3, '#d9ab22', .15); });
  A.add('tope', 3.2, .4, 64, d => { for (let q = 0; q < 8; q++) d.rr(q * .4, 0, .4, .4, q % 2 ? '#1d1d1e' : '#e0b01e'); });
  return A;
}

/* ───────── geometría ───────── */
const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
const uvz = z => (z - Z1) / HP;
const pano = (B, F, s0, s1, e, z0, z1, col) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / HP, uvz(z0), s1 / HP, uvz(z0), s1 / HP, uvz(z1), s0 / HP, uvz(z1)], col);
const plano = (B, F, s0, s1, e0, e1, z, col) => B.quad(P3(F, s0, e1, z), P3(F, s1, e1, z), P3(F, s1, e0, z), P3(F, s0, e0, z), [s0 / 3, e1 / 3 + .3, s1 / 3, e1 / 3 + .3, s1 / 3, e0 / 3 + .3, s0 / 3, e0 / 3 + .3], col);
const canto = (B, F, s, ea, eb, z0, z1, col) => B.quad(P3(F, s, ea, z0), P3(F, s, eb, z0), P3(F, s, eb, z1), P3(F, s, ea, z1), [ea / HP, uvz(z0), eb / HP, uvz(z0), eb / HP, uvz(z1), ea / HP, uvz(z1)], col);
const caj = (B, F, s0, s1, e0, e1, z0, z1, col) => { pano(B, F, s0, s1, e1, z0, z1, col); canto(B, F, s0, e0, e1, z0, z1, col); canto(B, F, s1, e1, e0, z0, z1, col); plano(B, F, s0, s1, e0, e1, z1, col); plano(B, F, s1, s0, e0, e1, z0, col); };
const pon = (B, A, F, k, s0, s1, z0, z1, e) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), A.uv(k));

export function buildPinamar() {
  if (!PINM.ready) return; const O = new Obra('pinamar'), A = calcas(), cal = A.mat(.95), D = O.buf(cal, false, 1), R = rnd(3042);
  TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  /* estuco blanco: una vuelta de textura es un piso, con su dilatación y los chorreados del aguacero */
  const est = new THREE.MeshStandardMaterial({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#faf9f6'; c.fillRect(0, 0, w, h); const r = rnd(77); for (let k = 0; k < 420; k++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.013)' : 'rgba(255,255,255,.04)'; c.fillRect(r() * w, r() * h, 2 + r() * 10, 3 + r() * 40); } for (let k = 0; k < 16; k++) { const x = r() * w, a = 20 + r() * 70, g = c.createLinearGradient(0, 4, 0, 4 + a); g.addColorStop(0, 'rgba(90,84,74,.07)'); g.addColorStop(1, 'rgba(90,84,74,0)'); c.fillStyle = g; c.fillRect(x, 4, 2 + r() * 5, a); } c.fillStyle = 'rgba(70,66,60,.2)'; c.fillRect(0, h - 3, w, 2); })), vertexColors: true, roughness: .88, side: THREE.DoubleSide }), B = O.buf(est);
  const verde = O.buf(new THREE.MeshStandardMaterial({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#4d7a2c'; c.fillRect(0, 0, w, h); const r = rnd(9), K = ['#6f9f3a', '#3c6624', '#8ab94a', '#2f5520']; for (let k = 0; k < 900; k++) { c.fillStyle = K[(r() * 4) | 0]; c.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); } })), vertexColors: true, roughness: .95, side: THREE.DoubleSide }), false);
  const piso = new THREE.MeshStandardMaterial({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#aaa69d'; c.fillRect(0, 0, w, h); const r = rnd(5); for (let k = 0; k < 5200; k++) { c.fillStyle = r() < .5 ? 'rgba(60,58,52,.09)' : 'rgba(235,232,222,.09)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } for (let k = 0; k < 7; k++) { const x = r() * w, y = r() * h, q = 12 + r() * 34, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(50,46,42,.13)'); g.addColorStop(1, 'rgba(50,46,42,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } c.fillStyle = 'rgba(52,50,46,.55)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); })), roughness: .93, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const agua = O.S.agua, al = (pre, ns) => pre + (ns === undefined ? (R() < .3 ? 3 : (R() * 3) | 0) : ns);

  /* 1. los muros con sus vanos. vs: columnas [s0, s1, k0, k1, tipo, alféizar, dintel, opciones], con el vidrio metido en el muro */
  const vano = (F, e, s0, s1, a, b, key, d, o) => { const t = o && o.col || HUE; pon(D, A, F, key, s0, s1, a, b, e - d); canto(B, F, s0, e, e - d, a, b, t); canto(B, F, s1, e - d, e, a, b, t); plano(B, F, s1, s0, e - d, e, b, SOM); plano(B, F, s0, s1, e - d, e, a, t);
    if (!(o && o.bal)) { if (s1 - s0 > .8) caj(B, F, s0 - .06, s1 + .06, e, e + .07, a - .09, a, HUE); return; }
    const q = o.bal, p = q.p, z = a, m = q.m === undefined ? .12 : q.m; caj(B, F, s0 - m, s1 + m, e, e + p, z - .26, z, q.col === BLA ? HUE : q.col); caj(B, F, s0 - m, s1 + m, e + p - .13, e + p, z, z + 1.02, q.col); for (const [u, v] of [[s0 - m, s0 - m + .13], [s1 + m - .13, s1 + m]]) caj(B, F, u, v, e, e + p - .13, z, z + 1.02, q.col); caj(B, F, s0 - m - .03, s1 + m + .03, e + p - .17, e + p + .04, z + 1.02, z + 1.08, q.col === BLA ? HUE : CAO); };
  const muro = (F, e, sa, sb, z0, z1, vs, col) => { const L = vs.slice().sort((a, b) => a[0] - b[0]); let s = sa; col = col || BLA;
    for (const [s0, s1, L0] of L) { if (s0 > s + .001) pano(B, F, s, s0, e, z0, z1, col); let z = z0; for (const [a, b, key, d, o] of L0) { if (a > z + .001) pano(B, F, s0, s1, e, z, a, col); vano(F, e, s0, s1, a, b, key, d, o); z = b; } if (z < z1) pano(B, F, s0, s1, e, z, z1, col); s = s1; }
    if (s < sb) pano(B, F, s, sb, e, z0, z1, col); };
  /* una columna de ventanas en los pisos k0…k1; en los de bal, puerta-ventana con balcón */
  const col = (sc, w, alf, h, tipo, k0, k1, bal) => [sc - w / 2, sc + w / 2, (() => { const o = []; for (let k = k0; k <= k1; k++) { const z = zk(k); if (bal && bal.ks.includes(k)) o.push([z + .02, z + 2.5, al('b'), .25, { bal: bal }]); else if (alf !== null) o.push([z + alf, z + alf + h, al(tipo), .16]); } return o; })()];
  const balc = (s0, s1, k0, k1, o) => [s0, s1, (() => { const v = []; for (let k = k0; k <= k1; k++) v.push([zk(k) + .02, zk(k) + 2.95, al('b'), o.d || 1.5, { bal: { p: o.p === undefined ? .35 : o.p, col: o.col || BLA, m: o.m }, col: o.int || HUE }]); return v; })()];
  const pie = F => Math.min(suelo(F.a[0], F.a[1]), suelo(F.b[0], F.b[1])) - 1;
  const ZB = Z1 - .55;                                      /* el dintel de la portería: de aquí para arriba, los pisos */

  /* 1a. ala sur, frente del parqueadero: el cuerpo saliente y, hacia la esquina, el paño metido */
  { const F = cara(0), sal = [8, 10, 12, 14], bg = { ks: sal, p: .95, col: CAF, m: .35 };
    muro(F, 0, 0, F.L, ZB, ZR, [col(6.6, 2.4, .35, 2.15, 'l', 1, NP, bg), col(3.7, .9, .95, .95, 'c', 1, NP)]);
    for (const [a, b] of [[F.L - .42, F.L], [4.75, 5.1]]) caj(B, F, a, b, 0, .22, ZB, ZR + .25, BLA);      /* el marco blanco que recoge las ventanas grandes */
    caj(B, F, 4.75, F.L, 0, .22, ZR - .55, ZR + .25, BLA);
    canto(B, F, F.L, 0, -1.05, 1439, ZR, BLA);
    const N = cara(2); muro(N, 0, 0, N.L, ZB, ZR, [col(1.75, 2.1, .35, 2.15, 'l', 1, 17), col(4.1, 1.5, .95, 1.5, 'm', 1, NP), col(5.75, .9, .95, .95, 'c', 1, NP)]);
    /* el cajón café de los dos últimos pisos */
    { const z = zk(18) - .35, s0 = .35, s1 = 3.15; caj(B, N, s0, s1, 0, .8, z, zk(20) + .1, CAF); for (const k of [18, 19]) pon(D, A, N, al('l'), s0 + .25, s1 - .25, zk(k) + .4, zk(k) + 2.6, .83); }
    /* planta baja: los ventanales de la portería detrás de la jardinera café */
    muro(F, 0, 0, F.L, 1438, ZB, [[2.9, 7.5, [[ZL + .35, ZL + 3.6, 'v0', .3, {}]]]]); muro(N, 0, 0, N.L, 1438, ZB, [[.9, 5.5, [[ZL + .35, ZL + 3.6, 'v0', .3, {}]]]]);
    for (const [Q, a, b, e] of [[F, 1.2, F.L, 0], [N, .1, N.L - .3, 0]]) { caj(B, Q, a, b, e + .25, e + 1.45, ZP - .5, ZL + .15, CAF); plano(verde, Q, a + .1, b - .1, e + .35, e + 1.35, ZL + .17, C('#8f6d4c'));
      for (let s = a + .25; s < b - .2; s += .34) { const n = 6; for (let i = 0; i < n; i++) { const g = i / n * 6.283 + R(), l = .55 + R() * .45, c = Q.pt(s, e + .85), t = [c[0] + Math.cos(g) * .2, c[1] + Math.sin(g) * .2], w = [-Math.sin(g) * .035, Math.cos(g) * .035], z = ZL + .15; verde.tri([c[0] - w[0], c[1] - w[1], z], [c[0] + w[0], c[1] + w[1], z], [t[0], t[1], z + l], null, i % 2 ? C('#a8c77a') : C('#7fa35a')); }
        if (R() < .6) { const c = Q.pt(s + .12, e + 1.2); box(O.parts, c, ZL + .3 + R() * .2, .16, .16, .14, F.d, rojo(), false); } } } }

  /* 1b. la torre de vidrio de la esquina, entre dos aletas café */
  { const F = cara(3), a = (F.L - 3.5) / 2; pano(B, F, 0, F.L, -.35, 1438, ZR, HUE); const z0 = ZL + .25; pano(B, F, a, a + 3.5, .02, 1438, z0, CAF);
    let k = 0; for (let z = z0; z < ZR - .4; z += HP, k++) { const z1 = Math.min(z + HP, ZR - .35); pon(D, A, F, 't' + (k % 4 === 1 ? 0 : k % 3 === 0 ? 1 : 2), a, a + 3.5, z, z1, .05); }
    for (let z = z0; z < ZR; z += HP / 3) caj(B, F, a, a + 3.5, .05, .13, z - .035, z + .035, C('#a5a8a7')); caj(B, F, F.L / 2 - .045, F.L / 2 + .045, .05, .15, z0, ZR - .35, C('#a5a8a7'));
    for (const s of [a - .3, a + 3.2]) caj(B, F, s, s + .6, -.4, .55, 1438, ZR + 1.35, CAF); caj(B, F, a + .3, a + 3.2, -.4, .3, ZR - .4, ZR + .5, BLA); }

  /* 1c. ala norte, frente del oriente */
  const FE = cara(4), bn = { ks: [7, 9, 11, 13], p: .95, col: CAF, m: .1 };
  { const F = FE, L = F.L; muro(F, 0, 0, L, ZB, ZR, [col(6.9, 1.5, .95, 1.5, 'm', 1, NP), col(8.95, 1.5, .5, 2, 'a', 1, NP), col(10.65, .9, .8, .95, 'c', 1, NP), col(13.75, 1.9, .95, 1.5, 'm', 1, NP, bn), col(16.3, 1.6, .5, 2, 'a', 1, NP, bn), col(20.2, 2.1, .85, 1.7, 'g', 1, NP)]);
    caj(B, F, 11.85, 11.97, 0, .05, ZB, ZR, HUE);
    /* el machón: ancho abajo, con chaflán, y angosto arriba */
    const zc = zk(8); caj(B, F, 17.65, 18.75, 0, .5, ZB, zc, BLA); caj(B, F, 17.95, 18.45, 0, .32, zc, ZR + .25, BLA); B.quad(P3(F, 17.65, .5, zc), P3(F, 18.75, .5, zc), P3(F, 18.45, .32, zc + .9), P3(F, 17.95, .32, zc + .9), null, BLA); B.quad(P3(F, 17.65, 0, zc), P3(F, 17.65, .5, zc), P3(F, 17.95, .32, zc + .9), P3(F, 17.95, 0, zc + .9), null, BLA); B.quad(P3(F, 18.75, .5, zc), P3(F, 18.75, 0, zc), P3(F, 18.45, 0, zc + .9), P3(F, 18.45, .32, zc + .9), null, BLA);
    const q = cara(5); pano(B, q, 0, q.L, 0, 1438, ZR, BLA); const F6 = cara(6); muro(F6, 0, 0, F6.L, 1438, ZR, [col(1.05, 1.4, 1, .8, 'c', 1, NP)]); }
  /* las lengüetas de balcón que unen las dos ventanas de los pisos 7, 9, 11 y 13 */
  for (const k of bn.ks) { const z = zk(k); caj(B, FE, 14.75, 15.45, .82, .95, z - .24, z + 1.02, CAF); }

  /* 1d. testero norte: la franja café y las ventanas de rendija */
  { const F = cara(7); muro(F, 0, 0, F.L, 1436, ZR, [col(1.6, .55, 1.1, .95, 'r', 1, NP), col(8.4, .9, 1, .95, 'c', 17, NP), col(10.6, .9, 1, .95, 'c', 17, NP)]); caj(B, F, 4, 5.6, 0, .16, 1444, ZR - 4.6, CAF); }

  /* 1e. el poniente, de norte a sur: machón ciego con el marco que asoma, y los balcones blancos */
  /* primer piso que asoma sobre la ladera en cada paño */
  const kb = F => { const z = Math.max(suelo(...F.pt(0, .6)), suelo(...F.pt(F.L / 2, .6)), suelo(...F.pt(F.L, .6))) + .35; let k = -4; while (zk(k) < z) k++; return k; }, liso = (i, c) => { const F = cara(i); pano(B, F, 0, F.L, 0, pie(F), ZR, c || BLA); };
  liso(8); for (const i of [9, 11, 12, 13, 15, 16, 18, 21, 23, 24]) liso(i, i > 19 ? CAF : BLA);
  { const F = cara(8), z = ZR + 3.4; caj(B, F, 0, .5, -.5, 0, ZR - .2, z, BLA); caj(B, F, F.L - .5, F.L, -.5, 0, ZR - .2, z, BLA); caj(B, F, 0, F.L, -.5, 0, z - .55, z, BLA); }
  { const F = cara(10); muro(F, 0, 0, F.L, pie(F), ZR, [balc(.35, F.L - .3, kb(F), NP, {})]); }
  { const F = cara(14); muro(F, 0, 0, F.L, pie(F), ZR, [balc(.45, 3.4, kb(F), NP, { p: .5, m: .1 }), balc(3.6, F.L - .4, kb(F), NP, { p: .5, m: .1 })]); }
  { const F = cara(17); muro(F, 0, 0, F.L, pie(F), ZR, [col(1.35, 1.5, .95, 1.5, 'm', kb(F), NP), col(3.5, 1.5, .95, 1.5, 'm', kb(F), NP)]); }
  { const F = cara(19); muro(F, 0, 0, F.L, pie(F), ZR, [balc(.4, 3.9, kb(F), NP, { p: .5, m: .1 }), balc(4.15, 6.3, kb(F), NP, { p: .5, m: .1 }), col(7.7, 1.5, .95, 1.5, 'm', kb(F), NP)]); }
  /* el cuerpo café del suroccidente, algo más alto que la cubierta */
  { const F = cara(20); muro(F, 0, 0, F.L, pie(F), ZR + 1.6, [col(1.9, 1.5, .95, 1.5, 'm', kb(F), NP)], CAF); const H = cara(22); muro(H, 0, 0, H.L, pie(H), ZR + 1.6, [col(1.9, 2.1, .85, 1.7, 'g', kb(H), NP)], CAF); for (const i of [21, 23, 24]) { const q = cara(i); pano(B, q, 0, q.L, 0, ZR, ZR + 1.6, CAF); } const Q = [PT[20], PT[21], PT[22], PT[23], PT[24], [3957, 1886.5], [3956, 1890.6]]; O.tapa(Q, null, ZR + 1.2, est, 3, caja(Q), CAO); const q1 = lado(Q[5], Q[6]), q0 = lado(Q[4], Q[5]), q2 = lado(Q[6], Q[0]); for (const q of [q0, q1, q2]) pano(B, q, 0, q.L, 0, ZC, ZR + 1.6, CAF); }

  /* 1f. el sur, sobre la terraza: machones blancos y, entre ellos, tres pilas de balcones hundidos */
  const kT = (z1, key) => [ZTE + .05, z1, key, .5, {}];
  for (const [i, a, b] of [[25, 0, 0], [26, .7, .7], [28, .8, .8], [32, .7, .6]]) { const F = cara(i), z = pie(F); if (i === 25) { muro(F, 0, 0, F.L, z, ZR, [col(2.4, 2.1, .85, 1.7, 'g', 1, NP)]); continue; } const c = balc(a, F.L - b, 1, NP, { d: 1.7, p: .15, m: 0, int: C('#8d837c') }); c[2].unshift(kT(ZTE + 3.1, 'v1')); muro(F, 0, 0, F.L, z, ZR, [c]); for (const s of [0, F.L - .4]) caj(B, F, s, s + .4, 0, .45, z, ZR + .5, BLA); }
  for (const i of [27, 29, 31, 34, 36]) liso(i); { const F = cara(30); muro(F, 0, 0, F.L, pie(F), ZR, [col(1.45, 1.5, .95, 1.5, 'm', 0, NP)]); }
  { const F = cara(33); muro(F, 0, 0, F.L, pie(F), ZR, [col(1.8, 1.5, .95, 1.5, 'm', 1, NP), col(4.4, 1.5, .5, 2, 'a', 1, NP)]); const H = cara(35); muro(H, 0, 0, H.L, pie(H), ZR, [col(2.1, 1.5, .95, 1.5, 'm', 1, NP)]); const J = cara(37); muro(J, 0, 0, J.L, pie(J), ZR, [col(1.8, .9, .95, .95, 'c', 1, NP)]); }

  /* 2. la cubierta: placa, antepechos por dentro, la caja de los ascensores con sus tanques, y las antenas */
  O.tapa(PT, null, ZC, est, 3, caja(PT), LOS); for (let i = 0; i < PT.length; i++) { const F = cara(i); if (i > 19 && i < 25 || F.L < .5) continue; const G1 = lado(F.pt(F.L, -.18), F.pt(0, -.18)); pano(B, G1, 0, G1.L, 0, ZC, ZR, HUE); plano(B, F, 0, F.L, -.18, .05, ZR, PIE); }
  { const d = FE.d, c = [3965.4, 1902.5]; box(O.parts, c, ZC - .1, 9.5, 6.4, 3.5, d, O.M.blanco); box(O.parts, c, ZC + 3.4, 9.9, 6.8, .22, d, O.M.hormigon); box(O.parts, [c[0] - .6, c[1] - 1.4], ZC + 3.6, 4.4, 3.6, 1.9, d, O.M.blanco); const F = lado([c[0] + d[1] * 3.21 - d[0] * 4.7, c[1] - d[0] * 3.21 - d[1] * 4.7], [c[0] + d[1] * 3.21 + d[0] * 4.7, c[1] - d[0] * 3.21 + d[1] * 4.7]); pon(D, A, F, 'per', 1, 3.6, ZC + 1.6, ZC + 2.6, .03); pon(D, A, F, 'per', 5.4, 8, ZC + 1.6, ZC + 2.6, .03);
    for (const [x, y] of [[3963, 1911.5], [3966, 1912.3]]) { cyl(O.parts, [x, y], ZC, .95, .85, 1.5, O.M.gris || O.M.hormigon, 14); } for (const [x, y, h] of [[3966.6, 1899.6, 6.5], [3963.6, 1905.6, 5]]) cyl(O.parts, [x, y], ZC + 3.5, .05, .03, h, O.M.poste, 5, false); box(O.parts, [3975.5, 1880.5], ZC - .1, 5, 4, 2.4, F0.d, O.M.blanco); }

  /* 3. la entrada */
  { const F = FE, zS = 1446.65, s0 = .9, s1 = 15.9, em = 2.65;
    /* 3a. marquesina: placa honda de canto inclinado que sube hacia el norte, con sus luces */
    const zt = s => lerp(1447.75, 1448.45, (s - s0) / (s1 - s0)), et = em + .45; B.quad(P3(F, s0, em, zS), P3(F, s1, em, zS), P3(F, s1, et, zt(s1)), P3(F, s0, et, zt(s0)), null, BLA); B.quad(P3(F, s0, et, zt(s0)), P3(F, s1, et, zt(s1)), P3(F, s1, 0, zt(s1)), P3(F, s0, 0, zt(s0)), null, HUE); plano(B, F, s1, s0, 0, em, zS, C('#e6e2da'));
    for (const [s, k] of [[s0, 1], [s1, 0]]) { const q = [P3(F, s, 0, zS), P3(F, s, em, zS), P3(F, s, et, zt(s)), P3(F, s, 0, zt(s))]; if (k) B.quad(...q, null, BLA); else B.quad(q[1], q[0], q[3], q[2], null, BLA); }
    for (let s = 1.8; s < s1; s += 1.85) for (const e of [.8, 1.9]) D.quad(P3(F, s + .2, e - .2, zS - .02), P3(F, s - .2, e - .2, zS - .02), P3(F, s - .2, e + .2, zS - .02), P3(F, s + .2, e + .2, zS - .02), A.uv('foco'));
    /* 3b. el muro de la portería: el nombre, la puerta de vidrio con su dintel café y el ventanal */
    muro(F, 0, 0, F.L, 1438, ZB, [[5.7, 9.3, [[ZL + .02, ZL + 3.12, 'pta', .45, { col: CAF }]]], [10.2, 15, [[ZL + .45, ZL + 4.35, 'v1', .3, {}]]]]); caj(B, F, 5.5, 9.5, 0, .3, ZL + 3.12, zS, CAF);
    caj(B, F, .9, 5.1, .02, .34, ZP - .4, ZL + 3.3, BLA); pon(D, A, F, 'nom', 1, 4.9, ZL + 1.2, ZL + 2.8, .37); pon(D, A, F, 'dir', 1.75, 4.15, ZL + .72, ZL + 1.08, .37);
    /* 3c. descanso, cinco gradas, baranda y la rampa del norte */
    const M = O.M.poste; caj(B, F, 5.3, 15.6, .02, 2.2, ZP - .8, ZL, BEI); for (let q = 0; q < 4; q++) caj(B, F, 5.3, 9.7, 2.2 + q * .33, 2.2 + (q + 1) * .33, ZP - .8, ZL - .18 * (q + 1), BEI);
    { const e0 = 2.2, e1 = 3.45, r0 = 9.85, r1 = 15.6, zf = zPark(...F.pt(r1, 3)) + .05; B.quad(P3(F, r0, e1, ZL), P3(F, r1, e1, zf), P3(F, r1, e0, zf), P3(F, r0, e0, ZL), null, BEI); B.quad(P3(F, r0, e1, ZP - .8), P3(F, r1, e1, ZP - .8), P3(F, r1, e1, zf), P3(F, r0, e1, ZL), null, BLA); canto(B, F, r0, e0, e1, ZP - .8, ZL, BLA);
      const bar = (pts) => { for (const h of [.5, .92]) for (let k = 1; k < pts.length; k++) beam(O.parts, [pts[k - 1][0], pts[k - 1][1], pts[k - 1][2] + h], [pts[k][0], pts[k][1], pts[k][2] + h], .045, .045, M, false); for (const p of pts) cyl(O.parts, p, p[2], .028, .028, .95, M, 6, false); };
      const rr = [0, .25, .5, .75, 1].map(t => P3(F, lerp(r0 + .1, r1, t), e1 - .08, lerp(ZL, zf, t))); bar(rr); bar([P3(F, 9.75, 2.25, ZL), P3(F, 9.75, 3.5, ZP + .12)]); bar([P3(F, 5.35, 2.25, ZL), P3(F, 5.35, 3.5, ZP + .12)]); bar([0, .33, .66, 1].map(t => P3(F, lerp(r0 + 1, r1, t), e0, ZL))); }
    /* 3d. el abanico de varas café, de la jardinera al cielo raso */
    caj(B, F, .6, 5.1, 1.2, 3.1, ZP - .6, ZP + .62, BLA); plano(verde, F, .75, 4.95, 1.35, 2.95, ZP + .64, C('#6f7a48')); const vm = new THREE.MeshStandardMaterial({ color: 0x5f423d, roughness: .7 });
    for (let q = 0; q < 7; q++) beam(O.parts, P3(F, 3.95 + q * .13, 2.2 + (q % 2) * .18, ZP + .5), P3(F, 1.9 + q * .62, 2.15 + (q % 2) * .3, zS), .07, .07, vm);
    /* 3e. el cuerpo bajo que sigue hacia el norte */
    { const a = 16, b = 22.2, e = 1.25, z = 1445.6; muro(F, e, a, b, 1438, z, [[16.7, 18.7, [[ZL + 1.1, ZL + 2.2, 'v3', .15, {}]]], [19.6, 21.6, [[ZL + 1.1, ZL + 2.2, 'v2', .15, {}]]]]); canto(B, F, a, 0, e, 1438, z, BLA); canto(B, F, b, e, -2, 1438, z, BLA); plano(B, F, a, b, -2, e, z, LOS); caj(B, F, a, b, e - .02, e + .12, z - .3, z + .25, BLA);
      caj(B, F, 16, 21.5, e + .1, e + 1.1, 1438, zPark(...F.pt(19, 2)) + .5, CAF); plano(verde, F, 16.1, 21.4, e + .2, e + 1, zPark(...F.pt(19, 2)) + .52, C('#7d8a50')); } }

  /* 4. el garaje: cuerpo blanco bajo, la boca, la reja y las celosías */
  { const zt = 1445.1; for (let k = 0; k < 4; k++) { const F = lado(GAR[k], GAR[k + 1]), v = k === 0 ? [[.28, 3.48, [[ZG + .02, ZG + 2.47, 'boca', .5, {}], [ZG + 3.25, ZG + 4.45, 'rej', .15, {}]]]] : k === 2 ? [[1.2, 4.2, [[zt - 2.3, zt - 1.2, 'per', .15, {}]]], [6.6, 9.6, [[zt - 2.3, zt - 1.2, 'per', .15, {}]]]] : []; muro(F, 0, 0, F.L, pie(F) - .6, zt, v); caj(B, F, 0, F.L, -.15, .08, zt - .05, zt + .75, BLA); }
    O.tapa(GAR, null, zt, est, 3, caja(GAR), LOS);
    { const F = lado(GAR[0], GAR[1]), z = ZG + .04; D.quad(P3(F, .2, .9, z + .03), P3(F, 3.5, .9, z + .03), P3(F, 3.5, .5, z + .03), P3(F, .2, .5, z + .03), A.uv('tope')); }
    /* el muro blanco que acompaña la rampa por el norte y baja con ella */
    const W1 = lado([3973.2, 1921.3], [3980.4, 1921.8]), m = 6; for (let q = 0; q < m; q++) { const a = W1.L * q / m, b = W1.L * (q + 1) / m, h = s => 1442.9 - s * .16; for (const e of [0, .22]) B.quad(P3(W1, a, e, 1438), P3(W1, b, e, 1438), P3(W1, b, e, h(b)), P3(W1, a, e, h(a)), null, BLA); B.quad(P3(W1, a, .22, h(a)), P3(W1, b, .22, h(b)), P3(W1, b, 0, h(b)), P3(W1, a, 0, h(a)), null, HUE); } canto(B, W1, W1.L, .22, 0, 1438, 1441.75, BLA); }

  /* 5. la terraza curva de la piscina */
  { const Q = suave(CUR, 4), n = Q.length, P = [...Q, [3973, 1875.4], [3970.6, 1878.4], [3966, 1881.8], [3960.4, 1884.4]], PO = POOL.slice(); O.tapa(P, [PO.slice().reverse()], ZTE, est, 2.4, caja(P), C('#d8c9ad'));
    for (let k = 1; k < n; k++) { const F = lado(Q[k - 1], Q[k]), z0 = Math.min(suelo(...F.a), suelo(...F.b)) - 1; pano(B, F, 0, F.L, 0, z0, ZTE + .95, BLA); pano(B, lado(F.pt(F.L, -.16), F.pt(0, -.16)), 0, F.L, 0, ZTE, ZTE + .95, HUE); plano(B, F, -.03, F.L + .03, -.19, .05, ZTE + .97, PIE); caj(B, F, -.02, F.L + .02, 0, .14, ZTE - .5, ZTE - .1, HUE);
      for (const z of [ZTE - 3.6, ZTE - 7, ZTE - 10.4]) if (z > z0 + 2) { caj(B, F, -.02, F.L + .02, 0, .1, z - .35, z, HUE); if (k % 3) pon(D, A, F, 'per', .03, F.L - .03, z + 1.1, z + 2, .02); } }
    /* el vaso y el agua */
    for (let k = 0; k < PO.length; k++) { const a = PO[k], b = PO[(k + 1) % PO.length]; B.quad([a[0], a[1], ZTE - 1.6], [b[0], b[1], ZTE - 1.6], [b[0], b[1], ZTE], [a[0], a[1], ZTE], null, C('#7fc4d2')); } O.tapa(PO, null, ZTE - .17, agua, 4, caja(PO)); for (let k = 0; k < PO.length; k++) { const F = lado(PO[k], PO[(k + 1) % PO.length]); plano(B, F, -.05, F.L + .05, 0, .34, ZTE + .025, C('#efe9dc')); }
    const tela = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: .9, side: THREE.DoubleSide }), cafe = new THREE.MeshStandardMaterial({ color: 0x8b6a4c, roughness: .8 });
    for (const [x, y, u, v] of [[3963.6, 1879.8, .6, -.8], [3965.4, 1878.6, .6, -.8], [3967.2, 1877.3, .6, -.8], [3971.8, 1871.6, -.4, .9], [3973.2, 1872.6, -.4, .9]]) { box(O.parts, [x, y], ZTE + .28, 1.9, .62, .07, [u, v], tela); for (const t of [-.75, .75]) box(O.parts, [x + u * t, y + v * t], ZTE, .06, .55, .28, [u, v], cafe, false); beam(O.parts, [x - u * .5, y - v * .5, ZTE + .34], [x - u * 1, y - v * 1, ZTE + .85], .06, .6, tela, false); }
    for (const [x, y] of [[3966.6, 1878.9], [3972.9, 1871.2]]) { cyl(O.parts, [x, y], ZTE, .035, .035, 2.45, cafe, 6, false); const m = new THREE.Mesh(new THREE.ConeGeometry(1.45, .55, 8, 1, true), tela); m.position.set(x, ZTE + 2.5, -y); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); }
    /* la galería blanca que baja por el costado suroriental */
    { const F = cara(33), z = 1444.2; muro(F, 1.9, .2, F.L, pie(F) - 1, z, [[1.2, 3.2, [[z - 1.9, z - .8, 'v3', .12, {}]]]]); canto(B, F, .2, 0, 1.9, pie(F) - 1, z, BLA); canto(B, F, F.L, 1.9, 0, pie(F) - 1, z, BLA); plano(B, F, .1, F.L + .1, 0, 2.05, z + .02, LOS); } }

  /* 6. el parqueadero */
  O.losa(PK, null, .06, piso, 3, null, 1.6); O.cinta(CALLE, 2.9, .07, piso, 3);
  for (const e of [-2.98, 2.98]) { let u = null; for (let k = 1; k < CALLE.length; k++) { const F = lado(CALLE[k - 1], CALLE[k]), m = Math.max(1, Math.ceil(F.L / 4)); for (let q = k > 1 ? 0 : 1; q <= m; q++) { const c = F.pt(F.L * q / m, e), v = [c[0], c[1], suelo(c[0], c[1]) + .09]; if (u && Math.hypot(v[0] - u[0], v[1] - u[1]) > .4) beam(O.parts, u, v, .16, .2, O.M.hormigon, false); u = v; } } }
  { const N = PK.length, salta = new Set([16, 17, 18, 19, 20]); for (let k = 0; k < N; k++) { if (salta.has(k)) continue; const a = PK[k], b = PK[(k + 1) % N], F = lado(a, b), m = Math.max(1, Math.ceil(F.L / 2.5)); for (let q = 0; q < m; q++) { const s0 = F.L * q / m, s1 = F.L * (q + 1) / m, z = s => { const p = F.pt(s, .05); return zPark(p[0], p[1]); }, z0 = z(s0), z1 = z(s1); B.quad(P3(F, s0, 0, z0 - .1), P3(F, s0, 0, z0 + .17), P3(F, s1, 0, z1 + .17), P3(F, s1, 0, z1 - .1), null, PIE); B.quad(P3(F, s0, .16, z0 + .17), P3(F, s1, .16, z1 + .17), P3(F, s1, 0, z1 + .17), P3(F, s0, 0, z0 + .17), null, PIE); B.quad(P3(F, s0, .16, z0 - .1), P3(F, s1, .16, z1 - .1), P3(F, s1, .16, z1 + .17), P3(F, s0, .16, z0 + .17), null, PIE); } } }
  { const marca = (k, x, y, w, l, d) => { const n = [-d[1], d[0]], p = (u, v) => { const a = x + n[0] * u * w / 2 + d[0] * v * l / 2, b = y + n[1] * u * w / 2 + d[1] * v * l / 2; return [a, b, zPark(a, b) + .085]; }; D.quad(p(1, -1), p(-1, -1), p(-1, 1), p(1, 1), A.uv(k)); };
    for (const [x, y] of [[3978.4, 1901.6], [3979.9, 1905.2], [3981.2, 1908.8]]) marca('nop', x, y, 1.6, 1.6, [-.9, .43]); for (const y of [1895.5, 1898.5]) marca('raya', 3976 + (y - 1895.5) * .1, y - .6, 2.9, 2.9, [0, 1]); marca('raya', 3981.6, 1911.8, 2.6, 2.6, [0, 1]);
    const am = new THREE.MeshStandardMaterial({ color: 0xe2b21c, roughness: .6 }); for (const [x, y] of [[3974.7, 1901.4], [3976.2, 1903.9], [3977.7, 1906.4], [3979, 1909], [3979.4, 1911.8], [3979.4, 1914.4]]) { const z = zPark(x, y) + .05; cyl(O.parts, [x, y], z, .11, .11, .05, O.M.negro || O.M.poste, 8, false); cyl(O.parts, [x, y], z + .05, .045, .045, .78, am, 8); cyl(O.parts, [x, y], z + .5, .05, .05, .12, O.M.blanco, 8, false); }
    for (const [x, y, u, v] of [[3985.6, 1892.2, .1, -1], [3988.4, 1893.4, .2, -1], [3993.4, 1898.6, 1, -.3], [3994, 1901.8, 1, 0], [3991.4, 1911.4, 1, -.25]]) poner([x, y], [u, v], zPark(x, y) + .07); }
  /* la baranda negra del prado del norte, los muros del jardín del sur y las luces del lote */
  { const neg = O.M.poste, B1 = [[3981, 1922.4], [3984.4, 1920.9]], B2 = [[3990.4, 1919], [3994, 1918], [3996.4, 1914.4], [3995.4, 1907.4], [3998, 1906.2], [3998.2, 1899.6]]; for (const L of [B1, B2]) for (let k = 1; k < L.length; k++) { const F = lado(L[k - 1], L[k]), m = Math.max(1, Math.round(F.L / 1.6)), z = s => suelo(...F.pt(s, 0)); for (let q = 0; q < m; q++) { const s0 = F.L * q / m, s1 = F.L * (q + 1) / m; for (const h of [.25, .6, .95]) beam(O.parts, P3(F, s0, 0, z(s0) + h), P3(F, s1, 0, z(s1) + h), .04, .04, neg, false); cyl(O.parts, F.pt(s0, 0), z(s0) - .2, .03, .03, 1.2, neg, 6, false); } }
    const S = [[3984.9, 1884], [3988.8, 1884.2], [3990.6, 1889.2], [3994.8, 1892.2], [3998.3, 1899.4]]; for (let k = 1; k < S.length; k++) { const F = lado(S[k - 1], S[k]), z0 = Math.min(suelo(...F.a), suelo(...F.b)) - 1.2; caj(B, F, 0, F.L, -.1, .1, z0, ZP + .75, BLA); }
    for (const p of [[3997.2, 1903.2], [3985.4, 1920.9], [3989.6, 1888.4]]) O.farola(p, 4.2); }

  /* 7. jardines: los tres cipreses de la torre de vidrio, buganvilias, palmas y setos */
  const F3 = cara(3), pl = (p, h, e, z) => arbol(p[0], p[1], h, e, { z: z === undefined ? suelo(p[0], p[1]) : z });
  for (const [s, e, h] of [[.6, 1.5, 6.6], [2.1, 1.8, 7.4], [3.6, 1.5, 6.4]]) pl(F3.pt(s, e), h, 'vela');
  for (let s = .9; s < 5; s += .62) pl(FE.pt(s, 2.75), .75 + R() * .25, s > 3 ? 'flor' : 'mata', ZP + .55); for (let s = 16.4; s < 21.4; s += .75) pl(FE.pt(s, 1.85), .8 + R() * .3, R() < .5 ? 'flor' : 'duranta', zPark(...FE.pt(19, 2)) + .45);
  pl(FE.pt(15.8, 1.7), 2.1, 'robelini', ZP); pl([3988.4, 1887.2], 3.6, 'robelini'); pl([3986, 1886.2], 2.8, 'calistemo'); pl([3992.4, 1919.9], 4.6, 'ficus'); for (const [x, y] of [[3983, 1922.6], [3995.6, 1916.6], [3996.6, 1909.5], [3997, 1911.4]]) pl([x, y], 1.2, 'arbusto');
  for (const [x, y] of [[3957.6, 1880.6], [3974.4, 1871.8]]) pl([x, y], 2.6, 'robelini', ZTE);

  const g = O.fin(); G.scene.add(g); PINM.group = g; PINM.tri = O.tri; PINM.ready = true;
}
