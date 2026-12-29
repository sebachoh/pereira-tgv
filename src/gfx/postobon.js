/* ───────── Postobón (Dosquebradas) ─────────
   La planta de gaseosas de la avenida Simón Bolívar, frente a Plaza del Sol y al otro lado de la estación Milán: un lote de unas
   seis hectáreas entre la avenida, la quebrada, la avenida del Ferrocarril y la diagonal 25. Comparte ejes, nivel y datos con
   plazasol.js (plazasoldata.js: cartografía 1:1.000 del IGAC y vías de servicio de OpenStreetMap).

   · La nave: la planta escalonada del IGAC con su cubierta en diente de sierra de fibrocemento oscuro, de cumbreras norte–sur
     (el perfil sale de las cotas de coronación de la fachada sur), el cuerpo bajo de los muelles al oriente con su marquesina,
     portones al patio de maniobras del sur y el nombre en letra azul de palo.
   · Alrededor: oficinas entre árboles, bodegas del rincón occidental, anexos y tanques, portería de la diagonal 25, la vía
     perimetral, el patio de maniobras con remolques, el parqueadero del frente y, entre este y la avenida, la quebrada a cielo
     abierto que corre por dentro de la cerca hasta pasar bajo el puente.
   · Cerramiento: malla sobre postes de concreto con seto recortado por la avenida y por la del Ferrocarril (Street View, 2024), tapia blanca
     de zócalo azul por la diagonal 25, y malla por la quebrada. Prados con árboles y el monte del rincón de la quebrada.

   Aproximado: los colores y portones de la nave (apenas se ve desde la calle), la posición de remolques, camiones, carros, postes
   de alumbrado y árboles, la torre de comunicaciones (se ve desde la avenida; su sitio exacto no está en los datos) y el nivel:
   el lote real sube unos 2 m de la avenida a la nave y aquí va todo a 1.426,3 m. El aviso es el nombre en letra de palo, no el
   logotipo, y el mural de la caseta de la avenida se cambia por un paño azul liso. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, rnd, dentro, dlinea, caja, bbox, suelo, areaP } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { aguaLejos } from './rios.js';
import { PSOL as D } from './plazasoldata.js';
import { PSO, S, st, PL, R4, ZA, FEN, QN, ED, EN, ES, planta, kit, dib, ruido, rep } from './plazasol.js';

export const POSTO = { ready: false, tri: 0, arboles: 0 };
const P = D.posto, POSB = P.borde, xy = Q => Q.map(p => [p[0], p[1]]);
const limpio = Q => { const o = []; for (const p of Q) { const l = o[o.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > .15) o.push([p[0], p[1]]); } if (o.length > 2 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < .15) o.pop(); return o; };
const suave = (Q, it) => { let A = xy(Q); for (let k = 0; k < (it === undefined ? 2 : it); k++) { const B = [A[0]]; for (let i = 0; i < A.length - 1; i++) { const a = A[i], b = A[i + 1]; B.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } B.push(A[A.length - 1]); A = B; } return A; };

/* ───────── la nave: planta escalonada (del IGAC, a escuadra) y perfil de la cubierta ─────────
   PERF: altura de la cubierta sobre el patio a lo largo de la fachada sur (x, m); las cumbreras corren de sur a norte */
const NAVE = [[4388.5, 5239], [4481, 5239], [4481, 5270], [4501, 5270], [4501, 5342.6], [4481, 5342.6], [4481, 5365], [4464.6, 5365], [4464.6, 5379.5], [4433.5, 5379.5], [4433.5, 5349], [4419, 5349], [4419, 5320], [4388.5, 5320]];
const PERF = [[4388.5, 6.5], [4408.8, 8.3], [4417.2, 10.2], [4421.6, 8.9], [4432.1, 10.2], [4436.5, 8.8], [4447.2, 10.1], [4451.6, 9], [4466.6, 7.8], [4477.3, 8.8], [4481, 7.8]];
const HE = 7.2, YS = 5239, XE = 4481;      /* cuerpo de los muelles, fachada sur y la línea entre los dos cuerpos */
const alto = x => { if (x <= PERF[0][0]) return PERF[0][1]; for (let k = 1; k < PERF.length; k++) if (x <= PERF[k][0]) return lerp(PERF[k - 1][1], PERF[k][1], (x - PERF[k - 1][0]) / (PERF[k][0] - PERF[k - 1][0])); return PERF[PERF.length - 1][1]; };
const yN = x => x < 4419 ? 5320 : x < 4433.5 ? 5349 : x < 4464.6 ? 5379.5 : 5365;
/* patio de maniobras del sur y franja de los muelles; la vía perimetral, en una sola línea */
const PATIO = [[4376, 5216], [4420, 5213.5], [4472, 5216], [4502, 5221], [4524, 5236], [4540, 5256], [4540, 5336], [4522, 5350], [4501, 5350], [4501, 5270], [4481, 5270], [4481, 5239], [4388.5, 5239], [4376, 5239]];
const MU = xy(P.muros[14083]), TAPIA1 = MU.slice(0, 13), TAPIA2 = MU.slice(13);
const REMOLQUES = [21752, 21754, 21757, 21758, 21760], TANQUES = [21801, 21825];
const EDIF = { 19046: { n: 1, e: 'nav', r: 'cua', m: 'fib' }, 19048: { n: 1, e: 'blq', r: 'gris' }, 19049: { n: 1, e: 'blq', r: 'gris' }, 19055: { n: 1, e: 'blq', r: 'gris' }, 21731: { n: 1, e: 'bla', r: 'losa' }, 21737: { n: 1, e: 'bla', r: 'losa' },
  21772: { n: 1, e: 'blq', r: 'gris' }, 21779: { n: 1, e: 'bla', r: 'cua', m: 'gris' }, 21785: { n: 1, e: 'bla', r: 'gris' }, 21793: { n: 1, e: 'bla', r: 'gris' }, 21834: { n: 2, e: 'nav', r: 'met' }, 21842: { n: 2, e: 'nav', r: 'met' },
  21847: { n: 1, e: 'blq', r: 'gris' }, 21857: { n: 1, e: 'nav', r: 'met' }, 22285: { n: 1, e: 'bla', r: 'losa' } };
let _vias = null;
function vias() {
  if (_vias) return _vias; const V = k => xy(P.vias[k]), une = (...L) => { const o = []; for (const Q of L) for (const p of Q) { const l = o[o.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 1) o.push(p); } return o; };
  _vias = [[suave(une(V(817318357).slice(4), V(817318359), V(817318356), V(817318355))), 3.5], [suave(V(817318358)), 3.5], [suave(V(1008065422)), 3], [suave(V(1008065424)), 2.5]]; return _vias;
}
/* cerca de la quebrada y del rincón occidental, dos metros adentro del lindero, hasta el arranque de la tapia */
const CERCA_Q = () => PL([[4, FEN], [4.2, 60], [5.5, 106], [-6.5, 121], [-25.5, 126.9], [-53.5, 130.9], [-78, 141.5], [-85.8, 157.6], [-73.7, 192.2], [-76, 215]]).concat([MU[0]]);

/* ───────── antes de levantar la ciudad: los árboles ───────── */
const BOSQ = ['yarumo', 'guadua', 'saman', 'mango', 'ceiba', 'guayacan', 'almendro', 'guadua'], PRADO = ['mango', 'almendro', 'guayacan', 'rosado', 'saman', 'ficus'], JARD = ['mango', 'saman', 'real', 'ficus', 'guayacan', 'rosado'];
export function prepPostobon() {
  if (!PSO.pad || !PSO.mask || !W.cellPT) return;
  const R = rnd(7719), bb = bbox(POSB, 0), OB = [], RING = vias(), ob = (Q, m) => OB.push({ P: Q, m, b: bbox(Q, m) });
  ob(NAVE, 6); ob(PATIO, 4); for (const k in P.sueltos) ob(limpio(P.sueltos[k]), 4.5); for (const k in P.duras) ob(limpio(P.duras[k]), 3); ob(R4(146, 25, 153, 29.5), 4);
  const libre = (x, y) => { if (!dentro(x, y, POSB) || dlinea(x, y, POSB, true) < 4) return false; const q = st(x, y); if (q[1] < FEN + 3 || (q[0] > 12 && q[0] < 113 && q[1] > 37.5 && q[1] < 70)) return false;
    if (dlinea(x, y, QN.P, false) < 5.5 || dlinea(x, y, MU, false) < 3) return false; for (const [Q, hw] of RING) if (dlinea(x, y, Q, false) < hw + 3) return false;
    for (const o of OB) if (x > o.b[0] && x < o.b[2] && y > o.b[1] && y < o.b[3] && (dentro(x, y, o.P) || dlinea(x, y, o.P, true) < o.m)) return false; return true; };
  for (let gy = bb[1]; gy < bb[3]; gy += 7) for (let gx = bb[0]; gx < bb[2]; gx += 7) { const x = gx + R() * 5.5, y = gy + R() * 5.5, u = R(), v = R(), w = R(); if (!libre(x, y)) continue; const q = st(x, y);
    const bosque = q[0] < 10 && q[1] > 98, ofi = x > 4528 && y > 5222 && y < 5305, p = bosque ? .9 : ofi ? .6 : .3; if (u > p) continue;
    const L = bosque ? BOSQ : ofi ? JARD : PRADO; planta([x, y], (bosque ? 9 : 6.5) + v * (bosque ? 6 : 4.5), L[(w * L.length) | 0], POSTO); }
  /* guaduales y árboles de la orilla de la quebrada, entre el cauce y el murete del parqueadero */
  [[22, 'guadua'], [36, 'guadua'], [51, 'yarumo'], [66, 'guadua'], [80, 'mango'], [95, 'guadua'], [110, 'guadua'], [122, 'almendro']].forEach(([s, e], k) => planta(S(s, 34.6), 8.5 + (k % 3) * 1.4, e, POSTO));
}

/* ───────── materiales y calcas ───────── */
function materiales(O) {
  const R = rnd(331), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0 }, o || {}));
  /* muro de la nave: una vuelta cada 6 m y 13 m de alto (el primero, bajo tierra): zócalo de concreto, franja azul y lámina clara */
  M.nave = new THREE.MeshStandardMaterial({ roughness: .8, side: DS, map: rep(dib(256, 512, 6, 13, (c, X, Y, Rr, w, h) => { Rr(0, 0, 6, 13, '#d7d9d3'); for (let x = 0; x < 6; x += .25) { Rr(x, 3.7, x + .03, 13, 'rgba(0,0,0,.13)'); Rr(x + .12, 3.7, x + .15, 13, 'rgba(255,255,255,.16)'); }
    for (let k = 0; k < 12; k++) { c.fillStyle = 'rgba(70,70,60,' + (.03 + R() * .05) + ')'; c.fillRect(R() * w, Y(13), 4 + R() * 12, (Y(4) - Y(13)) * (.3 + R() * .7)); } Rr(0, 0, 6, 3.4, '#b9b7ae'); ruido(R, c, w, h, 1200, ['rgba(60,60,55,.07)', 'rgba(255,255,255,.06)'], 6); Rr(0, 0, 6, 1.25, '#8f8d85'); Rr(0, 3.4, 6, 3.72, '#1c4fa0'); Rr(0, 0, .14, 13, 'rgba(0,0,0,.12)'); })) });
  /* cubierta de fibrocemento oscuro: las ondas bajan por el faldón */
  M.techo = new THREE.MeshStandardMaterial({ roughness: .9, side: DS, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#62645f'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x + 4, 0, 2, h); }
    for (let k = 0; k < 26; k++) { c.fillStyle = k % 5 ? 'rgba(30,34,28,' + (.08 + R() * .14) + ')' : 'rgba(190,190,180,.16)'; c.fillRect(((R() * 8) | 0) * 32, ((R() * 4) | 0) * 64, 32, 64); } for (let y = 0; y < h; y += 64) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, y, w, 2); } })) });
  /* malla eslabonada sobre postes de concreto (una vuelta, 2,5 m), seto recortado y tapia blanca de zócalo azul */
  M.malla = new THREE.MeshStandardMaterial({ roughness: .7, side: DS, alphaTest: .42, map: rep(tex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(150,156,158,.95)'; c.lineWidth = 2.2; for (let k = -h; k < w + h; k += 13) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h, h); c.stroke(); c.beginPath(); c.moveTo(k + h, 0); c.lineTo(k, h); c.stroke(); }
    c.fillStyle = '#9a9c98'; c.fillRect(0, 0, w, 7); c.fillRect(0, h - 10, w, 10); c.fillStyle = '#b3b1a8'; c.fillRect(0, 0, 14, h); })) });
  M.seto = new THREE.MeshStandardMaterial({ roughness: .95, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#2f5d2a'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 2600, ['rgba(20,50,18,.5)', 'rgba(90,140,60,.4)', 'rgba(50,95,40,.5)'], 5); })) });
  const tapia = (alta, baja) => new THREE.MeshStandardMaterial({ roughness: .9, side: DS, map: rep(dib(64, 128, 2, 2.6, (c, X, Y, Rr, w, h) => { Rr(0, 0, 2, 2.6, alta); ruido(R, c, w, h, 300, ['rgba(60,60,50,.07)', 'rgba(255,255,255,.07)'], 5); Rr(0, 0, 2, .75, baja); Rr(0, 2.5, 2, 2.6, '#9c9a92'); Rr(0, 0, .04, 2.6, 'rgba(0,0,0,.1)'); })) });
  M.tapia = tapia('#ecebe4', '#1c4fa0');
  M.puerta = new THREE.MeshStandardMaterial({ roughness: .6, metalness: .3, map: tex(32, 64, (c, w, h) => { c.fillStyle = '#8b9196'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, y, w, 1); } }) });
  M.conc = liso(0xaaa79e, { roughness: .95 }); M.neg = liso(0x1d1f22, { roughness: .7 }); M.bla = liso(0xeeeeea, { roughness: .55 }); M.azul = liso(0x1c4fa0, { roughness: .6 }); M.acero = liso(0xaeb2b5, { metalness: .5, roughness: .45 }); M.gris = liso(0x7c8185, { metalness: .4, roughness: .55 });
  M.rojo = liso(0xc23a2b, { roughness: .6 }); M.furgon = liso(0xe9e9e6, { roughness: .5, metalness: .1 }); M.lona = liso(0x2a5fb0, { roughness: .7, side: DS });
  M.pint = new THREE.MeshStandardMaterial({ color: 0xe9e8df, roughness: .85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  O.T.pazul = O.T.pazul || liso(0x2a5fb0, { roughness: .6, metalness: .2, side: DS });
  return M;
}
function calcas() {
  const A = new Lienzo(1024, 256);
  A.add('posto', 14, 2.6, 56, d => { d.texto('POSTOBÓN', 7, .34, 2.05, '#1c4fa0', '700', PALO); });
  A.add('posto2', 4.6, .8, 80, d => { d.rr(0, 0, 4.6, .8, '#1c4fa0'); d.texto('POSTOBÓN', 2.3, .19, .5, '#f4f6f1', '700', PALO); d.luz(0, 0, 4.6, .8, '#7a7a7a'); });
  A.add('venta', 4.2, .6, 80, d => { d.rr(0, 0, 4.2, .6, '#f4f6f1'); d.texto('PUNTO DE VENTA', 2.1, .16, .34, '#1c4fa0', '700', PALO); d.luz(0, 0, 4.2, .6, '#6a6a6a'); });
  return A;
}

/* ───────── la obra ───────── */
export function buildPostobon() {
  if (!PSO.pad || !PSO.mask) return;
  const O = new Obra('postobon'), SL = O.S, T = O.T, R = rnd(5521), M = materiales(O), A = calcas(), cal = A.mat(.9), K = kit(O), { p3, mix, pano, valla, rotulo } = K; TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const Bc = O.buf(cal, false), LUCES = [], zs = p => suelo(p[0], p[1]), ZN = ZA + .12;

  /* ── 1. suelos: patio de maniobras, muelles, parqueaderos y vía perimetral ── */
  O.losa(PATIO, null, .04, SL.asf, 4, null, 6);
  for (const k of [10018, 10019]) O.losa(limpio(P.duras[k]), null, .08, SL.con, 3, null, 6);
  O.losa(limpio(P.duras[9174]), null, .05, SL.asf, 4, null, 6); O.losa(limpio(P.duras[9167]), null, .05, SL.con, 3, null, 6); O.losa(limpio(P.duras[10163]), null, .05, SL.asf, 4, null, 6);
  for (const [Q, hw] of vias()) O.cinta(Q, hw, .09, SL.asf, 4);
  { /* parqueadero del frente: tres hileras en batería y sus carros */
    const Bp = O.bs(M.pint), raya = (s, o0, o1) => { const a = S(s - .05, o0), b = S(s + .05, o0), c = S(s + .05, o1), d = S(s - .05, o1); Bp.quad(p3(a, zs(a) + .07), p3(b, zs(b) + .07), p3(c, zs(c) + .07), p3(d, zs(d) + .07)); };
    for (const [o0, o1, dir] of [[41.3, 46.3, ES], [52, 57, EN], [57, 62, ES]]) for (let s = 17.5; s <= 108; s += 2.5) { raya(s, o0, o1); if (s < 106 && R() < .46) O.carro(S(s + 1.25, (o0 + o1) / 2), dir, (R() * 97) | 0); }
    for (const [x, y, dx, dy] of [[4548, 5285, 0, 1], [4553.5, 5285, 0, 1], [4562, 5285.2, 0, -1], [4568, 5290, 1, 0], [4447, 5187, 0, 1], [4451, 5198, .1, 1]]) if (R() < .8) O.carro([x, y], [dx, dy], (R() * 97) | 0); }

  /* ── 2. la nave ── */
  { const Bn = O.buf(M.nave), Bt = O.buf(M.techo), Bv = O.buf(T.vid), XS = [...new Set(PERF.map(q => q[0]).concat([4419, 4433.5, 4464.6]))].sort((a, b) => a - b), n = NAVE.length; let sr = 0;
    const paño = (a, b, ha, hb) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); Bn.quad(p3(a, ZA - 1), p3(b, ZA - 1), p3(b, ZA + hb), p3(a, ZA + ha), [sr / 6, 0, (sr + L) / 6, 0, (sr + L) / 6, (hb + 1) / 13, sr / 6, (ha + 1) / 13]); sr += L; };
    for (let k = 0; k < n; k++) { const a = NAVE[k], b = NAVE[(k + 1) % n], este = (a[0] + b[0]) / 2 > XE + .1;
      if (este || Math.abs(b[0] - a[0]) < .1) { const h = este ? HE + .5 : alto(a[0]); paño(a, b, h, h); continue; }
      const cortes = XS.filter(x => x > Math.min(a[0], b[0]) + .05 && x < Math.max(a[0], b[0]) - .05); if (b[0] < a[0]) cortes.reverse(); const pts = [a[0], ...cortes, b[0]];
      for (let i = 0; i < pts.length - 1; i++) paño([pts[i], a[1]], [pts[i + 1], b[1]], alto(pts[i]), alto(pts[i + 1])); }
    /* faldones: los largos, de fibrocemento; los cortos que miran al oriente, de vidrio */
    for (let i = 0; i < XS.length - 1; i++) { const x0 = XS[i], x1 = XS[i + 1], h0 = alto(x0), h1 = alto(x1), yn = yN((x0 + x1) / 2), vid = (h0 - h1) / (x1 - x0) > .2, s = Math.hypot(x1 - x0, h1 - h0), t = vid ? 1.6 : 3;
      (vid ? Bv : Bt).quad([x0, YS, ZA + h0], [x1, YS, ZA + h1], [x1, yn, ZA + h1], [x0, yn, ZA + h0], [YS / t, 0, YS / t, s / t, yn / t, s / t, yn / t, 0]); }
    for (const x of [4417.2, 4432.1, 4447.2]) for (let y = 5252; y < yN(x - 1) - 8; y += 23) box(O.parts, [x - .9, y], ZA + alto(x) - .5, 1.3, 1.3, 1, [1, 0], M.gris);
    /* cuerpo de los muelles: cubierta plana, el testero de la nave que asoma sobre ella, muelle, marquesina y portones */
    { const Q = [[XE, 5270], [4501, 5270], [4501, 5342.6], [XE, 5342.6]]; O.tapa(Q, null, ZA + HE, T.gris, 3, caja(Q)); pano(Bn, [XE, 5342.6], [XE, 5270], ZA + HE, ZA + alto(XE), ZA + alto(XE), 6);
      box(O.parts, [4502.4, 5308], ZA - .2, 66, 2.8, 1.4, [0, 1], M.conc); box(O.parts, [4503.4, 5308], ZA + 5, 66, 4.8, .16, [0, 1], M.gris);
      for (let y = 5279; y < 5340; y += 6.5) { box(O.parts, [4501.08, y], ZA + 1.2, 3.1, .14, 3.2, [0, 1], M.puerta, false); if (((y - 5279) / 6.5) % 4 === 0) cyl(O.parts, [4505.6, y + 3.2], ZA, .08, .08, 5, M.gris, 6); } }
    for (const x of [4400, 4426.8, 4441.8, 4459, 4472]) box(O.parts, [x, YS - .08], ZN, 4.4, .14, 4.7, [1, 0], M.puerta, false);
    for (const y of [5262, 5296]) box(O.parts, [4388.42, y], ZN, 4.4, .14, 4.7, [0, 1], M.puerta, false);
    rotulo(Bc, A, 'posto', [4434.4, YS - .1], [0, -1], 14, 2.6, ZA + 5.6); }

  /* ── 3. oficinas, bodegas, anexos, portería, tanques y remolques ── */
  let porteria = null;
  for (const k in P.sueltos) { const Q = limpio(P.sueltos[k]), id = +k; if (Q.length < 3) continue; if (areaP(Q) < 0) Q.reverse(); const cj = caja(Q), c = [cj.cx, cj.cy], z = zs(c);
    if (REMOLQUES.includes(id) || TANQUES.includes(id)) continue;
    if (id === 21735) { O.cobertizo(Q, { m: 'pazul', h: 3.2, paso: 4 }); continue; }
    const sp = EDIF[id]; if (sp) { const r = O.edificio(Q, null, sp, id % 17); if (id === 22285) porteria = r; continue; }
    box(O.parts, c, z - .2, Math.max(1.8, cj.L), Math.max(1.8, cj.W), 2.8, [cj.ux, cj.uy], M.bla); box(O.parts, c, z + 2.6, Math.max(1.8, cj.L) + .5, Math.max(1.8, cj.W) + .5, .12, [cj.ux, cj.uy], M.gris, false); }
  if (porteria) { const c = [4556.6, 5336.1], nr = [.65, .76]; rotulo(Bc, A, 'posto2', [c[0] + nr[0] * .2, c[1] + nr[1] * .2], nr, 4.6, .8, porteria.zG + 2.45); rotulo(Bc, A, 'venta', [c[0] + nr[0] * .2, c[1] + nr[1] * .2], nr, 4.2, .6, porteria.zG + 1.7); LUCES.push([c[0] + nr[0] * 3, c[1] + nr[1] * 3, zs(c), 8]); }
  /* caseta de teja de la esquina de la avenida, con un paño azul liso donde va el mural */
  { const r = O.edificio(R4(146, 25, 153, 29.5), null, { n: 1, e: 'bla', r: 'dos', m: 'teja' }, 3); box(O.parts, S(149.5, 24.94), r.zG + .5, 4.4, .08, 2.1, ED, M.azul, false); }
  for (const [x, y, r, h] of [[4516, 5331.6, 2.2, 7.5], [4516, 5336.2, 2.2, 7.5], [4516, 5340.8, 2.2, 7.5], [4517.5, 5304.6, 1.35, 4.2], [4517.5, 5307.6, 1.35, 4.2]]) { cyl(O.parts, [x, y], ZA - .1, r, r, h, M.bla, 18); cyl(O.parts, [x, y], ZA - .1 + h, r, .3, .5, M.bla, 18, false); }
  { /* remolques sueltos donde los da la cartografía, y otros arrimados a los portones; dos tractomulas y los camiones del muelle */
    const remolque = (c, dir, L, col, mula) => { const z = zs(c), at = d => [c[0] + dir[0] * d, c[1] + dir[1] * d]; box(O.parts, c, z + 1.15, L, 2.5, 2.7, dir, col); box(O.parts, c, z + .92, L - .6, 1.1, .24, dir, M.neg, false); box(O.parts, at(-L / 2 + 2.1), z, 2.5, 2.45, .95, dir, M.neg, false);
      if (mula) { box(O.parts, at(L / 2 - .4), z, 3.4, 2.4, 1, dir, M.neg, false); box(O.parts, at(L / 2 + 1.15), z + .55, 2.2, 2.4, 2.5, dir, mula); box(O.parts, at(L / 2 + 1.5), z + 1.9, 1.3, 2.3, .8, dir, M.neg, false); } else box(O.parts, at(L / 2 - 2.3), z, .25, 1.7, 1.15, dir, M.neg, false); };
    for (const id of REMOLQUES) { const cj = caja(limpio(P.sueltos[id])); remolque([cj.cx, cj.cy], [cj.ux, cj.uy], Math.max(12.5, cj.L), id % 2 ? M.furgon : M.azul, id === 21754 ? M.rojo : null); }
    for (const [x, col, mula] of [[4412, M.furgon, null], [4416.6, M.azul, null], [4428.6, M.furgon, M.bla], [4443.6, M.furgon, null], [4448.2, M.azul, null]]) remolque([x, 5231.6], [0, -1], 13.4, col, mula);
    for (const y of [5285.5, 5305, 5318]) { const c = [4508.6, y], z = zs(c); box(O.parts, c, z + 1.05, 7.2, 2.4, 2.6, [1, 0], M.furgon); box(O.parts, [c[0] + 4.7, y], z + .5, 2, 2.3, 2.1, [1, 0], y === 5305 ? M.azul : M.bla); box(O.parts, [c[0] + .6, y], z, 8.6, 2.3, .95, [1, 0], M.neg, false); } }
  { /* torre de comunicaciones de celosía, a franjas rojas y blancas */
    const c = [4509.5, 5259.5], H = 30, n = 10, hw = t => lerp(1.7, .45, t), esq = (t, i) => { const w = hw(t); return [c[0] + (i === 0 || i === 3 ? -w : w), c[1] + (i < 2 ? -w : w), ZA + t * H]; };
    for (let j = 0; j < n; j++) { const t0 = j / n, t1 = (j + 1) / n, m = j % 2 ? M.bla : M.rojo; for (let i = 0; i < 4; i++) { beam(O.parts, esq(t0, i), esq(t1, i), .16, .16, m, false); beam(O.parts, esq(t0, i), esq(t1, (i + 1) % 4), .08, .08, m, false); beam(O.parts, esq(t1, i), esq(t1, (i + 1) % 4), .08, .08, m, false); } }
    cyl(O.parts, c, ZA + H, .05, .03, 3.5, M.gris, 6, false); for (const [dz, a] of [[26, 0], [27.5, 2.1], [24, 4.2]]) box(O.parts, [c[0] + Math.cos(a) * .9, c[1] + Math.sin(a) * .9], ZA + dz, .35, .5, 1.6, [Math.cos(a), Math.sin(a)], M.bla, false); }

  /* ── 4. cerramiento ── */
  { const Bm = O.buf(M.malla, false), Bs = O.buf(M.seto), Bw = O.buf(M.tapia), cerca = xy(P.cercas[9039]).reverse();
    valla(Bm, PL([[4, FEN], [131.5, FEN]]).concat(cerca), 2.3, 2.5, zs); valla(Bs, PL([[5, FEN + .7], [127.5, FEN + .7]]), 1.9, 2, zs, .95);
    valla(Bm, CERCA_Q(), 2.3, 2.5, zs);
    valla(Bm, TAPIA1.slice(0, 12), 2.3, 2.5, zs); valla(Bs, TAPIA1.slice(0, 12), 1.9, 2, zs, .95); valla(Bw, TAPIA1.slice(11), 2.6, 2, zs); valla(Bw, TAPIA2.slice(8), 2.6, 2, zs);   /* entre una y otra, el portón y la portería, que hace de cerramiento */
    valla(Bw, xy(P.muros[14416]).reverse().slice(0, 9), 1.1, 2, zs); valla(Bw, xy(P.muros[12905]), 2.2, 2, zs);
    /* portón corredizo de la diagonal 25, a medio abrir, y su caseta de control */
    { const a = TAPIA1[TAPIA1.length - 1], b = TAPIA2[0]; valla(Bm, [a, mix(a, b, .55)], 2.2, 2.5, zs); for (const q of [a, b]) box(O.parts, q, zs(q) - .2, .5, .5, 3.1, [1, 0], M.conc); }
    /* ventas del andén de la diagonal 25: toldo azul arrimado a la tapia y sus mostradores */
    { const a = TAPIA2[8], b = TAPIA2[9], d = K.un(a, b), nr = [-d[1], d[0]], sg = dentro(a[0] + nr[0] * 3, a[1] + nr[1] * 3, POSB) ? -1 : 1, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L > 40) for (let k = 0; k < 4; k++) { const c = [a[0] + d[0] * (L * .52 + k * 3.6) + nr[0] * sg * 1.1, a[1] + d[1] * (L * .52 + k * 3.6) + nr[1] * sg * 1.1], z = zs(c); box(O.parts, c, z + 2.3, 3.5, 2.2, .08, d, M.lona); box(O.parts, c, z, 2.6, .8, .95, d, M.bla, false); for (const e of [-1.6, 1.6]) cyl(O.parts, [c[0] + d[0] * e + nr[0] * sg * .95, c[1] + d[1] * e + nr[1] * sg * .95], z, .03, .03, 2.3, M.acero, 5, false); } } }

  /* ── 5. la quebrada de dentro de la cerca y los postes de alumbrado ── */
  { const Q = QN.P.slice(); Q[0] = mix(Q[0], Q[1], .4); O.cinta(suave(Q, 1), 1.3, .3, aguaLejos(), 4); }
  for (const [x, y] of [[4436, 5226], [4494, 5228], [4524, 5300], [4470, 5398], [4372, 5285]].concat([S(38, 54.5), S(88, 54.5)])) { const z = suelo(x, y); cyl(O.parts, [x, y], z - .3, .24, .12, 18.3, M.acero, 10); cyl(O.parts, [x, y], z + 17.7, .9, .9, .25, M.gris, 12, false); cyl(O.parts, [x, y], z + 17.55, .8, .8, .15, O.M.luz, 12, false); LUCES.push([x, y, z, 22]); }

  K.charcos(LUCES);
  const g = O.fin(); G.scene.add(g); POSTO.group = g; POSTO.tri = O.tri; POSTO.luces = LUCES.length; POSTO.ready = true;
}
