/* Avenida Pinares (Pereira): la carrera 17, de la glorieta de la calle 14 a la avenida Juan B. Gutiérrez, y los edificios que rodean la
   glorieta. La glorieta misma, con su puente, es calle14.js; la Juan B. Gutiérrez, juanb.js.

   · Avenida (745 m): dos calzadas de dos carriles y separador de césped con su hilera de sabinos; franja de prado y andén a los dos lados.
     Sube de 1.402 a 1.440 m y baja a 1.434 (perfil del IGAC 1:1.000); losas de concreto junto a la calle 13 y del parqueadero al oriente.
   · Edificios: plantas de OpenStreetMap y del IGAC, con cota de cubierta donde la hay; fachadas, balcones, negocios y antejardines según las
     vistas de calle de 2019 a 2026. PIELES son los lienzos de fachada; FICHAS, un edificio por renglón.
   Estimado: la altura de los que no traen cota, las fachadas laterales y traseras, los locales que tapan los árboles, el mobiliario y los carros.
   Los datos (pinaresdata.js) los escribe tools/pinares.py. */
import * as THREE from 'three';
import { lerp, clamp, smooth } from '../util.js';
import { W, M as META, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { Obra, Mascara, areaP, dentro, dlinea, centro, caja, corrido, hash, rnd } from './bloques.js';
import { cyl, beam, box } from './victoria.js';
import { tex, ring } from './landmarks.js';
import { poner } from './carros.js';
import { arbol } from './arboles.js';
import { tinte as C } from './plazasol.js';
import { materiales } from './circunvalar.js';
import { JUAN } from './juanb.js';
import { PIN as D } from './pinaresdata.js';

export const PINA = { ready: false, listo: false, group: null, tri: 0, edificios: 0, arboles: 0, carros: 0, ocultos: 0, bocas: [] };
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
const X0 = 3180, Y0 = 2250, X1 = 4080, Y1 = 2780, enCaja = (x, y) => x > X0 && x < X1 && y > Y0 && y < Y1;

/* ───────── el eje: la media de las dos calzadas, cada 2 m. o > 0: al norte (izquierda, yendo hacia la Juan B. Gutiérrez) ───────── */
const AX = (() => { const E = D.eje; let P = [E[0]]; for (let k = 1; k < E.length; k++) { const a = E[k - 1], b = E[k], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let i = 1; i <= n; i++) P.push([0, 1, 2].map(q => lerp(a[q], b[q], i / n))); }
  for (let v = 0; v < 8; v++) P = P.map((p, i) => (i === 0 || i === P.length - 1 ? p : p.map((c, q) => (P[i - 1][q] + 2 * c + P[i + 1][q]) / 4))); return P; })();
const AD = [0]; for (let k = 1; k < AX.length; k++) AD.push(AD[k - 1] + Math.hypot(AX[k][0] - AX[k - 1][0], AX[k][1] - AX[k - 1][1]));
const L = AD[AX.length - 1];
function at(s) { let a = 1, b = AX.length - 1; while (a < b) { const m = (a + b) >> 1; if (AD[m] < s) a = m + 1; else b = m; } const p = AX[Math.max(0, a - 2)], q = AX[Math.min(AX.length - 1, a + 1)], u = AX[a - 1], v = AX[a], t = (s - AD[a - 1]) / (AD[a] - AD[a - 1]), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [lerp(u[0], v[0], t), lerp(u[1], v[1], t), (q[0] - p[0]) / l, (q[1] - p[1]) / l, lerp(u[2], v[2], clamp(t, 0, 1))]; }
const pt = (s, o) => { const q = at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; };
function st(x, y, lim) {
  let bk = 0, bd = 1e9; for (let k = 0; k < AX.length; k += 8) { const d = (AX[k][0] - x) ** 2 + (AX[k][1] - y) ** 2; if (d < bd) { bd = d; bk = k; } } if (bd > (lim + 18) ** 2) return null;
  bd = lim * lim; let bs = -1, bo = 0; for (let k = Math.max(1, bk - 9); k <= Math.min(AX.length - 1, bk + 10); k++) { const a = AX[k - 1], b = AX[k], sx = b[0] - a[0], sy = b[1] - a[1], l2 = sx * sx + sy * sy, t = clamp(((x - a[0]) * sx + (y - a[1]) * sy) / l2, 0, 1), dx = x - a[0] - sx * t, dy = y - a[1] - sy * t, d = dx * dx + dy * dy; if (d < bd) { const l = Math.sqrt(l2); bd = d; bs = AD[k - 1] + l * t; bo = (sx * dy - sy * dx) / l; } }
  return bs < 0 ? null : [bs, bo];
}
/* sección, desde el eje: medio separador, calzada (7 m), franja de prado, andén */
const HS = 1.35, HB = 8.35, OV = 11.1, OA = 13.4, OP = 14.6, ZC = .15, ZA = .32, S0 = 20, RAD = 3;
const hs = s => (s < 24 ? lerp(Math.max(HS, at(s)[4] - 3.6), HS, smooth(10, 24, s)) : HS);
const tabla = T => s => { let k = 1; while (k < T.length - 1 && T[k][0] < s) k++; const a = T[k - 1], b = T[k]; return lerp(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0]), 0, 1)); };
const zp = tabla(D.perfil), Z = s => (zp(s - 9) + zp(s - 4) + 2 * zp(s) + zp(s + 4) + zp(s + 9)) / 6;
const enVia = (x, y, m) => { if (!enCaja(x, y)) return false; const q = st(x, y, 24); return !!q && q[0] > S0 && q[0] < L - .05 && Math.abs(q[1]) < HB + m; };
const enJuan = (x, y, m) => { const q = JUAN.st && JUAN.st(x, y, 20); return !!q && Math.abs(q[1]) < 7 + m; };

/* ───────── el suelo: plano de borde a borde con la cota del IGAC; afuera, vuelve al relieve en 22 m ───────── */
export function padPinares() {
  const top = (x, y, z) => { const q = st(x, y, 40); if (!q || q[0] < 6) return z; const k = (1 - smooth(OP + 1, OP + 23, Math.abs(q[1]))) * smooth(8, 34, q[0]) * (1 - smooth(L - 26, L - 4, q[0])); return k > 0 ? lerp(z, Z(q[0]), k) : z; };
  (W.pads = W.pads || []).push({ x0: 3290, y0: 2310, x1: 4060, y1: 2590, calles: true, top, cut: top }); PINA.pad = true;
}

/* ───────── plantas ───────── */
const E = k => { const e = D.edif[k]; return e ? e[1] : null; }, O_ = n => 'o15' + n;
const antih = P => (areaP(P) < 0 ? P.slice().reverse() : P);
/* calcadas de la foto aérea: Quality, el bloque blanco y gris, la torre crema, las dos torres de remate en arco, la torre de balcones curvos
   y los dos cuerpos altos de MegaCentro */
const QUAL = [[3467, 2514], [3495, 2492], [3503, 2511], [3476, 2533]], GRISB = [[3775, 2419], [3788, 2417], [3791, 2440], [3778, 2442]], CREMA = [[3794, 2416], [3821, 2411.5], [3824, 2432], [3797, 2436.5]];
const MB1 = [[3841, 2411], [3861.5, 2407.8], [3864, 2424], [3843.5, 2427.5]], MB2 = [[3867, 2408], [3887.5, 2405], [3890, 2421.5], [3869.5, 2424.5]], TBL = [[3905.5, 2403.5], [3931.5, 2399.8], [3934.5, 2423], [3908.5, 2426]];
const MC1 = [[3339.5, 2431.5], [3372, 2428], [3368, 2396], [3335.5, 2400]], MC2 = [[3385, 2418], [3424.5, 2411.5], [3421.5, 2385], [3381, 2390]];

/* un renglón por edificio. k: planta · e: piel del frente · l: piel de los costados · n: pisos sobre la planta baja · h, hb: alto de piso y de
   planta baja · zt: cota de cubierta (si se da, ajusta h) · col: tinte · r: cubierta · cor: losa volada [vuelo, espesor] · b: balcones
   { t: tipo, c: cada cuántos vanos, f: desde cuál, d: vuelo, a: color del antepecho } · hacia: hacia dónde mira (si no, a la avenida) */
const BLA = C('#e4e3df'), GRC = C('#c9ccce'), GRO = C('#6d7378'), CRE = C('#ece2cb'), LADR = C('#9c6048'), NEG = C('#25272a'), GLO = [3277.6, 2565.1];
const FICHAS = [
  /* glorieta: torre de espejo, CASTOR y los demás */
  { k: 'i7490', e: 'esp', l: 'esp', n: 11, hb: 3.6, zt: 1443, cor: [.7, 1.1, LADR], pp: 1.4, b: { t: 'r', c: 5, f: 2, d: 1, a: LADR, w: .7 } },
  { k: 'cas', e: 'azu', l: 'azu', n: 3, h: 3.6, hb: 3.8, hacia: GLO, z0: 1403, sinB: 1 },
  { k: O_('70189452'), e: 'loc', n: 1, hacia: GLO, cor: [.5, .4, BLA] }, { k: O_('70189453'), e: 'loc', n: 1, hacia: GLO }, { k: O_('70189454'), e: 'loc', n: 1, hacia: GLO, col: [.94, .97, 1] }, { k: O_('70189455'), e: 'cas', n: 1, hacia: GLO, r: 'teja' },
  { k: O_('70189456'), e: 'cas', n: 1, r: 'teja' }, { k: O_('70189457'), e: 'cas', n: 0 }, { k: O_('70189458'), e: 'lad', n: 1, r: 'teja' }, { k: O_('70189459'), e: 'cas', n: 1, r: 'teja' }, { k: O_('70189460'), e: 'loc', n: 1, r: 'met' }, { k: O_('70189437'), e: 'cas', n: 1 },
  { k: O_('70189440'), e: 'mod', n: 0 }, { k: O_('70189442'), e: 'mod', n: 1 }, { k: O_('70189441'), e: 'mod', n: 2, col: [.86, .87, .88] }, { k: O_('70189443'), e: 'mod', n: 0 }, { k: O_('70189445'), e: 'mod', n: 1 }, { k: O_('70189447'), e: 'mod', n: 2, cor: [.7, .3, BLA], b: { t: 'v', c: 2, f: 0, d: 1.2 } }, { k: O_('70189448'), e: 'mod', n: 2, col: [.86, .87, .88], cor: [.5, .3, BLA] }, { k: O_('70189449'), e: 'mod', n: 1 },
  { k: O_('69831509'), e: 'loc', n: 0, hb: 4.6, hacia: GLO, r: 'met', cor: [.4, .7, BLA] }, { k: O_('69831510'), e: 'loc', n: 1, hacia: [3245, 2600], r: 'met' }, { k: O_('69831507'), e: 'loc', n: 1, hacia: [3210, 2620] }, { k: O_('69831508'), e: 'cas', n: 1 }, { k: O_('69831511'), e: 'cas', n: 1, r: 'teja' },
  { k: O_('70092563'), e: 'nav', n: 0, hb: 5, r: 'met', hacia: GLO }, { k: O_('70092567'), e: 'nav', n: 0, hb: 4.4, r: 'gris', hacia: GLO }, { k: O_('70092566'), e: 'cas', n: 0, hacia: GLO, r: 'met' }, { k: O_('70092565'), e: 'nav', n: 0, hb: 5.6, r: 'gris', hacia: [3290, 2495] },
  { k: O_('75831529'), e: 'cre', l: 'lad', n: 7, h: 2.9, zt: 1430.1, hacia: [3290, 2440], cor: [.5, .4, CRE], b: { t: 'r', c: 2, f: 1, d: 1.1, a: CRE } }, { k: O_('75831531'), e: 'cre', l: 'lad', n: 7, h: 2.9, zt: 1430.1, hacia: [3290, 2440], cor: [.5, .4, CRE], b: { t: 'r', c: 2, f: 1, d: 1.1, a: CRE } },
  { k: 'o520794948', e: 'ban', l: 'ban', n: 4, h: 3.8, hb: 4.4, hacia: [3240, 2700], cor: [.7, .5, BLA] }, { k: 'o520792659', e: 'loc', l: 'mod', n: 1, r: 'met', hacia: [3300, 2670] },
  { k: 'i8326', e: 'mal', l: 'mal', n: 2, h: 4.4, hb: 5, z0: null, pp: 1.2 }, { k: 'mc1', e: 'ban', l: 'mal', n: 8, h: 3.6, zt: 1449.1, sol: 1, cor: [.4, .8, BLA] }, { k: 'mc2', e: 'mal', l: 'ban', n: 6, h: 3.7, zt: 1444, sol: 1, cor: [.4, .8, BLA] },
  /* avenida, costado sur, de occidente a oriente */
  { k: 'i7480', e: 'crb', n: 6, zt: 1428.2, r: 'teja', cor: [1.5, .35, CRE], b: { t: 'l', c: 1, f: 0, d: 1.5, a: BLA } }, { k: 'i7472', e: 'crb', n: 6, zt: 1427.9, r: 'teja', cor: [1.3, .35, CRE], b: { t: 'l', c: 1, f: 0, d: 1.4, a: BLA } }, { k: 'i7465', e: 'crb', n: 6, zt: 1427.9, r: 'teja', cor: [1.3, .35, CRE], b: { t: 'l', c: 2, f: 0, d: 1.3, a: BLA } },
  { k: O_('76060862'), e: 'tbl', n: 4, zt: 1433.4 }, { k: O_('76060864'), e: 'tbl', n: 5, zt: 1433.4, cor: [.5, .3, BLA], b: { t: 'r', c: 2, f: 0, d: 1.3, a: BLA } }, { k: O_('76060865'), e: 'tbl', n: 4 }, { k: O_('76060866'), e: 'tbl', n: 4, b: { t: 'v', c: 2, f: 1, d: 1.2 } }, { k: O_('76060867'), e: 'tbl', n: 4, b: { t: 'v', c: 2, f: 1, d: 1.2 } },
  { k: 'i7450', e: 'tbl', col: [.95, .95, .93], n: 10, zt: 1453.5, b: { t: 'r', c: 2, f: 0, d: 1.5, a: BLA } }, { k: 'i7436', e: 'tbl', n: 4, zt: 1435.1 }, { k: 'i7444', e: 'tgr', n: 5, zt: 1440.3, b: { t: 'v', c: 2, f: 1, d: 1.3 } }, { k: 'i8330', e: 'tbl', n: 4 },
  { k: 'i7435', e: 'tbl', n: 14, zt: 1467.6, col: [.97, .9, .78], b: { t: 'c', c: 2, f: 0, d: 1.5, a: BLA } }, { k: 'i7432', e: 'tbl', n: 17, zt: 1479.3, col: [.98, .92, .82], b: { t: 'r', c: 2, f: 1, d: 1.5, a: BLA } }, { k: 'i8328', e: 'tgr', n: 6, zt: 1447.7 },
  { k: O_('72224309'), e: 'tbl', n: 11, h: 3, r: 'met', sol: 1, b: { t: 'l', c: 2, f: 0, d: 1.4, a: BLA } }, { k: 'i7407', e: 'lad', n: 2, zt: 1438.9, r: 'teja' },
  { k: O_('70222219'), e: 'tgr', n: 11, h: 2.95, cor: [.6, .5, BLA], b: { t: 'r', c: 3, f: 1, d: 1.2, a: GRC } }, { k: 'i7395', e: 'tbl', n: 9, zt: 1461, b: { t: 'v', c: 2, f: 1, d: 1.2 } },
  { k: O_('70222221'), e: 'tfr', l: 'tgr', n: 12, h: 2.95, cor: [.4, .8, GRO], b: { t: 'v', c: 3, f: 2, d: 1.3 } },
  { k: 'i8336', e: 'sup', l: 'nav', n: 0, hb: 6.6, r: 'met', pp: 1.3 },
  { k: 'i8344', e: 'lad', n: 8, zt: 1466, b: { t: 'c', c: 2, f: 0, d: 1.3, a: LADR } }, { k: O_('75884762'), e: 'lad', n: 9, h: 2.8, b: { t: 'c', c: 2, f: 0, d: 1.4, a: LADR }, pp: 1.5 },
  { k: O_('76040704'), e: 'lad', n: 0 }, { k: O_('76040705'), e: 'lad', n: 1, r: 'teja' }, { k: O_('76040706'), e: 'lad', n: 1, r: 'teja' }, { k: O_('76040708'), e: 'lad', n: 1, r: 'teja' }, { k: O_('76040707'), e: 'lad', n: 1, r: 'teja' },
  { k: O_('76040711'), e: 'lbl', n: 6, zt: 1454.9, hb: 3.6, r: 'teja', b: { t: 'n', c: 2, f: 1, d: 1.2 } }, { k: O_('76040710'), e: 'lbl', n: 6, zt: 1454.9, hb: 3.6, b: { t: 'n', c: 2, f: 1, d: 1.2 } }, { k: 'i7368', e: 'lbl', n: 6, zt: 1457, r: 'teja' },
  /* avenida, costado norte, de occidente a oriente */
  { k: O_('76917904'), e: 'mod', n: 1 }, { k: O_('76917903'), e: 'mod', n: 1 }, { k: O_('76917902'), e: 'mod', n: 1, r: 'met' }, { k: O_('76917905'), e: 'lad', n: 1, r: 'teja' },
  { k: O_('76917907'), e: 'ban', l: 'mod', n: 2, h: 3.5, hb: 3.8, cor: [1.2, .5, BLA] }, { k: O_('76917908'), e: 'ban', l: 'mod', n: 1, h: 3.8, hb: 4.2, r: 'met', cor: [.6, .9, BLA] }, { k: O_('76917910'), e: 'mod', n: 2, cor: [.5, .3, BLA] }, { k: O_('76917911'), e: 'mod', n: 1, b: { t: 'v', c: 1, f: 0, d: 1.2 } }, { k: O_('76918466'), e: 'cas', n: 1, r: 'teja' },
  { k: O_('76918467'), e: 'lad', n: 6, h: 2.9, b: { t: 'r', c: 3, f: 1, d: .9, a: LADR }, pp: 1.3 }, { k: O_('76913754'), e: 'cen', l: 'tbl', n: 10, h: 2.9, cor: [.5, .4, BLA], b: { t: 'c', c: 3, f: 0, d: 1.6, a: BLA } },
  { k: 'qual', e: 'lam', l: 'tbl', n: 5, h: 3.4, hb: 4, cor: [.4, .7, BLA] },
  { k: O_('76429546'), e: 'loc', l: 'cas', n: 1, cor: [.5, .4, GRO] }, { k: O_('76429547'), e: 'gra', l: 'gra', n: 5, h: 2.9, hb: 3.2, b: { t: 'c', c: 2, f: 0, d: 1.3, a: GRC }, pp: 1.4 }, { k: O_('76429548'), e: 'cas', n: 1, cor: [.6, .35, BLA], r: 'teja' }, { k: O_('76429549'), e: 'cas', n: 1, r: 'teja', col: [1, .97, .9] },
  { k: O_('76429550'), e: 'dom', l: 'cas', n: 0, hb: 5.4, r: 'met', pp: 1 }, { k: 'o132473420', e: 'neg', l: 'tgr', n: 6, h: 3, hb: 3.4, pp: 1.2, b: { t: 'r', c: 4, f: 1, d: .9, a: BLA } }, { k: 'o132473418', e: 'lad', n: 6, h: 2.9, b: { t: 'r', c: 2, f: 0, d: 1.6, a: BLA }, pp: 1.2 }, { k: 'x2431', e: 'cas', n: 1, r: 'teja' },
  { k: 'x2419', e: 'lad', n: 1, r: 'fib' }, { k: O_('70709375'), e: 'loc', l: 'cas', n: 1, r: 'met' }, { k: O_('70709370'), e: 'mod', n: 0 }, { k: O_('70709371'), e: 'mod', n: 0 }, { k: O_('70709374'), e: 'mod', n: 2, cor: [.4, .3, BLA] }, { k: O_('76402146'), e: 'loc', l: 'cas', n: 1, r: 'teja' },
  { k: 'o1101354983', e: 'lcl', l: 'lcl', n: 6, h: 2.9, r: 'teja', b: { t: 'r', c: 2, f: 1, d: 1.3, a: CRE } },
  { k: 'gris', e: 'neg', l: 'tgr', n: 5, h: 3, b: { t: 'r', c: 3, f: 0, d: 1, a: BLA }, pp: 1.3 }, { k: 'crema', e: 'tbl', n: 12, h: 2.85, col: [.95, .87, .7], cor: [.4, .5, CRE], b: { t: 'c', c: 2, f: 0, d: 1.7, a: CRE } },
  { k: 'mb1', e: 'tfr', l: 'tbl', n: 10, h: 2.9, arco: 1, b: { t: 'r', c: 2, f: 0, d: 1.5, a: BLA } }, { k: 'mb2', e: 'tfr', l: 'tbl', n: 10, h: 2.9, arco: 1, b: { t: 'r', c: 2, f: 0, d: 1.5, a: BLA } },
  { k: 'tbl', e: 'tbl', l: 'tgr', n: 12, zt: 1475, cor: [.5, .5, BLA], b: { t: 'c', c: 2, f: 0, d: 1.7, a: BLA } },
  { k: 'esq', e: 'lad', n: 2, h: 2.9, r: 'teja', col: [.95, .9, .86] },
  ...['61', '62', '63', '64', '65', '66', '67', '68', '69', '70', '71', '72'].map(k => ({ k: 'o15755031' + k, e: 'lad', n: 1, h: 3.1, r: 'teja' }))
];
const PROPIAS = { cas: null, esq: [[4007, 2393], [4028, 2399.5], [4044, 2411.5], [4037, 2420.5], [4021, 2409], [4005.5, 2405]], qual: QUAL, gris: GRISB, crema: CREMA, mb1: MB1, mb2: MB2, tbl: TBL, mc1: MC1, mc2: MC2 };
/* CASTOR: las dos plantas del mapa son un solo edificio de frente curvo */
PROPIAS.cas = [[3307.5, 2543.5], [3313, 2549.5], [3322, 2566], [3318, 2577], [3318.8, 2598], [3301, 2600], [3301.3, 2590], [3303, 2582], [3300.5, 2573], [3301.8, 2565], [3304.2, 2556]];
const planta = k => { if (PROPIAS[k]) return antih(PROPIAS[k]); const x = { x2431: 'o1576430426', x2419: 'o1576402142' }[k] || k; return E(x) ? antih(E(x)) : null; };
/* las casas en hilera de Aragón van aparte */
const HILERA = 'i8346';

/* ───────── antes de levantar la ciudad ───────── */
const LISTA = [];
export function prepPinares() {
  if (!PINA.pad || !W.roads || !W.cellPT) return;
  for (const f of FICHAS) { const P = planta(f.k); if (!P) { console.warn('pinares: sin planta', f.k); continue; } LISTA.push([f, P]); }
  const gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || f(x, y); }, B = [];
  W.roads.forEach(r => { const Q = r.P; if (Q.rio || Q.pin || r.cls === 3 || r.cls === 4) return; const N = Q.length / 2; let n = 0, t = 0; for (let k = 0; k < N; k++) { t++; if (enVia(Q[k * 2], Q[k * 2 + 1], 1)) n++; } if (!n) { let cr = false; for (let k = 1; k < N && !cr; k++) for (let i = 1; i < 8 && !cr; i++) cr = enVia(lerp(Q[k * 2 - 2], Q[k * 2], i / 8), lerp(Q[k * 2 - 1], Q[k * 2 + 1], i / 8), 1); if (!cr) return; } Q.pin = true;
    const m = a => (x, y) => enVia(x, y, a); if (r.cls < 5) { gancho(Q, 'sinCalzada', (x, y) => enVia(x, y, -.3) || Math.hypot(x - AX[AX.length - 1][0], y - AX[AX.length - 1][1]) < 9); gancho(Q, 'sinAnden', m(OA - HB + 1.2)); } else gancho(Q, 'sinCalzada', m(OA - HB));  gancho(Q, 'sinPoste', m(8)); gancho(Q, 'sinFarola', m(8)); if (r.cls > 2) return;
    /* bocacalles: dónde corta la vía el borde de la calzada */
    for (let k = 1; k < N; k++) for (let i = 0; i < 12; i++) { const f = j => st(lerp(Q[k * 2 - 2], Q[k * 2], j / 12), lerp(Q[k * 2 - 1], Q[k * 2 + 1], j / 12), 26), a = f(i), b = f(i + 1); if (!a || !b) continue; for (const sd of [1, -1]) if ((a[1] * sd - 9.8) * (b[1] * sd - 9.8) < 0 && a[0] > S0 && a[0] < L - 12) { const s = (a[0] + b[0]) / 2, in_ = Math.abs(b[0] - a[0]) / Math.max(.2, Math.abs(b[1] - a[1])); B.push({ s, sd, hb: (r.hw + .5) * Math.min(1.7, Math.hypot(1, in_)) }); } } });
  B.sort((a, b) => a.sd - b.sd || a.s - b.s); for (const m of B) { const u = PINA.bocas[PINA.bocas.length - 1]; if (u && u.sd === m.sd && m.s - m.hb < u.s + u.hb + 2) { const a = Math.min(u.s - u.hb, m.s - m.hb), b = Math.max(u.s + u.hb, m.s + m.hb); u.s = (a + b) / 2; u.hb = (b - a) / 2; } else PINA.bocas.push(m); }
  if (W.junc) for (const J of W.junc) if (enVia(J.x, J.y, 2)) { J.sinAnden = true; J.lift = -3; }
  { const pv = W.sinSenal; W.sinSenal = (x, y) => (pv && pv(x, y)) || enVia(x, y, 6); }
  /* las cajas del mapa que ocupan el sitio de los edificios de aquí */
  const PP = LISTA.map(l => l[1]).concat([antih(E(HILERA)), antih(E('i8345')), antih(E('o1575501108'))]), CC = PP.map(centro);
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (W.bHide[b] || !enCaja(x, y)) continue; const Q = ring(b); let fuera = PP.some((P, i) => (dentro(x, y, P) || dentro(CC[i][0], CC[i][1], Q))); if (!fuera) { let c = 0; for (const p of Q) if (PP.some(P => dentro(p[0], p[1], P) && dlinea(p[0], p[1], P, true) > .8)) c++; fuera = c * 2 >= Q.length; } if (!fuera) { const q = st(x, y, OA); fuera = !!q && q[0] > 8 && q[0] < L; } if (!fuera) fuera = x > 3291 && x < 3337 && y > 2494 && y < 2524; if (fuera) { W.bHide[b] = 1; PINA.ocultos++; } }
  const m = new Mascara(X0, Y0, X1, Y1, 2), ln = []; for (let s = 6; s <= L; s += 5) ln.push(pt(s, 0)); m.linea(ln, OP + 1); for (const P of PP) m.poli(P, 2.5); for (const [a, b, sd, , o] of LOTES) m.poli([pt(a, sd * OA), pt(b, sd * OA), pt(b, sd * o), pt(a, sd * o)], 1); m.aplica();
  if (META.labels && !META.labels.some(l => l[0] === 'Pinares')) META.labels.push(['Pinares', 3700, 2400, 2]);
  PINA.listo = true;
}
/* antejardines: [s0, s1, costado, suelo, hasta qué desvío] */
const LOTES = [[42, 54, 1, 'con', 18], [55, 82, 1, 'adoq', 18], [82, 112, 1, 'con', 18], [112, 128, 1, 'pasto', 17], [130, 147, 1, 'con', 19], [150, 186, 1, 'con', 16.5], [201, 224, 1, 'con', 17], [224, 242, 1, 'adoq', 17], [242, 261, 1, 'adoq', 17], [261, 278, 1, 'pasto', 17], [278, 301, 1, 'asf', 31], [301, 319, 1, 'adoq', 18], [319, 345, 1, 'con', 18],
  [364, 382, 1, 'con', 16], [384, 397, 1, 'asf', 18], [397, 414, 1, 'con', 18], [416, 452, 1, 'pasto', 20], [472, 488, 1, 'con', 18], [488, 522, 1, 'adoq', 19], [533, 556, 1, 'con', 17], [558, 583, 1, 'con', 17], [600, 627, 1, 'adoq', 18], [630, 724, 1, 'pasto', 16],
  [20, 34, -1, 'con', 19], [50, 80, -1, 'laja', 18], [92, 112, -1, 'pasto', 19], [152, 176, -1, 'pasto', 17], [196, 212, -1, 'adoq', 18], [216, 242, -1, 'pasto', 17], [246, 272, -1, 'con', 16], [276, 298, -1, 'pasto', 16], [304, 344, -1, 'con', 17], [372, 402, -1, 'pasto', 20], [408, 440, -1, 'pasto', 19], [444, 534, -1, 'asf', 27], [546, 603, -1, 'hex', 17], [605, 625, -1, 'adoq', 17], [628, 656, -1, 'con', 18], [658, 716, -1, 'asf', 19.5]];

/* ───────── pieles: lienzos de fachada de 4 vanos (3,6 m) × 4 filas: planta baja, dos pisos y muro liso. x < 0,3 m queda liso ───────── */
const BW = 3.6, HP = 3;
const F = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const mota = (c, R, n, cols, s0, s1) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; const s = s0 + R() * (s1 - s0); c.fillRect(R() * BW, R() * HP, s, s * .5); } };
const vid = (c, x, y, w, h, c0, c1) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c0); g.addColorStop(1, c1); c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.moveTo(x + w * .1, y); c.lineTo(x + w * .35, y); c.lineTo(x + w * .7, y + h); c.lineTo(x + w * .45, y + h); c.fill(); };
const ladr = (c, R, col, K) => { F(c, 0, 0, BW, HP, col); mota(c, R, 170, K, .14, .32); c.fillStyle = 'rgba(70,40,28,.16)'; for (let q = 0; q < HP; q += .2) c.fillRect(0, q, BW, .02); };
const pan = (c, R, col) => { F(c, 0, 0, BW, HP, col); mota(c, R, 110, ['rgba(90,90,80,.05)', 'rgba(255,255,255,.1)'], .15, .7); F(c, 0, HP - .05, BW, .05, 'rgba(0,0,0,.09)'); };
const vent = (c, x, y, w, h, m, n, c0, c1) => { F(c, x - .07, y - .1, w + .14, .08, 'rgba(0,0,0,.2)'); F(c, x - .06, y - .06, w + .12, h + .12, m); vid(c, x, y, w, h, c0 || '#2f3b44', c1 || '#5b6f7a'); for (let k = 1; k < (n || 2); k++) F(c, x + w * k / (n || 2) - .025, y, .05, h, m); };
const NAR = ['#ad6c50', '#c08263', '#b67558', '#c68c6d'], CLA = ['#c39a7a', '#d0a988', '#b98d6d', '#d8b596'];
const porton = (c, x, w, h, col) => { F(c, x, 0, w, h, col); for (let y = .25; y < h; y += .27) F(c, x, y, w, .03, 'rgba(0,0,0,.28)'); F(c, x - .06, h, w + .12, .08, 'rgba(0,0,0,.3)'); };
const pta = (c, x, w, h) => { F(c, x - .08, 0, w + .16, h + .1, '#2a2622'); vid(c, x, 0, w, h, '#39464e', '#6b7f88'); F(c, x + w / 2 - .03, 0, .06, h, '#2a2622'); };
const vitr = (c, x, w, h, m) => { F(c, x - .06, 0, w + .12, h + .08, m || '#3a3f44'); vid(c, x, .1, w, h - .1, '#2b363e', '#6d838d'); F(c, x + w / 2 - .02, .1, .04, h - .1, m || '#3a3f44'); for (let k = 0; k < 5; k++) F(c, x + .15 + k * w / 5.4, .1, .28, .5 + ((k * 7) % 4) * .18, ['#a5553d', '#c9b48a', '#4d6b7a', '#d8d4c8', '#7d8f5a'][k]); };
/* r: 0 planta baja, 1 y 2 pisos, 3 liso · b: vano */
const PIELES = {
  /* muro cortina de espejo azulado, con el cielo y las nubes reflejados */
  esp: { m: { roughness: .12, metalness: .55, envMapIntensity: 1.25 }, f(c, r, b, R) { if (r === 3) { ladr(c, R, '#a8694c', NAR); return; } const K = ['#6b8096', '#7d93a8', '#61778e', '#8fa3b5', '#748a9f', '#9db0bf', '#5a7087']; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const q = K[(R() * 7) | 0]; vid(c, i * .9, j, .9, 1, q, K[(R() * 7) | 0]); } if (r && b === 2 && r === 2) F(c, 1.8, 1, .9, 1, '#1b2530'); for (let i = 0; i <= 4; i++) F(c, i * .9 - .02, 0, .04, HP, '#cfd6da'); for (let j = 0; j < 3; j++) F(c, 0, j - .02, BW, .04, '#cfd6da'); }, luz: (r, b) => [[.05 + (b % 2) * .9, .05, .8, .9]] },
  /* vidrio azul oscuro (CASTOR) */
  azu: { m: { roughness: .1, metalness: .5, envMapIntensity: 1.1 }, f(c, r, b, R) { if (r === 3) { F(c, 0, 0, BW, HP, '#1a2d50'); return; } const K = ['#14233f', '#1a2d50', '#203862', '#101c34']; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) vid(c, i * 1.2, j * 1.5, 1.2, 1.5, K[(R() * 4) | 0], K[(R() * 4) | 0]); for (let i = 0; i <= 3; i++) F(c, i * 1.2 - .015, 0, .03, HP, '#465a7a'); for (let j = 0; j < 2; j++) F(c, 0, j * 1.5 - .015, BW, .03, '#465a7a'); if (!r) { F(c, 0, 0, BW, .3, '#dcdedd'); if (b === 1) pta(c, .7, 2.2, 2.4); } }, luz: (r, b) => (r === 0 || b === 2 ? [[1.25, 1.55, 1.1, 1.4]] : []) },
  /* vidrio negro entre machones blancos */
  neg: { m: { roughness: .3, metalness: .25 }, f(c, r, b, R) { pan(c, R, '#eceae5'); if (r === 3) return; if (!r) { if (b === 0) porton(c, .5, 2.7, 2.3, '#4a3526'); else if (b === 1) pta(c, .9, 1.8, 2.3); else vitr(c, .5, 2.7, 2.4); return; } vid(c, .35, .05, BW - .35, HP - .1, '#15191d', '#39444c'); for (let x = .35; x < BW; x += .65) F(c, x - .02, 0, .04, HP, '#5a6166'); F(c, .35, 1, BW, .05, '#5a6166'); }, luz: (r, b) => [[.4, 1.05, 1.2, 1.8], [2, 1.05, 1.2, 1.8]] },
  /* piel de listones cafés sobre vidrio (Quality) */
  lam: { m: {}, f(c, r, b, R) { if (r === 3 || (r && b === 3)) { pan(c, R, '#e9e8e3'); if (r !== 3) vent(c, 1.2, .7, 1.5, 1.5, '#3a3f44', 2); return; } if (!r) { pan(c, R, '#e6e4de'); vitr(c, .4, 2.9, 2.5, '#2c2f32'); return; } F(c, 0, 0, BW, HP, '#5a3a28'); for (let y = 0; y < HP; y += .15) { F(c, 0, y, BW, .1, ['#b07a55', '#a36e4a', '#bb8560', '#a87350'][(R() * 4) | 0]); F(c, 0, y + .08, BW, .02, 'rgba(0,0,0,.3)'); } F(c, 0, 0, .06, HP, '#6b3b25'); F(c, 1.8, 0, .06, HP, '#6b3b25'); }, luz: (r, b) => (r ? [] : [[.4, .1, 2.9, 2.4]]) },
  /* oficinas: bandas corridas de vidrio azul oscuro y losas claras */
  ban: { m: { roughness: .4, metalness: .15 }, f(c, r, b, R) { pan(c, R, '#e9eae8'); if (r === 3) return; if (!r) { vitr(c, .3, 3.2, 2.6, '#8d9498'); if (b === 1) pta(c, 1, 1.8, 2.4); return; } vid(c, 0, .55, BW, 1.95, '#1d2e44', '#486584'); for (let x = 0; x < BW; x += 1.2) F(c, x, .55, .05, 1.95, '#90a0ac'); F(c, 0, 2.5, BW, .06, 'rgba(0,0,0,.3)'); }, luz: (r, b) => [[.05, .6, 1.1, 1.8], [2.45, .6, 1.1, 1.8]] },
  /* paneles blancos y paños altos de vidrio (centro médico y comercial) */
  mal: { m: { roughness: .6 }, f(c, r, b, R) { F(c, 0, 0, BW, HP, '#eef0f0'); mota(c, R, 60, ['rgba(80,90,95,.05)'], .2, .7); for (const y of [0, 1, 2]) F(c, 0, y, BW, .02, 'rgba(0,0,0,.14)'); for (const x of [0, 1.2, 2.4]) F(c, x, 0, .02, HP, 'rgba(0,0,0,.14)'); if (r === 3) return; if (!r) { vitr(c, .3, 3.1, 2.7, '#7b858a'); return; } if (b % 2) { vid(c, .3, 0, BW - .3, HP, '#335064', '#86a5b4'); for (let x = .3; x < BW; x += .82) F(c, x, 0, .05, HP, '#dfe4e5'); F(c, .3, 1.5, BW, .05, '#dfe4e5'); } else vid(c, .3, 1, BW - .6, 1, '#2f4656', '#6e8c9b'); }, luz: (r, b) => (b % 2 || !r ? [[.35, .1, 3, 2.6]] : [[.35, 1.05, 2.9, .9]]) },
  /* pañete crema con ventanal corrido, para balcones de balaustres */
  crb: { m: {}, f(c, r, b, R) { pan(c, R, '#dfd8c8'); if (r === 3) return; if (!r) { if (b % 2) vitr(c, .5, 2.7, 2.4, '#5c5348'); else porton(c, .6, 2.5, 2.3, '#574434'); return; } vent(c, .5, .12, 2.7, 2.2, '#4a4038', 4, '#262d33', '#4b5a62'); }, luz: (r, b) => [[.5, .12, 1.3, 2.2]] },
  /* torre blanca: ventana café apaisada, y ventanal en los vanos de balcón */
  tbl: { m: {}, f(c, r, b, R) { pan(c, R, '#f0efeb'); if (r === 3) return; if (!r) { if (b === 1) pta(c, .8, 2, 2.4); else if (b === 3) porton(c, .5, 2.7, 2.2, '#5d4636'); else vitr(c, .5, 2.6, 2.2, '#5a4a3c'); return; } if (b % 2 === 0) vent(c, .5, .1, 2.7, 2.25, '#4d4036', 3, '#2a3238', '#53646d'); else { vent(c, .55, .95, 1.1, 1.3, '#4d4036', 2); vent(c, 2.2, .95, 1, 1.3, '#4d4036', 2); } }, luz: (r, b) => (b % 2 === 0 ? [[.5, .1, 1.8, 2.2]] : [[.55, .95, 1.1, 1.3]]) },
  /* torre gris y blanca de ventanas cafés */
  tgr: { m: {}, f(c, r, b, R) { pan(c, R, b === 3 ? '#a7abad' : '#eeeeeb'); if (r === 3) return; if (!r) { vitr(c, .45, 2.8, 2.3, '#50443a'); return; } if (b === 3) { vent(c, 1.2, 1, 1.2, 1.2, '#4d3a2c', 2); return; } vent(c, .6, .85, b === 1 ? 2.4 : 1.6, 1.4, '#553f30', b === 1 ? 3 : 2); if (b !== 1) vent(c, 2.6, 1.35, .55, .8, '#553f30', 1); }, luz: (r, b) => [[b === 3 ? 1.2 : .6, 1, b === 1 ? 2.4 : 1.2, 1.2]] },
  /* torre blanca con franjas verticales oscuras */
  tfr: { m: {}, f(c, r, b, R) { pan(c, R, '#f1f1ee'); if (b === 1 || b === 3) F(c, .3, 0, 1, HP, '#676e74'); if (r === 3) return; if (!r) { if (b === 2) pta(c, .8, 2, 2.4); else vitr(c, .5, 2.7, 2.2, '#4a4f54'); return; } if (b % 2) { vent(c, 1.6, .8, 1.5, 1.45, '#8f9599', 2); F(c, .55, .9, .5, 1.2, '#2b3238'); } else vent(c, .5, .12, 2.6, 2.2, '#8f9599', 3); }, luz: (r, b) => (b % 2 ? [[1.6, .8, 1.5, 1.4]] : [[.5, .12, 1.7, 2.2]]) },
  /* franja central gris azulada con ventanales oscuros, blanca a los lados */
  cen: { m: {}, f(c, r, b, R) { const o = b === 1 || b === 2; pan(c, R, o ? '#5d6b7c' : '#f0efec'); if (r === 3) return; if (!r) { if (o) pta(c, .5, 2.6, 2.5); else porton(c, .5, 2.6, 2.2, '#a58f6a'); return; } if (o) { vent(c, .3, .6, 3, 1.75, '#3c4652', 4, '#3a3029', '#7c6a58'); F(c, 0, 0, BW, .25, '#48566a'); } else vent(c, .4, .15, 2.9, 2.2, '#5b4536', 4, '#3b2f27', '#8a7460'); }, luz: (r, b) => [[.4, .6, 1.6, 1.7]] },
  /* ladrillo naranja, ventana de marco oscuro */
  lad: { m: {}, f(c, r, b, R) { ladr(c, R, '#b9785a', NAR); if (r === 3) return; if (!r) { if (b === 0) porton(c, .5, 2.6, 2.2, '#5b3a26'); else if (b === 2) { pta(c, 1.2, 1.1, 2.2); vent(c, 2.7, 1.1, .6, .9, '#3a2c22', 1); } else vent(c, .7, .8, 2.1, 1.4, '#3a2c22', 3); return; } if (b % 2 === 0) vent(c, .6, .12, 2.4, 2.15, '#3a2c22', 3); else { vent(c, .7, .9, .9, 1.25, '#3a2c22', 1); vent(c, 2.1, .9, .9, 1.25, '#3a2c22', 1); } }, luz: (r, b) => [[.7, .9, .9, 1.2]] },
  /* ladrillo claro */
  lcl: { m: {}, f(c, r, b, R) { ladr(c, R, '#c79f80', CLA); if (r === 3) return; F(c, 0, 0, BW, .22, '#e3dccd'); if (!r) { vent(c, .7, .8, 2.2, 1.4, '#4d4036', 3); return; } vent(c, .6, b % 2 ? .3 : .9, 2.4, b % 2 ? 1.95 : 1.3, '#4d4036', 3); }, luz: (r, b) => [[.7, .9, 1.4, 1.2]] },
  /* vanos blancos y de ladrillo alternados; locales con toldo abajo */
  lbl: { m: {}, f(c, r, b, R) { if (r && b % 2) ladr(c, R, '#ab6a50', NAR); else pan(c, R, r ? '#ece9e0' : '#ab6a50'); if (r === 3) return; if (!r) { vitr(c, .3, 3, 2.3, '#2f3336'); F(c, .2, 2.36, 3.2, .5, ['#2f8f4a', '#23262a', '#c9302c', '#e0a51e'][b]); F(c, .5, 2.5, 1.9, .2, 'rgba(255,255,255,.85)'); return; } if (b % 2) vent(c, .5, .1, 2.6, 2.2, '#2f2a26', 3); else { vent(c, .5, .9, 1.1, 1.3, '#5b3a2a', 2); vent(c, 2.1, .9, 1, 1.3, '#5b3a2a', 2); } }, luz: (r, b) => (r ? [[.55, .9, 1.1, 1.3]] : [[.3, .1, 3, 2.2]]) },
  /* granito gris claro en placas, ventana de vidrio café */
  gra: { m: { roughness: .55 }, f(c, r, b, R) { F(c, 0, 0, BW, HP, '#c3c5c4'); mota(c, R, 500, ['rgba(60,62,64,.14)', 'rgba(250,250,250,.16)'], .03, .1); for (let y = 0; y < HP; y += .6) F(c, 0, y, BW, .015, 'rgba(50,50,50,.3)'); for (let x = 0; x < BW; x += .9) F(c, x, 0, .015, HP, 'rgba(50,50,50,.3)'); if (r === 3) return; if (!r) { if (b === 1) porton(c, .5, 2.7, 2.2, '#5c5148'); else vent(c, .6, .9, 2.4, 1.2, '#3b3029', 3); return; } vent(c, .45, b % 2 ? .8 : .1, 2.7, b % 2 ? 1.45 : 2.2, '#3b3029', 4, '#30271f', '#6f5d4c'); }, luz: (r, b) => [[.5, .8, 1.3, 1.4]] },
  /* casa blanca de portones cafés */
  cas: { m: {}, f(c, r, b, R) { pan(c, R, '#efece4'); if (r === 3) return; if (!r) { if (b % 2 === 0) porton(c, .4, 2.9, 2.2, '#5a3b27'); else { pta(c, .7, 1, 2.2); vent(c, 2.2, .9, .9, 1.1, '#4a392c', 1); } return; } vent(c, .6, b % 2 ? .3 : .9, 2.3, b % 2 ? 2 : 1.3, '#4a392c', 3); }, luz: (r, b) => [[.7, .9, 1, 1.2]] },
  /* casa u oficina moderna: planos blancos y grises */
  mod: { m: {}, f(c, r, b, R) { pan(c, R, b === 2 ? '#8d9296' : '#f2f2f0'); if (r === 3) return; if (!r) { if (b === 0) porton(c, .4, 2.9, 2.3, '#6a6e71'); else vitr(c, .5, 2.6, 2.4, '#33383c'); return; } if (b % 2) vent(c, .4, .2, 2.9, 2.2, '#33383c', 3); else vent(c, .5, 1.2, 2.7, .8, '#33383c', 3); }, luz: (r, b) => [[.5, 1.2, 1.7, .8]] },
  /* local comercial: vitrina y letrero */
  loc: { m: {}, f(c, r, b, R) { pan(c, R, '#efefec'); if (r === 3) return; if (!r) { vitr(c, .3, 3.1, 2.25, '#2c3034'); F(c, .2, 2.32, 3.3, .55, ['#1f3f78', '#e9e6dc', '#2b2e31', '#8c2f2a'][b]); F(c, .55, 2.48, 1.8 + b * .2, .2, b === 1 ? '#3a3a3a' : '#f3f1ea'); return; } vent(c, .5, .6, 2.7, 1.6, '#3b4045', 3); }, luz: (r, b) => (r ? [[.5, .6, 1.8, 1.6]] : [[.3, .1, 3.1, 2.1], [.55, 2.48, 1.8, .2]]) },
  /* Domino's y su vecino */
  dom: { m: {}, f(c, r, b, R) { pan(c, R, r ? '#e8e9e8' : b < 3 ? '#1d4f8f' : '#d9dbda'); if (r) return; F(c, .1, .05, BW - .2, 1.35, '#2a3035'); vid(c, .2, .1, BW - .4, 1.25, '#37434b', '#8a979c'); F(c, 1.78, .1, .05, 1.25, '#23282c'); }, luz: (r, b) => (r ? [] : [[.2, .1, 3.2, 1.25]]) },
  /* supermercado: muro blanco con franja de vidrio */
  sup: { m: {}, f(c, r, b, R) { pan(c, R, '#f0f0ec'); if (r) return; vid(c, .2, .05, BW - .4, 1.35, '#33424b', '#7f949c'); F(c, 1.78, .05, .05, 1.35, '#d5d8d8'); F(c, 0, 1.5, BW, .16, '#d8582a'); }, luz: (r, b) => (r ? [] : [[.2, .05, 3.2, 1.35]]) },
  /* bodega de lámina */
  nav: { m: { metalness: .2, roughness: .6 }, f(c, r, b, R) { F(c, 0, 0, BW, HP, '#c3c7c8'); for (let x = 0; x < BW; x += .2) { F(c, x, 0, .1, HP, 'rgba(255,255,255,.1)'); F(c, x + .1, 0, .02, HP, 'rgba(0,0,0,.12)'); } if (r === 3) return; F(c, 0, 0, BW, .9, '#9d9b94'); if (b === 1) porton(c, .4, 2.8, 2.1, '#6e767b'); }, luz: () => [] }
};
let PM = null;
function pieles() {
  if (PM) return PM; PM = {}; let sd = 31;
  for (const k in PIELES) { const Q = PIELES[k], N = 1024, R = rnd(sd += 97), dib = (n, f) => { const t = tex(n, n, c => { for (let r = 0; r < 4; r++) for (let b = 0; b < 4; b++) { c.save(); c.beginPath(); c.rect(b * n / 4, (3 - r) * n / 4, n / 4, n / 4); c.clip(); c.translate(b * n / 4, (4 - r) * n / 4); c.scale(n / 4 / BW, -n / 4 / HP); f(c, r, b); c.restore(); } }); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; return t; };
    const map = dib(N, (c, r, b) => Q.f(c, r, b, R)), em = dib(256, (c, r, b) => { F(c, 0, 0, BW, HP, '#000'); if (r === 3) return; Q.luz(r, b).forEach((w, i) => { const h = (r * 7 + b * 13 + i * 5) % 5; if (!r || h < 3) F(c, w[0], w[1], w[2], w[3], h % 2 ? '#e6eeff' : '#ffd58a'); }); });
    PM[k] = new THREE.MeshStandardMaterial(Object.assign({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughness: .88, metalness: 0, side: THREE.DoubleSide, vertexColors: true }, Q.m)); PM[k].userData.night = .85; }
  TRK.nightMats = (TRK.nightMats || []).concat(Object.values(PM)); return PM;
}

/* ───────── construcción ───────── */
export function buildPinares() {
  if (!PINA.listo || PINA.ready) return;
  const O = new Obra('avenida-pinares'), M = materiales(), P_ = pieles(), R = rnd(1717), GRIS = C('#cfcdc5'), LOSA = C('#c9c5ba'), PAVI = C('#aeaba2'), PRA = [.66, .7, .6], AMA = C('#e3b21c'), AZUL = C('#2f6fb8'), PBL = C('#ecece6');
  const liso = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, side: THREE.DoubleSide, vertexColors: true }), reja = new THREE.MeshStandardMaterial({ roughness: .5, metalness: .3, side: THREE.DoubleSide, alphaTest: .4, vertexColors: true, map: (() => { const t = tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; for (let k = 0; k < 8; k++) c.fillRect(k * 16 + 5, 0, 5, h); c.fillRect(0, 2, w, 9); c.fillRect(0, h - 14, w, 7); }); t.wrapS = THREE.RepeatWrapping; return t; })() }), cristal = new THREE.MeshStandardMaterial({ color: 0x9fc0c6, roughness: .1, metalness: .3, transparent: true, opacity: .5, side: THREE.DoubleSide });
  const piedra = new THREE.MeshStandardMaterial({ roughness: .95, vertexColors: true, side: THREE.DoubleSide, map: (() => { const t = tex(256, 256, (c, w, h) => { const r = rnd(8); c.fillStyle = '#4d463d'; c.fillRect(0, 0, w, h); for (let k = 0; k < 420; k++) { c.fillStyle = ['#8d8171', '#7a6f61', '#a19583', '#6b6256', '#948a7c'][(r() * 5) | 0]; c.beginPath(); c.ellipse(r() * w, r() * h, 6 + r() * 10, 5 + r() * 7, r() * 3, 0, 6.3); c.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() });
  const Bl = O.buf(liso), Br = O.buf(reja), Bg = O.buf(cristal, false), Bs = O.buf(piedra), Ba = O.buf(M.asf, false, 2), Bn = O.buf(M.con, false, 2), Bv = O.buf(M.pas, false, 2), Bp = O.buf(M.pint, false, 3), Bt = O.buf(M.and, false, 2), Bc = O.buf(M.negro, false), LUCES = [];
  const pon = (p, h, e, dz) => { arbol(p[0], p[1], h, e, { z: suelo(p[0], p[1]) + (dz || 0) }); PINA.arboles++; }, carro = (p, d, z) => { poner(p, d, z, { taxi: R() < .16 }); PINA.carros++; };
  /* un bloque en un Buf: centro c, dirección d, largo l, fondo f, de z0 a z1 */
  const blo = (c, d, l, f, z0, z1, col, B) => { const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [c[0] + d[0] * u * l / 2 - d[1] * v * f / 2, c[1] + d[1] * u * l / 2 + d[0] * v * f / 2]), b = B || Bl; for (let k = 0; k < 4; k++) { const p = Q[k], q = Q[(k + 1) % 4], w = k % 2 ? f : l; b.quad([...p, z0], [...q, z0], [...q, z1], [...p, z1], [0, z0 / 3, w / 3, z0 / 3, w / 3, z1 / 3, 0, z1 / 3], col); } b.quad([...Q[0], z1], [...Q[1], z1], [...Q[2], z1], [...Q[3], z1], [0, 0, l / 3, 0, l / 3, f / 3, 0, f / 3], col); b.quad([...Q[3], z0], [...Q[2], z0], [...Q[1], z0], [...Q[0], z0], null, col); };
  const letrero = (txt, a, d, z, w, h, col, fondo, luz) => { const m = new THREE.MeshStandardMaterial({ transparent: !fondo, alphaTest: fondo ? 0 : .35, roughness: .6, map: tex(1024, Math.round(1024 * h / w), (c, W1, H1) => { c.clearRect(0, 0, W1, H1); if (fondo) { c.fillStyle = fondo; c.fillRect(0, 0, W1, H1); } c.fillStyle = col; c.font = '700 ' + Math.round(H1 * .72) + 'px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W1 / 2, H1 * .54, W1 * .94); }) }); if (luz) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0; m.userData.night = luz; TRK.nightMats.push(m); } const p = [a[0] - d[0] * w / 2, a[1] - d[1] * w / 2], q = [a[0] + d[0] * w / 2, a[1] + d[1] * w / 2]; O.buf(m, false).quad([...p, z], [...q, z], [...q, z + h], [...p, z + h], [0, 0, 1, 0, 1, 1, 0, 1]); };

  /* 1 · la vía. La cota es la de la sección: la más alta del suelo dibujado a lo ancho; en las puntas se funde con el suelo tal cual */
  const memo = new Map(), alto = s => { const k = Math.round(s * 2); let v = memo.get(k); if (v === undefined) { v = -1e9; for (const o of [-13, -8, -4, 0, 4, 8, 13]) { const p = pt(k / 2, o); v = Math.max(v, suelo(p[0], p[1])); } memo.set(k, v); } return v; };
  const nivel = (s, x, y) => { const k = smooth(S0 + 6, S0 + 24, s) * (1 - smooth(L - 34, L - 14, s)); return k <= 0 ? suelo(x, y) : k >= 1 ? alto(s) : lerp(suelo(x, y), alto(s), k); };
  const p3 = (s, o, dz) => { const p = pt(s, o); return [p[0], p[1], (Math.abs(o) > OP ? suelo(p[0], p[1]) : nivel(s, p[0], p[1])) + dz]; };
  const franja = (B, s0, s1, a, b, dz, t, col, paso) => { if (s1 - s0 < .02) return; const f = typeof a === 'function' ? a : () => a, g = typeof b === 'function' ? b : () => b, n = Math.max(1, Math.ceil((s1 - s0) / (paso || 3))); for (let i = 0; i < n; i++) { const u = lerp(s0, s1, i / n), v = lerp(s0, s1, (i + 1) / n), c = pt((u + v) / 2, (f(u) + g(u)) / 2); if (u > L - 40 && enJuan(c[0], c[1], B === Ba ? -3 : -.5)) continue; B.quad(p3(u, g(u), dz), p3(u, f(u), dz), p3(v, f(v), dz), p3(v, g(v), dz), [g(u) / t, u / t, f(u) / t, u / t, f(v) / t, v / t, g(v) / t, v / t], col); } };
  const canto = (s0, s1, o, za, zb, izq, col) => { const f = typeof o === 'function' ? o : () => o, n = Math.max(1, Math.ceil((s1 - s0) / 3)); for (let i = 0; i < n; i++) { const u = lerp(s0, s1, i / n), v = lerp(s0, s1, (i + 1) / n), c = pt((u + v) / 2, f(u)); if (u > L - 40 && enJuan(c[0], c[1], 0)) continue; if (izq) Bn.quad(p3(v, f(v), za), p3(u, f(u), za), p3(u, f(u), zb), p3(v, f(v), zb), null, col); else Bn.quad(p3(u, f(u), za), p3(v, f(v), za), p3(v, f(v), zb), p3(u, f(u), zb), null, col); } };
  const SF = L + 7, losas = s => s < 66 || s > 540;
  for (let s = S0; s < SF; s += 5) { const e = Math.min(SF, s + 5), c = losas(s + 1) && s < L - 24, fin = s > L - 34; for (let o = -HB; o < HB - .1; o += HB / 4) franja(c ? Bn : Ba, s, e, o, o + HB / 4, ZC, c ? 3.6 : 12, c ? PAVI : null, fin ? 1 : 5); }
  /* bocacalles, y con ellas los pasos del separador */
  const pasos = [[3345, 2528, 7.5], [3482, 2478, 7], [3639.5, 2426, 7], [3766, 2406, 5], [3822, 2397.5, 6], [3893, 2386.5, 7]].map(p => [st(p[0], p[1], 20)[0], p[2]]), boca = (s, sd, m) => PINA.bocas.find(b => b.sd === sd && Math.abs(s - b.s) < b.hb + (m || 0));
  const cebras = [[pasos[0][0] - 11, 1], [pasos[1][0] - 11, 0], [pasos[1][0] + 11, 0], [pasos[2][0] - 11, 0], [pasos[2][0] + 11, 0], [pasos[4][0] + 9, 0], [pasos[5][0] + 11, 0], [L - 19, 1]];
  /* separador: bordillo, prado y nariz redonda en cada paso */
  { let a = 4; const T = []; for (const [s, h] of pasos) { T.push([a, s - h]); a = s + h; } T.push([a, L - 12]);
    for (const [s0, s1] of T) { const w = s => { const d = Math.min(s - s0, s1 - s, HS); return hs(s) * (d < HS ? Math.sqrt(Math.max(.02, 1 - (1 - d / HS) ** 2)) : 1); }, corte = [s0, s0 + .2, s0 + .6, s0 + HS, s1 - HS, s1 - .6, s1 - .2, s1];
      for (let i = 1; i < corte.length; i++) { const u = corte[i - 1], v = corte[i]; canto(u, v, w, ZC - .04, ZA, true, GRIS); canto(u, v, s => -w(s), ZC - .04, ZA, false, GRIS); franja(Bn, u, v, s => w(s) - .16, w, ZA, 3, GRIS); franja(Bn, u, v, s => -w(s), s => -w(s) + .16, ZA, 3, GRIS); franja(Bv, u, v, s => -w(s) + .16, s => w(s) - .16, ZA - .02, 4, PRA); }
      for (let s = s0 + 2.6; s < s1 - 2; s += 3.9 + R() * .9) { if (cebras.some(c => Math.abs(c[0] - s) < 2.3)) continue; if (R() < .05) continue; pon(pt(s, (R() - .5) * .5), s < 14 ? 3.4 : 4.3 + R() * 1.7, 'sabino', ZA - .05); } } }
  /* bordes: sardinel, prado y andén; el sardinel gira en las esquinas */
  for (const sd of [1, -1]) { const BB = PINA.bocas.filter(b => b.sd === sd).sort((a, b) => a.s - b.s), T = []; let a = S0; for (const b of BB) { T.push([a, b.s - b.hb]); a = b.s + b.hb; } T.push([a, L + 2]);
    const fr = (B, s0, s1, a0, b0, dz, t, col) => (sd > 0 ? franja(B, s0, s1, a0, b0, dz, t, col) : franja(B, s0, s1, typeof b0 === 'function' ? s => -b0(s) : -b0, typeof a0 === 'function' ? s => -a0(s) : -a0, dz, t, col));
    for (const b of BB) fr(Ba, b.s - b.hb - RAD, b.s + b.hb + RAD, HB, OA + 1.5, ZC - .012, 12);
    T.forEach(([s0, s1], j) => { if (s1 - s0 < 1) return; const g0 = j > 0, g1 = j < T.length - 1, k = s => { let d = 1e9; if (g0) d = Math.min(d, s - s0); if (g1) d = Math.min(d, s1 - s); return HB + (d < RAD ? RAD - Math.sqrt(Math.max(0, RAD * RAD - (RAD - d) ** 2)) : 0); }, cs = [s0, s0 + .3, s0 + .9, s0 + 1.8, s0 + RAD, s1 - RAD, s1 - 1.8, s1 - .9, s1 - .3, s1];
      for (let i = 1; i < cs.length; i++) { const u = cs[i - 1], v = cs[i]; if (v <= u) continue; const m = (u + v) / 2, esq = (g0 && m - s0 < 7) || (g1 && s1 - m < 7), PZ = u === s0 + RAD ? [[u, Math.min(v, s0 + 7), 1], [Math.min(v, s0 + 7), Math.max(s0 + 7, s1 - 7), 0], [Math.max(s0 + 7, s1 - 7), v, 1]] : [[u, v, esq]];
        const kk = s => sd * k(s); canto(u, v, kk, ZC - .04, ZA, sd < 0, GRIS); fr(Bn, u, v, k, s => k(s) + .17, ZA, 3, GRIS);
        for (const [p, q, duro] of PZ) { if (q <= p) continue; if (duro) fr(Bn, p, q, s => k(s) + .17, () => OA, ZA, 3, LOSA); else { fr(Bv, p, q, s => k(s) + .17, () => OV, ZA - .02, 4, PRA); const lad = sd < 0 && p > 372 && p < 440, ro = sd < 0 && p < 60; fr(lad ? Bt : Bn, p, q, () => OV, () => OA, ZA, lad ? 2.4 : 3, lad ? null : LOSA); if (ro) for (let s = p + .5; s < Math.min(q, 64) - 1.5; s += 1.9) rombo(s, sd * (OV + 1.15)); } }
        canto(u, v, sd * OA, -.5, ZA, sd > 0, GRIS); } }); }
  function rombo(s, o) { const q = (u, v) => p3(s + u, o + v, ZA + .014); for (const [a, b, c, d] of [[[0, 0], [.8, .8], [.8, .5], [.3, 0]], [[.8, .8], [1.6, 0], [1.3, 0], [.8, .5]], [[1.6, 0], [.8, -.8], [.8, -.5], [1.3, 0]], [[.8, -.8], [0, 0], [.3, 0], [.8, -.5]]]) Bp.quad(q(...a), q(...b), q(...c), q(...d), null, PBL); }
  /* demarcación: trazos entre carriles, bordes, flechas, cebras (azules y blancas en la calle 13 y la Juan B. Gutiérrez) */
  const enC = (s, m) => cebras.some(c => Math.abs(c[0] - s) < m), enP = (s, m) => pasos.some(p => Math.abs(p[0] - s) < p[1] + m), OC = (HS + HB) / 2;
  for (let s = S0 + 2; s < L - 24; s += 8) if (!enC(s + 1.5, 4) && !enP(s + 1.5, 1)) for (const g of [1, -1]) franja(Bp, s, s + 3, g * OC - .06, g * OC + .06, ZC + .016, 2, PBL);
  for (let s = S0 + 2; s < L - 24; s += 4) if (!enC(s + 2, 4) && !enP(s + 2, 3)) for (const g of [1, -1]) { franja(Bp, s, s + 4, g * (HS + .3) - .05, g * (HS + .3) + .05, ZC + .016, 2, AMA, 4); if (!boca(s + 2, g, 4)) franja(Bp, s, s + 4, g * (HB - .3) - .05, g * (HB - .3) + .05, ZC + .016, 2, PBL, 4); }
  for (const [z, az] of cebras) for (const g of [1, -1]) { if (az) for (let o = HS + .3; o < HB - .5; o += .55) franja(Bp, z - 1.8, z + 1.8, g > 0 ? o : -o - .55, g > 0 ? o + .55 : -o, ZC + .016, 2, Math.round((o - HS) / .55) % 2 ? AZUL : PBL, 4); else for (let o = HS + .4; o < HB - .5; o += 1) franja(Bp, z - 1.7, z + 1.7, g > 0 ? o : -o - .5, g > 0 ? o + .5 : -o, ZC + .016, 2, PBL, 4); const p = z - g * 3.2; franja(Bp, p - .2, p + .2, g > 0 ? -HB + .4 : HS + .3, g > 0 ? -HS - .3 : HB - .4, ZC + .016, 2, PBL, 4); }
  for (const [s, h] of pasos) for (const g of [1, -1]) for (const c of [-1, 1]) { const u = s + g * (h + 21), o = g * OC + c * 1.75, d = -g, q = (a, b) => p3(u + a * d, o + b, ZC + .018); if (u < S0 + 4 || u > L - 26) continue; Bp.quad(q(-1.6, -.09), q(-1.6, .09), q(.6, .09), q(.6, -.09), null, PBL); Bp.tri(q(.6, -.36), q(1.7, 0), q(.6, .36), null, PBL); }

  /* 2 · alumbrado del separador: un brazo hasta el parqueadero, dos de ahí al oriente */
  for (let s = 16; s < L - 14; s += 28) { let u = s; for (const [p, h] of pasos) if (Math.abs(u - p) < h + 1.5) u = p + h + 2; if (enC(u, 2)) u += 3; const p = pt(u, 0), q = at(u), n = [-q[3], q[2]], z = nivel(u, p[0], p[1]) + ZA; cyl(O.parts, p, z - .3, .11, .07, 9.8, M.galv, 8); box(O.parts, p, z, .4, .4, .25, [q[2], q[3]], O.M.hormigon);
    for (const g of u > 440 ? [1, -1] : [(Math.round(s / 28) % 2) * 2 - 1]) { beam(O.parts, [p[0], p[1], z + 9.4], [p[0] + n[0] * 2.6 * g, p[1] + n[1] * 2.6 * g, z + 10.1], .07, .07, M.galv); box(O.parts, [p[0] + n[0] * 2.9 * g, p[1] + n[1] * 2.9 * g], z + 10.03, .75, .3, .1, [n[0] * g, n[1] * g], O.M.luz); LUCES.push([p[0] + n[0] * 4.4 * g, p[1] + n[1] * 4.4 * g, 12]); } if (u <= 440) LUCES.push([p[0] - n[0] * 4.4 * ((Math.round(s / 28) % 2) * 2 - 1), p[1] - n[1] * 4.4 * ((Math.round(s / 28) % 2) * 2 - 1), 9]); }
  /* postes de la red a los dos lados, con cables, transformadores y, en la calle 13, las bandas amarillas y negras */
  for (const sd of [1, -1]) { const FF = []; for (let s = 34, k = 0; s < L - 16; s += 33, k++) { let u = s; const b = boca(u, sd, 4.5); if (b) u = b.s + b.hb + 5; const p = pt(u, sd * (HB + .75)), q = at(u), n = [-q[3], q[2]], z = nivel(u, p[0], p[1]) + ZA; cyl(O.parts, p, z - .4, .17, .11, 10.4, k % 3 === 1 ? M.mad : O.M.hormigon, 8);
      for (const h of [9.6, 8.7]) beam(O.parts, [p[0] - n[0] * .95, p[1] - n[1] * .95, z + h], [p[0] + n[0] * .95, p[1] + n[1] * .95, z + h], .1, .1, k % 3 === 1 ? M.mad : M.galv); if (k % 4 === 1) { cyl(O.parts, [p[0] + n[0] * .42 * sd, p[1] + n[1] * .42 * sd], z + 7, .3, .3, 1, M.galv, 10); } if (sd < 0 && k < 2) for (let i = 0; i < 6; i++) cyl(O.parts, p, z + .2 + i * .3, .185, .185, .3, i % 2 ? M.negro : M.tach, 8, false); FF.push([p, z + 9.7, n]); }
    for (let i = 1; i < FF.length; i++) for (const [o, dz] of [[-.85, 0], [0, 0], [.85, 0], [-.4, -.9], [.4, -.9], [0, -2.4]]) { const a = FF[i - 1], b = FF[i], v = (t, e) => [lerp(a[0][0] + a[2][0] * o, b[0][0] + b[2][0] * o, t), lerp(a[0][1] + a[2][1] * o, b[0][1] + b[2][1] * o, t), lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * .7 + dz + e]; for (let k = 0; k < 6; k++) Bc.quad(v(k / 6, 0), v((k + 1) / 6, 0), v((k + 1) / 6, .03), v(k / 6, .03)); } }

  /* 3 · antejardines */
  const HEX = C('#b9b0a2'), libre = p => !LISTA.some(l => Math.abs(l[1][0][0] - p[0]) < 90 && dentro(p[0], p[1], l[1]));
  for (const [a, b, sd, t, o1] of LOTES) { const [B, tl, col] = { con: [Bn, 3, C('#d6d2c8')], adoq: [Bt, 2.4, null], pasto: [Bv, 4, PRA], asf: [Ba, 12, null], laja: [Bt, 2.4, C('#e2cdb8')], hex: [Bn, 1.2, HEX] }[t]; for (let o = OA; o < o1 - .1; o += 3) franja(B, a, b, sd > 0 ? o : -Math.min(o + 3, o1), sd > 0 ? Math.min(o + 3, o1) : -o, t === 'asf' ? .12 : ZA - .06, tl, col, 3);
    /* el acceso cruza el prado y el andén */
    if (t !== 'pasto') { const w = t === 'asf' ? 7 : 4.6, m = lerp(a, b, t === 'asf' ? .28 : .5); if (!boca(m, sd, 6)) franja(B, m - w / 2, m + w / 2, sd > 0 ? HB + .1 : -OV, sd > 0 ? OV : -HB - .1, ZA + .004, tl, col); if (t === 'asf' && b - a > 40) franja(B, b - 14, b - 7, sd > 0 ? HB + .1 : -OV, sd > 0 ? OV : -HB - .1, ZA + .004, tl, col); }
    else for (let s = a + 1.2; s < b - 1; s += 1.15) pon(pt(s, sd * (OA + .5)), .8 + R() * .3, 'arbusto', .1);
    if (t === 'con' || t === 'adoq' || t === 'laja') { for (const u of [.12, .88]) { const s = lerp(a, b, u), p = pt(s, sd * (OA + 1.6)), q = at(s); blo(p, [q[2], q[3]], 3.2, 2, suelo(...p) - .2, suelo(...p) + .75, BLA); for (const e of [-1, 0, 1]) pon([p[0] + q[2] * e, p[1] + q[3] * e], .6 + R() * .4, R() < .4 ? 'flor' : R() < .5 ? 'duranta' : 'mata', .72); } } }

  /* 4 · edificios */
  const normalA = (x, y, f) => { if (f.hacia) { const l = Math.hypot(f.hacia[0] - x, f.hacia[1] - y); return [(f.hacia[0] - x) / l, (f.hacia[1] - y) / l]; } const q = st(x, y, 220) || [0, 1], a = at(q[0]), s = q[1] > 0 ? 1 : -1; return [a[3] * s, -a[2] * s]; };
  const muro = (P, est, zG, hb, n, h, f, sem) => { const zT = zG + hb + n * h, pp = f.pp === undefined ? .9 : f.pp, col = f.col, rv = (r, t) => (r + clamp(t, .006, .994)) / 4, N = normalA(...centro(P), f), frentes = [];
    for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .08) continue; const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], nr = [d[1], -d[0]], cara = nr[0] * N[0] + nr[1] * N[1] > .55, B = O.buf(P_[cara || !f.l ? est : f.l]), nb = l < 1.5 ? 0 : Math.max(1, Math.round(l / BW)), u0 = nb ? (cara ? 0 : ((hash(k * 3.1 + sem) * 4) | 0) / 4) : .002, u1 = nb ? u0 + nb / 4 : .28 / BW / 4, zl = Math.min(suelo(...a), suelo(...b));
      const q = (z0, z1, r, f0, f1) => B.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], [u0, rv(r, f0), u1, rv(r, f0), u1, rv(r, f1), u0, rv(r, f1)], col);
      if (zl < zG - .02) { let z = zG; while (z - 2.2 > zl) { q(z - 3, z, 1, 0, 1); z -= 3; } q(zl - .6, z, 3, 0, 1); } q(zG, zG + hb, 0, 0, 1); for (let j = 0; j < n; j++) q(zG + hb + j * h, zG + hb + (j + 1) * h, 1 + (j + k) % 2, 0, 1); if (pp > 0) q(zT, zT + pp, 3, 0, .4); if (cara) frentes.push({ a, b, l, d, nr, nb, k }); }
    return { zT, pp, frentes, N }; };
  const volada = (P, vuelo, esp, z, col) => { const Q = corrido(P, vuelo), cj = caja(P); for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length]; Bl.quad([...a, z], [...b, z], [...b, z + esp], [...a, z + esp], null, col); } O.tapa(Q, null, z, liso, 4, cj, col); O.tapa(Q, null, z + esp, liso, 4, cj, col); };
  /* balcones. r: recto de antepecho lleno · l: corrido, de balaustres · c: semicircular · v: baranda de vidrio · n: baranda negra */
  const balcon = (fr, j, z, b) => { const w0 = fr.l / fr.nb, w = b.t === 'l' ? w0 * b.c * (b.c > 1 ? .62 : 1) : w0 * (b.w || .9), cx = (j + .5) * w0, d = b.d, A = b.a || GRC, q = (u, v, zz) => [fr.a[0] + fr.d[0] * (cx + u) + fr.nr[0] * v, fr.a[1] + fr.d[1] * (cx + u) + fr.nr[1] * v, zz]; let S;
    if (b.t === 'c') { S = []; for (let i = 0; i <= 8; i++) { const t = Math.PI * i / 8; S.push([-Math.cos(t) * w / 2, Math.sin(t) * d]); } } else S = [[-w / 2, 0], [-w / 2, d], [w / 2, d], [w / 2, 0]];
    for (let i = 1; i < S.length; i++) { const [u0, v0] = S[i - 1], [u1, v1] = S[i], l = Math.hypot(u1 - u0, v1 - v0); Bl.quad(q(u0, v0, z - .16), q(u1, v1, z - .16), q(u1, v1, z + .04), q(u0, v0, z + .04), null, b.t === 'v' || b.t === 'n' || b.t === 'l' ? BLA : A);
      if (b.t === 'v') { Bg.quad(q(u0, v0, z + .04), q(u1, v1, z + .04), q(u1, v1, z + 1.02), q(u0, v0, z + 1.02)); Bl.quad(q(u0, v0, z + 1.02), q(u1, v1, z + 1.02), q(u1, v1, z + 1.09), q(u0, v0, z + 1.09), null, GRC); }
      else if (b.t === 'n' || b.t === 'l') Br.quad(q(u0, v0, z + .04), q(u1, v1, z + .04), q(u1, v1, z + 1.05), q(u0, v0, z + 1.05), [0, 0, l * (b.t === 'l' ? .55 : 1), 0, l * (b.t === 'l' ? .55 : 1), 1, 0, 1], b.t === 'l' ? A : NEG);
      else { Bl.quad(q(u0, v0, z + .04), q(u1, v1, z + .04), q(u1, v1, z + 1), q(u0, v0, z + 1), null, A.map(v => v * .93)); Bl.quad(q(u0, v0, z + 1), q(u1, v1, z + 1), q(u1, v1, z + 1.08), q(u0, v0, z + 1.08), null, GRO); } }
    if (b.t === 'c') for (let i = 1; i < S.length; i++) { Bl.tri(q(0, 0, z - .16), q(S[i][0], S[i][1], z - .16), q(S[i - 1][0], S[i - 1][1], z - .16), null, A); Bl.tri(q(0, 0, z + .04), q(S[i - 1][0], S[i - 1][1], z + .04), q(S[i][0], S[i][1], z + .04), null, GRC); }
    else { Bl.quad(q(-w / 2, 0, z - .16), q(w / 2, 0, z - .16), q(w / 2, d, z - .16), q(-w / 2, d, z - .16), null, BLA); Bl.quad(q(-w / 2, d, z + .04), q(w / 2, d, z + .04), q(w / 2, 0, z + .04), q(-w / 2, 0, z + .04), null, GRC); } };
  const HECHOS = {}; let sem = 3;
  for (const [f, P] of LISTA) { sem += 1.7; const c = centro(P), cj = caja(P); let zs = 0, zx = -1e9; for (const p of P) { const z = suelo(p[0], p[1]); zs += z; zx = Math.max(zx, z); } let zG = f.z0 ? Math.max(f.z0, zs / P.length) : lerp(zs / P.length, zx, .5) + .12;
    { const q = st(c[0], c[1], 40); if (q && Math.abs(q[1]) < 34 && q[0] > 30 && q[0] < L - 20 && !f.z0) zG = lerp(zG, Math.max(zG - 1.5, Math.min(zG + 1.5, Z(q[0]) + .35)), .7); }
    let n = f.n, hb = f.hb || 3.2, h = f.h || 2.95; const teja = f.r === 'teja'; if (f.zt) { const t = f.zt - zG - hb - (teja ? 1.6 : .9); if (t > 1) { n = Math.max(1, Math.round(t / 2.95)); h = t / n; } }
    const K = muro(P, f.e, zG, hb, n, h, teja ? Object.assign({}, f, { pp: .2 }) : f, sem), zT = K.zT, ri = f.r || 'losa';
    if (teja || ri === 'fib') O.cuatroAguas(P, null, zT + .22, O.T[ri], 2.4, cj, { pend: .36, alto: 2.4 }); else O.tapa(P, null, zT + .25, O.T[ri] || O.T.losa, { met: 2.4, gris: 3 }[ri] || 8, cj);
    if (f.sol) for (const s of [-.24, .24]) { const q = cj.pt(cj.L * s, 0), w = cj.L * .36, v = cj.W * .7, Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [q[0] + cj.ux * a * w / 2 - cj.uy * b * v / 2, q[1] + cj.uy * a * w / 2 + cj.ux * b * v / 2]); O.tapa(Q, null, zT + (f.cor ? K.pp + f.cor[1] + .1 : 1.05), O.T.sol, 8, cj); }
    if (f.cor) volada(P, f.cor[0], f.cor[1], teja ? zT - .2 : zT + K.pp - f.cor[1] * .4, f.cor[2]);
    if (n > 3 && !teja) { const d = [cj.ux, cj.uy]; blo([cj.cx, cj.cy], d, Math.min(8, cj.L * .3), Math.min(5, cj.W * .4), zT, zT + 3.2, f.col ? f.col.map(v => v * .95) : BLA); cyl(O.parts, cj.pt(cj.L * .27, cj.W * .15), zT + .2, 1, 1, 1.8, O.M.blanco, 12); cyl(O.parts, cj.pt(-cj.L * .3, 0), zT, .05, .03, 4.5, M.galv, 5, false); }
    if (f.b) for (const fr of K.frentes) { if (fr.l < 3) continue; for (let j = f.b.f; j < fr.nb; j += f.b.c) for (let i = 0; i < n; i++) balcon(fr, j, zG + hb + i * h, f.b); }
    /* remate en arco de las dos torres blancas */
    if (f.arco) for (const v of [-cj.W / 2, cj.W / 2]) for (const u of [-.25, .25]) { const N = 14, r = cj.L * .22, z = zT + .9, q = (a, rr) => { const p = cj.pt(cj.L * u - Math.cos(a) * rr, v); return [p[0], p[1], z + Math.sin(a) * rr]; }; for (let i = 0; i < N; i++) { const a = Math.PI * i / N, b = Math.PI * (i + 1) / N; Bl.quad(q(a, r - .7), q(b, r - .7), q(b, r), q(a, r), null, BLA); } const w = r; blo(cj.pt(cj.L * u, v * .5), [cj.ux, cj.uy], w * 1.3, Math.abs(v) * .9, zT, zT + r * .7, C('#7b8288')); }
    let mejor = null; for (const fr of K.frentes) if (!mejor || fr.l > mejor.l) mejor = fr; HECHOS[f.k] = { P, zG, zT, hb, h, n, cj, c, fr: mejor, frentes: K.frentes, N: K.N }; PINA.edificios++;
    /* acceso: escalones y marquesina en los edificios de la avenida */
    if (!f.hacia && mejor && n > 3) { const j = Math.min(mejor.nb - 1, mejor.nb >> 1), w0 = mejor.l / mejor.nb, u = (j + .5) * w0, m = v => [mejor.a[0] + mejor.d[0] * u + mejor.nr[0] * v, mejor.a[1] + mejor.d[1] * u + mejor.nr[1] * v]; blo(m(1.2), mejor.d, 4, 2.4, zG + 2.75, zG + 2.95, BLA); const g = suelo(...m(2.6)); if (zG - g > .3) { const e = Math.min(12, Math.ceil((zG - g) / .17)); for (let i = 0; i < e; i++) blo(m(1 + i * .32), mejor.d, 3, .34, g - .6, zG - i * (zG - g) / e, C('#c4c0b6')); } } }

  /* 5 · detalles por edificio */
  const de = (k, u, v) => { const H = HECHOS[k], f = H.fr; return [f.a[0] + f.d[0] * u * f.l + f.nr[0] * v, f.a[1] + f.d[1] * u * f.l + f.nr[1] * v]; }, avisa = (k, txt, u, z, w, h, col, fondo, luz) => { const H = HECHOS[k]; if (H && H.fr) letrero(txt, de(k, u, .14), H.fr.d, H.zG + z, w, h, col, fondo, luz === undefined ? .8 : luz); };
  /* CASTOR: rótulo dorado sobre el vidrio, zócalo blanco y astas */
  { const H = HECHOS.cas; let fr = H.frentes[0], bd = 1e9; for (const f of H.frentes) { const d = Math.hypot((f.a[0] + f.b[0]) / 2 - 3301, (f.a[1] + f.b[1]) / 2 - 2569); if (d < bd) { bd = d; fr = f; } } const m = (u, v) => [fr.a[0] + fr.d[0] * u * fr.l + fr.nr[0] * v, fr.a[1] + fr.d[1] * u * fr.l + fr.nr[1] * v]; letrero('CASTOR', m(.5, .7), fr.d, H.zT - .7, 9.5, 1.9, '#e8b63a', null, 1.2); volada(H.P, .35, .35, H.zG + 3.5, BLA); for (let k = 0; k < 6; k++) { const p = m(-.3 + k * .3, 3.2), z = suelo(...p); if (Math.hypot(p[0] - GLO[0], p[1] - GLO[1]) > 27) cyl(O.parts, p, z, .05, .035, 7.5, O.M.blanco, 6); } }
  avisa(O_('70189452'), 'ABOGADOS ESPECIALIZADOS', .5, 3.1, 8, .8, '#1d4f8f', '#f4f4f1'); avisa('qual', 'Quality', .52, 13.5, 6.5, 1.7, '#f4f2ec', null); avisa(O_('76429546'), 'Conexus', .5, 3.05, 5.5, .9, '#f0f0ee', '#17191b');
  { const k = O_('76429550'); avisa(k, "Domino's", .34, 3.4, 9, 1.6, '#ffffff', '#1c4c8c', 1); avisa(k, 'feelfit', .86, 3.5, 4, 1.1, '#2f8f86', '#dfe1e0'); }
  avisa(O_('76040711'), 'Servientrega', .3, 2.75, 5, .65, '#ffffff', '#2f8f4a'); avisa(O_('76040711'), 'Efecty', .62, 2.75, 3.6, .65, '#2a2a2a', '#f2c318'); avisa(O_('76040706'), 'PINARES DE ARAGÓN', .5, 4, 6.2, .6, '#e9d9b8', null, 0); avisa('mb1', 'Monte Blanco', .5, 3.05, 4.6, .5, '#5b5b58', null, 0);
  /* toldos de los locales del edificio blanco y de ladrillo */
  { const H = HECHOS[O_('76040711')], K = ['#2f8f4a', '#23262a', '#b5332d', '#e0a51e', '#355f8a']; let i = 0; for (const f of H.frentes) for (let u = 1.8; u < f.l - 1; u += 3.6, i++) { const q = (a, v, z) => [f.a[0] + f.d[0] * (u + a) + f.nr[0] * v, f.a[1] + f.d[1] * (u + a) + f.nr[1] * v, H.zG + z]; Bl.quad(q(-1.6, 1.7, 2.35), q(1.6, 1.7, 2.35), q(1.6, .05, 2.8), q(-1.6, .05, 2.8), null, C(K[i % 5])); Bl.quad(q(-1.6, 1.7, 2.1), q(1.6, 1.7, 2.1), q(1.6, 1.7, 2.35), q(-1.6, 1.7, 2.35), null, C(K[i % 5])); } }
  /* torre de espejo: muro curvo de piedra rústica con su garaje */
  { const T = []; for (let i = 0; i <= 18; i++) { const s = lerp(7, 34, i / 18), o = -OA - .7 - 7 * smooth(12, 18, i) - 5 * smooth(5, 0, i); T.push(pt(s, o)); } for (let i = 1; i < T.length; i++) { if (i > 8 && i < 12) { const a = T[i - 1], b = T[i], z = suelo(...a); Bl.quad([...a, z], [...b, z], [...b, z + 2.6], [...a, z + 2.6], null, NEG); Bs.quad([...a, z + 2.6], [...b, z + 2.6], [...b, z + 3.3], [...a, z + 3.3], [0, 0, .7, 0, .7, .4, 0, .4]); continue; } const a = T[i - 1], b = T[i], za = suelo(...a), zb = suelo(...b); Bs.wall(a, b, za + 3.1, zb + 3.1, za - .5, zb - .5, .45, 2); } for (let i = 1; i < T.length; i += 2) { const c = centro(HECHOS.i7490.P), d = Math.hypot(c[0] - T[i][0], c[1] - T[i][1]); pon([T[i][0] + (c[0] - T[i][0]) / d * 1.3, T[i][1] + (c[1] - T[i][1]) / d * 1.3], 1.2, 'arbusto', 2.4); } }
  for (const [x, y, h] of [[3297, 2532, 11], [3289.5, 2524, 10], [3309, 2526, 9], [3318, 2522, 8.5]]) pon([x, y], h, 'ficus');
  /* explanada blanca y marquesina de concreto al lado de Quality */
  { const q = at(203); for (let k = 0; k < 3; k++) blo(pt(203 + k * 3.4, 15.4 + k * .5), [q[2], q[3]], 3, 1, suelo(...pt(203 + k * 3.4, 15.4)) - .3, suelo(...pt(203 + k * 3.4, 15.4)) + .7 + k * .2, BLA); }
  /* frentes con reja negra entre machones grises: las dos torres del sur después de la calle 10, y el lote cercado de la calle 11 */
  const cerca = (s0, s1, o, h, col, zoc, machon) => { const n = Math.max(1, Math.round((s1 - s0) / 3.2)); for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n), p = pt(s, o), z = suelo(...p); if (machon) blo(p, at(s).slice(2, 4), .4, .4, z - .3, z + h + .25, machon); if (i === n) break; const e = lerp(s0, s1, (i + 1) / n), q = pt(e, o), zq = suelo(...q), l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (zoc) Bl.wall(p, q, z + .5, zq + .5, z - .4, zq - .4, .16, 1, zoc); Br.quad([...p, z + (zoc ? .5 : 0)], [...q, zq + (zoc ? .5 : 0)], [...q, zq + h], [...p, z + h], [0, 0, l, 0, l, 1, 0, 1], col); } };
  cerca(371, 385, -15.2, 2, NEG, GRC, GRO); cerca(390, 403, -15.2, 2, NEG, GRC, GRO); cerca(407, 421, -15.2, 2, NEG, GRC, GRO); cerca(427, 441, -15.2, 2, NEG, GRC, GRO); cerca(118, 146, -14.6, 1.8, GRC, null, GRC);
  { const a = pt(149, -14.4), b = pt(163, -14.4); Bs.wall(a, b, suelo(...a) + 1.7, suelo(...b) + 1.7, suelo(...a) - .4, suelo(...b) - .4, .4, 2); }
  /* muro azul antes de la calle 10, por el sur */
  for (let s = 322; s < 343; s += 3) { const a = pt(s, -15.4), b = pt(s + 3, -15.4); Bl.wall(a, b, suelo(...a) + 2.3, suelo(...b) + 2.3, suelo(...a) - .4, suelo(...b) - .4, .2, 1, C('#355f94')); }
  /* piscina y deck detrás de la torre gris */
  { const c = [3680, 2370], z = suelo(...c) + .25; for (const [r, m, dz] of [[6.4, null, 0], [4.6, O.S.agua, .05]]) { const Q = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; Q.push([c[0] + Math.cos(a) * r * 1.35, c[1] + Math.sin(a) * r * .8 * (1 + .18 * Math.cos(a))]); } if (m) O.tapa(Q, null, z + dz, m, 4, caja(Q)); else { volada(Q, 0, .5, z - .5, C('#d9b99a')); } } }
  /* parqueadero del supermercado: carros en dos filas y árboles llorones frente al andén */
  for (const o of [-16.6, -24.4]) for (let s = 448; s < 531; s += 2.9) { const p = pt(s, o); if (R() < .74 && libre(p) && !boca(s, -1, 3)) { const q = at(s), g = o < -20 ? -1 : 1; carro(p, [q[3] * g, -q[2] * g], suelo(...p) + .14); } }
  avisa('i8336', 'Carulla', .3, 3.9, 9, 1.9, '#ffffff', '#d8582a', 1); for (let s = 446; s < 534; s += 5.6) if (!boca(s, -1, 4)) pon(pt(s, -(HB + 1.5) - R()), 4.6 + R() * 1.2, 'calistemo', .2);
  /* Domino's: parqueadero, antejardín y sombrillas */
  for (let s = 281; s < 299; s += 2.9) { const p = pt(s, 27.5), q = at(s); if (R() < .7 && libre(p)) carro(p, [-q[3], q[2]], suelo(...p) + .14); }
  /* casas en hilera de ladrillo: Aragón al sur, con balcón gris, garaje y escalera; Pinar del Este al norte, con frontones de arco blanco */
  const GB = C('#6f7880'), rv4 = (r, t) => (r + t) / 4;
  const casas = (s0, s1, N, sd, o0, fondo, pisos, arco) => { const B1 = O.buf(P_.lad);
    for (let i = 0; i < N; i++) { const a = lerp(s0, s1, i / N), b = lerp(s0, s1, (i + 1) / N), av = [0, 1.6, .7][i % 3], of = sd * (o0 + av), ob = sd * (o0 + fondo), m = (a + b) / 2, z = Z(m) + .9, zz = z + pisos * 2.9 + .6 + (i % 3) * .5, Q = sd < 0 ? [pt(a, ob), pt(b, ob), pt(b, of), pt(a, of)] : [pt(b, ob), pt(a, ob), pt(a, of), pt(b, of)];
      const P = antih(Q), d = at(m), dir = [d[2], d[3]], fr = pt(m, of);
      P.forEach((p, k) => { const q = P[(k + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / BW)), t = (z0, z1, r, u) => B1.quad([...p, z0], [...q, z0], [...q, z1], [...p, z1], [u, rv4(r, .005), u + n / 4, rv4(r, .005), u + n / 4, rv4(r, .995), u, rv4(r, .995)]), c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], cara = Math.hypot(c[0] - fr[0], c[1] - fr[1]) < 1, lat = l > fondo - 1 && !cara && Math.abs((q[0] - p[0]) * dir[0] + (q[1] - p[1]) * dir[1]) < l * .5; t(Math.min(suelo(...p), suelo(...q)) - .6, z, 3, 0); for (let j = 0; j < pisos; j++) t(z + j * 2.9, z + (j + 1) * 2.9, lat ? 3 : j ? 1 + (i + j) % 2 : 0, lat ? 0 : i % 2 ? .5 : 0); t(z + pisos * 2.9, zz, 3, 0); });
      const cj = caja(P); if (cj.L > 0) O.dosAguas(cj, zz, O.T.teja, 2.4, 1, 'lad', { vuelo: .25, pend: .42, col: [.95, .9, .86] });
      const g = suelo(...pt(m, sd * 16)), S = (s, o) => pt(s, sd * o);
      if (arco) { const c = pt(m, of - sd * .12), q = (an, r) => [c[0] + dir[0] * Math.cos(an) * r, c[1] + dir[1] * Math.cos(an) * r, zz - 1.1 + Math.sin(an) * r]; for (let k = 0; k < 12; k++) { const u = Math.PI * k / 12, v = Math.PI * (k + 1) / 12; Bl.quad(q(u, 1.75), q(v, 1.75), q(v, 2.2), q(u, 2.2), null, BLA); O.buf(P_.lad).tri(q(0, 0), q(u, 1.75), q(v, 1.75), [.02, .8, .06, .8, .04, .9]); } blo(pt(m, of - sd * .12), dir, (b - a) * .96, .26, z + 2.85, z + 3.1, BLA); }
      else { blo(pt(m, of - sd * .7), dir, 3.1, 1.5, z + 2.75, z + 3.75, GB); blo(pt(m, of - sd * .4), dir, 3.4, .9, zz - .5, zz - .1, LADR);
        blo(S(a + .3, 16.8), dir, .3, 2.8, g - .4, z + .5, LADR); for (let e = 0; e < 5; e++) blo(S(a + 1.3, 15.6 + e * .55), dir, 1.3, .56, g - .5, g + (z - g) * (e + 1) / 5, C('#c98a66')); blo(S(m + 1.2, 16.2), dir, 2.4, .3, g - .4, g + .6, LADR); pon(S(m + 1.2, 17.1), .8, 'arbusto', .2); pon(S(m + .3, 17), .7, 'flor', .2); if (i % 3 === 1) pon(S(m + 1.6, 17.4), 3.2, 'plumosa', .2); } } PINA.edificios += N; };
  casas(549, 603, 10, -1, 18.4, 11.6, 2, false); casas(634, 718, 14, 1, 19, 13, 3, true);
  /* el seto alto y el muro de ladrillo con machones de Pinar del Este */
  for (let s = 632; s < 722; s += 3) { const a = pt(s, 15.2), b = pt(s + 3, 15.2), z = suelo(...a), zb = suelo(...b); Bl.wall(a, b, z + 1.5, zb + 1.5, z - .4, zb - .4, .22, 1, LADR); blo(a, at(s).slice(2, 4), .45, .45, z - .3, z + 1.9, LADR); for (let e = .4; e < 3; e += .9) pon(pt(s + e, 16.3), 2 + R() * .5, 'arbusto'); }
  /* parqueadero de MegaCentro con sus hileras de árboles */
  { const Q = [[3287, 2371], [3326, 2366], [3333, 2434], [3289, 2441]]; O.losa(antih(Q), null, .08, O.S.asf, 6, null, 4); for (let i = 0; i < 5; i++) for (let j = 0; j < 13; j++) { const x = 3293 + i * 8.4, y = 2371 + j * 5, p = [x, y]; if (!dentro(x, y, Q) || !dentro(x + 3, y, Q)) continue; if (R() < .7) carro(p, [i % 2 ? 1 : -1, .1], suelo(x, y) + .12); if (R() < .6) carro([x, y + 2.5], [i % 2 ? 1 : -1, .1], suelo(x, y + 2.5) + .12); if (j % 3 === 1) pon([x + 3.6, y], 5 + R() * 2, R() < .5 ? 'almendro' : 'ficus'); } }
  /* Pinares Plaza y valla del edificio de ladrillo y crema */
  avisa('o520794948', 'PINARES PLAZA', .3, 19.4, 11, 1.3, '#38506a', null); { const H = HECHOS[O_('75831531')], c = H.c, z = H.zT; const d = [-.1, 1]; for (const u of [-3.4, 3.4]) cyl(O.parts, [c[0] + 4 + d[0] * u, c[1] + d[1] * u], z, .12, .12, 5.4, M.galv, 6); box(O.parts, [c[0] + 4, c[1]], z + 3.4, 11, .3, 4.4, d, O.M.oscuro); }

  /* 6 · árboles y palmas de los andenes, carros a la orilla y los que pasan */
  const fila = (s0, s1, sd, o, paso, esp, h) => { for (let s = s0; s < s1; s += paso * (.85 + R() * .3)) { if (boca(s, sd, 5) || enC(s, 2.5)) continue; const e = Array.isArray(esp) ? esp[(R() * esp.length) | 0] : esp; pon(pt(s, sd * o), h * (.85 + R() * .3), e, .15); } };
  fila(60, 112, -1, 10.2, 11, ['mango', 'ficus'], 6); fila(118, 160, -1, 10.2, 12, 'mango', 5.5); fila(200, 340, -1, 10.2, 12, ['mango', 'almendro', 'ficus'], 6); fila(362, 442, -1, 10, 9.5, 'mango', 5.6); fila(546, 604, -1, 10, 15, ['almendro', 'mango'], 5); fila(628, 720, -1, 10, 9, 'real', 9.5); fila(640, 716, -1, 10.4, 19, 'mango', 6);
  fila(26, 180, 1, 10, 13, ['guayacan', 'ficus', 'mango'], 5.5); fila(212, 262, 1, 14.4, 6, 'plumosa', 5.6); fila(120, 136, 1, 15, 4, 'plumosa', 6); fila(310, 345, 1, 10, 13, ['almendro', 'ficus'], 5); fila(362, 470, 1, 10, 10, ['mango', 'ficus', 'guayacan'], 7); fila(486, 626, 1, 10, 13, ['almendro', 'ficus', 'rosado'], 5.5); fila(634, 716, 1, 10, 14, ['mango', 'ficus'], 6);
  for (let s = 455; s < 473; s += 5.5) for (const o of [17, 23, 29]) pon(pt(s + R() * 2, o + R() * 2), 9 + R() * 3, R() < .6 ? 'mango' : 'saman'); for (let s = 416; s < 450; s += 7) pon(pt(s, 16.5), 7.5 + R() * 2, 'mango');
  for (const [a, b, sd] of [[368, 402, -1], [226, 262, -1], [566, 600, -1], [404, 436, 1], [500, 530, 1]]) for (let s = a; s < b; s += 6.2) if (R() < .6 && !boca(s, sd, 5)) { const q = at(s), p = pt(s, sd * (HB - 1.1)); carro(p, [-q[2] * sd, -q[3] * sd], nivel(s, ...p) + ZC); }
  for (let s = 662; s < 714; s += 3) { const p = pt(s, -16.6), q = at(s); if (R() < .72 && libre(p)) carro(p, [q[3], -q[2]], suelo(...p) + .14); }
  for (const g of [1, -1]) for (const c of [-1, 1]) for (let s = S0 + 14 + R() * 30; s < L - 26; s += 30 + R() * 55) { if (enC(s, 4)) continue; const q = at(s), p = pt(s, g * OC + c * 1.75); carro(p, [-q[2] * g, -q[3] * g], nivel(s, ...p) + ZC); }

  charcos(O, LUCES, nivel);
  const g = O.fin(); G.scene.add(g); PINA.group = g; PINA.tri = O.tri; PINA.pt = pt; PINA.st = st; PINA.L = L; PINA.ready = true;
}
/* de noche, el charco de luz de cada farola, tendido sobre la avenida */
function charcos(O, L_) {
  const mt = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffe2b0, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, emissiveMap: tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#8a8a8a'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) }), P = [], U = [], I = [], N = 6; mt.userData.night = .34;
  for (const [x0, y0, r] of L_) { const o = P.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + (i / N * 2 - 1) * r, y = y0 + (j / N * 2 - 1) * r; P.push(x, suelo(x, y) + .5, -y); U.push(i / N, j / N); if (i < N && j < N) { const a = o + j * (N + 1) + i; I.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mt); m.renderOrder = 9; m.castShadow = m.receiveShadow = false; O.extra.push(m); TRK.nightMats = (TRK.nightMats || []).concat([mt]);
}
