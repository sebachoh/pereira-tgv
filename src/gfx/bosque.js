/* Bosque Popular El Prado (Manizales, avenida Alberto Mendoza Hoyos, oriente de la ciudad): el parque entero, 51 ha entre la avenida y la
   Panamericana, a 5 km de la catedral. El mapa traía aquí una ladera con matas sueltas, sin una sola construcción.

   De dónde sale cada cosa (el IGAC no publica Manizales a 1:1.000, como sí Pereira y Dosquebradas):
   · OpenStreetMap (bosquedata.js, de tools/bosque.py): lindero, vía interna, senderos, ejes del kartódromo y de la pista de BMX, quebrada
     Manizales, y la planta de las 426 construcciones de los barrios de alrededor, con sus calles.
   · Foto aérea de Esri (30 cm por píxel), leída por tools/bosque.py: el monte cerrado en malla de 5 m, los árboles sueltos uno por uno con el
     radio de su copa, y los yarumos blancos del bosque por su copa plateada; también si cada cubierta es de teja, blanca o gris.
   · La misma foto, a mano (bosqueplano.js): sede con su terraza, piscinas, salón, canchas de tenis, arena y placas, plaza de laberinto,
     circuito asfaltado con el patinódromo azul dentro, coliseo de cubierta azul, motocrós, parque de patinetas, juegos, avión, vagón,
     pista infantil de tránsito con su glorieta, quioscos y parqueaderos.
   · Relieve: el del juego (30 m, de satélite), alisado con un radio de 28 m porque trae el bulto de las copas, y con cada cancha, piscina y
     edificio en su terraza a nivel.
   · Fotos de calle de Google miradas a mano (dentro del parque son de diciembre de 2013, la avenida de agosto de 2024): portería de madera con
     techo verde, locomotora n.º 6 con su vagón, restaurante blanco de un piso con su pancarta, juegos de troncos, bancas ocres, barandas azules.
   Estimado: la cota de cada terraza (sale del relieve de 30 m); alturas de alero y pisos; fachadas; la especie de los árboles que no son
   yarumo (por el tamaño de la copa); juegos infantiles, faroles y carros; la profundidad de las piscinas (son una lámina de agua). */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { W, M as MAPA, gzRaw } from '../world.js';
import { G } from './scene.js';
import { aguaViva } from './post.js';
import { tex } from './landmarks.js';
import { cyl, box, beam } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, areaP, bbox, caja, rnd, cancha, suelo, TILE } from './bloques.js';
import { arbol } from './arboles.js';
import { BQD as D } from './bosquedata.js';
import { TERRAZAS, PISCINAS, PISOS, CANCHAS, CIRCUITO, OVALO, MOTO, EDIF, TRANSITO, PIEZAS } from './bosqueplano.js';

export const BOSQ = { ready: false, group: null, tri: 0, mallas: 0, arboles: 0, yarumos: 0, casas: 0, carros: 0, faroles: 0 };
const cc = P => (areaP(P) > 0 ? P : P.slice().reverse()), col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

/* ───────── relieve: el del juego alisado, y encima las terrazas ───────── */
const RZ = [26300, 27430, 27645, 28400], BR = 45, PG = 15, SG = 28;
let SU = null;                                                   /* malla alisada */
function alisa() {
  const x0 = RZ[0], y0 = RZ[1], nx = Math.ceil((RZ[2] - x0) / PG) + 1, ny = Math.ceil((RZ[3] - y0) / PG) + 1, m = Math.ceil(SG * 2.6 / PG), k = [], ax = nx + 2 * m, ay = ny + 2 * m; let s = 0;
  for (let q = -m; q <= m; q++) { const w = Math.exp(-((q * PG) ** 2) / (2 * SG * SG)); k.push(w); s += w; }
  const A = new Float32Array(ax * ay), B = new Float32Array(nx * ay), H = new Float32Array(nx * ny);
  for (let j = 0; j < ay; j++) for (let i = 0; i < ax; i++) A[j * ax + i] = gzRaw(x0 + (i - m) * PG, y0 + (j - m) * PG);
  for (let j = 0; j < ay; j++) for (let i = 0; i < nx; i++) { let v = 0; for (let q = 0; q <= 2 * m; q++) v += A[j * ax + i + q] * k[q]; B[j * nx + i] = v / s; }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let v = 0; for (let q = 0; q <= 2 * m; q++) v += B[(j + q) * nx + i] * k[q]; H[j * nx + i] = v / s; }
  SU = { x0, y0, nx, ny, H };
}
const liso = (x, y) => { const fx = clamp((x - SU.x0) / PG, 0, SU.nx - 1.001), fy = clamp((y - SU.y0) / PG, 0, SU.ny - 1.001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * SU.nx + i, H = SU.H; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + SU.nx] * (1 - u) + H[k + SU.nx + 1] * u) * v; };
let TZ = [];
function terrazas() {
  TZ = TERRAZAS.map(t => { const P = cc(t.P); let h = t.h;
    if (h === undefined && !t.pl) { const b = bbox(P, 0), Z = []; for (let y = b[1]; y <= b[3]; y += 3) for (let x = b[0]; x <= b[2]; x += 3) if (dentro(x, y, P)) Z.push(liso(x, y)); Z.sort((a, c) => a - c); h = Z[Z.length >> 1] + (t.dh || 0); }
    const L = t.pl; return { n: t.n, P, b: t.b, bb: bbox(P, t.b), z: L ? (x, y) => L[0] + L[1] * (x - L[3]) + L[2] * (y - L[4]) : () => h }; });
}
export function padBosque() {
  if (!W.H || !W.LC) return; alisa(); terrazas();
  const f = (x, y, z) => { const e = Math.min(x - RZ[0], RZ[2] - x, y - RZ[1], RZ[3] - y); if (e <= 0) return z;
    let w = 0, h = 0, s = 0;                                     /* entre terrazas vecinas, el talud reparte según la distancia a cada una */
    for (const t of TZ) { if (x < t.bb[0] || x > t.bb[2] || y < t.bb[1] || y > t.bb[3]) continue; if (dentro(x, y, t.P)) return t.z(x, y); const d = dlinea(x, y, t.P, true); if (d >= t.b) continue; const q = 1 - smooth(0, t.b, d), k = q / (d + .3); w = Math.max(w, q); s += k; h += t.z(x, y) * k; }
    z += (liso(x, y) - gzRaw(x, y)) * smooth(0, BR, e); return w > 0 ? z + (h / s - z) * w : z; };
  (W.pads = W.pads || []).push({ x0: RZ[0], y0: RZ[1], x1: RZ[2], y1: RZ[3], top: f, cut: f, calles: true });
  /* usos del suelo: bosque donde la foto trae monte cerrado, prado en lo demás (la ciudad se queda como estaba) */
  const m = D.monte, n = 60 / m.paso; monteB = Uint8Array.from(atob(m.b), c => c.charCodeAt(0));
  for (let cy = Math.ceil(m.y0 / 60); (cy + 1) * 60 <= m.y0 + m.ny * m.paso; cy++) for (let cx = Math.ceil(m.x0 / 60); (cx + 1) * 60 <= m.x0 + m.nx * m.paso; cx++) { let k = 0; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) if (enMonte(cx * 60 + (a + .5) * m.paso, cy * 60 + (b + .5) * m.paso)) k++;
    const c = cy * W.lx + cx; if (k > n * n * .12) W.LC[c] = 1; else if (W.LC[c] !== 2 && W.LC[c] !== 5) W.LC[c] = 4; }
  BOSQ.pad = true;
}
let monteB = null;
const enMonte = (x, y) => { const m = D.monte, i = Math.floor((x - m.x0) / m.paso), j = Math.floor((y - m.y0) / m.paso); if (i < 0 || j < 0 || i >= m.nx || j >= m.ny) return false; const k = j * m.nx + i; return ((monteB[k >> 3] >> (k & 7)) & 1) === 1; };

/* ───────── dónde no crece nada, y el arbolado ───────── */
const LAZO = P => P.concat([P[0]]);
const estadio = (r, n) => { const { a, b } = OVALO, g = Math.atan2(a[1] - b[1], a[0] - b[0]), o = []; for (const [c, s] of [[a, g - Math.PI / 2], [b, g + Math.PI / 2]]) for (let k = 0; k <= n; k++) { const t = s + Math.PI * k / n; o.push([c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]); } return o; };
/* los prados: aquí los grupos de árboles se siembran uno a uno, para que se vean en volumen desde más lejos que el monte */
const PRADO = [[27040, 27885], [27110, 27822], [27262, 27825], [27470, 27978], [27380, 28110], [27250, 28195], [27185, 28256], [27140, 28130], [26945, 28105], [26938, 27960]], PALMAS = [27228, 27992, 27302, 28052];
export function prepBosque() {
  if (!W.cellPT || !BOSQ.pad) return;
  const u = new Mascara(RZ[0], RZ[1], RZ[2], RZ[3], 2);
  u.linea(D.via, 4.6); u.linea(D.quebrada, 6); for (const s of D.sendas) u.linea(s.P, s.w + .9); for (const c of D.calles) u.linea(c.P, 4);
  for (const k of D.kart) u.linea(k, 6); for (const k of D.bmx) u.linea(k, 5); u.linea(LAZO(CIRCUITO.P), 5.5); for (const m of MOTO) u.linea(m.P, m.w / 2 + 1.5); for (const p of TRANSITO.P) u.linea(p, 2.6);
  for (const L of [PISOS, CANCHAS, PISCINAS, EDIF]) for (const p of L) u.poli(p.P, 1.8); u.poli(estadio(OVALO.r + 1, 10)); for (const c of D.casas) u.poli(c.P, 2); for (const [t, x, y] of PIEZAS) { const k = /vagon|loco|porteria/.test(t) ? 9 : 5.5; u.poli([[x - k, y - k], [x + k, y - k], [x + k, y + k], [x - k, y + k]]); }
  if (W.roads) for (const r of W.roads) { const Q = r.P; for (let k = r.a; k < r.b; k++) if (Math.abs(Q[k * 2] - 27000) < 750 && Math.abs(Q[k * 2 + 1] - 27900) < 560) u.linea([[Q[k * 2], Q[k * 2 + 1]], [Q[k * 2 + 2], Q[k * 2 + 3]]], r.hw + 2.5); }
  u.aplica(); W.sinMonte.pop();                                  /* se cambia por una que, además, solo deja monte donde lo trae la foto */
  const x1 = D.monte.x0 + D.monte.nx * D.monte.paso, y1 = D.monte.y0 + D.monte.ny * D.monte.paso;
  W.sinMonte.push({ en: (x, y) => x > D.monte.x0 && x < x1 && y > D.monte.y0 && y < y1 && (!enMonte(x, y) || u.en(x, y) || dentro(x, y, PRADO)) });
  const R = rnd(1987), planta = (x, y, r) => { if (u.en(x, y)) return false; const h = clamp(4 + r * 2.1, 3.6, 17), q = R(), pal = x > PALMAS[0] && x < PALMAS[2] && y > PALMAS[1] && y < PALMAS[3] && r < 4.4;
    const e = pal ? 'plumosa' : r < 2.3 ? (q < .62 ? 'ficus' : q < .68 ? 'guayacan' : 'almendro') : r < 4 ? (q < .5 ? 'ficus' : q < .95 ? 'mango' : 'guayacan') : q < .62 ? 'mango' : q < .8 ? 'ficus' : 'ceiba';
    arbol(x, y, pal ? 7 + q * 4 : h * (.9 + R() * .2), e, { ancho: pal ? 7 : r * 2.3, tinte: pal ? undefined : [.8 + q * .16, .86 + q * .12, .8] }); BOSQ.arboles++; return true; };
  for (let k = 0; k < D.arboles.length; k += 3) planta(D.arboles[k], D.arboles[k + 1], D.arboles[k + 2]);
  const m = D.monte; for (let y = 27820; y < 28260; y += 7.5) for (let x = 26935; x < 27475; x += 7.5) { const a = x + (R() - .5) * 5, b = y + (R() - .5) * 5; if (enMonte(a, b) && dentro(a, b, PRADO)) planta(a, b, 2.6 + R() * 2.4); }
  for (let k = 0; k < D.yarumos.length; k += 3) { const [x, y, r] = D.yarumos.slice(k, k + 3); if (u.en(x, y)) continue; const n = clamp(Math.round(r * r / 11), 1, 5); for (let q = 0; q < n; q++) { const a = q * 2.4, d = q ? r * .62 : 0; arbol(x + Math.cos(a) * d, y + Math.sin(a) * d, 13 + R() * 6, 'yarumo', { ancho: 8.5, tinte: [2.1, 2.05, 2.15] }); BOSQ.yarumos++; } }
  if (MAPA.labels && !MAPA.labels.some(l => /Bosque Popular/.test(l[0]))) MAPA.labels.push(['Bosque Popular El Prado', 27150, 27990, 2]);
  BOSQ.duro = u; BOSQ.ready = true;
}

/* ───────── obra ───────── */
export function buildBosque() {
  if (!BOSQ.ready) return;
  const O = new Obra('bosque-parque'), V = new Obra('bosque-barrios'), g = O.parts, R = rnd(77), DS = THREE.DoubleSide, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), piso = (c, o) => std(Object.assign({ color: c, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, o || {}));
  const grano = (base, a, b) => rep(tex(128, 128, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let k = 0; k < 1800; k++) { c.fillStyle = k & 1 ? a : b; c.fillRect(R() * w, R() * h, 1 + R() * 4, 1 + R() * 3); } }));
  const S = O.S, mAsf = piso(0xffffff, { map: grano('#54555a', 'rgba(20,20,24,.16)', 'rgba(170,170,175,.1)') }), mVia = piso(0xffffff, { map: null, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), mTie = piso(0xffffff, { map: grano('#a88b6a', 'rgba(80,55,35,.16)', 'rgba(230,205,170,.16)') }), mGra = piso(0xffffff, { map: grano('#a9a69c', 'rgba(70,70,64,.2)', 'rgba(235,232,222,.2)') }),
    mRos = piso(0xffffff, { map: grano('#d2a18c', 'rgba(120,70,55,.13)', 'rgba(250,215,200,.14)') }), mLad = piso(0xffffff, { map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#9c5c48'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { c.fillStyle = ['#b06a52', '#a5624c', '#ba745b'][(R() * 3) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } })) }),
    mAzC = piso(0x62b4e6, { roughness: .6 }), mAzO = piso(0x3b4795, { roughness: .6 }), mVer = piso(0x8fa070, { roughness: .7 }), mBla = piso(0xf0efe8), mPint = piso(0xf2f0e8, { polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), mAma = piso(0xe6bd35, { polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), mPas = piso(0x5f9146),
    mLab = piso(0xffffff, { map: tex(256, 256, (c, w) => { c.fillStyle = '#d8b49f'; c.fillRect(0, 0, w, w); c.fillStyle = '#8a7768'; for (let k = 0; k < 7; k++) { const a = 6 + k * 18, b = w - 2 * a; c.fillRect(a, a, b, b); c.fillStyle = '#d8b49f'; c.fillRect(a + 8, a + 8, b - 16, b - 16); c.fillStyle = '#8a7768'; } c.fillRect(118, 118, 20, 20); }) }),
    mAgua = aguaViva(std({ color: 0x58c4e4, roughness: .07, metalness: .05, envMapIntensity: 1.1, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), .35, .04), mRio = aguaViva(std({ color: 0x8a8264, roughness: .25, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), .6, .07), mBal = piso(0x1c4fa0, { polygonOffsetFactor: -7, polygonOffsetUnits: -14 }),
    mAzT = O.T.met.clone(), mMalla = std({ map: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(66,92,78,.8)'; c.lineWidth = 1.2; for (let k = -h; k < w + h; k += 11) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h, h); c.moveTo(k + h, 0); c.lineTo(k, h); c.stroke(); } c.fillStyle = '#4e6a58'; c.fillRect(0, 0, w, 4); c.fillRect(0, 0, 4, h); })), transparent: true, side: DS, depthWrite: false }),
    C = Object.fromEntries([['rojo', 0xc8372d], ['azul', 0x2f63b5], ['amar', 0xe9b92f], ['verde', 0x3d8f4e], ['blan', 0xf0f1ee], ['gris', 0x8b9094], ['neg', 0x25282c], ['nar', 0xd8502c], ['tro', 0x40342c], ['oxi', 0x9c3a2a], ['ocre', 0xd9a02c], ['loc', 0x1f2224], ['vcl', 0x8fb59a], ['lad', 0xa9573d], ['cub', 0xb9604a]].map(([k, v]) => [k, std({ color: v, roughness: .55, side: DS })]));
  mVia.map = mAsf.map; mAzT.color.set(0x2f55c8); O.T.azul = mAzT;
  const cinta = (P, w, m, t, dz) => O.cinta(P, w / 2, dz || .06, m, t || 4), losa = (P, m, t, dz) => O.losa(cc(P), null, dz || .07, m, t || 4);
  /* borde de una planta: franja de d metros hacia dentro, para bordillos y playas */
  const malla = (P, h, cerr) => { const B = O.buf(mMalla, false, 3), Q = cerr ? LAZO(P) : P; for (let k = 1; k < Q.length; k++) { const a = Q[k - 1], b = Q[k], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], zp = suelo(p[0], p[1]), zq = suelo(q[0], q[1]), L = Math.hypot(p[0] - q[0], p[1] - q[1]) / 2.5;
    B.quad([p[0], p[1], zp], [q[0], q[1], zq], [q[0], q[1], zq + h], [p[0], p[1], zp + h], [0, 0, L, 0, L, h / 2.5, 0, h / 2.5]); cyl(g, p, zp - .2, .04, .04, h + .25, O.M.poste, 4, false); } } };

  /* 1. vías: la interna de asfalto con su raya, los senderos, las calles de los barrios (de adoquín las de los conjuntos) y la quebrada */
  cinta(D.via, 6.2, mVia, 6, .24); cinta(D.via, .14, mAma, 4, .27); for (const s of D.sendas) cinta(s.P, s.w * 2, s.w > 1 ? S.con : mTie, 4);
  for (const c of D.calles) { const l = c.t && !c.P.some(p => Math.hypot(p[0] - 27473, p[1] - 27983.6) < 14); V.cinta(c.P, l ? 2.7 : 3.1, .05, l ? mLad : mAsf, l ? 2 : 6); }
  cinta(D.quebrada, 10, mGra, 5, .05); cinta(D.quebrada, 4.4, mRio, 4, .12);

  /* 2. pisos duros, canchas y piscinas */
  const MP = { con: [S.con, 4], ros: [mRos, 3], asf: [mAsf, 6], gra: [mGra, 5], are: [mTie, 4], pat: [mRos, 5] };
  for (const p of PISOS) { if (p.m === 'lab') { losa(p.P, mRos, 3); const c = { uv: (x, y) => [x - 26874.5, y - 28056.5], L: 23, W: 23 }; O.losa([[26863, 28045], [26886, 28045], [26886, 28068], [26863, 28068]], null, .11, mLab, 0, c); } else losa(p.P, MP[p.m][0], MP[p.m][1], p.m === 'gra' ? .16 : .07); }
  const MC = {}; for (const c of CANCHAS) { const P = cc(c.P), cj = caja(P); if (c.t === 'pasto') { O.losa(P, null, .06, mPas, 5); continue; }
    O.losa(P, null, .1, MC[c.t] || (MC[c.t] = cancha(c.t)), 0, cj);
    if (c.t === 'tenis') { malla(P, 3, true); const a = cj.pt(0, -5.6), b = cj.pt(0, 5.6), z = suelo(cj.cx, cj.cy); beam(g, [a[0], a[1], z + .95], [b[0], b[1], z + .95], .05, .09, C.blan, false); O.buf(mMalla, false, 3).quad([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z + .95], [a[0], a[1], z + .95], [0, 0, 6, 0, 6, .5, 0, .5]); }
    else if (c.t === 'arena') { for (const s of [-1, 1]) { const p = cj.pt(0, s * 5), z = suelo(p[0], p[1]); cyl(g, p, z, .06, .05, 2.5, C.azul, 6); } const a = cj.pt(0, -5), b = cj.pt(0, 5), z = suelo(cj.cx, cj.cy); O.buf(mMalla, false, 3).quad([a[0], a[1], z + 1.45], [b[0], b[1], z + 1.45], [b[0], b[1], z + 2.4], [a[0], a[1], z + 2.4], [0, 0, 5, 0, 5, .5, 0, .5]); }
    else for (const s of [-1, 1]) { const p = cj.pt(s * (cj.L / 2 - .5), 0), z = suelo(p[0], p[1]), q = cj.pt(s * (cj.L / 2 - 1.5), 0); cyl(g, p, z, .08, .07, 3.4, O.M.poste, 6); beam(g, [p[0], p[1], z + 3.2], [q[0], q[1], z + 3.2], .07, .07, O.M.poste, false); box(g, q, z + 2.9, .06, 1.8, 1.05, [cj.ux, cj.uy], C.blan); } }
  { const c = caja(cc(CANCHAS[CANCHAS.length - 1].P)); for (const s of [-1, 1]) { const q = v => c.pt(s * (c.L / 2 - 3), v), z = suelo(...q(0)); for (const v of [-3.7, 3.7]) cyl(g, q(v), z, .06, .06, 2.45, C.blan, 6); beam(g, [...q(-3.7), z + 2.45], [...q(3.7), z + 2.45], .1, .1, C.blan, false); }
    for (const [u0, v0, u1, v1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [0, -1, 0, 1]]) { const L = c.L / 2 - 3, A = c.W / 2 - 3; cinta([c.pt(u0 * L, v0 * A), c.pt(u1 * L, v1 * A)], .16, mPint, 4, .09); } }
  for (const p of PISCINAS) { const P = cc(p.P), cj = caja(P), z = suelo(cj.cx, cj.cy); O.tapa(P, null, z + .17, mAgua, 4, cj); const L = LAZO(P); for (let k = 1; k < L.length; k++) beam(g, [...L[k - 1], z + .13], [...L[k], z + .13], .5, .16, C.blan, false);
    for (let k = 1; k <= p.carriles; k++) { const v = (k - .5 - p.carriles / 2) * cj.W / p.carriles, a = cj.pt(-cj.L / 2 + 2, v), b = cj.pt(cj.L / 2 - 2, v), nx = -cj.uy * .13, ny = cj.ux * .13, zz = z + .185; O.bs(mBal).quad([a[0] - nx, a[1] - ny, zz], [b[0] - nx, b[1] - ny, zz], [b[0] + nx, b[1] + ny, zz], [a[0] + nx, a[1] + ny, zz]); const s = cj.pt(cj.L / 2 + .55, v); box(g, s, z + .1, .6, .55, .62, [cj.ux, cj.uy], C.blan); } }

  /* 3. circuito asfaltado, patinódromo azul con sus dos canchas de patinaje, motocrós, BMX y kartódromo */
  const lado = (P, d, cerr) => { const n = P.length - 1; return P.map((p, k) => { const a = P[cerr ? (k + n - 1) % n : Math.max(0, k - 1)], b = P[cerr ? (k + 1) % n : Math.min(n, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; }); };
  cinta(LAZO(CIRCUITO.P), CIRCUITO.w, mAsf, 6, .08); for (const s of [-1, 1]) cinta(lado(LAZO(CIRCUITO.P), s * 3.6, true), .14, mPint, 4, .1);
  const anillo = (r, m, dz) => { const P = estadio(r, 18), cj = caja(P); O.tapa(P, null, suelo(26547, 28015) + dz, m, 4, cj); };
  anillo(OVALO.r + .5, mBla, .1); anillo(OVALO.r, mAzC, .13); anillo(OVALO.r - OVALO.w, mBla, .16); anillo(OVALO.r - OVALO.w - .5, mAzO, .19); anillo(OVALO.r - OVALO.w - 1.6, mVer, .22); anillo(OVALO.r - OVALO.w - 4, mAzO, .25);
  { const z = suelo(26547, 28015) + .27, disco = (x, y, r) => { const P = []; for (let k = 0; k < 14; k++) P.push([x + Math.cos(k * Math.PI / 7) * r, y + Math.sin(k * Math.PI / 7) * r]); O.tapa(P, null, z, mVer, 4, caja(P)); }; for (const [x, y, r] of [[26535, 28038.5, 3.2], [26541, 28040.5, 3.2], [26551, 27991, 2.2], [26555.5, 27992.5, 2.2], [26560, 27994, 2.2]]) disco(x, y, r);
    malla(estadio(OVALO.r + .9, 9), 1.1, true); }
  const lomos = (P, w, cada, h, m) => { const B = O.buf(m); let d = cada * .6; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; while (d < l) { const x = a[0] + ux * d, y = a[1] + uy * d, q = (u, v, z) => { const X = x + ux * u - uy * v, Y = y + uy * u + ux * v; return [X, Y, suelo(X, Y) + z]; }, e = w / 2 - .3;
      B.quad(q(-3, -e, .04), q(-.6, -e, h), q(-.6, e, h), q(-3, e, .04)); B.quad(q(-.6, -e, h), q(.6, -e, h), q(.6, e, h), q(-.6, e, h)); B.quad(q(.6, -e, h), q(3, -e, .04), q(3, e, .04), q(.6, e, h)); B.quad(q(-.6, -e, 0), q(.6, -e, 0), q(.6, -e, h), q(-.6, -e, h)); B.quad(q(.6, e, 0), q(-.6, e, 0), q(-.6, e, h), q(.6, e, h)); d += cada; } d -= l; } };
  const mTieL = mTie.clone(), mConL = S.con.clone(); mTieL.polygonOffset = mConL.polygonOffset = false; mTieL.side = mConL.side = DS;
  for (const m of MOTO) { cinta(m.P, m.w, mTie, 5); lomos(m.P, m.w, 27, .9, mTieL); } for (const p of D.bmx) { cinta(p, 6.4, S.con, 4, .1); lomos(p, 6.4, 13, .75, mConL); }
  for (const p of D.kart) { cinta(p, 8.2, mAsf, 6, .1); for (const e of [-1, 1]) cinta(lado(p, e * 4), .3, mPint, 4, .12); }

  /* 4. pista infantil de tránsito: calzadas de adoquín con cebras y zigzag, glorieta con la fuente y el arco blanco */
  for (const p of TRANSITO.P) { cinta(p, TRANSITO.w, mLad, 1.6, .07); const a = p[0], b = p[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (let k = 0; k < 5; k++) { const v = -1.3 + k * .65; cinta([[a[0] + ux - uy * v, a[1] + uy + ux * v], [a[0] + ux * 3 - uy * v, a[1] + uy * 3 + ux * v]], .34, mPint, 4, .1); } }
  { const c = TRANSITO.c, aro = (r, w, m, dz) => { const P = []; for (let k = 0; k <= 28; k++) P.push([c[0] + Math.cos(k * Math.PI / 14) * r, c[1] + Math.sin(k * Math.PI / 14) * r]); cinta(P, w, m, 1.6, dz); }; aro((TRANSITO.r0 + TRANSITO.r1) / 2, TRANSITO.r1 - TRANSITO.r0, mLad, .08); aro(TRANSITO.r0, .25, mPint, .12); aro(6.6, .12, mPint, .12); aro(TRANSITO.r1, .25, mPint, .12);
    const z = suelo(c[0], c[1]); cyl(g, c, z, 2.3, 2.3, .45, O.M.hormigon, 20); cyl(g, c, z + .4, 2, 2, .1, mAgua, 20, false);
    const [x, y, r] = TRANSITO.arco, B = O.buf(C.blan); for (let k = 0; k < 14; k++) { const p = (t, e) => { const a = -1.2 + t / 14 * 3.9; return [x + Math.cos(a) * (r + e), y + Math.sin(a) * (r + e)]; }, h = t => .35 + 1.5 * Math.sin(Math.PI * clamp(t / 14, .04, .96)), zz = suelo(x, y); for (const [e, i, j] of [[0, k + 1, k], [1, k, k + 1]]) { const a = p(i, e), b = p(j, e); B.quad([...a, zz - .3], [...b, zz - .3], [...b, zz + h(j)], [...a, zz + h(i)]); } B.quad([...p(k, 0), zz + h(k)], [...p(k, 1), zz + h(k)], [...p(k + 1, 1), zz + h(k + 1)], [...p(k + 1, 0), zz + h(k + 1)]); } }

  /* 5. edificios del parque: muros de pañete con sus vanos, o cubiertas sobre postes */
  for (const e of EDIF) { const P = cc(e.P), cj = caja(P), mat = O.T[e.r], tile = TILE[e.r] || 2.4; let zm = -1e9; for (const p of P) zm = Math.max(zm, suelo(p[0], p[1])); const zT = zm + e.h;
    if (e.ab) { for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let q = 0; q < n; q++) { const p = [lerp(a[0], b[0], q / n), lerp(a[1], b[1], q / n)], z = suelo(p[0], p[1]), r = e.h > 5 ? .2 : .09; cyl(g, p, z - .3, r, r, zT - z + .3, e.h > 5 ? C.blan : O.M.poste, 6); } } }
    else O.muros(P, e.h > 5.5 ? 'bla' : 'cas', zT, Math.max(1, Math.round(e.h / 3.5)), zm, { pp: e.forma === 'losa' ? .3 : .15, sem: P[0][0] | 0, col: col(e.c) });
    if (e.forma === 'dos') O.dosAguas(cj, zT + .1, mat, tile, 1, e.ab ? null : 'cas', { col: e.c && col(e.c), pend: e.h > 5 ? .24 : .3 }); else if (e.forma === 'cua') O.cuatroAguas(P, null, zT + .1, mat, tile, cj, { pend: .3 }); else O.tapa(P, null, zT + .2, mat, tile, cj); }
  /* coliseo: placa azul y graderías bajo la cubierta; graderías de la piscina olímpica y del prado */
  { const cj = caja(cc(EDIF.find(e => e.n === 'coliseo').P)), z = suelo(cj.cx, cj.cy); O.losa([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => cj.pt(a * 18, b * 7)), null, .14, cancha('azul'), 0, caja([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => cj.pt(a * 18, b * 7)))); for (let k = 0; k < 4; k++) box(g, cj.pt(0, -(cj.W / 2 - 2.8 + k * .7)), z, cj.L - 8, .7, .4 + k * .4, [cj.ux, cj.uy], O.M.hormigon); }
  for (const [c, a, L, n] of [[[26850.5, 28054], 56, 26, 5], [[26837, 28032], 56, 16, 7]]) { const t = a * Math.PI / 180, d = [Math.cos(t), Math.sin(t)]; for (let k = 0; k < n; k++) { const p = [c[0] + d[1] * k * .8, c[1] - d[0] * k * .8], z = suelo(p[0], p[1]); box(g, p, z - .5, L, .8, .9 + k * .38, d, O.M.hormigon); } }

  /* 6. piezas sueltas */
  const HAZ = {
    /* avión de exhibición: bimotor blanco pequeño, 9 m de envergadura en la foto, sobre pedestal */
    avion(x, y, d) { const z = suelo(x, y) + 1.5, n = [-d[1], d[0]], p = (u, v) => [x + d[0] * u + n[0] * v, y + d[1] * u + n[1] * v], P3 = (u, v, h) => [...p(u, v), z + h], B = O.buf(C.blan); for (const u of [-1.4, 1.4]) cyl(g, p(u, 0), z - 2, .16, .12, 1.9, O.M.poste, 8);
      const sec = [[-4.4, .08, .5], [-3, .34, .25], [-.8, .62, 0], [1.8, .62, 0], [3, .42, -.08], [3.9, .1, -.12]], nk = 10; for (let k = 1; k < sec.length; k++) for (let q = 0; q < nk; q++) { const c = (s, t) => { const a = t / nk * Math.PI * 2; return P3(s[0], Math.cos(a) * s[1], .55 + s[2] + Math.sin(a) * s[1] * 1.12); }; B.quad(c(sec[k], q), c(sec[k], q + 1), c(sec[k - 1], q + 1), c(sec[k - 1], q)); }
      const ala = (u0, u1, v, h, t) => { B.quad(P3(u0, -v, h), P3(u1, -v, h), P3(u1, v, h), P3(u0, v, h)); B.quad(P3(u0, v, h - t), P3(u1, v, h - t), P3(u1, -v, h - t), P3(u0, -v, h - t)); B.quad(P3(u1, -v, h - t), P3(u1, v, h - t), P3(u1, v, h), P3(u1, -v, h)); }; ala(-.2, 1.3, 4.6, .4, .14); ala(-4.3, -3.4, 1.7, .95, .08);
      box(g, p(-3.9, 0), z + .8, 1.1, .1, 1.5, d, C.blan); box(g, p(-3.9, 0), z + 1.7, 1, .12, .35, d, C.rojo, false); box(g, p(1.7, 0), z + 1.02, 1.2, 1, .3, d, C.neg, false); for (const s of [-1, 1]) { box(g, p(1.3, s * 1.7), z + .22, 1.7, .5, .46, d, C.blan); cyl(g, p(2.2, s * 1.7), z + .42, .1, .1, .1, C.neg, 6, false); box(g, p(2.2, s * 1.7), z - .25, .05, .1, 1.4, d, C.neg, false); } },
    /* vagón rojo sobre su tramo de vía de 914 mm */
    vagon(x, y, d) { const z = suelo(x, y), n = [-d[1], d[0]], p = (u, v) => [x + d[0] * u + n[0] * v, y + d[1] * u + n[1] * v]; for (const s of [-.5, .5]) box(g, p(0, s), z + .16, 16, .07, .14, d, O.M.poste, false); for (let u = -7.6; u <= 7.6; u += .9) box(g, p(u, 0), z + .02, .2, 1.8, .15, d, O.M.madera, false);
      box(g, p(0, 0), z + .95, 13.4, 2.5, .2, d, C.neg); box(g, p(0, 0), z + 1.15, 13.2, 2.45, 2.2, d, C.rojo); box(g, p(0, 0), z + 1.98, 12.6, 2.49, .75, d, C.neg, false); for (let u = -6; u <= 6; u += 1.2) box(g, p(u, 0), z + 1.98, .28, 2.52, .75, d, C.rojo, false); box(g, p(0, 0), z + 1.15, 13.25, 2.5, .7, d, C.verde); box(g, p(0, 0), z + 3.35, 13.6, 2.7, .12, d, C.cub); box(g, p(0, 0), z + 3.47, 13.2, 1.5, .22, d, C.cub);
      for (const u of [-4.6, 4.6]) for (const w of [-.8, .8]) for (const s of [-.5, .5]) { const q = p(u + w, s), m = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .12, 12), C.neg); m.rotation.set(Math.PI / 2, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(d[1], d[0]); m.position.set(q[0], z + .68, -q[1]); g.add(m); } },
    /* locomotora de vapor negra n.º 6 con su ténder, vista en la calle de Google (2013); el morro mira al noroccidente */
    loco(x, y, d) { const z = suelo(x, y), n = [-d[1], d[0]], p = (u, v) => [x + d[0] * u + n[0] * v, y + d[1] * u + n[1] * v], P3 = (u, v, h) => [...p(u, v), z + h]; for (const s of [-.5, .5]) box(g, p(0, s), z + .16, 15, .07, .14, d, O.M.poste, false); for (let u = -7; u <= 7; u += .9) box(g, p(u, 0), z + .02, .2, 1.8, .15, d, O.M.madera, false);
      const tubo = (u0, u1, v, h, r0, r1, m, seg = 16) => { const B = O.buf(m), c = (u, r, t) => { const a = t / seg * Math.PI * 2; return P3(u, v + Math.cos(a) * r, h + Math.sin(a) * r); }; for (let q = 0; q < seg; q++) { B.quad(c(u1, r1, q), c(u1, r1, q + 1), c(u0, r0, q + 1), c(u0, r0, q)); B.tri(c(u1, r1, q), P3(u1, v, h), c(u1, r1, q + 1)); } };
      const rueda = (u, r) => { for (const s of [-1, 1]) { const a = P3(u, s * .47, r + .3), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .12, 16), C.loc); m.position.set(a[0], a[2], -a[1]); m.rotation.order = 'YXZ'; m.rotation.set(Math.PI / 2, Math.atan2(d[1], d[0]), 0); g.add(m); } };
      tubo(.2, 5.3, 0, 2.15, .72, .66, C.loc); tubo(5.3, 5.42, 0, 2.15, .6, .5, C.neg); box(g, p(2.6, 0), z + 1.15, 6.6, 1.0, .35, d, C.loc); box(g, p(2.4, 0), z + 1.55, 5.4, 2.1, .06, d, C.loc);
      cyl(g, p(4.8, 0), z + 2.75, .2, .2, .75, C.loc, 12); cyl(g, p(4.8, 0), z + 3.45, .34, .26, .16, C.loc, 12); cyl(g, p(3.2, 0), z + 2.7, .4, .34, .55, C.loc, 12); cyl(g, p(1.6, 0), z + 2.7, .36, .3, .5, C.loc, 12); box(g, p(5.55, 0), z + 2.85, .4, .42, .45, d, C.oxi); cyl(g, p(1, 0), z + 2.8, .05, .05, .3, C.ocre, 6, false);
      for (const s of [-1, 1]) { tubo(3.9, 4.9, s * .95, 1.0, .32, .32, C.loc, 12); tubo(4.9, 4.98, s * .95, 1.0, .3, .28, C.nar, 12); beam(g, P3(5.3, s * .5, 2.3), P3(6.2, s * .85, 1.35), .07, .07, C.nar, false); beam(g, P3(.3, s * .78, 2.75), P3(5.2, s * .72, 2.7), .04, .04, C.nar, false); beam(g, P3(-.4, s * .62, .85), P3(3.9, s * .62, .95), .08, .12, C.gris, false); }
      box(g, p(6.1, 0), z + .95, .5, 2.0, .35, d, C.loc); for (let k = -3; k <= 3; k++) beam(g, P3(6.3, k * .28, 1), P3(6.95, k * .16, .35), .07, .07, C.loc, false); for (const u of [.4, 1.6, 2.8]) rueda(u, .5); rueda(4.6, .32); rueda(5.5, .32);
      box(g, p(-.7, 0), z + 1.2, 1.7, 2.15, 1.15, d, C.loc); for (const u of [-1.45, .05]) for (const v of [-1, 1]) box(g, p(u, v), z + 2.3, .12, .12, 1, d, C.loc, false); box(g, p(-.7, 0), z + 3.25, 2.1, 2.4, .1, d, C.loc);
      box(g, p(-4.1, 0), z + 1, 4.4, 2.05, .25, d, C.loc); box(g, p(-4.1, 0), z + 1.25, 4.2, 2, 1.15, d, C.oxi); box(g, p(-4.1, 0), z + 2.4, 3.4, 1.6, .2, d, C.loc); for (const u of [-5.4, -4.6, -3.5, -2.7]) rueda(u, .33);
      const L = O.buf(std({ map: tex(64, 64, (c, w, h) => { c.fillStyle = '#1f2224'; c.fillRect(0, 0, w, h); c.fillStyle = '#d9a63a'; c.font = 'bold 56px Georgia, serif'; c.textAlign = 'center'; c.fillText('6', 32, 52); }), side: DS }), false); for (const s of [-1, 1]) L.quad(P3(-.7 + s * .35, -s * 1.09, 1.4), P3(-.7 - s * .35, -s * 1.09, 1.4), P3(-.7 - s * .35, -s * 1.09, 2.1), P3(-.7 + s * .35, -s * 1.09, 2.1), [1, 0, 0, 0, 0, 1, 1, 1]);
      for (const s of [3.4, -3.2]) { for (let u = -20; u <= 6; u += 1.3) cyl(g, p(u, s), suelo(...p(u, s)) - .1, .045, .045, .75, C.oxi, 5, false); for (const h of [.3, .58]) beam(g, [...p(-20, s), suelo(...p(-20, s)) + h], [...p(6, s), suelo(...p(6, s)) + h], .05, .05, C.oxi, false); } },
    /* portería: pórtico de madera sobre los dos carriles, techo verde claro con dos hastiales y caseta de ladrillo al centro */
    porteria(x, y, d) { const z = suelo(x, y), n = [-d[1], d[0]], p = (u, v) => [x + d[0] * u + n[0] * v, y + d[1] * u + n[1] * v], P3 = (u, v, h) => [...p(u, v), z + h], B = O.buf(C.vcl), W2 = 7.4, T = 2.6, al = 3.1, cu = 4.7;
      const cara = (...q) => { B.quad(...q); }; for (const s of [-1, 1]) cara(P3(s * T, -s * -W2, al), P3(s * T, -s * W2, al), P3(0, -s * W2, cu), P3(0, -s * -W2, cu));
      for (const s of [-1, 1]) for (const v of [-3.5, 3.5]) { const b = 2.7, f = s * (T + .9); cara(P3(f, v, cu), P3(0, v, cu), P3(0, v + b, al), P3(f, v + b, al)); cara(P3(f, v, cu), P3(0, v, cu), P3(0, v - b, al), P3(f, v - b, al)); for (const q of [-1, 1]) beam(g, P3(f - s * .1, v, cu - .1), P3(f - s * .1, v + q * b, al - .08), .14, .18, C.tro); beam(g, P3(f - s * .1, v - b, al - .1), P3(f - s * .1, v + b, al - .1), .14, .18, C.tro); beam(g, P3(f - s * .1, v, al), P3(f - s * .1, v, cu - .2), .12, .12, C.tro, false);
        for (const q of [-1, 1]) { cyl(g, p(f - s * .3, v + q * 2.5), z - .3, .13, .13, al + .25, C.tro, 6); beam(g, P3(f - s * .3, v + q * 2.5, 2.1), P3(f - s * .3, v + q * 1.4, al - .1), .1, .1, C.tro, false); } }
      box(g, p(0, 0), z - .2, 3.6, 1.5, 1.3, d, C.lad); box(g, p(0, 0), z + 1.1, 3.4, 1.35, 1.1, d, C.neg); box(g, p(0, 0), z + 2.2, 3.7, 1.6, .25, d, C.lad); for (const s of [-1, 1]) box(g, p(0, s * 6.8), z - .2, 2.4, .5, 1.3, d, C.lad);
      for (const s of [-1, 1]) for (let k = 0; k < 14; k++) box(g, p(4 + k, s * 5.6), suelo(...p(4 + k, s * 5.6)), 1, .2, .2, d, k & 1 ? C.neg : C.ocre, false);
      for (const v of [-3.4, 3.4]) { box(g, p(2.6, Math.sign(v) * .95), z, .3, .3, 1, d, C.ocre, false); beam(g, P3(2.6, Math.sign(v) * .95, .95), P3(2.6, Math.sign(v) * 5.2, .95), .08, .08, C.blan, false); } },
    torreluz(x, y, d) { const z = suelo(x, y); cyl(g, [x, y], z - .3, .22, .12, 17.5, C.gris, 8); for (let k = 0; k < 3; k++) box(g, [x, y], z + 16 + k * .6, 2.4, .25, .42, d, C.blan); },
    arco(x, y, d) { const z = suelo(x, y), a = s => [x + d[0] * s, y + d[1] * s]; for (const s of [-1.5, 1.5]) cyl(g, a(s), z - .2, .05, .05, 2.2, C.amar, 6); beam(g, [...a(-1.5), z + 2], [...a(1.5), z + 2], .1, .1, C.amar, false); },
    /* juego de troncos con bandas pintadas: torre techada, rampa, tobogán, túnel rojo óxido y puente colgante */
    juego(x, y, d, i) { const z = suelo(x, y), n = [-d[1], d[0]], p = (u, v) => [x + d[0] * u + n[0] * v, y + d[1] * u + n[1] * v], P3 = (u, v, h) => [...p(u, v), z + h], K = [C.rojo, C.azul, C.amar, C.verde];
      const poste = (u, v, h, k) => { cyl(g, p(u, v), z - .4, .09, .09, h + .4, C.tro, 6); cyl(g, p(u, v), z + .8, .098, .098, .35, K[(i + k) % 4], 6, false); }; let k = 0; for (const [c, h] of [[0, 3.1], [3.4, 2.4], [6.6, 2.4]]) { for (const u of [-.75, .75]) for (const v of [-.75, .75]) poste(c + u, v, h, k++); box(g, p(c, 0), z + 1.4, 1.7, 1.7, .1, d, C.tro); for (const s of [-1, 1]) beam(g, P3(c - .75, s * .75, 2.05), P3(c + .75, s * .75, 2.05), .1, .1, K[(k + i) % 4], false); }
      const m = new THREE.Mesh(new THREE.ConeGeometry(1.75, .75, 4), i & 1 ? K[(i >> 1) % 4] : C.tro); m.position.set(x, z + 3.4, -y); m.rotation.y = Math.PI / 4 + Math.atan2(d[1], d[0]); m.castShadow = true; g.add(m);
      for (const s of [-.3, .3]) beam(g, P3(-.8, s, 1.4), P3(-3, s, .1), .1, .1, C.tro, false); for (let q = 0; q < 8; q++) beam(g, P3(-.9 - q * .28, -.6, 1.42 - q * .165), P3(-.9 - q * .28, .6, 1.42 - q * .165), .13, .13, C.tro, false);
      beam(g, P3(.85, 0, 1.95), P3(2.6, 0, 1.95), .85, .85, C.oxi); for (let q = 0; q < 7; q++) { const t = (q + .5) / 7; beam(g, P3(4.2 + t * 1.6, -.55, 1.42 - Math.sin(Math.PI * t) * .22), P3(4.2 + t * 1.6, .55, 1.42 - Math.sin(Math.PI * t) * .22), .16, .1, q & 1 ? C.tro : C.azul, false); }
      beam(g, P3(7.4, 0, 1.45), P3(9.8, 0, .15), .55, .07, C.verde); beam(g, P3(0, .8, 1.45), P3(0, 3.2, .15), .55, .07, C.azul); },
    tobogan(x, y, d) { const z = suelo(x, y); for (const s of [-1.2, 1.2]) beam(g, [x - d[0] * 5 - d[1] * s, y - d[1] * 5 + d[0] * s, z + 3], [x + d[0] * 5 - d[1] * s, y + d[1] * 5 + d[0] * s, suelo(x + d[0] * 5, y + d[1] * 5) + .2], .9, .1, C.amar); box(g, [x - d[0] * 5.6, y - d[1] * 5.6], z - .3, 1.4, 3.6, 3.2, d, C.verde); },
    grada(x, y, d) { const z = suelo(x, y); for (let k = 0; k < 3; k++) box(g, [x - d[1] * k * .7, y + d[0] * k * .7], z - .3, 14, .7, .7 + k * .4, d, O.M.hormigon); }, fuente() { /* va con la glorieta */ } };
  /* baranda azul de las graderías del complejo acuático, bancas ocres del sendero y pancarta del restaurante */
  { const P = cc(EDIF.find(e => e.n === 'gradas-techo').P); for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; const zz = Math.max(...P.map(q => suelo(...q))); for (const h of [.6, 1.05]) beam(g, [...a, zz + h], [...b, zz + h], .06, .06, C.azul, false); }
    let d = 20; const s = D.sendas[0].P; for (let k = 1; k < s.length; k++) { const a = s[k - 1], b = s[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; while (d < l) { const p = [a[0] + t[0] * d - t[1] * 2.4, a[1] + t[1] * d + t[0] * 2.4], z = suelo(...p); for (const q of [-.8, .8]) box(g, [p[0] + t[0] * q, p[1] + t[1] * q], z - .1, .16, .5, .5, t, O.M.hormigon, false); box(g, p, z + .4, 1.9, .45, .07, t, C.ocre); box(g, [p[0] - t[1] * .24, p[1] + t[0] * .24], z + .6, 1.9, .06, .35, t, C.ocre, false); d += 55; } d -= l; }
    const E = [[26958, 28053], [26970, 28069]], l = Math.hypot(12, 16), ex = 12 / l, ey = 16 / l, q = (u, h) => [E[0][0] + ex * u + ey * .22, E[0][1] + ey * u - ex * .22, suelo(26958, 28053) + h], mL = std({ map: tex(512, 96, (c, w, h) => { const G2 = c.createLinearGradient(0, 0, w, 0); G2.addColorStop(0, '#3f8f5a'); G2.addColorStop(1, '#2f74a8'); c.fillStyle = G2; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 40px Arial'; c.fillText('RESTAURANTE Y CAFETERÍA', w / 2, 44, w - 20); c.font = '26px Arial'; c.fillText('Bosque Popular', w / 2, 80); }), side: DS }); O.buf(mL, false).quad(q(5, 3), q(11, 3), q(11, 4.2), q(5, 4.2), [0, 0, 1, 0, 1, 1, 0, 1]); }
  PIEZAS.forEach(([t, x, y, a], i) => HAZ[t](x, y, [Math.cos((t === 'avion' ? a + 180 : a) * Math.PI / 180), Math.sin((t === 'avion' ? a + 180 : a) * Math.PI / 180)], i));

  /* 7. carros en las filas que trae la foto, y faroles junto a la vía y los senderos principales */
  { const fila = (a, b, d, lleno) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 2.6), l = Math.hypot(d[0], d[1]); for (let k = 0; k < n; k++) if (R() < lleno) { O.carro([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)], [d[0] / l, d[1] / l], (R() * 6) | 0); BOSQ.carros++; } };
    fila([26918, 28006], [26919, 28022], [1, 0], .9); fila([26927, 28010], [26924, 27962], [1, .1], .85); fila([26966, 27925], [27000, 27926], [.1, 1], .5); fila([27088, 27826], [27104, 27813], [.6, .8], .8); fila([27177, 27822], [27190, 27822], [0, 1], .9); fila([27298, 27834], [27352, 27868], [-.55, .83], .85); fila([27378, 27890], [27392, 27902], [-.55, .83], .8); fila([27418, 27935], [27432, 27950], [-.6, .8], .8); fila([26676, 27898], [26706, 27906], [-.4, .9], .8); fila([26920, 27572], [26940, 27580], [.3, -.95], .5);
    const faros = (P, paso, off) => { let d = paso / 2; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (d < l) { const x = a[0] + (b[0] - a[0]) * d / l - (b[1] - a[1]) / l * off, y = a[1] + (b[1] - a[1]) * d / l + (b[0] - a[0]) / l * off; O.farola([x, y], off > 3 ? 6.5 : 4.2); BOSQ.faroles++; d += paso; } d -= l; } }; faros(D.via, 38, 3.9); if (D.sendas[0]) faros(D.sendas[0].P, 42, 1.9); if (D.sendas[1]) faros(D.sendas[1].P, 55, 1.6); }

  /* 8. los barrios de alrededor: planta de OpenStreetMap y cubierta según su color en la foto */
  { const PAL = ['#efe9da', '#e6d6b2', '#d9b48f', '#c98a6e', '#e8e4dc', '#dccfae', '#b9674a', '#efe3c4'].map(col);
    D.casas.forEach((c, i) => { const P = cc(c.P), cj = caja(P), A = areaP(P), Q = rnd(i * 7919 + 3), a = Q(), b = Q(); if (A < 9) return; const nave = A > 420, n = c.n || (nave ? 1 : A < 40 ? 1 : a < .75 ? 2 : 3), recta = A > .82 * cj.L * cj.W, teja = c.r === 't';
      const e = n > 9 ? (n > 16 ? 'con' : 'res') : nave ? 'gdm' : b < .7 ? 'cas' : b < .85 ? 'lad' : 'ter', inc = teja && recta && n < 5;
      V.edificio(P, null, { n, e, r: inc ? 'dos' : teja ? 'teja' : c.r === 'b' ? 'met' : c.r === 'a' ? 'azul' : a < .6 ? 'fib' : 'losa', m: inc ? 'teja' : undefined, col: e === 'cas' || e === 'ter' ? PAL[(b * 41 | 0) % PAL.length] : undefined, pp: .5 }, i); BOSQ.casas++; }); }

  const a = O.fin(), b = V.fin(), root = new THREE.Group(); root.name = 'bosque-popular'; a.traverse(o => { if (o.isMesh) o.userData.lejos = 2600; }); b.traverse(o => { if (o.isMesh) o.userData.lejos = 3600; }); root.add(a); root.add(b);
  root.traverse(o => { if (o.isMesh) { BOSQ.mallas++; if (o.material === mAgua || o.material === mRio || o.material === mMalla) o.castShadow = false; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } });
  G.scene.add(root); BOSQ.group = root; BOSQ.tri = O.tri + V.tri;
}
