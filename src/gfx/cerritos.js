/* ───────── Avenida de Cerritos (Pereira), de Belmonte a Cerritos Mall: el suelo y el entorno ─────────
   La avenida queda fuera del mapa del juego: sale por el occidente del anexo del aeropuerto (gfx/matecana.js, x = -3 680) y
   llega 6 km más allá, a Cerritos Mall. La vía del tren no pasa por aquí (su punto más occidental está en x ≈ 2 650).
   Este módulo pone suelo propio de 10 m a un recuadro de 6 000 × 1 200 m (x de -9 680 a -3 680, y de 2 760 a 3 960), lo cose
   al relieve lejano y al anexo del aeropuerto, y dibuja encima calles menores, casas, monte y árboles. El mapa común no se
   toca. La avenida la hace cerritosav.js; el centro comercial y los edificios con nombre, cerritosmall.js.

   De dónde sale cada cosa (tools/cerritos.py lo junta en cerritosdata.js): el suelo, de los puntos con cota de la cartografía
   1:1.000 del IGAC sobre el relieve de Terrain Tiles; las casas, de OpenStreetMap y del IGAC, con la altura de la cubierta del
   IGAC; el uso del suelo y los samanes, de la foto aérea de Esri.
   Aproximado: el estilo y el color de las casas, la especie y la talla de los árboles, y la franja de 100 m en que el recuadro
   se acomoda al relieve lejano. */
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise, hash2 } from '../util.js';
import { W, gzFar } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { Obra, dentro, dlinea, rnd } from './bloques.js';
import { arbol } from './arboles.js';
import { MAT, USO, tiendeVias, levantaCasas, copas } from './matecana.js';
import { MAT_DATA as AD } from './matecanadata.js';
import { CERR as D } from './cerritosdata.js';
import { AVN, trazaAvenida, buildAvenidaCerritos } from './cerritosav.js';
import { MALL, buildCerritosMall } from './cerritosmall.js';

const X0 = D.x0, Y0 = D.y0, PS = D.paso, NX = D.nx, NY = D.ny, X1 = X0 + (NX - 1) * PS, Y1 = Y0 + (NY - 1) * PS;
export const CER = { ready: false, listo: false, group: null, H: null, U: null, wb: null, tri: 0, casas: 0, monte: 0, arboles: 0, av: AVN, mall: MALL };
const lin = v => Math.pow(clamp(v, 0, 1), 2.2);
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); return a; };
const XE = -3380;      /* hasta aquí se rehace la costura occidental del anexo del aeropuerto */

/* cota del recuadro: la de la malla que se dibuja (cuadros de 10 m con la diagonal de suroeste a noreste) */
export function sueloCer(x, y) {
  const H = CER.H, fx = clamp((x - X0) / PS, 0, NX - 1.0001), fy = clamp((y - Y0) / PS, 0, NY - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NX + i, a = H[k], d = H[k + NX + 1];
  return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + NX]) * u + (H[k + NX] - a) * v;
}
/* explana: dentro del contorno el suelo toma la cota z; fuera, vuelve al relieve en b metros */
function aplana(P, z, b) {
  const H = CER.H; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  for (let j = Math.max(0, Math.floor((y0 - b - Y0) / PS)); j <= Math.min(NY - 1, Math.ceil((y1 + b - Y0) / PS)); j++) for (let i = Math.max(0, Math.floor((x0 - b - X0) / PS)); i <= Math.min(NX - 1, Math.ceil((x1 + b - X0) / PS)); i++) {
    const x = X0 + i * PS, y = Y0 + j * PS, w = dentro(x, y, P) ? 1 : 1 - smooth(0, b, dlinea(x, y, P, true)); if (w > 0) { const k = j * NX + i; H[k] = lerp(H[k], z, w); } }
}

/* ───────── antes de construir: suelo, costuras, hueco en el relieve lejano y árboles ───────── */
export function prepCerritos() {
  if (!MAT.listo || !MAT.H) return;
  const hb = b64(D.H), dv = new DataView(hb.buffer), H = CER.H = new Float32Array(NX * NY), wb = CER.wb = new Float32Array(NX * NY); CER.U = b64(D.U);
  for (let k = 0; k < NX * NY; k++) H[k] = 1000 + dv.getUint16(k * 2, true) / 20;
  trazaAvenida();
  for (const e of MALL.explanadas) aplana(e.P, e.z, e.b);
  /* costura con el anexo del aeropuerto: su borde occidental se fundía con el relieve lejano; donde ahora sigue la avenida recupera su
     cota medida, y mi primera columna es la suya */
  { const hb2 = b64(AD.H), d2 = new DataView(hb2.buffer), n = Math.round((-3420 - AD.x0) / AD.paso);
    for (let j = 0; j < AD.ny; j++) { const y = AD.y0 + j * AD.paso, w = smooth(0, 100, y - Y0) * smooth(0, 100, Y1 - y); if (!w) continue; for (let i = 0; i <= n; i++) { const k = j * AD.nx + i; MAT.H[k] = lerp(MAT.H[k], 1000 + d2.getUint16(k * 2, true) / 10, w); } } }
  const JA = Math.round((Y0 - AD.y0) / PS), cota0 = AVN.pistas.map(p => p.P.map(q => sueloCer(q[0], q[1])));
  for (let j = 0; j < NY; j++) { const dz = MAT.H[(j + JA) * AD.nx] - H[j * NX + NX - 1];
    for (let i = 0; i < NX; i++) { const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS;
      H[k] += dz * (1 - smooth(0, 90, X1 - x));
      const w = smooth(0, 100, x - X0) * smooth(0, 100, y - Y0) * smooth(0, 100, Y1 - y); wb[k] = w; if (w < 1) H[k] = lerp(i === NX - 1 ? MAT.H[(j + JA) * AD.nx] : gzFar(x, y), H[k], w); } }
  /* las calzadas siguen al suelo en las costuras */
  AVN.pistas.forEach((p, a) => p.P.forEach((q, k) => { q[2] += sueloCer(q[0], q[1]) - cota0[a][k]; }));
  /* ningún nudo de la malla asoma por una calzada: donde dos vías cercanas van a distinta cota manda la más baja */
  for (const p of AVN.pistas) for (let k = 0; k < p.P.length - 1; k++) { const a = p.P[k], b = p.P[k + 1], t = p.T[k]; if (!p.ram && Math.hypot(a[0] + 5147, a[1] - 3314) < 60) continue;
    for (let q = 0; q < 1; q += .34) for (let o = -p.hw - .6; o <= p.hw + .7; o += (p.hw * 2 + 1.2) / 4) { const x = lerp(a[0], b[0], q) + t[1] * o, y = lerp(a[1], b[1], q) - t[0] * o, z = lerp(a[2], b[2], q) - .22, i = Math.floor((x - X0) / PS), j = Math.floor((y - Y0) / PS); if (i < 0 || j < 0 || i > NX - 2 || j > NY - 2) continue; if (sueloCer(x, y) <= z) continue;
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (i + u < NX - 1) { const n = (j + v) * NX + i + u; H[n] = Math.min(H[n], z); } } }
  (W.pads = W.pads || []).push({ x0: X0, y0: Y0, x1: X1, y1: Y1, top: (x, y) => sueloCer(x, y), cut: (x, y) => sueloCer(x, y) });
  /* el relieve lejano pierde los triángulos que tapan esta malla y la costura del anexo */
  if (TERR.far) { const g = TERR.far.geometry, p = g.attributes.position, ix = g.index.array, out = [], en = q => { const x = p.getX(q), y = -p.getZ(q); return x > X0 - 1 && x < XE + 1 && y > Y0 - 1 && y < Y1 + 1; };
    for (let k = 0; k < ix.length; k += 3) if (!(en(ix[k]) && en(ix[k + 1]) && en(ix[k + 2]))) out.push(ix[k], ix[k + 1], ix[k + 2]);
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); }
  /* en la franja del anexo por donde pasa la avenida, prado y no monte suelto */
  for (let j = 0; j < AD.ny; j++) for (let i = 0; i <= 26; i++) if (AVN.calzada(AD.x0 + i * AD.paso, AD.y0 + j * AD.paso, 60) && MAT.U[j * AD.nx + i] < 2) MAT.U[j * AD.nx + i] = 4;
  siembra(); CER.listo = true;
}

/* ───────── arbolado: los samanes de la avenida y los árboles sueltos cerca de ella ───────── */
function siembra() {
  const R = rnd(2906); let n = 0; const pon = (x, y, h, e, o) => { arbol(x, y, h, e, o); n++; }, S = D.saman;
  for (let k = 0; k < S.length; k += 3) { const x = S[k], y = S[k + 1], sep = !S[k + 2]; if (AVN.calzada(x, y, 1.6) || AVN.enPaso(x, y, 7) || Math.hypot(x + 5147, y - 3314) < 58 || MALL.ocupado(x, y)) continue;
    /* al oriente de Belmonte (30 de Agosto) hay mango, ficus y palma real; de ahí a Cerritos manda el samán */
    const u = x > -4950, r = R(), e = u ? (r < .42 ? 'mango' : r < .7 ? 'ficus' : r < .86 ? 'saman' : 'real') : sep || r < .82 ? 'saman' : r < .92 ? 'mango' : 'ficus';
    pon(x + (R() - .5) * 1.4, y + (R() - .5) * 1.4, e === 'saman' ? 12 + R() * 4.5 : e === 'real' ? 13 + R() * 4 : 8 + R() * 4, e); }
  /* arbolitos del talud del paso elevado, a media ladera */
  for (const [a, d, e] of [[-14, 15, 'guayacan'], [-6, 17, 'mango'], [3, 15.5, 'guayacan'], [11, 17, 'mango'], [-12, -16, 'mango'], [-3, -15, 'guayacan'], [6, -17, 'mango'], [14, -15, 'ficus']]) pon(-5147 - .875 * a - .483 * d, 3314 - .483 * a + .875 * d, 5 + R() * 3, e, { z: 1257.2 - (Math.abs(d) - 14) * .55 });
  for (const a of MALL.arboles) pon(a[0], a[1], a[2], a[3], a[4]);
  /* a los lados: arbolado suelto, guaduales y matas en los taludes */
  const casas = new Map(), kk = (x, y) => Math.floor(x / 30) + '_' + Math.floor(y / 30); for (const c of D.casas) { const x = c[1] / 10, y = c[2] / 10; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = kk(x + a * 30, y + b * 30); (casas.get(q) || casas.set(q, []).get(q)).push([x, y]); } }
  for (const p of AVN.pistas.slice(0, 2)) for (let k = 0; k < p.P.length; k += 2) { const q = p.P[k], t = p.T[k];
    for (const o of [12, 22, 32, 44]) { const d = 3.8 + o + (R() - .5) * 9, x = q[0] + t[1] * d + (R() - .5) * 10, y = q[1] - t[0] * d + (R() - .5) * 10, i = Math.round((x - X0) / PS), j = Math.round((y - Y0) / PS), r = R(); if (i < 1 || j < 1 || i > NX - 2 || j > NY - 2) continue; const u = CER.U[j * NX + i];
      if (r > (u === 1 ? .8 : u === 2 ? .12 : .16) || AVN.calzada(x, y, 4) || AVN.enVia(x, y, 3) || MALL.ocupado(x, y) || (casas.get(kk(x, y)) || []).some(c => Math.hypot(c[0] - x, c[1] - y) < 14)) continue;
      const e = u === 1 ? ['guadua', 'yarumo', 'mango', 'guadua', 'ficus', 'guayacan'][(R() * 6) | 0] : ['mango', 'guayacan', 'saman', 'platano', 'real', 'rosado'][(R() * 6) | 0]; pon(x, y, e === 'guadua' ? 11 + R() * 5 : e === 'real' ? 12 + R() * 5 : e === 'platano' ? 3.5 + R() : 7 + R() * 5, e); } }
  CER.arboles = n;
}

/* ───────── la malla del suelo: entera de cerca y de 40 m, algo más baja, de lejos ───────── */
function mallaSuelo(root) {
  const H = CER.H, U = CER.U, wb = CER.wb, h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)], JA = Math.round((Y0 - AD.y0) / PS);
  const col = new Float32Array(NX * NY * 3), nor = new Float32Array(NX * NY * 3);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, dzx = (h(i + 1, j) - h(i - 1, j)) / (2 * PS), dzy = (h(i, j + 1) - h(i, j - 1)) / (2 * PS), sl = Math.hypot(dzx, dzy), l = Math.hypot(sl, 1);
    nor[k * 3] = -dzx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = dzy / l;
    let r = 0, gg = 0, b = 0, n = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = USO[U[clamp(j + q, 0, NY - 1) * NX + clamp(i + p, 0, NX - 1)]], w = p || q ? 1 : 3; r += c[0] * w; gg += c[1] * w; b += c[2] * w; n += w; }
    r /= n; gg /= n; b /= n; const u = U[k], nz = vnoise(x / 420, y / 420) * 34 + vnoise(x / 130 + 40, y / 130) * 18, wood = u < 2 ? clamp((sl - .36) * 1.6, 0, .6) : 0, rock = clamp((sl - 1.05) * 1.6, 0, .5);
    r = lerp(lerp(r, 46, wood) + nz * .8, 122, rock); gg = lerp(lerp(gg, 88, wood) + nz, 112, rock); b = lerp(lerp(b, 50, wood) + nz * .5, 98, rock);
    /* hacia el borde, el color del relieve lejano; junto al anexo del aeropuerto, el suyo */
    const nf = vnoise(x / 900, y / 900) * .08 + vnoise(x / 2600 + 3, y / 2600) * .08, t = smooth(0, .8, wb[k]); let c = [lerp(lin(.27 + nf), lin(r / 255), t), lerp(lin(.40 + nf), lin(gg / 255), t), lerp(lin(.20 + nf * .6), lin(b / 255), t)];
    if (MAT.col && X1 - x < 60) { const w = 1 - (X1 - x) / 60, ka = (j + JA) * AD.nx * 3; c = c.map((v, q) => lerp(v, MAT.col[ka + q], w)); }
    col[k * 3] = c[0]; col[k * 3 + 1] = c[1]; col[k * 3 + 2] = c[2]; }
  const CH = 40, pieza = (a0, b0, a1, b1, paso, baja) => {
    const ci = [], cj = []; for (let i = a0; i <= a1; i += paso) ci.push(i); for (let j = b0; j <= b1; j += paso) cj.push(j); const mi = ci.length, mj = cj.length, pos = [], no = [], co = [], idx = [];
    const vert = (i, j, dz) => { const k = j * NX + i; let z = H[k]; if (baja) { const borde = i === 0 || j === 0 || i === NX - 1 || j === NY - 1; if (!borde) { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) z = Math.min(z, h(i + a, j + b)); z -= .8; } }
      pos.push(X0 + i * PS, z + dz, -(Y0 + j * PS)); for (let e = 0; e < 3; e++) no.push(nor[k * 3 + e]); for (let e = 0; e < 3; e++) co.push(col[k * 3 + e]); };
    for (const j of cj) for (const i of ci) vert(i, j, 0);
    for (let v = 0; v < mj - 1; v++) for (let u = 0; u < mi - 1; u++) { const k = v * mi + u; idx.push(k, k + 1, k + mi + 1, k, k + mi + 1, k + mi); }
    /* faldón: tapa las rendijas entre piezas de distinto detalle y con el relieve lejano */
    const an = []; for (let u = 0; u < mi; u++) an.push([ci[u], cj[0]]); for (let v = 1; v < mj; v++) an.push([ci[mi - 1], cj[v]]); for (let u = mi - 2; u >= 0; u--) an.push([ci[u], cj[mj - 1]]); for (let v = mj - 2; v > 0; v--) an.push([ci[0], cj[v]]);
    const s0 = pos.length / 3; for (const q of an) { vert(q[0], q[1], 0); vert(q[0], q[1], -26); } an.forEach((_, q) => { const a = s0 + q * 2, b = s0 + ((q + 1) % an.length) * 2; idx.push(a, a + 1, b + 1, a, b + 1, b); });
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(co, 3)); ge.setIndex(idx); ge.computeBoundingSphere();
    const m = new THREE.Mesh(ge, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 0; m.renderOrder = -8; CER.tri += idx.length / 3; return m; };
  const g = new THREE.Group(); g.name = 'suelo-cerritos';
  for (let b0 = 0; b0 < NY - 1; b0 += CH) for (let a0 = 0; a0 < NX - 1; a0 += CH) { const a1 = Math.min(NX - 1, a0 + CH), b1 = Math.min(NY - 1, b0 + CH), L = new THREE.LOD(), cx = X0 + (a0 + a1) / 2 * PS, cy = Y0 + (b0 + b1) / 2 * PS, cz = h((a0 + a1) >> 1, (b0 + b1) >> 1);
    const f = pieza(a0, b0, a1, b1, 1, false), c = pieza(a0, b0, a1, b1, 4, true); L.position.set(cx, cz, -cy); for (const m of [f, c]) { m.position.set(-cx, -cz, cy); m.updateMatrix(); }
    L.addLevel(f, 0); L.addLevel(c, 1700, .08); L.updateMatrix(); L.matrixAutoUpdate = false; g.add(L); }
  root.add(g);
}

function casas(root) {
  /* por tramos de 750 m, para que de lejos se descarten enteros */
  const T = new Map(); for (const c of D.casas) { const x = c[1] / 10, y = c[2] / 10; if (MALL.ocupado(x, y)) continue; const k = Math.floor((x - X0) / 750); (T.get(k) || T.set(k, []).get(k)).push(c); }
  for (const [k, L] of T) { const O = new Obra('casas-cerritos-' + k); CER.casas += levantaCasas(O, L); const g = O.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 2600; }); CER.tri += O.tri; root.add(g); }
}

function monte(root) {
  const H = CER.H, U = CER.U, T = [], h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)];
  for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i, u = U[k]; if (u > 1) continue; const sl = Math.hypot(h(i + 1, j) - h(i - 1, j), h(i, j + 1) - h(i, j - 1)) / (2 * PS), r = hash2(i * 1.31 + 4, j * 2.17);
    if (!(u === 1 ? r < .74 : sl > .5 ? r < .5 : r < .01)) continue; const x = X0 + (i + hash2(i * 3.1, j + 3) - .5) * PS, y = Y0 + (j + hash2(i, j * 4.7 + 1) - .5) * PS, rr = 3.4 + hash2(i * .7, j * .3) * 3.2; if (AVN.calzada(x, y, rr + (u === 1 ? 34 : 14)) || AVN.enVia(x, y, rr) || MALL.ocupado(x, y)) continue; T.push([x, y, rr, hash2(i * 5.3, j * 1.9)]); }
  const g = new THREE.Group(); copas(g, T, sueloCer); for (const m of [...g.children]) { m.userData.lejos = 4200; root.add(m); } CER.monte = T.length; CER.tri += T.length * 20;
}

export function buildCerritos() {
  if (!CER.listo) return;
  const root = new THREE.Group(); root.name = 'cerritos';
  mallaSuelo(root); tiendeVias(root, D.vias, sueloCer, { nombre: '-cerritos', corta: (x, y) => AVN.calzada(x, y, -1.2) || MALL.sinVia(x, y) }); casas(root); monte(root);
  buildAvenidaCerritos(root, sueloCer); buildCerritosMall(root, sueloCer);
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  G.scene.add(root); CER.group = root; CER.ready = true;
}
