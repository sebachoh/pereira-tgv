/* ───────── Plaza del Sol, la avenida Simón Bolívar y la estación Milán de Megabús (Dosquebradas) ─────────
   El tramo de la avenida Simón Bolívar entre las dos quebradas, al lado del CC Único: al suroriente, el centro comercial Plaza del
   Sol; al noroccidente, la planta de Postobón (postobon.js), y en el separador, la estación Milán de Megabús. Las plantas y las
   alturas salen de la cartografía 1:1.000 del IGAC (plazasoldata.js); los linderos, el andén de la estación y las vías de servicio,
   de OpenStreetMap; fachadas, cubiertas y colores, de la foto aérea y de las vistas de calle.

   · Avenida: dos calzadas mixtas de dos carriles, los dos carriles de «SOLO BUS» pegados al separador central, sardineles
     amarillos y negros con sus hitos entre unos y otros, separador de prado con palmas reales, andenes de adoquín, luminarias y
     los dos pasos de cebra con semáforo de los extremos de la estación. Los sardineles van donde los da la cartografía.
   · Estación Milán: plataforma de 27,5 m a 95 cm sobre el carril, estructura de acero y cubierta gris, cerramiento de vidrio con
     lamas arriba, banda verde con el nombre, taquilla, rampa con barandas en cada extremo y un articulado en el paradero.
   · Plaza del Sol: el cuerpo de dos pisos en L con su arcada de marcos rojo teja en punta sobre pilastras, locales en planta baja
     y galería arriba; la portada de vidrio con frontón rojo en mitad del frente; la torre de la esquina con el nombre; el bloque
     de la esquina occidental (banco y asadero); el patio cubierto de atrás, las carpas y quioscos rojos de la terraza, el
     parqueadero del frente con su jardinera de palmas y el lote de atrás hasta la quebrada.

   El relieve del juego trae aquí un lomo que no existe y la avenida iba en rampa entre los dos puentes: padPlazaSol deja la
   avenida y los dos lotes a nivel (1.426,3 m), deja las dos quebradas en una vaguada suave y las vías del corredor bajan a ras de suelo.
   Los avisos llevan el nombre en letra de palo, no el logotipo; el sol del emblema se cambia por un disco liso y los locales
   llevan avisos genéricos. Aproximado: el reparto de locales, los colores de las fachadas de atrás, la posición de luminarias,
   carros y sombrillas, y el nivel del lote (el juego va unos 4 m por encima de la cartografía en esta zona). */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META } from '../world.js';
import { G } from './scene.js';
import { caraSem } from './semaforos.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, dentro, dlinea, dseg, caja, bbox } from './bloques.js';
import { arbol } from './arboles.js';
import { Lienzo, PALO } from './coomnes.js';
import { PSOL as D } from './plazasoldata.js';

export const PSO = { ready: false, tri: 0, arboles: 0 };
export const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const tinte = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

/* ───────── ejes de la avenida ─────────
   Origen en el estribo del puente del sur, sobre el eje de la calzada suroriental; s corre hacia el nororiente (hacia Santa Rosa)
   y o crece hacia la izquierda, hacia Postobón. El centro comercial está alineado con la avenida. */
const O0 = [4489.1, 5108.7], DX = .7686, DY = .6398;
export const S = (s, o) => [O0[0] + DX * s - DY * o, O0[1] + DY * s + DX * o];
export const st = (x, y) => { const dx = x - O0[0], dy = y - O0[1]; return [dx * DX + dy * DY, -dx * DY + dy * DX]; };
export const ED = [DX, DY], EN = [-DY, DX], ES = [DY, -DX], EB = [-DX, -DY];
export const R4 = (s0, o0, s1, o1) => [S(s0, o0), S(s1, o0), S(s1, o1), S(s0, o1)];
export const PL = Q => Q.map(q => S(q[0], q[1]));
export const ZA = 1426.3;      /* cota de la avenida y de los dos lotes */
/* sección de la avenida (o): los sardineles de fuera, los separadores de los carriles de bus y la isla central. Del lado de cada
   puente la sección se cierra hasta la de sus tableros (tp: 0 en los puentes, 1 en el tramo). */
const tp = s => sm(s / 16) * sm((135 - s) / 16);
export const kSE = s => lerp(-3.2, -5.6, tp(s)), kNW = s => lerp(19.4, 21.9, tp(s));
const cA1 = s => lerp(2.7, 1.6, tp(s)), cA2 = s => lerp(2.9, 2.2, tp(s)), cA5 = s => lerp(13.3, 13.5, tp(s)), cA6 = s => lerp(13.5, 14.1, tp(s));
const I0 = 6.1, I1 = 9.6, OC = 7.85;
export const FEN = 24.6;      /* la cerca de Postobón, al borde del andén */
const SSE0 = -.2, SSE1 = 135.2, SNW0 = -1.2, SNW1 = 133.2;   /* dónde empalma cada calzada con el tablero de su puente */

/* ───────── cotas ───────── */
const SOLB = D.sol.borde, POSB = D.posto.borde;
const POSA = POSB.slice(1, 22);    /* el lindero de Postobón por la avenida del Ferrocarril y la diagonal 25: ahí manda el relieve de sus calles */
const BS = bbox(SOLB, 7), BP = bbox(POSB, 1);
const BB = [Math.min(BS[0], BP[0]) - 8, Math.min(BS[1], BP[1]) - 8, Math.max(BS[2], BP[2]) + 8, Math.max(BS[3], BP[3]) + 8];
/* las dos quebradas: la del sur (lindero de Plaza del Sol y, pasado el puente, de Postobón) y la que corre por dentro de la cerca
   de Postobón, que pasa bajo la avenida en el puente del norte. Van en una vaguada suave y ancha (12 m), que es lo que la malla
   del relieve, de 6 m, alcanza a dibujar: un canal angosto y hondo salía a parches */
function cauce(Q, hondo, r0, pend, t0, t1) {
  const P = PL(Q), Sa = [0]; for (let k = 1; k < P.length; k++) Sa.push(Sa[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const L = Sa[Sa.length - 1], b = bbox(P, r0 + (hondo + 3) / pend);
  return { P, L, tope(x, y) { if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return 1e9; let bd = 1e9, ba = 0;
    for (let k = 0; k < P.length - 1; k++) { const a = P[k], c = P[k + 1], dx = c[0] - a[0], dy = c[1] - a[1], l2 = dx * dx + dy * dy, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (d < bd) { bd = d; ba = Sa[k] + t * Math.sqrt(l2); } }
    const f = (t0 ? sm(ba / t0) : 1) * (t1 ? sm((L - ba) / t1) : 1); return ZA - hondo * f + Math.max(0, bd - r0) * pend + (1 - f) * 3; } };
}
const QS = cauce([[96, -105.9], [82, -103], [65, -105.9], [50, -91.7], [42, -78.9], [39, -76.4], [24, -74.2], [17, -68.5], [8, -62.2], [1, -53.6], [-3, -36.2], [-6, -1], [-7, 7.5], [-6, 30.3], [-7, 63.5], [-3, 95.2]], 1, 2, .25, 15, 15);
export const QN = cauce([[144, 6.9], [139, 22.8], [133, 30.5], [16, 30.5], [4, 32], [-6.3, 41.6]], .9, 1.5, .22, 6, 0);
function nivel(x, y, z, e) {
  if (x < BB[0] || x > BB[2] || y < BB[1] || y > BB[3]) return z;
  const q = st(x, y), s = q[0], o = q[1]; let w = 0;
  /* el corredor de la avenida, de puente a puente y de la jardinera del centro comercial a la cerca de Postobón */
  if (s > -4 && s < 147 && o > -14 && o < FEN + 6) w = sm((s + 4) / 3) * (1 - sm((s - 135) / 12)) * sm((o + 14) / 6) * (1 - sm((o - FEN) / 6));
  /* Plaza del Sol: el lote entero a nivel; fuera, seis metros de transición */
  if (w < 1 && x > BS[0] && x < BS[2] && y > BS[1] && y < BS[3]) w = Math.max(w, dentro(x, y, SOLB) ? 1 : 1 - sm(dlinea(x, y, SOLB, true) / 6));
  /* Postobón: a nivel desde 18 m adentro del lindero de sus calles (en el lindero manda el relieve de ellas); del lado de la
     quebrada, hasta su orilla, y del lado de la avenida, más allá del puente del norte, la transición va entre el andén y la cerca */
  if (w < 1 && x > BP[0] - 6 && x < BP[2] + 6 && y > BP[1] - 6 && y < BP[3] + 6) { const wi = sm(dlinea(x, y, POSA, false) / 18);
    w = Math.max(w, dentro(x, y, POSB) ? wi * lerp(1, sm((o - 21) / 9), sm((s - 135) / 12)) : wi * (1 - sm(dseg(x, y, POSB[0], POSB[1]) / 6))); }
  const b = z + (ZA - z) * w;
  return Math.min(b, QS.tope(x, y) - e, QN.tope(x, y) - e);
}
/* ¿cae en el lote de Plaza del Sol? (milan.js deja ahí sus edificios, calles de servicio y parqueaderos a este módulo) */
export const enPlazaSol = (x, y) => x > BS[0] && x < BS[2] && y > BS[1] && y < BS[3] && (dentro(x, y, SOLB) || dlinea(x, y, SOLB, true) < 2);
export function padPlazaSol() {
  /* el suelo que se pisa (y la lámina de agua de las quebradas) y, 35 cm más abajo en las vaguadas, el terreno que se dibuja */
  const pad = { x0: BB[0], y0: BB[1], x1: BB[2], y1: BB[3], top: (x, y, z) => nivel(x, y, z, 0), cut: (x, y, z) => nivel(x, y, z, .35), calles: true };
  (W.pads = W.pads || []).push(pad); PSO.pad = pad; PSO.S = S; PSO.st = st;
}

/* ───────── antes de levantar la ciudad ───────── */
export const planta = (p, h, esp, cont) => { const x = Math.round(p[0] * 2) / 2, y = Math.round(p[1] * 2) / 2, ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, null); (cont || PSO).arboles++; };
const enCorredor = (s, o) => s > -1.6 && s < 136 && o > -8.5 && o < FEN;
const PALMAS = [49, 57, 77, 85, 93, 101];
function siembra() {
  const R = rnd(4571);
  /* palmas reales: jardinera del frente del centro comercial y separador central a los dos lados de la estación */
  for (const s of PALMAS) planta(S(s, -6.75), 11 + R() * 3, 'real');
  for (let s = 14; s < 62; s += 8.2) planta(S(s, OC), 8 + R() * 2.5, 'real');
  planta(S(127.5, OC), 8.5, 'real');
  /* jardineras de la portada, materas del andén y la arboleda de la quebrada, del lado del lote */
  for (const s of [64.6, 73.3]) planta(S(s, -15.6), 5.5, 'plumosa');
  for (const s of [52, 60, 79, 87, 95, 103]) planta(S(s + .5, -6.75), .8 + R() * .3, 'duranta');
  for (const [s, o, h, e] of [[-.5, -30, 9, 'guadua'], [.5, -44, 8, 'yarumo'], [4, -56, 9, 'guadua'], [14, -66, 10, 'saman'], [27, -73.5, 8, 'guayacan'], [41, -80, 9, 'guadua'], [48, -92, 10, 'mango'], [57, -101, 9, 'yarumo'], [70, -104.5, 10, 'guadua'], [88, -103.5, 9, 'almendro'], [103, -105.5, 10, 'mango'], [119, -110.5, 9, 'guadua']]) planta(S(s, o), h + R() * 2, e);
  for (const [s, o] of [[17, -9], [28, -9], [119, -11], [124, -30], [124, -70]]) planta(S(s, o), 4.5 + R(), 'ficus');
}
export function prepPlazaSol() {
  if (!PSO.pad || !W.cellPT || !W.bHide) return;
  const caj = (x, y) => x > BB[0] && x < BB[2] && y > BB[1] && y < BB[3];
  const enSol = (x, y) => x > BS[0] && x < BS[2] && y > BS[1] && y < BS[3] && dentro(x, y, SOLB), enPos = (x, y) => x > BP[0] && x < BP[2] && y > BP[1] && y < BP[3] && dentro(x, y, POSB);
  const mio = (x, y) => { if (!caj(x, y)) return false; const q = st(x, y); return enCorredor(q[0], q[1]) || enSol(x, y) || enPos(x, y); };
  let nh = 0; for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && mio(W.bCx[b], W.bCy[b])) { W.bHide[b] = 1; nh++; }
  PSO.ocultos = nh;
  const mias = [], gancho = Q => { Q.park = 1; for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; };
  if (W.ways) W.ways.forEach((Q, i) => { const n = Q.length / 2; if (n < 2 || Q.rio || Q.cls === 3) return;
    /* la quebrada de dentro de la cerca de Postobón: su cauce y su agua los pone postobon.js */
    if (Q.cls === 4) { const q = st(Q[0], Q[1]), r = st(Q[n * 2 - 2], Q[n * 2 - 1]); if (Math.hypot(q[0] - 142, q[1] - 6.9) < 4 && Math.hypot(r[0] + 6, r[1] - 41.6) < 6) { Q.park = 1; mias.push(i); } return; }
    let cor = 0, sol = 0, pos = 0;
    for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (!caj(x, y)) continue; const q = st(x, y);
      /* las rampas de los dos puentes: la avenida pasa ahora a ras de suelo sobre el cauce abierto */
      if (Q.lift && !Q.foot && q[0] > -75 && q[0] < 225 && q[1] > -9 && q[1] < 23) Q.lift[k] = 0;
      if (enCorredor(q[0], q[1])) cor++; if (enSol(x, y) || dlinea(x, y, SOLB, true) < 3) sol++; if (enPos(x, y) || dlinea(x, y, POSB, true) < 3) pos++; }
    if (cor === n || (Q.cls >= 5 && (sol === n || pos === n))) { gancho(Q); mias.push(i); } });
  PSO.vias = mias;
  if (W.junc) for (const J of W.junc) { if (!caj(J.x, J.y)) continue; const q = st(J.x, J.y);
    if (enCorredor(q[0], q[1]) || (enSol(J.x, J.y) && dlinea(J.x, J.y, SOLB, true) > 4) || (enPos(J.x, J.y) && q[1] > FEN + 4 && dlinea(J.x, J.y, POSA, false) > 4)) { J.sinAnden = true; J.plano = true; J.lift = -10; }
    else if (q[0] > -75 && q[0] < 225 && q[1] > -9 && q[1] < 23 && J.lift > 0) J.lift = 0; }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || mio(x, y); }
  { const prev = W.sinSenal; W.sinSenal = (x, y) => { if (prev && prev(x, y)) return true; if (!caj(x, y)) return false; const q = st(x, y); return enCorredor(q[0], q[1]); }; }
  const m = new Mascara(BB[0], BB[1], BB[2], BB[3], 2); m.poli(SOLB, 0); m.poli(POSB, 0); m.poli(R4(-1, -9, 136, FEN + 1), 0); m.aplica(); PSO.mask = m;
  if (META.labels) { const L = META.labels; for (const [n, s, o] of [['Plaza del Sol', 76, -45], ['Estación Milán', 90, OC], ['Postobón', 85, 178]]) if (!L.some(l => l[0] === n)) { const c = S(s, o); L.push([n, Math.round(c[0]), Math.round(c[1]), 2]); } }
  siembra();
}

/* ───────── herramientas comunes con postobon.js ───────── */
export function kit(O) {
  const p3 = (p, z) => [p[0], p[1], z], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], un = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  /* paño vertical de a a b (lo de fuera queda a la derecha), de z0 a su coronación, con la textura en metros */
  const pano = (B, a, b, z0, z1a, z1b, t, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = t || 3; B.quad(p3(a, z0), p3(b, z0), p3(b, z1b), p3(a, z1a), [0, z0 / k, L / k, z0 / k, L / k, z1b / k, 0, z1a / k], col); };
  /* paño por vanos: una vuelta de textura por vano (o una de las nv variantes que traiga), de z0 a z0 + H */
  const vanos = (B, a, b, z0, H, bay, nv, k0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / bay));
    for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), u0 = nv ? ((i + (k0 || 0)) % nv) / nv : 0, u1 = u0 + (nv ? 1 / nv : 1); B.quad(p3(p, z0), p3(q, z0), p3(q, z0 + H), p3(p, z0 + H), [u0, 0, u1, 0, u1, 1, u0, 1]); } return n; };
  /* valla, seto o tapia de alto h sobre una línea del mapa: la textura da una vuelta cada t metros; zf: cota del pie */
  let sr = 0; const valla = (B, P, h, t, zf, th) => { for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 5)), l = L / n;
    for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), zp = zf(p), zq = zf(q); if (th) B.wall(p, q, zp + h, zq + h, zp - .4, zq - .4, th, t); else B.quad(p3(p, zp), p3(q, zq), p3(q, zq + h), p3(p, zp + h), [sr / t, 0, (sr + l) / t, 0, (sr + l) / t, 1, sr / t, 1]); sr += l; } } };
  /* aviso de la calca k centrado en c, mirando hacia nr */
  const rotulo = (Bc, A, k, c, nr, w, h, z0) => { const dx = -nr[1], dy = nr[0], a = [c[0] - dx * w / 2, c[1] - dy * w / 2], b = [c[0] + dx * w / 2, c[1] + dy * w / 2]; Bc.quad(p3(a, z0), p3(b, z0), p3(b, z0 + h), p3(a, z0 + h), A.uv(k)); };
  /* luminaria de calle: poste, brazo hacia dir y su lámpara */
  const luminaria = (p, z, dir, h, largo, mat) => { cyl(O.parts, p, z - .3, .1, .07, h + .3, mat, 8); const e = [p[0] + dir[0] * largo, p[1] + dir[1] * largo]; beam(O.parts, p3(p, z + h - .1), p3(e, z + h + .25), .08, .08, mat, false); box(O.parts, e, z + h + .12, .7, .28, .14, dir, O.M.luz, false); };
  /* de noche: el charco de luz de cada lámpara [x, y, cota, radio] */
  const charcos = LUCES => { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mPool = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mPool.userData.night = .3;
    const pg = new THREE.Group(); for (const q of LUCES) { const m = new THREE.Mesh(new THREE.CircleGeometry(q[3] || 8, 20).rotateX(-Math.PI / 2), mPool); m.position.set(q[0], q[2] + .32, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); O.extra.push(pm); TRK.nightMats = (TRK.nightMats || []).concat([mPool]); };
  return { p3, mix, un, pano, vanos, valla, rotulo, luminaria, charcos };
}
/* lienzo pintado en metros (y desde abajo) sobre Wm × Hm */
export const dib = (w, h, Wm, Hm, f) => tex(w, h, (c, cw, ch) => { const X = x => x / Wm * cw, Y = y => ch - y / Hm * ch, R = (x0, y0, x1, y1, col) => { c.fillStyle = col; c.fillRect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1)); }; f(c, X, Y, R, cw, ch); });
export const ruido = (R, c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4)); } };

/* ───────── materiales y calcas ───────── */
const CRE = '#eadfc3', TER = '#a9483a', BAY = 4.6, HF = 9.2;
function materiales(O) {
  const R = rnd(907), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0 }, o || {}));
  const piso = (map, f) => new THREE.MeshStandardMaterial({ map, roughness: .93, metalness: 0, polygonOffset: true, polygonOffsetFactor: f || -1.5, polygonOffsetUnits: (f || -1.5) * 2 });
  const losas = (base, junta) => rep(tex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 5000, ['rgba(40,40,40,.1)', 'rgba(230,230,220,.08)']); for (let k = 0; k < 10; k++) { c.fillStyle = 'rgba(30,30,30,' + (.03 + R() * .05) + ')'; c.fillRect(R() * w, 0, 10 + R() * 30, h); } c.fillStyle = junta; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 2, h); }));
  /* calzada de losas de concreto (una vuelta, 4,5 m) y carril de bus, más claro */
  M.calz = piso(losas('#77777a', 'rgba(0,0,0,.3)')); M.bus = piso(losas('#9c9a93', 'rgba(0,0,0,.28)')); M.pasto = piso(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5a8c42'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 7000, ['rgba(30,70,25,.22)', 'rgba(160,190,90,.16)', 'rgba(110,90,50,.08)']); })));
  const pint = col => new THREE.MeshStandardMaterial({ color: col, roughness: .85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  M.pint = pint(0xe9e8df); M.pinA = pint(0xd9b422);
  M.cebra = new THREE.MeshStandardMaterial({ roughness: .85, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, map: rep(tex(64, 16, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#e9e8df'; c.fillRect(0, 0, w / 2, h); })) });
  M.solo = new THREE.MeshStandardMaterial({ roughness: .85, alphaTest: .45, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, map: tex(256, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ecebe2'; c.textAlign = 'center'; c.font = '900 92px "Barlow Condensed", "Arial Narrow", sans-serif'; c.save(); c.translate(w / 2, 0); c.scale(1, 2.3); c.fillText('BUS', 0, 92); c.fillText('SOLO', 0, 206); c.restore(); }) });
  /* sardinel amarillo y negro de los carriles de bus (una vuelta, 2 m) */
  M.sard = new THREE.MeshStandardMaterial({ roughness: .8, map: rep(tex(128, 32, (c, w, h) => { c.fillStyle = '#e3bd1c'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1c1e'; c.fillRect(0, 0, w / 2, h); })) });
  M.conc = new THREE.MeshStandardMaterial({ roughness: .95, side: DS, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#aeaba2'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 6000, ['rgba(60,60,55,.1)', 'rgba(235,235,225,.1)']); for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(50,55,45,' + (.05 + R() * .08) + ')'; c.fillRect(R() * w, 0, 6 + R() * 18, h * (.3 + R() * .7)); } })) });
  M.acero = liso(0xaeb2b5, { metalness: .55, roughness: .45 }); M.gris = liso(0x7c8185, { metalness: .4, roughness: .55 }); M.verde = liso(0x2f8f58, { roughness: .6 }); M.neg = liso(0x1d1f22, { roughness: .7 }); M.ama = liso(0xe3bd1c, { roughness: .6 }); M.sem = [liso(0xd0352b, { roughness: .5 }), liso(0xe3bd1c, { roughness: .5 }), liso(0x3fae52, { roughness: .5 })];
  M.vidO = liso(0x24313a, { roughness: .25, metalness: .3 }); M.cris = new THREE.MeshStandardMaterial({ color: 0xa9cdd6, roughness: .1, metalness: .2, transparent: true, opacity: .38, side: DS, depthWrite: false });
  M.lama = new THREE.MeshStandardMaterial({ side: DS, metalness: .4, roughness: .5, map: tex(8, 64, (c, w, h) => { c.fillStyle = '#3a4046'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 11) { c.fillStyle = '#b9bdc0'; c.fillRect(0, y, w, 7); } }) });
  M.busV = liso(0x3fa04c, { roughness: .45, metalness: .2 }); M.cre = liso(0xeadfc3, { side: DS }); M.ter = liso(0xa9483a, { side: DS, roughness: .7 }); M.bla = liso(0xf0efea, { roughness: .6 }); M.sol = liso(0xe07a1c, { roughness: .6 });
  /* fachadas del centro comercial: un vano de 4,6 × 9,2 m. La arcada va recortada (se ve la galería de detrás); la tapia, cerrada */
  const arco = abierto => (c, X, Y, Rr, w, h) => {
    if (abierto) c.clearRect(0, 0, w, h); else { Rr(0, 0, BAY, HF, CRE); ruido(R, c, w, h, 700, ['rgba(90,80,60,.06)', 'rgba(255,255,255,.07)'], 8); }
    c.fillStyle = CRE; c.beginPath(); c.moveTo(X(0), Y(HF)); c.lineTo(X(BAY), Y(HF)); c.lineTo(X(BAY), Y(6.2)); c.lineTo(X(BAY / 2), Y(7.55)); c.lineTo(X(0), Y(6.2)); c.closePath(); c.fill();
    c.fillStyle = TER; c.beginPath(); c.moveTo(X(0), Y(6.64)); c.lineTo(X(BAY / 2), Y(7.99)); c.lineTo(X(BAY), Y(6.64)); c.lineTo(X(BAY), Y(6.2)); c.lineTo(X(BAY / 2), Y(7.55)); c.lineTo(X(0), Y(6.2)); c.closePath(); c.fill();
    Rr(0, 0, .27, 6.5, TER); Rr(BAY - .27, 0, BAY, 6.5, TER); Rr(0, HF - .2, BAY, HF, '#d6c9a8');
    if (abierto) { Rr(.27, 3.5, BAY - .27, 3.92, CRE); Rr(.27, 3.5, BAY - .27, 3.6, TER); for (const y of [4.28, 4.62, 4.96]) Rr(.27, y, BAY - .27, y + .06, '#34383b'); for (let x = .82; x < BAY - .4; x += .87) Rr(x, 3.92, x + .06, 5, '#34383b'); }
    else { Rr(.27, 0, BAY - .27, .8, '#cdbf9f'); c.fillStyle = '#4a4744'; c.beginPath(); c.arc(X(BAY / 2), Y(5.1), X(.24), 0, 6.2832); c.fill(); } };
  M.arc = new THREE.MeshStandardMaterial({ roughness: .85, side: DS, alphaTest: .5, map: dib(256, 512, BAY, HF, arco(true)) });
  M.zig = new THREE.MeshStandardMaterial({ roughness: .85, side: DS, map: dib(256, 512, BAY, HF, arco(false)) });
  /* los locales de detrás de la arcada: cuatro vanos distintos, con vitrina y aviso abajo y puerta y ventana en la galería */
  const AVI = ['#c0392b', '#1f6fb2', '#2e8b57', '#e08a1e'];
  const local = noche => (c, X, Y, Rr, w, h) => { Rr(0, 0, BAY * 4, HF, noche ? '#000' : CRE); if (!noche) ruido(R, c, w, h, 2500, ['rgba(90,80,60,.05)', 'rgba(255,255,255,.06)'], 8);
    for (let k = 0; k < 4; k++) { const x = k * BAY;
      Rr(x + .35, .25, x + BAY - .35, 2.75, noche ? '#ffe6b0' : '#26323a'); if (!noche) { Rr(x + BAY / 2 - .04, .25, x + BAY / 2 + .04, 2.75, '#9aa0a3'); Rr(x + .35, 1.05, x + BAY - .35, 1.1, '#9aa0a3'); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(X(x + .6), Y(2.6), X(1.1), Y(0) - Y(1.7)); }
      Rr(x + .35, 2.85, x + BAY - .35, 3.42, noche ? '#6d5a3a' : AVI[k]); if (!noche) { c.fillStyle = 'rgba(255,255,255,.88)'; c.fillRect(X(x + 1.1 + k * .15), Y(3.24), X(2.1 - k * .12), Y(0) - Y(.2)); }
      Rr(x + .6, 3.95, x + 1.65, 6.05, noche ? '#241c12' : '#5d4838'); Rr(x + 2.2, 4.85, x + 4.05, 6.1, noche ? (k % 2 ? '#ffdf9e' : '#3a3020') : '#2b3841'); if (!noche) Rr(x + 2.2, 6.2, x + 4.05, 6.6, AVI[(k + 2) % 4]); }
    if (!noche) { Rr(0, 0, BAY * 4, .25, '#b9ad92'); Rr(0, 3.42, BAY * 4, 3.95, '#d9cdb0'); } };
  { const m = dib(1024, 512, BAY * 4, HF, local(false)), e = dib(1024, 512, BAY * 4, HF, local(true)); M.loc = new THREE.MeshStandardMaterial({ map: m, emissive: 0xffffff, emissiveMap: e, emissiveIntensity: 0, roughness: .8, side: DS }); M.loc.userData.night = .75; }
  /* el bloque de la esquina: paneles claros, vitrina abajo, paño de vidrio oscuro arriba y cornisa crema */
  const banco = noche => (c, X, Y, Rr, w, h) => { Rr(0, 0, 5.5, HF, noche ? '#000' : '#e4e5e1'); if (!noche) { for (let x = 0; x < 5.5; x += 1.375) Rr(x, 0, x + .03, HF, 'rgba(0,0,0,.18)'); for (const y of [3.3, 4.1, 7.5]) Rr(0, y, 5.5, y + .03, 'rgba(0,0,0,.18)'); }
    Rr(.3, .3, 5.2, 3, noche ? '#ffe9bd' : '#25313a'); Rr(.3, 4.4, 5.2, 7.3, noche ? '#4a4030' : '#1f2a33'); if (!noche) { for (let x = .3; x < 5.2; x += 1.225) { Rr(x, .3, x + .05, 3, '#9aa0a3'); Rr(x, 4.4, x + .05, 7.3, '#59636a'); } Rr(.3, 5.85, 5.2, 5.9, '#59636a'); Rr(0, 8.55, 5.5, HF, CRE); Rr(0, 8.5, 5.5, 8.58, '#c9bc9c'); Rr(0, 0, 5.5, .3, '#9b9a94'); } else Rr(1.6, 4.4, 2.8, 7.3, '#ffdf9e'); };
  { const m = dib(256, 512, 5.5, HF, banco(false)), e = dib(256, 512, 5.5, HF, banco(true)); M.ban = new THREE.MeshStandardMaterial({ map: m, emissive: 0xffffff, emissiveMap: e, emissiveIntensity: 0, roughness: .6, side: DS }); M.ban.userData.night = .6; }
  TRK.nightMats = (TRK.nightMats || []).concat([M.loc, M.ban]);
  return M;
}
function calcas() {
  const A = new Lienzo(1024, 512);
  /* el nombre del centro comercial en letra de palo, con un disco liso en lugar del sol del emblema */
  A.add('sol', 5.4, 2.7, 80, d => { d.c.fillStyle = '#e07a1c'; d.c.beginPath(); d.c.arc(d.X(2.7), d.Y(1.85), .72 * d.sx, 0, 6.2832); d.c.fill(); d.texto('PLAZA DEL SOL', 2.7, .2, .62, '#8a3b2c', '700', PALO); });
  A.add('sol2', 5.6, .8, 80, d => { d.texto('PLAZA DEL SOL', 2.8, .16, .58, '#8a3b2c', '700', PALO); });
  A.add('mega', 6.4, .32, 100, d => { d.rr(0, 0, 6.4, .32, '#2f8f58'); d.texto('MEGABÚS · MILÁN', 3.2, .07, .22, '#f4f6f1', '700', PALO); d.luz(0, 0, 6.4, .32, '#3a3a3a'); });
  A.add('super', 6, .8, 70, d => { d.rr(0, 0, 6, .8, '#c0392b'); d.texto('SUPERMERCADO', 3, .2, .46, '#fdf6e3', '700', PALO); d.luz(0, 0, 6, .8, '#7a7a7a'); });
  A.add('banco', 3.6, .8, 70, d => { d.rr(0, 0, 3.6, .8, '#1f4f8f'); d.texto('BANCO', 1.8, .2, .46, '#f4f6f1', '700', PALO); d.luz(0, 0, 3.6, .8, '#7a7a7a'); });
  A.add('pollo', 4.6, .8, 70, d => { d.rr(0, 0, 4.6, .8, '#c62828'); d.texto('POLLO FRITO', 2.3, .2, .46, '#ffd84a', '700', PALO); d.luz(0, 0, 4.6, .8, '#7a7a7a'); });
  A.add('parq', 2.4, .6, 80, d => { d.rr(0, 0, 2.4, .6, '#1f4f8f'); d.texto('PARQUEADERO', 1.2, .17, .28, '#f4f6f1', '700', PALO); });
  return A;
}

/* ───────── la obra ───────── */
export function buildPlazaSol() {
  if (!PSO.pad || !PSO.mask) return;
  const O = new Obra('plazasol'), SL = O.S, T = O.T, R = rnd(8813), M = materiales(O), A = calcas(), cal = A.mat(.9), K = kit(O), { p3, pano, vanos, rotulo, luminaria } = K; TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const Bc = O.buf(cal, false), LUCES = [], fn = f => (typeof f === 'function' ? f : () => f);
  /* tira de suelo entre los desvíos f0 y f1 (números o funciones de s), de sa a sb */
  const tira = (B, f0, f1, sa, sb, dz, t) => { if (sb <= sa) return; const g0 = fn(f0), g1 = fn(f1), n = Math.max(1, Math.ceil((sb - sa) / 4)), k = t || 4.5, z = ZA + dz;
    for (let i = 0; i < n; i++) { const s0 = lerp(sa, sb, i / n), s1 = lerp(sa, sb, (i + 1) / n), a0 = g0(s0), a1 = g0(s1), b0 = g1(s0), b1 = g1(s1); B.quad(p3(S(s0, a0), z), p3(S(s1, a1), z), p3(S(s1, b1), z), p3(S(s0, b0), z), [a0 / k, s0 / k, a1 / k, s1 / k, b1 / k, s1 / k, b0 / k, s0 / k]); } };
  /* bordillo o murete a lo largo de la avenida por el desvío f */
  const bordillo = (B, f, sa, sb, th, h, t) => { const g = fn(f), n = Math.max(1, Math.ceil((sb - sa) / 4)); for (let i = 0; i < n; i++) { const s0 = lerp(sa, sb, i / n), s1 = lerp(sa, sb, (i + 1) / n); B.wall(S(s0, g(s0)), S(s1, g(s1)), ZA + h, ZA + h, ZA - .25, ZA - .25, th, t || 2); } };
  const murete = (B, a, b, th, h, t) => B.wall(a, b, ZA + h, ZA + h, ZA - .25, ZA - .25, th, t || 2);
  const DZ = .12, Bcz = O.bs(M.calz), Bbs = O.bs(M.bus), Bad = O.bs(SL.ado), Bco = O.bs(SL.con), Bas = O.bs(SL.asf), Bpa = O.bs(M.pasto), Bp = O.bs(M.pint), Bpy = O.bs(M.pinA), Bk = O.buf(M.conc), Bsd = O.buf(M.sard);
  const CRZ = [[64, 67.6], [120, 123.4]];      /* los dos pasos de cebra, en los extremos de la isla de la estación */
  const fuera = (s0, s1) => CRZ.every(c => s1 <= c[0] || s0 >= c[1]);

  /* ── 1. avenida: calzadas, carriles de bus, sardineles, demarcación, separador y andenes ── */
  tira(Bcz, kSE, cA1, SSE0, SSE1, DZ); tira(Bcz, cA6, kNW, SNW0, SNW1, DZ);
  tira(Bbs, cA1, I0, SSE0, SSE1 - .6, DZ); tira(Bbs, I1, cA6, SNW0, SNW1 + .8, DZ);
  tira(Bbs, I0, I1, SSE0, SNW1 + .8, DZ);
  for (const [f0, f1, sa, sb] of [[cA1, cA2, 2, 133], [cA5, cA6, 2, 131]]) for (let s = sa; s < sb; s += 4) { const s1 = Math.min(sb, s + 4); if (!fuera(s - .4, s1 + .4)) continue; const fm = x => (f0(x) + f1(x)) / 2; bordillo(Bsd, fm, s, s1, Math.max(.2, f1(s) - f0(s) - .1), .2, 2); if (tp(s) > .9 && ((s / 4) | 0) % 2 === 0) cyl(O.parts, S(s + 2, fm(s + 2)), ZA + .15, .06, .05, .75, M.ama, 6, false); }
  { const raya = (B, f, sa, sb, an) => tira(B, s => fn(f)(s) - an / 2, s => fn(f)(s) + an / 2, sa, sb, DZ + .02);
    raya(Bp, s => kSE(s) + .3, 2, 133, .12); raya(Bp, s => kNW(s) - .3, 2, 131, .12); raya(Bpy, s => cA1(s) - .22, 2, 133, .12); raya(Bpy, s => cA6(s) + .22, 2, 131, .12);
    for (let s = 4; s < 130; s += 9) if (fuera(s - 1, s + 4)) { raya(Bp, x => (kSE(x) + cA1(x)) / 2, s, s + 3, .12); raya(Bp, x => (cA6(x) + kNW(x)) / 2, s, s + 3, .12); } }
  { const Bz = O.bs(M.cebra), Bs = O.bs(M.solo), zz = ZA + DZ + .03;
    for (const [c0, c1] of CRZ) for (const [f0, f1] of [[kSE, cA1], [cA2, I0], [I1, cA5], [cA6, kNW]]) { const a = fn(f0)(c0) + .25, b = fn(f1)(c0) - .25; Bz.quad(p3(S(c0 + .2, a), zz), p3(S(c1 - .2, a), zz), p3(S(c1 - .2, b), zz), p3(S(c0 + .2, b), zz), [a, 0, a, 1, b, 1, b, 0]); }
    for (const [c0, c1] of CRZ) { tira(Bco, I0, I1, c0, c1, DZ + .01, 3); for (const sq of [c0 - 1.2, c1 + 1.2]) { tira(Bp, cA2(sq) + .2, I0 - .2, sq - .2, sq + .2, DZ + .02); tira(Bp, kSE(sq) + .4, cA1(sq) - .3, sq - .2, sq + .2, DZ + .02); tira(Bp, I1 + .2, cA5(sq) - .2, sq - .2, sq + .2, DZ + .02); tira(Bp, cA6(sq) + .3, kNW(sq) - .4, sq - .2, sq + .2, DZ + .02); } }
    /* «SOLO BUS» antes de la estación, de cara al que llega por cada carril */
    for (const s of [22, 46]) { const oa = cA2(s) + .75, ob = I0 - .75; Bs.quad(p3(S(s, ob), zz), p3(S(s, oa), zz), p3(S(s + 6.6, oa), zz), p3(S(s + 6.6, ob), zz), [0, 0, 1, 0, 1, 1, 0, 1]); }
    for (const s of [116.5, 131.5]) { if (s > 124) continue; const oa = I1 + .75, ob = cA5(s) - .75; Bs.quad(p3(S(s, oa), zz), p3(S(s, ob), zz), p3(S(s - 6.6, ob), zz), p3(S(s - 6.6, oa), zz), [0, 0, 1, 0, 1, 1, 0, 1]); } }
  /* separador de prado con sus bordillos (las palmas van en la siembra) */
  for (const [sa, sb] of [[10, 63.6], [123.8, 131]]) { tira(Bpa, I0 + .2, I1 - .2, sa + .2, sb - .2, .3, 4); bordillo(Bk, I0 + .1, sa, sb, .2, .3); bordillo(Bk, I1 - .1, sa, sb, .2, .3); murete(Bk, S(sa, I0), S(sa, I1), .2, .3); murete(Bk, S(sb, I0), S(sb, I1), .2, .3); }
  /* andén de Postobón: bordillo, adoquín hasta la cerca y sus luminarias; acaba en el cabezal de la quebrada */
  bordillo(Bk, s => kNW(s) + .1, SNW0, 130, .2, .17); tira(Bad, s => kNW(s) + .2, FEN - .15, SNW0, 130, .17, 2);
  murete(Bk, S(130, kNW(130)), S(130, FEN + .2), .25, .9);
  /* costado del centro comercial: bordillo con las entradas de carros (occidente, frente y salida) y la bocacalle del Único */
  for (const [sa, sb] of [[SSE0, 4.5], [11.3, 34.5], [46.5, 109], [116.5, 122]]) bordillo(Bk, s => kSE(s) - .1, sa, sb, .2, .17);
  for (const s of [14, 68, 97]) { luminaria(S(s, FEN - .6), ZA + .17, ES, 9, 2.2, M.acero); LUCES.push([...S(s, 17), ZA, 15]); }
  for (const s of [26, 50.6, 125]) { for (const d of [EN, ES]) luminaria(S(s, OC), ZA + .3, d, 9, 2.4, M.acero); LUCES.push([...S(s, 1), ZA, 14], [...S(s, 15), ZA, 14]); }
  luminaria(S(82, -6.3), ZA + .3, EN, 9, 2.2, M.acero); LUCES.push([...S(82, -2), ZA, 15]);
  /* semáforos de los dos pasos */
  for (const [c0, c1] of CRZ) for (const [s, o, dir] of [[c0 - .9, kSE(c0) - .5, EN], [c1 + .9, kNW(c1) + .5, ES]]) { const p = S(s, o); cyl(O.parts, p, ZA, .09, .07, 5.6, M.gris, 8); const e = [p[0] + dir[0] * 3.6, p[1] + dir[1] * 3.6]; beam(O.parts, p3(p, ZA + 5.4), p3(e, ZA + 5.4), .09, .09, M.gris, false);
    for (const q of [e, [p[0] + dir[0] * .25, p[1] + dir[1] * .25]]) { const zq = q === e ? ZA + 4.75 : ZA + 2.6; box(O.parts, q, zq, .3, .32, .95, ED, M.neg, false); const sg = dir === EN ? -1 : 1; caraSem(q[0] + ED[0] * .155 * sg, q[1] + ED[1] * .155 * sg, [zq + .77, zq + .48, zq + .19], ED[0] * sg, ED[1] * sg); } }

  /* ── 2. estación Milán: isla, plataforma, rampas, estructura, cerramiento, cubierta y taquilla ── */
  { const PH = .95, P0 = 76.5, P1 = 104, zp = ZA + PH, nb = 7, bay = (P1 - P0) / nb, hw = (I1 - I0) / 2, Bz = O.buf(M.conc), Br = O.buf(SL.con, false);
    box(O.parts, S(93.8, OC), ZA - .25, 52.4, I1 - I0, .45, ED, M.conc);                       /* la isla, de paso a paso */
    box(O.parts, S((P0 + P1) / 2, OC), ZA + .2, P1 - P0, I1 - I0, PH - .2, ED, M.conc); box(O.parts, S((P0 + P1) / 2, OC), zp - .03, P1 - P0, I1 - I0 - .5, .05, ED, M.bla, false);
    for (const sd of [-1, 1]) box(O.parts, S((P0 + P1) / 2, OC + sd * (hw - .13)), zp - .025, P1 - P0, .22, .05, ED, M.ama, false);
    for (const [sa, sb] of [[67.9, P0], [112.6, P1]]) { const za = ZA + .2, a0 = S(sa, OC - 1.25), a1 = S(sa, OC + 1.25), b0 = S(sb, OC - 1.25), b1 = S(sb, OC + 1.25), L = Math.abs(sb - sa), inv = sb < sa;
      Br.quad(...(inv ? [p3(b0, zp), p3(a0, za), p3(a1, za), p3(b1, zp)] : [p3(a0, za), p3(b0, zp), p3(b1, zp), p3(a1, za)]), [0, 0, L / 3, 0, L / 3, 1, 0, 1]);
      for (const sd of [-1, 1]) { const a = S(sa, OC + sd * 1.3), b = S(sb, OC + sd * 1.3); Bz.wall(a, b, za, zp, ZA, ZA, .12, 3); beam(O.parts, p3(a, za + 1), p3(b, zp + 1), .05, .05, M.acero, false); beam(O.parts, p3(a, za + .55), p3(b, zp + .55), .04, .04, M.acero, false); for (let q = 0; q <= 4; q++) cyl(O.parts, K.mix(a, b, q / 4), lerp(za, zp, q / 4), .03, .03, 1, M.acero, 6, false); } }
    for (let i = 0; i <= nb; i++) for (const sd of [-1, 1]) cyl(O.parts, S(P0 + .12 + i * (bay - .24 / nb), OC + sd * (hw - .12)), zp, .07, .07, 3, M.acero, 8);
    for (let i = 0; i < nb; i++) { if (i % 3 === 1) continue; const sc = P0 + (i + .5) * bay;      /* uno de cada tres vanos queda abierto: las puertas */
      for (const sd of [-1, 1]) { const c = S(sc, OC + sd * (hw - .12)); box(O.parts, c, zp + .08, bay - .16, .04, 2.05, ED, M.cris, false); box(O.parts, c, zp + .08, bay - .16, .06, .06, ED, M.acero, false); box(O.parts, c, zp + 1.05, bay - .16, .05, .05, ED, M.acero, false); box(O.parts, c, zp + 2.15, bay - .16, .05, .72, ED, M.lama, false); } }
    for (const sq of [P0 + .1, P1 - .1]) { box(O.parts, S(sq, OC - hw + .6), zp + .08, .04, 1, 2.05, ED, M.cris, false); box(O.parts, S(sq, OC + hw - .6), zp + .08, .04, 1, 2.05, ED, M.cris, false); }
    box(O.parts, S((P0 + P1) / 2 + .2, OC), zp + 3, P1 - P0 + 2, 5, .18, ED, M.gris);
    for (const sd of [-1, 1]) { box(O.parts, S((P0 + P1) / 2 + .2, OC + sd * 2.47), zp + 2.7, P1 - P0 + 2, .06, .32, ED, M.verde, false); for (const sq of [83, 97.5]) rotulo(Bc, A, 'mega', S(sq, OC + sd * 2.51), sd > 0 ? EN : ES, 6.4, .32, zp + 2.7); }
    box(O.parts, S(78.4, OC + .55), zp, 2.3, 1.5, 2.35, ED, M.cre); box(O.parts, S(78.4, OC + .55), zp + 1.05, 2.34, 1.54, .85, ED, M.vidO, false); box(O.parts, S(78.4, OC + .55), zp + 2.35, 2.5, 1.7, .1, ED, M.verde, false);
    for (const sq of [82, 90, 98]) box(O.parts, S(sq, OC), zp + 2.94, 1.6, .2, .05, ED, O.M.luz, false);
    LUCES.push([...S(84, OC), ZA, 11], [...S(97, OC), ZA, 11]);
    /* el articulado, parado en el andén del carril de Santa Rosa */
    { const ob = I0 - 1.42, zb = ZA + DZ; for (const [sc, L] of [[84.6, 9.4], [94.4, 8.2]]) { box(O.parts, S(sc, ob), zb + .34, L, 2.5, 2.63, ED, M.busV); box(O.parts, S(sc, ob), zb + 1.55, L - .5, 2.54, .95, ED, M.vidO, false); box(O.parts, S(sc, ob), zb + 2.97, L - .6, 2.1, .16, ED, M.bla, false); for (const d of [-L / 2 + 1.7, L / 2 - 1.7]) box(O.parts, S(sc + d, ob), zb, 1.05, 2.54, .8, ED, M.neg, false); }
      box(O.parts, S(89.8, ob), zb + .5, 1.1, 2.3, 2.4, ED, M.neg); box(O.parts, S(98.55, ob), zb + .9, .08, 2.1, 1.6, ED, M.vidO, false); } }

  /* ── 3. Plaza del Sol: suelos ── */
  const ZT = ZA + 8.5;
  { const L = (Q, dz, mat, t, mx) => O.losa(PL(Q), null, dz, mat, t, null, mx || 5);
    L([[4.5, -5.6], [2.5, -26], [2.5, -36], [6, -51], [12, -60], [22, -66.5], [30, -70.3], [38, -72.2], [44, -75], [54, -87.5], [62, -96], [68, -100.8], [74, -100], [82.5, -98.5], [97, -100.5], [108, -101.5], [114.5, -105.5], [125, -108], [126.5, -101.8], [126.5, -95.5], [121.3, -95.5], [99.2, -95.5], [99.2, -83.3], [67.2, -83.3], [67.2, -41.9], [33.6, -41.9], [33.6, -41.5], [11.8, -41.5], [11.8, -5.6]], .05, SL.asf, 4);
    tira(Bas, -16.4, -7.8, 34, 116.5, .06, 4); tira(Bas, -7.8, s => kSE(s) - .0, 34.5, 46.5, .06, 4); tira(Bas, -7.8, s => kSE(s), 109, 116.5, .06, 4);
    tira(Bad, -20, -16.4, 33.6, 122, .1, 2); tira(Bad, -12, s => kSE(s) - .2, 11.8, 34.5, .1, 2); tira(Bad, -20, -12, 33.6, 34.5, .1, 2); tira(Bad, -16.4, s => kSE(s) - .2, 116.5, 121.6, .1, 2); tira(Bad, -7.8, s => kSE(s) - .2, 64.5, 73.5, .1, 2);
    O.losa(PL([[121.6, -95.5], [124.8, -95.5], [124.8, -31], [122.4, -5.8], [121.6, -5.8]]), null, .1, SL.ado, 2, null, 6); tira(Bad, -52, -41.9, 34, 67.2, .1, 2); tira(Bad, -79, -52, 47, 67.2, .1, 2);
    for (const [sa, sb] of [[47, 64.5], [73.5, 108.5]]) { tira(Bpa, -7.6, s => kSE(s) - .3, sa + .2, sb - .2, .3, 4); bordillo(Bk, -7.7, sa, sb, .2, .3); murete(Bk, S(sa, -7.8), S(sa, kSE(sa) - .2), .2, .3); murete(Bk, S(sb, -7.8), S(sb, kSE(sb) - .2), .2, .3); }
    /* plazas del frente, en batería contra la jardinera, con sus carros */
    for (let s = 47; s <= 108.6; s += 2.5) { if (s > 64.5 && s < 73.5) continue; tira(Bp, -12.6, -7.9, s - .05, s + .05, .08); if (s < 106 && !(s + 2.5 > 64.5 && s < 73.5) && R() < .55) O.carro(S(s + 1.25, -10.2), R() < .6 ? EN : ES, (R() * 97) | 0); }
    for (const [s, o, a, b] of [[9.2, -22, 0, 1], [9.2, -28, 0, -1], [9.2, -34, 0, 1], [16, -46, 1, 0], [22, -46, -1, 0], [28.5, -46, 1, 0], [20, -60.5, .8, -.6], [34, -67, .94, -.34], [41, -70, .94, -.34], [56, -84, .6, -.8], [80, -92.5, 1, 0], [86, -92.5, -1, 0], [92, -92.5, 1, 0], [104, -99.5, 1, 0], [110, -99.8, 1, 0]]) if (R() < .85) O.carro(S(s, o), [DX * a - DY * b, DY * a + DX * b], (R() * 97) | 0);
    for (const [s, o] of [[58, -13], [88, -13], [112, -13], [20, -52], [50, -64], [84, -89], [112, -100]]) { cyl(O.parts, S(s, o), ZA - .2, .09, .06, 7.2, M.acero, 8); box(O.parts, S(s, o), ZA + 6.95, .9, .3, .12, ED, O.M.luz, false); LUCES.push([...S(s, o), ZA, 11]); } }

  /* ── 4. Plaza del Sol: el cuerpo de dos pisos, su arcada y sus cubiertas ── */
  { const Ba = O.buf(M.arc), Bl = O.buf(M.loc), Bz = O.buf(M.zig), Bcr = O.buf(M.cre), Bb = O.buf(M.ban), zig = (a, b) => vanos(Bz, a, b, ZA, HF, BAY);
    /* arcada sobre la línea a→b (lo de fuera a la derecha): marcos, losa de la galería y, tres metros adentro, los locales */
    let kv = 0; const arcada = (a, b) => { const d = K.un(a, b), a2 = [a[0] - d[1] * 3, a[1] + d[0] * 3], b2 = [b[0] - d[1] * 3, b[1] + d[0] * 3]; const n = vanos(Ba, a, b, ZA, HF, BAY); vanos(Bl, a2, b2, ZA, HF, BAY, 4, kv); kv += n + 1;
      Bcr.quad(p3(a, ZA + 3.9), p3(b, ZA + 3.9), p3(b2, ZA + 3.9), p3(a2, ZA + 3.9)); return n; };
    arcada(S(115.6, -20), S(72.1, -20)); arcada(S(65.8, -20), S(33.6, -20));                 /* frente, a los dos lados de la portada */
    arcada(S(121.6, -83.3), S(121.6, -48.7)); arcada(S(121.6, -40.2), S(121.6, -26));          /* costado del Único */
    arcada(S(67.2, -41.9), S(67.2, -83.3)); arcada(S(33.6, -41.9), S(67.2, -41.9));            /* la terraza de atrás */
    zig(S(67.2, -83.3), S(99.2, -83.3)); zig(S(99.2, -83.3), S(99.2, -95.5)); zig(S(99.2, -95.5), S(121.3, -95.5)); zig(S(121.3, -95.5), S(121.6, -83.3));
    zig(S(121.6, -48.7), S(126.2, -48.7)); zig(S(126.2, -48.7), S(126.2, -40.2)); zig(S(126.2, -40.2), S(121.6, -40.2));
    /* cubiertas: lámina gris oscura, el patio central a cuatro aguas, más claro, y los paneles solares del cuerpo del frente */
    { const P = PL([[33.6, -41.9], [67.2, -41.9], [67.2, -83.3], [99.2, -83.3], [99.2, -95.5], [121.3, -95.5], [121.6, -48.7], [126.2, -48.7], [126.2, -40.2], [121.6, -40.2], [121.6, -20], [33.6, -20]]), cj = caja(P);
      O.tapa(P, null, ZT, T.gris, 3, cj); O.tapa(P, null, ZA + .11, SL.con, 2.5, cj); const Pc = R4(71, -80, 100, -46); O.cuatroAguas(Pc, null, ZT + .15, T.met, 2.4, caja(Pc), { alto: 2.3 }); O.tapa(R4(57, -40, 80, -26), null, ZT + .2, T.sol, 8, cj);
      for (const [s, o] of [[44, -31], [92, -31], [108, -62], [110, -88]]) box(O.parts, S(s, o), ZT, 2.6, 1.8, 1.1, ED, M.gris); }
    /* torre de la esquina, con el nombre hacia la avenida y hacia el Único */
    { const zt = ZA + 11, P = [[115.6, -26], [121.7, -26], [121.7, -20], [115.6, -20]], Q = PL(P); for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4]; pano(Bcr, a, b, ZA, zt, zt, 3); }
      O.tapa(Q, null, zt - .15, T.losa, 8, caja(Q)); for (const [s, o] of P) box(O.parts, S(s, o), ZA, .5, .5, 6.5, ED, M.ter); box(O.parts, S(118.65, -23), zt, 6.5, 6.4, .22, ED, M.ter);
      rotulo(Bc, A, 'sol', S(118.65, -19.94), EN, 5.4, 2.7, ZA + 7.8); rotulo(Bc, A, 'sol', S(121.76, -23), ED, 5.4, 2.7, ZA + 7.8);
      rotulo(Bc, A, 'super', S(121.68, -62), ED, 6, .8, ZA + 5.9); LUCES.push([...S(124.5, -62), ZA, 9]); }
    /* portada: machones y frontón rojos, paño de vidrio y cubierta a dos aguas */
    { const s0 = 65.8, s1 = 72.1, sc = (s0 + s1) / 2, of = -16.8, ze = ZA + 8.6, zr = ZA + 10.8, Bv = O.buf(T.vid), Bt = O.buf(T.roja);
      for (const s of [s0 + .25, s1 - .25]) box(O.parts, S(s, -18.4), ZA, .5, 3.2, 8.6, ED, M.ter);
      const a = S(s1 - .5, of), b = S(s0 + .5, of), L = s1 - s0 - 1; Bv.quad(p3(a, ZA + .1), p3(b, ZA + .1), p3(b, ZA + 7.4), p3(a, ZA + 7.4), [0, 0, L / 1.4, 0, L / 1.4, 7.3 / 1.6, 0, 7.3 / 1.6]);
      Bv.tri(p3(S(s1 - .3, of), ze), p3(S(s0 + .3, of), ze), p3(S(sc, of), zr - .35), [0, 0, 4, 0, 2, 1.4]);
      box(O.parts, S(sc, of + .02), ZA + 7.4, s1 - s0, .3, 1.2, ED, M.cre); rotulo(Bc, A, 'sol2', S(sc, of + .19), EN, 5.6, .8, ZA + 7.6);
      beam(O.parts, p3(S(s0 - .2, of), ze - .1), p3(S(sc, of), zr), .45, .42, M.ter); beam(O.parts, p3(S(s1 + .2, of), ze - .1), p3(S(sc, of), zr), .45, .42, M.ter);
      Bt.quad(p3(S(s0 - .3, of + .3), ze), p3(S(sc, of + .3), zr + .2), p3(S(sc, -23), zr + .2), p3(S(s0 - .3, -23), ze), [0, 0, 1.6, 0, 1.6, 2.6, 0, 2.6]); Bt.quad(p3(S(sc, of + .3), zr + .2), p3(S(s1 + .3, of + .3), ze), p3(S(s1 + .3, -23), ze), p3(S(sc, -23), zr + .2), [0, 0, 1.6, 0, 1.6, 2.6, 0, 2.6]);
      Bcr.tri(p3(S(s0, -23), ze), p3(S(s1, -23), ze), p3(S(sc, -23), zr + .1)); box(O.parts, S(sc, -18.4), ZA - .1, s1 - s0 + 2, 3.6, .22, ED, M.conc, false);
      LUCES.push([...S(sc, -14), ZA, 9]); }
    /* bloque de la esquina occidental: banco y asadero */
    { const P = [[11.8, -41.5], [33.6, -41.5], [33.6, -12], [11.8, -12]], Q = PL(P), zc = ZA + HF;
      vanos(Bb, S(33.6, -12), S(11.8, -12), ZA, HF, 5.5); vanos(Bb, S(11.8, -12), S(11.8, -41.5), ZA, HF, 5.5); vanos(Bb, S(33.6, -20), S(33.6, -12), ZA, HF, 5.5); zig(S(11.8, -41.5), S(33.6, -41.5));
      O.tapa(Q, null, zc - .25, T.losa, 8, caja(Q)); box(O.parts, S(22.7, -27), zc - .25, 9, 6, 1.4, ED, M.cre); box(O.parts, S(22.7, -27), zc + 1.15, 9.4, 6.4, .2, ED, M.ter);
      rotulo(Bc, A, 'banco', S(17.3, -11.93), EN, 3.6, .8, ZA + 3.25); rotulo(Bc, A, 'pollo', S(28.1, -11.93), EN, 4.6, .8, ZA + 3.25); rotulo(Bc, A, 'parq', S(11.73, -38), EB, 2.4, .6, ZA + 3.3); LUCES.push([...S(22, -8.5), ZA, 9]); }
    /* marquesina blanca del costado del Único y escalera metálica de la galería */
    box(O.parts, S(123.2, -67), ZA + 3.2, 3, 30, .14, ED, M.bla); for (let o = -81; o <= -53; o += 7) cyl(O.parts, S(124.5, o), ZA, .06, .06, 3.2, M.acero, 6);
    { const a = S(123, -27.5), b = S(123, -36.5); beam(O.parts, p3(a, ZA + .2), p3(b, ZA + 3.9), 1.3, .14, M.gris); for (const ds of [-.65, .65]) { const a2 = S(123 + ds, -27.5), b2 = S(123 + ds, -36.5); beam(O.parts, p3(a2, ZA + 1.2), p3(b2, ZA + 4.9), .05, .05, M.neg, false); } } }

  /* ── 5. terraza de atrás: carpas y quioscos rojos, el quiosco redondo y las sombrillas ── */
  O.cobertizo(R4(46.3, -49.8, 67, -42.2), { m: 'roja', h: 3.3, paso: 5.2 }); O.cobertizo(R4(58.1, -76.5, 67, -65.7), { m: 'roja', h: 3.3, paso: 5.4 });
  { const c = S(43.5, -47); cyl(O.parts, c, ZA - .1, 3, 3, 2.9, M.cre, 20); cyl(O.parts, c, ZA + 2.8, 3.7, .15, 1.6, M.ter, 20); }
  for (const k in D.sol.sueltos) { const P = D.sol.sueltos[k].map(p => [p[0], p[1]]); if (P.length >= 3) O.kiosco(P, { m: 'roja', h: 2.6, barra: true, madera: false }); }
  for (const [s, o] of [[38, -55], [43, -60.5], [50, -55.5], [55, -70.5], [49.5, -73], [61, -60]]) { const p = S(s, o); cyl(O.parts, p, ZA, .03, .03, 2.3, M.acero, 6, false); cyl(O.parts, p, ZA + 2.1, 1.5, .05, .5, M.ter, 10); box(O.parts, p, ZA, .9, .9, .72, ED, M.bla, false); }

  K.charcos(LUCES);
  const g = O.fin(); G.scene.add(g); PSO.group = g; PSO.tri = O.tri; PSO.luces = LUCES.length; PSO.ready = true;
}
