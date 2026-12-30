/* Vía de entrada al aeropuerto Matecaña (Pereira): de la avenida 30 de Agosto a la glorieta de la terminal.
   El intercambiador con su paso deprimido y sus dos puentes de retorno, la avenida San Mateo que baja por debajo de la 30 de
   Agosto, la doble calzada que sube por el barrio Matecaña, rodea la cabecera 26 y llega plana hasta la glorieta de las letras.
   Todo va sobre el anexo del aeropuerto (gfx/matecana.js), al que este módulo le cambia el suelo en 1 289 cuadros de 10 m.

   De dónde sale cada cosa (tools/entradaaero.py lo junta en entradaaerodata.js):
   · medido: las cotas de las calzadas y del suelo (puntos con cota de la cartografía 1:1.000 del IGAC), las construcciones del
     barrio con la altura de su cubierta (IGAC), y los ejes, los anchos, los bordes del foso, los pompeyanos y las palmas
     (foto aérea de Esri);
   · visto en las fotos a pie de calle de Google (2024 y 2026): los murales y sus motivos, barandas, muro verde, malla con
     concertina, celosía de las luces de aproximación, postes en V, ciclorruta, letras de la glorieta;
   · aproximado: el fondo del paso deprimido (5,9 m bajo los tableros), el alto de barandas, muros y postes, el trazo de los
     murales (los motivos son esos; el dibujo es una versión simplificada), la pasarela peatonal, la posición de los árboles
     del separador y el estilo y el color de cada casa. */
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise, hash2 } from '../util.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { TRK } from './trackgfx.js';
import { PROPS } from './props.js';
import { Buf } from './victoria.js';
import { tex } from './landmarks.js';
import { Obra, caja, franja, areaP, rnd } from './bloques.js';
import { ARB, arbol } from './arboles.js';
import { auto } from './coomnes.js';
import { Luces, C, so, LP } from './matecanaeje.js';
import { MAT, sueloMat } from './matecana.js';
import { MAT_DATA as AD } from './matecanadata.js';
import { ENT_DATA as D } from './entradaaerodata.js';

export const ENT = { ready: false, listo: false, group: null, tri: 0, casas: 0, carros: 0, postes: 0 };
const X0 = AD.x0, Y0 = AD.y0, PS = AD.paso, NX = AD.nx, NY = AD.ny, NF = (NX - 1) * 4 + 1, KX = v => X0 + v * 2.5, KY = v => Y0 + v * 2.5;
/* calles de OpenStreetMap que este módulo reemplaza */
const OMITE = [687476680, 689762542, 940509076, 800839555, 686997425, 686996798, 1057651867, 1057651868, 1057651869, 687476678, 687476679, 1067214890, 699758195, 800864379, 535119827, 936327745, 318460449, 512344395, 970523959, 970523960, 1199667121, 1199667122, 1199667123, 1199667124, 1199667125, 1199667126, 1199667127, 1199667128, 508050906, 508050909, 534597593, 936325778, 512167307, 508050895, 1056666435, 507846359, 534597594, 800839583, 800839584, 800826814, 800826815, 800826817, 802053077, 1070662893, 1070662895,
  508050907, 1199667130, 772013688, 507846358, 507846356, 508050891, 508050887, 1011957259, 970517429, 908566459];

/* ───────── ejes ───────── */
const V = {};
for (const n in D.vias) { const v = D.vias[n], P = v.P, m = P.length, S = [0], T = []; for (let k = 1; k < m; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  for (let k = 0; k < m; k++) { const cer = n === 'glorieta', a = P[k ? k - 1 : cer ? m - 2 : 0], b = P[k < m - 1 ? k + 1 : cer ? 1 : k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; T.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l]); }
  V[n] = { n, P, S, T, L: S[m - 1], hw: v.w / 2, f: v.f }; }
/* punto a s metros del arranque y a o metros a la derecha del sentido de marcha */
const en = (v, s, o, dz) => { const S = v.S; let k = 0, b = S.length - 1; while (b - k > 1) { const q = (k + b) >> 1; if (S[q] <= s) k = q; else b = q; } const t = clamp((s - S[k]) / (S[k + 1] - S[k] || 1), 0, 1), A = v.P[k], B = v.P[k + 1], tx = lerp(v.T[k][0], v.T[k + 1][0], t), ty = lerp(v.T[k][1], v.T[k + 1][1], t), l = Math.hypot(tx, ty) || 1; return [lerp(A[0], B[0], t) + ty / l * o, lerp(A[1], B[1], t) - tx / l * o, lerp(A[2], B[2], t) + (dz || 0), tx / l, ty / l]; };
/* lo más cerca de una vía: distancia, cota allí, recorrido y lado (positivo, a la derecha) */
const junto = (v, x, y) => { let d = 1e9, r = null; for (let k = 0; k < v.P.length - 1; k++) { const a = v.P[k], b = v.P[k + 1], dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.abs(a[0] - x) > d + 6) continue; const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (q < d) { d = q; r = { d, z: lerp(a[2], b[2], t), s: lerp(v.S[k], v.S[k + 1], t), o: (x - a[0]) * dy - (y - a[1]) * dx > 0 ? q : -q }; } } return r || { d: 1e9, z: 0, s: 0, o: 0 }; };
/* recorrido en que la vía pasa por x (la primera vez, o la última si ult) */
const sX = (v, x, ult) => { let r = 0; for (let k = 0; k < v.P.length - 1; k++) { const a = v.P[k][0], b = v.P[k + 1][0]; if ((a - x) * (b - x) <= 0 && a !== b) { r = lerp(v.S[k], v.S[k + 1], (x - a) / (b - a)); if (!ult) return r; } } return r; };
const tab = (T, x, i) => { const n = T.length, sg = T[0][0] > T[n - 1][0] ? -1 : 1; if ((x - T[0][0]) * sg <= 0) return T[0][i]; for (let k = 1; k < n; k++) if ((x - T[k][0]) * sg <= 0) return lerp(T[k - 1][i], T[k][i], (x - T[k - 1][0]) / (T[k][0] - T[k - 1][0])); return T[n - 1][i]; };
const { entra, sale, centro, baja, lateral, puenteE, puenteO, mateoB, mateoS, glorieta: glo } = V, GX = D.glorieta[0], GY = D.glorieta[1], P30 = D.puente30;

/* ───────── el foso del paso deprimido ───────── */
const FX0 = -1138, FX1 = -852, fN = x => tab(D.fosoN, x, 1), fS = x => tab(D.fosoS, x, 1), hondo = x => tab(D.fondo, x, 1);
const enFoso = (x, y) => x > FX0 && x < FX1 && y < fN(x) && y > fS(x);
const RAMAL = x => x < -856 && x > -887;                                                     /* por aquí se abre el muro sur: baja la avenida San Mateo */
const fondo = (x, y) => { let z = hondo(x); if (x > -900) { const q = junto(mateoB, x, y); if (q.d < 5.4) z = Math.min(z, q.z); } return z - .22; };

/* ───────── franjas: calzadas, andenes y ciclorrutas. [vía, s0, s1, o0, o1, columna de la textura, dz] ───────── */
const COL = { asf2: 0, losa2: 1, losa1: 2, liso: 3, ciclo: 4, roja: 5, anden: 6, tierra: 7 }, FR = [];
const fr = (v, s0, s1, o0, o1, col, dz, op) => { if (s0 > s1) { const t = s0; s0 = s1; s1 = t; } FR.push(Object.assign({ v, s0, s1, o0, o1, col: COL[col], dz: dz || 0 }, op || {})); };
{ const e = n => sX(entra, n), t = n => sX(sale, n, true), c = n => sX(centro, n);
  fr(V.casa, 0, V.casa.L, -2.2, 2.2, 'tierra', -.05); fr(mateoB, 0, mateoB.L, -3.7, 3.7, 'liso', -.03); fr(mateoS, 0, mateoS.L, -3.5, 3.5, 'liso', -.03); fr(lateral, 0, lateral.L, -1.8, 1.8, 'losa1', -.02); fr(V.fusion, 0, V.fusion.L, -2.3, 2.3, 'liso', -.03);
  for (const v of [V.vuelve, V.cruza]) fr(v, 0, v.L, -v.hw, v.hw, 'liso', -.035);
  fr(puenteE, 0, puenteE.L, -3.9, 3.9, 'asf2', -.015); fr(puenteO, 0, puenteO.L, -5.2, 5.2, 'asf2', -.015);
  fr(baja, 0, baja.L, -3.7, 3.7, 'losa2', 0); fr(centro, 0, centro.L, -3.8, 3.8, 'asf2', 0); fr(glo, 0, glo.L, -4.6, 4.6, 'losa2', -.01); fr(sale, 0, sale.L, -3.8, 3.8, 'losa2', .005);
  fr(entra, 0, e(-960), -3.9, 3.9, 'asf2', .005); fr(entra, e(-960), entra.L, -3.9, 3.9, 'losa2', .005);
  /* costado norte de la entrada: andén en el intercambiador; ciclorruta y andén desde el barrio hasta la glorieta */
  fr(entra, e(-752), e(-1160), 4.1, 6.7, 'anden', .15, { cor: 1 });
  for (const [a, b, g] of [[-1160, -1248, 0], [-1292, -1392, 0], [-1392, 0, 1.3]]) { const z = b ? e(b) : entra.L; fr(entra, e(a), z, 4.1 + g, 6.7 + g, 'ciclo', .06, { cor: 1 }); fr(entra, e(a), z, 6.7 + g, 8.2 + g, 'anden', .12, { cor: 1 }); }
  fr(glo, 36.6, 61, 5.4, 8, 'ciclo', .06, { cor: 1 }); fr(glo, 36.6, 61, 8, 9.5, 'anden', .12, { cor: 1 });
  /* boca de la calle de El Ferro: el borde rebajado */
  fr(entra, e(-1248), e(-1292), 3.8, 8.2, 'liso', .0, { cor: 1, boca: 1 });
  /* andén del costado sur de la salida, del plano al retorno */
  fr(sale, t(-1400), sX(sale, -1056, true), 4, 5.6, 'anden', .15, { cor: 1, pie: 2.2 });
  /* costado sur de la 30 de Agosto: ciclorruta roja y andén */
  fr(centro, c(-1128), c(-850), 4, 6.4, 'roja', .1, { cor: 1 }); fr(centro, c(-1128), c(-850), 6.4, 8, 'anden', .15, { cor: 1 }); }
const VI = [entra, sale, glo, centro, baja, puenteE, puenteO, V.vuelve, V.cruza, V.fusion, lateral, mateoB, mateoS];
/* ¿cae el punto dentro de otra calzada que va a la misma altura? */
const pisa = (x, y, z, sin, m) => { for (const v of VI) { if (v === sin) continue; const q = junto(v, x, y); if (q.d < v.hw + (m || 0) && Math.abs(q.z - z) < 1.1) return v; } return null; };
/* tramos en que una vía va sobre un tablero: allí no manda en el suelo */
const vuela = (v, x, y) => v === centro || v.v === centro ? x < P30[1] && x > P30[0] : (v === puenteE || v === puenteO) && enFoso(x, y);

/* ───────── suelo ───────── */
let F = null, M = null; const nf = (i, j) => j * NF + i;
const finaEn = (x, y) => { const fx = (x - X0) / 2.5, fy = (y - Y0) / 2.5, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = nf(i, j), a = F[k], d = F[k + NF + 1]; return u >= v ? a + (F[k + 1] - a) * u + (d - F[k + 1]) * v : a + (d - F[k + NF]) * u + (F[k + NF] - a) * v; };
export function prepEntradaAero() {
  if (!MAT.listo) return;
  const H = MAT.H, gr = sueloMat, cel = D.celdas, nc = cel.length / 2, bin = atob(D.H), dato = new Map();
  M = new Uint8Array(NX * NY); F = new Float32Array(NF * ((NY - 1) * 4 + 1)).fill(NaN);
  for (let c = 0; c < nc; c++) { const i = cel[c * 2], j = cel[c * 2 + 1]; M[j * NX + i] = 1; for (let b = 0; b < 5; b++) for (let a = 0; a < 5; a++) { const q = (c * 25 + b * 5 + a) * 2; dato.set(nf(i * 4 + a, j * 4 + b), 1200 + (bin.charCodeAt(q) | bin.charCodeAt(q + 1) << 8) / 100); } }
  const mk = (i, j) => i >= 0 && j >= 0 && M[j * NX + i] === 1, orilla = (i, j) => { for (const a of i % 4 ? [i >> 2] : [i >> 2, (i >> 2) - 1]) for (const b of j % 4 ? [j >> 2] : [j >> 2, (j >> 2) - 1]) if (!mk(a, b)) return true; return false; };
  /* lo que manda en el suelo: cada franja, con su cota y su media anchura, a trozos de 5 m repartidos en una reja de 20 m */
  const reja = new Map(), pon = (x, y, z, r, ref) => { for (let a = Math.floor((x - r - 7) / 20); a <= Math.floor((x + r + 7) / 20); a++) for (let b = Math.floor((y - r - 7) / 20); b <= Math.floor((y + r + 7) / 20); b++) { const kk = a + '_' + b; (reja.get(kk) || reja.set(kk, []).get(kk)).push(ref); } };
  for (const f of FR) { const n = Math.max(1, Math.ceil((f.s1 - f.s0) / 5)), om = (f.o0 + f.o1) / 2, hw = Math.abs(f.o1 - f.o0) / 2; let a = null;
    for (let k = 0; k <= n; k++) { const b = en(f.v, lerp(f.s0, f.s1, k / n), om); if (a) { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (!vuela(f.v, x, y) && !((f.v === baja || f.v === lateral) && x < FX1 + 6 && x > FX0 - 4)) pon(x, y, 0, hw, { a, b, hw, pie: f.pie }); } a = b; } }
  const manda = (x, y, g) => { const L = reja.get(Math.floor(x / 20) + '_' + Math.floor(y / 20)); if (!L) return g;
    let sw = 0, sz = 0, W1 = 0, tope = 1e9; for (const e of L) { const dx = e.b[0] - e.a[0], dy = e.b[1] - e.a[1], t = clamp(((x - e.a[0]) * dx + (y - e.a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(x - e.a[0] - dx * t, y - e.a[1] - dy * t) - e.hw; if (d > 6) continue; const z = lerp(e.a[2], e.b[2], t) - (d > .15 ? .06 : .3), w = 1 - smooth(.6, 4.2, d);
      if (d < 2.6 + (e.pie || 0)) tope = Math.min(tope, z + Math.max(0, d) * .06); const q = w * w * w; sw += q; sz += q * z; W1 = Math.max(W1, w); }
    return Math.min(tope, sw > 0 ? lerp(g, sz / sw, W1) : g); };
  /* al occidente mandan las terrazas de la terminal; al oriente, los puntos del IGAC, también en los nudos del borde (menos en el recuadro de El Ferro) */
  const pesa = (x, y) => (x < -1290 && y > 3706 ? 0 : 1) * smooth(-1660, -1600, x);
  for (const [k, z] of dato) { const i = k % NF, j = (k / NF) | 0, x = KX(i), y = KY(j); if (i % 4 === 0 && j % 4 === 0 && orilla(i, j)) { const g = (j / 4) * NX + i / 4; H[g] = manda(x, y, lerp(H[g], z, pesa(x, y))); } }
  for (const [k, z] of dato) { const i = k % NF, j = (k / NF) | 0, x = KX(i), y = KY(j); F[k] = orilla(i, j) ? gr(x, y) : lerp(gr(x, y), z, smooth(-1660, -1600, x)); }
  for (const k of dato.keys()) { const i = k % NF, j = (k / NF) | 0; if (!orilla(i, j)) F[k] = manda(KX(i), KY(j), F[k]); }
  /* el separador va de una calzada a la otra, sin lomos; también la punta de prado junto a la glorieta */
  for (const k of dato.keys()) { const x = KX(k % NF), y = KY((k / NF) | 0); if (x > -1060 || y < 3630 || orilla(k % NF, (k / NF) | 0)) continue; const a = junto(entra, x, y), b = junto(sale, x, y); if (a.o >= 0 || b.o >= 0 || a.d > 22 || b.d > 22) continue; const da = Math.max(.1, a.d - 3.9), db = Math.max(.1, b.d - 3.8); if (a.d < 4 || b.d < 4 || Math.abs(Math.hypot(x - GX, y - GY) - 23.2) < 6) continue; const abrupto = Math.abs(a.z - b.z) > .5 && da + db < 6; F[k] = abrupto ? Math.min(a.z, b.z) - .06 : (a.z * db + b.z * da) / (da + db) - .06; }
  /* al occidente del puente de retorno no hay muro sur: un talud de prado sube del foso a la 30 de Agosto */
  for (const k of dato.keys()) { const x = KX(k % NF), y = KY((k / NF) | 0); if (x < -1078 && x > FX0 - 6 && y < fS(x) + 2.6) { const q = junto(centro, x, y); if (q.o < 0 && q.d > 3.8) { const t = clamp((fS(x) - y) / Math.max(.5, fS(x) - y + q.d - 4), 0, 1); F[k] = lerp(hondo(x) + .35, q.z - .3, t); } } }
  /* la isla de la glorieta, un poco abombada */
  for (const k of dato.keys()) { const x = KX(k % NF), y = KY((k / NF) | 0), r = Math.hypot(x - GX, y - GY); if (r < 17.5) F[k] = 1336.75 + .55 * (1 - (r / 17.5) ** 2); }
  for (const k of dato.keys()) { const i = k % NF, j = (k / NF) | 0; if (i % 4 === 0 && j % 4 === 0) H[(j / 4) * NX + i / 4] = F[k]; }
  MAT.fino = (x, y) => { const i = Math.floor((x - X0) / PS), j = Math.floor((y - Y0) / PS); if (i < 0 || j < 0 || i >= NX - 1 || j >= NY - 1 || !M[j * NX + i]) return undefined; return enFoso(x, y) ? fondo(x, y) : finaEn(x, y); };
  MAT.sinCelda = (i, j) => M[j * NX + i] === 1; MAT.omiteVias = new Set([...(MAT.omiteVias || []), ...OMITE]);
  /* casas y monte que sobran: lo que caiga sobre la vía y, en el barrio, las casas que se levantan aquí con la planta del IGAC */
  const cerca = (x, y, m) => FR.some(f => { const a = f.v.P; if (Math.abs(a[0][0] - x) > f.v.L + 20) return false; const q = junto(f.v, x, y); return q.s >= f.s0 && q.s <= f.s1 && q.o > Math.min(f.o0, f.o1) - m && q.o < Math.max(f.o0, f.o1) + m; });
  const barrio = (x, y) => x > -1288 && x < -640 && y > 3530 && y < 3800 && Math.min(junto(entra, x, y).d, junto(centro, x, y).d, junto(sale, x, y).d) < 95;
  const antes = MAT.ajeno; MAT.ajeno = (x, y, m) => (antes && antes(x, y, m)) || (m === undefined && x > -2160 && x < -640 && y > 3440 && y < 3830 && (barrio(x, y) || enFoso(x, y) || cerca(x, y, 5))) || (m === 6 && x > -2160 && x < -700 && y > 3440 && y < 3800 && (enFoso(x, y) || cerca(x, y, 0)));   /* m = 6: las calles de alrededor se cortan donde empieza lo de aquí */
  siembra(cerca); ENT.listo = true;
}

/* ───────── árboles ───────── */
const mediana = (x, f) => { const a = en(entra, sX(entra, x), -3.9), b = junto(sale, a[0], a[1]), c = en(sale, b.s, -3.8); return [lerp(a[0], c[0], f === undefined ? .5 : f), lerp(a[1], c[1], f === undefined ? .5 : f), Math.hypot(a[0] - c[0], a[1] - c[1])]; };
const POMPA = [[-1162, 3], [-1245, 1], [-1257, 2], [-1490, 3], [-1632, 3], [-1762, 3], [-1858, 3], [-1955, 3]], GIRO = [-1545, -1512], libreMed = x => !POMPA.some(p => Math.abs(p[0] - x) < 6) && !GIRO.some(g => Math.abs(g - x) < 8);
const LAMP = []; for (let x = -1408; x > -1965; x -= 30) LAMP.push(libreMed(x) ? x : x - 8);
function siembra(cerca) {
  const R = rnd(4021);
  /* fuera los que estaban puestos según el trazado viejo: los de encima de la vía, y las palmas de la isla y de la calle de salida */
  ARB.lista = ARB.lista.filter(a => !(a.x > -2160 && a.x < -640 && a.y > 3440 && a.y < 3830 && (cerca(a.x, a.y, 1.4) || enFoso(a.x, a.y) || Math.hypot(a.x - GX, a.y - GY) < 19 || (a.esp === 'real' && junto(sale, a.x, a.y).d < 14))));
  for (let x = -1420; x > -1965; x -= 11 + R() * 5) { if (!libreMed(x) || LAMP.some(l => Math.abs(l - x) < 4)) continue; const p = mediana(x, .5 + (R() - .5) * .25); if (p[2] < 2.4) continue; const g = R(); arbol(p[0], p[1], 3.2 + R() * 2.6, g < .34 ? 'guayacan' : g < .6 ? 'almendro' : g < .8 ? 'rosado' : 'duranta'); }
  for (const [x, o, h, e] of [[-1530, 19, 14, 'saman'], [-1562, 22, 11, 'saman'], [-1440, 15, 8, 'mango'], [-1660, 15, 12, 'saman'], [-1684, 13, 6, 'plumosa'], [-1716, 14, 9, 'ficus'], [-1800, 13.5, 8, 'mango'], [-1890, 13, 7, 'almendro']]) { const p = en(entra, sX(entra, x), o); arbol(p[0], p[1], h, e); }
  for (const [x, o, h, e] of [[-1650, 15, 13, 'ceiba'], [-1679, 17, 12, 'mango'], [-1690, 8.5, 6, 'plumosa'], [-1705, 10, 10, 'ficus'], [-1745, 9, 8, 'mango']]) { const p = en(sale, sX(sale, x, true), o); arbol(p[0], p[1], h, e); }
  for (const p of [[-2062, 3642.5], [-2046, 3647], [-2034, 3652.5], [-2023, 3659]]) arbol(p[0], p[1], 6 + R() * 1.4, 'plumosa');
  arbol(GX + 6, GY - 7, 1.6, 'arbusto');
  for (const p of [[-966, 3654.5], [-978, 3655.5], [-990, 3656], [-951, 3668.5], [-986, 3672]]) arbol(p[0], p[1], 3 + R() * 2.5, R() < .5 ? 'duranta' : 'guayacan');
  /* arbustos de las jardineras: el pie del muro norte y las lengüetas del retorno */
  for (let x = -905; x > -1125; x -= 7 + R() * 5) arbol(x, fN(x) - .8, .9 + R() * .5, R() < .3 ? 'flor' : 'mata');
  for (let x = -1090; x > -1390; x -= 13 + R() * 9) { const q = en(sale, sX(sale, x, true), 9.5 + R() * 4); arbol(q[0], q[1], 1.6 + R() * 1.6, R() < .5 ? 'arbusto' : 'duranta'); }
}

/* malla del suelo: 2,5 m, con el foso recortado y su piso aparte */
function terreno(root) {
  const nrm = new Map(), H = MAT.H, zc = (i, j) => { const v = F[nf(i, j)]; return v === v ? v : sueloMat(KX(i), KY(j)); };
  const orillaDe = (i, j) => !(M[(j >> 2) * NX + (i >> 2)] && M[((j - 1) >> 2) * NX + (i >> 2)] && M[(j >> 2) * NX + ((i - 1) >> 2)] && M[((j - 1) >> 2) * NX + ((i - 1) >> 2)]);
  const lin = v => Math.pow(clamp(v, 0, 1), 2.2), gris = [lin(.52), lin(.51), lin(.46)];
  const dat = (i, j) => { const k = nf(i, j); let r = nrm.get(k); if (r) return r; const x = KX(i), y = KY(j), u = (i % 4) / 4, v = (j % 4) / 4, g = (j >> 2) * NX + (i >> 2), bl = (A, o) => (A[g * 3 + o] * (1 - u) + A[g * 3 + 3 + o] * u) * (1 - v) + (A[(g + NX) * 3 + o] * (1 - u) + A[(g + NX) * 3 + 3 + o] * u) * v;
    const o = orillaDe(i, j); let n; if (o) n = [bl(MAT.nor, 0), bl(MAT.nor, 1), bl(MAT.nor, 2)]; else { const a = (zc(i + 1, j) - zc(i - 1, j)) / 5, b = (zc(i, j + 1) - zc(i, j - 1)) / 5, l = Math.hypot(a, b, 1); n = [-a / l, 1 / l, b / l]; }
    let c = [bl(MAT.col, 0), bl(MAT.col, 1), bl(MAT.col, 2)]; if (!o) { const nz = vnoise(x / 38, y / 38) * .09 + vnoise(x / 9, y / 9) * .06, pr = [lin(.36 + nz), lin(.5 + nz), lin(.22 + nz * .6)], urb = x > -1290 && y > 3734 || x > -850 ? .8 : 0; const t = [lerp(pr[0], gris[0], urb), lerp(pr[1], gris[1], urb), lerp(pr[2], gris[2], urb)]; c = c.map((q, w) => lerp(q, t[w], .85)); }
    nrm.set(k, r = { p: [x, y, F[k]], n, c }); return r; };
  const partes = new Map(), Bf = new Buf(), corta = (P, f) => { const A = [], B = []; for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length], a = f(p), b = f(q); if (a >= 0) A.push(p); if (a <= 0) B.push(p); if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b), m = p.map((v, w) => v + (q[w] - v) * t); A.push(m); B.push(m); } } return [A, B]; };
  const cortes = [...new Set([...D.fosoN, ...D.fosoS].map(p => p[0]).filter(x => x > FX0 && x < FX1).concat(FX0, FX1))].sort((a, b) => a - b);
  for (let k = 0; k < NX * NY; k++) { if (!M[k]) continue; const ci = k % NX, cj = (k / NX) | 0, cx = X0 + ci * PS, q = Math.floor((cx + 3680) / 380); let e = partes.get(q); if (!e) partes.set(q, e = { p: [], n: [], c: [], i: [], m: new Map() });
    const ind = (i, j) => { const kk = nf(i, j); let r = e.m.get(kk); if (r === undefined) { const w = dat(i, j); r = e.p.length / 3; e.p.push(w.p[0], w.p[2], -w.p[1]); e.n.push(...w.n); e.c.push(...w.c); e.m.set(kk, r); } return r; };
    const libre = P => { if (P.length < 3) return; const o = e.p.length / 3; for (const w of P) { e.p.push(w[0], w[2], -w[1]); e.n.push(w[3], w[4], w[5]); e.c.push(w[6], w[7], w[8]); } for (let t = 1; t < P.length - 1; t++) e.i.push(o, o + t, o + t + 1); };
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const i = ci * 4 + a, j = cj * 4 + b;
      for (const T of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]]) { const x0 = KX(i), y0 = KY(j);
        if (x0 + 2.5 <= FX0 || x0 >= FX1 || y0 > Math.max(fN(x0), fN(x0 + 2.5)) || y0 + 2.5 < Math.min(fS(x0), fS(x0 + 2.5))) { e.i.push(ind(...T[0]), ind(...T[1]), ind(...T[2])); continue; }
        let P = T.map(t => { const w = dat(t[0], t[1]); return [...w.p, ...w.n, ...w.c]; }), r; r = corta(P, p => FX0 - p[0]); libre(r[0]); P = r[1]; r = corta(P, p => p[0] - FX1); libre(r[0]); P = r[1];
        for (let s = 0; s < cortes.length - 1 && P.length > 2; s++) { if (cortes[s + 1] <= x0) continue; r = corta(P, p => p[0] - cortes[s + 1]); let Q = r[1]; P = r[0]; if (Q.length < 3) continue; r = corta(Q, p => p[1] - fN(p[0])); libre(r[0]); r = corta(r[1], p => fS(p[0]) - p[1]); libre(r[0]); Q = r[1]; if (Q.length < 3) continue;
          const w = Q.map(p => Bf.v([p[0], p[1], fondo(p[0], p[1])], 0, 0, [.42, .42, .4])); for (let t = 1; t < w.length - 1; t++) Bf.i.push(w[0], w[t], w[t + 1]); } } } }
  let z = 0; for (const [q, e] of partes) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(e.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(e.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(e.c, 3)); g.setIndex(e.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 0; m.name = 'suelo-entrada-' + q; m.renderOrder = -8; root.add(m); z += e.i.length / 3; }
  return [Bf, z];
}

/* ───────── lienzos ───────── */
const LW = 2048;
function lienzoVias() {   /* ocho columnas de 256 px (una por firme) y 12 m de largo */
  const t = tex(LW, 512, (c, w, h) => { const R = rnd(77), base = (k, col, n, a, b) => { c.fillStyle = col; c.fillRect(k * 256, 0, 256, h); for (let q = 0; q < n; q++) { c.fillStyle = R() < .5 ? a : b; c.fillRect(k * 256 + R() * 254, R() * h, 1 + R() * 2, 1 + R() * 5); } }, f = (k, x, y, a, b, col) => { c.fillStyle = col; c.fillRect(k * 256 + x, y, a, b); }, BL = 'rgba(236,236,230,.88)', AM = '#d9aa32';
    base(0, '#565759', 5200, 'rgba(15,15,18,.14)', 'rgba(190,190,185,.09)'); base(1, '#8f8d86', 5200, 'rgba(40,38,34,.09)', 'rgba(230,228,220,.1)'); base(2, '#8b8982', 5200, 'rgba(40,38,34,.1)', 'rgba(230,228,220,.1)'); base(3, '#58595b', 5200, 'rgba(15,15,18,.14)', 'rgba(190,190,185,.09)'); base(4, '#4c4d4f', 2600, 'rgba(15,15,18,.14)', 'rgba(190,190,185,.08)'); base(5, '#a4503f', 2600, 'rgba(60,20,14,.12)', 'rgba(240,190,170,.1)'); base(6, '#a5a299', 2200, 'rgba(60,58,50,.1)', 'rgba(240,238,230,.12)'); base(7, '#8b7c62', 3600, 'rgba(60,46,28,.2)', 'rgba(210,196,166,.2)');
    /* rodadas: dos por carril, más oscuras */
    for (const k of [0, 1]) for (const x of [38, 88, 150, 200]) { const g = c.createLinearGradient(k * 256 + x, 0, k * 256 + x + 26, 0); g.addColorStop(0, 'rgba(20,20,20,0)'); g.addColorStop(.5, 'rgba(20,20,20,.13)'); g.addColorStop(1, 'rgba(20,20,20,0)'); c.fillStyle = g; c.fillRect(k * 256 + x, 0, 26, h); }
    for (const k of [1, 2]) { for (let y = 0; y < h; y += h / 3) f(k, 0, y, 256, 2, 'rgba(40,38,34,.45)'); } f(1, 127, 0, 2, h, 'rgba(40,38,34,.4)');
    for (const k of [0, 1]) { f(k, 9, 0, 4, h, AM); f(k, 243, 0, 4, h, BL); f(k, 126, 20, 4, h * .3, BL); }
    f(2, 9, 0, 6, h, AM); f(2, 241, 0, 6, h, BL);
    f(4, 125, 0, 7, h * .5, AM); for (let y = 0; y < h; y += h / 3) { f(4, 4, y, 18, h * .2, BL); f(4, 232, y, 18, h * .2, BL); }
    f(5, 125, 0, 7, h * .5, 'rgba(240,238,230,.8)'); f(5, 3, 0, 8, h, 'rgba(240,238,230,.8)'); f(5, 245, 0, 8, h, 'rgba(240,238,230,.8)');
    for (let y = 0; y < h; y += h / 8) f(6, 0, y, 256, 2, 'rgba(60,58,50,.35)'); f(6, 126, 0, 2, h, 'rgba(60,58,50,.25)'); });
  t.wrapT = THREE.RepeatWrapping; return t; }
/* murales. Fila de arriba: muro norte (128 m, 6,4 m de alto): cielo azul claro, flores y el oso de anteojos. Fila de abajo, de izquierda a
   derecha: muro de concreto (32 m), mural azul y morado del rostro amarillo (64 m), tucán y colibrí (16 m), valla (16 m) */
function lienzoMurales() {
  return tex(4096, 512, (c, w, h) => { const R = rnd(1907), E = 32, H2 = 256, el = (x, y, a, b, r, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 6.2832); c.fill(); }, pol = (P, col) => { c.fillStyle = col; c.beginPath(); P.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
    const petalos = (x, y, r, n, cols) => { for (let q = 0; q < cols.length; q++) { const rr = r * (1 - q * .28); for (let k = 0; k < n; k++) { const a = k / n * 6.2832 + q * .4; pol([[x, y], [x + Math.cos(a - .24) * rr * .7, y + Math.sin(a - .24) * rr * .7], [x + Math.cos(a) * rr, y + Math.sin(a) * rr], [x + Math.cos(a + .24) * rr * .7, y + Math.sin(a + .24) * rr * .7]], cols[q]); } } el(x, y, r * .16, r * .16, 0, '#f3c53c'); };
    { const g = c.createLinearGradient(0, 0, 0, H2); g.addColorStop(0, '#a9c6da'); g.addColorStop(1, '#bfd5e2'); c.fillStyle = g; c.fillRect(0, 0, w, H2); for (let k = 0; k < 260; k++) el(R() * w, R() * 150, 20 + R() * 70, 6 + R() * 14, 0, 'rgba(235,243,248,.18)'); }
    c.save(); c.beginPath(); c.rect(0, 0, w, H2); c.clip();
    /* lomas de colores al pie y hojas */
    for (let x = -40; x < w; x += 70 + R() * 70) { const cc = ['#d9742c', '#efb23a', '#3f7f4c', '#2c6a6e', '#8a3b6e', '#c8452f', '#5a9a50'][(R() * 7) | 0]; el(x, H2 + 14, 70 + R() * 60, 40 + R() * 46, 0, cc); }
    for (let k = 0; k < 150; k++) { const x = R() * w, y = H2 - R() * 70, a = -1.57 + (R() - .5) * 1.8, l = 24 + R() * 40; pol([[x, y], [x + Math.cos(a - .3) * l * .55, y + Math.sin(a - .3) * l * .55], [x + Math.cos(a) * l, y + Math.sin(a) * l], [x + Math.cos(a + .3) * l * .55, y + Math.sin(a + .3) * l * .55]], ['#2f6b3c', '#4f9148', '#1f5160', '#7fb04a'][(R() * 4) | 0]); }
    for (let x = 60; x < w; x += 70 + R() * 60) { if (x > 1700 && x < 2180) continue; const q = (R() * 5) | 0; petalos(x, H2 - 48 - R() * 90, 40 + R() * 42, 8 + ((R() * 4) | 0), [['#c23a2e', '#e4663a', '#f0a13c'], ['#e9eef2', '#c3d2dd', '#8fa8ba'], ['#7b3f8e', '#a865b4', '#d8a6d6'], ['#d4467a', '#ec86a6', '#f7c6d2'], ['#e8a12e', '#f3c74f', '#fbe59a']][q]); }
    /* el oso de anteojos, de frente, entre hojas */
    { const x = 1940, y = 150; el(x, y + 96, 150, 84, 0, '#1d1a1c'); el(x - 62, y - 70, 24, 24, 0, '#1d1a1c'); el(x + 62, y - 70, 24, 24, 0, '#1d1a1c'); el(x - 62, y - 68, 12, 12, 0, '#5b443a'); el(x + 62, y - 68, 12, 12, 0, '#5b443a'); el(x, y - 8, 84, 80, 0, '#231f21'); for (const s of [-1, 1]) { c.strokeStyle = '#e5cf9b'; c.lineWidth = 11; c.beginPath(); c.arc(x + s * 34, y - 20, 24, 0, 6.2832); c.stroke(); el(x + s * 34, y - 18, 9, 10, 0, '#0d0b0c'); el(x + s * 31, y - 22, 3, 3, 0, '#fff'); } el(x, y + 30, 38, 30, 0, '#d8bd86'); el(x, y + 16, 16, 11, 0, '#0d0b0c'); c.strokeStyle = '#4a3527'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y + 26); c.lineTo(x, y + 40); c.stroke(); petalos(x - 160, y + 50, 60, 10, ['#d4467a', '#ec86a6', '#f7c6d2']); petalos(x + 165, y + 44, 64, 9, ['#e8a12e', '#f3c74f', '#fbe59a']); }
    for (let x = 0; x < w; x += E * 6) { c.fillStyle = 'rgba(50,70,84,.32)'; c.fillRect(x, 0, 3, H2); } for (const y of [86, 172]) { c.fillStyle = 'rgba(50,70,84,.16)'; c.fillRect(0, y, w, 2); }
    for (let k = 0; k < 130; k++) { const x = R() * w, l = 30 + R() * 150; const g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(40,44,44,.3)'); g.addColorStop(1, 'rgba(40,44,44,0)'); c.fillStyle = g; c.fillRect(x, 0, 4 + R() * 12, l); }
    c.restore(); c.save(); c.translate(0, H2);
    /* concreto con franja de helechos en la coronación */
    c.fillStyle = '#a5a39b'; c.fillRect(0, 0, 1024, 256); for (let k = 0; k < 1500; k++) { c.fillStyle = R() < .5 ? 'rgba(60,58,50,.06)' : 'rgba(235,232,222,.07)'; c.fillRect(R() * 1010, R() * 250, 4 + R() * 26, 1 + R() * 5); } for (let x = 0; x < 1024; x += 128) { c.fillStyle = 'rgba(50,48,42,.4)'; c.fillRect(x, 0, 3, 256); } for (const y of [85, 170]) { c.fillStyle = 'rgba(50,48,42,.25)'; c.fillRect(0, y, 1024, 2); }
    for (let k = 0; k < 90; k++) { const x = R() * 1010, l = 40 + R() * 190, g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(50,48,42,.32)'); g.addColorStop(1, 'rgba(50,48,42,0)'); c.fillStyle = g; c.fillRect(x, 0, 3 + R() * 12, l); }
    for (let k = 0; k < 900; k++) { const x = R() * 1024, y = Math.pow(R(), 2) * 74; pol([[x, y - 8], [x + 5, y + 6], [x + (R() - .5) * 14, y + 18 + R() * 16], [x - 5, y + 6]], ['#38602f', '#527a3a', '#2b4c28', '#6b8d48'][(R() * 4) | 0]); }
    /* azul y morado con el rostro amarillo */
    { c.save(); c.beginPath(); c.rect(1024, 0, 2048, 256); c.clip(); const g = c.createLinearGradient(1024, 0, 3072, 0); g.addColorStop(0, '#2b4d9c'); g.addColorStop(.35, '#5a3f9e'); g.addColorStop(.6, '#8a4bb0'); g.addColorStop(1, '#2f6fb4'); c.fillStyle = g; c.fillRect(1024, 0, 2048, 256);
      for (let k = 0; k < 46; k++) { c.strokeStyle = ['#7fb2e6', '#c18be0', '#24357a', '#e06aa8', '#4fc3c9'][(R() * 5) | 0]; c.lineWidth = 6 + R() * 16; const x = 1024 + R() * 2048, y = R() * 256; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 80 + R() * 80, y - 120 + R() * 60, x + 150, y + 120, x + 240 + R() * 120, y + (R() - .5) * 140); c.stroke(); }
      const x = 2050, y = 134; for (let k = 0; k < 22; k++) { const a = -2.9 + k * .27; c.strokeStyle = k % 2 ? '#24357a' : '#7a3aa0'; c.lineWidth = 15; c.beginPath(); c.moveTo(x + Math.cos(a) * 78, y + Math.sin(a) * 86); c.quadraticCurveTo(x + Math.cos(a) * 170, y + Math.sin(a) * 120 - 40, x + Math.cos(a) * 260, y + Math.sin(a) * 150); c.stroke(); }
      el(x, y, 88, 106, 0, '#e7b92f'); el(x + 26, y + 6, 56, 92, 0, '#d59a22'); for (const s of [-1, 1]) { el(x + s * 34, y - 14, 20, 10, 0, '#fff7da'); el(x + s * 34, y - 14, 8, 9, 0, '#27305f'); c.strokeStyle = '#6b3b1a'; c.lineWidth = 6; c.beginPath(); c.arc(x + s * 34, y - 20, 24, -2.6, -.5); c.stroke(); } pol([[x - 4, y - 8], [x + 14, y + 36], [x - 12, y + 36]], '#b87a1c'); el(x, y + 62, 26, 9, 0, '#a8322c'); c.restore(); }
    /* tucán y colibrí sobre muro ocre */
    { c.save(); c.beginPath(); c.rect(3072, 0, 512, 256); c.clip(); c.fillStyle = '#b8935c'; c.fillRect(3072, 0, 512, 256); for (let k = 0; k < 60; k++) { const x = 3072 + R() * 512, y = 120 + R() * 136, a = R() * 6.28, l = 40 + R() * 44; pol([[x, y], [x + Math.cos(a - .35) * l * .6, y + Math.sin(a - .35) * l * .6], [x + Math.cos(a) * l, y + Math.sin(a) * l], [x + Math.cos(a + .35) * l * .6, y + Math.sin(a + .35) * l * .6]], ['#2c6a4a', '#3f8f5a', '#1f4f6e', '#c2457a', '#e0803a'][(R() * 5) | 0]); }
      const x = 3200, y = 116; el(x, y + 30, 50, 74, .3, '#17181d'); el(x + 18, y - 34, 36, 34, 0, '#17181d'); el(x + 26, y - 6, 24, 30, 0, '#f1c33a'); pol([[x + 40, y - 56], [x + 128, y - 44], [x + 142, y - 14], [x + 46, y - 18]], '#ea7b28'); pol([[x + 112, y - 47], [x + 128, y - 44], [x + 142, y - 14], [x + 120, y - 26]], '#1d1a1c'); el(x + 26, y - 40, 10, 10, 0, '#4aa3d8'); el(x + 26, y - 40, 5, 5, 0, '#0c0c0e');
      const u = 3440, v = 96; pol([[u, v], [u - 40, v - 76], [u + 34, v - 30]], '#2f7fc4'); pol([[u + 10, v], [u + 74, v - 78], [u + 48, v - 6]], '#46a7c9'); el(u + 10, v + 14, 46, 20, .5, '#2b9c6e'); el(u - 34, v - 8, 18, 16, 0, '#8a3f9e'); c.strokeStyle = '#1d1a1c'; c.lineWidth = 5; c.beginPath(); c.moveTo(u - 48, v - 10); c.lineTo(u - 104, v - 26); c.stroke(); pol([[u + 44, v + 26], [u + 104, v + 66], [u + 84, v + 84], [u + 34, v + 44]], '#2c5fa8'); petalos(3352, 60, 34, 9, ['#c23a2e', '#e4663a', '#f0a13c']); c.restore(); }
    /* valla del parqueadero: solo lo que se alcanza a leer */
    { const g = c.createLinearGradient(3584, 0, 4096, 256); g.addColorStop(0, '#1c7f6b'); g.addColorStop(1, '#2fa3a0'); c.fillStyle = g; c.fillRect(3584, 0, 512, 256); pol([[3584, 256], [3584, 170], [3860, 256]], '#e8f2ee'); c.fillStyle = '#fff'; c.font = '900 92px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('24', 3840, 84); c.font = '900 72px Arial, sans-serif'; c.fillText('HORAS', 3840, 168); }
    c.restore(); }); }
function lienzoMalla() {   /* 5 m de malla eslabonada (2,5 m) con su concertina encima (0,7 m) */
  const t = tex(512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); const y0 = h * .22; c.strokeStyle = 'rgba(150,156,158,.95)'; c.lineWidth = 1.5; for (let x = -h; x < w + h; x += 13) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x + h - y0, h); c.stroke(); c.beginPath(); c.moveTo(x + h - y0, y0); c.lineTo(x, h); c.stroke(); } c.lineWidth = 4; for (const y of [y0 + 2, h - 3]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.lineWidth = 2.2; c.strokeStyle = 'rgba(178,184,186,1)'; for (let x = 0; x < w; x += 17) { c.beginPath(); c.ellipse(x, y0 * .5, 19, y0 * .46, .12, 0, 6.2832); c.stroke(); } });
  t.wrapS = THREE.RepeatWrapping; return t; }
function lienzoVerde() {   /* muro verde: manto de enredadera y pasto, 8 × 8 m */
  const t = tex(512, 512, (c, w, h) => { const R = rnd(505); c.fillStyle = '#2e4326'; c.fillRect(0, 0, w, h); for (let k = 0; k < 5200; k++) { const x = R() * w, y = R() * h, l = 8 + R() * 22, a = 1.2 + R() * .8; c.strokeStyle = ['#3c5a2c', '#56753a', '#6f8a46', '#8c9a58', '#2a3f22', '#a59a64'][(R() * 6) | 0]; c.lineWidth = 1.5 + R() * 3; for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); c.stroke(); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

/* ───────── obra ───────── */
const CON = C(0xa6a39a), CON2 = C(0x8f8c84), AMA = C(0xe2a21c), BLA = C(0xe9e9e4), ROJ = C(0xb5352c), AZU = C(0x2f5fa8), NEG = C(0x202224), ACE = C(0x4a4e52), GAL = C(0x9a9fa2), OSC = C(0x74736e), VER = C(0x2f4d28);
export function buildEntradaAero() {
  if (!ENT.listo) return;
  const root = new THREE.Group(); root.name = 'entrada-aeropuerto'; const [Bf, tz] = terreno(root); ENT.tri = tz;
  const mVia = new THREE.MeshStandardMaterial({ map: lienzoVias(), roughness: .93, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), mCol = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 }), mMur = new THREE.MeshStandardMaterial({ map: lienzoMurales(), roughness: .9, metalness: 0, vertexColors: true }); mMur.map.wrapS = THREE.RepeatWrapping;
  const mMalla = new THREE.MeshStandardMaterial({ map: lienzoMalla(), alphaTest: .35, side: THREE.DoubleSide, roughness: .6, metalness: .3 }), mVerde = new THREE.MeshStandardMaterial({ map: lienzoVerde(), roughness: 1, metalness: 0, vertexColors: true }), mPin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 });
  const TR = 760, bufs = new Map(), bu = (m, x) => { const q = Math.floor((x + 3680) / TR); let e = bufs.get(m); if (!e) bufs.set(m, e = new Map()); return e.get(q) || e.set(q, new Buf()).get(q); };
  /* ── útiles ── */
  const tubo = (a, b, r, n, col, r2) => { const B = bu(mCol, a[0]), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, w = [dx / l, dy / l, dz / l], u = Math.abs(w[2]) > .9 ? [1, 0, 0] : [-w[1], w[0], 0], lu = Math.hypot(...(() => { const d = u[0] * w[0] + u[1] * w[1] + u[2] * w[2]; for (let k = 0; k < 3; k++) u[k] -= d * w[k]; return u; })()) || 1; for (let k = 0; k < 3; k++) u[k] /= lu; const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], q = (p, R, t) => { const c = Math.cos(t) * R, s = Math.sin(t) * R; return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s]; }, R2 = r2 === undefined ? r : r2; for (let k = 0; k < n; k++) { const t0 = (k + .5) / n * 6.2832, t1 = (k + 1.5) / n * 6.2832; B.quad(q(a, r, t0), q(a, r, t1), q(b, R2, t1), q(b, R2, t0), null, col); } };
  const bloque = (p, d, l, a, z0, z1, col) => bu(mCol, p[0]).wall([p[0] - d[0] * l / 2, p[1] - d[1] * l / 2], [p[0] + d[0] * l / 2, p[1] + d[1] * l / 2], z1, z1, z0, z0, a, 2, col);
  const muro = (a, b, za, zb, ba, bb, th, col) => bu(mCol, a[0]).wall(a, b, za, zb, ba, bb, th, 2, col);
  const paso = (v, s0, s1, p, f) => { const n = Math.max(1, Math.round((s1 - s0) / p)); for (let k = 0; k < n; k++) f(lerp(s0, s1, k / n), lerp(s0, s1, (k + 1) / n), k); };
  /* cada lado de una calzada en un punto: ¿está libre o se funde con otra? */
  const libre = (v, s, o, m) => { const p = en(v, s, o); return !pisa(p[0], p[1], p[2], v, m || -.15); };
  /* ── firmes ── */
  for (const f of FR) { const v = f.v, B0 = f.col * 256, u0 = (B0 + 5) / LW, u1 = (B0 + 251) / LW; const n = Math.max(1, Math.round((f.s1 - f.s0) / 5)); let a = null;
    for (let k = 0; k <= n; k++) { const s = lerp(f.s0, f.s1, k / n), l = en(v, s, f.o0, f.dz), r = en(v, s, f.o1, f.dz), b = { l, r, s, om: en(v, s, (f.o0 + f.o1) / 2) };
      if (a) { const mx = (a.om[0] + b.om[0]) / 2, my = (a.om[1] + b.om[1]) / 2, mz = (a.om[2] + b.om[2]) / 2; if (!(f.cor && !f.boca && pisa(mx, my, mz, v, .3))) { bu(mVia, a.l[0]).quad(a.l, a.r, b.r, b.l, [u0, a.s / 12, u1, a.s / 12, u1, b.s / 12, u0, b.s / 12]);
        /* el canto que da al otro lado, hasta el suelo */
        if (f.cor && !f.boca) { const c = f.o1 > 0 ? [a.r, b.r] : [b.l, a.l], za = Math.min(c[0][2] - .3, sueloMat(c[0][0], c[0][1])) - .3, zb = Math.min(c[1][2] - .3, sueloMat(c[1][0], c[1][1])) - .3; if (!vuela(v, c[0][0], c[0][1])) bu(mCol, a.l[0]).quad([c[0][0], c[0][1], za], [c[1][0], c[1][1], zb], c[1], c[0], null, CON2); } } }
      a = b; } }
  /* ── sardineles y faldones ── */
  const sardinel = (v, s0, s1, lado, col, h, base) => paso(v, s0, s1, 5, (sa, sb) => { const o = lado * (v.hw + .1), sm = (sa + sb) / 2; if (!libre(v, sm, lado * (v.hw + .15), .1)) return; const a = en(v, sa, o), b = en(v, sb, o); if (vuela(v, a[0], a[1]) || vuela(v, b[0], b[1])) return; const ga = base ? -.1 : Math.min(-.35, sueloMat(a[0], a[1]) - a[2] - .3), gb = base ? -.1 : Math.min(-.35, sueloMat(b[0], b[1]) - b[2] - .3); if (ga < -.7 || gb < -.7) muro(a, b, a[2] - .3, b[2] - .3, a[2] + ga, b[2] + gb, .2, CON); muro(a, b, a[2] + (h || .16), b[2] + (h || .16), a[2] + Math.max(ga, -.4), b[2] + Math.max(gb, -.4), .2, col); });
  const eX = n => sX(entra, n), tX = n => sX(sale, n, true), cX = n => sX(centro, n);
  /* por tramos, saltando los pompeyanos y las bocas */
  const conSaltos = (v, s0, s1, lado, col, saltos) => paso(v, s0, s1, 5, (a, b) => { const x = en(v, (a + b) / 2, 0)[0]; if (saltos(x)) sardinel(v, a, b, lado, col); });
  const giro = x => !GIRO.some(g => Math.abs(g - x) < 6);
  conSaltos(entra, 0, eX(-1060), 1, CON, () => true); conSaltos(entra, eX(-1060), entra.L, 1, CON, x => !(x < -1248 && x > -1292)); conSaltos(entra, eX(-905), eX(-1060), -1, AMA, () => true); conSaltos(entra, eX(-1060), entra.L, -1, CON, giro);
  conSaltos(sale, 0, sX(sale, -1045), -1, CON, giro); conSaltos(sale, 0, sX(sale, -1045), 1, CON, () => true); sardinel(sale, sX(sale, -1045), sale.L, -1, AMA); sardinel(sale, sX(sale, -1045), sale.L, 1, CON);
  for (const v of [V.vuelve, V.cruza]) for (const l of [-1, 1]) sardinel(v, 0, v.L, l, AMA); for (const l of [-1, 1]) { sardinel(puenteE, 0, puenteE.L, l, AMA); sardinel(puenteO, 0, puenteO.L, l, AMA); sardinel(V.fusion, 0, V.fusion.L, l, AMA); sardinel(mateoS, 0, mateoS.L, l, CON); sardinel(centro, 0, centro.L, l, CON); }
  sardinel(baja, 0, sX(baja, -850), 1, AMA); sardinel(baja, sX(baja, -1136), baja.L, 1, CON); sardinel(baja, sX(baja, -1136), baja.L, -1, CON); sardinel(baja, 0, sX(baja, -850), -1, CON);
  sardinel(glo, 0, glo.L, -1, CON);   /* la isla: el eje va en sentido antihorario y su izquierda es el centro */
  paso(glo, 0, glo.L, 4, (a, b) => { const p = en(glo, (a + b) / 2, 5.2), g = sueloMat(p[0], p[1]); if (p[0] > -2146 && libre(glo, (a + b) / 2, 5, .4) && Math.abs(g - p[2]) < .8) sardinel(glo, a, b, 1, CON, .16); });

  /* ── barandas amarillas: dos tubos sobre platinas curvas ── */
  const baranda = (P, h, sinPoste) => { for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const z of [h * .55, h]) tubo([a[0], a[1], a[2] + z], [b[0], b[1], b[2] + z], .06, 5, AMA); if (sinPoste) continue; const n = Math.max(1, Math.round(l / 2.2)), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let q = 0; q < n; q++) { const t = (q + .5) / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), z = lerp(a[2], b[2], t); muro([x - d[1] * .14, y + d[0] * .14], [x + d[1] * .14, y - d[0] * .14], z + h - .02, z + h - .16, z, z, .09, AMA); } } };
  const linea = (v, s0, s1, o, dz, p) => { const n = Math.max(1, Math.round((s1 - s0) / (p || 5))), L = []; for (let k = 0; k <= n; k++) L.push(en(v, lerp(s0, s1, k / n), o, dz)); return L; };
  /* muro de contención entre las dos calzadas de la subida, con la baranda encima */
  paso(sale, tX(-1392), sX(sale, -1040), 5, (sa, sb) => { const a = en(sale, sa, -4.35), b = en(sale, sb, -4.35), x = (a[0] + b[0]) / 2; const q = junto(entra, a[0], a[1]), r = junto(entra, b[0], b[1]); if (Math.max(a[2] - q.z, b[2] - r.z) < .25 && x < -1100) return; const mp = POMPA.some(p => p[1] & 2 && Math.abs(p[0] - x) < 4.2); muro(a, b, a[2] + .32, b[2] + .32, Math.min(q.z, sueloMat(a[0], a[1])) - .5, Math.min(r.z, sueloMat(b[0], b[1])) - .5, .36, CON); if (!mp) baranda([[a[0], a[1], a[2] + .32], [b[0], b[1], b[2] + .32]], .78); });
  /* baranda del costado del barrio, por fuera del andén */
  for (const [x0, x1, o] of [[-905, -1157, 6.85], [-1167, -1246, 8.35]]) paso(entra, eX(x0), eX(x1), 5, (sa, sb) => { const a = en(entra, sa, o, .15), b = en(entra, sb, o, .15); if (pisa(a[0], a[1], a[2], entra, .4)) return; muro(a, b, a[2] + .22, b[2] + .22, Math.min(a[2], sueloMat(a[0], a[1])) - .5, Math.min(b[2], sueloMat(b[0], b[1])) - .5, .3, CON); baranda([[a[0], a[1], a[2] + .22], [b[0], b[1], b[2] + .22]], .78); });
  baranda(linea(centro, cX(-1124), cX(P30[0]), 8.25, .15), .95);
  /* ── malla con concertina y muro verde de la cabecera 26 ── */
  { const s0 = tX(-1396), s1 = sX(sale, -1058, true); const pega = s => { const x = en(sale, s, 0)[0]; return s < sX(sale, -1040) ? smooth(-1152, -1138, x) * (1 - smooth(-1084, -1066, x)) : 0; };   /* junto a la explanada de la pista el talud llega casi al andén */
    paso(sale, s0, s1, 5, (sa, sb) => { const a = en(sale, sa, 7.4 - 1.3 * pega(sa)), b = en(sale, sb, 7.4 - 1.3 * pega(sb)), ga = sueloMat(a[0], a[1]), gb = sueloMat(b[0], b[1]); if (pisa(a[0], a[1], a[2], sale, 1)) return; bu(mMalla, a[0]).quad([a[0], a[1], ga], [b[0], b[1], gb], [b[0], b[1], gb + 3.2], [a[0], a[1], ga + 3.2], [0, 0, 1, 0, 1, 1, 0, 1]); tubo([a[0], a[1], ga - .3], [a[0], a[1], ga + 2.5], .05, 5, GAL); tubo([a[0], a[1], ga + 2.5], [a[0] - a[4] * .3, a[1] + a[3] * .3, ga + 3.05], .04, 4, GAL); });
    let pr = null; const n = Math.round((s1 - s0) / 4); for (let k = 0; k <= n; k++) { const s = lerp(s0, s1, k / n), a = en(sale, s, 8.4 - 2 * pega(s)), t = en(sale, s, 10.4 - 1.6 * pega(s)), g0 = sueloMat(a[0], a[1]), zt = Math.max(...[10, 12, 14.5, 17, 20, 24].map(o => { const q = en(sale, s, o); return pisa(q[0], q[1], q[2], sale, 1) ? -1e9 : sueloMat(q[0], q[1]); })), q = { a, t, g0: g0 - .4, zt: zt + .3 + hash2(k, 3) * .4, s, ok: zt - g0 > 2.4 }; if (pr && pr.ok && q.ok) { const B = bu(mVerde, a[0]), w = [.95, .95, .95]; B.quad([q.a[0], q.a[1], q.g0], [pr.a[0], pr.a[1], pr.g0], [pr.t[0], pr.t[1], pr.zt], [q.t[0], q.t[1], q.zt], [s / 8, q.g0 / 8, pr.s / 8, pr.g0 / 8, pr.s / 8, pr.zt / 8, s / 8, q.zt / 8], w); const c0 = en(sale, pr.s, 17.5), c1 = en(sale, s, 17.5); B.quad([q.t[0], q.t[1], q.zt], [pr.t[0], pr.t[1], pr.zt], [c0[0], c0[1], Math.max(sueloMat(c0[0], c0[1]), pr.zt - .3) - .1], [c1[0], c1[1], Math.max(sueloMat(c1[0], c1[1]), q.zt - .3) - .1], [s / 8, 0, pr.s / 8, 0, pr.s / 8, .5, s / 8, .5], w); } pr = q; } }

  /* ── el paso deprimido: muros con murales, jardinera, bordillo del carril lateral y coronación con baranda ── */
  { const pieza = (x0, x1, y0, y1, norte) => { const zn0 = (norte ? finaEn(x0, y0 + 1.2) : finaEn(x0, y0 - 1.2)) + .25, zn1 = (norte ? finaEn(x1, y1 + 1.2) : finaEn(x1, y1 - 1.2)) + .25, f0 = hondo(x0) - .4, f1 = hondo(x1) - .4; return [zn0, zn1, f0, f1]; };
    let u = 0; for (let x = FX1; x > FX0 + .1; x -= 4) { const xb = Math.max(FX0, x - 4), ya = fN(x), yb = fN(xb), [za, zb, fa, fb] = pieza(x, xb, ya, yb, true), l = Math.hypot(xb - x, yb - ya), u0 = u / 128, u1 = (u + l) / 128; u += l; const v = (z, f) => .5 + clamp((z - f - .4) / 6.4, 0, 1) * .5;
      bu(mMur, x).quad([xb, yb, fb], [x, ya, fa], [x, ya, za], [xb, yb, zb], [1 - u1, .5, 1 - u0, .5, 1 - u0, v(za, fa), 1 - u1, v(zb, fb)]); const bajoP = [puenteE, puenteO].some(p => junto(p, (x + xb) / 2, (ya + yb) / 2).d < p.hw + 1.6); if (!bajoP) muro([x, ya + .16], [xb, yb + .16], za + .28, zb + .28, za - .5, zb - .5, .4, CON); if (za - fa > 1.6 && !bajoP) baranda([[x, ya + .16, za + .28], [xb, yb + .16, zb + .28]], .8);
      if (za - fa > 1.2 && x < -880) { muro([x, ya - 1.5], [xb, yb - 1.5], fa + .85, fb + .85, fa, fb, .16, CON); bu(mVerde, x).quad([x, ya - 1.45, fa + .8], [x, ya, fa + 1.05], [xb, yb, fb + 1.05], [xb, yb - 1.45, fb + .8], [0, 0, .2, 0, .2, .5, 0, .5]); } }
    u = 0; for (let x = FX1; x > FX0 + .1; x -= 4) { const xb = Math.max(FX0, x - 4), xm = (x + xb) / 2, ya = fS(x), yb = fS(xb), [za, zb, fa, fb] = pieza(x, xb, ya, yb, false), l = Math.hypot(xb - x, yb - ya); u += l; if (RAMAL(xm) || xm < -1078) continue;
      const cara = xm < -890 && xm > -954, m = cara ? [.25 + (-890 - x) / 128, .25 + (-890 - xb) / 128] : [((u - l) % 32) / 128 * .98, Math.min(.25, (((u - l) % 32) + l) / 128 * .98)], v = (z, f) => clamp((z - f - .4) / 6.2, 0, 1) * .5, inv = z => cara ? z : z;
      const top = z => cara ? .495 : .495; bu(mMur, x).quad([x, ya, fa], [xb, yb, fb], [xb, yb, zb], [x, ya, za], [m[0], inv(top() - v(za, fa)), m[1], inv(top() - v(zb, fb)), m[1], top(), m[0], top()]); const bajoP = [puenteE, puenteO].some(p => junto(p, xm, (ya + yb) / 2).d < p.hw + 1.6); if (!bajoP) muro([x, ya - .16], [xb, yb - .16], za + .28, zb + .28, za - .5, zb - .5, .4, CON); if (za - fa > 1.6 && !bajoP) baranda([[x, ya - .16, za + .28], [xb, yb - .16, zb + .28]], .8); }
    /* bordillo entre los dos carriles de la avenida y el lateral, amarillo y blanco */
    paso(lateral, 22, lateral.L - 8, 1.6, (a, b, k) => { const p = en(lateral, a, 2.12), q = en(lateral, b, 2.12); muro(p, q, p[2] + .22, q[2] + .22, p[2] - .2, q[2] - .2, .34, k % 3 === 2 ? BLA : AMA); });
    /* barrera de concreto entre la entrada y la avenida que empieza a bajar */
    paso(entra, eX(-778), eX(-900), 4, (a, b) => { const p = en(entra, a, -4.45), q = en(entra, b, -4.45); if (pisa(p[0], p[1], p[2], entra, .2)) return; const B = bu(mCol, p[0]), P = (k, o, z) => { const w = k ? q : p; return [w[0] + w[4] * o, w[1] - w[3] * o, w[2] + z]; }; for (const s of [-1, 1]) { const F4 = [[.3, -.2], [.3, .12], [.14, .34], [.08, .85]]; for (let i = 0; i < 3; i++) { const A = [P(0, s * F4[i][0], F4[i][1]), P(1, s * F4[i][0], F4[i][1]), P(1, s * F4[i + 1][0], F4[i + 1][1]), P(0, s * F4[i + 1][0], F4[i + 1][1])]; if (s < 0) A.reverse(); B.quad(A[0], A[1], A[2], A[3], null, CON); } } B.quad(P(0, .08, .85), P(1, .08, .85), P(1, -.08, .85), P(0, -.08, .85), null, CON); }); }

  /* ── tableros: los dos puentes de retorno y la 30 de Agosto sobre la avenida San Mateo ── */
  const tablero = (v, s0, s1, o0, o1, h, bar) => { const B = x => bu(mCol, x), n = Math.max(1, Math.round((s1 - s0) / 3)); let a = null; for (let k = 0; k <= n; k++) { const s = lerp(s0, s1, k / n), L = en(v, s, o0, -.04), R = en(v, s, o1, -.04), b = { L, R }; if (a) { const dn = p => [p[0], p[1], p[2] - h]; B(L[0]).quad(dn(a.L), dn(b.L), dn(b.R), dn(a.R), null, OSC); B(L[0]).quad(a.L, a.R, b.R, b.L, null, CON); for (const [p, q] of [[a.R, b.R], [b.L, a.L]]) { B(L[0]).quad(dn(p), dn(q), [q[0], q[1], q[2] + .3], [p[0], p[1], p[2] + .3], null, CON); }
      for (const [o, sg] of [[o0, 1], [o1, -1]]) { const p = en(v, lerp(s0, s1, (k - 1) / n), o + sg * .16), q = en(v, s, o + sg * .16); if (pisa((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2], v, .3)) continue; muro(p, q, p[2] + .3, q[2] + .3, p[2] - .1, q[2] - .1, .32, CON); if (bar) baranda([[p[0], p[1], p[2] + .3], [q[0], q[1], q[2] + .3]], .82); } } a = b; } };
  const cruce = v => { let a = 1e9, b = -1e9; for (let s = 0; s < v.L; s += .5) { const p = en(v, s, 0); if (enFoso(p[0], p[1])) { a = Math.min(a, s); b = Math.max(b, s); } } return [a - 2.5, b + 2.5]; };
  { const a = cruce(puenteE), b = cruce(puenteO); tablero(puenteE, a[0], a[1], -4.35, 4.35, 1.15, true); tablero(puenteO, b[0], b[1], -5.65, 5.65, 1.15, true); ENT.cruces = [a, b];
    const s0 = cX(P30[0]) - 1, s1 = cX(P30[1]) + 1; tablero(centro, s0, s1, -4.3, 8.4, 1.1, true); for (const s of [s0, s1]) { const p = en(centro, s, -4.2), q = en(centro, s, 8.3); muro(p, q, p[2] - .3, q[2] - .3, Math.min(p[2], sueloMat(p[0], p[1])) - 5.5, Math.min(q[2], sueloMat(q[0], q[1])) - 5.5, .5, CON2); } }

  /* ── pasarela peatonal de celosía sobre el paso deprimido ── */
  { const zN = sueloMat(-1004, 3657) + .1, Q = [[-1003, 3656.5, zN], [-1018, 3642, 1345.6], [-1022, 3636, 1345.8], [-1021.5, 3620, 1345.8], [-1021, 3604, 1345.6], [-1031, 3590, 1344.4], [-1046, 3576, 1342.9], [-1060, 3564, 0]]; Q[7][2] = sueloMat(Q[7][0], Q[7][1]) + .1; Q[0][2] = Math.max(zN, sueloMat(Q[0][0], Q[0][1]) + .1);
    for (let k = 0; k < Q.length - 1; k++) { const a = Q[k], b = Q[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = [-d[1], d[0]], pt = (t, o, z) => [lerp(a[0], b[0], t) + N[0] * o, lerp(a[1], b[1], t) + N[1] * o, lerp(a[2], b[2], t) + z], B = bu(mCol, a[0]), cel = k < 5 && k > 0 || k === 0;
      B.quad(pt(0, -1.1, 0), pt(1, -1.1, 0), pt(1, 1.1, 0), pt(0, 1.1, 0), null, CON); B.quad(pt(0, 1.1, -.18), pt(1, 1.1, -.18), pt(1, -1.1, -.18), pt(0, -1.1, -.18), null, ACE);
      const alto = cel ? 1.25 : 1.05, m = Math.max(1, Math.round(l / 2.4)), zb = cel ? -.55 : -.1; for (const o of [-1.15, 1.15]) { tubo(pt(0, o, alto), pt(1, o, alto), .07, 4, ACE); tubo(pt(0, o, zb), pt(1, o, zb), .09, 4, ACE); tubo(pt(0, o, .55), pt(1, o, .55), .035, 4, ACE); for (let q = 0; q <= m; q++) { tubo(pt(q / m, o, zb), pt(q / m, o, alto), .05, 4, ACE); if (cel && q < m) tubo(pt((q + (q % 2)) / m, o, zb), pt((q + 1 - (q % 2)) / m, o, alto), .045, 4, ACE); } } }
    /* pila en Y y soportes de la rampa */
    const p = [-1021.6, 3618.2], g = sueloMat(p[0], p[1]); bloque(p, [1, 0], 1.3, 1, g - .4, 1342.8, CON); { const B = bu(mCol, p[0]), q = (x, y, z) => [p[0] + x, p[1] + y, z]; B.quad(q(-.65, -.5, 1342.8), q(.65, -.5, 1342.8), q(1.5, -.5, 1345.2), q(-1.5, -.5, 1345.2), null, CON); B.quad(q(.65, .5, 1342.8), q(-.65, .5, 1342.8), q(-1.5, .5, 1345.2), q(1.5, .5, 1345.2), null, CON); B.quad(q(.65, -.5, 1342.8), q(.65, .5, 1342.8), q(1.5, .5, 1345.2), q(1.5, -.5, 1345.2), null, CON); B.quad(q(-.65, .5, 1342.8), q(-.65, -.5, 1342.8), q(-1.5, -.5, 1345.2), q(-1.5, .5, 1345.2), null, CON); }
    for (const k of [1, 4, 5, 6]) { const q = Q[k], g2 = sueloMat(q[0], q[1]); if (q[2] - g2 > 1.2) tubo([q[0], q[1], g2 - .3], [q[0], q[1], q[2] - .5], .28, 8, CON); } }

  /* ── luces de aproximación del 26: celosía roja sobre dos pilas en abanico ── */
  const LR = new Luces(3, 4.5), LF = new Luces(4.4, 3);
  { const A = [-956.2, 3746.5], E2 = [-946.4, 3690], l = Math.hypot(E2[0] - A[0], E2[1] - A[1]), d = [(E2[0] - A[0]) / l, (E2[1] - A[1]) / l], N = [-d[1], d[0]], zt = sueloMat(...so(LP + 40, 0)) + .4, pt = (s, o, z) => [A[0] + d[0] * s + N[0] * o, A[1] + d[1] * s + N[1] * o, z], n = Math.round(l / 1.9);
    for (const o of [-.65, .65]) for (const z of [zt - 1.1, zt]) tubo(pt(0, o, z), pt(l, o, z), .08, 4, ROJ);
    for (let k = 0; k <= n; k++) { const s = l * k / n, s1 = l * (k + 1) / n; for (const o of [-.65, .65]) { tubo(pt(s, o, zt - 1.1), pt(s, o, zt), .05, 4, ROJ); if (k < n) tubo(pt(k % 2 ? s1 : s, o, zt - 1.1), pt(k % 2 ? s : s1, o, zt), .05, 4, ROJ); } for (const z of [zt - 1.1, zt]) tubo(pt(s, -.65, z), pt(s, .65, z), .05, 4, ROJ); if (k < n) tubo(pt(s, -.65, zt), pt(s1, .65, zt), .04, 4, ROJ);
      if (k % 2 === 0) { const p = pt(s, 0, zt); tubo([p[0], p[1], zt], [p[0], p[1], zt + .8], .04, 4, ROJ); bloque([p[0], p[1]], d, .34, .34, zt + .8, zt + 1.1, BLA); LR.pon(p[0], p[1], zt + 1, [1, .95, .8]); } }
    for (const f of [.24, .7]) { const s = l * f, c = pt(s, 0, 0), g = sueloMat(c[0], c[1]), zc = Math.min(zt - 3.6, g + (zt - g) * .45); bloque([c[0], c[1]], d, 2.4, 1.8, g - .4, g + .5, CON); for (let q = 0; q < 4; q++) { const z0 = lerp(g + .4, zc, q / 4), z1 = lerp(g + .4, zc, (q + 1) / 4); for (const o of [-.45, .45]) for (const b of [-.6, .6]) tubo(pt(s + b, o, z0), pt(s + b, o, z1), .19, 6, q % 2 ? BLA : ROJ); }
      for (const b of [-6, -3.6, -1.2, 1.2, 3.6, 6]) for (const o of [-.6, .6]) { const p0 = pt(s + Math.sign(b) * Math.min(.6, Math.abs(b)), o * .75, zc), p1 = pt(clamp(s + b, 0, l), o, zt - 1.1), m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2]; tubo(p0, m, .12, 5, BLA); tubo(m, p1, .12, 5, ROJ); } } }
  /* caseta blanca del retorno */
  { const c = [-985.5, 3667.6], g = sueloMat(c[0], c[1]); bloque(c, [1, 0], 3.4, 2.6, g - .4, g + 2.6, BLA); bloque(c, [1, 0], 4, 3.2, g + 2.6, g + 2.78, CON2); bloque([c[0] + .5, c[1] + .02], [1, 0], 1.2, 2.66, g + 1.1, g + 2.1, NEG); }

  /* ── pompeyanos: franjas azules y blancas a lo largo de la marcha, con rampas amarillas ── */
  const pompeyano = (v, s, t0) => { const h = .13, w = v.hw - .12, B = bu(mPin, en(v, s, 0)[0]), P = (a, o, z) => { const q = en(v, s + a, o); return [q[0], q[1], q[2] + z + .012]; }, N = 13; for (let k = 0; k < N; k++) { const o0 = lerp(-w, w, k / N), o1 = lerp(-w, w, (k + 1) / N); B.quad(P(-2, o0, h), P(-2, o1, h), P(2, o1, h), P(2, o0, h), null, k % 2 ? AZU : BLA); } for (const g of [-1, 1]) { const Q = [P(g * 3.3, -w, .005), P(g * 3.3, w, .005), P(g * 2, w, h), P(g * 2, -w, h)]; if (g > 0) Q.reverse(); B.quad(Q[0], Q[1], Q[2], Q[3], null, AMA); } };
  for (const [x, m] of POMPA) { if (m & 1) pompeyano(entra, eX(x)); if (m & 2) pompeyano(sale, tX(x)); if (x < -1390) { const a = en(entra, eX(x), -4), q = junto(sale, a[0], a[1]), b = en(sale, q.s, -3.9), dx = a[3], dy = a[4]; bu(mPin, x).quad([a[0] - dx * 1.7, a[1] - dy * 1.7, a[2] + .17], [b[0] - dx * 1.7, b[1] - dy * 1.7, b[2] + .17], [b[0] + dx * 1.7, b[1] + dy * 1.7, b[2] + .17], [a[0] + dx * 1.7, a[1] + dy * 1.7, a[2] + .17], null, CON); } }
  /* giros en U del separador: losa a ras */
  for (const x of GIRO) { const a = en(entra, eX(x), -3.7), q = junto(sale, a[0], a[1]), b = en(sale, q.s, -3.6), dx = a[3] * 5.5, dy = a[4] * 5.5; bu(mPin, x).quad([a[0] - dx, a[1] - dy, a[2] + .01], [b[0] - dx, b[1] - dy, b[2] + .01], [b[0] + dx, b[1] + dy, b[2] + .01], [a[0] + dx, a[1] + dy, a[2] + .01], null, C(0x8f8d86)); }
  /* cebra del retorno y achurados blancos de las puntas */
  { const s = eX(-928), B = bu(mPin, -930); for (let k = 0; k < 8; k++) { const o = -3.4 + k * .97, P = (a, q) => { const w = en(entra, s + a, q); return [w[0], w[1], w[2] + .014]; }; B.quad(P(-1.5, o), P(-1.5, o + .5), P(1.5, o + .5), P(1.5, o), null, BLA); } }
  const achura = (T, n) => { const [a, b, c] = T, z = q => { const w = pisa(q[0], q[1], sueloMat(q[0], q[1]) + .3, null, 2); return (w ? junto(w, q[0], q[1]).z : sueloMat(q[0], q[1]) + .3) + .02; }, m = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; for (let k = 1; k < n; k += 1) { const t0 = k / n, t1 = (k + .42) / n, P = [m(a, b, t0), m(a, c, t0), m(a, c, t1), m(a, b, t1)].map(p => [p[0], p[1], z(p)]); const ar = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]); if (ar < 0) P.reverse(); bu(mPin, a[0]).quad(P[0], P[1], P[2], P[3], null, BLA); } };
  achura([[-752, 3655.2], [-778, 3653.2], [-778, 3650.6]], 9);

  /* ── letras macizas PEREIRA de la glorieta: se leen desde el nororiente ── */
  { const a = [-2115.6, 3624.2], b = [-2122.4, 3636], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = [d[1], -d[0]], B = bu(mCol, a[0]), z0 = Math.max(sueloMat(...a), sueloMat(...b), sueloMat((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) + .3, H = 2.05, W = 1.44, paso2 = l / 7, th = .24;
    const P = (u, w, o) => [a[0] + d[0] * u + N[0] * o, a[1] + d[1] * u + N[1] * o, z0 + w], macizo = (Q, u0) => { const F2 = Q.map(q => P(u0 + q[0] * W, q[1] * H, th)), K = Q.map(q => P(u0 + q[0] * W, q[1] * H, -th)), n = Q.length; for (let k = 1; k < n - 1; k++) { B.tri(F2[0], F2[k], F2[k + 1], null, BLA); B.tri(K[0], K[k + 1], K[k], null, BLA); } for (let k = 0; k < n; k++) { const q = (k + 1) % n; B.quad(K[k], K[q], F2[q], F2[k], null, BLA); } };
    const R4 = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], g = .3, LET = { P: [R4(0, 0, g, 1), R4(g, .8, .78, 1), R4(g, .38, .78, .56), [[.78, .38], [1, .5], [1, .88], [.78, 1]].map(q => q)], E: [R4(0, 0, g, 1), R4(g, .8, .98, 1), R4(g, .41, .88, .6), R4(g, 0, .98, .2)], R: [R4(0, 0, g, 1), R4(g, .8, .78, 1), R4(g, .38, .78, .56), [[.78, .38], [1, .5], [1, .88], [.78, 1]], [[.42, .38], [.7, 0], [1.04, 0], [.76, .38]]], I: [R4(.34, 0, .66, 1)], A: [[[-.04, 0], [.27, 0], [.62, 1], [.36, 1]], [[.73, 0], [1.04, 0], [.64, 1], [.38, 1]], R4(.24, .2, .76, .38)] };
    'PEREIRA'.split('').forEach((c, k) => LET[c].forEach(Q => macizo(Q, k * paso2 + .12))); muro([a[0] - d[0] * .5, a[1] - d[1] * .5], [b[0] + d[0] * .5, b[1] + d[1] * .5], z0, z0, z0 - 1, z0 - 1, 1.1, CON); }

  /* ── señales, mural del tucán y valla ── */
  { const s = eX(-1162), p = en(entra, s, 10.2), t = [p[3], p[4]], n = [p[4], -p[3]], g = sueloMat(p[0], p[1]), w = 5.6, zt = p[2] + 4.9, a = [p[0] - t[0] * w, p[1] - t[1] * w], b = [p[0] + t[0] * w, p[1] + t[1] * w], q = (e, o, z) => [e[0] - n[0] * o, e[1] - n[1] * o, z];
    muro(a, b, zt, zt, g - 1, g - 1, .3, C(0xb8935c)); bu(mMur, p[0]).quad(q(b, .17, zt - 5.4), q(a, .17, zt - 5.4), q(a, .17, zt), q(b, .17, zt), [.75, .001, .875, .001, .875, .499, .75, .499]);
    const v = en(sale, tX(-1668), 11), dv = [.8, .6], g2 = sueloMat(v[0], v[1]), va = [v[0] - dv[0] * 3.4, v[1] - dv[1] * 3.4], vb = [v[0] + dv[0] * 3.4, v[1] + dv[1] * 3.4]; for (const e of [va, vb]) tubo([e[0], e[1], g2 - .4], [e[0], e[1], g2 + 5.8], .11, 6, GAL); muro(va, vb, g2 + 5.8, g2 + 5.8, g2 + 2.6, g2 + 2.6, .12, GAL); const o = [dv[1] * .08, -dv[0] * .08];
    bu(mMur, v[0]).quad([va[0] + o[0], va[1] + o[1], g2 + 2.6], [vb[0] + o[0], vb[1] + o[1], g2 + 2.6], [vb[0] + o[0], vb[1] + o[1], g2 + 5.8], [va[0] + o[0], va[1] + o[1], g2 + 5.8], [.876, .002, .999, .002, .999, .498, .876, .498]); bu(mMur, v[0]).quad([vb[0] - o[0], vb[1] - o[1], g2 + 2.6], [va[0] - o[0], va[1] - o[1], g2 + 2.6], [va[0] - o[0], va[1] - o[1], g2 + 5.8], [vb[0] - o[0], vb[1] - o[1], g2 + 5.8], [.876, .002, .999, .002, .999, .498, .876, .498]); }
  /* postes de concreto de la cerca del costado norte, inclinados hacia fuera */
  paso(entra, eX(-1396), eX(-1600), 3.2, (sa, sb) => { const a = en(entra, sa, 10.6), b = en(entra, sb, 10.6), g = sueloMat(a[0], a[1]), h = sueloMat(b[0], b[1]); if (Math.abs(g - a[2]) > 3) return; tubo([a[0], a[1], g - .3], [a[0], a[1], g + 1.7], .07, 4, CON2); tubo([a[0], a[1], g + 1.7], [a[0] + a[4] * .4, a[1] - a[3] * .4, g + 2.1], .06, 4, CON2); for (const z of [.5, 1, 1.5]) tubo([a[0], a[1], g + z], [b[0], b[1], h + z], .012, 3, GAL); });

  /* ── postes blancos: en V por el separador, de un brazo en la subida ── */
  const O = new Obra('casas-entrada-aeropuerto'), charcos = [], poste = (p, g, h, brazos) => { ENT.postes++; for (let k = 0; k < 4; k++) tubo([p[0], p[1], g + k * .3 - (k ? 0 : .3)], [p[0], p[1], g + (k + 1) * .3], .13, 6, k % 2 ? AMA : NEG); const zr = g + h * .62; tubo([p[0], p[1], g + 1.2], [p[0], p[1], zr], .1, 6, BLA, .085); for (const b of brazos) { const m = [p[0] + b[0] * .35, p[1] + b[1] * .35, g + h * .88], t = [p[0] + b[0], p[1] + b[1], g + h], l = Math.hypot(b[0], b[1]), d = [b[0] / l, b[1] / l]; tubo([p[0], p[1], zr], m, .07, 5, BLA, .06); tubo(m, t, .055, 5, BLA, .045); O.buf(O.M.luz, false).wall([t[0] - d[0] * .1, t[1] - d[1] * .1], [t[0] + d[0] * .75, t[1] + d[1] * .75], t[2] + .06, t[2] + .1, t[2] - .06, t[2] - .02, .3, 1); LF.pon(t[0] + d[0] * .4, t[1] + d[1] * .4, t[2] - .1, [1, .9, .7]); charcos.push([p[0] + b[0] * 1.3, p[1] + b[1] * 1.3]); } };
  for (const x of LAMP) { const p = mediana(x), a = en(entra, eX(x), 0), n = [a[4], -a[3]]; poste(p, sueloMat(p[0], p[1]), 9.5, [[n[0] * 2.6, n[1] * 2.6], [-n[0] * 2.6, -n[1] * 2.6]]); }
  for (let x = -1080; x > -1390; x -= 27) { const p = en(sale, tX(x), 5.9), g = p[2] + .1; poste(p, g, 9, [[-p[4] * 2.8, p[3] * 2.8]]); }
  for (let x = -1100; x > -1390; x -= 30) { if (x < -1246 && x > -1294) continue; const p = en(entra, eX(Math.abs(x + 1160) < 8 ? -1172 : x), x > -1160 ? 7.2 : 8.8), g = p[2]; poste(p, g, 8.5, [[-p[4] * 2.8, p[3] * 2.8]]); }
  for (const p of [[-968, 3673], [-997, 3668], [-1022, 3664.5], [-930, 3650]]) { const g = sueloMat(p[0], p[1]); poste(p, g, 9, [[2.4, 1], [-2.4, 1]]); }
  for (let x = -915; x > -1080; x -= 32) { const p = en(centro, cX(x), 8.7); poste(p, sueloMat(p[0], p[1]), 9, [[-p[4] * 3, p[3] * 3]]); }
  for (const a of [.5, 2.2, 4, 5.6]) { const p = [GX + Math.cos(a) * 17.4, GY + Math.sin(a) * 17.4]; poste(p, sueloMat(p[0], p[1]), 9.5, [[Math.cos(a) * 2.8, Math.sin(a) * 2.8]]); }

  /* ── casas del barrio con la planta y la altura del IGAC; las tiras largas, partidas en casas de 5 a 6 m de frente ── */
  { const R = rnd(613), TI = [0xe9e4d6, 0xd9c7a0, 0xc98f6a, 0xe7d3b0, 0xb9c9cf, 0xd6a08c, 0xc9d3bd, 0xf0ece2, 0xb8744f, 0xe2cf7e].map(C);
    const toca = P => { const n = P.length; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n]; for (const t of [0, .5]) { const x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t); if (enFoso(x, y)) return true; for (const v of VI) { const q = junto(v, x, y); if (q.d < v.hw + .4) return true; } for (const f of FR) if (f.cor) { const q = junto(f.v, x, y); if (q.s > f.s0 && q.s < f.s1 && q.o > f.o0 && q.o < f.o1 - .3) return true; } } } return false; };
    for (const c of D.casas) { const zc = c[0] / 10, P = []; for (let k = 2; k < c.length; k += 2) P.push([c[k] / 10, c[k + 1] / 10]); const cj = caja(P), a = Math.abs(areaP(P)), nl = a > 170 && cj.L > 13 ? Math.round(cj.L / 5.8) : 1;
      for (let q = 0; q < nl; q++) { const Q = nl > 1 ? franja(P, cj, q / nl, (q + 1) / nl) : P; if (!Q || Q.length < 3 || Math.abs(areaP(Q)) < 9 || toca(Q)) continue; const ct = Q.reduce((s, p) => [s[0] + p[0] / Q.length, s[1] + p[1] / Q.length], [0, 0]), sobra = [[-958, 3704], [-985, 3676]].some(s => Math.hypot(s[0] - ct[0], s[1] - ct[1]) < 14), h = zc - sueloMat(ct[0], ct[1]) + (nl > 1 ? (R() - .5) * 1.6 : 0), n = clamp(Math.round(h / 3.3), 1, 4), r = R(), rect = Math.abs(areaP(Q)) > .8 * caja(Q).L * caja(Q).W;
        if (sobra || (ENT.omite && ENT.omite(ct[0], ct[1]))) continue;   /* la celosía de las luces, que en la cartografía es una construcción, y un galpón que en 2024 ya no está */
        try { O.edificio(Q, null, { n, e: r < .55 ? 'cas' : r < .8 ? 'lad' : 'res', r: rect && R() < .6 ? 'dos' : 'losa', m: R() < .6 ? 'fib' : 'teja', col: TI[(R() * TI.length) | 0] }, (c[1] + q * 7) % 97); ENT.casas++; } catch (_) { /* una planta degenerada no detiene el resto */ } } } }

  /* ── carros ── */
  { const mPint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .3 }), R = rnd(88), MA = { pintura: mPint }; const va = (v, s, o) => { const p = en(v, s, o); auto(O, MA, [p[0], p[1]], [p[3], p[4]], (R() * 7) | 0, p[2] + .02); ENT.carros++; };
    for (const [v, L] of [[entra, [40, 210, 330, 470, 640, 810, 960, 1130]], [sale, [120, 260, 420, 610, 770, 930, 1080]], [baja, [30, 170, 260, 390]], [centro, [60, 190, 330]], [glo, [30]], [puenteO, [30]]]) for (const s of L) if (s < v.L - 5) va(v, s + R() * 14, (R() < .5 ? -1 : 1) * 1.85); }

  /* ── a la escena ── */
  const lj = new Map([[mVia, 7000], [mCol, 5000], [mMur, 5000], [mMalla, 1100], [mVerde, 6000], [mPin, 3500]]), nom = new Map([[mVia, 'firmes'], [mCol, 'obra'], [mMur, 'murales'], [mMalla, 'malla'], [mVerde, 'muro-verde'], [mPin, 'pintura']]);
  for (const [m, e] of bufs) for (const [q, b] of e) { const o = b.mesh(m, m === mCol || m === mVerde, m === mVia ? 1 : m === mPin ? 2 : 0); if (!o) continue; o.name = nom.get(m) + '-' + q; o.userData.lejos = lj.get(m); ENT.tri += b.i.length / 3; root.add(o); }
  { const o = Bf.mesh(mCol, false, 0); if (o) { o.name = 'fondo-del-foso'; o.userData.lejos = 5000; root.add(o); } }
  const g = O.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 5000; }); ENT.tri += O.tri; root.add(g);
  for (const m of [LF.mesh('faroles-entrada', 4500), LR.mesh('aproximacion-entrada', 9000)]) if (m) root.add(m);
  if (PROPS.mPool) { const p = [], u = [], ix = [], N = 3, T = 20; for (const c of charcos) { const o = p.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = c[0] + (i / N - .5) * T, y = c[1] + (j / N - .5) * T; let z = sueloMat(x, y) + .42; const w = pisa(x, y, z, null, 0); if (w) z = junto(w, x, y).z + .14; p.push(x, z, -y); u.push(i / N, j / N); } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = o + j * (N + 1) + i; ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); ge.setIndex(ix); ge.computeBoundingSphere(); const m = new THREE.Mesh(ge, PROPS.mPool); m.renderOrder = 9; m.matrixAutoUpdate = false; m.name = 'charcos-entrada'; m.userData.lejos = 2500; root.add(m); }
  root.traverse(o => { if (o.isMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  ENT.tri = Math.round(ENT.tri); G.scene.add(root); ENT.group = root; ENT.ready = true;
}
