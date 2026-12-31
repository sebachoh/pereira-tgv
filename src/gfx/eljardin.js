/* Barrio El Jardín (Pereira): la primera y la segunda etapa y los conjuntos de la tercera, entre la avenida de las Américas y las quebradas La Dulcera y La Parida.

   · Calles (carreras 17, 17B y 18 Bis, avenida 10, calles 36A y 36B) y senderos peatonales de OpenStreetMap; las 80 manzanas, las canchas y los parqueaderos se trazaron sobre
     la foto aérea de Esri; el relieve del juego se corrige con las cotas del IGAC 1:1.000. Todo eso lo escribe tools/eljardin.py en eljardindata.js.
   · Casas: en hileras de espalda con espalda, unos 6,5 m de frente, con el color de cubierta que se ve en la foto aérea. Las que dan a la calle llevan garaje con su
     tejadillo; las del sendero, antejardín con reja. Las fachadas (eljardinfac.js) siguen Street View de abril de 2024, pero no copian casa por casa: se turnan 46 dibujos.
   · El colegio, el salón comunal y los conjuntos salen de las plantas del IGAC con su altura; las fachadas de esos edificios son aproximadas.
   · Las casas que miran a la avenida son las de americas.js, y ahí se quedan. */
import * as THREE from 'three';
import { lerp, clamp } from '../util.js';
import { W, M as META, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { Buf, box, cyl } from './victoria.js';
import { Obra, Mascara, dentro, dlinea, bbox, centro, caja as rect, cancha, hash, rnd, techos } from './bloques.js';
import { arbol, ARB } from './arboles.js';
import { caja, barra, tubo, rgb } from './calle.js';
import { poner } from './carros.js';
import { materiales } from './circunvalar.js';
import { atlasJardin, FW, FP } from './eljardinfac.js';
import { JAR as D } from './eljardindata.js';

export const JARD = { ready: false, listo: false, group: null, casas: 0, tri: 0, arboles: 0, carros: 0, postes: 0, ocultos: 0 };
const BZ = bbox(D.zona, 0), enCaja = (x, y) => x > BZ[0] && x < BZ[2] && y > BZ[1] && y < BZ[3], enZona = (x, y) => enCaja(x, y) && dentro(x, y, D.zona);
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y)), ZC = .14, ZA = .3;
const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };

/* ───────── el relieve ───────── */
export function padElJardin() {
  const g = D.dz, dz = (x, y) => { const fx = (x - g.x0) / g.p, fy = (y - g.y0) / g.p; if (fx < 0 || fy < 0 || fx >= g.nx - 1 || fy >= g.ny - 1) return 0; const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * g.nx + i, q = g.v; return ((q[k] * (1 - u) + q[k + 1] * u) * (1 - v) + (q[k + g.nx] * (1 - u) + q[k + g.nx + 1] * u) * v) / 10; };
  const top = (x, y, z) => z + dz(x, y); (W.pads = W.pads || []).push({ x0: g.x0, y0: g.y0, x1: g.x0 + g.p * (g.nx - 1), y1: g.y0 + g.p * (g.ny - 1), calles: true, top, cut: top }); JARD.pad = true;
}

/* ───────── preguntas sobre la calzada y las casas ───────── */
const CEL = 12, REJ = new Map(); for (const L of D.bordes) for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], n = Math.max(1, Math.ceil(dir(a, b)[2] / 6)), ya = new Set(); for (let i = 0; i <= n; i++) { const c = Math.floor(lerp(a[0], b[0], i / n) / CEL) + '_' + Math.floor(lerp(a[1], b[1], i / n) / CEL); if (!ya.has(c)) { ya.add(c); (REJ.get(c) || REJ.set(c, []).get(c)).push([a, b]); } } }
const dBorde = (x, y) => { let d = CEL; const i = Math.floor(x / CEL), j = Math.floor(y / CEL); for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const S = REJ.get((i + p) + '_' + (j + q)); if (S) for (const s of S) d = Math.min(d, dlinea(x, y, s)); } return d; };
const CZ = D.asf.map(([P, H]) => ({ P, H, b: bbox(P, 0) })), enCalzada = (x, y) => CZ.some(c => x > c.b[0] && x < c.b[2] && y > c.b[1] && y < c.b[3] && dentro(x, y, c.P) && !c.H.some(h => dentro(x, y, h)));
const enVia = (x, y, m) => enCaja(x, y) && (enCalzada(x, y) || dBorde(x, y) < m);
/* las casas, desplegadas de sus filas: a, pie izquierdo del frente (visto desde fuera, a la derecha); e, avance; n, hacia fuera; g, antejardín */
const CASAS = []; D.filas.forEach(([p, q, calle, cod, prof], m) => { const [ux, uy, L] = dir(p, q), n = cod.length, w = L / n, nx = uy, ny = -ux; for (let i = 0; i < n; i++) if (cod[i] !== '-') { const d = prof[i], hay = k => k >= 0 && k < n && cod[k] !== '-'; const g = d >= 8.15 ? 2.5 : d >= 6.2 ? 1.4 : .6; CASAS.push({ m, i, w, d, g, calle, t: cod[i], ux, uy, nx, ny, a: [p[0] + ux * i * w - nx * g, p[1] + uy * i * w - ny * g], ini: !hay(i - 1), fin: !hay(i + 1), P: null }); } });
for (const c of CASAS) { const f = (u, o) => [c.a[0] + c.ux * u + c.nx * o, c.a[1] + c.uy * u + c.ny * o]; c.f = f; c.P = [f(0, 0), f(c.w, 0), f(c.w, -c.d), f(0, -c.d)]; }
const RC = new Map(); { const mete = (P, o) => { const b = bbox(P, 0); for (let i = Math.floor(b[0] / CEL); i <= Math.floor(b[2] / CEL); i++) for (let j = Math.floor(b[1] / CEL); j <= Math.floor(b[3] / CEL); j++) { const k = i + '_' + j; (RC.get(k) || RC.set(k, []).get(k)).push([P, o]); } }; for (const c of CASAS) mete([c.f(0, c.g), c.f(c.w, c.g), c.P[2], c.P[3]], c); for (const o of D.obra) mete(o[2], o); }
const enCasa = (x, y, m) => { const r = m || 0; for (const [px, py] of r ? [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]]) { const L = RC.get(Math.floor((x + px) / CEL) + '_' + Math.floor((y + py) / CEL)); if (L) for (const [P] of L) if (dentro(x + px, y + py, P)) return true; } return false; };

class Eje {
  constructor(P) { this.P = P; this.S = [0]; for (let k = 1; k < P.length; k++) this.S.push(this.S[k - 1] + dir(P[k - 1], P[k])[2]); this.L = this.S[P.length - 1]; }
  at(s) { const { P, S } = this; s = clamp(s, 0, this.L); let k = 1; while (k < P.length - 1 && S[k] < s) k++; const a = P[k - 1], b = P[k], l = S[k] - S[k - 1] || 1, t = (s - S[k - 1]) / l; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  pt(s, o) { const q = this.at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; }
}
const EJ = D.ejes.map(([id, t, h, P]) => Object.assign(new Eje(P), { id, t, h }));

/* ───────── antes de levantar la ciudad ───────── */
export function prepElJardin() {
  if (!JARD.pad || !W.roads || !W.cellPT) return; const gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || f(x, y); }, todo = (x, y) => enZona(x, y), mia = m => (x, y) => enZona(x, y) && enVia(x, y, m);
  W.roads.forEach(r => { const Q = r.P; if (Q.rio || Q.jar || r.cls === 3 || r.cls === 4) return; let n = 0, t = 0, v = 0; for (let k = 2; k < Q.length; k += 2) for (const u of [0, .25, .5, .75, 1]) { const x = lerp(Q[k - 2], Q[k], u), y = lerp(Q[k - 1], Q[k + 1], u); t++; if (enZona(x, y)) { n++; if (enCalzada(x, y)) v++; } } if (!n) return; Q.jar = true;
    if (r.cls >= 5) { if (n > t * .8) { Q.covered = true; for (const h of ['sinCalzada', 'sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, h, () => true); } else for (const h of ['sinCalzada', 'sinAnden']) gancho(Q, h, mia(3)); return; }
    if (v < n * .5 && r.cls < 2) return;   /* la avenida y sus enlaces */
    gancho(Q, 'sinCalzada', v > n * .7 ? mia(.6) : mia(3)); for (const h of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, h, v > n * .5 ? todo : mia(3)); });
  if (W.junc) for (const J of W.junc) if (enZona(J.x, J.y) && enVia(J.x, J.y, 1)) { J.sinAnden = true; J.lift = -3; }
  { const pv = W.sinSenal; W.sinSenal = (x, y) => (pv && pv(x, y)) || enZona(x, y); } { const pv = W.sinZona; W.sinZona = (x, y) => (pv && pv(x, y)) || enZona(x, y); }
  for (const b of D.quita) if (!W.bHide[b]) { W.bHide[b] = 1; JARD.ocultos++; }
  const m = new Mascara(BZ[0], BZ[1], BZ[2], BZ[3], 2); m.poli(D.zona, 0); m.aplica();   /* el verde del barrio se pone a mano */
  const n0 = ARB.lista.length; ARB.lista = ARB.lista.filter(a => !(enZona(a.x, a.y) && (enVia(a.x, a.y, .4) || enCasa(a.x, a.y, 1)))); JARD.talados = n0 - ARB.lista.length;
  if (META.labels && !META.labels.some(l => l[0] === 'El Jardín I Etapa')) META.labels.push(['El Jardín I Etapa', 930, 3040, 2], ['El Jardín II Etapa', 560, 2960, 2], ['El Jardín III Etapa', 880, 2835, 2]);
  JARD.listo = true;
}

/* ───────── construcción ───────── */
const BLA = rgb('#f1efe8'), GRI = rgb('#a5a298'), NEG = rgb('#1c1d1f'), LAD = rgb('#a4563c'), AMA = rgb('#e3b21c'), LOSA = rgb('#cbc8bd'), GRIS = rgb('#d2d0c8'), TEJADO = { g: ['#6f6d68', '#7a7872', '#64625d', '#827c70', '#74726c'], c: ['#a09d95', '#98948a', '#aaa89f'], b: ['#eceeed', '#e4e7e7'], a: ['#2f59a8', '#3a66b5'], r: ['#a8412f', '#b24a36'], t: ['#b98a72', '#c09078'] };
const LEJOS = { det: 420, rej: 330, mata: 300, suelo: 520, pint: 520, dib: 2600, mas: 2600, lam: 3200, tej: 2600 }, AC = 190;
export function buildElJardin() {
  if (!JARD.listo || JARD.ready) return;
  const O = new Obra('el-jardin'), M = materiales(), R = rnd(1936), LUCES = [], A = atlasJardin(), DS = THREE.DoubleSide, st = o => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .86, side: DS }, o));
  TRK.nightMats = (TRK.nightMats || []).concat([A.mat]); const T = techos(), con = m => { const k = m.clone(); k.vertexColors = true; return k; };
  const MT = { dib: A.mat, mas: st({}), det: st({ roughness: .75 }), lam: con(T.met), tej: con(T.teja), suelo: M.con, pint: M.pint, mata: st({ alphaTest: .42, map: follaje(), roughness: .9 }), rej: st({ roughness: .6, alphaTest: .4, map: (() => { const t = tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; for (let x = 4; x < w; x += 16) c.fillRect(x, 0, 5, h); c.fillRect(0, 5, w, 7); c.fillRect(0, h - 14, w, 7); }); t.wrapS = THREE.RepeatWrapping; return t; })() }) }; MT.lam.metalness = .1; MT.lam.roughness = .75;
  /* las casas van en baldosas, para que la cámara solo dibuje las que tiene delante */
  const Z = new Map(), bz = (k, x, y) => { const c = k + '|' + Math.floor(x / AC) + '|' + Math.floor(y / AC); return Z.get(c) || Z.set(c, new Buf()).get(c); };
  const K = { O, M, R, LUCES, A, bz, Ba: O.buf(M.asf, false, 2), Bn: O.buf(M.con, false, 2), Bv: O.buf(M.pas, false, 2), Bp: O.buf(M.pint, false, 3), Bc: O.buf(M.negro, false), pon: (p, h, e, dz) => { arbol(p[0], p[1], h, e, { z: suelo(p[0], p[1]) + (dz || 0) }); JARD.arboles++; }, carro: (p, d, z, o) => { poner(p, d, z === undefined ? suelo(p[0], p[1]) + ZC : z, o || { taxi: R() < .07 }); JARD.carros++; } };
  calles(K); for (const c of CASAS) casa(K, c); obras(K); canchas(K); verdes(K); redes(K); charcos(O, LUCES);
  const g = O.fin(); let tri = 0; for (const [c, b] of Z) { const k = c.split('|')[0], m = b.mesh(MT[k], k === 'mas' || k === 'lam' || k === 'dib' || k === 'tej', { suelo: 2, pint: 3 }[k] || 0); if (!m) continue; m.name = 'eljardin-' + k; m.userData.lejos = LEJOS[k]; const n = m.geometry.attributes.normal; for (let i = 0; i < n.count; i++) if (!(Math.abs(n.getX(i)) + Math.abs(n.getY(i)) + Math.abs(n.getZ(i)) > .01)) n.setXYZ(i, 0, 1, 0); m.geometry.computeBoundingSphere(); tri += m.geometry.index.count / 3; g.add(m); }
  G.scene.add(g); JARD.group = g; JARD.tri = Math.round(O.tri + tri); JARD.ready = true;
}

/* ───────── una casa ───────── */
/* las matas de los antejardines: seis dibujos de follaje en planos cruzados */
function follaje() {
  const R = rnd(77), V = [['#2f5a22', '#4c7f30', '#6ca045'], ['#3c6b2a', '#5d9038', '#86b450'], ['#2c5228', '#47743a', '#5f8f48'], ['#35602a', '#517f38', '#739c4c'], ['#466f2c', '#6d9a3c', '#9dbb58'], ['#2b4f2c', '#3f6e3c', '#5a8a50']], F = [null, null, '#d8324e', '#ef8fb4', '#f2b42e', '#f4efe8'];
  return tex(1536, 256, (c, w, h) => { c.clearRect(0, 0, w, h); for (let k = 0; k < 6; k++) { const x0 = k * 256 + 128;
    if (k === 1) for (let i = 0; i < 46; i++) { const a = Math.PI * (.08 + .84 * R()), l = 110 + R() * 110; c.strokeStyle = V[1][(R() * 3) | 0]; c.lineWidth = 5 + R() * 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0 + (R() - .5) * 30, 254); c.quadraticCurveTo(x0 + Math.cos(a) * l * .5, 254 - Math.sin(a) * l * 1.1, x0 + clamp(Math.cos(a) * l, -118, 118), 254 - Math.sin(a) * l * .85); c.stroke(); }
    else { c.strokeStyle = '#4a3a26'; c.lineWidth = 5; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(x0, 256); c.lineTo(x0 + i * 32, 130); c.stroke(); } for (let i = 0; i < 520; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * 108, x = x0 + Math.cos(a) * q, y = 140 + Math.sin(a) * q * .98, t = clamp((i / 520) * 2 + (140 - y) / 200, 0, 2.99) | 0; c.fillStyle = V[k][t]; c.beginPath(); c.ellipse(x, y, 5 + R() * 7, 3 + R() * 3.5, R() * 3.14, 0, 6.283); c.fill(); }
      if (F[k]) for (let i = 0; i < 46; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * 102, x = x0 + Math.cos(a) * q, y = 134 + Math.sin(a) * q * .9; c.fillStyle = F[k]; for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(x + Math.cos(j * 1.257) * 4.4, y + Math.sin(j * 1.257) * 4.4, 3.8, 0, 6.283); c.fill(); } c.fillStyle = '#f6d860'; c.beginPath(); c.arc(x, y, 2, 0, 6.283); c.fill(); } } } });
}
function mata(B, x, y, z, w, h, k, g) { const u0 = (k + .01) / 6, u1 = (k + .99) / 6; for (let i = 0; i < 3; i++) { const a = g + i * 1.047, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2; B.quad([x - c, y - s, z], [x + c, y + s, z], [x + c, y + s, z + h], [x - c, y - s, z + h], [u0, 0, u1, 0, u1, 1, u0, 1], [1, 1, 1]); } }
const COSTE = [.93, .97, 1, 1.02];
function casa(K, c) {
  const { A, R, bz } = K, { w, d, g } = c, cx = c.a[0], cy = c.a[1], B = bz('mas', cx, cy), Q = bz('dib', cx, cy), O = bz('det', cx, cy), Rj = bz('rej', cx, cy), S = bz('suelo', cx, cy), F = { a: c.a, tx: c.ux, ty: c.uy, nx: c.nx, ny: c.ny }, p3 = (u, o, z) => { const q = c.f(u, o); return [q[0], q[1], z]; }, r0 = hash(c.m * 7.7 + c.i * 1.31), r1 = hash(c.m * 3.1 + c.i * 5.7), r2 = hash(c.m * 1.9 + c.i * 9.1);
  /* qué fachada: tienda en algunas esquinas de calle; con garaje si da a la calle; en el sendero, sin él */
  const cl = c.calle ? ((c.ini || c.fin ? r1 < .22 : r1 < .035) ? 't' : r1 < .86 ? 'c' : 's') : 's', L = A.F.filter(s => s.t === cl), s = L[(r0 * L.length) | 0], esp = cl !== 't' && r2 < .5, U = u => (esp ? FW - u : u) / FW * w, par = v => { const a = U(v[0]), b = U(v[1]); return a < b ? [a, b] : [b, a]; };
  const col = rgb(s.col).map(v => v * .97), zz = [p3(0, 0, 0), p3(w, 0, 0), p3(w, -d, 0), p3(0, -d, 0)].map(p => suelo(p[0], p[1])), zf = Math.max(zz[0], zz[1]), z = Math.max(zf + ZA + .06, lerp(zf, Math.max(zz[2], zz[3]), .25) + ZA), h = s.h, zT = z + h, zmin = Math.min(...zz) - 1.2, k = COSTE[(r1 * 37 | 0) % 4], tin = [k, k, k * .995], cornisa = h > s.n * FP + .3;
  /* frente; de él sale todo lo demás */
  { const [u0, v0, u1, v1] = s.uv, a = esp ? u1 : u0, b = esp && cl !== 't' ? u0 : u1; Q.quad(p3(0, 0, z), p3(w, 0, z), p3(w, 0, zT), p3(0, 0, zT), [a, v0, b, v0, b, v1, a, v1], tin); if (z > zmin + 1.2) B.quad(p3(0, 0, zmin), p3(w, 0, zmin), p3(w, 0, z), p3(0, 0, z), null, GRI); }
  /* cubierta: aguas al frente y al patio, o una sola que cae hacia atrás, detrás de la cornisa */
  const tz = c.t, terraza = s.n < 3 && tz === 'g' && r2 > .4 && r2 < .52, dos = !cornisa, he = zT - (cornisa ? .28 : .02), pend = tz === 't' ? .28 : .17, om = dos ? -d * .48 : 0, hr = he + (dos ? d * .48 * pend : 0), hb = dos ? hr - (d + om) * pend : he - d * pend * .55, TB = tz === 't' ? bz('tej', cx, cy) : bz('lam', cx, cy), tl = TEJADO[tz], tc = rgb(tl[(r0 * 91 | 0) % tl.length]).map(v => v * (.92 + r1 * .16)), agua = (u0, u1, o0, z0, o1, z1) => TB.quad(p3(u0, o0, z0), p3(u1, o0, z0), p3(u1, o1, z1), p3(u0, o1, z1), [u0 / 2.4, 0, u1 / 2.4, 0, u1 / 2.4, Math.abs(o1 - o0) / 2.4, u0 / 2.4, Math.abs(o1 - o0) / 2.4], tc);
  if (terraza) { B.quad(p3(0, 0, he), p3(w, 0, he), p3(w, -d, he), p3(0, -d, he), null, rgb('#a8a49a')); const zr = he + 2.35, o1 = -d * .62; agua(-.1, w + .1, .35, zr, o1, zr + .5); for (const u of [.12, w - .12]) for (const [o, q] of [[-.15, zr + .06], [o1 + .1, zr + .45]]) { const p = c.f(u, o); barra(O, [...p, he], [...p, q], .045, NEG); } Rj.quad(p3(.05, -.05, he + .1), p3(w - .05, -.05, he + .1), p3(w - .05, -.05, he + 1.1), p3(.05, -.05, he + 1.1), [0, 0, w / .95, 0, w / .95, 1, 0, 1], [.1, .1, .11]); }
  else if (dos) { agua(-.04, w + .04, .55, he - .55 * pend, om, hr); agua(w + .04, -.04, -d - .3, hb - .3 * pend, om, hr); caja(O, F, -.04, w + .04, .5, .56, he - .55 * pend - .16, he - .55 * pend + .02, r0 < .5 ? BLA : rgb('#5a4030')); }
  else { agua(0, w, -.12, he, -d - .3, hb); B.quad(p3(0, -.12, he - .1), p3(w, -.12, he - .1), p3(w, -.12, zT), p3(0, -.12, zT), null, col); B.quad(p3(0, 0, zT), p3(w, 0, zT), p3(w, -.12, zT), p3(0, -.12, zT), null, BLA); }
  const zb = terraza ? he : hb;
  /* costados: con dibujo en las puntas de la hilera, lisos entre vecinas; y el fondo que da al patio */
  for (const [u, pt] of [[0, c.ini], [w, c.fin]]) { const q = A.cos[(r2 * 53 | 0) % 3], sn = u ? 1 : -1; if (pt) { const v = (o, zz) => [lerp(q[0], q[2], clamp(-o / 11, 0, 1)), lerp(q[1], q[3], clamp((zz - z) / 8.6, 0, 1))], P = [[0, z], [-d, z], [-d, zb], [om, terraza ? he : hr], [0, he]]; const V = P.map(([o, y]) => [p3(u, o, y), v(o, y)]); for (const [i, j, l] of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) Q.tri(V[i][0], V[j][0], V[l][0], [...V[i][1], ...V[j][1], ...V[l][1]], col); B.quad(p3(u, 0, zmin), p3(u, -d, zmin), p3(u, -d, z), p3(u, 0, z), null, GRI); }
    else { B.quad(p3(u, 0, zmin), p3(u, -d, zmin), p3(u, -d, zb), p3(u, 0, he), null, col); if (om) B.tri(p3(u, 0, he), p3(u, -d, zb), p3(u, om, hr), null, col); } if (cornisa) B.quad(p3(u, 0, he - .1), p3(u, -.12, he - .1), p3(u, -.12, zT), p3(u, 0, zT), null, col); }
  { const q = A.fon, v1 = lerp(q[1], q[3], clamp((zb - z) / 6, .3, 1)); Q.quad(p3(w, -d, z), p3(0, -d, z), p3(0, -d, zb), p3(w, -d, zb), [q[0], q[1], q[2], q[1], q[2], v1, q[0], v1], col); B.quad(p3(w, -d, zmin), p3(0, -d, zmin), p3(0, -d, z), p3(w, -d, z), null, GRI); }
  /* balcones: placa y baranda */
  s.bal.forEach((b, i) => { if (!b) return; const [u0, u1] = par(b), zq = z + FP * (i + 1), o = Math.min(.9, g * .45 + .2), rc = r1 < .3 ? [.85, .85, .83] : [.1, .1, .11]; caja(O, F, u0, u1, 0, o, zq - .16, zq + .03, BLA); const h1 = zq + .98, r = (a, q, l) => Rj.quad([a[0], a[1], zq], [q[0], q[1], zq], [q[0], q[1], h1], [a[0], a[1], h1], [0, 0, l / .95, 0, l / .95, 1, 0, 1], rc); r(c.f(u0, o - .04), c.f(u1, o - .04), u1 - u0); r(c.f(u0, 0), c.f(u0, o), o); r(c.f(u1, o), c.f(u1, 0), o); if (r0 < .5) for (let u = u0 + .3; u < u1 - .4; u += .8) { caja(O, F, u, u + .5, o - .02, o + .16, zq + .5, zq + .68, LAD); const q = c.f(u + .25, o + .07); mata(bz('mata', cx, cy), q[0], q[1], zq + .62, .62, .42, (R() * 6) | 0, R() * 3); } });
  /* tejadillo sobre el garaje o la puerta */
  const alero = (u0, u1, zq, o, tipo) => { const y1 = zq + .5; if (tipo) bz('tej', cx, cy).quad(p3(u0, o, zq), p3(u1, o, zq), p3(u1, .02, y1), p3(u0, .02, y1), [0, 0, (u1 - u0) / 2.4, 0, (u1 - u0) / 2.4, o / 2.4, 0, o / 2.4], [1, .95, .9]); else O.quad(p3(u0, o, zq + .2), p3(u1, o, zq + .2), p3(u1, .02, y1), p3(u0, .02, y1), null, rgb(r2 < .5 ? '#c9d2cf' : '#8d9496')); for (const u of [u0 + .06, u1 - .06]) barra(O, p3(u, .02, zq + .02), p3(u, o - .06, zq + (tipo ? -.02 : .18)), .025, NEG); };
  if (g > 1.2) { if (s.gar) { const [u0, u1] = par(s.gar); if (r1 < .62) alero(u0 - .1, u1 + .1, z + 2.42, r1 < .3 ? Math.min(g - .1, 2.3) : 1, r1 < .4); } else if (s.pb !== 't' && r1 < .5) { const [u0, u1] = par(s.pu); alero(u0 - .35, u1 + .35, z + 2.25, .9, r1 < .35); } }
  /* antejardín: piso duro frente al garaje y la puerta, prado o jardín en lo demás, y al borde muro bajo con reja y vano de entrada */
  if (g > .5) {
    const N = 2, piso = (u0, u1, B1, t, colr, dz) => { for (let j = 0; j < N; j++) { const o0 = g * j / N, o1 = g * (j + 1) / N, v = (u, o) => { const q = c.f(u, o), zs = suelo(q[0], q[1]) + ZA; return [q[0], q[1], lerp(z - .02, zs, clamp(o / g, 0, 1) ** .8) + dz]; }; B1.quad(v(u0, o1), v(u1, o1), v(u1, o0), v(u0, o0), [u0 / t, o1 / t, u1 / t, o1 / t, u1 / t, o0 / t, u0 / t, o0 / t], colr); } }, duro = [rgb('#b9b5a9'), rgb('#a8604a'), rgb('#c4b9a4'), rgb('#9d9a92')][(r0 * 71 | 0) % 4];
    piso(0, w, S, 2.4, duro, 0); const zb0 = suelo(...c.f(0, g)) + ZA, zb1 = suelo(...c.f(w, g)) + ZA; B.quad(p3(0, g, zb0 - 1), p3(w, g, zb1 - 1), p3(w, g, zb1), p3(0, g, zb0), null, GRI);
    const pas = s.gar ? par([Math.min(s.gar[0], s.pu[0]) - .1, s.gar[1] + .1]) : s.pb === 't' ? [0, w] : par([s.pu[0] - .15, s.pu[1] + .15]), libres = [[0, pas[0]], [pas[1], w]].filter(v => v[1] - v[0] > .7), zq = (u, o) => { const q = c.f(u, o); return lerp(z - .02, suelo(q[0], q[1]) + ZA, clamp(o / g, 0, 1) ** .8); };
    if (g > 1.2) for (const [u0, u1] of libres) { const mur = .35 + r1 * .3, cm = r2 < .3 ? LAD : r2 < .55 ? rgb('#a59a88') : col, za = zq(u0, g), zc = zq(u1, g), o = g - .14; if (cerrada(c, r2)) { const y = Math.max(za, zc) + mur; caja(O, F, u0 + .02, u1 - .02, o, g - .02, Math.min(za, zc) - .3, y, cm); Rj.quad(p3(u0, g - .08, y), p3(u1, g - .08, y), p3(u1, g - .08, y + .85), p3(u0, g - .08, y + .85), [0, 0, (u1 - u0) / .95, 0, (u1 - u0) / .95, 1, 0, 1], r1 > .85 ? [.85, .85, .83] : [.09, .09, .1]); }
      if (r0 < .72) { const q0 = u0 + .25, q1 = u1 - .25, zj = zq((q0 + q1) / 2, g * .5); caja(O, F, q0, q1, g * .22, g * .72, zj - .4, zj + .14, cm); caja(S, F, q0 + .08, q1 - .08, g * .22 + .08, g * .72 - .08, zj + .1, zj + .15, [.3, .2, .13]); for (let u = q0 + .3; u < q1 - .1; u += .48) { const q = c.f(u, g * (.36 + R() * .22)), a = .6 + R() * .5; mata(bz('mata', cx, cy), q[0], q[1], zj + .1, a, a * (.75 + R() * .5), (R() * 6) | 0, R() * 3); } if (R() < .3) K.pon(c.f((u0 + u1) / 2, g * .5), 1.5 + R() * 1.1, ['robelini', 'robelini', 'ficus', 'arbusto'][(R() * 4) | 0], ZA); } }
    if (cerrada(c, r2) && g > 1.2 && s.pb !== 't') { const za = zq(pas[0], g), zc = zq(pas[1], g); for (const u of [pas[0], pas[1]]) if (u > .1 && u < w - .1) caja(O, F, u - .11, u + .11, g - .24, g - .02, Math.min(za, zc) - .3, Math.max(za, zc) + 1.4, r2 < .3 ? LAD : col);
      /* la hoja queda abierta hacia adentro, para que se pueda entrar */ if (pas[1] - pas[0] < 2) Rj.quad(p3(pas[0] + .05, g - .15, za + .05), p3(pas[0] + .05, g - 1, za + .05), p3(pas[0] + .05, g - 1, za + 1.25), p3(pas[0] + .05, g - .15, za + 1.25), [0, 0, .9, 0, .9, 1, 0, 1], [.09, .09, .1]); }
    if (!c.fin && r1 < .55 && g > 1.2) { const y0 = zq(w, .1) + .75, y1 = zq(w, g) + .75; O.quad(p3(w, 0, y0 - 1.4), p3(w, g, y1 - 1.4), p3(w, g, y1), p3(w, 0, y0), null, col); }
  }
  /* contador, tanque, antena */
  { const u = U(s.pu[1] + .32); caja(O, F, u - .12, u + .12, 0, .09, z + 1.3, z + 1.64, r0 < .15 ? AMA : rgb('#c9cccc')); }
  if (r1 > .62 && !terraza) { const q = c.f(w * (.3 + r0 * .4), om ? om - .3 : -d * .5), y = om ? hr - .2 : he - d * .3 * pend; const neg = r0 < .6 ? NEG : rgb('#27508f'); tubo(O, q[0], q[1], y - .3, y + 1, .5, .46, neg, 8); tubo(O, q[0], q[1], y + 1, y + 1.18, .46, .12, neg, 8); }
  if (r2 > .7) { const q = c.f(w * .8, -.9), y = he; barra(O, [...q, y - .3], [...q, y + .9], .025, NEG); tubo(O, q[0] + c.nx * .12, q[1] + c.ny * .12, y + .7, y + .78, .34, .05, rgb('#b9bdbf'), 7); }
  JARD.casas++;
}
const cerrada = (c, r) => r < (c.calle ? .7 : .88);

/* ───────── calles, andenes y pintura ───────── */
function losa(B, P, H, dz, t, max, col) {
  const all = P.concat(...H), V = p => new THREE.Vector2(p[0], p[1]), Tr = THREE.ShapeUtils.triangulateShape(P.map(V), H.map(h => h.map(V))), memo = new Map(), vert = (x, y) => { const k = Math.round(x * 100) + '_' + Math.round(y * 100); let i = memo.get(k); if (i === undefined) { i = B.v([x, y, suelo(x, y) + dz], x / t, y / t, col); memo.set(k, i); } return i; };
  const sub = (a, b, c, d) => { const l0 = dir(a, b)[2], l1 = dir(b, c)[2], l2 = dir(c, a)[2], m = Math.max(l0, l1, l2); if (m > max && d < 14) { const q = m === l0 ? [a, b, c] : m === l1 ? [b, c, a] : [c, a, b], n = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2]; sub(q[0], n, q[2], d + 1); sub(n, q[1], q[2], d + 1); return; } const i = vert(...a), j = vert(...b), k = vert(...c); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) B.i.push(i, j, k); else B.i.push(i, k, j); };
  for (const f of Tr) sub(all[f[0]], all[f[1]], all[f[2]], 0);
}
function calles(K) {
  const { Ba, Bn, Bp, R, carro } = K; for (const [P, H] of D.asf) losa(Ba, P, H, ZC, 12, 3); for (const [P, H] of D.anden) losa(Bn, P, H, ZA, 2.2, 3.4, LOSA); for (const [P, H] of D.sard) losa(Bn, P, H, ZA, 3, 3, GRIS);
  for (const L of D.bordes) for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], l = dir(a, b)[2], n = Math.max(1, Math.ceil(l / 3)), lado = enCalzada((a[0] + b[0]) / 2 + (b[1] - a[1]) / l * .1, (a[1] + b[1]) / 2 - (b[0] - a[0]) / l * .1) ? -1 : 1; if (l < .02) continue; for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], zp = suelo(...p), zq = suelo(...q); Bn.quad([...p, zp + ZC - .06], [...q, zq + ZC - .06], [...q, zq + ZA], [...p, zp + ZA], [0, 0, l / n / 3, 0, l / n / 3, .06, 0, .06], GRIS);
      /* y una tira bajo el sardinel, para que no asome el pasto en la junta con el andén */ const nx = (b[1] - a[1]) / l * .34 * lado, ny = -(b[0] - a[0]) / l * .34 * lado, e = ZA - .012, A1 = [...p, zp + e], B1 = [...q, zq + e], C1 = [q[0] + nx, q[1] + ny, zq + e], D1 = [p[0] + nx, p[1] + ny, zp + e]; if (lado > 0) Bn.quad(D1, C1, B1, A1, [0, 0, 1, 0, 1, .1, 0, .1], GRIS); else Bn.quad(A1, B1, C1, D1, [0, 0, 1, 0, 1, .1, 0, .1], GRIS); } }
  const z3 = (p, dz) => [p[0], p[1], suelo(p[0], p[1]) + ZC + (dz || .03)], PQ = D.parq.map(P => ({ P, b: bbox(P, 0) })), enPq = (x, y) => PQ.some(q => x > q.b[0] && x < q.b[2] && y > q.b[1] && y < q.b[3] && dentro(x, y, q.P));
  const raya = (E, s0, s1, o, w, col, trazo, hueco) => { const paso = trazo || 3; for (let s = s0; s < s1; s += paso + (hueco || 0)) { const e = Math.min(s1, s + paso), m = E.pt((s + e) / 2, o); if (!enCalzada(m[0], m[1])) continue; Bp.quad(z3(E.pt(s, o + w)), z3(E.pt(s, o)), z3(E.pt(e, o)), z3(E.pt(e, o + w)), null, col); } };
  const otro = (E, s, m) => { const p = E.at(s); return EJ.some(Q => Q !== E && Q.h > 2.2 && dlinea(p[0], p[1], Q.P) < m); };
  for (const E of EJ) { const amarilla = E.t === 'tertiary' || [535307878, 535307877, 76224606].includes(E.id);
    if (amarilla) { raya(E, 3, E.L - 3, -.06, .12, AMA, 2.6, 3.6); for (const o of [E.h - .28, -E.h + .18]) raya(E, 0, E.L, o, .1, BLA, 3, 0); } else if (E.h > 3.1 && E.L > 50) raya(E, 6, E.L - 6, -.06, .11, AMA, 2.4, 4);
    /* reductores de velocidad */ if (E.h > 3 && E.L > 90) for (let s = 45; s < E.L - 20; s += 95) { const p = E.at(s); if (otro(E, s, 10)) continue; const f = { a: E.pt(s, E.h - .3), tx: p[3], ty: -p[2], nx: p[2], ny: p[3] }, n = 7, w = (E.h * 2 - .6) / n; for (let k = 0; k < n; k++) caja(K.bz('det', p[0], p[1]), f, k * w, (k + 1) * w - .03, -.22, .22, suelo(...E.pt(s, E.h - .3 - (k + .5) * w)) + ZC - .1, suelo(...E.pt(s, E.h - .3 - (k + .5) * w)) + ZC + .07, k % 2 ? NEG : AMA); }
    /* cebras en las bocas de la carrera 17 y la avenida 10 */ if (E.h > 3 && E.L > 40) for (const [s, g] of [[9, 1], [E.L - 12, 1]]) { if (!otro(E, s < 20 ? 0 : E.L, 5)) continue; for (let o = -E.h + .3; o < E.h - .5; o += .95) { const c = E.pt(s + 1.4 * g, o); if (enCalzada(...c)) Bp.quad(z3(E.pt(s, o + .48)), z3(E.pt(s, o)), z3(E.pt(s + 2.8, o)), z3(E.pt(s + 2.8, o + .48)), null, BLA); } }
    /* tapas de alcantarilla */ for (let s = 16; s < E.L - 6; s += 37) { const p = E.pt(s, .8), z = suelo(...p) + ZC + .016; for (let k = 0; k < 10; k++) { const a = k * .6283, b = a + .6283; Bp.tri([...p, z], [p[0] + Math.cos(a) * .34, p[1] + Math.sin(a) * .34, z], [p[0] + Math.cos(b) * .34, p[1] + Math.sin(b) * .34, z], null, [.2, .19, .18]); } }
    /* carros a la orilla */ if (E.h > 2.9) for (const g of [1, -1]) for (let s = 8 + R() * 6; s < E.L - 6; s += 6) { if (R() > (E.id === 529539754 || E.id === 76224606 ? .05 : amarilla ? .1 : g > 0 ? .3 : .16)) continue; const p = E.pt(s, g * (E.h - .98)), q = E.at(s); if (!enCalzada(...p) || enPq(...p) || otro(E, s, 9) || dBorde(...p) < .7) continue; carro(p, [q[2] * -g, q[3] * -g]); }
    /* y alguno rodando */ if (E.L > 120) for (const g of [1, -1]) { const s = E.L * (.3 + R() * .4), q = E.at(s); if (!otro(E, s, 9)) carro(E.pt(s, -g * 1.6), [q[2] * g, q[3] * g]); } }
  /* parqueaderos: dos filas de plazas contra los lados largos */
  D.parq.forEach((P, n) => { const c = rect(P); if (c.W < 6) return; const filas = c.W > 13 ? [-1, 1] : [1]; for (const f of filas) for (let u = -c.L / 2 + 1.3; u < c.L / 2 - .2; u += 2.6) { const v = f * (c.W / 2 - 2.6), a = c.pt(u - 1.3, f * (c.W / 2 - .3)), b = c.pt(u - 1.3, f * (c.W / 2 - 4.9)), p = c.pt(u, v); if (!enCalzada(...p) || !dentro(...p, P)) continue; const k = [c.ux * .05, c.uy * .05]; if (enCalzada(...a) && enCalzada(...b)) Bp.quad(z3([a[0] - k[0], a[1] - k[1]]), z3([a[0] + k[0], a[1] + k[1]]), z3([b[0] + k[0], b[1] + k[1]]), z3([b[0] - k[0], b[1] - k[1]]), null, n % 3 ? BLA : AMA); if (R() < .55 && !enCasa(...p, .8)) carro(p, [-c.uy * f, c.ux * f], undefined, { corto: 1 }); } });
}

/* ───────── colegio, salón comunal, conjuntos ───────── */
function obras(K) {
  const { O } = K; D.obra.forEach(([h, t, P, H], i) => { const c = centro(P), A = rect(P), conj = c[0] > 690 && c[1] < 2882, col = c[0] < 562 && c[1] > 3060, blanco = c[0] < 712 && c[1] < 2902, m = { b: 'met', a: 'gris', r: 'roja', t: 'teja', g: 'fib', c: 'gris' }[t];
    const zg = Math.min(...P.map(p => suelo(...p))), alto = clamp(h, 2.6, 17);
    if (A.L * A.W < 34) { O.edificio(P, H, { n: 1, e: 'bla', r: 'losa', pp: .1, z0: zg - .5 + .3 }, i); return; }
    if (conj) O.edificio(P, H, { n: Math.max(3, Math.min(5, Math.round(alto / 3.2))), e: i % 3 === 1 ? 'lad' : i % 3 ? 'cre' : 'bla', r: 'losa', col: [.98, .96, .92] }, i);
    else if (col) O.edificio(P, H, { n: alto > 7 ? 2 : 1, e: 'lad', r: H.length || P.length > 14 ? 'losa' : 'dos', m: 'teja', naves: A.W > 26 ? 3 : 1 }, i);
    else if (blanco && A.L * A.W > 500) O.edificio(P, H, { n: 2, e: 'bla', r: 'met' }, i);
    else O.edificio(P, H, { n: alto > 6.2 ? 2 : 1, e: A.L * A.W > 160 ? 'lad' : 'cre', r: P.length < 9 ? 'dos' : 'losa', m }, i); });
}

/* ───────── canchas y parques ───────── */
function canchas(K) {
  const { O, M, bz, LUCES } = K, malla = (P, h, hueco) => { P.forEach((a, i) => { const b = P[(i + 1) % P.length], [dx, dy, l] = dir(a, b), n = Math.max(1, Math.round(l / 3)); for (let k = 0; k < n; k++) { const p = [a[0] + dx * l * k / n, a[1] + dy * l * k / n], q = [a[0] + dx * l * (k + 1) / n, a[1] + dy * l * (k + 1) / n], zp = suelo(...p), zq = suelo(...q); tubo(bz('det', ...p), p[0], p[1], zp - .3, zp + h, .04, .04, rgb('#7d8486'), 5); if (i === hueco && k === (n >> 1)) continue; barra(bz('det', ...p), [...p, zp + h], [...q, zq + h], .025, rgb('#7d8486')); B.quad([...p, zp + .05], [...q, zq + .05], [...q, zq + h], [...p, zp + h], [0, 0, l / n / 1.4, 0, l / n / 1.4, h / 1.4, 0, h / 1.4]); } }); };
  const mm = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, alphaTest: .3, roughness: .6, map: (() => { const t = tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#8b9294'; c.lineWidth = 2.4; for (let k = -8; k < 16; k++) { c.beginPath(); c.moveTo(k * 16, 0); c.lineTo(k * 16 + 128, 128); c.moveTo(k * 16 + 128, 0); c.lineTo(k * 16, 128); c.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() }), B = O.buf(mm, false);
  const mats = {}; D.canchas.forEach(([t, P], i) => { const c = rect(P), m = t === 'tierra' ? O.S.tie : mats[t] || (mats[t] = cancha(t)); O.losa(P, [], .17, m, t === 'tierra' ? 4 : 0, c, 3); if (i !== 6 && i !== 7) malla(P, t === 'multi' || t === 'azul' ? 3 : 1.1, 0);
    /* arcos y tableros */ for (const s of [-1, 1]) { const p = c.pt(s * (c.L / 2 - 1), 0), d = [-c.uy, c.ux], z = suelo(...p) + .1, k = bz('det', ...p); if (t === 'arena') { continue; } const w = 1.6, a = [p[0] + d[0] * w, p[1] + d[1] * w], b = [p[0] - d[0] * w, p[1] - d[1] * w]; barra(k, [...a, z], [...a, z + 2.1], .05, BLA); barra(k, [...b, z], [...b, z + 2.1], .05, BLA); barra(k, [...a, z + 2.1], [...b, z + 2.1], .05, BLA); if (t === 'multi' || t === 'azul') { const f = [-c.ux * s, -c.uy * s], q = [p[0] - f[0] * .3, p[1] - f[1] * .3]; barra(k, [...q, z], [...q, z + 3.3], .06, GRI); barra(k, [...q, z + 3.2], [q[0] + f[0] * .9, q[1] + f[1] * .9, z + 3.3], .05, GRI); caja(k, { a: [q[0] + f[0] * .95 - d[0] * .9, q[1] + f[1] * .95 - d[1] * .9], tx: d[0], ty: d[1], nx: f[0], ny: f[1] }, 0, 1.8, 0, .05, z + 2.9, z + 3.95, BLA); } }
    if (t === 'arena') { const a = c.pt(0, c.W / 2 - 1), b = c.pt(0, -c.W / 2 + 1), z = suelo(...a) + .1, k = bz('det', ...a); barra(k, [...a, z], [...a, z + 2.45], .05, NEG); barra(k, [...b, z], [...b, z + 2.45], .05, NEG); B.quad([...a, z + 1.5], [...b, z + 1.5], [...b, z + 2.4], [...a, z + 2.4], [0, 0, 8, 0, 8, .9, 0, .9]); }
    /* dos reflectores por cancha */ if (i < 6) for (const s of [-1, 1]) { const p = c.pt(s * c.L * .28, c.W / 2 + 1.2), z = suelo(...p); if (enCasa(...p, .4)) continue; cyl(O.parts, p, z - .3, .1, .07, 7.6, M.galv, 7); box(O.parts, p, z + 7.1, .8, .3, .4, [c.ux, c.uy], O.M.luz); LUCES.push([...c.pt(s * c.L * .25, 0), 11]); } });
  /* graderías de la cancha del occidente y juegos infantiles en los parques */
  { const c = rect(D.canchas[5][1]), a = c.pt(-c.L / 2 + 2, -c.W / 2 - .6), b = c.pt(c.L / 2 - 2, -c.W / 2 - .6), [tx, ty, l] = dir(a, b), F = { a, tx, ty, nx: ty, ny: -tx }, z = suelo(...a); for (let k = 0; k < 3; k++) caja(bz('mas', ...a), F, 0, l, k * .75, k * .75 + .75, z - .8, z + .42 * (k + 1), BLA); }
  const juego = (x, y, g) => { if (enVia(x, y, 1) || enCasa(x, y, 3)) return; const z = suelo(x, y) + .05, k = bz('det', x, y), q = (u, o) => [x + Math.cos(g) * u - Math.sin(g) * o, y + Math.sin(g) * u + Math.cos(g) * o], P = [q(-6, -4), q(6, -4), q(6, 4), q(-6, 4)], ROJ = rgb('#c8382c'), AZ = rgb('#2a62b8'); O.losa(P, [], .06, O.S.tie, 3, null, 3);
    for (const u of [-4.4, -.8]) for (const o of [-.9, .9]) barra(k, [...q(u, o), z], [...q(u, 0), z + 2.3], .045, AZ); barra(k, [...q(-4.4, 0), z + 2.3], [...q(-.8, 0), z + 2.3], .045, AZ); for (const u of [-3.4, -1.8]) { for (const e of [-.22, .22]) barra(k, [...q(u + e, 0), z + 2.3], [...q(u + e, 0), z + .5], .012, GRI); barra(k, [...q(u - .25, 0), z + .5], [...q(u + .25, 0), z + .5], .06, NEG); }
    for (const [u, o] of [[2, -.5], [3, -.5], [2, .5], [3, .5]]) barra(k, [...q(u, o), z], [...q(u, o), z + 2.4], .05, ROJ); const pl = (a, b, c, d, col) => k.quad(a, b, c, d, null, col); pl([...q(2, -.5), z + 1.4], [...q(3, -.5), z + 1.4], [...q(3, .5), z + 1.4], [...q(2, .5), z + 1.4], AMA); pl([...q(3, -.4), z + 1.4], [...q(5.4, -.4), z + .15], [...q(5.4, .4), z + .15], [...q(3, .4), z + 1.4], AMA); for (const o of [-.4, .4]) pl([...q(3, o), z + 1.4], [...q(5.4, o), z + .15], [...q(5.4, o), z + .4], [...q(3, o), z + 1.65], ROJ); pl([...q(1.8, -.7), z + 2.4], [...q(3.2, -.7), z + 2.4], [...q(3.2, 0), z + 3], [...q(1.8, 0), z + 3], ROJ); pl([...q(3.2, .7), z + 2.4], [...q(1.8, .7), z + 2.4], [...q(1.8, 0), z + 3], [...q(3.2, 0), z + 3], ROJ); for (let j = 1; j < 5; j++) barra(k, [...q(2, -.45), z + j * .28], [...q(2, .45), z + j * .28], .03, GRI); };
  for (const j of JUEGOS) juego(...j);
  const banca = (x, y, g) => { if (enVia(x, y, .3) || enCasa(x, y, 1)) return; const z = suelo(x, y), f = { a: [x, y], tx: Math.cos(g), ty: Math.sin(g), nx: Math.sin(g), ny: -Math.cos(g) }, k = bz('det', x, y); caja(k, f, 0, 1.7, 0, .42, z + .4, z + .48, GRI); for (const u of [.15, 1.4]) caja(k, f, u, u + .15, .04, .38, z - .2, z + .4, GRI); caja(k, f, 0, 1.7, -.08, 0, z + .5, z + .85, GRI); };
  for (const [x, y, g] of [[700, 2982, -.25], [752, 2972, -.3], [714, 2977, -.2], [1012, 2994, 1.8], [1006, 2985, .4], [874, 2882, -.4], [858, 2882, -.4], [664, 2880, .4], [383, 2958, 0]]) banca(x, y, g);
  O.kiosco([[889, 2891], [903, 2884], [907, 2892], [893, 2899]].map(p => p), { m: 'roja', h: 2.8, madera: false });
}

/* ───────── verde: el monte de las quebradas, los parques, los prados ───────── */
const JUEGOS = [[672, 2874, -.3], [1003, 2990, .4], [866, 2888, -.5], [378, 2963, -.2], [720, 2972, -.2]], CJ = D.canchas.map(c => rect(c[1])), libre = (x, y) => CJ.some(c => { const dx = x - c.pt(0, 0)[0], dy = y - c.pt(0, 0)[1]; return Math.abs(dx * c.ux + dy * c.uy) < c.L / 2 + 2 && Math.abs(dy * c.ux - dx * c.uy) < c.W / 2 + 2; }) || JUEGOS.some(j => Math.hypot(x - j[0], y - j[1]) < 7.5);
function verdes(K) {
  const { R, pon } = K, A = D.arb, MONTE = ['guadua', 'guadua', 'yarumo', 'casco', 'urapan', 'mango', 'guadua', 'platano', 'nogal'], BORDE = ['casco', 'mango', 'yarumo', 'urapan', 'guadua', 'tulipan', 'platano', 'saman'], SUELTO = ['mango', 'guayacan', 'almendro', 'ficus', 'casco', 'plumosa', 'rosado', 'acacia'], ALTO = { guadua: 12, yarumo: 11, casco: 9, urapan: 12, mango: 8.5, platano: 4, nogal: 14, tulipan: 9, saman: 10, guayacan: 6, almendro: 6, ficus: 6, plumosa: 7, rosado: 6.5, acacia: 7.5 };
  for (let i = 0; i < A.length; i += 3) { const p = [A[i] + R() - .5, A[i + 1] + R() - .5], k = A[i + 2]; if (enVia(p[0], p[1], 1.2) || enCasa(p[0], p[1], 1.4) || libre(p[0], p[1])) continue; const L = k === 2 ? MONTE : k ? BORDE : SUELTO, e = L[(R() * L.length) | 0]; pon(p, ALTO[e] * (.75 + R() * .5), e); if (k && R() < .16) pon([p[0] + 2, p[1] + 1], 1.6 + R() * 1.6, 'matorral'); }
  /* arbolitos y palmas del andén */
  for (const E of EJ) if (E.h > 2.9 && E.L > 40) for (const g of [1, -1]) for (let s = 10 + R() * 9; s < E.L - 8; s += 15 + R() * 12) { const p = E.pt(s, g * (E.h + 1)); if (!enZona(...p) || enCalzada(...p) || dBorde(...p) < .55 || enCasa(...p, .9)) continue; const e = SUELTO[(R() * 8) | 0]; pon(p, ALTO[e] * (.5 + R() * .3), e, .1); }
 }

/* ───────── postes de concreto, cables y luminarias ───────── */
function redes(K) {
  const { O, M, Bc, LUCES } = K, PUES = [], cable = (a, b, h, fl, w) => { const v = (t, dz) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) + h - Math.sin(Math.PI * t) * fl + dz]; for (let i = 0; i < 4; i++) Bc.quad(v(i / 4, 0), v((i + 1) / 4, 0), v((i + 1) / 4, w), v(i / 4, w)); };
  const linea = (E, ofs, paso, alto, peat) => { let pv = null; for (let s = 5; s < E.L - 1; s += paso) { let c = null, n = null; for (const [ds, g] of [[0, 1], [3, 1], [-3, 1], [6, 1], [0, -1], [3, -1]]) { const q = E.pt(s + ds, ofs * g), e = E.at(s + ds); if (enZona(...q) && !enCalzada(...q) && !enCasa(...q, .3) && !PUES.some(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 11)) { c = q; n = [e[3] * g, -e[2] * g]; break; } } if (!c) continue; PUES.push(c); JARD.postes++;
      const z = suelo(...c) + (peat ? .3 : ZA); cyl(O.parts, c, z - .4, .15, .1, alto + .4, O.M.hormigon, 7); const l = peat ? 1 : 1.9, hl = alto - (peat ? .6 : 1.5); barra(K.bz('det', ...c), [c[0], c[1], z + hl], [c[0] + n[0] * l, c[1] + n[1] * l, z + hl + .35], .035, GRI); box(O.parts, [c[0] + n[0] * (l + .2), c[1] + n[1] * (l + .2)], z + hl + .28, .55, .24, .1, n, O.M.luz); LUCES.push([c[0] + n[0] * (l + (peat ? .4 : 1.2)), c[1] + n[1] * (l + (peat ? .4 : 1.2)), peat ? 7.5 : 12]);
      if (!peat) { barra(K.bz('det', ...c), [c[0] - n[0] * .8, c[1] - n[1] * .8, z + alto - .3], [c[0] + n[0] * .8, c[1] + n[1] * .8, z + alto - .3], .05, rgb('#6b5038')); if (PUES.length % 7 === 3) cyl(O.parts, [c[0] - n[0] * .4, c[1] - n[1] * .4], z + alto - 2.6, .28, .28, .9, M.galv, 9); }
      const q = [c[0], c[1], z]; if (pv && Math.hypot(pv[0] - q[0], pv[1] - q[1]) < 45) { if (!peat) for (const o of [-.7, .7]) cable([pv[0] + n[0] * o, pv[1] + n[1] * o, pv[2]], [q[0] + n[0] * o, q[1] + n[1] * o, q[2]], alto - .2, .5, .03); cable(pv, q, alto - (peat ? .3 : 2), .7, .06); if (!peat) cable(pv, q, alto - 2.4, .85, .05); } pv = q; } };
  for (const E of EJ) if (E.L > 24 && E.t !== 'service') linea(E, E.h + .8, 29, 9.4, false); for (const P of D.send) { const E = new Eje(P); if (E.L > 24) linea(E, .95, 27, 6.4, true); }
}
/* de noche: el charco de luz de cada farola */
function charcos(O, L) {
  const mt = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffe2b0, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, emissiveMap: tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#8a8a8a'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) }), P = [], U = [], I = [], N = 5; mt.userData.night = .42;
  for (const [x0, y0, r] of L) { const o = P.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + (i / N * 2 - 1) * r, y = y0 + (j / N * 2 - 1) * r; P.push(x, suelo(x, y) + .4, -y); U.push(i / N, j / N); if (i < N && j < N) { const a = o + j * (N + 1) + i; I.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mt); m.renderOrder = 9; m.castShadow = m.receiveShadow = false; m.userData.lejos = 1500; m.name = 'charcos'; O.extra.push(m); TRK.nightMats = (TRK.nightMats || []).concat([mt]);
}
