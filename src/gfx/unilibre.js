/* ───────── Universidad Libre, campus Belmonte (Pereira), y la avenida de las Américas de enfrente: el suelo y el entorno ─────────
   El campus queda fuera del mapa del juego, entre el anexo de Cerritos (gfx/cerritos.js, al norte) y el del estadio (gfx/estadio.js, al
   oriente). Este módulo pone suelo propio de 10 m a un recuadro de 1 200 × 600 m (x de -5 180 a -3 980, y de 2 160 a 2 760), lo cose a los
   dos anexos y al relieve lejano, y dibuja encima la avenida, las calles, las casas, el monte y los árboles. Los edificios, las canchas y las
   porterías de la universidad los levanta unilibreedif.js; la planta está en unilibreplan.js. La Autónoma de las Américas, que está pared de
   por medio, usa este mismo suelo.

   De dónde sale cada cosa (tools/unilibre.py lo junta en unilibredata.js): el suelo, de los puntos con cota de la cartografía 1:1.000 del
   IGAC; la avenida, de OpenStreetMap, comprobada contra los bordes de vía del IGAC (20 m de borde a borde); las casas, del IGAC; el uso del
   suelo, de la foto aérea de Esri.
   Aproximado: el estilo y el color de las casas vecinas, la especie y la talla de los árboles, las luminarias, y la franja de 100 m en que el
   recuadro se acomoda al relieve lejano por el occidente y el sur. */
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise, hash2 } from '../util.js';
import { W, M as META, gzFar } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { Obra, dentro, dlinea, bbox, centro, corrido, areaP, rnd } from './bloques.js';
import { arbol } from './arboles.js';
import { kit } from './plazasol.js';
import { USO, tiendeVias, levantaCasas, copas, muestreo, dmP } from './matecana.js';
import { CER } from './cerritos.js';
import { CERR } from './cerritosdata.js';
import { EST } from './estadio.js';
import { ESTD } from './estadiodata.js';
import { UNID as D } from './unilibredata.js';
import { CAMPUS, FUTBOL, ZF, MULTI, ZM, ARENA, ZR, BASKET, ZK, PLAZA, ZP, PARQ, ACCESO, INTERNA, SENDEROS, ATRIOS, SINT } from './unilibreplan.js';
import { buildUnilibreEdif } from './unilibreedif.js';

const X0 = D.x0, Y0 = D.y0, PS = D.paso, NX = D.nx, NY = D.ny, X1 = X0 + (NX - 1) * PS, Y1 = Y0 + (NY - 1) * PS;
/* reservas: contornos que rehace otro módulo (otro módulo puede añadir los suyos antes de prepUnilibre): sin casas, calles, monte ni árboles */
export const UNI = { ready: false, listo: false, group: null, H: null, U: null, wb: null, tri: 0, casas: 0, monte: 0, arboles: 0, edif: null, cede: null,          /* cede(x, y): aquí manda otro módulo (expofuturo.js): sin suelo, calles, casas ni monte míos */
  reservas: [[[-4560, 2721], [-4611, 2636], [-4723, 2712], [-4688, 2783], [-4641, 2795]]],          /* el lote de la Autónoma de las Américas (autonoma.js) … */
  explanadas: [{ P: [[-4611, 2643], [-4583, 2674], [-4569, 2700], [-4577, 2712], [-4577, 2751], [-4590, 2763], [-4633, 2790], [-4671, 2784], [-4702, 2746], [-4714, 2722], [-4700, 2707], [-4634, 2661]], z: 1233.9, b: 15 }]          /* … y su explanada: el suelo queda 0,4 m por debajo de sus pisos */ };
const lin = v => Math.pow(clamp(v, 0, 1), 2.2);
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); return a; };
const cotas = (s, d) => { const u = b64(s), v = new DataView(u.buffer), o = new Float32Array(u.length / 2); for (let k = 0; k < o.length; k++) o[k] = 1000 + v.getUint16(k * 2, true) / d; return o; };
for (const id of [528225100, 528225046, 1011680344]) { const k = D.vias.findIndex(v => v[4] === id); if (k >= 0) D.vias.splice(k, 1); }      /* las entradas del campus van con las vías internas del plano */
const AC = 3.7;      /* media calzada de la avenida */

/* cota del recuadro: la de la malla que se dibuja (cuadros de 10 m con la diagonal de suroeste a noreste) */
export function sueloUni(x, y) {
  const H = UNI.H, fx = clamp((x - X0) / PS, 0, NX - 1.0001), fy = clamp((y - Y0) / PS, 0, NY - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NX + i, a = H[k], d = H[k + NX + 1];
  return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + NX]) * u + (H[k + NX] - a) * v;
}
/* explana: dentro del contorno el suelo toma la cota z; fuera, vuelve al relieve en b metros */
function aplana(P, z, b, M) {
  const m = M || { H: UNI.H, x0: X0, y0: Y0, nx: NX, ny: NY }, q = bbox(P, b);
  for (let j = Math.max(0, Math.floor((q[1] - m.y0) / PS)); j <= Math.min(m.ny - 1, Math.ceil((q[3] - m.y0) / PS)); j++) for (let i = Math.max(0, Math.floor((q[0] - m.x0) / PS)); i <= Math.min(m.nx - 1, Math.ceil((q[2] - m.x0) / PS)); i++) {
    const x = m.x0 + i * PS, y = m.y0 + j * PS, w = dentro(x, y, P) ? 1 : 1 - smooth(0, b, dlinea(x, y, P, true)); if (w > 0) { const k = j * m.nx + i; m.H[k] = lerp(m.H[k], z, w); } }
}
/* línea corrida d metros a la izquierda de su marcha */
const para = (P, d) => muestreo(P, 1e9).map(p => [p[0] - p[4] * d, p[1] + p[3] * d]);

/* ───────── qué está ocupado ───────── */
let OC = null;
const crece = (P, d) => corrido(areaP(P) < 0 ? [...P].reverse() : P, d);
export function ocupado(x, y, m) {
  if (!OC) { const cj = P => ({ P, b: bbox(P, 12) }), L = (P, r) => ({ P, r, b: bbox(P, r + 12) });
    OC = { pol: [FUTBOL, ...MULTI, ARENA, BASKET, PLAZA, SINT, ...PARQ.map(p => p.P), ...ATRIOS, ...Object.values(D.con).map(c => c.slice(1)), ...UNI.reservas].map(cj),
      lin: [L(D.av.A, AC + .8), L(D.av.B, AC + .8), L(ACCESO, 4.2), ...INTERNA.map(P => L(P, 3)), ...SENDEROS.map(s => L(s[0], s[1])), ...D.vias.map(v => L(dmP(v, 5), v[0] < 3 ? 4 : 3))],
      casas: D.casas.map(c => { const P = [[c[1] / 10, c[2] / 10]]; for (let k = 3; k < c.length; k += 2) P.push([P[P.length - 1][0] + c[k] / 10, P[P.length - 1][1] + c[k + 1] / 10]); return cj(P); }) }; }
  const en = (e, f) => x > e.b[0] && x < e.b[2] && y > e.b[1] && y < e.b[3] && f(e);
  return OC.pol.some(e => en(e, q => dentro(x, y, q.P) || dlinea(x, y, q.P, true) < m)) || OC.lin.some(e => en(e, q => dlinea(x, y, q.P, false) < q.r + m)) || OC.casas.some(e => en(e, q => dentro(x, y, q.P) || dlinea(x, y, q.P, true) < m));
}

/* ───────── antes de construir: suelo, costuras, hueco en el relieve lejano y árboles ───────── */
export function prepUnilibre() {
  if (!CER.listo || !EST.listo) return;
  const H = UNI.H = cotas(D.H, 20), wb = UNI.wb = new Float32Array(NX * NY); UNI.U = b64(D.U);
  /* la avenida: las dos calzadas y el separador, a nivel de lado a lado y con la rasante suavizada */
  { const S = muestreo(D.av.A, 6), Z = S.map(p => (sueloUni(p[0], p[1]) + sueloUni(p[0] - p[4] * 13, p[1] + p[3] * 13)) / 2);
    for (let it = 0; it < 12; it++) { const q = Z.slice(); for (let k = 1; k < Z.length - 1; k++) Z[k] = (q[k - 1] + q[k] * 2 + q[k + 1]) / 4; }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * PS, y = Y0 + j * PS; if (x < -4775 || x > -4300) continue; const d = Math.min(dlinea(x, y, D.av.A, false), dlinea(x, y, D.av.B, false)); if (d > 18) continue;
      let b = 1e9, z = 0; S.forEach((p, k) => { const e = Math.hypot(p[0] - x, p[1] - y); if (e < b) { b = e; z = Z[k]; } }); H[j * NX + i] = lerp(z, H[j * NX + i], smooth(9, 18, d)); } }
  for (const p of PARQ) if (p.z) aplana(p.P, p.z, 9);
  aplana(crece(PLAZA, 1), ZP, 7); aplana(crece(BASKET, 1.5), ZK, 6); aplana(crece(ARENA, 1), ZR, 6); for (const P of MULTI) aplana(crece(P, 2), ZM, 5); aplana(crece(FUTBOL, 3), ZF, 8);
  aplana(crece(SINT, 3), sueloUni(-4105, 2428), 12);
  for (const e of UNI.explanadas) aplana(e.P, e.z, e.b || 8);
  /* costuras: Cerritos y el estadio se fundían con el relieve lejano por este lado; donde ahora sigue el suelo recuperan su cota medida, y su
     primera fila (o columna) pasa a ser la mía */
  { const R = cotas(CERR.H, 20), i0 = Math.round((X0 - CERR.x0) / PS), n = CERR.nx;
    for (let i = 0; i < NX; i++) { const x = X0 + i * PS, w = smooth(0, 100, x - X0) * smooth(0, 100, X1 - x), dz = H[(NY - 1) * NX + i] - R[i0 + i]; if (!w) continue;
      for (let j = 0; j <= 10; j++) { const k = j * n + i0 + i; CER.H[k] = lerp(CER.H[k], R[k] + dz * (1 - smooth(0, 90, j * PS)), w); CER.wb[k] = lerp(CER.wb[k], 1, w); } } }
  for (const e of UNI.explanadas) if (bbox(e.P, e.b || 8)[3] > Y1) aplana(e.P, e.z, e.b || 8, { H: CER.H, x0: CERR.x0, y0: CERR.y0, nx: CERR.nx, ny: CERR.ny });
  { const R = cotas(ESTD.H, 10), n = ESTD.nx;
    for (let j = 0; j < NY; j++) { const y = Y0 + j * PS, w = smooth(0, 100, y - Y0) * smooth(0, 100, Y1 - y), dz = H[j * NX + NX - 1] - R[j * n]; if (!w) continue;
      for (let i = 0; i <= 9; i++) { const k = j * n + i; EST.H[k] = lerp(EST.H[k], R[k] + dz * (1 - smooth(0, 90, i * PS)), w); EST.wb[k] = lerp(EST.wb[k], 1, w); } } }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, w = wb[k] = smooth(0, 100, x - X0) * smooth(0, 100, y - Y0) * (1 - (1 - smooth(0, 100, X1 - x)) * (1 - smooth(0, 100, Y1 - y))); if (w < 1) H[k] = lerp(gzFar(x, y), H[k], w); }
  (W.pads = W.pads || []).push({ x0: X0, y0: Y0, x1: X1, y1: Y1, top: (x, y) => sueloUni(x, y), cut: (x, y) => sueloUni(x, y) });
  if (TERR.far) { const g = TERR.far.geometry, p = g.attributes.position, ix = g.index.array, out = [], en = q => { const x = p.getX(q), y = -p.getZ(q); return x > X0 - 1 && x < X1 + 1 && y > Y0 - 1 && y < Y1 + 1; };
    for (let k = 0; k < ix.length; k += 3) if (!(en(ix[k]) && en(ix[k + 1]) && en(ix[k + 2]))) out.push(ix[k], ix[k + 1], ix[k + 2]);
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); }
  siembra(); UNI.listo = true;
}

/* ───────── arbolado: el separador de la avenida, el monte y los jardines del campus, y los solares de alrededor ───────── */
function siembra() {
  const R = rnd(7741); let n = 0; const pon = (x, y, h, e, o) => { arbol(x, y, h, e, o); n++; }, uso = (x, y) => UNI.U[clamp(Math.round((y - Y0) / PS), 0, NY - 1) * NX + clamp(Math.round((x - X0) / PS), 0, NX - 1)];
  for (const [k, p] of muestreo(para(D.av.A, 6.5), 8.5).entries()) { if (Math.hypot(p[0] + 4577, p[1] - 2592) < 9) continue; const r = R(); pon(p[0], p[1], k % 3 === 0 ? 9 + R() * 4 : r < .6 ? 6 + R() * 3 : 8 + R() * 3, k % 3 === 0 ? 'real' : r < .35 ? 'mango' : r < .6 ? 'almendro' : r < .68 ? 'guayacan' : 'ficus'); }
  /* palmas y árboles que se reconocen en la foto */
  pon(-4450, 2616, 13, 'mango'); for (let y = 2590; y < 2670; y += 13) pon(-4566 + R() * 2, y + 18, 9 + R() * 3, y % 2 ? 'mango' : 'ficus');
  for (const q of [[-4404, 2600], [-4394, 2606], [-4366, 2606], [-4352, 2611], [-4345, 2606], [-4356, 2595], [-4400, 2580]]) pon(q[0], q[1], 5 + R() * 5, R() < .5 ? 'real' : 'guayacan');
  for (let x = -4512; x < -4455; x += 9) pon(x, 2563.5 + R(), 3.5 + R() * 1.5, 'ficus');
  /* campus: monte cerrado donde la foto lo muestra; en los prados, árboles sueltos */
  const MO = ['mango', 'ficus', 'yarumo', 'guadua', 'saman', 'ficus', 'guadua', 'mango'], PR = ['mango', 'ficus', 'real', 'rosado', 'platano', 'almendro'];
  for (let y = Y0 + 80; y < Y1; y += 8.5) for (let x = -4600; x < -4190; x += 8.5) { const px = x + (R() - .5) * 6, py = y + (R() - .5) * 6, r = R(), q = R(), u = uso(px, py); if (r > (u === 1 ? .8 : u === 0 ? .2 : .07) || !dentro(px, py, CAMPUS) || ocupado(px, py, u === 1 ? 2.6 : 3.4)) continue; if (dlinea(px, py, CAMPUS, true) < 4) continue;
    const e = u === 1 ? MO[(q * 8) | 0] : PR[(q * 6) | 0]; pon(px, py, e === 'guadua' ? 12 + R() * 5 : e === 'platano' ? 3.5 + R() : e === 'real' ? 10 + R() * 5 : u === 1 ? 9 + R() * 6 : 5 + R() * 4, e); }
  /* solares vecinos */
  const E2 = ['mango', 'ficus', 'almendro', 'platano', 'yarumo', 'mango'];
  for (let y = Y0 + 30; y < Y1 - 5; y += 17) for (let x = X0 + 40; x < X1 - 8; x += 17) { const px = x + (R() - .5) * 13, py = y + (R() - .5) * 13, r = R(), q = R(), u = uso(px, py); if (r > (u === 1 ? .3 : .22) || dentro(px, py, CAMPUS) || ocupado(px, py, 3)) continue; pon(px, py, 6 + R() * 5, E2[(q * 6) | 0]); }
  UNI.arboles = n;
}

/* ───────── la malla del suelo ───────── */
function mallaSuelo(root) {
  const H = UNI.H, U = UNI.U, wb = UNI.wb, h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)], col = new Float32Array(NX * NY * 3), nor = new Float32Array(NX * NY * 3);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, hx = (a) => a < 0 ? h(0, j) : a > NX - 1 ? EST.H[j * ESTD.nx + a - NX + 1] : h(a, j), hy = b => b < 0 ? h(i, 0) : b > NY - 1 ? CER.H[(b - NY + 1) * CERR.nx + i + Math.round((X0 - CERR.x0) / PS)] : h(i, b);
    const dzx = (hx(i + 1) - hx(i - 1)) / (2 * PS), dzy = (hy(j + 1) - hy(j - 1)) / (2 * PS), sl = Math.hypot(dzx, dzy), l = Math.hypot(sl, 1);
    nor[k * 3] = -dzx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = dzy / l;
    const camp = dentro(x, y, CAMPUS); let r = 0, gg = 0, b = 0, n = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { let u = U[clamp(j + q, 0, NY - 1) * NX + clamp(i + p, 0, NX - 1)]; if (camp && u === 2) u = 3; const c = USO[u], w = p || q ? 1 : 3; r += c[0] * w; gg += c[1] * w; b += c[2] * w; n += w; }
    r /= n; gg /= n; b /= n; const u = U[k], nz = vnoise(x / 420, y / 420) * 34 + vnoise(x / 130 + 40, y / 130) * 18, wood = u < 2 ? clamp((sl - .36) * 1.6, 0, .6) : 0, rock = camp ? 0 : clamp((sl - 1.05) * 1.6, 0, .5);
    r = lerp(lerp(r, 46, wood) + nz * .8, 122, rock); gg = lerp(lerp(gg, 88, wood) + nz, 112, rock); b = lerp(lerp(b, 50, wood) + nz * .5, 98, rock);
    const nf = vnoise(x / 900, y / 900) * .08 + vnoise(x / 2600 + 3, y / 2600) * .08, t = smooth(0, .8, wb[k]);
    col[k * 3] = lerp(lin(.27 + nf), lin(r / 255), t); col[k * 3 + 1] = lerp(lin(.40 + nf), lin(gg / 255), t); col[k * 3 + 2] = lerp(lin(.20 + nf * .6), lin(b / 255), t); }
  const CH = 30, g = new THREE.Group(); g.name = 'suelo-unilibre';
  for (let b0 = 0; b0 < NY - 1; b0 += CH) for (let a0 = 0; a0 < NX - 1; a0 += CH) { const a1 = Math.min(NX - 1, a0 + CH), b1 = Math.min(NY - 1, b0 + CH), mi = a1 - a0 + 1, pos = [], no = [], co = [], idx = [];
    const vert = (i, j, dz) => { const k = j * NX + i; pos.push(X0 + i * PS, H[k] + dz, -(Y0 + j * PS)); for (let e = 0; e < 3; e++) { no.push(nor[k * 3 + e]); co.push(col[k * 3 + e]); } };
    for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) vert(i, j, 0);
    for (let v = 0; v < b1 - b0; v++) for (let u = 0; u < mi - 1; u++) { if (UNI.cede && UNI.cede(X0 + (a0 + u + .5) * PS, Y0 + (b0 + v + .5) * PS)) continue; const k = v * mi + u; idx.push(k, k + 1, k + mi + 1, k, k + mi + 1, k + mi); }
    /* faldón del borde exterior: tapa las rendijas con el relieve lejano */
    const fal = L => { for (let q = 0; q < L.length - 1; q++) { const o = pos.length / 3; vert(L[q][0], L[q][1], 0); vert(L[q][0], L[q][1], -26); vert(L[q + 1][0], L[q + 1][1], 0); vert(L[q + 1][0], L[q + 1][1], -26); idx.push(o, o + 1, o + 3, o, o + 3, o + 2, o, o + 3, o + 1, o, o + 2, o + 3); } }, I = [], J = []; for (let i = a0; i <= a1; i++) I.push(i); for (let j = b0; j <= b1; j++) J.push(j);
    if (a0 === 0) fal(J.map(j => [0, j])); if (a1 === NX - 1) fal(J.map(j => [NX - 1, j])); if (b0 === 0) fal(I.map(i => [i, 0])); if (b1 === NY - 1) fal(I.map(i => [i, NY - 1]));
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(co, 3)); ge.setIndex(idx); ge.computeBoundingSphere();
    const m = new THREE.Mesh(ge, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 0; m.renderOrder = -8; g.add(m); UNI.tri += idx.length / 3; }
  root.add(g);
}

/* ───────── la avenida de las Américas frente al campus: separador, andenes, cebra y luminarias ───────── */
function avenida(root) {
  const O = new Obra('avenida-americas-belmonte'), K = kit(O), z = p => sueloUni(p[0], p[1]), { A, B } = D.av, Bp = O.bs(O.S.pas), Bc = O.bs(O.S.con), Bb = O.buf(O.S.con, false), LUCES = [];
  const zebra = p => Math.hypot(p[0] + 4577, p[1] - 2592) < 3.4, prox = (p, L) => { let d = 1e9, o = null; for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = [a[0] + dx * t, a[1] + dy * t], e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e < d) { d = e; o = q; } } return [o, d]; };
  /* separador: sardinel y prado entre las dos calzadas */
  let pa = null; for (const p of muestreo(A, 4)) { const [q, d] = prox(p, B); if (d < 8.6 || d > 22) { pa = null; continue; } const u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], a = [p[0] + u[0] * (AC + .15), p[1] + u[1] * (AC + .15)], b = [q[0] - u[0] * (AC + .15), q[1] - u[1] * (AC + .15)], za = Math.max(z(p), z(a)) + .2, zb = Math.max(z(q), z(b)) + .2, e = { a: [...a, za + .16], b: [...b, zb + .16], s: p[2], ce: zebra(p) || zebra(a) || zebra(b) };
    if (pa && !(e.ce && pa.ce)) { Bp.quad(pa.a, pa.b, e.b, e.a, [0, pa.s / 4, 1.4, pa.s / 4, 1.4, e.s / 4, 0, e.s / 4]); for (const k of ['a', 'b']) Bb.wall(pa[k].slice(0, 2), e[k].slice(0, 2), pa[k][2] + .04, e[k][2] + .04, pa[k][2] - .5, e[k][2] - .5, .2, 2); } pa = e; }
  /* andenes: el del campus, de concreto entre dos franjas de prado, y el de enfrente */
  const acc = p => dlinea(p[0], p[1], ACCESO, false) < 9 || D.vias.some(v => { const P = dmP(v, 5); return dlinea(p[0], p[1], P, false) < 6; });
  for (const [L, d, w] of [[A, -(AC + 2.6), 1.1], [B, -(AC + 1.7), 1.1]]) { const q = para(L, d); let run = []; const ech = () => { if (run.length > 1) O.cinta(run, w, .2, O.S.con, 2, sueloUni); run = []; }; for (const p of muestreo(q, 5)) { if (acc(p)) ech(); else run.push([p[0], p[1]]); } ech();
    const s = muestreo(para(L, -(AC + .15)), 5); for (let k = 1; k < s.length; k++) if (!acc(s[k]) && !acc(s[k - 1])) Bb.wall(s[k - 1].slice(0, 2), s[k].slice(0, 2), z(s[k - 1]) + .32, z(s[k]) + .32, z(s[k - 1]) - .3, z(s[k]) - .3, .2, 2); }
  /* cebra peatonal frente al campus */
  const mB = new THREE.MeshStandardMaterial({ color: 0xe6e6e0, roughness: .85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10 }), Bz = O.buf(mB, false, 3);
  for (const L of [A, B]) { const [c] = prox([-4577, 2592], L), i = muestreo(L, 6).reduce((a, b) => Math.hypot(a[0] - c[0], a[1] - c[1]) < Math.hypot(b[0] - c[0], b[1] - c[1]) ? a : b), t = [i[3], i[4]], nn = [-t[1], t[0]]; for (let o = -3.3; o < 3.4; o += .94) { const v = (s, w) => { const p = [c[0] + t[0] * s + nn[0] * (o + w), c[1] + t[1] * s + nn[1] * (o + w)]; return [p[0], p[1], Math.max(z(p), z([c[0] + nn[0] * 3.7, c[1] + nn[1] * 3.7]), z([c[0] - nn[0] * 3.7, c[1] - nn[1] * 3.7])) + .24]; }; Bz.quad(v(-2, -.24), v(2, -.24), v(2, .24), v(-2, .24)); } }
  /* luminarias de doble brazo en el separador */
  for (const p of muestreo(para(A, 6.5), 32)) { const n = [-p[4], p[3]]; for (const s of [1, -1]) K.luminaria([p[0], p[1]], z(p) + .3, [n[0] * s, n[1] * s], 10, 2.4, O.M.poste); LUCES.push([p[0] - n[0] * 6, p[1] - n[1] * 6, z(p), 13], [p[0] + n[0] * 6, p[1] + n[1] * 6, z(p), 13]); }
  /* algunos carros en marcha detenida, uno cada tanto */
  const R = rnd(515); for (const L of [A, B]) for (const p of muestreo(L, 7)) { if (R() > .1 || Math.hypot(p[0] + 4577, p[1] - 2592) < 14) continue; const o = R() < .5 ? 1.8 : -1.8; O.carro([p[0] - p[4] * o, p[1] + p[3] * o], [p[3], p[4]], 0, z(p) + .24); }
  K.charcos(LUCES); void Bc;
  const g = O.fin(); g.traverse(o => { if (o.isMesh && o.userData.lejos === undefined) o.userData.lejos = 3500; }); UNI.tri += O.tri; root.add(g);
}

function monte(root) {
  const H = UNI.H, U = UNI.U, T = [], h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)];
  for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i, u = U[k]; if (u > 1) continue; const sl = Math.hypot(h(i + 1, j) - h(i - 1, j), h(i, j + 1) - h(i, j - 1)) / (2 * PS), r = hash2(i * 1.31 + 2, j * 2.17); if (!(u === 1 ? r < .8 : sl > .5 ? r < .5 : r < .01)) continue;
    const x = X0 + (i + hash2(i * 3.1, j + 5) - .5) * PS, y = Y0 + (j + hash2(i, j * 4.7 + 2) - .5) * PS, rr = 3.4 + hash2(i * .7, j * .3) * 3.2; if (dentro(x, y, CAMPUS) && dlinea(x, y, CAMPUS, true) > 7 || ocupado(x, y, rr) || UNI.cede && UNI.cede(x, y)) continue; T.push([x, y, rr, hash2(i * 5.3, j * 1.9)]); }
  const g = new THREE.Group(); copas(g, T, sueloUni); for (const m of [...g.children]) { m.userData.lejos = 4200; root.add(m); } UNI.monte = T.length; UNI.tri += T.length * 20;
}

export function buildUnilibre() {
  if (!UNI.listo) return;
  const root = new THREE.Group(); root.name = 'unilibre';
  mallaSuelo(root);
  const dm = P => P.flatMap(p => [Math.round(p[0] * 10), Math.round(p[1] * 10)]), res = (x, y) => (x > -4212 && x < -4155 && y > 2383 && y < 2400) || UNI.reservas.some(P => dentro(x, y, P)) || !!UNI.cede && UNI.cede(x, y);
  const V = [[0, 1, 2, 0, -1, ...dm(D.av.A)], [0, 1, 2, 0, -2, ...dm(D.av.B)], [2, 0, 2, 0, -3, ...dm(ACCESO)], ...INTERNA.map((P, k) => [4, 0, 0, 0, -10 - k, ...dm(P)]), ...D.vias];
  tiendeVias(root, V, sueloUni, { nombre: '-unilibre', corta: (x, y) => y > Y1 + 2 || x > X1 + 2 || x < X0 || y < Y0 || res(x, y) });
  { const T = new Map(); for (const c of D.casas) { const k = Math.floor((c[1] / 10 - X0) / 600); (T.get(k) || T.set(k, []).get(k)).push(c); }
    for (const [k, L] of T) { const O = new Obra('casas-unilibre-' + k); UNI.casas += levantaCasas(O, L, res); const g = O.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 2600; }); UNI.tri += O.tri; root.add(g); } }
  avenida(root); monte(root);
  UNI.edif = buildUnilibreEdif(root, sueloUni); if (UNI.edif) UNI.tri += UNI.edif.tri;
  if (META.labels) { const L = META.labels, pon = (n, x, y) => { if (!L.some(l => l[0] === n)) L.push([n, x, y, 2]); }; pon('Universidad Libre', -4360, 2570); }
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  G.scene.add(root); UNI.group = root; UNI.ready = true; void centro;
}
