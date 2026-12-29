/* Parque El Lago Uribe Uribe (Pereira): la manzana entre las carreras 7.ª y 8.ª y las calles 24 y 25, en el Centro. Fue la Plaza de
   la Concordia, luego la Plazuela de Colón y el «parque de los novios»; hoy lleva el nombre del general Rafael Uribe Uribe. El mapa
   solo traía un prado con un estanque pequeño.
   · La planta es la de la cartografía 1:1.000 del IGAC (lagodata.js, de tools/lago.py): el estanque redondo de 47,5 m, la calzada
     que lo cruza de oriente a occidente entre dos muros (2,36 m libres), la plazoleta redonda del centro con su anillo interior,
     las pérgolas en arco al sur y al norte, los bordillos de los prados del oriente y del sur, el pabellón de dos pisos del
     occidente, el quiosco del nororiente, la caseta del norte y el busto. Los prados que el IGAC no alcanza a ver bajo las copas
     (norte y occidente) salen de OpenStreetMap; los árboles con especie, también.
   · El estanque (fotos del sitio y Street View): agua somera sobre un fondo pintado por sectores ocre y terracota, surtidores sobre
     dados redondos de hormigón, brocal bajo y, por fuera, el seto de duranta amarilla. La calzada baja en rampa de losa de piedra
     entre sus muros —de coronación a nivel— hasta la plazoleta, que queda hundida 1,1 m por debajo del agua que la rodea; en su
     centro, el tambor de la fuente con la placa.
   · Alrededor: adoquín gris, prados con bordillo y árboles grandes (urapanes, acacias amarillas, guayacanes rosados, cedros, palmas
     reales) y palmas manila en materas dentro del agua. El pabellón: celosía de madera, vidrio arriba y cubierta plana blanca.
   · El busto del general (bronce de Francisco A. Cano sobre un pedestal en tronco de cono) es un bulto liso, no una copia; el aviso
     del pabellón, letras de palo genéricas.
   El relieve del juego (30 m) hace aquí una silla de ±2,5 m entre esquinas que no existe: la plataforma lo deja plano —como es— en
   la manzana y sus cuatro calles, y lo funde con el de alrededor en 45 m.
   Estimado: la cota de la plaza, las alturas de brocal, muros, rampa y plazoleta (fotos), el número y el sitio de los surtidores,
   la modulación de las pérgolas, bancas, faroles, sombrillas, bolardos, la estela del nororiente, el reloj del noroccidente, los
   vanos del pabellón y del quiosco y los árboles sin especie en el mapa. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { W, M as MAPA } from '../world.js';
import { G } from './scene.js';
import { aguaViva } from './post.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { drape, cyl, box, beam } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, areaP, centro, caja, rnd, corrido } from './bloques.js';
import { arbol } from './arboles.js';
import { kit } from './plazasol.js';
import { Lienzo, PALO } from './coomnes.js';
import { LAGOD as D } from './lagodata.js';

export const LAGO = { listo: false, ready: false, group: null, tri: 0, arboles: 0, palmas: 0, ocultos: 0, movidos: 0, chorros: 0, faroles: 0, bancas: 0, alcorques: [] };

/* ───────── trazado ─────────
   Ejes del parque: u a lo largo de la calzada (hacia el oriente) y v hacia la carrera 7.ª, con el origen en el centro del estanque. */
const CX = D.c[0], CY = D.c[1], RV = D.r, RC = D.plazoleta.r, RA = D.plazoleta.anillo;
const AR = D.calzada.rumbo * Math.PI / 180, E1 = [Math.cos(AR), Math.sin(AR)], E2 = [-E1[1], E1[0]];
const P = (u, v) => [CX + E1[0] * u + E2[0] * v, CY + E1[1] * u + E2[1] * v];
const eje = (x, y) => [(x - CX) * E1[0] + (y - CY) * E1[1], (x - CX) * E2[0] + (y - CY) * E2[1]];
const pol = (r, g) => { const a = g * Math.PI / 180; return [CX + Math.cos(a) * r, CY + Math.sin(a) * r]; };   /* g: grados desde el oriente del mapa */
const pe = (r, a) => P(Math.cos(a) * r, Math.sin(a) * r);                                                    /* a: radianes desde la calzada */
const QP = eje(D.plazoleta.c[0], D.plazoleta.c[1]), UP = QP[0], VP = QP[1];                                  /* el centro de la plazoleta */
const pp = (r, a) => P(UP + Math.cos(a) * r, VP + Math.sin(a) * r);
const HC = (D.calzada.norte - D.calzada.sur) / 2, VC = (D.calzada.norte + D.calzada.sur) / 2, TM = .5;      /* semiancho libre, eje y espesor de los muros */
/* cotas */
const ZP = 1411;                                  /* la plaza */
const ZB = ZP + .42;                              /* brocal y muros de la calzada */
const ZW = ZP - .22, ZF = ZP - .62;               /* lámina de agua y fondo del vaso */
const ZC = ZP - 1.1;                              /* la plazoleta hundida */
const ZM = ZP + .1;                               /* coronación del muro de la plazoleta y del tambor */
const UR = RV - .25, UE = UP + RC + .25, UW = UP - RC - .25;
/* la rampa de la calzada: de la plaza, en el brocal, a la plazoleta */
const zCal = u => (u >= UP ? lerp(ZC, ZP, clamp((u - UE) / (UR - UE), 0, 1)) : lerp(ZC, ZP, clamp((UW - u) / (UR + UW), 0, 1)));

const cc = Q => (areaP(Q) > 0 ? Q : Q.slice().reverse());
const izq = (a, b, o) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [[a[0] - dy / l * o, a[1] + dx / l * o], [b[0] - dy / l * o, b[1] + dx / l * o]]; };
const cruce = (A, B) => { const a = A[0], b = A[1], c = B[0], d = B[1], rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / (rx * sy - ry * sx); return [a[0] + rx * t, a[1] + ry * t]; };
const enX = (L, x) => [x, L[0][1] + (L[1][1] - L[0][1]) * (x - L[0][0]) / (L[1][0] - L[0][0])];
const hacia = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) / l * d, p[1] + (q[1] - p[1]) / l * d]; };
/* el borde del parque: por dentro de los andenes (1,9 m) de las cuatro calles del juego y, en la carrera 8.ª, hasta el bordillo del
   carril del Megabús (que no trae andén); las esquinas, en ochava (antihorario desde la suroccidental) */
const L8 = izq([2359, 3530], [2452, 3520], 3.9), LB1 = izq([2394, 3529], [2415, 3527], 1.8), LB2 = izq([2415, 3527], [2451, 3523], 1.8), L24 = izq([2451, 3523], [2461, 3612], 4.9);
const L7A = izq([2461, 3615], [2411, 3620], 3.9), L7B = izq([2411, 3620], [2369, 3625], 3.9), L25 = izq([2368, 3622], [2359, 3534], 5.4);
const ESQ = { so: cruce(L8, L25), se: cruce(LB2, L24), ne: cruce(L24, L7A), no: cruce(L7B, L25) };
const PL = (() => { const B = [ESQ.so, enX(L8, 2391.5), LB1[0], cruce(LB1, LB2), ESQ.se, ESQ.ne, cruce(L7A, L7B), ESQ.no], och = new Set([0, 4, 5, 7]), n = B.length, o = [];
  for (let k = 0; k < n; k++) { if (och.has(k)) { o.push(hacia(B[k], B[(k + n - 1) % n], 2.6), hacia(B[k], B[(k + 1) % n], 2.6)); } else o.push(B[k]); } return o; })();
const PLI = corrido(PL, -1);
const arco = (r, g0, g1, paso) => { const o = [], n = Math.max(1, Math.round(Math.abs(g1 - g0) / paso)); for (let k = 0; k <= n; k++) o.push(pol(r, g0 + (g1 - g0) * k / n)); return o; };
const bord = id => D.bordillos.find(b => b.id === id).P, casa = id => D.casas.find(c => c.id === id);
/* construcciones */
const PAV = casa(21214).P.slice(0, 4), KIO = casa(21217).P, CAS = casa(21216).P, MON = centro(casa(21213).P);
const KIOS = corrido(KIO, .5);                                           /* el quiosco con su andén */
const PAVM = corrido(PAV, 1.5), KIOM = corrido(KIO, 1.2), CASM = corrido(CAS, .8);
/* los prados. Sur, suroriente y nororiente: bordillos del IGAC; el del norte, su arco a 31,9 m del centro (el de los bordillos del IGAC del nororiente)
   hasta la diagonal del nororiente (IGAC) y, por fuera, la estación Claret; noroccidente y suroccidente: OpenStreetMap */
const PRADOS = [
  { n: 'sur', P: bord(13109).slice(1, 15).concat([[2395.7, 3536.1], [2418.4, 3533.9], [2437, 3530.4]]) },   /* el bordillo del IGAC llega a la esquina de la estación El Lago; sigue por su cara norte */
  { n: 'suroriente', P: bord(13320).slice(0, -1) },
  { n: 'nororiente', P: bord(12041).slice(0, -1) },
  { n: 'norte', P: arco(31.9, 134, 44, 5).concat([[2435.92, 3595.81], [2440.58, 3599.32], [2446.61, 3605.62], [2446.83, 3607.62], [2447, 3610.2], [2429, 3612.3], [2422.5, 3613], [2421.9, 3608.4], [2399.4, 3610.7], [2377.5, 3611.8]]), H: [KIOS] },
  { n: 'noroccidente', P: [[2383.6, 3590.2], [2373, 3604.1], [2371.6, 3589.1], [2382.1, 3588.1]] },
  { n: 'suroccidente', P: [[2369.6, 3563.1], [2375.3, 3562.6], [2376.6, 3559.2], [2378.2, 3555.9], [2368.5, 3548.3]] }
].map(j => ({ n: j.n, P: cc(j.P), H: j.H || [], A: Math.abs(areaP(j.P)) }));
const MATERA = { c: [2444.6, 3560.4], r: 2.4 };                         /* la matera redonda de la entrada del oriente */
const enPrado = (x, y, m) => { for (const j of PRADOS) if (dentro(x, y, j.P) && dlinea(x, y, j.P, true) >= (m || 0)) return j; return null; };
/* ¿se puede poner algo en (x, y)? Dentro del parque y fuera del agua, de las construcciones y de la calzada */
const libre = (x, y, m) => dentro(x, y, PLI) && Math.hypot(x - CX, y - CY) > RV + 1 + (m || 0) && !dentro(x, y, PAVM) && !dentro(x, y, KIOM) && !dentro(x, y, CASM);

/* ───────── las pérgolas: el arco que mejor ajusta cada línea del IGAC, tomada como su eje ───────── */
function ajusta(Q) {
  const n = Q.length; let sx = 0, sy = 0; for (const p of Q) { sx += p[0]; sy += p[1]; } sx /= n; sy /= n;
  let suu = 0, svv = 0, suv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0; for (const p of Q) { const u = p[0] - sx, v = p[1] - sy; suu += u * u; svv += v * v; suv += u * v; suuu += u * u * u; svvv += v * v * v; suvv += u * v * v; svuu += v * u * u; }
  const det = suu * svv - suv * suv, uc = ((suuu + suvv) / 2 * svv - (svvv + svuu) / 2 * suv) / det, vc = ((svvv + svuu) / 2 * suu - (suuu + suvv) / 2 * suv) / det, c = [sx + uc, sy + vc], r = Math.sqrt(uc * uc + vc * vc + (suu + svv) / n);
  let a0 = 1e9, a1 = -1e9; for (const p of Q) { const a = Math.atan2(p[1] - c[1], p[0] - c[0]); a0 = Math.min(a0, a); a1 = Math.max(a1, a); }
  return { c, r, a0, a1 };
}
const perg = id => D.pergolas.find(p => p.id === id).P;
const PERG = [ajusta(perg(13858)), ajusta(perg(12892).concat(perg(12981).slice(1)))], FP = 2.2, HP = 2.85;   /* fondo y alto de la pérgola */
const enPergola = (x, y, m) => PERG.find(g => { const d = Math.hypot(x - g.c[0], y - g.c[1]), a = Math.atan2(y - g.c[1], x - g.c[0]); return d > g.r - FP / 2 - m && d < g.r + FP / 2 + m && a > g.a0 - .06 && a < g.a1 + .06; });

/* ───────── el relieve: la manzana y sus calles, a nivel; el estanque, la rampa y la plazoleta ───────── */
const RF0 = 58, RF1 = 104;
const peso = (x, y) => { const q = eje(x, y); return 1 - smooth(RF0, RF1, Math.max(Math.abs(q[0]), Math.abs(q[1]))); };
function plaza(x, y) {
  const q = eje(x, y), u = q[0], v = q[1], r = Math.hypot(u, v); if (r > RV + .3) return ZP;
  const rp = Math.hypot(u - UP, v - VP); if (rp < RA + .15) return ZM; if (rp < RC + .25) return ZC;
  if (Math.abs(v - VC) < HC + .01) return zCal(u);
  if (Math.abs(v - VC) < HC + TM || r > RV - .25) return ZB;
  return ZF;
}
export function padLago() {
  if (!W.H) return;
  const pad = { x0: CX - RF1 - 8, y0: CY - RF1 - 8, x1: CX + RF1 + 8, y1: CY + RF1 + 8, calles: true,
    top: (x, y, z) => { const w = peso(x, y); return w <= 0 ? z : z + (plaza(x, y) - z) * w; },
    cut: (x, y, z) => { const w = peso(x, y); if (w <= 0) return z; const zp = Math.hypot(x - CX, y - CY) < RV + 4 ? ZP - 2.2 : dentro(x, y, PLI) ? ZP - .15 : ZP; return z + (zp - z) * w; } };
  (W.pads = W.pads || []).push(pad); LAGO.pad = pad; LAGO.listo = true;
}

/* ───────── antes de levantar la ciudad: fuera el edificio genérico del pabellón y la vegetación suelta; los árboles del parque ───────── */
const ESPECIE = { Fraxinus: ['ficus', 14, 4], Caesalpinia: ['saman', 11, 2.5], Tabebuia: ['rosado', 11, 3], Roystonea: ['real', 15, 4], Bauhinia: ['rosado', 6.5, 1.5], Cedrela: ['ceiba', 14, 3] };
export function prepLago() {
  if (!LAGO.listo || !W.cellPT || !W.bHide) return;
  for (let b = 0; b < W.nb; b++) { if (W.bHide[b]) continue; const x = W.bCx[b], y = W.bCy[b]; if (Math.abs(x - CX) > 60 || Math.abs(y - CY) > 60) continue; if (dentro(x, y, PLI) && (dentro(x, y, PAVM) || Math.hypot(x - CX, y - CY) < 40)) { W.bHide[b] = 1; LAGO.ocultos++; } }
  const m = new Mascara(2350, 3512, 2472, 3634, 2); m.poli(PL, 1.5); m.aplica(); LAGO.mascara = m;
  if (MAPA.labels) { const l = MAPA.labels.find(e => /^Parque El Lago/.test(e[0])); if (l) { l[0] = 'Parque El Lago Uribe Uribe'; l[1] = CX; l[2] = CY; } }
  const R = rnd(1863), T = [], lejos = (x, y, r) => T.every(t => Math.hypot(t[0] - x, t[1] - y) > r + t[2]);
  const pon = (x, y, h, esp, r, o) => { arbol(x, y, h, esp, o); T.push([x, y, r]); LAGO.arboles++; };
  /* 1. los de OpenStreetMap, con su especie. Las palmas manila van en materas dentro del agua, junto al brocal */
  const boca = { e: 0, o: 0 };
  for (const a of D.arboles) { const g = a[2].split(' ')[0];
    if (g === 'Adonidia') { const an = Math.atan2(a[1] - CY, a[0] - CX), p = [CX + Math.cos(an) * (RV - 2.3), CY + Math.sin(an) * (RV - 2.3)], q = eje(p[0], p[1]);
      if (Math.abs(q[1] - VC) < HC + TM + 3.4) { const k = q[0] > 0 ? 'e' : 'o', s = boca[k] ? -boca[k] : (Math.sign(q[1] - VC) || 1), f = P(Math.sign(q[0]) * (RV - 2.6), VC + s * (HC + TM + 1.5)); boca[k] = s; p[0] = f[0]; p[1] = f[1]; }
      arbol(p[0], p[1], 5.2 + R() * 1.2, 'real', { z: ZP + .2, ancho: 3.4 }); LAGO.alcorques.push([p[0], p[1], 'm']); LAGO.palmas++; continue; }
    const e = ESPECIE[g]; if (!e) continue; let x = a[0], y = a[1]; const pg = enPergola(x, y, 1.2); if (pg) { const d = Math.hypot(x - pg.c[0], y - pg.c[1]), k = (pg.r + FP / 2 + 2.2) / d; x = pg.c[0] + (x - pg.c[0]) * k; y = pg.c[1] + (y - pg.c[1]) * k; LAGO.movidos++; }
    if (!libre(x, y, .5) || Math.hypot(x - MATERA.c[0], y - MATERA.c[1]) < MATERA.r + 2.2) continue;
    pon(x, y, e[1] + R() * e[2], e[0], e[0] === 'real' ? 1.2 : 3); if (!enPrado(x, y, 0)) LAGO.alcorques.push([x, y, 'a']); }
  /* 2. el guayacán de la matera redonda del oriente */
  if (lejos(MATERA.c[0], MATERA.c[1], 2)) pon(MATERA.c[0], MATERA.c[1], 10.5, 'rosado', 3, { z: ZP + .25 });
  /* 3. los que el mapa no trae: la foto aérea muestra la manzana cubierta de copas */
  for (const j of PRADOS) { const n = Math.round(j.A / 46); let puestos = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of j.P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    for (let q = 0; q < 260 && puestos < n; q++) { const x = lerp(x0, x1, R()), y = lerp(y0, y1, R()), u = R(), h = R(); if (!enPrado(x, y, 1.6) || !libre(x, y, 3) || !lejos(x, y, 3.2) || enPergola(x, y, 1.5)) continue; puestos++;
      if (u < .44) pon(x, y, 13 + h * 4, 'ficus', 3.4); else if (u < .7) pon(x, y, 11 + h * 3, 'saman', 3.4); else if (u < .84) pon(x, y, 10 + h * 3, 'rosado', 3); else if (u < .93) pon(x, y, 13 + h * 3, 'ceiba', 3.2); else pon(x, y, 14 + h * 4, 'real', 1.4); } }
  /* 4. matas y flores de los prados */
  for (const j of PRADOS) { const n = Math.max(2, Math.round(j.A / 55)); let puestos = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of j.P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    for (let q = 0; q < 200 && puestos < n; q++) { const x = lerp(x0, x1, R()), y = lerp(y0, y1, R()), u = R(); if (!enPrado(x, y, 1) || !libre(x, y, 1) || !lejos(x, y, 1.1) || enPergola(x, y, .6)) continue; puestos++; arbol(x, y, u < .4 ? .9 + R() * .5 : .7 + R() * .4, u < .4 ? 'arbusto' : u < .75 ? 'flor' : 'duranta', { z: ZP + .14 }); T.push([x, y, .6]); } }
  LAGO.ready = true;
}

/* ───────── texturas ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const C3 = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
function texturas() {
  const R = rnd(2407), mota = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 3), 1 + R() * (a || 3)); } };
  return {
    /* adoquín gris de hormigón con vetas rojizas, a soga: una vuelta son 2,4 m (doce adoquines de 20 × 10 cm por veinticuatro hiladas) */
    adoquin: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6d6862'; c.fillRect(0, 0, w, h); const K = ['#96918a', '#8c8780', '#a09a92', '#8a827b', '#9a8d84', '#a3877a', '#918c86'];
      for (let j = 0; j < 24; j++) for (let i = -1; i < 12; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * w / 12 + .6, j * h / 24 + .6, w / 12 - 1.2, h / 24 - 1.2); } mota(c, R, w, h, 2600, ['rgba(40,38,34,.1)', 'rgba(240,236,226,.07)']); })),
    /* losa de piedra gris de la rampa y la plazoleta: una vuelta son 1,2 m */
    losa: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#77756f'; c.fillRect(0, 0, w, h); const K = ['#a7a59d', '#9c9a93', '#b0ada4', '#a19d94']; for (let j = 0; j < 3; j++) for (let i = -1; i < 2; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * 64 + 1, j * 128 / 3 + 1, 62, 128 / 3 - 2); } mota(c, R, w, h, 1500, ['rgba(50,50,46,.1)', 'rgba(245,245,238,.08)']); })),
    /* enchape de piedra de los muros: una vuelta son 1,5 m */
    piedra: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#8f8c84'; c.fillRect(0, 0, w, h); const K = ['#b9b5aa', '#aeaaa0', '#c2beb2', '#b3ae9f']; for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * 48 + 1, j * 32 + 1, 46, 30); } mota(c, R, w, h, 1800, ['rgba(60,58,52,.12)', 'rgba(250,248,240,.08)']); })),
    /* el fondo del vaso, pintado por sectores ocre y terracota con sus rayas blancas (una vuelta: el estanque entero) */
    fondo: tex(512, 512, (c, w, h) => { const m = w / 2, K = ['#c9a94a', '#a8522f', '#bfae58', '#96492c']; c.fillStyle = '#b3a45e'; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 12; k++) { const a0 = k / 12 * 6.2832 + .13, a1 = (k + 1) / 12 * 6.2832 + .13; c.fillStyle = K[k % 4]; c.beginPath(); c.moveTo(m, m); c.arc(m, m, m * 1.02, a0, a1); c.closePath(); c.fill(); }
      mota(c, R, w, h, 16000, ['rgba(60,50,30,.09)', 'rgba(255,250,220,.07)', 'rgba(70,110,80,.07)'], 5);
      c.strokeStyle = 'rgba(240,238,225,.75)'; c.lineWidth = 2; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832 + .13; c.beginPath(); c.moveTo(m + Math.cos(a) * m * .28, m + Math.sin(a) * m * .28); c.lineTo(m + Math.cos(a) * m, m + Math.sin(a) * m); c.stroke(); } for (const r of [.28, .62, .8]) { c.beginPath(); c.arc(m, m, m * r, 0, 6.2832); c.stroke(); } }),
    hoja: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#c9c9c9'; c.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { const v = 120 + ((R() * 135) | 0); c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.ellipse(R() * w, R() * h, 2 + R() * 3, 1 + R() * 2, R() * 3.14, 0, 6.3); c.fill(); } })),
    /* celosía de madera: lamas horizontales sobre fondo oscuro, con un montante cada 2 m (una vuelta: 2 × 1,2 m) */
    lama: rep(tex(256, 128, (c, w, h) => { c.fillStyle = '#24211f'; c.fillRect(0, 0, w, h); const K = ['#8a5a3c', '#7d5236', '#94623f', '#845639']; for (let j = 0; j < 8; j++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect(0, j * 16 + 2, w, 10); c.fillStyle = 'rgba(255,220,180,.1)'; c.fillRect(0, j * 16 + 2, w, 2); } c.fillStyle = '#3a312b'; c.fillRect(0, 0, 5, h); mota(c, R, w, h, 900, ['rgba(30,18,10,.14)']); })),
    /* vidrio con montantes: una vuelta son 1,3 m de ancho por un piso */
    vidrio: rep(tex(64, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fb6bd'); g.addColorStop(.55, '#7d98a2'); g.addColorStop(1, '#5f7a86'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(8, 8, 14, h - 16); c.fillStyle = '#3d4347'; c.fillRect(0, 0, 3, h); c.fillRect(0, 0, w, 4); c.fillRect(0, h - 4, w, 4); c.fillRect(0, h * .62, w, 2); })),
    /* los chorros: hilos blancos sobre transparente */
    chorro: rep(tex(32, 128, (c, w, h) => { c.clearRect(0, 0, w, h); for (let k = 0; k < 150; k++) { const x = w * (.5 + (R() - .5) * (R() < .7 ? .5 : .95)); c.fillStyle = `rgba(255,255,255,${.25 + R() * .6})`; c.fillRect(x, R() * h, 1 + R() * 2.4, 5 + R() * 22); } })),
    /* el frente de colores lisos del quiosco */
    franjas: tex(64, 32, (c, w, h) => { c.fillStyle = '#e9e7e0'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8322c'; c.beginPath(); c.moveTo(0, h); c.lineTo(w * .45, h); c.lineTo(w * .2, 0); c.lineTo(0, 0); c.fill(); c.fillStyle = '#2b4f9c'; c.beginPath(); c.moveTo(w * .55, h); c.lineTo(w, h); c.lineTo(w, 0); c.lineTo(w * .78, 0); c.fill(); })
  };
}

/* ───────── la obra ───────── */
export function buildLago() {
  if (!LAGO.ready) return;
  const O = new Obra('parque-el-lago'), Om = new Obra('muebles-el-lago'), K = kit(O), S = O.S, M = O.M, T = texturas(), R = rnd(77), DS = THREE.DoubleSide, LUCES = [], p3 = K.p3, un = K.un;
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), noche = (m, n) => { m.userData.night = n; TRK.nightMats = (TRK.nightMats || []).concat([m]); return m; };
  const SUE = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const mAdo = std(Object.assign({ map: T.adoquin, roughness: .95 }, SUE)), mLosa = std({ map: T.losa, color: 0xd2cec6, roughness: .9 }), mPiedra = std({ map: T.piedra, color: 0xd6d2c8, roughness: .92 }), mFondo = std({ map: T.fondo, roughness: .8 });
  const mSeto = std({ map: T.hoja, vertexColors: true, roughness: .95 }), mAgua = aguaViva(std({ color: 0x3fa493, roughness: .06, metalness: .2, transparent: true, opacity: .5, envMapIntensity: 1 }), .5, .04), mAgua2 = aguaViva(std({ color: 0x9a6a55, roughness: .06, metalness: .2, transparent: true, opacity: .6, envMapIntensity: 1.4 }), .5, .04);
  const mChorro = noche(std({ map: T.chorro, transparent: true, opacity: .9, side: DS, depthWrite: false, roughness: .4, emissive: 0xbfe6ff, emissiveMap: T.chorro, emissiveIntensity: 0 }), .85);
  const mLama = std({ map: T.lama, roughness: .85 }), mVid = noche(std({ map: T.vidrio, roughness: .22, metalness: .35, emissive: 0xffe2a8, emissiveMap: T.vidrio, emissiveIntensity: 0 }), .55), mBlanco = std({ color: 0xecebe6, roughness: .8, side: DS });
  const mTimber = std({ color: 0x7d4b33, roughness: .85 }), mNegro = std({ color: 0x1d1f22, roughness: .5, metalness: .4 }), mBronce = std({ color: 0x33291f, roughness: .45, metalness: .5 }), mTierra = std({ color: 0x4a3b2c, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), mFranja = std({ map: T.franjas, roughness: .7, side: DS });
  const mLona = [0xc8372d, 0xc8372d, 0xefefea].map(c => std({ color: c, roughness: .8, side: DS })), mAmar = std({ color: 0xe0b21e, roughness: .7 });
  const Ba = O.bs(mAdo), Bg = O.bs(S.pas), Bk = O.buf(M.hormigon), Bp = O.buf(mPiedra), Bl = O.buf(mLosa, false), Bh = O.buf(mSeto), Bf = O.buf(mFondo, false, 1), Bw = O.buf(mAgua, false, 3), Bw2 = O.buf(mAgua2, false, 3);
  const uvA = (x, y) => { const q = eje(x, y); return [q[0] / 2.4, q[1] / 2.4]; }, uvL = (x, y) => { const q = eje(x, y); return [q[1] / 1.2, q[0] / 1.2]; }, uvF = (x, y) => [.5 + (x - CX) / (2 * RV), .5 + (y - CY) / (2 * RV)];
  const llano = z => () => z, DUR = C3('#b9c545');
  /* anillo de muro entre los radios r0 y r1: coronación (zt), cara interior hasta zi y exterior hasta zo; pt(r, a) da el punto */
  const anillo = (B, pt, r0, r1, a0, a1, n, zt, zi, zo, t, col) => { for (let k = 0; k < n; k++) { const b0 = a0 + (a1 - a0) * k / n, b1 = a0 + (a1 - a0) * (k + 1) / n, i0 = pt(r0, b0), i1 = pt(r0, b1), o0 = pt(r1, b0), o1 = pt(r1, b1), s0 = b0 * r1 / t, s1 = b1 * r1 / t, d = (r1 - r0) / t;
    B.quad(p3(o0, zt), p3(o1, zt), p3(i1, zt), p3(i0, zt), [s0, 0, s1, 0, s1, d, s0, d], col);
    if (zo !== null) B.quad(p3(o0, zo), p3(o1, zo), p3(o1, zt), p3(o0, zt), [s0, (zo - ZP) / t, s1, (zo - ZP) / t, s1, (zt - ZP) / t, s0, (zt - ZP) / t], col);
    if (zi !== null) B.quad(p3(i1, zi), p3(i0, zi), p3(i0, zt), p3(i1, zt), [s1, (zi - ZP) / t, s0, (zi - ZP) / t, s0, (zt - ZP) / t, s1, (zt - ZP) / t], col); } };
  /* testero de un anillo en el ángulo a, mirando hacia el lado sg (+1: ángulos crecientes) */
  const testero = (B, pt, r0, r1, a, zt, zb, sg, col) => { const i = pt(r0, a), o = pt(r1, a); if (sg > 0) B.quad(p3(o, zb), p3(i, zb), p3(i, zt), p3(o, zt), null, col); else B.quad(p3(i, zb), p3(o, zb), p3(o, zt), p3(i, zt), null, col); };
  const disco = (B, pt, r, n, z, uv) => { for (let k = 0; k < n; k++) { const a = pt(r, k / n * 6.2832), b = pt(r, (k + 1) / n * 6.2832), c = pt(0, 0), ua = uv(a[0], a[1]), ub = uv(b[0], b[1]), uc = uv(c[0], c[1]); B.tri(p3(c, z), p3(a, z), p3(b, z), [uc[0], uc[1], ua[0], ua[1], ub[0], ub[1]]); } };

  /* 1. el piso de adoquín: todo el parque menos los prados y el estanque */
  { const hoyo = []; for (let k = 0; k < 64; k++) hoyo.push(pe(RV + 2, k / 64 * 6.2832)); drape(Ba, PL, PRADOS.map(j => j.P).concat([hoyo]), .03, uvA, 12, llano(ZP));
    /* el sardinel del borde: cierra el canto de los andenes de la ciudad, que van algo más altos que el adoquín */
    { const PLo = corrido(PL, .15), zt = ZP + .18; for (let k = 0; k < PL.length; k++) { const k1 = (k + 1) % PL.length, a = PL[k], b = PL[k1]; Bk.quad(p3(b, ZP - .05), p3(a, ZP - .05), p3(a, zt), p3(b, zt)); Bk.quad(p3(PLo[k], zt), p3(PLo[k1], zt), p3(b, zt), p3(a, zt)); Bk.quad(p3(PLo[k], ZP - .3), p3(PLo[k1], ZP - .3), p3(PLo[k1], zt), p3(PLo[k], zt)); } } }

  /* 2. los prados: bordillo de hormigón donde sentarse y el césped algo más bajo */
  for (const j of PRADOS) { const Q = j.P, n = Q.length, Qi = corrido(Q, -.3), zt = ZP + .36, zg = ZP + .2;
    for (let k = 0; k < n; k++) { const k1 = (k + 1) % n, a = Q[k], b = Q[k1]; Bk.quad(p3(a, ZP - .05), p3(b, ZP - .05), p3(b, zt), p3(a, zt)); Bk.quad(p3(a, zt), p3(b, zt), p3(Qi[k1], zt), p3(Qi[k], zt)); Bk.quad(p3(Qi[k1], zg - .05), p3(Qi[k], zg - .05), p3(Qi[k], zt), p3(Qi[k1], zt)); }
    drape(Bg, Qi, j.H, 0, (x, y) => [x / 4, y / 4], 9, llano(zg)); }
  /* la matera redonda de la entrada del oriente */
  { const pt = (r, a) => [MATERA.c[0] + Math.cos(a) * r, MATERA.c[1] + Math.sin(a) * r]; anillo(Bk, pt, MATERA.r - .4, MATERA.r, 0, 6.2832, 20, ZP + .46, ZP + .25, ZP - .05, 1.5); disco(Bg, pt, MATERA.r - .4, 20, ZP + .3, (x, y) => [x / 4, y / 4]); }
  /* alcorques de los árboles que quedan en el adoquín y materas de las palmas del agua */
  for (const q of LAGO.alcorques) { const pt = (r, a) => [q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r];
    if (q[2] === 'm') { cyl(O.parts, q, ZF - .05, .95, .95, ZP + .3 - ZF, M.hormigon, 14); cyl(O.parts, q, ZP + .25, .8, .8, .08, mTierra, 12, false); }
    else { anillo(Bk, pt, .85, 1, 0, 6.2832, 10, ZP + .1, ZP + .04, ZP, 1.5); disco(O.buf(mTierra, false, 2), pt, .85, 10, ZP + .06, (x, y) => [x, y]); } }

  /* 3. el estanque */
  { /* fondo y lámina de agua: las dos mitades del vaso, metidas bajo los muros */
    for (const v of D.vaso) { const Q = corrido(cc(v.P), -.2); drape(Bf, Q, [], 0, uvF, 5, llano(ZF)); drape(Bw, Q, [], 0, uvF, 9, llano(ZW)); }
    const aN = Math.asin((VC + HC + TM) / RV), aS = Math.asin((HC + TM - VC) / RV);
    /* brocal, partido en las dos bocas de la calzada */
    anillo(Bp, pe, RV - .25, RV + .2, aN, Math.PI - aN, 44, ZB, ZF - .1, ZP - .05, 1.5); anillo(Bp, pe, RV - .25, RV + .2, Math.PI + aS, 2 * Math.PI - aS, 44, ZB, ZF - .1, ZP - .05, 1.5);
    /* el seto de duranta, por fuera */
    { const r0 = RV + .45, r1 = RV + 1.75, zt = ZP + .85, d = .12; for (const [a0, a1] of [[aN + d, Math.PI - aN - d], [Math.PI + aS + d, 2 * Math.PI - aS - d]]) { anillo(Bh, pe, r0, r1, a0, a1, 44, zt, ZP, ZP, 1.3, DUR); testero(Bh, pe, r0, r1, a0, zt, ZP, -1, DUR); testero(Bh, pe, r0, r1, a1, zt, ZP, 1, DUR); }
      /* la tierra del seto y, en las dos bocas, el umbral de losa */
      const Bti = O.buf(mTierra, false, 2); anillo(Bti, pe, RV + .15, RV + 2.25, aN, Math.PI - aN, 44, ZP + .05, null, null, 2); anillo(Bti, pe, RV + .15, RV + 2.25, Math.PI + aS, 2 * Math.PI - aS, 44, ZP + .05, null, null, 2);
      for (const s of [1, -1]) { const h = HC + TM + .25, a = P(s * (RV + .1), VC - h), b = P(s * (RV + 2.35), VC - h), c = P(s * (RV + 2.35), VC + h), e = P(s * (RV + .1), VC + h), z = ZP + .02, uv = [0, 0, 1.9, 0, 1.9, 3.2, 0, 3.2]; if (s > 0) Bl.quad(p3(a, z), p3(b, z), p3(c, z), p3(e, z), uv); else Bl.quad(p3(b, z), p3(a, z), p3(e, z), p3(c, z), uv); } }
    /* los muros de la calzada, con la coronación a nivel */
    for (const s of [1, -1]) for (const t of [1, -1]) { const v = VC + t * (HC + TM / 2), ua = UP + s * Math.sqrt(Math.max(0, RC * RC - (v - VP) * (v - VP))), ub = s * Math.sqrt((RV + .2) * (RV + .2) - v * v), n = 6;
      for (let k = 0; k < n; k++) Bp.wall(P(lerp(ua, ub, k / n), v), P(lerp(ua, ub, (k + 1) / n), v), ZB, ZB, ZC - .1, ZC - .1, TM, 1.5); }
    /* la rampa de losa: de la plaza a la plazoleta por cada lado */
    { const tira = (u0, u1) => { const n = Math.max(1, Math.round(Math.abs(u1 - u0) / 3)); for (let k = 0; k < n; k++) { const a = lerp(u0, u1, k / n), b = lerp(u0, u1, (k + 1) / n), lo = Math.min(a, b), hi = Math.max(a, b), A = P(lo, VC - HC), B2 = P(hi, VC - HC), Cc = P(hi, VC + HC), Dd = P(lo, VC + HC);
        Bl.quad(p3(A, zCal(lo) + .01), p3(B2, zCal(hi) + .01), p3(Cc, zCal(hi) + .01), p3(Dd, zCal(lo) + .01), [(VC - HC) / 1.2, lo / 1.2, (VC - HC) / 1.2, hi / 1.2, (VC + HC) / 1.2, hi / 1.2, (VC + HC) / 1.2, lo / 1.2]); } };
      tira(UP + RC - .45, UE); tira(UE, UR); tira(UR, RV + 2.3); tira(UP - RC + .45, UW); tira(UW, -UR); tira(-UR, -RV - 2.3); }
    /* la plazoleta: muro redondo abierto a la calzada, corredor de losa y, en el centro, el tambor de la fuente */
    { const gN = Math.asin((VC + HC - VP + .02) / RC), gS = Math.asin((HC - VC + VP + .02) / RC);
      anillo(Bp, pp, RC - .2, RC + .25, gN, Math.PI - gN, 22, ZM, ZC - .1, ZF - .1, 1.5); anillo(Bp, pp, RC - .2, RC + .25, Math.PI + gS, 2 * Math.PI - gS, 22, ZM, ZC - .1, ZF - .1, 1.5);
      for (let k = 0; k < 36; k++) { const a0 = k / 36 * 6.2832, a1 = (k + 1) / 36 * 6.2832, i0 = pp(RA, a0), i1 = pp(RA, a1), o0 = pp(RC - .1, a0), o1 = pp(RC - .1, a1), u = k => uvL(k[0], k[1]), q = [u(o0), u(o1), u(i1), u(i0)]; Bl.quad(p3(o0, ZC), p3(o1, ZC), p3(i1, ZC), p3(i0, ZC), [q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1], q[3][0], q[3][1]]); }
      anillo(Bp, pp, RA - .3, RA, 0, 6.2832, 32, ZM, ZM - .25, ZC - .1, 1.5);
      /* el vaso del tambor, con el fondo terracota */
      disco(O.buf(std({ color: 0xa35f43, roughness: .8 }), false, 1), pp, RA - .3, 24, ZM - .24, (x, y) => [x, y]); disco(Bw2, pp, RA - .3, 24, ZM - .08, uvF);
      /* el dado de la placa, contra el tambor, de cara a quien baja desde el oriente */
      const c = pp(RA + .22, 0); box(O.parts, c, ZC, .44, 1.5, .85, E1, M.hormigon); box(O.parts, pp(RA + .46, 0), ZC + .3, .03, 1.1, .45, E1, mBronce, false); LAGO.placa = c; }
    /* surtidores: dados redondos de hormigón y sus chorros */
    { const Bj = O.buf(mChorro, false, 4), chorro = Q => { let s = 0; for (let k = 0; k < Q.length - 1; k++) { const a = Q[k], b = Q[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), w0 = .07 + .16 * k / Q.length, w1 = .07 + .16 * (k + 1) / Q.length, dx = b[0] - a[0], dy = b[1] - a[1], h = Math.hypot(dx, dy), nx = h > .01 ? -dy / h : 1, ny = h > .01 ? dx / h : 0, uv = [0, s / 1.6, 1, s / 1.6, 1, (s + l) / 1.6, 0, (s + l) / 1.6];
          Bj.quad([a[0] - nx * w0, a[1] - ny * w0, a[2]], [a[0] + nx * w0, a[1] + ny * w0, a[2]], [b[0] + nx * w1, b[1] + ny * w1, b[2]], [b[0] - nx * w1, b[1] - ny * w1, b[2]], uv);
          if (h > .01) Bj.quad([a[0], a[1], a[2] - w0], [a[0], a[1], a[2] + w0], [b[0], b[1], b[2] + w1], [b[0], b[1], b[2] - w1], uv); else Bj.quad([a[0], a[1] - w0, a[2]], [a[0], a[1] + w0, a[2]], [b[0], b[1] + w1, b[2]], [b[0], b[1] - w1, b[2]], uv); s += l; } LAGO.chorros++; };
      const parabola = (a, b, alto, n) => { const Q = []; for (let k = 0; k <= n; k++) { const t = k / n; Q.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) + alto * 4 * t * (1 - t)]); } return Q; };
      const dado = p => cyl(O.parts, p, ZF - .05, .3, .3, ZW + .2 - ZF, M.hormigon, 10, false), fueraCal = (p, m) => Math.abs(eje(p[0], p[1])[1] - VC) > HC + TM + m;
      /* anillo de catorce que tiran en parábola hacia el centro, y otro de diez verticales cerca del brocal */
      for (let k = 0; k < 14; k++) { const a = (k + .5) / 14 * 6.2832, p = pe(15, a), q = pe(9.2, a); if (!fueraCal(p, 1) || !fueraCal(q, .6)) continue; dado(p); chorro(parabola([p[0], p[1], ZW + .2], [q[0], q[1], ZW], 3.1, 8)); }
      for (let k = 0; k < 10; k++) { const a = (k + .5) / 10 * 6.2832, p = pe(19.3, a); if (!fueraCal(p, 1)) continue; dado(p); chorro([[p[0], p[1], ZW + .2], [p[0], p[1], ZW + 1.3], [p[0], p[1], ZW + 2.3]]); }
      /* el tambor: el chorro mayor y una corona de ocho */
      { const c = pp(0, 0); cyl(O.parts, c, ZM - .24, .28, .22, .5, M.hormigon, 10, false); chorro([[c[0], c[1], ZM + .25], [c[0], c[1], ZM + 2.5], [c[0], c[1], ZM + 4.6], [c[0], c[1], ZM + 6.2]]);
        for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832, p = pp(RA - .7, a), q = pp(.9, a); chorro(parabola([p[0], p[1], ZM - .05], [q[0], q[1], ZM - .08], 1.9, 6)); } }
      LUCES.push([pp(0, 0)[0], pp(0, 0)[1], ZM - .3, 5.5]); for (let k = 0; k < 6; k++) { const p = pe(12.5, (k + .5) / 6 * 6.2832 + .5); if (fueraCal(p, 2)) LUCES.push([p[0], p[1], ZW - .3, 6]); }
      LAGO.animar = () => { T.chorro.offset.y = -((performance.now() / 1000 * 1.25) % 1); }; } }

  /* 4. las pérgolas: postes y vigas de madera en dos filas, con las correas radiales encima y bancas debajo */
  { const Bt = O.buf(mTimber);
    const banca = (c, dir) => { box(Om.parts, c, ZP + .03, 1.9, .5, .4, dir, Om.M.hormigon); box(Om.parts, c, ZP + .43, 1.9, .5, .05, dir, mTimber, false); LAGO.bancas++; };
    PERG.forEach((g, gi) => { const r0 = g.r - FP / 2, r1 = g.r + FP / 2, rm = (r0 + r1) / 2, pt = (r, a) => [g.c[0] + Math.cos(a) * r, g.c[1] + Math.sin(a) * r], La = (g.a1 - g.a0) * rm, nb = Math.max(2, Math.round(La / 3.5)), zt = ZP + HP;
      for (let k = 0; k <= nb; k++) { const a = lerp(g.a0, g.a1, k / nb), d = [-Math.sin(a), Math.cos(a)];
        for (const r of [r0, r1]) { const p = pt(r, a); box(O.parts, p, ZP - .05, .16, .16, HP - .25, d, mTimber); }
        if (k < nb) { const b = lerp(g.a0, g.a1, (k + 1) / nb); for (const r of [r0, r1]) Bt.wall(pt(r, a), pt(r, b), zt - .12, zt - .12, zt - .34, zt - .34, .1, 1);
          if ((k + gi) % 2 === 0) { const am = (a + b) / 2, c = pt(r1 - .55, am); if (libre(c[0], c[1], 0) && !enPrado(c[0], c[1], -.4)) banca(c, [-Math.sin(am), Math.cos(am)]); } } }
      const nr = Math.round(La / .62); for (let k = 0; k <= nr; k++) { const a = lerp(g.a0, g.a1, k / nr); Bt.wall(pt(r0 - .3, a), pt(r1 + .3, a), zt, zt, zt - .13, zt - .13, .07, 1); }
      LAGO['pergola' + gi] = { c: g.c, r: g.r, g0: g.a0 * 57.2958, g1: g.a1 * 57.2958, vanos: nb }; }); }

  /* 5. el pabellón del occidente: dos pisos, celosía de madera, vidrio arriba y cubierta plana blanca */
  { const zg = ZP + .05, H1 = 3.1, HT = 6.2, n = PAV.length, cj = caja(PAV), Bm = O.buf(mLama), Bv = O.buf(mVid), Bo = O.buf(M.oscuro), Bb = O.buf(mBlanco), A = new Lienzo(512, 128);
    A.add('cafe', 4.8, .9, 100, d => { d.rr(0, 0, 4.8, .9, '#c8262e'); d.texto('CAFÉ', 2.4, .2, .56, '#ffffff', '700', PALO); d.luz(0, 0, 4.8, .9, '#5a5a5a'); });
    const cal = noche(A.mat(.4), .4), BC = O.buf(cal, false);
    O.losa(corrido(PAV, 1.1), null, .09, S.con, 3, null, 8);
    for (let k = 0; k < n; k++) { const a = PAV[k], b = PAV[(k + 1) % n], d = un(a, b), nr = [d[1], -d[0]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), en = t => K.mix(a, b, t);
      K.pano(Bo, a, b, ZP - .2, zg + .45, zg + .45, 3); K.pano(Bm, a, b, zg + .45, zg + H1, zg + H1, 1.2);
      /* piso alto: vidrio hacia la calle y hacia el lago; al sur, vidrio en la mitad occidental; al norte, celosía */
      const up = (t0, t1, vid) => { const p = en(t0), q = en(t1), l = L * (t1 - t0); if (vid) (Bv).quad(p3(p, zg + H1), p3(q, zg + H1), p3(q, zg + HT), p3(p, zg + HT), [0, 0, l / 1.3, 0, l / 1.3, 1, 0, 1]); else K.pano(Bm, p, q, zg + H1, zg + HT, zg + HT, 1.2); };
      if (k === 1 || k === 3) up(0, 1, true); else if (k === 2) { up(0, .45, true); up(.45, 1, false); } else up(0, 1, false);
      K.pano(Bo, [a[0] + nr[0] * .03, a[1] + nr[1] * .03], [b[0] + nr[0] * .03, b[1] + nr[1] * .03], zg + H1 - .12, zg + H1 + .06, zg + H1 + .06, 3);   /* el canto del entrepiso, tres centímetros por delante del paño */
      /* la puerta doble, al sur, y el aviso de letras de palo hacia el lago */
      if (k === 2) { const c = en(.8), o = [c[0] + nr[0] * .04, c[1] + nr[1] * .04]; box(O.parts, o, zg, 2.1, .06, 2.35, d, mBlanco, false); box(O.parts, [o[0] + nr[0] * .03, o[1] + nr[1] * .03], zg, .05, .04, 2.35, d, M.oscuro, false); }
      if (k === 3) { const c = en(.5); K.rotulo(BC, A, 'cafe', [c[0] + nr[0] * .06, c[1] + nr[1] * .06], nr, 4.8, .9, zg + H1 + 1.7); LUCES.push([c[0] + nr[0] * 3, c[1] + nr[1] * 3, ZP, 7]); } }
    /* la cubierta: losa blanca con vuelo */
    { const Q = corrido(PAV, .4), zt = zg + HT + .28; O.tapa(Q, null, zt, mBlanco, 3, cj); O.tapa(Q, null, zg + HT, mBlanco, 3, cj); for (let k = 0; k < n; k++) K.pano(Bb, Q[k], Q[(k + 1) % n], zg + HT, zt, zt, 3); }
    LAGO.pabellon = [cj.cx, cj.cy]; }

  /* 6. el quiosco del nororiente: estructura de acero oscura con cubierta en mariposa y un frente de paños de color */
  { const cj = caja(KIO), zg = ZP + .22, L2 = cj.L / 2, W2 = cj.W / 2, q = (u, v, z) => { const p = cj.pt(u, v); return [p[0], p[1], z]; }, Bt = O.buf(mBlanco), Bfr = O.buf(mFranja);
    O.tapa(KIOS, null, zg + .06, S.con, 3, cj); for (let k = 0; k < KIOS.length; k++) K.pano(Bk, KIOS[k], KIOS[(k + 1) % KIOS.length], ZP - .1, zg + .06, zg + .06, 3);
    for (const su of [-1, 1]) for (const sv of [-1, 1]) { const p = cj.pt(su * (L2 - .25), sv * (W2 - .25)); cyl(O.parts, p, zg, .08, .08, 3.4, mNegro, 8); }
    /* dos aguas hacia dentro: aleros a 3,9 m (cota del IGAC) y limahoya a 3,3 m */
    Bt.quad(q(-L2 - .5, -W2 - .5, zg + 3.9), q(L2 + .5, -W2 - .5, zg + 3.9), q(L2 + .5, 0, zg + 3.3), q(-L2 - .5, 0, zg + 3.3)); Bt.quad(q(-L2 - .5, 0, zg + 3.3), q(L2 + .5, 0, zg + 3.3), q(L2 + .5, W2 + .5, zg + 3.9), q(-L2 - .5, W2 + .5, zg + 3.9));
    for (const sv of [-1, 1]) beam(O.parts, q(-L2 - .4, sv * (W2 - .25), zg + 3.56), q(L2 + .4, sv * (W2 - .25), zg + 3.56), .1, .16, mNegro, false); beam(O.parts, q(-L2 - .4, 0, zg + 3.24), q(L2 + .4, 0, zg + 3.24), .1, .12, mNegro, false);
    /* el frente de color, del lado de la carrera 7.ª, y el mostrador */
    { const s = cj.pt(0, 1)[1] > cj.pt(0, -1)[1] ? 1 : -1; Bfr.quad(q(-L2 + .3, s * (W2 - .3), zg + .35), q(L2 - .3, s * (W2 - .3), zg + .35), q(L2 - .3, s * (W2 - .3), zg + 2.5), q(-L2 + .3, s * (W2 - .3), zg + 2.5)); box(O.parts, cj.pt(0, s * (W2 - 1.5)), zg + .06, cj.L - 2.2, .7, 1, [cj.ux, cj.uy], M.blanco); }
    LUCES.push([cj.cx, cj.cy, ZP, 7]); LAGO.quiosco = [cj.cx, cj.cy]; }
  /* la caseta del norte, junto a la estación Claret */
  { const cj = caja(CAS), zg = ZP + .2, Q = corrido(CAS, .35), Qs = corrido(CAS, .5); O.tapa(Qs, null, zg + .06, S.con, 3, cj); for (let k = 0; k < Qs.length; k++) K.pano(Bk, Qs[k], Qs[(k + 1) % Qs.length], ZP, zg + .06, zg + .06, 3); const Bb = O.buf(M.blanco), Bo = O.buf(M.oscuro);
    for (let k = 0; k < CAS.length; k++) { const a = CAS[k], b = CAS[(k + 1) % CAS.length]; K.pano(Bb, a, b, zg, zg + 2.3, zg + 2.3, 3); K.pano(Bo, K.mix(a, b, .2), K.mix(a, b, .8), zg + 1, zg + 1.9, zg + 1.9, 3); }
    O.tapa(Q, null, zg + 2.42, M.hormigon, 3, cj); O.tapa(Q, null, zg + 2.3, M.hormigon, 3, cj); for (let k = 0; k < Q.length; k++) K.pano(Bk, Q[k], Q[(k + 1) % Q.length], zg + 2.3, zg + 2.42, zg + 2.42, 3); }

  /* 7. el busto del general: pedestal en tronco de cono y un bulto liso de bronce, mirando al lago */
  { cyl(O.parts, MON, ZP, .8, .43, 2.25, M.hormigon, 20); cyl(O.parts, MON, ZP + 2.25, .36, .2, .34, mBronce, 12); cyl(O.parts, MON, ZP + 2.59, .1, .09, .12, mBronce, 8);
    const m = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 9), mBronce); m.scale.set(1, 1.22, 1.05); m.position.set(MON[0], ZP + 2.9, -MON[1]); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); LAGO.busto = MON; }
  /* la estela blanca de la esquina nororiental y el reloj de la noroccidental (sitios estimados) */
  { const p = [2449.4, 3603.9]; box(O.parts, p, ZP, 1.5, 1.5, .3, E1, M.hormigon); cyl(O.parts, p, ZP + .3, .5, .28, 8.4, M.blanco, 4); LAGO.estela = p;
    const q = [2376.2, 3607.2]; cyl(O.parts, q, ZP, .09, .07, 3.4, mNegro, 8); box(O.parts, q, ZP + 3.4, .8, .3, .8, E1, mNegro); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(.33, 20), M.blanco); m.position.set(q[0] + E2[0] * .16 * s, ZP + 3.8, -(q[1] + E2[1] * .16 * s)); m.rotation.y = Math.atan2(E2[0] * s, -E2[1] * s); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); } LAGO.reloj = q; }

  /* 8. faroles: mástil negro con brazo, en el paseo del estanque, en las diagonales y en las dos entradas */
  { const farol = (p, hacia2) => { if (!libre(p[0], p[1], 0) || enPrado(p[0], p[1], -.5)) return; K.luminaria(p, ZP, un(p, hacia2), 6.2, 1.1, mNegro); LUCES.push([p[0] + (hacia2[0] - p[0]) * .08, p[1] + (hacia2[1] - p[1]) * .08, ZP, 9]); LAGO.faroles++; };
    for (let k = 0; k < 10; k++) { const a = (k + .5) / 10 * 6.2832; farol(pe(RV + 3.4, a), [CX, CY]); }
    for (const q of [[ESQ.so, 13], [ESQ.se, 12], [ESQ.ne, 11], [ESQ.no, 13]]) { const p = hacia(q[0], [CX, CY], q[1]); farol(p, [CX, CY]); }
    for (const q of [P(38, 6.5), P(38, -6.5), P(-27.5, 11), P(-27.5, -10.5)]) farol(q, [CX, CY]); }

  /* 9. muebles: bancas sueltas, sombrillas de venta con su carrito y bolardos en las esquinas */
  { const banca = (c, dir) => { box(Om.parts, c, ZP + .03, 1.9, .5, .4, dir, Om.M.hormigon); box(Om.parts, c, ZP + .43, 1.9, .5, .05, dir, mTimber, false); LAGO.bancas++; };
    for (const u of [30, 35.5]) banca(P(u, 9.2), E1);
    [[RV + 3, 75], [RV + 3, 112], [RV + 3, -74], [RV + 3, -118], [34, 3], [30, 196]].forEach((q, k) => { const p = pol(q[0], q[1]); if (!libre(p[0], p[1], 0) || enPrado(p[0], p[1], -.6)) return;
      cyl(Om.parts, p, ZP, .03, .03, 2.2, Om.M.poste, 6, false); cyl(Om.parts, p, ZP + 2, 1.25, .04, .45, mLona[k % 3], 8); box(Om.parts, [p[0] + .5, p[1] + .35], ZP + .15, 1.1, .6, .8, E1, Om.M.blanco); for (const s of [-1, 1]) cyl(Om.parts, [p[0] + .5 + s * .35, p[1] + .35], ZP, .16, .16, .16, Om.M.oscuro, 8, false); });
    for (const e of [ESQ.so, ESQ.se, ESQ.ne, ESQ.no]) { const c = hacia(e, [CX, CY], 3.1), d = un(e, [CX, CY]), t = [-d[1], d[0]]; for (const s of [-2.4, -1.2, 0, 1.2, 2.4]) { const p = [c[0] + t[0] * s, c[1] + t[1] * s]; cyl(Om.parts, p, ZP, .15, .13, .62, Om.M.hormigon, 8, false); cyl(Om.parts, p, ZP + .62, .13, .11, .12, mAmar, 8, false); } } }

  /* 10. de noche: el charco de luz de cada farol, del pabellón y de los surtidores */
  K.charcos(LUCES);

  const g = O.fin(), gm = Om.fin(), root = new THREE.Group(); root.name = 'parque-el-lago'; g.traverse(o => { if (o.isMesh) o.userData.lejos = 3200; }); gm.traverse(o => { if (o.isMesh) o.userData.lejos = 1100; });
  /* los chorros se mueven: la textura corre hacia arriba mientras el estanque está a la vista */
  g.traverse(o => { if (o.isMesh && o.material === mChorro) { o.onBeforeRender = LAGO.animar; o.castShadow = false; } if (o.isMesh && (o.material === mAgua || o.material === mAgua2)) o.castShadow = false; });
  root.add(g); root.add(gm); root.traverse(o => { if (o.isMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  G.scene.add(root); LAGO.group = root; LAGO.tri = O.tri + Om.tri; LAGO.PL = PL; LAGO.prados = PRADOS; LAGO.c = [CX, CY]; LAGO.r = RV; LAGO.z = ZP; LAGO.plaza = plaza;
  return root;
}
