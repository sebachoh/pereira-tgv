/* ───────── Universidad Católica de Pereira: el suelo, el río Consota y los barrios de alrededor ─────────
   El campus queda fuera del mapa del juego, entre 200 y 800 m al occidente de su borde, en la vega del Consota: un llano a 1 281 m
   entre la avenida de las Américas (1 295 m) y la mesa de los barrios del sur (1 330 m). El relieve lejano lo daba como una loma suave
   a 1 293 m. Este módulo le pone suelo propio de 5 m, con las cotas del IGAC (ucpdata.js), en dos piezas que forman una sola máscara:
   · al sur de y = 2 460, el recuadro entero (x de -980 a -80), que quita el relieve lejano que tapa;
   · al norte, donde ya manda el anexo del aeropuerto (matecana.js), solo el campus con 50 m de margen y la franja de la entrada: el
     anexo deja de dibujar esos cuadros, y sus calles, casas y copas de dentro.
   En el borde de la máscara el suelo casa con el que haya —el del anexo ya con la avenida, si otro módulo la ha tocado antes—.
   Aproximado: la franja de unos 40 m en que se acomoda al relieve de fuera, la hondura del río y el monte de las laderas. */
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise } from '../util.js';
import { W, gzFar } from '../world.js';
import { TERR } from './terrain.js';
import { Buf, drape } from './victoria.js';
import { Obra, dentro, dlinea, bbox } from './bloques.js';
import { MAT, USO, tiendeVias, levantaCasas, sueloMat, dmP } from './matecana.js';
import { MAT_DATA as AD } from './matecanadata.js';
import { aguaLejos } from './rios.js';
import { UCP_DATA as D } from './ucpdata.js';

const X0 = D.x0, Y0 = D.y0, PS = D.paso, NX = D.nx, NY = D.ny, X1 = X0 + (NX - 1) * PS, Y1 = Y0 + (NY - 1) * PS, CX = (NX - 1) / 2, CY = (NY - 1) / 2, YA = 2460;
export const SUU = { listo: false, H: null, wb: null, M: null, tri: 0, casas: 0, monte: 0 };
/* el carril de la entrada, de la avenida al puente */
export const LANE = [[-602, 2786], [-608, 2767], [-618, 2744], [-623, 2736], [-630, 2727]];
const enCaja = (x, y) => x > X0 && x < X1 && y > Y0 && y < Y1;
/* ¿el cuadro de 10 m (a, b) es nuestro? */
const cuadro = (a, b) => a >= 0 && b >= 0 && a < CX && b < CY && SUU.M[b * CX + a] === 1;
export const enMascara = (x, y) => enCaja(x, y) && cuadro(Math.floor((x - X0) / 10), Math.floor((y - Y0) / 10));
/* metros hasta el borde de la máscara (0 fuera) */
const hondo = (x, y) => (enCaja(x, y) ? SUU.d[clamp(Math.round((y - Y0) / PS), 0, NY - 1) * NX + clamp(Math.round((x - X0) / PS), 0, NX - 1)] : 0);

export function sueloUcp(x, y) {
  const H = SUU.H, fx = clamp((x - X0) / PS, 0, NX - 1.0001), fy = clamp((y - Y0) / PS, 0, NY - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NX + i, a = H[k], d = H[k + NX + 1];
  return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + NX]) * u + (H[k + NX] - a) * v;
}
/* dentro del contorno el suelo toma la cota z (número o función); fuera vuelve al relieve en b metros. No toca el borde de la máscara */
export function aplanaU(P, z, b) {
  const H = SUU.H, bb = bbox(P, b), zf = typeof z === 'function' ? z : () => z;
  for (let j = Math.max(0, Math.floor((bb[1] - Y0) / PS)); j <= Math.min(NY - 1, Math.ceil((bb[3] - Y0) / PS)); j++) for (let i = Math.max(0, Math.floor((bb[0] - X0) / PS)); i <= Math.min(NX - 1, Math.ceil((bb[2] - X0) / PS)); i++) {
    const k = j * NX + i; if (SUU.d[k] <= 0) continue; const x = X0 + i * PS, y = Y0 + j * PS, w = dentro(x, y, P) ? 1 : 1 - smooth(0, b, dlinea(x, y, P, true)); if (w > 0) H[k] = lerp(H[k], zf(x, y), w); }
}
/* cota de la lámina de agua: la del vértice medido más cercano, más lo que el suelo se haya corrido en la costura */
function lamina(x, y) { let bd = 1e18, z = 1280; for (const p of D.lamina) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; z = p[2]; } } return z; }
export const enRio = (x, y, m) => dentro(x, y, D.rio) || (m > 0 && dlinea(x, y, D.rio, true) < m);

/* después de los anexos y de la avenida, antes de levantar nada */
export function prepSuelo(terrazas) {
  if (!MAT.listo || !MAT.H) return false;
  const bin = atob(D.H), H = SUU.H = new Float32Array(NX * NY), M = SUU.M = new Uint8Array(CX * CY), d = SUU.d = new Float32Array(NX * NY).fill(1e9), base = SUU.base = new Float32Array(NX * NY);
  for (let k = 0; k < NX * NY; k++) H[k] = 1200 + (bin.charCodeAt(k * 2) | (bin.charCodeAt(k * 2 + 1) << 8)) / 100;
  /* la máscara, por cuadros de 10 m (los del anexo) */
  const bb = bbox(D.borde, 52), americas = AD.vias.filter(v => v[0] < 4).map(v => dmP(v, 5)).filter(P => P.some(p => p[0] > X0 && p[0] < X1 && p[1] > YA && p[1] < Y1 + 30));
  for (let b = 0; b < CY; b++) for (let a = 0; a < CX; a++) {
    const x = X0 + a * 10 + 5, y = Y0 + b * 10 + 5; let en = y < YA;
    if (!en && x > bb[0] && x < bb[2] && y > bb[1] && y < bb[3]) en = dentro(x, y, D.borde) || dlinea(x, y, D.borde, true) < 50;
    if (!en) en = dlinea(x, y, LANE, false) < 24;
    if (en && y > YA) for (const P of americas) if (dlinea(x, y, P, false) < (dlinea(x, y, LANE, false) < 24 ? 9 : 17)) { en = false; break; }
    M[b * CX + a] = en ? 1 : 0; }
  /* distancia de cada nudo al borde: dos pasadas */
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = i >> 1, b = j >> 1, a2 = (i - 1) >> 1, b2 = (j - 1) >> 1; if (!(cuadro(a, b) && cuadro(a2, b) && cuadro(a, b2) && cuadro(a2, b2))) d[j * NX + i] = 0; }
  const R2 = Math.SQRT2 * PS, mira = (k, q, c) => { if (d[q] + c < d[k]) d[k] = d[q] + c; };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (i) mira(k, k - 1, PS); if (j) { mira(k, k - NX, PS); if (i) mira(k, k - NX - 1, R2); if (i < NX - 1) mira(k, k - NX + 1, R2); } }
  for (let j = NY - 1; j >= 0; j--) for (let i = NX - 1; i >= 0; i--) { const k = j * NX + i; if (i < NX - 1) mira(k, k + 1, PS); if (j < NY - 1) { mira(k, k + NX, PS); if (i < NX - 1) mira(k, k + NX + 1, R2); if (i) mira(k, k + NX - 1, R2); } }
  /* costura con lo de fuera; junto al mapa el relieve lejano se dibuja 12 m hundido */
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, z0 = base[k] = y >= YA ? sueloMat(x, y) : gzFar(x, y) - 12 * clamp((x + 380) / 300, 0, 1), an = y < YA ? 60 : dlinea(x, y, LANE, false) < 30 && y > 2738 ? 20 : 42; H[k] = lerp(z0, H[k], smooth(0, an, d[k])); }
  SUU.H0 = H.slice(); terrazas();
  (W.pads = W.pads || []).push({ x0: X0, y0: Y0, x1: X1, y1: Y1, top: (x, y, z) => (enMascara(x, y) ? sueloUcp(x, y) : z), cut: (x, y, z) => (enMascara(x, y) ? sueloUcp(x, y) : z) });
  /* el anexo cede sus cuadros, sus calles, casas y copas, y su cinta de río */
  { const f = MAT.fino, s = MAT.sinCelda, a = MAT.ajeno, IA = Math.round((X0 - AD.x0) / 10), JA = Math.round((Y0 - AD.y0) / 10);
    MAT.fino = (x, y) => (enMascara(x, y) ? sueloUcp(x, y) : f ? f(x, y) : undefined);
    { const o = MAT.otroRio; MAT.otroRio = (x, y) => enMascara(x, y) || (o ? o(x, y) : false); }   /* el Consota de adentro lo tiende rio() */
    { const f2 = MAT.sinFalda; MAT.sinFalda = (x, y) => (enMascara(x, y + 5) && enMascara(x, y - 5)) || (f2 ? f2(x, y) : false); }   /* ni faldón donde el suelo sigue de largo */
    MAT.sinCelda = (i, j) => cuadro(i - IA, j - JA) || (s ? s(i, j) : false);
    MAT.ajeno = (x, y, m) => (m ? hondo(x, y) > m : enMascara(x, y)) || (a ? a(x, y, m) : false); }
  /* y el relieve lejano pierde los triángulos del recuadro del sur */
  if (TERR.far) { const g = TERR.far.geometry, p = g.attributes.position, ix = g.index.array, out = [], en = q => { const x = p.getX(q), y = -p.getZ(q); return x > X0 - 1 && x < X1 + 1 && y > Y0 - 1 && y < YA + 301; };   /* la fila de y = 2 760 ya está hundida bajo el anexo: sus triángulos bajaban en rampa sobre el campus */
    for (let k = 0; k < ix.length; k += 3) if (!(en(ix[k]) && en(ix[k + 1]) && en(ix[k + 2]))) out.push(ix[k], ix[k + 1], ix[k + 2]);
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); }
  return SUU.listo = true;
}

const lin = v => Math.pow(clamp(v, 0, 1), 2.2);
/* uso: 0 pasto · 1 monte · 2 barrio. monte(x, y) lo dice el campus; fuera, por la pendiente y la distancia al río */
function malla(root, esMonte) {
  const H = SUU.H, h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)], n = NX * NY, col = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, dx = (h(i + 1, j) - h(i - 1, j)) / (2 * PS), dy = (h(i, j + 1) - h(i, j - 1)) / (2 * PS), sl = Math.hypot(dx, dy), l = Math.hypot(sl, 1), nz = vnoise(x / 420, y / 420) * 26 + vnoise(x / 60 + 40, y / 60) * 16, m = esMonte(x, y), c = m ? [58, 78, 40] : USO[4], roca = clamp((sl - 1.2) * 1.4, 0, .5);
    nor[k * 3] = -dx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = dy / l;
    let r = lerp(c[0] + nz * .8, 122, roca), g = lerp(c[1] + nz, 112, roca), b = lerp(c[2] + nz * .5, 98, roca); const orilla = enRio(x, y, 5); if (orilla) { r = 118; g = 112; b = 92; }
    const nf = vnoise(x / 900, y / 900) * .08 + vnoise(x / 2600 + 3, y / 2600) * .08, t = smooth(0, 45, SUU.d[k]); let fr = lin(.27 + nf), fg = lin(.40 + nf), fb = lin(.20 + nf * .6);
    if (y >= YA && MAT.col) { const q = (Math.round((y - AD.y0) / 10) * AD.nx + Math.round((x - AD.x0) / 10)) * 3; fr = MAT.col[q]; fg = MAT.col[q + 1]; fb = MAT.col[q + 2]; }
    col[k * 3] = lerp(fr, lin(r / 255), t); col[k * 3 + 1] = lerp(fg, lin(g / 255), t); col[k * 3 + 2] = lerp(fb, lin(b / 255), t); }
  const g = new THREE.Group(), CH = 15; g.name = 'suelo-ucp';
  for (let b0 = 0; b0 < CY; b0 += CH) for (let a0 = 0; a0 < CX; a0 += CH) {
    const id = new Map(), pos = [], no = [], co = [], idx = [], v = (i, j) => { const k = j * NX + i; let q = id.get(k); if (q === undefined) { id.set(k, q = pos.length / 3); pos.push(X0 + i * PS, H[k], -(Y0 + j * PS)); for (let e = 0; e < 3; e++) { no.push(nor[k * 3 + e]); co.push(col[k * 3 + e]); } } return q; };
    const falda = (p, q) => { const o = pos.length / 3; for (const k of [p, q]) { pos.push(pos[k * 3], pos[k * 3 + 1] - 6, pos[k * 3 + 2]); no.push(no[k * 3], no[k * 3 + 1], no[k * 3 + 2]); co.push(co[k * 3], co[k * 3 + 1], co[k * 3 + 2]); } idx.push(p, o, o + 1, p, o + 1, q, p, o + 1, o, p, q, o + 1); };
    for (let b = b0; b < Math.min(CY, b0 + CH); b++) for (let a = a0; a < Math.min(CX, a0 + CH); a++) { if (!cuadro(a, b)) continue;
      for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) { const i = a * 2 + p, j = b * 2 + q, A = v(i, j), B = v(i + 1, j), C = v(i + 1, j + 1), E = v(i, j + 1); idx.push(A, B, C, A, C, E); }
      const i = a * 2, j = b * 2; if (!cuadro(a - 1, b)) falda(v(i, j), v(i, j + 2)); if (!cuadro(a + 1, b)) falda(v(i + 2, j), v(i + 2, j + 2)); if (!cuadro(a, b - 1)) falda(v(i, j), v(i + 2, j)); if (!cuadro(a, b + 1)) falda(v(i, j + 2), v(i + 2, j + 2)); }
    if (!idx.length) continue; const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(co, 3)); ge.setIndex(idx); ge.computeBoundingSphere();
    const m = new THREE.Mesh(ge, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 0; m.renderOrder = -8; g.add(m); SUU.tri += idx.length / 3; }
  root.add(g);
}

/* el Consota: la lámina del IGAC, hasta el borde de la máscara */
function rio(root) {
  const B = new Buf(), z = (x, y) => { const k = clamp(Math.round((y - Y0) / PS), 0, NY - 1) * NX + clamp(Math.round((x - X0) / PS), 0, NX - 1), w = smooth(0, 42, SUU.d[k]); return lerp(SUU.base[k] + .15, lamina(x, y), w); };
  drape(B, D.rio, [], 0, (x, y) => [x / 14, y / 14], 7, z);
  /* fuera de la máscara no hay lecho: se quitan los triángulos */
  const p = B.p, out = []; for (let k = 0; k < B.i.length; k += 3) { const c = [0, 1, 2].map(e => B.i[k + e] * 3), x = (p[c[0]] + p[c[1]] + p[c[2]]) / 3, y = -(p[c[0] + 2] + p[c[1] + 2] + p[c[2] + 2]) / 3; if (enMascara(x, y)) out.push(B.i[k], B.i[k + 1], B.i[k + 2]); } B.i = out;
  const m = B.mesh(aguaLejos(), false, 1); if (m) { m.name = 'consota'; m.userData.lejos = 6000; m.userData.sinChoque = 1; root.add(m); }
}

export function buildSuelo(root, esMonte) {
  malla(root, esMonte); rio(root);
  tiendeVias(root, D.vias, sueloUcp, { corta: (x, y) => !enMascara(x, y) || dentro(x, y, D.borde), nombre: '-ucp' });
  { const O = new Obra('casas-ucp'); SUU.casas = levantaCasas(O, D.casas, (x, y) => !enMascara(x, y) || dentro(x, y, D.borde) || dlinea(x, y, LANE, false) < 45); const g = O.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 6500; }); SUU.tri += O.tri; root.add(g); }
}
