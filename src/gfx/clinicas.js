/* Oval Médica (avenida Juan B. Gutiérrez 18-60) y Pinares Médica (calle 9 n.º 20-60), Pereira.
   · Oval Médica: la torre blanca de ocho pisos sobre su podio, el tambor de vidrio con corona de metal, el núcleo gris de ascensores, la placa
     blanca con «oval» en vertical, los tres marcos del costado sur y la vitrina de bandejas; abajo, el acceso en curva de la Clínica de Fracturas,
     la droguería, la marquesina de urgencias, la puerta del sótano y el parqueadero de grava que la separa del edificio vecino.
   · Pinares Médica: cinco pisos dentro de un marco blanco, el nicho rojo, las cintas de vidrio con persianas, el cajón de locales con toldos rojos,
     la entrada de urgencias por la carrera 20, los parqueaderos, la portería y la rampa del sótano.
   · Planta y emplazamiento: foto aérea; alturas, vanos y letreros: medidos sobre Street View (abril de 2024 y febrero de 2026) desde tres esquinas.
   Estimado: la fachada occidental y la trasera de Pinares Médica, los interiores, los niveles exactos de los parqueaderos, los carros y las matas. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { Obra, Mascara, dentro, caja, rnd, suelo } from './bloques.js';
import { cyl, beam } from './victoria.js';
import { lado, Lienzo, PALO, auto } from './coomnes.js';
import { arbol } from './arboles.js';
import { moto } from './calle.js';
import { JUAN } from './juanb.js';

export const CLI = { ready: false, group: null, tri: 0, ocultos: 0, carros: 0, arboles: 0 };
const PI = Math.PI, C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const BLA = C('#eeeeec'), BL2 = C('#dfe0df'), JUNTA = C('#b9bbbb'), GRI = C('#8b8f93'), GRO = C('#54585d'), CHA = C('#b7ada0'), CHO = C('#94897c'), NEG = C('#26282b'), PIS = C('#a9a9a6'), LOS = C('#c4c5c3'), CON = C('#a5a39c'), ROJ = C('#a8232b'), AMA = C('#e9b912'), CREM = C('#efe4c8');
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* los dos marcos: u a lo largo del oriente, v hacia el norte. En un paño, s corre de izquierda a derecha visto desde afuera y e sale del muro */
const marco = (O0, U) => { const V = [-U[1], U[0]], xy = (u, v) => [O0[0] + U[0] * u + V[0] * v, O0[1] + U[1] * u + V[1] * v]; return { xy, U, V, XY: Q => Q.map(p => xy(p[0], p[1])), FR: (a, b) => lado(xy(a[0], a[1]), xy(b[0], b[1])), uv: (x, y) => [(x - O0[0]) * U[0] + (y - O0[1]) * U[1], (x - O0[0]) * V[0] + (y - O0[1]) * V[1]] }; };
const OV = marco([3859.7, 2237.1], [.9877, -.1564]), PM = marco([3736.3, 2115.5], [.9848, -.1736]);

/* ───────── cotas ───────── */
const ZO = 1422.6, HO = 3.25, NO = 8, PO = 5.5, TO = PO + NO * HO;      /* Oval: acceso, alto de piso, pisos, podio y cubierta */
const DC = [39.5, 9], DR = 7.4, RC = 8.7;                                /* el tambor y su corona */
const POD = [[-9.2, -3.7], [32, -3.7], [36, .9], [41, 4], [41, 16.3], [35.4, 16.3], [35.4, 25.6], [-8.4, 26.9]];
const ZP = 1417.8, HP = 3.75, LP = 53, AP = 17;                          /* Pinares: plataforma, alto de piso, largo y ancho */
/* la explanada del frente de Oval sigue el andén, con el acceso a nivel */
const FRE = [[84, 1420.3], [92, 1421], [100, 1421.8], [106, 1422.5], [120, 1422.6], [130, 1423.6], [142, 1424.3]];
const frente = s => { let k = 1; while (k < FRE.length - 1 && FRE[k][0] < s) k++; const a = FRE[k - 1], b = FRE[k]; return lerp(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0]), 0, 1)); };
const RAM = [25.5, 35, -11.6, -4.4], ZR = 1415.3;                        /* boca del sótano de Pinares (u0, u1, v0, v1) */

/* ───────── explanadas ───────── */
export function padClinicas() {
  const oval = (x, y, z) => { const [u, v] = OV.uv(x, y); if (u < -22 || u > 62 || v < -9 || v > 46) return z;
    if (u < 34) { const d = Math.max(-9.2 - u, v - 26.5, 0); return v < -3.7 && u > -9.2 ? z : Math.min(z, ZO + 3.7 + .55 * d); }   /* el podio queda metido en la ladera */
    const q = JUAN.st && JUAN.st(x, y, 60); if (!q) return z; const f = frente(q[0]), d = Math.max(0, v - 25.6), k = smooth(7, 9.5, q[1]) * smooth(-7, -3.5, v) * (1 - smooth(50, 58, u)) * smooth(34, 35, u); return lerp(z, d > 0 ? Math.min(z, f + .6 * d) : f, k); };
  const pin = (x, y, z) => { const [u, v] = PM.uv(x, y); if (u < -12 || u > 42 || v < -42 || v > 64) return z;
    if (u > RAM[0] - 2.4 && u < 41.9 && v > RAM[2] - 3 && v < RAM[3] + 3.2) return u < 34 ? Math.min(z, ZR) : lerp(Math.min(z, ZR), z, smooth(34, 41.9, u));
    const du = Math.max(-4 - u, u - 31.5, 0), dv = Math.max(-5 - v, v - 57, 0), k = 1 - smooth(0, u > 31 ? 4.5 : 6, Math.hypot(du, dv)); let r = z;
    if (v < -5) { const e = Math.max(-12 - u, u - 20, 0, -36 - v), t = ZP + .035 * Math.max(0, 14 - u); r = lerp(z, t, 1 - smooth(0, 6, e)); }
    return lerp(r, ZP, k); };
  const P = W.pads = W.pads || [], pon = (x0, y0, x1, y1, f) => P.push({ x0, y0, x1, y1, calles: false, top: f, cut: f }); pon(3838, 2222, 3932, 2286, oval); pon(3715, 2068, 3782, 2182, pin); CLI.pad = true;
}

/* ───────── antes de levantar la ciudad ───────── */
const LOTE = [[-9.2, -3.9], [31, -3.9], [35, -4.4], [36.5, -12.4], [30, -13.2], [-9, -13.2]];      /* parqueadero de grava entre Oval y el vecino */
export function prepClinicas() {
  if (!CLI.pad || !W.cellPT || !W.bHide) return; let n = 0;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x < 3720 || x > 3925 || y < 2100 || y > 2275) continue; const o = OV.uv(x, y), p = PM.uv(x, y); if ((o[0] > -12 && o[0] < 55 && o[1] > -3 && o[1] < 31) || (p[0] > -11 && p[0] < 19 && p[1] > -2 && p[1] < 56)) { W.bHide[b] = 1; n++; } }
  const m = new Mascara(3700, 2060, 3940, 2290, 2); m.poli(OV.XY([[-10.5, -13.2], [36, -13.2], [54, -6], [54, 27], [-10.5, 28.5]]), 1); m.poli(PM.XY([[-4, -36], [20, -36], [36, -12], [33, 57], [-4, 57]]), 1); m.aplica(); CLI.ocultos = n; CLI.listo = n > 0;
}

/* ───────── calcas ───────── */
const LZ = ['#ffe7c2', '#f3f0e6', '#e6efff', '#ffdca8'];
const letras = (d, t, x, y, alto, col, est, luz, fam) => { for (const [c, k] of [[d.c, col], [d.e, luz === undefined ? col : luz]]) { if (!k) continue; c.fillStyle = k; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = (est || '700') + ' ' + Math.round(alto * d.sy) + 'px ' + (fam || PALO); c.fillText(t, d.X(x), d.Y(y)); } };
const cruz = (d, x, y, r, col, luz) => { for (const c of [d.c, d.e]) { c.fillStyle = c === d.c ? col : luz || col; c.fillRect(d.X(x - r / 3), d.Y(y + r), 2 * r / 3 * d.sx, 2 * r * d.sy); c.fillRect(d.X(x - r), d.Y(y + r / 3), 2 * r * d.sx, 2 * r / 3 * d.sy); } };
function vidrios() {
  const A = new Lienzo(2048, 2048), R = rnd(1860), Q = 60;
  const hojaV = (d, x, y, a, b, c0, c1, luz) => { d.grad(x, y, a, b, c0, c1); const c = d.c; c.save(); c.beginPath(); c.rect(d.X(x), d.Y(y + b), a * d.sx, b * d.sy); c.clip(); c.fillStyle = 'rgba(190,212,228,.10)'; const q = x + R() * a; c.beginPath(); c.moveTo(d.X(q), d.Y(y)); c.lineTo(d.X(q + a * .5), d.Y(y + b)); c.lineTo(d.X(q + a * .8), d.Y(y + b)); c.lineTo(d.X(q + a * .3), d.Y(y)); c.fill(); c.restore();
    if (luz) { d.luz(x, y, a, b, luz); d.r(x, y, a, b * .32, 'rgba(226,220,206,.24)'); for (let q = 0; q < 6; q++) d.luz(x, y + b * q / 6, a, b / 6 + .02, 'rgba(10,8,6,' + (.62 - q * .09) + ')'); for (let q = 0; q < 3; q++) d.luz(x + R() * a * .8, y, a * (.08 + R() * .16), b * (.2 + R() * .32), 'rgba(12,12,14,.55)'); d.luz(x, y + b * .84, a, b * .05, '#fffaf0'); } else if (R() < .35) d.r(x, y + b * (.45 + R() * .2), a, b * .4, 'rgba(196,202,204,.28)'); };
  const persiana = (d, x, y, a, b, col, paso) => { d.rr(x, y, a, b, col); for (let q = y + paso / 2; q < y + b; q += paso) { d.r(x, q, a, paso * .34, 'rgba(20,22,25,.45)'); d.r(x, q + paso * .34, a, paso * .16, 'rgba(255,255,255,.22)'); } };
  /* muro cortina del tambor y de los marcos: antepecho claro y dos hojas de vidrio oscuro. x0 a x3 apagados, x4 a x6 con luz, x7 con la hoja abierta */
  for (let k = 0; k < 8; k++) A.add('cw' + k, 1.3, 3.25, Q, d => { const l = k > 3 && k < 7 ? LZ[k - 4] : 0; d.rr(0, 0, 1.3, 3.25, '#2a3036'); d.grad(.03, .05, 1.24, .72, '#5d6871', '#49545d'); hojaV(d, .03, .82, 1.24, 1.36, '#33424e', '#18222b', l); hojaV(d, .03, 2.23, 1.24, .95, '#41525f', '#2b3944', l); if (k === 7) { d.r(.03, .82, 1.24, .62, '#0b0f13'); d.r(.03, 1.42, 1.24, .05, '#c9cdd0'); } d.r(0, 0, .035, 3.25, '#7f878d'); d.r(0, .76, 1.3, .05, '#7f878d'); d.r(0, 2.17, 1.3, .04, '#15191d'); });
  /* ventanas sueltas de la torre */
  for (const [k, w, h, n, l] of [['tw0', 1, 1.2, 1, 0], ['tw1', 1, 1.2, 1, 1], ['tb0', 1.9, 1.35, 2, 0], ['tb1', 1.9, 1.35, 2, 1], ['tv0', .8, 1.9, 1, 0], ['tv1', .8, 1.9, 1, 1], ['th0', 1.3, .6, 2, 0]]) A.add(k, w, h, 70, d => { d.rr(0, 0, w, h, '#b9bdbf'); const a = (w - .05 * (n + 1)) / n; for (let q = 0; q < n; q++) hojaV(d, .05 + q * (a + .05), .05, a, h - .1, '#465660', '#1c262d', l && LZ[(q + n) % 4]); });
  A.add('lou', .95, 2.6, 60, d => persiana(d, 0, 0, .95, 2.6, '#8e9499', .11));
  A.add('ven', .5, .5, 70, d => persiana(d, 0, 0, .5, .5, '#6f7479', .08));
  /* vitrina de bandejas */
  for (const k of [0, 1]) A.add('vit' + k, 2.8, 2.9, Q, d => { d.rr(0, 0, 2.8, 2.9, '#1d2328'); for (let q = 0; q < 2; q++) hojaV(d, .04 + q * 1.38, .04, 1.34, 2.82, '#4a5d6a', '#1b252d', k && LZ[q]); d.r(0, .95, 2.8, .05, '#cfd3d5'); });
  /* cintas de Pinares: cuatro hojas de vidrio y una de persiana gris */
  for (let k = 0; k < 4; k++) A.add('rb' + k, 3.9, 2.35, Q, d => { d.rr(0, 0, 3.9, 2.35, '#d7d9d9'); for (let q = 0; q < 4; q++) { const x = .04 + q * .965; if (q === (k * 3 + 1) % 4) persiana(d, x, .05, .92, 2.25, '#9aa0a4', .1); else { hojaV(d, x, .05, .92, .72, '#3c4a53', '#273138', 0); hojaV(d, x, .82, .92, 1.48, '#546671', '#222d34', k > 1 && q !== k ? LZ[q] : 0); } } });
  for (let k = 0; k < 3; k++) A.add('bx' + k, 5.9, 2.75, 54, d => { d.rr(0, 0, 5.9, 2.75, '#e6e7e6'); d.rr(0, 2.25, 5.9, .5, '#a8232b'); for (let y = 2.3; y < 2.75; y += .1) d.r(0, y, 5.9, .02, 'rgba(60,8,12,.4)'); for (let q = 0; q < 4; q++) { const x = .06 + q * 1.46; hojaV(d, x, .05, 1.4, .7, '#3a4851', '#28333a', 0); hojaV(d, x, .8, 1.4, 1.42, '#566873', '#202b32', k && (q + k) % 3 ? LZ[q] : 0); } });
  /* vitrinas de los locales */
  for (let k = 0; k < 3; k++) A.add('lo' + k, 5.9, 3, 54, d => { const T = [['CONSULTORIOS', '#1d5b8f'], ['LABORATORIO', '#2f7d6b'], ['CAFETERÍA', '#7a4a2a']][k]; d.rr(0, 0, 5.9, 3, '#dfe0de'); for (let q = 0; q < 4; q++) { const x = .06 + q * 1.46; hojaV(d, x, .06, 1.4, 2.35, '#5b6a72', '#262f35', k < 2 ? '#cbbd9e' : '#d9b98a'); for (let j = 0; j < 4; j++) d.r(x + .1 + R() * 1, .1 + R() * .8, .12 + R() * .2, .3 + R() * .6, ['rgba(214,196,170,.4)', 'rgba(90,110,130,.5)', 'rgba(190,80,70,.35)', 'rgba(235,235,230,.35)'][j]); if (q === k) { d.r(x + .66, .06, .05, 2.35, '#e9eaea'); d.r(x + .56, 1.05, .04, .4, '#c9b27a'); } } d.rr(0, 2.45, 5.9, .55, '#f3f3f0'); letras(d, T[0], 2.95, 2.56, .32, T[1], '700', T[1]); });
  /* acceso de Oval: vidrio de piso a techo con puerta corrediza */
  for (const k of [0, 1]) A.add('ac' + k, 1.4, 3.45, 70, d => { d.rr(0, 0, 1.4, 3.45, '#c8c9c7'); hojaV(d, .04, .04, 1.32, 2.4, '#5c6d77', '#2a343b', '#d9ccae'); hojaV(d, .04, 2.5, 1.32, .9, '#4d5d67', '#33414a', '#cfc4a8'); if (k) { d.r(.68, .04, .05, 2.4, '#e9eaea'); d.r(.1, 1.1, .5, .1, 'rgba(240,244,248,.7)'); d.r(.8, 1.1, .5, .1, 'rgba(240,244,248,.7)'); d.r(.6, .9, .04, .5, '#d4d6d8'); d.r(.77, .9, .04, .5, '#d4d6d8'); } else d.r(.1, 1.1, 1.2, .08, 'rgba(240,244,248,.55)'); });
  A.add('dro', 6.4, 3, 70, d => { d.rr(0, 0, 6.4, 3, '#f0f0ee'); for (let q = 0; q < 4; q++) { const x = .08 + q * 1.58; hojaV(d, x, .06, 1.5, 2.86, '#6e7a7f', '#343c40', '#efe6cf'); if (q !== 1) for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) if (R() < .85) d.r(x + .08 + i * .155, .3 + j * .42, .1, .14 + R() * .16, ['#d8483c', '#f2f2ee', '#2f7fc0', '#e8c23a', '#3a9a62', '#c9d6de'][(R() * 6) | 0]); else d.r(x + .72, .06, .05, 2.86, '#e9eaea'); } });
  return A;
}
function avisos() {
  const A = new Lienzo(2048, 1536), R = rnd(2060), AZ = '#1b4f9c', G0 = '#4b4f54';
  for (const [k, w] of [['o', 2.5], ['v', 2.3], ['a', 2.3], ['l', .9]]) A.add('L' + k, w, 3.5, 60, d => letras(d, k, w / 2, .55, 3.7, G0, '400', '#ded8c8', 'Century Gothic, Futura, "URW Gothic", ' + PALO));
  A.add('med', 3.3, .8, 90, d => { letras(d, 'MÉDICA', 1.65, .14, .64, G0, '400', '#ded8c8'); });
  A.add('fra', 5.2, .95, 90, d => { d.rr(0, 0, 5.2, .95, '#f6f6f4'); d.luz(0, 0, 5.2, .95, '#b9b9b5'); cruz(d, .5, .47, .32, '#2a6fc4'); letras(d, 'CLÍNICA DE FRACTURAS', 2.95, .32, .33, AZ); });
  A.add('fr2', 6.4, 1.25, 80, d => { cruz(d, .65, .62, .5, '#2a6fc4', '#7fb4ff'); letras(d, 'CLÍNICA DE', 3.7, .7, .46, AZ, '700', '#7fb4ff'); letras(d, 'FRACTURAS', 3.7, .1, .52, AZ, '800', '#7fb4ff'); });
  A.add('pac', 6.4, .95, 80, d => { d.rr(0, 0, 6.4, .95, '#f4d21c'); d.luz(0, 0, 6.4, .95, '#c9ad2a'); letras(d, 'PACHO DROGAS', 3.2, .22, .66, '#c02428', '900', '#d0302c'); });
  A.add('dir', 3.7, .5, 90, d => letras(d, 'AV. JUAN B. GUTIÉRREZ 18-60', 1.85, .14, .24, '#e8e8e4', '700', '#b9b4a4'));
  A.add('por', 5, 2.9, 56, d => { d.rr(0, 0, 5, 2.9, '#1d1f21'); for (let y = .05; y < 2.9; y += .16) { d.rr(0, y, 5, .1, '#34383b'); d.r(0, y + .08, 5, .02, 'rgba(255,255,255,.14)'); } for (const x of [0, 2.46, 4.92]) d.rr(x, 0, .08, 2.9, '#4b5054'); });
  A.add('urV', 1.3, 11.6, 60, d => [...'URGENCIAS'].forEach((t, i) => letras(d, t, .65, 11.6 - 1.24 * (i + 1) + .14, 1.25, '#c01f28', '800', '#ff4a48')));
  A.add('urH', 4.4, .85, 80, d => letras(d, 'URGENCIAS', 2.2, .12, .78, '#c01f28', '800', '#ff4a48'));
  A.add('pin', 4.4, 1, 80, d => { d.rr(0, 0, 4.4, 1, '#f6f6f3'); d.rr(0, 0, .22, 1, '#a8232b'); letras(d, 'PINARES MÉDICA', 2.3, .5, .4, '#a8232b', '800', '#c8a09a'); letras(d, 'CALLE 9 # 20-60', 2.3, .16, .2, '#55585b', '700', '#a8a6a0'); });
  A.add('sal', 4, 1.1, 50, d => letras(d, 'SALIDA', 2, .16, 1, '#efc21e', '800', null));
  A.add('fle', .9, 2.8, 50, d => { d.r(.36, 0, .18, 1.7, '#efc21e'); const c = d.c; c.fillStyle = '#efc21e'; c.beginPath(); c.moveTo(d.X(.45), d.Y(2.8)); c.lineTo(d.X(.85), d.Y(1.6)); c.lineTo(d.X(.05), d.Y(1.6)); c.fill(); });
  A.add('nop', .6, .8, 130, d => { d.rr(0, 0, .6, .8, '#f4f4f0'); d.aro(.3, .5, .2, '#c8201c', .05); letras(d, 'P', .3, .4, .28, '#111', '800', null); d.linea(.16, .64, .44, .36, '#c8201c', .04); letras(d, 'PROHIBIDO', .3, .16, .085, '#111', '700', null); letras(d, 'PARQUEAR', .3, .05, .085, '#111', '700', null); });
  A.add('amb', 4.2, 1.5, 80, d => { d.rr(0, 0, 4.2, 1.5, '#f4f5f4'); d.rr(0, .42, 4.2, .2, '#c5242b'); d.rr(0, .3, 4.2, .07, '#1f56a8'); letras(d, 'AMBULANCIA', 2.35, .86, .42, '#c5242b', '800', null); cruz(d, .5, 1.02, .28, '#1f56a8', '#000'); });
  A.add('amv', 1.7, .8, 80, d => { d.rr(0, 0, 1.7, .8, '#f0f1f0'); d.grad(.06, .05, 1.58, .7, '#4a5a64', '#1a2227'); });
  A.add('val', 8, 4, 40, d => { d.grad(0, 0, 8, 4, '#2d7fb8', '#0f4470'); d.luz(0, 0, 8, 4, '#47687e'); d.rr(0, 0, 8, .8, '#f3f3ef'); letras(d, 'PEREIRA', 4, 1.9, 1.2, '#ffffff', '900', '#cfd6da'); letras(d, 'ciudad región, ciudad de salud', 4, .25, .42, '#134a78', '700', null); });
  A.add('tar', .95, .95, 100, d => { d.c.fillStyle = '#f0c21c'; d.c.beginPath(); d.c.arc(d.X(.475), d.Y(.475), .47 * d.sx, 0, 6.2832); d.c.fill(); letras(d, 'P', .475, .2, .72, '#1c1c1c', '800', null); });
  return A;
}

/* ───────── geometría ───────── */
const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
const pano = (B, F, s0, s1, e, z0, z1, col) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / 3, z0 / 3 % 97, s1 / 3, z0 / 3 % 97, s1 / 3, z0 / 3 % 97 + (z1 - z0) / 3, s0 / 3, z0 / 3 % 97 + (z1 - z0) / 3], col);
const plano = (B, F, s0, s1, e0, e1, z, col) => B.quad(P3(F, s0, e1, z), P3(F, s1, e1, z), P3(F, s1, e0, z), P3(F, s0, e0, z), [s0 / 3, e1 / 3, s1 / 3, e1 / 3, s1 / 3, e0 / 3, s0 / 3, e0 / 3], col);
const caj = (B, F, s0, s1, e0, e1, z0, z1, col) => { pano(B, F, s0, s1, e1, z0, z1, col); for (const [s, a, b] of [[s0, e0, e1], [s1, e1, e0]]) B.quad(P3(F, s, a, z0), P3(F, s, b, z0), P3(F, s, b, z1), P3(F, s, a, z1), [0, 0, (e1 - e0) / 3, 0, (e1 - e0) / 3, (z1 - z0) / 3, 0, (z1 - z0) / 3], col); B.quad(P3(F, s1, e0, z0), P3(F, s0, e0, z0), P3(F, s0, e0, z1), P3(F, s1, e0, z1), null, col); plano(B, F, s0, s1, e0, e1, z1, col); plano(B, F, s1, s0, e0, e1, z0, col); };
const pon = (B, A, F, k, s0, s1, z0, z1, e) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), A.uv(k));
/* caja por esquinas (u0, v0) – (u1, v1) de un marco, entre dos cotas; T: color de la tapa */
const bloque = (B, M, u0, v0, u1, v1, z0, z1, col, T) => { const Q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; Q.forEach((a, k) => { const F = M.FR(a, Q[(k + 1) % 4]); pano(B, F, 0, F.L, 0, z0, z1, col); }); const F = M.FR(Q[0], Q[1]); plano(B, F, 0, F.L, v0 - v1, 0, z1, T || col); plano(B, F, F.L, 0, v0 - v1, 0, z0, col); };
/* paño curvo, aro horizontal y borde: ángulos en el marco, contados del oriente hacia el norte */
const circ = (M, c, r, a) => M.xy(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a));
const curvo = (B, M, c, r, a0, a1, z0, z1, n, col, f) => { for (let k = 0; k < n; k++) { const a = lerp(a0, a1, k / n), b = lerp(a0, a1, (k + 1) / n); if (f && !f(c[0] + r * Math.cos((a + b) / 2), c[1] + r * Math.sin((a + b) / 2), k)) continue; const p = circ(M, c, r, a), q = circ(M, c, r, b), u0 = a * r / 3, u1 = b * r / 3; B.quad([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], [u0, 0, u1, 0, u1, (z1 - z0) / 3, u0, (z1 - z0) / 3], col); } };
const aro = (B, M, c, r0, r1, a0, a1, z, n, col, abajo) => { for (let k = 0; k < n; k++) { const a = lerp(a0, a1, k / n), b = lerp(a0, a1, (k + 1) / n), p = r => circ(M, c, r, a), q = r => circ(M, c, r, b), A = [...p(r0), z], D = [...p(r1), z], E = [...q(r1), z], F = [...q(r0), z]; abajo ? B.quad(A, F, E, D, null, col) : B.quad(A, D, E, F, null, col); } };

function mats() {
  const DS = THREE.DoubleSide, grano = (base, a, b) => rep(tex(128, 128, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); const r = rnd(77); for (let k = 0; k < 260; k++) { c.fillStyle = r() < .5 ? a : b; c.fillRect(r() * w, r() * h, 2 + r() * 7, 3 + r() * 30); } }));
  return { muro: new THREE.MeshStandardMaterial({ map: grano('#f9f9f7', 'rgba(0,0,0,.016)', 'rgba(255,255,255,.04)'), vertexColors: true, roughness: .82, side: DS }),
    metal: new THREE.MeshStandardMaterial({ map: rep(tex(128, 256, (c, w, h) => { c.fillStyle = '#f2f2f0'; c.fillRect(0, 0, w, h); const r = rnd(5); for (let y = 0; y < h; y++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.03)' : 'rgba(255,255,255,.07)'; c.fillRect(0, y, w, 1); } c.fillStyle = 'rgba(40,36,32,.45)'; c.fillRect(0, 0, 2, h); c.fillRect(0, 0, w, 2); c.fillRect(0, h / 2, w, 1); })), vertexColors: true, roughness: .38, metalness: .55, side: DS }),
    pulido: new THREE.MeshStandardMaterial({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const r = rnd(8); for (let k = 0; k < 900; k++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.5)'; c.fillRect(r() * w, r() * h, 1.5, 1.5); } c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, 0, w, 1.5); c.fillRect(0, 0, 1.5, h); })), vertexColors: true, roughness: .22, metalness: .1, side: DS }),
    grava: new THREE.MeshStandardMaterial({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8f897c'; c.fillRect(0, 0, w, h); const r = rnd(31), K = ['#a49d8e', '#7a7468', '#b6b0a2', '#6c675d', '#958d7c']; for (let k = 0; k < 9000; k++) { c.fillStyle = K[(r() * 5) | 0]; c.fillRect(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 2.4); } })), roughness: .97, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    tono: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0, side: DS }), baran: new THREE.MeshStandardMaterial({ color: 0xbcd3da, transparent: true, opacity: .3, roughness: .06, metalness: .25, depthWrite: false, side: DS }) };
}
/* ambulancia de cajón corto, con el morro hacia dir */
function ambulancia(X, p, dir) {
  const { T, S, As, O } = X, l = Math.hypot(...dir), d = [dir[0] / l, dir[1] / l], M = marco(p, d), z = suelo(p[0], p[1]) + .05, bl = C('#f3f4f3'), ne = C('#1b1d1f');
  bloque(T, M, -2.7, -1, 1.35, 1, z + .42, z + 2.45, bl); bloque(T, M, 1.35, -.95, 2.65, .95, z + .42, z + 1.2, bl); { const q = (u, v, h) => [...M.xy(u, v), z + h]; T.quad(q(2.05, -.9, 1.2), q(2.05, .9, 1.2), q(1.35, .85, 2.15), q(1.35, -.85, 2.15), null, C('#28333a')); for (const s of [-1, 1]) T.tri(q(1.35, s * .9, 1.2), q(2.05, s * .9, 1.2), q(1.35, s * .86, 2.15), null, C('#28333a')); }
  for (const F of [M.FR([-2.6, -1], [1.35, -1]), M.FR([1.35, 1], [-2.6, 1])]) pon(S, As, F, 'amb', 0, 3.9, z + .75, z + 2.3, .02); pon(S, As, M.FR([-2.7, 1], [-2.7, -1]), 'amv', .15, 1.85, z + 1.35, z + 2.2, .02);
  bloque(T, M, -.1, -.75, .35, .75, z + 2.45, z + 2.62, C('#c31f26')); bloque(T, M, -2.72, -1.02, 2.68, 1.02, z + .3, z + .44, ne);
  for (const s of [-.72, .72]) bloque(T, M, 2.62, s - .16, 2.68, s + .16, z + .72, z + .92, C('#dfe6ea')); bloque(T, M, 2.62, -.45, 2.67, .45, z + .62, z + .95, ne); for (const s of [-.98, .98]) bloque(T, M, 1.5, s - .1, 1.6, s + .1, z + 1.2, z + 1.5, ne);
  for (const u of [-1.75, 1.85]) for (const s of [-.92, .92]) { const c = [...M.xy(u, s)], g = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .24, 14), O.M.oscuro); g.position.set(c[0], z + .32, -c[1]); g.rotation.set(PI / 2, 0, 0); g.rotation.order = 'YXZ'; g.rotation.y = Math.atan2(d[1], d[0]); g.updateMatrix(); g.matrixAutoUpdate = false; O.parts.add(g); }
}
/* reja de barrotes entre dos puntos del mapa, siguiendo el suelo; col por tramos */
function reja(B, a, b, h, col, paso, z0) { const F = lado(a, b), n = Math.max(1, Math.round(F.L / 2.4)), Z = s => { const q = F.pt(s, 0); return z0 === undefined ? suelo(q[0], q[1]) : z0; }; for (let k = 0; k < n; k++) { const s0 = F.L * k / n, s1 = F.L * (k + 1) / n, za = Z(s0), zb = Z(s1); caj(B, F, s0 - .035, s0 + .035, -.035, .035, za - .2, za + h, col); for (const f of [.12, .97]) for (const e of [-.02, .02]) B.quad(P3(F, s0, e, za + h * f - .03), P3(F, s1, e, zb + h * f - .03), P3(F, s1, e, zb + h * f + .02), P3(F, s0, e, za + h * f + .02), null, col); const m = Math.round((s1 - s0) / (paso || .16)); for (let q = 1; q < m; q++) { const s = lerp(s0, s1, q / m), z = lerp(za, zb, q / m); pano(B, F, s - .011, s + .011, 0, z + h * .12, z + h * .96, col); } } }
const sombrilla = (O, p, z, r, mat) => { cyl(O.parts, p, z, .03, .03, 2.4, O.M.poste, 6, false); const m = new THREE.Mesh(new THREE.ConeGeometry(r, .6, 8), mat); m.position.set(p[0], z + 2.5, -p[1]); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); };
const mata = (p, h, e, o) => { arbol(p[0], p[1], h, e, o); CLI.arboles++; };
const carro = (p, d) => { auto(null, null, p, d, 0); CLI.carros++; };

/* ───────── Oval Médica ───────── */
function oval(X) {
  const { O, B, Me, Pu, T, D, S, Av, As, Ba, mt } = X, R = rnd(1118), M = OV, { xy, FR } = M, z = h => ZO + h, uno = L => L[(R() * L.length) | 0], CWS = ['cw0', 'cw1', 'cw2', 'cw3', 'cw0', 'cw2', 'cw4', 'cw5', 'cw6', 'cw7'];
  const cortina = (F, s0, s1, e, zb, n) => { const m = Math.max(1, Math.round((s1 - s0) / 1.3)), w = (s1 - s0) / m; for (let j = 0; j < n; j++) for (let k = 0; k < m; k++) pon(D, Av, F, uno(CWS), s0 + k * w, s0 + (k + 1) * w, zb + j * HO, zb + (j + 1) * HO, e); };
  const hoja = (F, s, w, zb, e) => { D.quad(P3(F, s, e + .32, zb), P3(F, s + w, e + .32, zb), P3(F, s + w, e + .03, zb + .75), P3(F, s, e + .03, zb + .75), Av.uv('th0')); };

  /* 1. la torre: cuatro caras, cubierta con antepecho y cuarto de máquinas retirado */
  const N = FR([35.7, 15.6], [0, 15.6]), Wt = FR([0, 15.6], [0, 0]), Sr = FR([0, 0], [35.7, 0]), Es = FR([35.7, 0], [35.7, 15.6]);
  for (const F of [N, Wt, Sr, Es]) { pano(B, F, 0, F.L, 0, z(PO - .4), z(TO + 1), BLA); pano(B, F, F.L - .25, .25, -.25, z(TO), z(TO + 1), BL2); caj(B, F, -.1, F.L + .1, -.3, .1, z(TO + 1), z(TO + 1.14), BLA); }
  for (const F of [N, Wt]) for (let k = 1; k < NO; k++) pano(B, F, 0, F.L, .012, z(PO + k * HO - .03), z(PO + k * HO + .03), JUNTA);
  O.tapa(M.XY([[0, 0], [35.7, 0], [35.7, 15.6], [0, 15.6]]), null, z(TO), mt.muro, 3, X.co, LOS);
  bloque(B, M, 5, 3, 33, 13.2, z(TO), z(TO + 2.6), BLA, LOS); { const F = FR([33, 13.2], [5, 13.2]); for (let q = 0; q < 6; q++) pon(D, Av, F, 'lou', 2 + q * 4.2, 3.6 + q * 4.2, z(TO + .5), z(TO + 2.1), .02); }
  for (const [u, v] of [[9, 6], [12, 6], [15, 6], [25, 10], [28, 10]]) { bloque(T, M, u, v, u + 1.7, v + 1.3, z(TO + 2.6), z(TO + 3.7), C('#c9ccce')); cyl(O.parts, xy(u + .85, v + .65), z(TO + 3.7), .5, .5, .08, O.M.oscuro, 12, false); }
  cyl(O.parts, xy(31, 6), z(TO + 2.6), .05, .03, 5.5, O.M.poste, 5, false);
  /* norte: ventanas pequeñas a los lados y el grupo central de persianas verticales */
  for (let k = 0; k < NO; k++) { const f = PO + k * HO; for (const s of [2.4, 5.6, 8.8, 23.8, 27, 30.2, 33]) pon(D, Av, N, R() < .25 ? 'tw1' : 'tw0', s, s + 1, z(f + 1.05), z(f + 2.25), .03);
    for (let q = 0; q < 8; q++) { const s = 12.2 + q * 1.25; pon(D, Av, N, q % 4 === 1 ? (R() < .4 ? 'tv1' : 'tv0') : 'lou', s, s + .95, z(f + .45), z(f + 2.85), .04); caj(B, N, s + .97, s + 1.13, 0, .22, z(f), z(f + HO), BL2); } }
  /* occidente: tres ventanas por piso */
  for (let k = 0; k < NO; k++) for (const s of [2.2, 6.85, 11.5]) { const f = PO + k * HO; pon(D, Av, Wt, R() < .25 ? 'tb1' : 'tb0', s, s + 1.9, z(f + 1), z(f + 2.35), .03); caj(B, Wt, s - .1, s + 2, 0, .12, z(f + .9), z(f + 1), BL2); }
  /* sur: tres marcos blancos salientes con su muro cortina, franja con rejillas, vitrina de bandejas y la cinta del último piso bajo el alero */
  const Z0 = PO + 1, NF = 6, Z1 = Z0 + .5 + NF * HO + .5;
  for (const [a, b] of [[3, 12.1], [12.5, 20.9], [21.3, 30]]) { for (const s of [a, b - .5]) caj(B, Sr, s, s + .5, 0, 1.8, z(Z0), z(Z1), BLA); caj(B, Sr, a + .5, b - .5, 0, 1.8, z(Z0), z(Z0 + .5), BLA); caj(B, Sr, a + .5, b - .5, 0, 1.8, z(Z1 - .5), z(Z1), BLA); cortina(Sr, a + .5, b - .5, 1.05, z(Z0 + .5), NF);
    for (let j = 0; j < NF; j++) for (let q = 0; q < 5; q++) if (R() < .3) hoja(Sr, a + .7 + q * 1.45, 1.15, z(Z0 + .5 + j * HO + .85), 1.05); for (let j = 1; j < NF; j++) caj(Me, Sr, a + .5, b - .5, 1.05, 1.14, z(Z0 + .47 + j * HO), z(Z0 + .55 + j * HO), CHA); }
  for (let q = 0; q < 14; q++) pon(D, Av, Sr, uno(['tb0', 'tb0', 'tb1']), 3 + q * 1.93, 4.9 + q * 1.93, z(Z1 + .55), z(Z1 + 2.7), .04);
  caj(B, Sr, -.4, 36.4, -.5, 1.5, z(TO - .25), z(TO + .25), BLA); pano(Me, Sr, 30.1, 32, .03, z(PO), z(TO - .3), GRI);
  for (let k = 0; k < NO; k++) { const f = PO + k * HO; for (const s of [30.35, 31.2]) pon(D, Av, Sr, 'ven', s, s + .5, z(f + 1.7), z(f + 2.2), .05); pon(D, Av, Sr, 'tw0', 1, 1.8, z(f + 1), z(f + 2.1), .03); }
  { const s0 = 32, s1 = 37.6; pano(B, Sr, s0, s1, 0, z(PO), z(Z1), GRO); for (let k = 0; k <= 7; k++) { const f = PO + k * HO; caj(B, Sr, s0 - .15, s1 + .15, -1.2, 2.55, z(f - .2), z(f + .2), BLA); if (k === 7) break;
      for (let q = 0; q < 2; q++) pon(D, Av, Sr, R() < .45 ? 'vit1' : 'vit0', s0 + q * 2.8, s0 + (q + 1) * 2.8, z(f + .2), z(f + HO - .2), 2.3);
      for (const s of [s0, s1]) { const a = s === s1; D.quad(P3(Sr, s, a ? 2.3 : 0, z(f + .2)), P3(Sr, s, a ? 0 : 2.3, z(f + .2)), P3(Sr, s, a ? 0 : 2.3, z(f + HO - .2)), P3(Sr, s, a ? 2.3 : 0, z(f + HO - .2)), Av.uv(k % 3 === 1 ? 'vit1' : 'vit0')); } } }

  /* 2. el núcleo gris, la placa blanca del letrero y la franja de metal que los separa del tambor */
  { bloque(B, M, 35.4, 12.2, 41.4, 16.6, z(0), z(39.6), C('#676b70'), GRI); bloque(B, M, 41.4, 12, 45.7, 16.2, z(4.6), z(36.6), BLA); bloque(Pu, M, 41.4, 12, 45.72, 16.2, z(-.8), z(4.6), NEG); bloque(Me, M, 40, 10.3, 46.3, 12, z(3.5), z(34.6), CHA);
    const Nn = FR([45.7, 16.2], [41.4, 16.2]), Nc = FR([41.4, 16.6], [35.7, 16.6]), E = FR([45.7, 12], [45.7, 16.2]);
    for (let k = 0; k < 9; k++) { const f = 5.6 + k * HO; for (const s of [.3, 2.9]) pon(D, Av, Nn, 'th0', s, s + 1.1, z(f + 1.5), z(f + 2.05), .03); pon(D, Av, Nn, R() < .4 ? 'tv1' : 'tv0', 1.75, 2.55, z(f + .7), z(f + 2.6), .03); if (k < 8) pon(D, Av, Nc, 'lou', 2.2, 3.5, z(f + .6), z(f + 2.4), .03); }
    for (let k = 1; k < 10; k++) pano(B, E, 0, E.L, .012, z(4.6 + k * 3.2 - .03), z(4.6 + k * 3.2 + .03), JUNTA);
    let zl = 33.2; for (const [k, w] of [['Lo', 2.5], ['Lv', 2.3], ['La', 2.3], ['Ll', .9]]) { for (const e of [.05, .12]) pon(S, As, E, k, 2.1 - w / 2, 2.1 + w / 2, z(zl - 3.5), z(zl), e); zl -= k === 'La' ? 3.4 : 2.9; } pon(S, As, E, 'med', .5, 3.7, z(zl - .9), z(zl - .12), .06);
    pon(S, As, E, 'dir', .25, 3.95, z(2.2), z(2.7), .05); caj(B, E, -.1, 4.3, -4.4, .1, z(36.6), z(36.8), BLA); }

  /* 3. el tambor: siete pisos de vidrio entre el anillo del podio y la corona; encima, el remate blanco redondo */
  const ax = -Math.PI * .715, bx = .17, gf = (u, v) => !(u < 35.7 && v > 0) && !(v > 0 && v < 1.4 && u < 37.4), NG = 34, zb = 5.4, hf = (28.6 - zb) / 7;
  for (let j = 0; j < 7; j++) for (let k = 0; k < NG; k++) { const a = lerp(ax, bx, k / NG), b = lerp(ax, bx, (k + 1) / NG); if (!gf(DC[0] + DR * Math.cos((a + b) / 2), DC[1] + DR * Math.sin((a + b) / 2))) continue; const F = lado(circ(M, DC, DR, a), circ(M, DC, DR, b)); pon(D, Av, F, uno(CWS), 0, F.L, z(zb + j * hf), z(zb + (j + 1) * hf), 0); if (R() < .28) hoja(F, .05, F.L - .1, z(zb + j * hf + .8), 0); }
  for (let j = 1; j < 7; j++) curvo(Me, M, DC, DR + .07, ax, bx, z(zb + j * hf - .05), z(zb + j * hf + .05), NG, CHA, gf);
  { const fc = (u, v) => !(u < 35.7 && v > 0); curvo(Me, M, DC, RC, ax, bx, z(28.6), z(31.8), 44, CHA, fc); curvo(Me, M, DC, RC + .05, ax, bx, z(30.15), z(30.25), 44, CHO, fc); aro(B, M, DC, 0, RC, ax, bx, z(28.6), 44, BL2, 1); aro(B, M, DC, 0, RC, ax, bx, z(31.6), 44, LOS);
    curvo(B, M, DC, 6.6, ax, bx + .1, z(31.6), z(34.3), 40, BLA); curvo(B, M, DC, 6.95, ax, bx + .1, z(34.3), z(34.75), 40, BLA); aro(B, M, DC, 0, 6.95, ax, bx + .1, z(34.75), 40, LOS); aro(B, M, DC, 6.6, 6.95, ax, bx + .1, z(34.3), 40, BL2, 1); }

  /* 4. el podio: muros, terraza con baranda de vidrio y sombrillas al sur, y el anillo del acceso */
  O.tapa(M.XY(POD), null, z(PO), mt.muro, 3, X.co, PIS);
  POD.forEach((a, k) => { const F = FR(a, POD[(k + 1) % POD.length]); if (k > 1 && k < 5) return; const piedra = k < 2; pano(piedra ? Pu : B, F, 0, F.L, 0, z(-5), z(piedra ? 3.4 : PO + .5), piedra ? NEG : BLA); if (piedra) { pano(B, F, 0, F.L, 0, z(3.4), z(PO + .15), BLA); pano(Ba, F, .1, F.L - .1, -.1, z(PO), z(PO + 1.05)); caj(Me, F, 0, F.L, -.14, -.06, z(PO + 1.03), z(PO + 1.09), GRI); } else { pano(B, F, F.L, 0, -.2, z(PO), z(PO + .5), BL2); plano(B, F, 0, F.L, -.2, 0, z(PO + .5), BLA); } });
  { const F = FR(POD[0], POD[1]), crema = new THREE.MeshStandardMaterial({ color: 0xefe3c6, roughness: .85, side: THREE.DoubleSide }); for (let q = 0; q < 6; q++) { const p = F.pt(8 + q * 4.1, -1.85); sombrilla(O, p, z(PO), 1.35, crema); cyl(O.parts, p, z(PO), .42, .42, .74, O.M.blanco, 12, false); for (let i = 0; i < 3; i++) cyl(O.parts, [p[0] + .8 * Math.cos(i * 2.1), p[1] + .8 * Math.sin(i * 2.1)], z(PO), .2, .2, .45, O.M.oscuro, 8, false); }
    for (let q = 0; q < 8; q++) pon(D, Av, F, 'ven', 3 + q * 3.6, 4 + q * 3.6, z(1.9), z(2.5), .03);
    const Gt = FR(POD[1], POD[2]); pon(S, As, Gt, 'por', .55, 5.55, z(-1), z(2.1), .03); caj(B, Gt, .2, 5.9, 0, .35, z(2.1), z(2.5), AMA); pon(S, As, Gt, 'tar', 5.75, 6.1, z(1.2), z(1.55), .05); }
  bloque(B, M, 20, 18, 31, 24, z(PO), z(PO + 3), BLA, LOS); for (let q = 0; q < 4; q++) pon(D, Av, FR([31, 24], [20, 24]), 'tb0', 1 + q * 2.5, 2.9 + q * 2.5, z(PO + .9), z(PO + 2.2), .03); for (let q = 0; q < 5; q++) { bloque(T, M, 2 + q * 3, 19.5, 4 + q * 3, 21, z(PO), z(PO + 1.2), C('#c9ccce')); cyl(O.parts, xy(3 + q * 3, 20.25), z(PO + 1.2), .55, .55, .08, O.M.oscuro, 12, false); }
  { const a0 = -2.45, a1 = .2; curvo(Me, M, DC, RC, a0, a1, z(3.5), z(5.4), 48, CHA); aro(B, M, DC, 5, RC, a0, a1, z(3.5), 48, BLA, 1); aro(Me, M, DC, DR - .3, RC, a0, a1, z(5.4), 48, CHO); curvo(Me, M, DC, RC + .06, a0, a1, z(3.5), z(3.62), 48, CHO); curvo(Me, M, DC, RC + .06, a0, a1, z(5.28), z(5.42), 48, CHO);
    const n = 13, b0 = -1.75, b1 = .3; for (let k = 0; k < n; k++) { const F = lado(circ(M, DC, 6.1, lerp(b0, b1, k / n)), circ(M, DC, 6.1, lerp(b0, b1, (k + 1) / n))); pon(D, Av, F, k === 6 || k === 7 ? 'ac1' : 'ac0', 0, F.L, z(.05), z(3.5), 0); }
    pano(Pu, FR([34, .2], [39, 2.7]), 0, 5.6, 0, z(-.6), z(3.5), NEG); aro(Pu, M, DC, 3, RC + .4, -2, .32, z(.05), 30, C('#8d8f90')); curvo(Pu, M, DC, RC + .4, -2, .32, z(-1.2), z(.05), 30, C('#7c7e80'));
    for (const a of [-1.62, -1.08, -.02]) cyl(O.parts, circ(M, DC, 7.9, a), z(0), .3, .3, 3.5, O.M.blanco, 18);
    for (let k = 0; k < 7; k++) { const p = circ(M, DC, 7.2, lerp(-1.6, 0, k / 6)), m = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .05, 10), O.M.luz); m.position.set(p[0], z(3.47), -p[1]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); }
    const F = lado(circ(M, DC, RC + .1, -.86), circ(M, DC, RC + .1, -.26)); caj(B, F, 0, F.L, -.1, .5, z(3.92), z(4.95), BLA); pon(S, As, F, 'fra', .02, F.L - .02, z(3.95), z(4.92), .53);
    for (let k = 0; k < 22; k++) mata(circ(M, DC, 8.1, lerp(-2.1, .1, k / 21)), .7 + R() * .3, k % 3 ? 'mata' : 'duranta', { z: z(5.35) });
    curvo(Pu, M, DC, 11.3, -1.62, -.72, z(-1.6), z(.75), 18, NEG); curvo(Pu, M, DC, 10.1, -1.62, -.72, z(-1.6), z(.75), 18, NEG); aro(Pu, M, DC, 10.1, 10.35, -1.62, -.72, z(.75), 18, NEG); aro(Pu, M, DC, 11.05, 11.3, -1.62, -.72, z(.75), 18, NEG); aro(O.buf(O.S.tie), M, DC, 10.3, 11.1, -1.62, -.72, z(.62), 18);
    for (const a of [-1.62, -.72]) { const F = lado(circ(M, DC, 10.1, a), circ(M, DC, 11.3, a)); pano(Pu, F, 0, 1.2, 0, z(-1.6), z(.75), NEG); }
    for (let k = 0; k < 9; k++) mata(circ(M, DC, 10.7, lerp(-1.55, -.79, k / 8)), .95 + R() * .2, 'duranta', { z: z(.6) }); }

  /* 5. la droguería junto a la placa y la marquesina de urgencias */
  bloque(B, M, 35.4, 16.2, 45.2, 24, z(-.8), z(4.9), BLA, LOS); { const F = FR([45.2, 16.4], [45.2, 24]); pon(D, Av, F, 'dro', .6, 7, z(.55), z(3.45), .03); pon(S, As, F, 'pac', .6, 7, z(3.55), z(4.5), .06); }
  { const u0 = 43.4, u1 = 53, v0 = 15, v1 = 24.4; bloque(Me, M, u0, v0, u1, v1, z(4.6), z(6.3), CHA, CHO); const F = FR([u1, v0], [u1, v1]); pon(S, As, F, 'fr2', 1.5, 7.9, z(4.83), z(6.08), .04); pon(S, As, FR([u1, v1], [u0, v1]), 'fr2', 1.6, 8, z(4.83), z(6.08), .04); pon(S, As, FR([u0, v0], [u1, v0]), 'fr2', 2.9, 9.3, z(4.83), z(6.08), .04);
    for (const [u, v] of [[52.2, 15.8], [52.2, 23.6]]) { const p = xy(u, v), g = suelo(p[0], p[1]); cyl(O.parts, p, g - .3, .2, .2, z(4.6) - g + .3, O.M.blanco, 14); } for (const [u, v] of [[46.5, 18], [49.8, 18], [46.5, 21.5], [49.8, 21.5]]) { const p = xy(u, v), m = new THREE.Mesh(new THREE.BoxGeometry(1.1, .05, .3), O.M.luz); m.position.set(p[0], z(4.57), -p[1]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); }
    ambulancia(X, xy(49, 20), [.86, .5]); }

  /* 6. el frente: baldosa gris del andén al edificio, muro de contención al norte, isla con reja negra, jardín, señales y postes */
  const an = []; for (let s = 91; s <= 134; s += 5) an.push(JUAN.pt(s, 6.7)); O.losa(an.concat([xy(52.5, 25.3), xy(35.6, 25.3), xy(35.6, .5), xy(32.2, -3.6)]), null, .06, O.S.con, 3);
  { const F = FR([54.5, 25.6], [34, 25.6]); let n = 8; for (let k = 0; k < n; k++) { const s0 = F.L * k / n, s1 = F.L * (k + 1) / n, q = F.pt((s0 + s1) / 2, 1.2), g = suelo(q[0], q[1]); caj(B, F, s0, s1, -.12, .12, g - 1.5, Math.max(g + 1.5, z(1.6)), CON); } for (let k = 0; k < n; k++) { const s0 = F.L * k / n, s1 = F.L * (k + 1) / n; for (let q = 0; q < 3; q++) { const p = F.pt(lerp(s0, s1, q / 3), -.0); caj(T, lado(p, F.pt(lerp(s0, s1, (q + 1) / 3), 0)), 0, .9, -.03, .03, z(2.9), z(3.8), q & 1 ? AMA : NEG); } } }
  { const Q = [JUAN.pt(119, 8), JUAN.pt(127, 8), JUAN.pt(127, 10.6), JUAN.pt(119, 10.6)]; O.losa(Q, null, .16, O.S.pas, 4); for (let k = 0; k < 4; k++) reja(T, Q[k], Q[(k + 1) % 4], .85, NEG, .2); for (let k = 0; k < 7; k++) mata(JUAN.pt(119.8 + k * 1.05, 9.3), .8 + R() * .5, k % 2 ? 'mata' : 'flor'); mata(JUAN.pt(123, 9.4), 4.2, 'manila'); }
  { const Q = [JUAN.pt(129, 7.4), JUAN.pt(139, 7.4), JUAN.pt(139, 13), JUAN.pt(131, 14)]; O.losa(Q, null, .12, O.S.pas, 4); for (let k = 0; k < 16; k++) mata(JUAN.pt(130 + R() * 8, 8 + R() * 4.6), 1 + R() * .9, uno(['mata', 'arbusto', 'mata', 'yuca'])); }
  { const p = xy(38, -3.4); for (const [k, e] of [[95, 7.3], [131, 7.3]]) { const q = JUAN.pt(k, e), g = suelo(q[0], q[1]), F = lado(q, JUAN.pt(k - 1, e)); cyl(O.parts, q, g - .2, .04, .04, 2.7, O.M.poste, 6, false); for (const w of [.03, -.03]) pon(S, As, F, 'nop', -.3, .3, g + 1.7, g + 2.5, w); }
    for (let q = 0; q < 5; q++) { const a = xy(33.6 + q * .9, -4.6 + q * 1.05), b = xy(34.6 + q * .9, -5.7 + q * 1.05); O.cinta([a, b], .09, .1, As && X.pin, 1); }
    /* el poste de los transformadores y el de alumbrado */
    for (const s of [101, 137]) { const q = JUAN.pt(s, 6.2), g = suelo(q[0], q[1]); cyl(O.parts, q, g - .3, .17, .11, 11.3, O.M.hormigon, 10); for (const h of [8.6, 10.2]) beam(O.parts, [q[0] - .85, q[1] - .95, g + h], [q[0] + .85, q[1] + .95, g + h], .1, .1, O.M.poste, false); if (s === 101) for (const d of [-.55, .55]) { cyl(O.parts, [q[0] + d * .7, q[1] + d * .8], g + 7.1, .3, .3, 1.05, O.M.poste, 12); cyl(O.parts, [q[0] + d * .7, q[1] + d * .8], g + 8.15, .05, .03, .35, O.M.bronce, 6, false); } } }
  { const q = xy(44, 34), g = suelo(q[0], q[1]); for (const d of [-2.4, 2.4]) cyl(O.parts, xy(44 + d, 34), g - .5, .16, .16, 7.5, O.M.poste, 10); const F = FR([48, 34], [40, 34]), F2 = FR([40, 34], [48, 34]); caj(T, F, 0, F.L, -.25, .1, g + 6, g + 10, GRO); pon(S, As, F2, 'val', 0, 8.1, g + 6, g + 10, .28); }
  for (const [u, v, a, b] of [[44.6, 3.5, .3, -1], [38.5, -2.2, .7, .75]]) { carro(xy(u + 3, v - 2.5), [a, b]); }
  for (let k = 0; k < 12; k++) { const p = xy(-7 + k * 4.4, 31 + R() * 2.5); mata(p, k % 3 ? 1.6 + R() : 5 + R() * 2.5, k % 3 ? 'arbusto' : uno(['guayacan', 'acacia', 'mango'])); } for (let k = 0; k < 5; k++) mata(xy(-14 - R() * 2, -2 + k * 6.5), 5 + R() * 3, uno(['guadua', 'yarumo', 'mango']));

  /* 7. el parqueadero de grava del costado sur */
  const Q = M.XY(LOTE); O.losa(Q, null, .06, mt.grava, 3); reja(T, xy(31, -13), xy(36.2, -12.2), 1.5, NEG, .14); reja(T, xy(-9.2, -13.1), xy(-9.2, -4), 1.7, GRO, .16);
  for (let k = 0; k < 9; k++) { if (k === 3 || k === 7) continue; carro(xy(-5.5 + k * 3.05, -6.6), [M.V[0] * (k & 1 ? 1 : -1), M.V[1] * (k & 1 ? 1 : -1)]); }
  for (let k = 0; k < 8; k++) { const p = xy(23.5 + k * .95, -5.4), d = [-M.V[0] * .95 + M.U[0] * .2, -M.V[1] * .95 + M.U[1] * .2]; moto(T, { a: p, tx: d[0], ty: d[1], nx: d[1], ny: -d[0] }, suelo(p[0], p[1]) + .06, uno(['#b3161b', '#17181b', '#1c3f94', '#c9cccf', '#d9551a'])); }
  { const p = xy(31.6, -10.6), g = suelo(p[0], p[1]); bloque(T, M, 29.6, -12.2, 32, -9.9, g - .3, g + 2.6, C('#f1f1ee')); bloque(T, M, 29.55, -12.25, 32.05, -9.85, g + 2.35, g + 2.65, C('#c5242b')); pon(D, Av, FR([32, -12.2], [32, -9.9]), 'tw1', .6, 1.7, g + 1, g + 2.1, .03); pon(D, Av, FR([29.6, -9.9], [29.6, -12.2]), 'tv0', .7, 1.6, g + .1, g + 2, .03); pon(D, Av, FR([32, -9.9], [29.6, -9.9]), 'tw0', .5, 1.5, g + 1, g + 2.1, .03); beam(O.parts, [...xy(32.6, -9.4), g + 1], [...xy(35, -5), g + 1], .1, .1, X.ama, false); cyl(O.parts, xy(32.6, -9.4), g - .1, .14, .14, 1.15, X.ama, 8); }
}

/* ───────── Pinares Médica ───────── */
function pinares(X) {
  const { O, B, Me, Pu, T, D, S, Av, As, mt } = X, R = rnd(960), M = PM, { xy, FR } = M, z = h => ZP + h, uno = L => L[(R() * L.length) | 0], H = HP, ZT = 20;
  const cinta = (F, s0, s1, e, f) => { const m = Math.max(1, Math.round((s1 - s0) / 3.9)), w = (s1 - s0) / m; for (let q = 0; q < m; q++) pon(D, Av, F, uno(['rb0', 'rb1', 'rb2', 'rb3', 'rb0']), s0 + q * w, s0 + (q + 1) * w, z(f + .95), z(f + 3.3), e); };
  const E = FR([AP, 0], [AP, LP]), N = FR([AP, LP], [0, LP]), We = FR([0, LP], [0, 0]), Su = FR([0, 0], [AP, 0]);
  /* 1. el marco blanco: testero del sur, viga alta y remate del norte; el cuerpo queda metido 4 m */
  O.tapa(M.XY([[.2, .2], [AP - .2, .2], [AP - .2, LP - .2], [.2, LP - .2]]), null, z(ZT - .9), mt.muro, 3, X.cp, LOS);
  for (const F of [E, N, We, Su]) { pano(B, F, F.L - .25, .25, -.25, z(ZT - .9), z(ZT), BL2); plano(B, F, 0, F.L, -.25, 0, z(ZT), BLA); }
  caj(B, E, 0, LP, -.9, 0, z(18), z(ZT), BLA); caj(B, E, 0, 3.4, -4, 0, z(-3), z(18), BLA); plano(B, E, LP, 3.4, -4, -.9, z(18.3), BL2);
  for (let k = 1; k < 5; k++) pano(B, E, 0, 3.4, .012, z(k * H - .03), z(k * H + .03), JUNTA);
  /* el nicho rojo de paneles */
  { pano(Me, E, 3.4, 6.3, -4, z(0), z(18.3), ROJ); const l = FR([AP - 4, 6.3], [AP, 6.3]); caj(Me, E, 6.2, 6.5, -4, -1.6, z(0), z(18.3), ROJ); for (let y = 1.25; y < 18; y += 1.25) for (const s of [0]) pano(T, E, 3.4, 6.2, -3.98, z(y - .02), z(y + .02), C('#5e1016')); pano(T, E, 4.78, 4.82, -3.97, z(0), z(18.3), C('#5e1016')); }
  /* las cintas de vidrio entre losas blancas, con persianas */
  for (let k = 0; k < 5; k++) { const f = k * H; caj(B, E, 6.5, 18, -4, -1.9, z(f - .28), z(f + .28), BLA); pano(B, E, 6.5, 18, -2.6, z(f), z(f + .95), BL2); cinta(E, 6.5, 18, -2.58, f); pano(B, E, 6.5, 18, -2.6, z(f + 3.3), z(f + H), BL2); for (let q = 1; q < 4; q++) caj(Me, E, 6.5 + q * 2.87 - .05, 6.5 + q * 2.87 + .05, -2.6, -2, z(f + .28), z(f + H - .28), GRI); for (let y = 2.2; y < 3.4; y += .2) caj(Me, E, 6.6, 9.3, -2.1, -1.95, z(f + y), z(f + y + .05), GRI); }
  /* el quinto piso, retirado bajo la viga, con terraza sobre el cajón */
  const TC = 13.7; pano(B, E, 18, 49, -2.8, z(3 * H), z(18.3), BL2); cinta(E, 18.1, 49, -2.78, 4 * H - .35); for (let q = 0; q <= 8; q++) caj(Me, E, 18 + q * 3.87 - .06, 18 + q * 3.87 + .06, -2.8, -2.2, z(TC), z(18.1), GRI); for (let y = 0; y < 4; y++) caj(Me, E, 18, 49, -1.1, -.95, z(17 + y * .24), z(17.06 + y * .24), GRI);
  /* 2. el cajón de locales: cinco vanos entre machones, dintel rojo, toldos y antepecho ciego */
  const Ec = FR([AP + .8, 0], [AP + .8, LP]), v0 = 18, w = 6.95, VC = 6.95; { const e = -4.6; caj(B, Ec, v0, 49.2, e, 0, z(11.15), z(TC + .5), BLA); plano(B, Ec, v0 + .3, 49.2, e, -.3, z(TC - .3), LOS); caj(B, Ec, v0 - .25, v0 + .25, e, 0, z(-1), z(TC + .5), BLA); pano(B, Ec, v0, 49.2, -.55, z(-1), z(11.2), BL2);
    const Y = [v0 + .25, 20.7, 27.7, 34.7, 41.7, 48.7]; for (let k = 0; k < 5; k++) { const a = k ? Y[k] + .25 : 18.25, b = Y[k + 1] - .25, an = b - a; caj(B, Ec, Y[k + 1] - .25, Y[k + 1] + .25, -.6, .05, z(-1), z(11.2), BLA); if (an < 3) { for (const f of [0, 1, 2]) pon(D, Av, Ec, f ? (R() < .5 ? 'tb1' : 'tb0') : 'ac0', a + .1, b - .1, z(f * H + (f ? 1 : .1)), z(f * H + 3.1), -.5); continue; }
      pon(D, Av, Ec, 'lo' + (k % 3), a, b, z(.08), z(3.1), -.5); for (const f of [1, 2]) pon(D, Av, Ec, uno(['bx0', 'bx1', 'bx2']), a, b, z(f * H + .75), z(f * H + 3.5), -.5);
      const p = (s, e, h) => P3(Ec, s, e, z(h)); T.quad(p(a + .1, 1.35, 2.75), p(b - .1, 1.35, 2.75), p(b - .1, -.4, 3.45), p(a + .1, -.4, 3.45), null, ROJ); T.quad(p(a + .1, 1.35, 2.5), p(b - .1, 1.35, 2.5), p(b - .1, 1.35, 2.75), p(a + .1, 1.35, 2.75), null, C('#7d161d')); for (const s of [a + .1, b - .1]) T.tri(p(s, -.4, 3.45), p(s, 1.35, 2.75), p(s, -.4, 2.75), null, C('#8e1a21')); }
    for (const f of [1, 2]) caj(B, Ec, v0, 49.2, -.6, .02, z(f * H - .2), z(f * H + .72), BLA);
    for (let y = 11.9; y < TC; y += .9) pano(B, Ec, v0, 49, .012, z(y - .02), z(y + .02), JUNTA); }
  /* el machón de URGENCIAS, en la esquina de la carrera 20 */
  bloque(B, M, AP - 4, 49, AP + 1, LP, z(-1.5), z(18.3), BLA); { const F = FR([AP + 1, 49], [AP + 1, LP]); pon(S, As, F, 'urV', 1.35, 2.65, z(5.2), z(16.8), .04); for (let k = 1; k < 5; k++) pano(B, F, 0, 4, .01, z(k * H - .03), z(k * H + .03), JUNTA); }
  /* 3. norte: muro con juntas, la franja de vidrio con su puerta de toldo curvo, persiana roja en la esquina */
  { pano(B, N, 0, AP, 0, z(-2.5), z(ZT), BLA); for (let y = 1.25; y < ZT; y += 1.25) pano(B, N, 0, AP, .012, z(y - .02), z(y + .02), JUNTA); const s0 = AP - 7.4, s1 = AP - 2.8;
    for (let k = 1; k < 5; k++) { const f = k * H; pon(D, Av, N, uno(['rb1', 'rb2', 'rb3']), s0, s1, z(f + .6), z(f + 3.1), .04); caj(B, N, s0 - .1, s1 + .1, 0, .25, z(f + .4), z(f + .6), BLA); }
    for (const s of [s0 - .15, s1]) caj(B, N, s, s + .15, 0, .25, z(0), z(5 * H), BL2); pon(D, Av, N, 'ac0', s0 + .1, s0 + 1.4, z(.05), z(3.2), .05); pon(D, Av, N, 'ac1', s0 + 1.4, s0 + 2.9, z(.05), z(3.2), .05); pon(D, Av, N, 'ac0', s0 + 2.9, s1 - .1, z(.05), z(3.2), .05);
    for (let k = 1; k < 5; k++) pon(D, Av, N, 'ven', s1 + 1.1, s1 + 1.6, z(k * H + 1.7), z(k * H + 2.2), .04);
    const c = (s0 + s1) / 2, n = 8; for (let k = 0; k < n; k++) { const a = PI / 2 * k / n, b = PI / 2 * (k + 1) / n, q = (s, t) => P3(N, s, 1.7 * Math.sin(t), z(2.75 + 1 * Math.cos(t))); T.quad(q(s0 - .2, b), q(s1 + .2, b), q(s1 + .2, a), q(s0 - .2, a), null, ROJ); for (const s of [s0 - .2, s1 + .2]) T.tri(q(s, a), q(s, b), P3(N, s, 0, z(2.75)), null, C('#8e1a21')); }
    pon(S, As, N, 'urH', c - 2.2, c + 2.2, z(3.85), z(4.7), .3); caj(Me, N, .15, 1.5, 0, .3, z(1), z(17.4), C('#7d1a21')); for (let y = 1.2; y < 17.3; y += .28) caj(Me, N, .1, 1.55, .3, .4, z(y), z(y + .12), ROJ);
    const az = C('#2b62ad'); T.quad(P3(N, s0 + .4, .1, z(.06)), P3(N, s0 + .4, 5.4, z(-.12)), P3(N, s1 - .4, 5.4, z(-.12)), P3(N, s1 - .4, .1, z(.06)), null, az); for (const s of [s0 + .3, s1 - .3]) for (let q = 0; q < 4; q++) { const p = N.pt(s, .4 + q * 1.6); cyl(O.parts, p, z(-.1), .03, .03, 1.05, O.M.poste, 6, false); if (q < 3) for (const h of [.5, .92]) beam(O.parts, [...p, z(h)], [...N.pt(s, 2 + q * 1.6), z(h)], .05, .05, O.M.poste, false); } }
  /* 4. occidente y sur: cintas corridas y testero, estimados */
  pano(B, We, 0, LP, 0, z(-3), z(ZT), BLA); for (let k = 0; k < 5; k++) { const f = k * H; cinta(We, 2.4, 18, .03, f); cinta(We, 23.5, LP - 3, .03, f); caj(B, We, 1.8, LP - 2.4, 0, .5, z(f - .15), z(f + .85), BLA); for (const s of [19.2, 21.4]) pon(D, Av, We, 'lou', s, s + .95, z(f + .7), z(f + 3.2), .03); }
  pano(B, Su, 0, AP, 0, z(-3), z(ZT), BLA); for (let y = 1.25; y < ZT; y += 1.25) pano(B, Su, 0, AP, .012, z(y - .02), z(y + .02), JUNTA); for (let k = 0; k < 5; k++) { pon(D, Av, Su, 'tb0', 3, 4.9, z(k * H + 1.1), z(k * H + 2.5), .03); pon(D, Av, Su, 'lou', 7.4, 8.4, z(k * H + .6), z(k * H + 3.1), .03); pon(D, Av, Su, R() < .5 ? 'tb1' : 'tb0', 11, 12.9, z(k * H + 1.1), z(k * H + 2.5), .03); }
  /* 5. la cubierta: el cuarto color ladrillo, tanques y equipos */
  { const c = C('#b0705a'); bloque(B, M, 3, 18.5, 8, 24, z(ZT - .9), z(ZT + 2.4), c, LOS); bloque(B, M, 2.8, 18.3, 8.2, 24.2, z(ZT + 2.4), z(ZT + 2.6), LOS); pon(D, Av, FR([8, 18.5], [8, 24]), 'lou', 1, 2, z(ZT - .8), z(ZT + 1.4), .03); for (let q = 0; q < 7; q++) { const u = 4 + (q % 2) * 5, v = 29 + q * 3; bloque(T, M, u, v, u + 1.8, v + 1.3, z(ZT - .9), z(ZT + .2), C('#c9ccce')); cyl(O.parts, xy(u + .9, v + .65), z(ZT + .2), .5, .5, .07, O.M.oscuro, 12, false); } for (const v of [12, 14.6]) cyl(O.parts, xy(5, v), z(ZT - .9), 1, .95, 1.7, O.M.oscuro, 16); }

  /* 6. el lote: parqueadero del oriente, topes amarillos, talud con matas hasta la calle 9 y talanquera */
  O.losa(M.XY([[-3.6, -4.8], [31, -4.8], [31, 56.6], [-3.6, 56.6]]), [M.XY([[.3, .3], [.3, LP - .3], [AP - 4.3, LP - .3], [AP - 4.3, .3]])], .07, X.asf, 4, null, 1.8); { const F = FR([AP + 1, 0], [AP + 1, LP]); for (const [a, b, e] of [[0, LP, 2.6], [LP, LP + .1, 2.6]]) caj(B, F, a, b, 0, e, z(-.5), z(.14), CON); }
  const Bt = FR([31.3, -4.8], [31.3, 56.6]); for (let k = 0; k < 12; k++) { const s0 = Bt.L * k / 12, s1 = Bt.L * (k + 1) / 12; caj(B, Bt, s0, s1, -.15, .15, z(-2.4), z(.32), CON); }
  const linea = (a, b) => O.cinta([a, b], .06, .09, X.pin, 1); for (let k = 0; k <= 16; k++) { const v = 4 + k * 2.75; if (v > 45 && v < 49) continue; linea(xy(26, v), xy(30.8, v)); if (k === 16) continue; if (v < 44 || v > 48) { const F = FR([30.3, v + .5], [30.3, v + 2.2]); caj(T, F, 0, 1.7, -.08, .08, z(.05), z(.17), AMA); if (![2, 6, 7, 12].includes(k)) carro(xy(28.2, v + 1.38), [M.U[0] * (k % 3 ? 1 : -1), M.U[1] * (k % 3 ? 1 : -1)]); } }
  for (let k = 0; k < 4; k++) if (k !== 1) carro(xy(22 + (k & 1) * .2, 8 + k * 6.6), [M.V[0], M.V[1]]);
  ambulancia(X, xy(11, 56.4 - 1.2), [M.U[0], M.U[1]]);
  const piso = (k, u, v, w, h, dx, dy) => { const F = { pt: (s, e) => { const p = xy(u, v); return [p[0] + dx[0] * s + dy[0] * e, p[1] + dx[1] * s + dy[1] * e]; } }, q = (s, e) => { const p = F.pt(s, e); return [p[0], p[1], suelo(p[0], p[1]) + .1]; }; S.quad(q(-w / 2, -h / 2), q(w / 2, -h / 2), q(w / 2, h / 2), q(-w / 2, h / 2), As.uv(k)); };
  piso('sal', 23.4, 51.5, 4, 1.1, M.V, [-M.U[0], -M.U[1]]); for (const v of [14, 34]) piso('fle', 24.2, v, .9, 2.8, M.U, M.V);
  /* salida a la calle 9 por el nororiente, con su talanquera */
  { const p = xy(31.2, 50), q = xy(31.2, 46), g = z(.05); bloque(T, M, 30.8, 45.2, 31.4, 45.8, g, g + 1.15, AMA); beam(O.parts, [...xy(31.1, 45.5), g + .95], [...xy(31.1, 49.6), g + .95], .09, .1, X.ama, false); void p; void q; }
  for (let k = 0; k < 46; k++) { const v = -3 + R() * 47; mata(xy(32.4 + R() * 2.6, v), .7 + R() * .9, uno(['arbusto', 'mata', 'duranta', 'flor', 'arbusto'])); } for (const [u, v, h, e] of [[33.6, 6, 6.5, 'mango'], [34, 17, 7, 'guayacan'], [33.4, 29, 5.5, 'almendro'], [34, 40, 6.5, 'mango'], [33.5, 55, 12, 'real'], [-2.2, 58.5, 11, 'real'], [15.5, 59.6, 5.5, 'acacia'], [24, 59, 6.5, 'mango'], [-3, 30, 5.5, 'arrayan'], [-3, 12, 5, 'arrayan']]) mata(xy(u, v), h, e);
  /* carrito de comidas con su sombrilla azul */
  { const p = xy(21.3, 58.4), g = suelo(p[0], p[1]); bloque(T, M, 20.4, 57.9, 22.2, 58.9, g + .45, g + 1.15, C('#d8dadb')); bloque(T, M, 20.4, 57.9, 22.2, 58.9, g + 1.15, g + 1.2, C('#c5242b')); for (const u of [20.7, 21.9]) cyl(O.parts, xy(u, 58.4), g, .06, .06, .45, O.M.oscuro, 6, false); sombrilla(O, xy(21.3, 58.9), g, 1.4, new THREE.MeshStandardMaterial({ color: 0x1f55a8, roughness: .8, side: THREE.DoubleSide })); }

  /* 7. el sur: portería, gradas de baranda amarilla, boca del sótano entre muros de concreto y el parqueadero grande */
  { const [u0, u1, a, b] = RAM, F = FR([u0, a], [u0, b]); pano(B, F, 0, F.L, 0, ZR - 1.5, z(.4), CON); pon(S, As, F, 'por', 1, 6, ZR, ZR + 2.45, .05); caj(B, F, .7, 6.3, 0, .25, ZR + 2.45, ZR + 2.8, CON); caj(B, F, 0, F.L, -.3, 0, z(.2), z(1.1), CON);
    for (const v of [a, b]) { const s = FR([u0, v], [u1, v]); for (let k = 0; k < 5; k++) { const t0 = s.L * k / 5, t1 = s.L * (k + 1) / 5, p = s.pt((t0 + t1) / 2, v === a ? 1 : -1); caj(B, s, t0, t1, -.14, .14, ZR - 1.2, Math.max(ZR + .6, lerp(z(.6), ZR + .5, k / 4)), CON); void p; } }
    O.losa(M.XY([[u0, a + .1], [u1, a + .1], [44, a - 1], [44, b + 1.4], [u1, b - .1], [u0, b - .1]]), null, .08, X.asf, 4, null, 1.4); reja(T, xy(u0, a), xy(u0, b), 1, AMA, .5, z(1.05));
    /* tableros que tapan el desmonte de la boca: el terreno se dibuja en una malla ancha y hay que rebajarlo también por detrás de los muros */
    for (const Q of [[[21, -14.8], [u0, -14.8], [u0, -.6], [21, -.6]], [[u0 - .1, b], [31.3, b], [31.3, -.6], [u0 - .1, -.6]]]) O.tapa(M.XY(Q), null, z(.08), X.asf, 4, X.cp);
    /* portería */
    bloque(B, M, 21, -4, 24.4, -1.2, z(-.6), z(2.7), BLA); bloque(B, M, 20.6, -4.4, 24.8, -.8, z(2.7), z(2.95), BL2); pon(D, Av, FR([24.4, -4], [24.4, -1.2]), 'tb1', .45, 2.35, z(1), z(2.3), .03); pon(D, Av, FR([21, -4], [24.4, -4]), 'tb0', .7, 2.6, z(1), z(2.3), .03); pon(D, Av, FR([24.4, -1.2], [21, -1.2]), 'ac0', 1, 2, z(.05), z(2.2), .03); pon(S, As, FR([21, -4], [24.4, -4]), 'pin', -.6, 3.8, z(2.95), z(3.95), .4); bloque(T, M, 20.4, -4.38, 24.8, -4.2, z(2.95), z(3.95), C('#f1f1ee')); pon(S, As, FR([24.8, -4.2], [20.4, -4.2]), 'pin', 0, 4.4, z(2.95), z(3.95), .02);
    /* gradas hacia la avenida */
    const G0 = FR([25.2, -12.2], [22.8, -12.2]), g1 = xy(24, -17), zf = suelo(g1[0], g1[1]), n = 14, h = (z(.05) - zf) / n; const Fg = FR([22.8, -12.2], [25.2, -12.2]); for (let q = 0; q < n; q++) caj(B, Fg, 0, 2.4, q * .32, (q + 1) * .32, zf - 1, z(.05) - h * (q + 1) + .02, CON); for (const s of [.05, 2.35]) { beam(O.parts, P3(Fg, s, 0, z(1)), P3(Fg, s, n * .32, zf + 1), .06, .06, X.ama, false); for (let q = 0; q <= 4; q++) { const e = n * .32 * q / 4, t = Fg.pt(s, e); cyl(O.parts, t, zf - .2, .03, .03, lerp(z(1), zf + 1, q / 4) - zf + .2, X.ama, 6, false); } } void G0;
    O.losa(M.XY([[-6, -34], [20, -34], [20, -13], [23, -12], [23, -4.7], [-6, -4.7]]), null, .07, X.asf, 4, null, 1.8);
    for (const [v, d] of [[-31, 1], [-22.4, -1], [-17, 1]]) for (let k = 0; k <= 8; k++) { const u = -4 + k * 2.7; linea(xy(u, v - 2.4), xy(u, v + 2.4)); if (k < 8 && (k * 7 + v * 3 | 0) % 4) carro(xy(u + 1.35, v), [M.V[0] * d, M.V[1] * d]); }
    { const p = xy(-5.6, -7), g = suelo(p[0], p[1]); bloque(T, M, -6, -7.4, -5.4, -6.8, g, g + 1.15, AMA); beam(O.parts, [...xy(-5.7, -7.1), g + .95], [...xy(-.6, -7.1), g + .95], .09, .1, X.ama, false); }
    reja(T, xy(20.3, -34), xy(20.3, -13.2), 1.5, GRO, .18); reja(T, xy(-6.2, -34.2), xy(20.3, -34.2), 1.5, GRO, .18); for (let k = 0; k < 9; k++) mata(xy(22 + R() * 3, -33 + k * 2.2), k % 3 ? 1.2 + R() : 6 + R() * 2, k % 3 ? 'arbusto' : uno(['mango', 'guayacan', 'ficus'])); for (let k = 0; k < 5; k++) mata(xy(27 + k * 2.4, -13.6), .9 + R() * .5, 'duranta'); }
  for (const [u, v] of [[31.8, 0], [31.8, 20], [31.8, 38], [-4.2, -20], [20.8, -24]]) O.farola(xy(u, v), 5.5);
}

export function buildClinicas() {
  if (!CLI.listo || !JUAN.pt) return; const O = new Obra('clinicas'), Av = vidrios(), As = avisos(), mt = mats(), gv = Av.mat(.75), gs = As.mat(.8); gv.roughness = .16; gv.metalness = .25; gs.roughness = .7;
  TRK.nightMats = (TRK.nightMats || []).concat([gv, gs]);
  const plastico = (map, o) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, o));
  const X = { O, Av, As, mt, B: O.buf(mt.muro), Me: O.buf(mt.metal), Pu: O.buf(mt.pulido), T: O.buf(mt.tono), Ba: O.buf(mt.baran, false, 3), D: O.buf(gv, false, 1), S: O.buf(gs, false, 2), asf: O.S.asf, pin: plastico(null, { color: 0xe9e7dc }), ama: new THREE.MeshStandardMaterial({ color: 0xe9b912, roughness: .55 }), co: caja(OV.XY([[0, 0], [35.7, 0], [35.7, 15.6], [0, 15.6]])), cp: caja(PM.XY([[0, 0], [AP, 0], [AP, LP], [0, LP]])) };
  oval(X); pinares(X); const g = O.fin(); G.scene.add(g); CLI.group = g; CLI.tri = O.tri; CLI.ready = true;
}
