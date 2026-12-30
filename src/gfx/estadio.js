/* ───────── Estadio Hernán Ramírez Villegas y Villa Olímpica (Pereira): el suelo y el entorno ─────────
   El estadio queda fuera del mapa del juego, 3,4 km al occidente de su borde y pegado a la esquina suroccidental del anexo
   del aeropuerto (gfx/matecana.js). Este módulo le pone suelo propio de 10 m a un recuadro de 900 × 600 m (x de -3 980 a
   -3 080, y de 2 160 a 2 760), lo cose al relieve lejano y al anexo —del que toma la parte que se solapa— y dibuja encima
   la Villa Olímpica. El estadio en sí lo levanta estadiogradas.js.

   De dónde sale cada cosa (tools/estadio.py lo junta en estadiodata.js):
   · el suelo: los puntos con cota de la cartografía 1:1.000 del IGAC (vías, bordes de vía, cercas, muros y zonas duras). La
     cancha queda a 1 279,2 m; las canchas múltiples del occidente, en una terraza 4,6 m más abajo; el velódromo, a 1 267 m;
   · velódromo (anillo de pista y tribuna), zonas duras (plaza del norte, andén perimetral, patinódromo), muros, cercas y
     las demás construcciones del recinto: IGAC;
   · calles, casas, canchas y obelisco: OpenStreetMap, corrido 6,5 m al oriente y 6 m al sur, que es lo que le falta aquí
     para casar con el IGAC y con la foto aérea.
   Aproximado: el peralte del velódromo (se deduce del ancho en planta de su anillo), la forma de su tribuna y de las casetas,
   la terraza única de cada grupo de canchas, la escalinata del occidente, el alto de muros y cercas, las luminarias, el
   arbolado, y la franja de 50 a 80 m en que el recuadro se acomoda al relieve lejano. El obelisco es una aguja lisa. */
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise, hash2 } from '../util.js';
import { W, M as META, gzFar } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, cancha, caja, dentro, dlinea, areaP, rnd } from './bloques.js';
import { arbol } from './arboles.js';
import { kit } from './plazasol.js';
import { MAT, USO, tiendeVias, levantaCasas, copas, dmP } from './matecana.js';
import { MAT_DATA as AD } from './matecanadata.js';
import { tiende } from './matecanaeje.js';
import { ESTD as D } from './estadiodata.js';
import { C, Z0, contorno, buildGradas } from './estadiogradas.js';

const X0 = D.x0, Y0 = D.y0, PS = D.paso, NX = D.nx, NY = D.ny, X1 = X0 + (NX - 1) * PS, Y1 = Y0 + (NY - 1) * PS, IA = Math.round((D.ax - X0) / PS), JA = Math.round((D.ay - Y0) / PS);
export const EST = { ready: false, listo: false, group: null, H: null, U: null, wb: null, tri: 0, casas: 0, monte: 0, arboles: 0, focos: 0, puertas: 0,
  sinVia: new Set(), sinManz: new Set() };   /* calles (id de OSM) y manzanas (puesto en la lista) que rehace otro módulo: lobo.js */
/* el anexo del aeropuerto deja de dibujar calles, casas y monte dentro del recuadro: aquí van las del estadio */
MAT.ajeno = (x, y, m) => { const q = m || 0; return x > X0 + q && x < X1 - q && y > Y0 + q && y < Y1 - q; };

const lin = v => Math.pow(clamp(v, 0, 1), 2.2), PI = Math.PI;
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); return a; };
const sinCierre = P => { const a = P[0], b = P[P.length - 1]; return Math.hypot(a[0] - b[0], a[1] - b[1]) < .05 ? P.slice(0, -1) : P; };
const centroP = P => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / P.length, y / P.length]; };
const crece = (P, d) => { const c = centroP(P); return P.map(p => { const l = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] + (p[0] - c[0]) / l * d, p[1] + (p[1] - c[1]) / l * d]; }); };
const ZT = { multi: 1274.6, tenisE: 1273.0, tenisW: 1267.0, velo: 1267.0 };          /* terrazas (IGAC: zonas duras y muros) */
const nivel = (tipo, P) => tipo === 'tenis' ? (centroP(P)[0] < -3665 ? ZT.tenisW : ZT.tenisE) : ZT.multi;
const DURO = new Set(['-3624_2364', '-3640_2364', '-3708_2308']);          /* las tres canchas de tenis de cemento (zonas duras del IGAC) */
const VELO = D.constr['32935'] || [];

/* cota del recuadro: la de la malla que se dibuja (cuadros de 10 m con la diagonal de suroeste a noreste) */
export function sueloEst(x, y) {
  if (MAT.fino) { const z = MAT.fino(x, y); if (z !== undefined) return z; }   /* la avenida al estadio trae su propia malla (avestadio.js) */
  const H = EST.H, fx = clamp((x - X0) / PS, 0, NX - 1.0001), fy = clamp((y - Y0) / PS, 0, NY - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NX + i, a = H[k], d = H[k + NX + 1];
  return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + NX]) * u + (H[k + NX] - a) * v;
}
/* explana: dentro del contorno el suelo toma la cota z; fuera, vuelve al relieve en b metros */
function aplana(P, z, b) {
  const H = EST.H; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  for (let j = Math.max(0, Math.floor((y0 - b - Y0) / PS)); j <= Math.min(NY - 1, Math.ceil((y1 + b - Y0) / PS)); j++) for (let i = Math.max(0, Math.floor((x0 - b - X0) / PS)); i <= Math.min(NX - 1, Math.ceil((x1 + b - X0) / PS)); i++) {
    const x = X0 + i * PS, y = Y0 + j * PS, w = dentro(x, y, P) ? 1 : 1 - smooth(0, b, dlinea(x, y, P, true)); if (w > 0) { const k = j * NX + i; H[k] = lerp(H[k], z, w); } }
}
/* la plataforma del estadio: hasta el andén perimetral (6 m fuera del alero); al oriente, solo hasta las columnas, porque la calle 85 pasa más alta */
const plataforma = () => contorno(g => (g < 40 || g > 320 ? -1 : 6));

/* ───────── antes de construir: suelo, costuras, hueco en el relieve lejano y árboles ───────── */
export function prepEstadio() {
  if (!MAT.listo || !MAT.H) return;
  const hb = b64(D.H), dv = new DataView(hb.buffer), H = EST.H = new Float32Array(NX * NY), U = EST.U = b64(D.U), wb = EST.wb = new Float32Array(NX * NY);
  for (let k = 0; k < NX * NY; k++) H[k] = 1000 + dv.getUint16(k * 2, true) / 10;
  /* terrazas de las canchas y del velódromo, y la plataforma del estadio */
  for (const t in D.canchas) for (const P of D.canchas[t]) aplana(crece(P, 2), nivel(t, P), 5);
  if (VELO[0]) aplana(VELO[0].P, ZT.velo, 6);
  aplana(plataforma(), Z0 - .12, 9);
  /* costuras: con el relieve lejano por fuera y con el anexo del aeropuerto por dentro; lo que se solapa pasa al anexo */
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, anexo = i >= IA && j >= JA, ka = (j - JA) * AD.nx + (i - IA);
    const w = anexo ? smooth(0, 80, X1 - x) * smooth(0, 80, Y1 - y) : smooth(0, 50, x - X0) * smooth(0, 60, y - Y0) * (i < IA ? smooth(0, 80, Y1 - y) : 1) * (j < JA ? smooth(0, 80, X1 - x) : 1);
    H[k] = lerp(anexo ? MAT.H[ka] : gzFar(x, y), H[k], w); wb[k] = w;
    if (anexo) { MAT.H[ka] = H[k]; if (w > .5) MAT.U[ka] = U[k]; else U[k] = MAT.U[ka]; }
  }
  (W.pads = W.pads || []).push({ x0: X0, y0: Y0, x1: X1, y1: Y1, top: (x, y) => sueloEst(x, y), cut: (x, y) => sueloEst(x, y) });
  /* el relieve lejano pierde los triángulos del recuadro: los tapa esta malla o la del anexo */
  if (TERR.far) { const g = TERR.far.geometry, p = g.attributes.position, ix = g.index.array, out = [], en = q => { const x = p.getX(q), y = -p.getZ(q); return x > X0 - 1 && x < X1 + 1 && y > Y0 - 1 && y < Y1 + 1; };
    for (let k = 0; k < ix.length; k += 3) if (!(en(ix[k]) && en(ix[k + 1]) && en(ix[k + 2]))) out.push(ix[k], ix[k + 1], ix[k + 2]);
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); }
  siembra();
  EST.listo = true;
}

/* ───────── arbolado: el del mapa, el del recinto y el de los solares de alrededor ───────── */
function siembra() {
  const R = rnd(8085), vias = D.vias.map(v => dmP(v, 5)), cercaVia = (x, y, d) => { for (const P of vias) if (dlinea(x, y, P, false) < d) return true; return false; };
  const casas = D.casas.map(c => { const P = [[c[1] / 10, c[2] / 10]]; for (let k = 3; k < c.length; k += 2) P.push([P[P.length - 1][0] + c[k] / 10, P[P.length - 1][1] + c[k + 1] / 10]); return P; }).concat(D.manz.map(m => m.P)).map(P => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return { P, x0, y0, x1, y1 }; });
  const enCasa = (x, y, m) => { for (const c of casas) if (x > c.x0 - m && x < c.x1 + m && y > c.y0 - m && y < c.y1 + m && (dentro(x, y, c.P) || dlinea(x, y, c.P, true) < m)) return true; return false; };
  const ocup = [plataforma()]; for (const t in D.canchas) for (const P of D.canchas[t]) ocup.push(crece(P, 3)); if (VELO[0]) ocup.push(crece(VELO[0].P, 2)); for (const k in D.constr) for (const e of D.constr[k]) ocup.push(crece(e.P, 2));
  const duras = Object.values(D.duras).map(r => r.map(sinCierre)), enDura = (x, y) => { for (const r of duras) if (dentro(x, y, r[0]) && !r.slice(1).some(h => dentro(x, y, h))) return true; return false; };
  const libre = (x, y) => !ocup.some(P => dentro(x, y, P)) && !enDura(x, y) && !cercaVia(x, y, 6.5);
  let n = 0; const pon = (x, y, h, e) => { arbol(x, y, h, e); n++; };
  for (const p of D.arboles) { const h = 10 + R() * 4, e = R() < .5 ? 'saman' : 'mango'; if (libre(p[0], p[1])) pon(p[0], p[1], h, e); }
  /* dentro del recinto: prados y taludes entre canchas, andenes y plaza */
  const ESP = ['mango', 'saman', 'guayacan', 'almendro', 'ficus', 'yarumo', 'rosado', 'mango'];
  for (let y = Y0 + 70; y < Y1 - 70; y += 13) for (let x = X0 + 70; x < X1 - 70; x += 13) { const px = x + (R() - .5) * 9, py = y + (R() - .5) * 9, r = R(), e = ESP[(R() * ESP.length) | 0], h = 8 + R() * 6;
    if (r > .36 || !dentro(px, py, D.recinto) || !libre(px, py)) continue; pon(px, py, e === 'saman' ? h + 3 : h, e); }
  /* palmas reales en el jardín de la plaza del norte y a los lados de la escalinata */
  { const pl = D.duras['13563']; if (pl && pl[1]) { const hq = sinCierre(pl[1]), c = centroP(hq); for (let k = 0; k < hq.length; k += 9) { const p = hq[k], q = [lerp(p[0], c[0], .22), lerp(p[1], c[1], .22)]; pon(q[0], q[1], 13 + R() * 3, 'real'); } } }
  /* fuera del recinto: árboles de solar y de antejardín donde el mapa no tiene casa ni calle */
  const E2 = ['mango', 'guayacan', 'almendro', 'platano', 'mango', 'yarumo', 'ficus'];
  for (let y = Y0 + 12; y < Y1 - 8; y += 19) for (let x = X0 + 12; x < X1 - 8; x += 19) { const px = x + (R() - .5) * 15, py = y + (R() - .5) * 15, r = R(), e = E2[(R() * E2.length) | 0], h = 6 + R() * 5;
    const i = Math.round((px - X0) / PS), j = Math.round((py - Y0) / PS), u = EST.U[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)];
    if (dentro(px, py, D.recinto) || u === 1 || r > (u === 3 ? .5 : .3) || enCasa(px, py, 2.5) || cercaVia(px, py, 6)) continue; pon(px, py, h, e); }
  EST.arboles = n;
}

/* ───────── la malla del suelo: la parte del recuadro que el anexo no cubre ───────── */
function mallaSuelo(root) {
  const H = EST.H, U = EST.U, wb = EST.wb, h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)], g = new THREE.Group(); g.name = 'suelo-estadio';
  const col = new Float32Array(NX * NY * 3), nor = new Float32Array(NX * NY * 3);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS;
    if (i >= IA && j >= JA && MAT.col) { const ka = ((j - JA) * AD.nx + (i - IA)) * 3; for (let q = 0; q < 3; q++) { col[k * 3 + q] = MAT.col[ka + q]; nor[k * 3 + q] = MAT.nor[ka + q]; } continue; }
    const dzx = (h(i + 1, j) - h(i - 1, j)) / (2 * PS), dzy = (h(i, j + 1) - h(i, j - 1)) / (2 * PS), sl = Math.hypot(dzx, dzy), l = Math.hypot(sl, 1);
    nor[k * 3] = -dzx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = dzy / l;
    let r = 0, gg = 0, b = 0, n = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = USO[U[clamp(j + q, 0, NY - 1) * NX + clamp(i + p, 0, NX - 1)]], w = p || q ? 1 : 3; r += c[0] * w; gg += c[1] * w; b += c[2] * w; n += w; }
    r /= n; gg /= n; b /= n; const u = U[k], nz = vnoise(x / 420, y / 420) * 34 + vnoise(x / 130 + 40, y / 130) * 18, wood = u < 2 ? clamp((sl - .36) * 1.6, 0, .6) : 0, rock = clamp((sl - 1.05) * 1.6, 0, .5);
    r = lerp(lerp(r, 46, wood) + nz * .8, 122, rock); gg = lerp(lerp(gg, 88, wood) + nz, 112, rock); b = lerp(lerp(b, 50, wood) + nz * .5, 98, rock);
    /* hacia el borde, el color del relieve lejano */
    const nf = vnoise(x / 900, y / 900) * .08 + vnoise(x / 2600 + 3, y / 2600) * .08, t = smooth(0, .8, wb[k]);
    col[k * 3] = lerp(lin(.27 + nf), lin(r / 255), t); col[k * 3 + 1] = lerp(lin(.40 + nf), lin(gg / 255), t); col[k * 3 + 2] = lerp(lin(.20 + nf * .6), lin(b / 255), t);
  }
  const CH = 30;
  for (let b0 = 0; b0 < NY - 1; b0 += CH) for (let a0 = 0; a0 < NX - 1; a0 += CH) {
    if (a0 >= IA && b0 >= JA) continue;
    const a1 = Math.min(NX - 1, a0 + CH), b1 = Math.min(NY - 1, b0 + CH), mi = a1 - a0 + 1, mj = b1 - b0 + 1, pos = new Float32Array(mi * mj * 3), no = new Float32Array(mi * mj * 3), co = new Float32Array(mi * mj * 3), idx = []; let zmin = 1e9, zmax = -1e9;
    for (let v = 0; v < mj; v++) for (let u = 0; u < mi; u++) { const k = (b0 + v) * NX + a0 + u, q = (v * mi + u) * 3, z = H[k]; pos[q] = X0 + (a0 + u) * PS; pos[q + 1] = z; pos[q + 2] = -(Y0 + (b0 + v) * PS); for (let e = 0; e < 3; e++) { no[q + e] = nor[k * 3 + e]; co[q + e] = col[k * 3 + e]; } zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
    for (let v = 0; v < mj - 1; v++) for (let u = 0; u < mi - 1; u++) { const k = v * mi + u; idx.push(k, k + 1, k + mi + 1, k, k + mi + 1, k + mi); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.BufferAttribute(no, 3)); ge.setAttribute('color', new THREE.BufferAttribute(co, 3)); ge.setIndex(idx);
    ge.boundingSphere = new THREE.Sphere(new THREE.Vector3(X0 + (a0 + a1) * PS / 2, (zmin + zmax) / 2, -(Y0 + (b0 + b1) * PS / 2)), Math.hypot((a1 - a0) * PS / 2, (b1 - b0) * PS / 2, (zmax - zmin) / 2) + 2);
    const m = new THREE.Mesh(ge, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 0; g.add(m); EST.tri += idx.length / 3;
  }
  root.add(g);
}

/* monte: copas donde el mapa dice bosque o la ladera es muy pendiente, fuera del recinto */
function bosque(root) {
  const H = EST.H, U = EST.U, T = [], h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)];
  for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i, u = U[k]; if (u > 1) continue; const sl = Math.hypot(h(i + 1, j) - h(i - 1, j), h(i, j + 1) - h(i, j - 1)) / (2 * PS), r = hash2(i * 1.31 + 9, j * 2.17);
    if (!(u === 1 ? r < .78 : sl > .5 ? r < .6 : sl > .36 ? r < .25 : r < .012)) continue; const x = X0 + (i + hash2(i * 3.1, j + 7) - .5) * PS, y = Y0 + (j + hash2(i, j * 4.7 + 3) - .5) * PS; if (dentro(x, y, D.recinto) || (EST.sinMonte && EST.sinMonte(x, y))) continue; T.push([x, y, 3.6 + hash2(i * .7, j * .3) * 3.4, hash2(i * 5.3, j * 1.9)]); }
  copas(root, T, sueloEst); EST.monte = T.length; EST.tri += T.length * 20;
}

/* manzanas del IGAC: cada contorno, con sus patios, a la altura de su cubierta; el estilo y el color, por tamaño y al azar */
const TINTE = [[.93, .9, .8], [.84, .78, .62], [.95, .84, .68], [.76, .84, .9], [.9, .74, .68], [.8, .88, .76], [.97, .95, .9], [.84, .72, .56], [.92, .88, .6]].map(c => c.map(lin));
function manzanas(O) {
  let n = 0;
  D.manz.forEach((m, q) => { if (EST.sinManz.has(q)) return; const a = Math.abs(areaP(m.P)), niv = clamp(Math.round(m.h / 3.3), 1, 12), r1 = hash2(q * .37 + 3, 5.1), r2 = hash2(q * .91, 2.3 + q); let sp;
    if (a > 1500 && niv <= 3 && !m.H.length) sp = { n: niv, e: r1 < .5 ? 'nav' : 'blq', r: 'met', m: r2 < .5 ? 'met' : 'gris' };
    else if (niv >= 6) sp = { n: niv, e: r1 < .5 ? 'tor' : 'apt' };
    else if (niv >= 3) sp = { n: niv, e: r1 < .35 ? 'res' : r1 < .7 ? 'apt' : 'lad' };
    else sp = { n: niv, e: 'cas', col: TINTE[(r1 * TINTE.length) | 0], pp: r2 < .62 ? .25 : .9 };
    /* las casas, con cubierta inclinada de teja o de fibrocemento sobre toda la manzana (malla gruesa: son fondo) */
    try { const r = O.edificio(m.P, m.H, sp, q + 11); n++; if (sp.e === 'cas' && r2 < .62) O.cuatroAguas(m.P, m.H, r.zT + .25, O.T[r2 < .26 ? 'teja' : r2 < .46 ? 'fib' : 'gris'], 4, r.cj, { malla: 5, alto: 2.4 }); } catch (_) { /* una planta degenerada no detiene el resto */ } });
  return n;
}

/* ───────── la Villa Olímpica ───────── */
function texturas() {
  const R = rnd(6021), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, T = {};
  T.liso = rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let k = 0; k < 1600; k++) { c.fillStyle = k & 1 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.18)'; c.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); } }));
  /* pista del velódromo, de la cuerda (u = 0) al borde de fuera: franja azul, línea negra de medición, roja de velocistas y azul de fondistas */
  T.velo = rep(tex(256, 64, (c, w, h) => { c.fillStyle = '#b3b0a6'; c.fillRect(0, 0, w, h); for (let k = 0; k < 2600; k++) { c.fillStyle = k & 1 ? 'rgba(60,60,55,.10)' : 'rgba(250,250,240,.10)'; c.fillRect(R() * w, R() * h, 1 + R() * 5, 1 + R() * 2); }
    c.fillStyle = '#3f79b8'; c.fillRect(0, 0, 26, h); c.fillStyle = '#1b1c1e'; c.fillRect(33, 0, 3, h); c.fillStyle = '#b8362c'; c.fillRect(66, 0, 3, h); c.fillStyle = '#2d5fa5'; c.fillRect(120, 0, 3, h); c.fillStyle = 'rgba(245,245,240,.9)'; c.fillRect(w - 8, 0, 4, h); }));
  T.reja = rep(tex(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#eeeeea'; for (let k = 0; k < 4; k++) c.fillRect(k * 16 + 6, 0, 4, h); c.fillRect(0, 6, w, 7); c.fillRect(0, h - 12, w, 7); }));
  T.malla = rep(tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(150,158,150,.95)'; c.lineWidth = 1.6; for (let k = -8; k < 16; k++) { c.beginPath(); c.moveTo(k * 8, 0); c.lineTo(k * 8 + h, h); c.moveTo(k * 8, h); c.lineTo(k * 8 + h, 0); c.stroke(); } c.fillStyle = '#7d857d'; c.fillRect(0, 0, 4, h); c.fillRect(0, 0, w, 4); }));
  T.red = rep(tex(32, 32, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(30,30,30,.9)'; c.lineWidth = 2; c.strokeRect(0, 0, w, h); c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, w, 5); }));
  return T;
}

function villa(root) {
  const O = new Obra('villa-olimpica'), K = kit(O), R = rnd(4127), T = texturas(), DS = THREE.DoubleSide, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o));
  const mCon = std({ map: T.liso, vertexColors: true, side: DS }), mVelo = std({ map: T.velo, side: DS, roughness: .8 }), mReja = std({ map: T.reja, side: DS, alphaTest: .5, roughness: .6 }), mMalla = std({ map: T.malla, side: DS, alphaTest: .45 }), mRed = std({ map: T.red, side: DS, alphaTest: .4 });
  const mPat = std({ color: 0x9aa3a8, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5 }), mAguja = std({ color: 0xe9e7df, roughness: .75 }), mBase = std({ color: 0xb0ada4 });
  const Bc = O.buf(mCon), zs = p => sueloEst(p[0], p[1]), GRIS = [.78, .77, .74], CLARO = [.9, .89, .86], LUCES = [];
  const enPlat = (() => { const P = plataforma(); return (x, y) => dentro(x, y, P); })();
  /* muro sobre una línea: corona a `alto` sobre la cota mayor de sus dos lados y baja hasta la menor */
  const muro = (P, alto, th, col, salta) => { for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .15) continue; const n = Math.max(1, Math.ceil(L / 6));
    for (let q = 0; q < n; q++) { const p = K.mix(a, b, q / n), r = K.mix(a, b, (q + 1) / n); if (salta && salta((p[0] + r[0]) / 2, (p[1] + r[1]) / 2)) continue; const nx = -(b[1] - a[1]) / L * 2.2, ny = (b[0] - a[0]) / L * 2.2, lados = e => [sueloEst(e[0] + nx, e[1] + ny), sueloEst(e[0] - nx, e[1] - ny), sueloEst(e[0], e[1])], zp = lados(p), zr = lados(r);
      Bc.wall(p, r, Math.max(...zp) + alto, Math.max(...zr) + alto, Math.min(...zp) - .5, Math.min(...zr) - .5, th, 3, col); } } };

  /* ── zonas duras del IGAC, tendidas sobre el suelo: plaza del norte, andén perimetral, senderos ── */
  for (const id in D.duras) { const rs = D.duras[id].map(sinCierre), c = centroP(rs[0]), r = Math.hypot(c[0] - C[0], c[1] - C[1]);
    if (id === '11956' || id === '12277' || id === '13566' || id === '13567' || id === '12259' || id === '12260' || id === '14194') continue;      /* pista, banquillos y canchas: van por su cuenta */
    if (rs[0].length < 3) continue; const pat = id === '12310', pl = id === '13563';
    try { tiende(O.bs(pat ? mPat : pl ? O.S.ado : O.S.con), rs[0], rs.slice(1).filter(h => h.length > 2), pat ? .1 : r < 125 ? .09 : .07, (x, y) => [x / 4, y / 4], sueloEst, pl ? 2.5 : 0); } catch (_) { /* un anillo degenerado no detiene el resto */ } }

  /* ── canchas: ocho de baloncesto y dos de voleibol en la terraza del occidente; trece de tenis en las del suroccidente ── */
  { const mats = {}, mc = t => mats[t] || (mats[t] = cancha(t));
    for (const tipo in D.canchas) for (const P of D.canchas[tipo]) { const cj = caja(P), c = centroP(P), z = nivel(tipo, P), duro = tipo === 'tenis' && DURO.has(Math.round(c[0]) + '_' + Math.round(c[1]));
      O.losa(P, null, .08, mc(tipo === 'tenis' ? (duro ? 'azul' : 'tenis') : 'multi'), 0, cj, 6);
      const u = [cj.ux, cj.uy], v = [-cj.uy, cj.ux];
      if (tipo === 'basket') for (const sg of [-1, 1]) { const p = cj.pt(sg * (cj.L / 2 - .2), 0), q = cj.pt(sg * (cj.L / 2 - 1.5), 0); cyl(O.parts, p, z, .09, .09, 3.2, O.M.poste, 6); beam(O.parts, [p[0], p[1], z + 3.1], [q[0], q[1], z + 3.35], .1, .1, O.M.poste, false); box(O.parts, q, z + 2.9, .06, 1.8, 1.05, [u[0] * sg, u[1] * sg], O.M.blanco, false); }
      else { const hn = tipo === 'voley' ? 2.43 : 1.0, h0 = tipo === 'voley' ? 1.4 : 0, wn = tipo === 'voley' ? 4.8 : cj.W / 2 - 1.2, a = cj.pt(0, -wn), b = cj.pt(0, wn); for (const e of [a, b]) cyl(O.parts, e, z, .06, .06, hn + .1, O.M.poste, 6);
        O.buf(mRed, false).quad([a[0], a[1], z + h0 + .08], [b[0], b[1], z + h0 + .08], [b[0], b[1], z + hn], [a[0], a[1], z + hn], [0, 0, Math.round(2 * wn / .5), 0, Math.round(2 * wn / .5), Math.max(1, Math.round((hn - h0) / .5)), 0, Math.max(1, Math.round((hn - h0) / .5))]); }
      void v; } }

  /* ── velódromo: anillo peraltado entre los dos bordes del IGAC, patinódromo dentro y tribuna al occidente ── */
  if (VELO.length > 1) { const ext = sinCierre(VELO[0].P), int = sinCierre(VELO[1].P), n = int.length, zi = ZT.velo + .06, Bv = O.buf(mVelo, false), LP = 7.1;
    const prox = p => { let d = 1e9, o = null; for (let k = 0; k < ext.length; k++) { const a = ext[k], b = ext[(k + 1) % ext.length], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = [a[0] + dx * t, a[1] + dy * t], e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e < d) { d = e; o = q; } } return [o[0], o[1], d]; };
    const Q = int.map(prox), sube = Q.map(q => Math.sqrt(Math.max(LP * LP - q[2] * q[2], 1.3 * 1.3)));
    for (let it = 0; it < 3; it++) { const s2 = sube.slice(); for (let k = 0; k < n; k++) sube[k] = (s2[(k + n - 1) % n] + s2[k] * 2 + s2[(k + 1) % n]) / 4; }
    let s = 0; for (let k = 0; k < n; k++) { const k2 = (k + 1) % n, a = int[k], d = int[k2], b = Q[k], c = Q[k2], L = Math.hypot(d[0] - a[0], d[1] - a[1]), za = zi + sube[k], zc = zi + sube[k2];
      Bv.quad([a[0], a[1], zi], [b[0], b[1], za], [c[0], c[1], zc], [d[0], d[1], zi], [0, s / 6, 1, s / 6, 1, (s + L) / 6, 0, (s + L) / 6]); s += L;
      /* muro de espalda hasta el suelo y baranda */
      Bc.wall([b[0], b[1]], [c[0], c[1]], za + .02, zc + .02, Math.min(zs(b), ZT.velo) - .5, Math.min(zs(c), ZT.velo) - .5, .3, 3, GRIS);
      O.buf(mReja, false).quad([b[0], b[1], za], [c[0], c[1], zc], [c[0], c[1], zc + 1.1], [b[0], b[1], za + 1.1], [0, 0, Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.2)), 0, Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.2)), 1, 0, 1]); }
    /* franja de seguridad por dentro de la cuerda */
    { const cc = centroP(int), ins = int.map(p => { const l = Math.hypot(p[0] - cc[0], p[1] - cc[1]); return [p[0] - (p[0] - cc[0]) / l * 3.2, p[1] - (p[1] - cc[1]) / l * 3.2]; }), Bs = O.bs(O.S.con); for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; Bs.quad([ins[k][0], ins[k][1], zi - .01], [int[k][0], int[k][1], zi - .01], [int[k2][0], int[k2][1], zi - .01], [ins[k2][0], ins[k2][1], zi - .01], [0, 0, 1, 0, 1, 1, 0, 1]); } }
    /* tribuna: gradería de ocho filas que mira al oriente bajo una cubierta metálica (planta y alturas del IGAC, forma supuesta) */
    const tr = (D.constr['32917'] || [])[0];
    if (tr) { const P = tr.P, y0 = Math.min(...P.map(p => p[1])) + 2, y1 = Math.max(...P.map(p => p[1])) - 2, xe = Math.max(...P.map(p => p[0])) - 1, g0 = tr.g, Bg = Bc, nf = 9;
      for (let k = 0; k < nf; k++) { const xa = xe - 1 - k * .85, xb = xa - .85, z = g0 + 1.2 + k * .42; Bg.quad([xb, y0, z], [xa, y0, z], [xa, y1, z], [xb, y1, z], [0, 0, 1, 0, 1, 20, 0, 20], CLARO); Bg.quad([xa, y0, z - .42], [xa, y1, z - .42], [xa, y1, z], [xa, y0, z], [0, 0, 20, 0, 20, .2, 0, .2], GRIS); }
      const xw = xe - 1 - nf * .85, zt = g0 + 1.2 + nf * .42; Bg.wall([xe - 1, y0], [xe - 1, y1], g0 + .8, g0 + .8, g0 - 1, g0 - 1, .25, 3, GRIS); Bg.wall([xw - 1.6, y0], [xw - 1.6, y1], zt + 3.2, zt + 3.2, g0 - 2.5, g0 - 2.5, .3, 3, CLARO);
      for (const y of [y0, y1]) Bg.quad([xw - 1.6, y, g0 - 2], [xe - 1, y, g0 - 2], [xe - 1, y, g0 + .8], [xw - 1.6, y, zt + 3.2], [0, 0, 3, 0, 3, .4, 0, 2], GRIS);
      const Bt = O.buf(O.T.met), za = tr.zm + .2, zb = tr.z + .3; Bt.quad([xw - 2.2, y0 - 1, za], [xe + .5, y0 - 1, zb], [xe + .5, y1 + 1, zb], [xw - 2.2, y1 + 1, za], [0, 0, 3, 0, 3, 20, 0, 20]); Bt.quad([xw - 2.2, y0 - 1, za - .12], [xw - 2.2, y1 + 1, za - .12], [xe + .5, y1 + 1, zb - .12], [xe + .5, y0 - 1, zb - .12], [0, 0, 20, 0, 20, 3, 0, 3]);
      for (let y = y0; y <= y1 + .1; y += (y1 - y0) / 8) { cyl(O.parts, [xe - .6, y], g0 - .5, .14, .14, zb - g0 + .4, O.M.poste, 8); beam(O.parts, [xw - 1.8, y, za - .3], [xe + .3, y, zb - .3], .16, .3, O.M.poste, false); } }
  }

  /* ── las demás construcciones del recinto: casetas, camerinos y bodegas, a la altura que les da el IGAC ── */
  for (const id in D.constr) { if (id === '32935' || id === '32917') continue; D.constr[id].forEach((e, q) => { const n = clamp(Math.round((e.z - e.g) / 3.3), 1, 3), a = Math.abs(caja(e.P).L * caja(e.P).W);
    try { O.edificio(e.P, null, { n, e: a > 150 ? 'blq' : 'bla', r: a > 150 ? 'met' : 'losa', pp: .3 }, q + 3); } catch (_) { /* planta degenerada */ } }); }

  /* ── muros del IGAC: el de contención del occidente (con el hueco de la escalinata), los de las terrazas de tenis y los demás ── */
  const AE = 8.5;          /* medio ancho de la escalinata */
  for (const id in D.muros) { const P = D.muros[id]; if (P.length < 2) continue;
    if (id === '18009') muro(P, .95, .3, CLARO, (x, y) => Math.abs(y - C[1]) < AE + .2);
    else if (id >= '18518' && id <= '18527') { muro(P, .25, .2, GRIS); K.valla(O.buf(mMalla, false), P, 3.4, 1.6, p => zs(p) + .25); }
    else if (id === '18528') muro(P, .7, .3, GRIS);
    else muro(P, id === '17640' ? 2.2 : 1.1, .22, GRIS); }
  /* cercas: reja blanca de 2,3 m */
  for (const id in D.cercas) { const P = D.cercas[id]; if (P.length < 2) continue; K.valla(O.buf(mReja, false), P.filter(p => !enPlat(p[0], p[1])), 2.3, 1.1, zs); }

  /* ── escalinata del occidente: de la plataforma del estadio a la terraza de las canchas ── */
  { const r0 = 109.75, r1 = 119.6, zt = Z0 - .1, pb = [C[0] - r1, C[1]], zb = zs(pb), n = clamp(Math.round((zt - zb) / .165), 4, 40), tr = (r1 - r0) / n, ri = (zt - zb) / n, P = (r, y, z) => [C[0] - r, C[1] + y, z];
    for (let k = 0; k < n; k++) { const ra = r0 + k * tr, rb = ra + tr, z = zt - (k + 1) * ri; Bc.quad(P(rb, -AE, z), P(ra, -AE, z), P(ra, AE, z), P(rb, AE, z), [0, 0, .2, 0, .2, 6, 0, 6], CLARO); Bc.quad(P(ra, AE, z), P(ra, -AE, z), P(ra, -AE, z + ri), P(ra, AE, z + ri), [0, 0, 6, 0, 6, .1, 0, .1], GRIS); }
    Bc.quad(P(r0, -AE, zt), P(r0 - 1.2, -AE, zt), P(r0 - 1.2, AE, zt), P(r0, AE, zt), [0, 0, .4, 0, .4, 6, 0, 6], CLARO);
    for (const sg of [-1, 1]) { Bc.wall([C[0] - r0, C[1] + sg * AE], [C[0] - r1, C[1] + sg * AE], zt + .95, zb + .95, Math.min(zs([C[0] - r0, C[1] + sg * (AE + 1)]), zt) - 2.5, zb - .6, .3, 3, CLARO); }
    for (const y of [-AE / 3, AE / 3]) beam(O.parts, P(r0, y, zt + .9), P(r1, y, zb + .9), .07, .07, O.M.poste, false); }

  /* ── obelisco: aguja lisa de 35 m sobre su pedestal, en la plaza del norte ── */
  if (!EST.sinObelisco) { const p = D.obelisco, z = zs(p), g = new THREE.Group(), base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 1.2, 4, 1), mBase), fuste = new THREE.Mesh(new THREE.CylinderGeometry(.55, 1.9, p[2] - 3.4, 4, 1), mAguja), punta = new THREE.Mesh(new THREE.ConeGeometry(.78, 2.2, 4, 1), mAguja);
    base.position.set(p[0], z + .5, -p[1]); fuste.position.set(p[0], z + 1.1 + (p[2] - 3.4) / 2, -p[1]); punta.position.set(p[0], z + 1.1 + p[2] - 3.4 + 1.1, -p[1]);
    for (const m of [base, fuste, punta]) { m.rotation.y = PI / 4; m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); } g.name = 'obelisco'; g.userData.lejos = 9000; g.traverse(o => { o.userData.lejos = 9000; }); O.extra.push(g); LUCES.push([p[0], p[1], z, 14]); }

  /* ── luminarias: alrededor del estadio, en la plaza y junto a las canchas ── */
  { const lum = (p, h, r) => { if (h > 7) K.luminaria(p, zs(p), K.un(p, C), h, 1.6, O.M.poste); else O.farola(p, h); LUCES.push([p[0], p[1], zs(p), r]); };
    for (let g = 0; g < 360; g += 15) { if (g < 45 || g > 315 || g === 180) continue; const t = g * PI / 180, r = (g > 50 && g < 130) || (g > 230 && g < 310) ? 131 : 107; lum([C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)], 9, 13); }
    const pl = D.duras['13563']; if (pl) { const P0 = sinCierre(pl[0]); for (let k = 0; k < P0.length; k += 22) { const p = P0[k]; if (Math.hypot(p[0] - C[0], p[1] - C[1]) > 132) lum([p[0], p[1]], 5.5, 9); } }
    for (const tipo in D.canchas) D.canchas[tipo].forEach((P, q) => { if (q % 2) return; const cj = caja(P), p = cj.pt(cj.L / 2 + 1.6, cj.W / 2 + 1.2); lum(p, 10, 15); });
    if (VELO[0]) { const ext = sinCierre(VELO[0].P), c = centroP(ext); for (let k = 0; k < ext.length; k += 10) { const p = ext[k], l = Math.hypot(p[0] - c[0], p[1] - c[1]); lum([p[0] + (p[0] - c[0]) / l * 2, p[1] + (p[1] - c[1]) / l * 2], 11, 15); } } }
  K.charcos(LUCES);

  const g = O.fin(); g.traverse(o => { if (o.isMesh && o.userData.lejos === undefined) o.userData.lejos = 5000; }); EST.tri += O.tri; root.add(g);
  void R; void box;
}

export function buildEstadio() {
  if (!EST.listo) return;
  const root = new THREE.Group(); root.name = 'estadio-hrv';
  mallaSuelo(root);
  tiendeVias(root, D.vias.filter(v => !EST.sinVia.has(v[4])), sueloEst, { nombre: '-estadio', corta: EST.corta });
  { const O = new Obra('casas-estadio'); EST.casas = levantaCasas(O, D.casas) + manzanas(O); const g = O.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 6500; }); EST.tri += O.tri; root.add(g); }
  bosque(root);
  villa(root);
  const r = buildGradas(root); EST.tri += r.tri; EST.focos = r.focos.length; EST.puertas = r.puertas;
  if (META.labels) { const L = META.labels, pon = (n, x, y) => { if (!L.some(l => l[0] === n)) L.push([n, x, y, 2]); }; pon('Estadio Hernán Ramírez Villegas', C[0], C[1]); pon('Velódromo', -3706, 2452); pon('Villa Olímpica', -3640, 2330); }
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  G.scene.add(root); EST.group = root; EST.ready = true;
  void TRK;
}
