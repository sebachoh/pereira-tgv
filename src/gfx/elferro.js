/* La Ferro («El Ferro»): la carrera 11 del barrio Nacederos, la calle de murales que sale de la entrada del aeropuerto Matecaña y baja
   al occidente por el antiguo corredor del tren, al pie de la plataforma de la pista.

   Medido (tools/elferro.py → elferrodata.js): el eje, el ancho y la cota de la calle, el relieve fino (2,5 m), la planta de las manzanas
   y la placa deportiva, del IGAC 1:1.000; el color de cada cubierta, de la foto aérea de Esri.
   Visto en Street View (marzo de 2024): las dos calzadas de concreto del oriente y el adoquín hexagonal del resto, las banderas del mundo,
   las sombrillas y los banderines y en qué tramo cuelgan, el parque infantil, la cancha, las casas de fachada propia (lista VISTAS), el talud
   sin casas del costado sur desde la mitad y los textos que se alcanzan a leer.
   Aproximado: el corte de cada manzana en casas (el IGAC la trae entera), los pisos de las demás casas (en el IGAC su altura no cuadra con las fotos), su pintura y sus vanos, qué mural va en cada
   muro (elferromurales.js: dibujos propios con los temas de la calle), y el sitio exacto de postes, faroles, matas y carros. */
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise, hash2 } from '../util.js';
import { W } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { TRK } from './trackgfx.js';
import { Buf } from './victoria.js';
import { tex } from './landmarks.js';
import { Obra, dlinea, dentro } from './bloques.js';
import { MAT, sueloMat, dmP, tiendeVias, copas } from './matecana.js';
import { MAT_DATA as MD } from './matecanadata.js';
import { FERRO_DATA as D } from './elferrodata.js';
import { MURAL, SURTIDO } from './elferromurales.js';
import { casa, relieve, caja, barra, tubo, moto, rgb, K } from './calle.js';
import { atlas, rnd } from './pintadas.js';
import { arbol } from './arboles.js';

export const FERRO = { escala: 1, ready: false, group: null, casas: 0, murales: 0, tri: 0 };
const PS = D.paso, X0 = D.x0, Y0 = D.y0, NX = 265, NY = D.ny, X1 = X0 + (NX - 1) * PS, Y1 = Y0 + (NY - 1) * PS, CX = (NX - 1) / 4, CY = (NY - 1) / 4;
const lin = v => Math.pow(clamp(v, 0, 1), 2.2), S0M = 10;   /* s: metros desde la vía del aeropuerto; hasta S0 la calzada es de la entrada (entradaaero.js) */
/* las calles del mapa que son esta misma y las del aeropuerto, que no se tocan */
const CRA11 = new Set([800864394, 800864392, 535119841, 535111639, 512352006, 512167338]), AEROP = new Set([687476680, 686996798, 689762542, 686997425, 1067214890, 687476678, 687476679, 1057651867, 1057651868, 1057651869]);

/* ───────── el eje ───────── */
const EJE = (() => { const P = D.eje.map(p => p.slice()); let s = 0; P.forEach((p, k) => { if (k) s += Math.hypot(p[0] - P[k - 1][0], p[1] - P[k - 1][1]); p[4] = s; });
  P.forEach((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; p[5] = (b[0] - a[0]) / l; p[6] = (b[1] - a[1]) / l; }); return P; })();
const SF = EJE[EJE.length - 1][4];
const en = s => { let k = clamp(Math.floor(s / 4), 0, EJE.length - 2); while (k > 0 && EJE[k][4] > s) k--; while (k < EJE.length - 2 && EJE[k + 1][4] < s) k++; const a = EJE[k], b = EJE[k + 1], t = (s - a[4]) / (b[4] - a[4]); return [0, 1, 2, 3, 4, 5, 6].map(q => lerp(a[q], b[q], q > 3 ? clamp(t, 0, 1) : t)); };
/* punto a s metros de la entrada y o metros al sur (o < 0: al norte) */
const so = (s, o) => { const e = en(s), l = Math.hypot(e[5], e[6]) || 1; return [e[0] - e[6] / l * o, e[1] + e[5] / l * o]; };
function proy(x, y) { let bd = 1e9, bs = 0, bo = 0; for (let k = 0; k < EJE.length - 1; k++) { const a = EJE[k], b = EJE[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L2, 0, 1), ex = x - a[0] - dx * t, ey = y - a[1] - dy * t, d = ex * ex + ey * ey; if (d < bd) { bd = d; bs = lerp(a[4], b[4], t); bo = (dx * ey - dy * ex) / Math.sqrt(L2); } } return [bs, bo, Math.sqrt(bd)]; }
const hw = s => lerp(3, 2.15, smooth(96, 128, s));          /* media calzada */
const and = (s, sd) => sd > 0 && s < 100 ? 4.6 : hw(s) + lerp(1.15, .75, smooth(96, 128, s));   /* borde de fuera del andén */

/* ───────── el suelo: malla propia de 2,5 m que se funde con la del anexo ───────── */
let H = null, PW = null, ACT = null;
let S0 = S0M, ZC = null, PREVIO = null; const zv = s => { const e = en(clamp(s, 0, SF)); return e[3]; };
/* perfil de la calle: el del IGAC, que en los primeros metros se acomoda al suelo que ya hay. Se guarda metro a metro antes de tocar el suelo */
function zPerfil(s) { const e = en(clamp(s, 0, SF)), w = smooth(S0 + 4, S0 + 26, s) * (1 - smooth(SF - 22, SF - 4, s)); return w > .999 ? e[3] : lerp(Math.max(...[-3, 0, 3].map(o => { const p = so(clamp(s, 0, SF), o); return sueloMat(p[0], p[1]); })) + .1, e[3], w); }
export const zCalle = s => { const q = clamp(s, 0, SF - .01), k = q | 0; return lerp(ZC[k], ZC[k + 1], q - k); };
const CANCHA = D.cancha, canchaZ = () => zv(82) + 1.15;
function sueloFer(x, y) {
  if (x <= X0 || x >= X1 || y <= Y0 || y >= Y1) return sueloMat(x, y);
  const fx = (x - X0) / PS, fy = (y - Y0) / PS, i = Math.min(NX - 2, fx | 0), j = Math.min(NY - 2, fy | 0), u = fx - i, v = fy - j, k = j * NX + i, a = H[k], d = H[k + NX + 1];
  return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + NX]) * u + (H[k + NX] - a) * v;
}
const activo = (x, y) => { const i = ((x - X0) / 10) | 0, j = ((y - Y0) / 10) | 0; return x > X0 && y > Y0 && i < CX && j < CY && ACT[j * CX + i] === 1; };
const zona = (x, y) => { if (x <= X0 || x >= X1 || y <= Y0 || y >= Y1) return false; return PW[Math.round((y - Y0) / PS) * NX + Math.round((x - X0) / PS)] > .02; };
const enCra = (x, y) => { if (x < X0 - 10 || x > X1 + 10 || y < Y0 || y > Y1) return false; const p = proy(x, y); return p[2] < 6 && p[0] > S0 - 1 && p[0] < SF - 7; };

export function prepElFerro() {
  if (!MAT.listo || !MAT.H) return;
  const bin = atob(D.H), dat = (i, j) => { if (i >= D.nx) return 0; const o = (j * D.nx + i) * 2; return bin.charCodeAt(o) | (bin.charCodeAt(o + 1) << 8); };
  H = new Float32Array(NX * NY); PW = new Float32Array(NX * NY); ACT = new Uint8Array(CX * CY);
  const previo = PREVIO = MAT.ajeno, deOtro = (x, y) => { if (!previo || x < -1330 || y > Y1) return false; if (previo(x, y, 6)) return true; for (let a = 0; a < 6.2; a += .7854) if (previo(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 6)) return true; return false; };
  S0 = S0M; while (S0 < 40 && previo && [-2, 0, 2].some(o => { const p = so(S0, o); return previo(p[0], p[1], 6); })) S0 += .5;   /* si la entrada del aeropuerto ya trae la boca, se arranca donde ella termina */
  ZC = new Float32Array(Math.ceil(SF) + 2); for (let k = 0; k < ZC.length; k++) ZC[k] = zPerfil(k);
  const vias = MD.vias.filter(v => AEROP.has(v[4])).map(v => dmP(v, 5));
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, zm = sueloMat(x, y), [s, o, da] = proy(x, y), ao = Math.abs(o); H[k] = zm; if (da > 42) continue;
    let dv = 1e9; for (const P of vias) dv = Math.min(dv, dlinea(x, y, P, false));
    const dc = o > 4 && s > 62 && s < 106 ? (dentro(x, y, CANCHA) ? 0 : dlinea(x, y, CANCHA, true)) : 99;
    /* explanada del parque infantil */
    const dj = s > 40 && s < 70 && o > 4 ? smooth(43, 46, s) * (1 - smooth(65, 67.5, s)) * smooth(4.6, 5.4, o) * (1 - smooth(lerp(7.2, 12.4, (s - 45) / 20) + .4, lerp(7.2, 12.4, (s - 45) / 20) + 2.6, o)) : 0;
    const w = Math.max(dj, 1 - smooth(2.4, 5, dc), (1 - smooth(4.8, 8, ao)) * smooth(3.9, 6, dv) * (1 - smooth(-1284, -1274, x)) * smooth(X0 + 4, X0 + 24, x), (1 - smooth(24, 40, da)) * smooth(10, 17, dv) * (1 - smooth(-1298, -1276, x)) * smooth(X0 + 4, X0 + 24, x)); if (w <= 0 || deOtro(x, y)) continue;
    const h = dat(i, j); let z = h ? 1200 + h / 100 : zm;
    /* el talud de la pista: del lado sur no hay casas desde s ≈ 300; donde el IGAC no trae puntos se dibuja la ladera que se ve en Street View */
    if (o > 4 && s > 296 && s < 440) z = Math.max(z, zv(s) + Math.min((o - 4.6) * .72, 11) * smooth(298, 312, s) * (1 - smooth(415, 440, s)));
    const zc = zCalle(s), bh = and(s, Math.sign(o)) + 2.6; z = lerp(zc - .12, z, smooth(bh, bh + 2.4, ao));
    if (dc < 5) z = lerp(z, canchaZ() - .1, (1 - smooth(2.2, 4.4, dc)) * smooth(6.2, 7.6, o));
    if (dj > 0) z = lerp(z, zc + .22, dj);
    H[k] = lerp(zm, z, w); PW[k] = w;
  }
  for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) { let a = 0; for (let q = 0; q <= 4 && !a; q++) for (let p = 0; p <= 4; p++) if (PW[(j * 4 + q) * NX + i * 4 + p] > 0) { a = 1; break; } ACT[j * CX + i] = a; }
  /* sueloMat() también responde con este suelo (la entrada del aeropuerto le pone el suyo de la misma manera: MAT.fino) */
  const fino = MAT.fino; MAT.fino = (x, y) => activo(x, y) ? sueloFer(x, y) : fino ? fino(x, y) : undefined;
  /* fuera de los cuadros activos manda la explanada anterior que hubiera (la entrada del aeropuerto, el anexo) */
  const antes = (W.pads = W.pads || []).slice(), ant = (x, y, z, f) => { for (const p of antes) if (x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1) z = p[f](x, y, z); return z; };
  W.pads.push({ x0: X0, y0: Y0, x1: X1, y1: Y1, top: (x, y, z) => activo(x, y) ? sueloFer(x, y) : ant(x, y, z, 'top'), cut: (x, y, z) => activo(x, y) ? sueloFer(x, y) : ant(x, y, z, 'cut') });
  /* lo del anexo que aquí se rehace: las casas del IGAC que ya van en elferrodata.js, las calles y el monte */
  const QC = D.casas.map(c => [so(c[0], c[2]), so(c[1], c[2]), so(c[1], c[3]), so(c[0], c[3])]), cen = [], med = Q => [(Q[0][0] + Q[2][0]) / 2, (Q[0][1] + Q[2][1]) / 2], QM = QC.map(med);
  for (const c of MD.casas) { const P = [[c[1] / 10, c[2] / 10]]; let sx = P[0][0], sy = P[0][1]; if (sx < X0 - 60 || sx > X1 + 90 || sy < Y0 - 60 || sy > Y1 + 60) continue; for (let k = 3; k < c.length; k += 2) { const a = P[P.length - 1], q = [a[0] + c[k] / 10, a[1] + c[k + 1] / 10]; P.push(q); sx += q[0]; sy += q[1]; } sx /= P.length; sy /= P.length;
    cen.push([sx, sy, QM.some(q => dentro(q[0], q[1], P)) || QC.some(Q => dentro(sx, sy, Q) || P.some(p => dentro(p[0], p[1], Q)))]); }
  const mio = (x, y, m) => { if (m !== undefined) return zona(x, y) || enCra(x, y); for (const c of cen) if (Math.abs(c[0] - x) < .02 && Math.abs(c[1] - y) < .02) return c[2]; return zona(x, y); };
  MAT.ajeno = (x, y, m) => (previo && previo(x, y, m)) || mio(x, y, m);
  siembra();
  FERRO.listo = true;
}

/* ───────── las matas ───────── */
const MONTE = [];
function siembra() {
  const R = rnd(1111), cs = D.casas, libre = (s, o, m) => !cs.some(c => { const a = Math.min(c[2], c[3]), b = Math.max(c[2], c[3]); return s > c[0] - m && s < c[1] + m && o > a - m && o < b + m; });
  const pon = (s, o, h, e) => { const p = so(s, o); arbol(p[0], p[1], h, e); };
  for (const s of [31, 39, 48, 57]) pon(s, 5.4, 5 + R() * 1.4, 'ficus'); pon(64, 5.6, 6.5, 'ficus'); pon(104, 5.8, 5, 'ficus');   /* los fícus del separador del parque */
  for (let s = 26; s < 72; s += 2.1) if (s < 49 || s > 58) pon(s, -5 - R() * .5, 1.5 + R() * .6, 'arbusto'); pon(44, -6.4, 7, 'plumosa'); pon(65, -7, 6, 'mango');
  for (const [s, o, h] of [[164, -5, 4], [167, -6.5, 4.6], [171, -5.4, 4.2], [190, -5.2, 4.4], [193, -7, 5], [197, -5.6, 4], [201, -7.4, 4.8], [213, -6, 4.4], [217, -7, 4.6], [262, -7, 4.3], [292, -6.4, 4.5], [299, -7, 4.2]]) pon(s, o, h, 'platano');
  pon(207, -8.5, 12, 'mango'); pon(265, 13, 6, 'yarumo'); pon(486, 9.5, 14, 'saman');
  for (let s = 434; s < 560; s += 5.5) pon(s + R() * 3, 8.5 + R() * 5, 8 + R() * 4, 'guadua');
  for (let s = 306; s < 612; s += 7) if (R() < .5) pon(s + R() * 4, 10 + R() * 12, 5 + R() * 4, ['yarumo', 'mango', 'platano', 'guayacan'][(R() * 4) | 0]);
  for (let s = 303; s < 610; s += 2.4) { pon(s + R(), 5.6 + R() * 2.4, .9 + R() * .7, 'mata'); if (R() < .4) pon(s, 9 + R() * 5, 1.4 + R(), 'arbusto'); }
  /* el monte de la cañada del norte y del talud del sur, lejos de la calle */
  for (let s = 30; s < SF - 20; s += 6.5) for (const o0 of [-36, -29, -22, 24, 31]) { const a = s + R() * 5, o = o0 + (R() - .5) * 5; if (R() < .55 || !libre(a, o, 3.5)) continue; const p = so(a, o); if (zona(p[0], p[1]) && !dentro(p[0], p[1], CANCHITA)) MONTE.push([p[0], p[1], 2.2 + R() * 1.8, R()]); }
}
const CANCHITA = [[-1438, 3768], [-1420, 3768], [-1420, 3781], [-1438, 3781]];

function mallaSuelo(root) {
  /* 1. los cuadros que se rehacen salen de la malla que los tuviera: la del anexo o la de la entrada del aeropuerto */
  const cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2;
  G.scene.traverse(o => { if (!o.isMesh || o.material !== TERR.mat || !o.geometry.index) return; const bs = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); if (Math.hypot(bs.center.x - cx, -bs.center.z - cy) > bs.radius + 360) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index.array, out = []; let quita = 0;
    for (let k = 0; k < ix.length; k += 3) { const a = ix[k], b = ix[k + 1], c = ix[k + 2], x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3, y = -(p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3, lado = Math.abs(p.getX(a) - p.getX(b)) + Math.abs(p.getX(a) - p.getX(c)); if (lado < 24 && activo(x, y)) quita++; else out.push(a, b, c); }
    if (quita) o.geometry.setIndex(out); });
  /* 2. la malla fina */
  const id = new Int32Array(NX * NY).fill(-1), pos = [], nor = [], col = [], idx = [], h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)];
  const muda = (i, j) => { const k = j * NX + i; if (id[k] >= 0) return id[k]; const x = X0 + i * PS, y = Y0 + j * PS, dx = (h(i + 1, j) - h(i - 1, j)) / (2 * PS), dy = (h(i, j + 1) - h(i, j - 1)) / (2 * PS), sl = Math.hypot(dx, dy), l = Math.hypot(sl, 1), w = PW[k];
    pos.push(x, H[k], -y); let n = [-dx / l, 1 / l, dy / l];
    const nz = (vnoise(x / 9, y / 9) - .5) * 30 + (vnoise(x / 31 + 9, y / 31) - .5) * 26, wood = clamp((sl - .5) * 1.2, 0, .75); let c = [lerp(98, 52, wood) + nz * .8, lerp(118, 92, wood) + nz, lerp(64, 48, wood) + nz * .5];
    const q = proy(x, y), u = w > .02 ? .62 * (1 - smooth(12, 22, Math.abs(q[1]))) * (q[1] > 3 && q[0] > 300 && q[0] < 612 ? 0 : 1) * (1 - wood) : 0; c = [lerp(c[0], 138, u), lerp(c[1], 130, u), lerp(c[2], 116, u)].map(v => lin(v / 255));
    if (MAT.col && w < 1) { const D2 = MD, a = clamp((x - D2.x0) / 10, 0, D2.nx - 1.001), b = clamp((y - D2.y0) / 10, 0, D2.ny - 1.001), i0 = a | 0, j0 = b | 0, fu = a - i0, fv = b - j0, bi = (A, m) => lerp(lerp(A[(j0 * D2.nx + i0) * 3 + m], A[(j0 * D2.nx + i0 + 1) * 3 + m], fu), lerp(A[((j0 + 1) * D2.nx + i0) * 3 + m], A[((j0 + 1) * D2.nx + i0 + 1) * 3 + m], fu), fv); const t = smooth(0, .8, w); c = c.map((v, m) => lerp(bi(MAT.col, m), v, t)); n = n.map((v, m) => lerp(bi(MAT.nor, m), v, t)); }
    col.push(c[0], c[1], c[2]); nor.push(n[0], n[1], n[2]); return (id[k] = pos.length / 3 - 1); };
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) if (ACT[(j >> 2) * CX + (i >> 2)]) { const a = muda(i, j), b = muda(i + 1, j), c = muda(i + 1, j + 1), d = muda(i, j + 1); idx.push(a, b, c, a, c, d); }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ge.setIndex(idx); ge.computeBoundingSphere();
  const m = new THREE.Mesh(ge, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'suelo-ferro'; m.userData.lejos = 0; m.userData.keep = 1; root.add(m);
}

/* ───────── texturas ───────── */
function texPiso() {   /* cuatro franjas a lo ancho: losas de concreto con sus rayas, adoquín hexagonal, tableta terracota y andén de concreto; 6 m a lo largo */
  const t = tex(2048, 1024, (c, w, h) => { const R = rnd(64), mota = (x0, a, n, k) => { for (let q = 0; q < n; q++) { c.fillStyle = q % 2 ? `rgba(30,30,32,${k})` : `rgba(240,236,226,${k})`; const s = 1 + R() * 4; c.fillRect(x0 + R() * (a - 6), R() * h, s, s * (.5 + R())); } };
    c.fillStyle = '#a3a19a'; c.fillRect(0, 0, 768, h); mota(0, 768, 9000, .07); for (let q = 0; q < 26; q++) { const x = R() * 700, y = R() * h, r = 20 + R() * 60, g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, 'rgba(50,48,46,.13)'); g.addColorStop(1, 'rgba(50,48,46,0)'); c.fillStyle = g; c.fillRect(Math.max(0, x - r), y - r, Math.min(768, x + r) - Math.max(0, x - r), r * 2); }
    c.fillStyle = 'rgba(52,50,48,.6)'; for (const y of [0, h / 2]) c.fillRect(0, y, 768, 4); c.fillRect(382, 0, 3, h); c.fillStyle = 'rgba(214,176,52,.85)'; c.fillRect(372, 0, 9, h); c.fillRect(387, 0, 9, h); c.fillStyle = 'rgba(236,234,226,.8)'; c.fillRect(30, 0, 12, h); c.fillRect(726, 0, 12, h);
    c.fillStyle = '#6d6b67'; c.fillRect(768, 0, 768, h); const a = 768 / 20, ry = h / 24, T = ['#94928c', '#8c8a85', '#9b9992', '#858380', '#a19e96'];
    c.save(); c.beginPath(); c.rect(768, 0, 768, h); c.clip(); for (let j = -1; j <= 25; j++) for (let i = -1; i <= 21; i++) { const cx = 768 + (i + (j & 1 ? .5 : 0)) * a, cy = j * ry, hh = ry * .645; c.fillStyle = T[(hash2(i, (j + 24) % 24) * 5) | 0]; c.beginPath(); c.moveTo(cx, cy - hh); c.lineTo(cx + a * .47, cy - hh * .5); c.lineTo(cx + a * .47, cy + hh * .5); c.lineTo(cx, cy + hh); c.lineTo(cx - a * .47, cy + hh * .5); c.lineTo(cx - a * .47, cy - hh * .5); c.closePath(); c.fill(); } c.restore(); mota(768, 768, 5000, .06); c.fillStyle = 'rgba(190,186,176,.55)'; c.fillRect(768, 0, 26, h); c.fillRect(1510, 0, 26, h);
    for (let j = 0; j < 20; j++) for (let i = 0; i < 5; i++) { c.fillStyle = ['#b5674a', '#a95d42', '#bd7253', '#a4583e'][(R() * 4) | 0]; c.fillRect(1536 + i * 51.2 + 1, j * h / 20 + 1, 49.2, h / 20 - 2); } mota(1536, 256, 1800, .08);
    c.fillStyle = '#b3b0a7'; c.fillRect(1792, 0, 256, h); mota(1792, 256, 3000, .08); c.fillStyle = 'rgba(60,56,50,.5)'; for (let j = 0; j < 5; j++) c.fillRect(1792, j * h / 5, 256, 4); });
  t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t;
}
const FR = { losa: [2, 766], hex: [770, 1534], terra: [1538, 1790], con: [1794, 2046] };
/* muros sin fachada: cuatro filas (ladrillo con ventana, ladrillo, revoque con ventana, revoque) que se repiten cada 3,2 m */
function texMuro() { const t = tex(512, 1024, (c, w, h) => { const R = rnd(77), f = h / 4;
  for (let r = 0; r < 4; r++) { const y0 = r * f; c.fillStyle = r < 2 ? '#c4846a' : '#eeeae0'; c.fillRect(0, y0, w, f); if (r < 2) { for (let j = 0; j < 18; j++) for (let i = -1; i < 11; i++) { c.fillStyle = ['rgba(120,50,30,.35)', 'rgba(230,150,110,.3)', 'rgba(90,40,30,.25)', 'rgba(255,190,150,.2)'][(R() * 4) | 0]; c.fillRect(i * 51.2 + (j & 1 ? 25 : 0) + 1, y0 + j * f / 18 + 1, 49, f / 18 - 3); } }
    for (let k = 0; k < 500; k++) { c.fillStyle = k % 2 ? 'rgba(60,54,48,.07)' : 'rgba(255,255,255,.1)'; c.fillRect(R() * w, y0 + R() * f, 2 + R() * 12, 2 + R() * 8); } for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(50,44,38,.1)'; c.fillRect(R() * w, y0, 6 + R() * 16, f * (.2 + R() * .6)); }
    c.fillStyle = 'rgba(80,76,70,.45)'; c.fillRect(0, y0, w, 8);
    if (!(r & 1)) { c.fillStyle = '#e4e0d4'; c.fillRect(176, y0 + 66, 160, 116); c.fillStyle = '#27323a'; c.fillRect(184, y0 + 74, 144, 100); c.fillStyle = 'rgba(150,180,196,.35)'; c.fillRect(184, y0 + 74, 70, 60); c.fillStyle = '#e4e0d4'; c.fillRect(253, y0 + 74, 6, 100); } } });
  t.wrapS = THREE.RepeatWrapping; return t; }
function texZinc() { const t = tex(128, 128, (c, w) => { const R = rnd(5); for (let x = 0; x < w; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, '#9c9c9c'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, '#9c9c9c'); c.fillStyle = g; c.fillRect(x, 0, 16, w); } for (let k = 0; k < 120; k++) { c.fillStyle = 'rgba(70,60,50,.12)'; c.fillRect(R() * w, R() * w, 3 + R() * 10, 3 + R() * 20); } c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, w, 3); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
/* 32 banderas dibujadas con lo mínimo: franjas (h/v), cruces y discos */
const BAND = ['h#fcd116:2,#003893,#ce1126', 'v#002395,#ffffff,#ed2939', 'h#000000,#dd0000,#ffce00', 'v#009246,#ffffff,#ce2b37', 'h#aa151b,#f1bf00:2,#aa151b', 'h#74acdf,#ffffff,#74acdf', 'b#009c3b,#ffdf00,#002776', 'c#ffffff,#bc002d', 'h#ffdd00:2,#034ea2,#ed1c24', 'v#d91023,#ffffff,#d91023', 'v#006847,#ffffff,#ce1126', 'x#006aa7,#fecc00', 'x#ffffff,#003580', 'x#c8102e,#ffffff', 'h#ae1c28,#ffffff,#21468b', 'v#000000,#fae042,#ed2939', 'h#ffffff,#d52b1e', 'v#169b62,#ffffff,#ff883e', 'x#d52b1e,#ffffff', 'h#ffffff,#dc143c', 'v#008751,#ffffff,#008751', 'h#ffffff,#0039a6,#d52b1e', 'h#0057b7,#ffd700', 'v#006600,#ff0000:2', 'h#d52b1e,#f9e300,#007934', 'v#ce1126,#fcd116,#009460', 'c#006a4e,#f42a41', 'h#ed1c24,#ffffff,#00a651', 'h#ffcd00,#003893,#ce1126', 'e#b22234,#ffffff,#3c3b6e', 'e#ffffff,#0038a8,#fcd116', 'v#ff0000,#ffffff,#ff0000'];
const texBandera = () => tex(1024, 384, (c, w, h) => { const a = w / 8, b = h / 4; BAND.forEach((f, k) => { const x = (k % 8) * a, y = ((k / 8) | 0) * b, L = f.slice(1).split(','), t = f[0]; c.save(); c.beginPath(); c.rect(x, y, a, b); c.clip(); c.fillStyle = L[0].split(':')[0]; c.fillRect(x, y, a, b);
  if (t === 'h' || t === 'v') { const P = L.map(q => q.split(':')), n = P.reduce((s, q) => s + (+q[1] || 1), 0); let o = 0; for (const q of P) { const e = (+q[1] || 1) / n; c.fillStyle = q[0]; if (t === 'h') c.fillRect(x, y + o * b, a, e * b + 1); else c.fillRect(x + o * a, y, e * a + 1, b); o += e; } }
  else if (t === 'x') { c.fillStyle = L[1]; c.fillRect(x + a * .3, y, a * .12, b); c.fillRect(x, y + b * .42, a, b * .16); }
  else if (t === 'c') { c.fillStyle = L[1]; c.beginPath(); c.arc(x + a / 2, y + b / 2, b * .3, 0, 7); c.fill(); }
  else if (t === 'b') { c.fillStyle = L[1]; c.beginPath(); c.moveTo(x + a * .1, y + b / 2); c.lineTo(x + a / 2, y + b * .1); c.lineTo(x + a * .9, y + b / 2); c.lineTo(x + a / 2, y + b * .9); c.fill(); c.fillStyle = L[2]; c.beginPath(); c.arc(x + a / 2, y + b / 2, b * .22, 0, 7); c.fill(); }
  else { c.fillStyle = L[1]; for (let q = 1; q < 9; q += 2) c.fillRect(x, y + q * b / 9, a, b / 9); c.fillStyle = L[2]; c.fillRect(x, y, a * .4, b * .5); } c.restore(); }); });

/* ───────── las casas ─────────
   Las que se ven en Street View, por el punto de la calle en que están: [lado (1 sur, −1 norte), s, ficha]. La ficha es la de calle.js más
   mu: [mural, x0, x1, z0, z1] en fracciones del ancho y del alto, y bajo: el muro bajo de las que quedan por debajo de la calle. */
const VISTAS = [
  [-1, 78, { n: 2, w: '#dfe8e2', w2: '#8fc9c2', zo: '#8fc9c2', g: 'p....', u: 'b.', bal: 'rej', rj: '#e8e8e4', av: { t: 'LA LUZ VERDADERA', bg: '#f2f0e6', fg: '#1c3a7a' }, mu: [['oso', .36, .97, .03, .42]] }],
  [-1, 90, { n: 1, w: '#e6d8b8', zo: '#7a4a32', g: 'pa', av: { t: 'CHIBO', bg: '#c8302a', fg: '#f6e8b0' } }], [-1, 96, { n: 1, w: '#4f86c0', g: 'p...', mu: [['tren', .3, .97, .05, .85]] }],
  [-1, 103, { n: 2, m: 'lad', w: '#7a4a9a', zo: '#8a8578', zm: 'pie', g: 'pv', u: 'B', bal: 'par', balc: '#3dbda4', rj: '#1d1d21' }], [-1, 109, { n: 1, w: '#c23a80', zo: '#8a8578', zm: 'pie', g: 'pvv', rj: '#1d1d21', teja: 2 }],
  [1, 107, { n: 2, w: '#e8dcb8', zo: '#7f93a8', fr: 1, tr: '#7f93a8', g: 'PpV', u: 'VV', dc: '#eceae4', pc: '#eceae4', rj: '#eceae4' }], [1, 113, { n: 2, w: '#e7c648', g: 'ap', u: 'B', bal: 'rej', sh: '#8d8f92', aw: '#c8302a' }],
  [1, 119.6, { n: 2, w: '#b3382e', g: 'p....', u: 'v', mu: [['rosas', .3, .98, .02, .5]] }], [1, 126, { n: 2, w: '#2f7fc0', g: 'p...', u: 'vv', mu: [['letras', .28, .98, .02, .44]] }],
  [1, 166, { n: 2, w: '#2f6fb0', g: 'p....', u: '.', mu: [['azul', .26, .99, .02, .97]] }], [1, 172, { n: 2, w: '#ecebe4', g: 'pv', u: 'B', bal: 'rej', rj: '#f0efe9', tab: 1 }], [1, 178, { n: 2, w: '#e8e2d0', g: 'Pp', u: 'B', bal: 'par', balc: '#3dbda4' }],
  [1, 184.5, { n: 2, w: '#4a2f6a', g: 'p...', u: '.', mu: [['mazorca', .32, .99, .02, .97]] }], [1, 190, { n: 2, w: '#e4dca0', g: 'p....', u: '.', mu: [['mujer', .26, .99, .02, .97]] }], [1, 196, { n: 2, w: '#7a4ab0', g: 'pv', u: 'vv' }],
  [1, 237.5, { n: 2, w: '#5fae48', g: 'p......', u: '....', rj: '#c8302a', mu: [['guacamaya', .2, .6, .02, .96], ['tucan', .6, .99, .02, .96]] }], [1, 248, { n: 2, m: 'lad', w: '#b8694a', g: 'pr', u: 'v', rj: '#c8302a', esc: 1 }],
  [-1, 223.6, { bajo: 1.5, w: '#2fb0a4', mu: [['letras', .03, .97, .04, .96]] }], [-1, 230, { bajo: 1.5, w: '#2fb0a4', mu: [['geom', 0, 1, 0, .4]] }], [-1, 236.5, { bajo: 1.4, w: '#2fb0a4', mu: [['rayas', .02, .98, .04, .96]] }], [-1, 242, { bajo: 1.4, w: '#e8e6e0', mu: [['rayas', 0, 1, 0, .95]] }], [-1, 247, { n: 1, m: 'lad', w: '#b8694a', g: 'pv' }],
  [-1, 386.5, { n: 2, w: '#3f86c8', zo: '#2a5a94', g: 'pv', u: 'vv', num: '65B26' }], [-1, 392.6, { n: 1, w: '#e8dcb8', zo: '#4a9a58', g: 'vp' }], [-1, 401, { n: 1, m: 'lad', w: '#b8694a', g: 'pv', aw: '#b9bcc0' }],
  [-1, 555, { n: 1, w: '#e8dcb8', zo: '#7c292b', g: 'vp' }], [-1, 561, { n: 1, m: 'lad', w: '#5fb8b0', g: 'pv' }], [-1, 567, { n: 2, w: '#e08a3a', g: 'pP', u: 'vv' }], [-1, 573, { n: 1, m: 'lad', w: '#b8694a', g: 'pv' }]
];
const PINT = ['#e8dcb8', '#e2a24a', '#4f9fd0', '#e0705a', '#5fb8a0', '#e7c648', '#c8607a', '#8a6ab8', '#ecebe4', '#7fb85a', '#d98a5a', '#b8d4e0', '#b8694a', '#e8c6a4'], ZOC = ['#7c292b', '#2f5f8a', '#4a8a58', '#8a8578', '#5a4a80', null, null], REJ = ['#1d1d21', '#eceae4', '#7a3a2a', '#2a4a7a'];
function ficha(c, k) {
  const sd = c[2] > 0 ? 1 : -1, v = VISTAS.find(q => q[0] === sd && q[1] > c[0] && q[1] < c[1]); if (v) return v[2];
  const s = (c[0] + c[1]) / 2, a = q => hash2(k * 3.7 + q * 11.3, q * 5.1 + 2), n = sd > 0 ? (s < 300 && a(1) < .72 ? 2 : 1) : a(1) < .42 ? 2 : 1, lad = a(2) < (s > 380 ? .34 : .14), w = lad ? '#b8694a' : PINT[(a(3) * PINT.length) | 0], mural = a(4) < (s < 330 ? .74 : .22);
  const sp = { n, m: lad ? 'lad' : undefined, w, zo: lad ? null : ZOC[(a(5) * ZOC.length) | 0], rj: REJ[(a(6) * 4) | 0], dc: ['#69482f', '#eceae4', '#7a3a2a', '#3a5a4a', '#54575b'][(a(7) * 5) | 0], sucio: a(8) < .3, u: ['vv', 'V', 'B', 'vb'][(a(9) * 4) | 0], bal: ['rej', 'par', 'rej', 'bal'][(a(10) * 4) | 0] };
  if (a(11) < .16) sp.teja = 1; if (mural) { sp.g = 'p....'; const alto = n === 1 || a(12) < .45; if (n > 1 && alto) sp.u = '.'; sp.mu = [[SURTIDO[(k * 5 + ((a(13) * 3) | 0)) % SURTIDO.length], .27, .985, .02, alto ? .95 : .47]]; }
  else sp.g = ['pv', 'pP', 'vp', 'Pp', 'pvv', 'pc'][(a(14) * 6) | 0]; return sp;
}
/* de noche los faroles bañan los murales con una luz cálida y tenue */
const bano = (d, w, h) => d.lit(0, 0, w, h, 'rgba(255,208,150,.3)');
const TECHO = ['#a5a49d', '#dfe2e2', '#a8674a', '#a8452f', '#4a7aa8', '#6c6b68'];

function casas(root, O, BP, Q) {
  const BM = new Buf(), BT = new Buf(), fila = (r, f) => 1 - (r + 1 - clamp(f, .01, .99)) / 4;
  /* paño de muro de a a b, entre las cotas z0 y la línea za–zb, por filas de 2,75 m contadas desde arriba */
  const pano = (a, b, z0, za, zb, lad, sem, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) return; const u1 = Math.max(1, Math.round(L / 3.2)), r0 = lad ? 0 : 2, zt = Math.min(za, zb); if (Math.max(za, zb) - zt > .03) BM.quad([a[0], a[1], zt], [b[0], b[1], zt], [b[0], b[1], zb], [a[0], a[1], za], [0, fila(r0 + 1, .1), u1, fila(r0 + 1, .1), u1, fila(r0 + 1, .1 + (zb - zt) / 3), 0, fila(r0 + 1, .1 + (za - zt) / 3)], col);
    for (let z = zt, k = 0; z > z0 + .05 && k < 9; k++, z -= 2.75) { const zl = Math.max(z0, z - 2.75), r = r0 + (z - zl < 2.4 || hash2(sem, k) < .45 ? 1 : 0), f = 1 - (z - zl) / 2.75; BM.quad([a[0], a[1], zl], [b[0], b[1], zl], [b[0], b[1], z], [a[0], a[1], z], [0, fila(r, f), u1, fila(r, f), u1, fila(r, 1), 0, fila(r, 1)], col); } };
  D.casas.forEach((c, k) => {
    const sd = c[2] > 0 ? 1 : -1, sm = (c[0] + c[1]) / 2;
    let o0 = Math.abs(c[2]) < Math.abs(c[3]) ? c[2] : c[3], o1 = o0 === c[2] ? c[3] : c[2]; const frente = Math.abs(o0) < 9; if (frente) o0 = sd * Math.max(Math.abs(o0), and(sm, sd) - .1); if (Math.abs(o1) < Math.abs(o0) + 2) o1 = o0 + sd * 2;
    const p = [so(c[0], o0), so(c[1], o0), so(c[1], o1), so(c[0], o1)], zg = p.map(q => sueloFer(q[0], q[1])), cx = (p[0][0] + p[2][0]) / 2, cy = (p[0][1] + p[2][1]) / 2; if (dentro(cx, cy, CANCHA) || proy(cx, cy)[2] < 3) return;
    const sp = frente ? ficha(c, k) : { n: hash2(k, 7) < .4 ? 2 : 1, w: PINT[(hash2(k, 3) * PINT.length) | 0], m: hash2(k, 5) < .45 ? 'lad' : undefined }, lad = sp.m === 'lad', w = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), zr = zCalle(sm), zb = frente && Math.abs(o0) < 5.6 ? zr + .13 : Math.max(zg[0], zg[1]) + .1, d0 = frente ? zCalle(c[0]) - zr : 0, d1 = frente ? zCalle(c[1]) - zr : 0;
    const h = sp.bajo || 2.85 * sp.n + .35, zf = zb + h, atras = (zg[2] + zg[3]) / 2, zt = sp.bajo ? zf - .9 : sd > 0 ? Math.min(zf + 3.2, Math.max(zf + .5, atras + 2.5)) : zf - Math.min(1.1, .1 * Math.abs(o1 - o0)), zmin = Math.min(...zg) - .4;
    const col = lad ? [1, 1, 1] : rgb(sp.w).map(v => Math.min(1, v * 1.05)), [A, B, C, E] = p;
    const giro = sd > 0 ? 1 : -1, W2 = (a, b, za, zc, q) => giro > 0 ? pano(a, b, zmin, za, zc, lad, k * 7 + q, col) : pano(b, a, zmin, zc, za, lad, k * 7 + q, col);
    if (!frente) W2(A, B, zf, zf, 0); W2(B, C, zf + d1, zt + d1, 1); W2(C, E, zt + d1, zt + d0, 2); W2(E, A, zt + d0, zf + d0, 3);
    /* cubierta de una agua, con alero corto; las de zinc llevan ladrillos encima, como se ve desde la calle */
    const vu = sp.bajo ? .1 : .38, oa = o0 - sd * vu, ob = o1 + sd * .3, pe = (zt - zf) / Math.abs(o1 - o0), R4 = [so(c[0] + .02, oa), so(c[1] - .02, oa), so(c[1] - .02, ob), so(c[0] + .02, ob)], za = zf - pe * vu + .1, zc = zt + pe * .3 + .1, tc = rgb(TECHO[c[5]] || TECHO[0]).map(v => v * (.86 + hash2(k, 9) * .24)), ro = Math.abs(ob - oa) / 1.2, uw = w / 1.2;
    const v4 = [[R4[0][0], R4[0][1], za + d0], [R4[1][0], R4[1][1], za + d1], [R4[2][0], R4[2][1], zc + d1], [R4[3][0], R4[3][1], zc + d0]], uv = [0, 0, uw, 0, uw, ro, 0, ro]; if (sd > 0) BT.quad(v4[0], v4[1], v4[2], v4[3], uv, tc); else BT.quad(v4[1], v4[0], v4[3], v4[2], [uw, 0, 0, 0, 0, ro, uw, ro], tc);
    if (frente && (c[5] === 2 || sp.bajo || hash2(k, 21) < .25)) for (let q = 0; q < 7; q++) { const s = lerp(c[0] + .5, c[1] - .5, hash2(k, q + 30)), t = .08 + hash2(k, q + 40) * .8, r = so(s, lerp(o0, o1, t)), z = lerp(zf, zt, t) + .1 + lerp(d0, d1, (s - c[0]) / (c[1] - c[0])); caja(BP, { a: r, tx: 1, ty: 0, nx: 0, ny: 1 }, -.13, .13, -.07, .07, z, z + .1, [.42, .17, .1]); }
    if (frente) {
      const [q0, q1] = sd > 0 ? [A, B] : [B, A], e0 = sd > 0 ? d0 : d1, e1 = sd > 0 ? d1 : d0, F = { a: q0, tx: (q1[0] - q0[0]) / w, ty: (q1[1] - q0[1]) / w }; F.nx = F.ty; F.ny = -F.tx; const pinta = sp.bajo ? d => d.f(0, -1.2, w, h + 1.2, sp.w) : casa(sp, 0, null);
      Q.push({ p0: q0, p1: q1, z0: zb, z1: zf, w, h, below: 1.2, dz: [e0, e1], k: sm < 300 ? 1 : .8, paint: (d, ww, hh) => { bano(d, ww, hh); pinta(d, ww, hh); for (const m of sp.mu || []) { const x = m[1] * ww, y = m[3] * hh, a = (m[2] - m[1]) * ww, b = (m[4] - m[3]) * hh; d.clip(x, y, a, b, () => MURAL[m[0]](d, x, y, a, b)); } if (sp.tab) { d.f(ww * .1, 3.15, ww * .8, .62, '#1f6a40'); d.t('Eres el sueño cumplido', ww / 2, 3.6, .15, '#f4f2e4', { mw: ww * .72 }); d.t('de tus ancestros', ww / 2, 3.33, .15, '#f4f2e4', { mw: ww * .72 }); } } });
      FERRO.murales += (sp.mu || []).length; if (!sp.bajo) relieve(BP, F, 0, w, zb, h, sp, sp.g);
      if (sp.esc) { /* escalera metálica roja por fuera */ const co = rgb('#c8302a'); for (let q = 0; q < 14; q++) caja(BP, F, .3 + q * .27, .62 + q * .27, .06, .78, zb + .2 * (q + 1) - .03, zb + .2 * (q + 1), co); for (const o of [.06, .78]) { barra(BP, [F.a[0] + F.tx * .3 + F.nx * o, F.a[1] + F.ty * .3 + F.ny * o, zb + .1], [F.a[0] + F.tx * 4 + F.nx * o, F.a[1] + F.ty * 4 + F.ny * o, zb + 2.85], .04, co); barra(BP, [F.a[0] + F.tx * .3 + F.nx * o, F.a[1] + F.ty * .3 + F.ny * o, zb + 1.1], [F.a[0] + F.tx * 4 + F.nx * o, F.a[1] + F.ty * 4 + F.ny * o, zb + 3.8], .025, co); } }
    }
    FERRO.casas++;
  });
  const mm = BM.mesh(new THREE.MeshStandardMaterial({ map: texMuro(), vertexColors: true, roughness: .92, metalness: 0, side: THREE.DoubleSide }), true, 0); mm.name = 'muros-ferro'; mm.userData.lejos = 3500; root.add(mm);
  const mt = BT.mesh(new THREE.MeshStandardMaterial({ map: texZinc(), vertexColors: true, roughness: .75, metalness: .1, side: THREE.DoubleSide }), true, 0); mt.name = 'cubiertas-ferro'; mt.userData.lejos = 3500; root.add(mt);
}

/* ───────── la calle ───────── */
/* la boca: la cuña de concreto entre el borde oblicuo de la entrada del aeropuerto y el arranque de la calle, abierta hacia el norte */
function boca(B) {
  if (!PREVIO) return; const da = 1, u = o => (FR.losa[0] + 44 + clamp((o + 3) / 6, 0, 1) * 300) / 2048, de = (s, o) => { const p = so(s, o); return PREVIO(p[0], p[1], 6); };
  const fin = o => o < -3 ? S0 + .3 - (-3 - o) * 1.9 : S0 + .3, ini = o => { let s = fin(o); while (s > -14 && !de(s, o)) s -= .1; return s <= -14 ? null : s - .45; }, P = (q, o) => { const p = so(q, o), g = sueloMat(p[0], p[1]); return [p[0], p[1], lerp(g + .15, Math.max(g + .08, zCalle(Math.max(0, q)) + .02), smooth(S0 - 7, S0, q))]; };
  for (let o = -7; o < 3; o += da) { const w = o + da, a0 = ini(o), b0 = ini(w), a1 = fin(o), b1 = fin(w); if (a0 === null || b0 === null) continue; const n = Math.max(1, Math.ceil(Math.max(a1 - a0, b1 - b0)));
    for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, a = lerp(a0, a1, t0), b = lerp(a0, a1, t1), c = lerp(b0, b1, t0), d = lerp(b0, b1, t1); B.quad(P(c, w), P(a, o), P(b, o), P(d, w), [u(w), c / 6 + 9.1, u(o), a / 6 + 9.1, u(o), b / 6 + 9.1, u(w), d / 6 + 9.1]); } }
}
function calzada(root) {
  const B = new Buf(), BB = new Buf(), P = (s, o, z) => { const p = so(s, o); return [p[0], p[1], z]; };
  const cinta = (s0, s1, oa, ob, dz, f, paso) => { const u0 = FR[f][0] / 2048, u1 = FR[f][1] / 2048, n = Math.max(1, Math.ceil((s1 - s0) / (paso || 4))); for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n), g = (q, s) => (typeof q === 'function' ? q(s) : q), za = zCalle(a) + dz, zb = zCalle(b) + dz; B.quad(P(a, g(ob, a), za), P(a, g(oa, a), za), P(b, g(oa, b), zb), P(b, g(ob, b), zb), [u1, a / 6, u0, a / 6, u0, b / 6, u1, b / 6]); } };
  const canto = (s0, s1, o, z0, z1, sg, col) => { const n = Math.ceil((s1 - s0) / 4); for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n), za = zCalle(a), zb = zCalle(b), oa = o(a), ob = o(b), c = typeof col === 'function' ? col(k) : col; BB.quad(P(a, oa, za + z0), P(b, ob, zb + z0), P(b, ob, zb + z1), P(a, oa, za + z1), null, c); BB.quad(P(a, oa, za + z1), P(b, ob, zb + z1), P(b, ob + sg * .16, zb + z1 + .004), P(a, oa + sg * .16, za + z1 + .004), null, c); } };
  const CAM = 118, gris = [.42, .41, .39], s1 = SF - 6, SA = Math.max(26, S0 + 2), firme = s => { const p = so(s, 5.5); return zona(p[0], p[1]) && PW[Math.round((p[1] - Y0) / PS) * NX + Math.round((p[0] - X0) / PS)] > .85; }; let SB = SA; while (SB < 46 && !firme(SB)) SB++;
  boca(B);
  cinta(S0, CAM, s => -hw(s), hw, .02, 'losa'); cinta(CAM, s1, s => -hw(s), hw, .02, 'hex');
  /* andenes: concreto al oriente; tableta terracota desde s ≈ 300 */
  cinta(SA, 300, s => -and(s, -1), s => -hw(s) - .1, .14, 'con'); cinta(300, s1, s => -and(s, -1), s => -hw(s) - .1, .14, 'terra'); cinta(SB, 100, 3.2, 4.35, .14, 'con'); cinta(100, 300, s => hw(s) + .1, s => and(s, 1), .14, 'con'); cinta(612, s1, s => hw(s) + .1, s => and(s, 1), .14, 'con');
  canto(SA, s1, s => -hw(s), -.1, .15, -1, gris); canto(SB, 300, hw, -.1, .15, 1, gris); canto(300, 612, hw, -.1, .1, 1, gris); canto(612, s1, hw, -.1, .15, 1, gris); canto(SA, s1, s => -and(s, -1), -1, .14, 1, [.36, .35, .33]);
  const m = B.mesh(new THREE.MeshStandardMaterial({ map: texPiso(), roughness: .93, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), false, 2); m.name = 'calle-ferro'; m.userData.lejos = 3500; root.add(m);
  const mb = BB.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, side: THREE.DoubleSide }), false, 2); mb.name = 'bordillos-ferro'; mb.userData.lejos = 700; root.add(mb);
}

/* ───────── muros de la calle, parque y cancha ───────── */
function muros(BP, Q) {
  /* [s0, s1, o en s0, o en s1, alto, cara (1: mira al norte, −1: mira al sur), murales, cota sobre la calle] */
  const L = [[45, 65, 8.6, 12.6, 3, 1, ['geom', 'manto', 'sombrero'], .3], [253.9, 267.6, -3.3, -3.4, 1.7, -1, ['rayas', 'colibri', 'gris'], 0], [288.6, 310.2, -3.4, -3.5, 1.8, -1, ['tren', 'letras', 'cafe', 'geom'], 0], [364, 383.4, -3.6, -3.2, 1.7, -1, ['avion', 'guacamaya', 'musica'], 0], [482.6, 510.4, -3, -3.4, 1.5, -1, ['cafe', 'geom', 'colibri', 'letras'], 0], [261.6, 267.3, 9.6, 9.6, 2.6, 1, ['letras'], .1]];
  const muro = (a, b, z0, z1, h, sd, T, k) => { const w = Math.hypot(b[0] - a[0], b[1] - a[1]), zm = (z0 + z1) / 2, [p, q, e0, e1] = sd > 0 ? [a, b, z0 - zm, z1 - zm] : [b, a, z1 - zm, z0 - zm]; BP.wall(a, b, z0 + h, z1 + h, z0 - 1.6, z1 - 1.6, .16, 1, [.6, .58, .54]); const tx = (q[0] - p[0]) / w, ty = (q[1] - p[1]) / w, off = r => [r[0] + ty * .1, r[1] - tx * .1];
    Q.push({ p0: off(p), p1: off(q), z0: zm, z1: zm + h, w, h, below: .3, dz: [e0, e1], k: k || .9, paint: (d, ww, hh) => { bano(d, ww, hh); d.f(0, -.3, ww, hh + .3, '#d8d4c8'); const n = T.length; T.forEach((t, i) => { const x = ww * i / n, a = ww / n; if (typeof t === 'function') t(d, x, -.3, a, hh + .3); else d.clip(x, -.3, a, hh + .3, () => MURAL[t](d, x, 0, a, hh)); }); d.f(0, hh - .06, ww, .06, 'rgba(255,255,255,.35)'); } }); FERRO.murales += T.filter(t => typeof t === 'string').length; };
  for (const [s0, s1, oa, ob, h, sd, T, dz] of L) muro(so(s0, oa), so(s1, ob), zCalle(s0) + dz, zCalle(s1) + dz, h, sd, T);
  /* la cancha: placa en terraza, contenida al sur por el muro negro y amarillo de «Nacederos» */
  const z = canchaZ(), N = CANCHA.length, cy = CANCHA.reduce((s, p) => s + p[1], 0) / N, sur = CANCHA.filter(p => p[1] < cy), O = sur.slice().sort((a, b) => b[0] - a[0]);
  const nace = (d, x, y, w, h) => { d.f(x, y, w, h, '#1c1c1e'); for (let q = 0; q < w; q += 1.6) d.poly([[x + q, y], [x + q + .8, y], [x + q + 1.4, y + .7], [x + q + .6, y + .7]], '#f0c020'); d.f(x, y + h - .3, w, .3, '#f0c020'); d.t('NACEDEROS', x + w / 2, y + h * .55, Math.min(1, w / 9), '#f0c020', { mw: w * .86, wt: '900', ff: 'Impact, Arial Black, sans-serif' }); };
  for (let k = 0; k < O.length - 1; k++) { const l = Math.hypot(O[k][0] - O[k + 1][0], O[k][1] - O[k + 1][1]); if (l < 3) continue; const n = [-(O[k + 1][1] - O[k][1]) / l, (O[k + 1][0] - O[k][0]) / l], tras = p => Math.max(sueloFer(p[0] + n[0] * 3, p[1] + n[1] * 3), sueloFer(p[0], p[1])) - z + .7; muro(O[k], O[k + 1], z - .8, z - .8, clamp(Math.max(tras(O[k]), tras(O[k + 1])) + .8, 3.4, 6), 1, l > 6 && !muros.ya ? (muros.ya = 1, [nace]) : [['manto', 'geom', 'sombrero', 'colibri', 'musica'][k % 5]], .8); }
  return z;
}
function parque(root, O, BP) {
  const z = canchaZ(), BS = new Buf(), am = rgb('#e8b820'), az = rgb('#2a62b0'), rj = rgb('#c8302a'), ve = rgb('#3a9a50'), gr = [.55, .56, .58];
  /* placa: el rectángulo inscrito en el contorno del IGAC */
  const a = [-1333.5, 3713.2], b = [-1360, 3714.6], ux = (b[0] - a[0]) / 26.54, uy = (b[1] - a[1]) / 26.54, pt = (u, v, dz) => [a[0] + ux * u - uy * v, a[1] + uy * u + ux * v, z + (dz || 0)], q = (u0, v0, u1, v1, dz, c) => BS.quad(pt(u0, v0, dz), pt(u0, v1, dz), pt(u1, v1, dz), pt(u1, v0, dz), null, c), AN = 11.4;
  { const V = CANCHA.map(p => new THREE.Vector2(p[0], p[1])); for (const t of THREE.ShapeUtils.triangulateShape(V, [])) { const P = t.map(k => [CANCHA[k][0], CANCHA[k][1], z]), cr = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]); if (cr > 0) BS.tri(P[0], P[1], P[2], null, [.42, .42, .4]); else BS.tri(P[0], P[2], P[1], null, [.42, .42, .4]); } }
  q(0, 0, 26.5, AN, .02, rgb('#3a7a58')); q(8.5, 0, 18, AN, .03, rgb('#b5583c')); const bl = [.8, .8, .78]; for (const u of [0, 13.2, 26.4]) q(u, 0, u + .1, AN, .04, bl); for (const v of [0, AN - .1]) q(0, v, 26.5, v + .1, .04, bl); for (const s of [0, 1]) { const u = s ? 21.6 : 4.8; q(u, 3.2, u + .08, 8.2, .045, am); }
  for (const s of [0, 1]) { const F = { a: [pt(s ? 26.5 : 0, AN / 2)[0], pt(s ? 26.5 : 0, AN / 2)[1]], tx: ux * (s ? -1 : 1), ty: uy * (s ? -1 : 1) }; F.nx = -F.ty; F.ny = F.tx; for (const o of [-1.5, 1.5]) caja(BP, F, 0, .1, o - .05, o + .05, z, z + 2.1, bl); caja(BP, F, 0, .1, -1.5, 1.5, z + 2.05, z + 2.15, bl); caja(BP, F, -.5, -.35, -.08, .08, z, z + 3.6, az); caja(BP, F, -.5, .7, -.05, .05, z + 3.4, z + 3.5, az); caja(BP, F, .7, .76, -.9, .9, z + 2.9, z + 3.95, [.85, .85, .85]); caja(BP, F, .76, 1.2, -.22, .22, z + 3.02, z + 3.06, rj); }
  /* cerramiento de malla hacia la calle: tubos amarillos, y la malla como un velo */
  const VE = new Buf(); for (let u = 0; u <= 26.5; u += 2.65) { const p = pt(u, -.7); tubo(BP, p[0], p[1], z - 1.2, z + 4, .05, .05, am, 5); } for (const h of [.1, 2, 4]) barra(BP, pt(0, -.7, h), pt(26.5, -.7, h), .035, am); VE.quad(pt(0, -.7, .1), pt(26.5, -.7, .1), pt(26.5, -.7, 4), pt(0, -.7, 4), [0, 0, 132, 0, 132, 20, 0, 20]);
  BP.wall(pt(-.4, -.75), pt(27, -.75), z + .25, z + .25, z - 2.2, z - 2.2, .2, 1, rgb('#d8b430'));
  const mall = tex(32, 32, c => { c.clearRect(0, 0, 32, 32); c.strokeStyle = 'rgba(190,192,190,.9)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(32, 32); c.moveTo(32, 0); c.lineTo(0, 32); c.stroke(); }); mall.wrapS = mall.wrapT = THREE.RepeatWrapping;
  const mv = VE.mesh(new THREE.MeshStandardMaterial({ map: mall, transparent: true, depthWrite: false, roughness: .8, side: THREE.DoubleSide }), false, 4); mv.name = 'malla-ferro'; mv.userData.lejos = 260; root.add(mv);
  /* el parque infantil: piso de caucho por manchas, torre con techo, rodaderos y columpio */
  const s0 = 46, zp = s => Math.max(zCalle(s) + .3, ...[5.2, 7].map(o => { const p = so(s, o); return sueloFer(p[0], p[1]) + .06; })), P = (s, o, d) => { const p = so(s, o); return [p[0], p[1], zp(s) + (d || 0)]; }, fo = s => lerp(7.2, 12.4, (s - 45) / 20), CA = [rj, az, am, ve];
  for (let k = 0; k < 9; k++) for (let j = 0; j < 3; j++) { const sa = s0 + k * 2.1, sb = sa + 2.1, f = (s, t) => lerp(5.1, fo(s), t); BS.quad(P(sa, f(sa, (j + 1) / 3)), P(sa, f(sa, j / 3)), P(sb, f(sb, j / 3)), P(sb, f(sb, (j + 1) / 3)), null, CA[(hash2(k * 1.3, j * 2.7) * 4) | 0]); }
  { const e = en(58), F = { a: so(58, 8.2), tx: e[5], ty: e[6] }; F.nx = -F.ty; F.ny = F.tx; const zz = zp(58); for (const u of [-.7, .7]) for (const o of [-.7, .7]) caja(BP, F, u - .06, u + .06, o - .06, o + .06, zz, zz + 3, az); caja(BP, F, -.8, .8, -.8, .8, zz + 1.4, zz + 1.5, am); const top = [F.a[0], F.a[1], zz + 3.9], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, o]) => [F.a[0] + F.tx * u + F.nx * o, F.a[1] + F.ty * u + F.ny * o, zz + 3]); for (let k = 0; k < 4; k++) BP.tri(C[k], C[(k + 1) % 4], top, null, rj);
    for (const [u, c] of [[1, am], [-1, ve]]) { const g = (t, o, d) => [F.a[0] + F.tx * u * t + F.nx * o, F.a[1] + F.ty * u * t + F.ny * o, zz + d]; for (let q = 0; q < 6; q++) { const t0 = .8 + q * .42, t1 = t0 + .42, d0 = 1.45 - q * .24, d1 = d0 - .24; BP.quad(g(t0, -.3, d0), g(t1, -.3, d1), g(t1, .3, d1), g(t0, .3, d0), null, c); for (const o of [-.3, .3]) barra(BP, g(t0, o, d0 + .15), g(t1, o, d1 + .15), .04, c); } }
    const G2 = { a: so(50.5, 6.6), tx: e[5], ty: e[6], nx: F.nx, ny: F.ny }, z2 = zp(50); for (const u of [-1.6, 1.6]) for (const o of [-.8, .8]) barra(BP, [G2.a[0] + G2.tx * u + G2.nx * o, G2.a[1] + G2.ty * u + G2.ny * o, z2], [G2.a[0] + G2.tx * u, G2.a[1] + G2.ty * u, z2 + 2.4], .045, rj); barra(BP, [G2.a[0] - G2.tx * 1.6, G2.a[1] - G2.ty * 1.6, z2 + 2.4], [G2.a[0] + G2.tx * 1.6, G2.a[1] + G2.ty * 1.6, z2 + 2.4], .045, rj); for (const u of [-.7, .7]) { caja(BP, G2, u - .25, u + .25, -.1, .1, z2 + .5, z2 + .55, [.1, .1, .1]); for (const w of [-.22, .22]) caja(BP, G2, u + w - .01, u + w + .01, -.01, .01, z2 + .55, z2 + 2.4, gr); } }
  /* la canchita del norte, al fondo de la cañada (se ve en la foto aérea) */
  { const zc = Math.max(...CANCHITA.map(p => sueloFer(p[0], p[1]))) + .12, V = CANCHITA.map(p => [p[0], p[1], zc]); BS.quad(V[0], V[1], V[2], V[3], null, rgb('#8f9088')); for (let k = 0; k < 4; k++) BP.wall(V[k], V[(k + 1) % 4], zc + .25, zc + .25, zc - 3, zc - 3, .2, 1, [.5, .48, .45]); }
  const m = BS.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), false, 3); m.name = 'parque-ferro'; m.userData.lejos = 2500; root.add(m);
}

/* ───────── lo que cuelga: banderas, sombrillas y banderines ───────── */
function cuelga(root) {
  const BC = new Buf(), BF = new Buf(), BS = new Buf(), R = rnd(4242), hilo = [.12, .12, .13], NE = (a, b, fl, n, f) => { let p = a; for (let k = 1; k <= n; k++) { const t = k / n, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - fl * 4 * t * (1 - t)]; barra(BC, p, q, .012, hilo); if (f) f(p, q, k - 1); p = q; } };
  let nb = 0; const col = c => rgb(c);
  /* banderas del mundo de lado a lado, s 22–166 */
  for (let s = 22; s < 166; s += 5.6) { const o = s < 100 ? 6.2 : 4, z = zCalle(s) + 5.7 + R() * .5, a = so(s, -o), b = so(s + (R() - .5) * 3, o); NE([a[0], a[1], z], [b[0], b[1], z + .3], .55, 9, (p, q) => { const x = [lerp(p[0], q[0], .1), lerp(p[1], q[1], .1), lerp(p[2], q[2], .1)], y = [lerp(p[0], q[0], .9), lerp(p[1], q[1], .9), lerp(p[2], q[2], .9)], f = nb++ % 32, u0 = (f % 8) / 8 + .003, u1 = u0 + .119, v1 = 1 - ((f / 8) | 0) / 4 - .006, v0 = v1 - .238, vx = (R() - .5) * .16; BF.quad([x[0] + vx, x[1], x[2] - .62], [y[0] + vx, y[1], y[2] - .62], y, x, [u0, v0, u1, v0, u1, v1, u0, v1]); }); }
  /* sombrillas de colores, s 167–213 */
  const SO = ['#7a3a9a', '#30b8c8', '#f0c830', '#d8302c', '#2a62c0', '#e86aa0', '#3a9a50', '#f08a28'].map(col);
  for (let s = 167, j = 0; s < 213; s += 2.05, j++) { const z = zCalle(s) + 5.3, a = so(s, -4), b = so(s, 4); NE([a[0], a[1], z + .5], [b[0], b[1], z + .5], .2, 4);
    for (let k = 0; k < 4; k++) { const o = -2.55 + k * 1.7 + (j & 1 ? .35 : -.35), p = so(s, o), zz = z + (R() - .5) * .22, c = SO[(j * 3 + k * 5) % 8], c2 = c.map(v => v * .74), tx = (R() - .5) * .18, ty = (R() - .5) * .18, r = .62, top = [p[0], p[1], zz + .3]; for (let q = 0; q < 8; q++) { const a0 = q / 8 * 6.2832, a1 = (q + 1) / 8 * 6.2832, e = w => [p[0] + Math.cos(w) * r, p[1] + Math.sin(w) * r, zz + Math.cos(w) * tx + Math.sin(w) * ty]; BS.tri(e(a0), e(a1), top, null, q & 1 ? c : c2); } barra(BC, [p[0], p[1], zz + .3], [p[0], p[1], zz - .5], .012, hilo); } }
  /* banderines triangulares, s 215–300 */
  const BA = ['#d8302c', '#f0b020', '#f0e4c0', '#d88a90', '#d8302c'].map(col);
  for (let s = 215, j = 0; s < 300; s += 2.4, j++) { const z = zCalle(s) + 4.9 + R() * .5, a = so(s, -3.6), b = so(s + 1.2, 3.6), c = BA[j % 5]; NE([a[0], a[1], z], [b[0], b[1], z + .2], .4, 14, (p, q) => BS.tri([lerp(p[0], q[0], .5), lerp(p[1], q[1], .5), p[2] - .36], q, p, null, c)); }
  const vc = o => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .85, metalness: 0, side: THREE.DoubleSide }, o));
  const mf = BF.mesh(new THREE.MeshStandardMaterial({ map: texBandera(), roughness: .85, side: THREE.DoubleSide }), true, 0); mf.name = 'banderas-ferro'; mf.userData.lejos = 700; root.add(mf);
  const ms = BS.mesh(vc(), true, 0); ms.name = 'sombrillas-ferro'; ms.userData.lejos = 900; root.add(ms);
  return BC;
}

/* postes, cables, faroles, barandas, escaleras, carros y motos */
function calleMenor(root, O, BP, BC) {
  const con = [.52, .51, .48], R = rnd(99), P = (s, o, dz) => { const p = so(s, o); return [p[0], p[1], zCalle(s) + (dz || 0)]; }; let ant = null;
  for (let s = 34; s < SF - 8; s += 29) { const o = -and(s, -1) + .12, p = P(s, o); tubo(BP, p[0], p[1], p[2] - .5, p[2] + 9, .15, .1, con, 7); const e = en(s), F = { a: p, tx: e[5], ty: e[6], nx: -e[6], ny: e[5] }; caja(BP, F, -.05, .05, -.75, .75, p[2] + 8.5, p[2] + 8.6, con); if (((s - 34) / 29) % 3 === 1) tubo(BP, p[0] + F.nx * .42, p[1] + F.ny * .42, p[2] + 6.9, p[2] + 7.8, .25, .25, [.5, .52, .54], 8);
    if (ant) for (const [oo, h, fl, r] of [[-.7, 8.65, .5, .016], [0, 8.65, .55, .016], [.7, 8.65, .5, .016], [.12, 7, .7, .022], [.16, 6.7, .8, .03], [.1, 6.4, .9, .035], [.14, 6.1, .8, .022]]) { let q0 = null; for (let k = 0; k <= 6; k++) { const t = k / 6, q = [lerp(ant[0] + ant[3] * oo, p[0] + F.nx * oo, t), lerp(ant[1] + ant[4] * oo, p[1] + F.ny * oo, t), lerp(ant[2], p[2], t) + h - fl * 4 * t * (1 - t)]; if (q0) barra(BC, q0, q, r, [.07, .07, .08]); q0 = q; } } ant = [p[0], p[1], p[2], F.nx, F.ny]; }
  /* faroles del costado sur, a franjas amarillas y negras */
  const luz = []; for (let s = 28; s < SF - 10; s += s < 300 ? 21 : 34) { const o = s < 100 ? 3.45 : hw(s) + .28, p = P(s, o, .1); for (let k = 0; k < 4; k++) tubo(BP, p[0], p[1], p[2] + k * .4, p[2] + (k + 1) * .4, .075, .075, k & 1 ? [.05, .05, .05] : [.8, .5, .03], 6); tubo(BP, p[0], p[1], p[2] + 1.6, p[2] + 5.6, .065, .05, [.3, .32, .33], 6); const e = en(s), F = { a: p, tx: e[5], ty: e[6], nx: e[6], ny: -e[5] }; caja(BP, F, -.03, .03, 0, 1, p[2] + 5.52, p[2] + 5.58, [.3, .32, .33]); luz.push([F, p[2] + 5.44]); }
  /* el charco de luz de cada farol, solo de noche */
  { const BZ = new Buf(); for (const [F] of luz) { const c = [F.a[0] + F.nx * 1.6, F.a[1] + F.ny * 1.6], s = proy(c[0], c[1])[0], V = [[-7, -4.6], [7, -4.6], [7, 4.6], [-7, 4.6]].map(([a, o]) => { const p = so(s + a, o); return [p[0], p[1], zCalle(s + a) + .2]; }); BZ.quad(V[1], V[0], V[3], V[2], [0, 0, 1, 0, 1, 1, 0, 1]); }
    const t = tex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, '#ffd9a0'); g.addColorStop(.35, '#7c6240'); g.addColorStop(1, '#000000'); c.fillStyle = '#000'; c.fillRect(0, 0, w, w); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    const m = new THREE.MeshLambertMaterial({ color: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }); m.userData.night = .34; TRK.nightMats = (TRK.nightMats || []).concat([m]); const mz = BZ.mesh(m, false, 5); mz.receiveShadow = false; mz.name = 'luz-ferro'; mz.userData.lejos = 900; root.add(mz); }
  const BL = O.buf(O.M.luz, false, 0); for (const [F, z] of luz) caja(BL, F, -.1, .1, .6, 1.15, z, z + .08, [1, 1, 1]);
  /* barandas del norte donde no hay casas, y la polisombra turquesa */
  const bar = (s0, s1, o, c) => { for (let s = s0; s < s1; s += 1.5) { const a = P(s, o, .1), b = P(Math.min(s1, s + 1.5), o, .1); tubo(BP, a[0], a[1], a[2], a[2] + 1.05, .03, .03, c, 5); for (const h of [.55, 1.05]) barra(BP, [a[0], a[1], a[2] + h], [b[0], b[1], b[2] + h], .025, c); } };
  bar(50, 73.5, -4.1, [.72, .72, .7]); bar(112.5, 117.8, -3.05, [.72, .72, .7]); bar(187.8, 221, -2.95, [.5, .42, .32]); bar(529.5, 551, -2.95, [.72, .72, .7]);
  for (const [a, b, o, h] of [[163, 173.6, -3, 1.9], [259, 261.4, 3.2, 1.6]]) BP.wall(so(a, o), so(b, o), zCalle(a) + h, zCalle(b) + h, zCalle(a) - .4, zCalle(b) - .4, .05, 1, rgb('#2fb0a0'));
  /* la jardinera de ladrillo */
  { const a = so(302, -4.4), b = so(309, -4.4); BP.wall(a, b, zCalle(302) + .75, zCalle(309) + .75, zCalle(302) - .5, zCalle(309) - .5, .7, 1, [.45, .2, .13]); }
  /* senderos: el que baja a la cañada y la escalera que sube a la plataforma de la pista */
  D.sendas.forEach((L, q) => { const T = []; for (let k = 0; k + 5 < L.length; k += 3) { const d = Math.hypot(L[k + 3] - L[k], L[k + 4] - L[k + 1]), n = Math.max(1, Math.ceil(d / 1.4)); for (let i = 0; i < n; i++) T.push([lerp(L[k], L[k + 3], i / n), lerp(L[k + 1], L[k + 4], i / n)]); } for (const p of T) p[2] = sueloFer(p[0], p[1]) + .14;
    for (let k = 0; k < T.length - 1; k++) { const a = T[k], b = T[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05 || proy(a[0], a[1])[2] < 3.2) continue; const F = { a, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l }; F.nx = -F.ty; F.ny = F.tx; const n = Math.max(1, Math.round(Math.abs(b[2] - a[2]) / .19)); for (let i = 0; i < n; i++) { const z = lerp(a[2], b[2], (i + .5) / n); caja(BP, F, l * i / n, l * (i + 1) / n + .02, -.7, .7, z - .5, z, [.56, .54, .5]); } if (q) for (const o of [-.7]) barra(BP, [a[0] + F.nx * o, a[1] + F.ny * o, a[2] + 1], [b[0] + F.nx * o, b[1] + F.ny * o, b[2] + 1], .025, rgb('#e8b820')); } });
  /* la pasarela de baranda naranja que cruza la cañada */
  { const T = [[-1470.5, 3800.9], [-1439.6, 3803.8], [-1414.6, 3811.6]], na = rgb('#e8702a'), z = Math.max(W0(T[0]), W0(T[2])) + .6; for (let k = 0; k < 2; k++) { const a = T[k], b = T[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), F = { a, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l }; F.nx = -F.ty; F.ny = F.tx; caja(BP, F, 0, l, -.9, .9, z - .28, z, con); for (const o of [-.88, .88]) { for (const h of [.5, 1.1]) caja(BP, F, 0, l, o - .03, o + .03, z + h - .05, z + h, na); for (let u = 0; u <= l; u += 1.6) caja(BP, F, u, u + .06, o - .03, o + .03, z, z + 1.1, na); } for (const u of k ? [l - .3] : [0, l]) { for (const o of [-1.05, 1.05]) caja(BP, F, u, u + .3, o - .15, o + .15, W0([a[0] + F.tx * u, a[1] + F.ty * u]) - .5, z + (u && !k ? 0 : 2.7), [.82, .81, .78]); if (!(u && !k)) caja(BP, F, u, u + .3, -1.2, 1.2, z + 2.7, z + 3, [.82, .81, .78]); } } }
  for (const [s, o, k, d] of [[88, -1.9, 0, 1], [70, -1.95, 3, 1], [146, 1.1, 4, -1], [324, -1.1, 5, 1], [420, -1.1, 1, 1], [470, 1.1, 0, -1], [590, -1.1, 2, 1], [648, 1.1, 3, -1]]) { const p = so(s, o), e = en(s); O.carro(p, [e[5] * d, e[6] * d], k); }
  for (const [s, o, c] of [[111, 2.6, '#c8302a'], [152, -2.2, '#1d1d21'], [181, -1.7, '#2a4a8a'], [205, 1.7, '#c8302a'], [234, -1.6, '#1d1d21'], [252, 1.7, '#3a6a4a'], [331, -1.6, '#2a4a8a'], [398, -1.6, '#c8302a'], [447, -1.6, '#1d1d21'], [565, -1.6, '#c8302a'], [606, -1.6, '#2a4a8a']]) { const p = P(s, o, .03), e = en(s); moto(BP, { a: p, tx: e[5], ty: e[6], nx: -e[6], ny: e[5] }, p[2], c); }
}
const W0 = p => sueloFer(p[0], p[1]);

export function buildElFerro() {
  if (!FERRO.listo) return; const root = new THREE.Group(); root.name = 'la-ferro'; muros.ya = 0;
  const O = new Obra('obra-ferro'), BP = new Buf(), Q = [];
  mallaSuelo(root); calzada(root);
  { const cerca = (x, y) => { for (let a = 0; a < 6.2; a += .7854) if (zona(x + Math.cos(a) * 7, y + Math.sin(a) * 7)) return true; return zona(x, y); }, V = MD.vias.filter(v => (!CRA11.has(v[4]) || v[4] === 512167338) && !AEROP.has(v[4]) && dmP(v, 5).some(p => p[0] > X0 - 60 && p[0] < X1 + 60 && p[1] > Y0 - 60 && p[1] < Y1 + 60)); tiendeVias(root, V, (x, y) => sueloFer(x, y), { corta: (x, y) => !cerca(x, y) || enCra(x, y), nombre: '-ferro' }); }
  casas(root, O, BP, Q); muros(BP, Q); parque(root, O, BP); const BC = cuelga(root); calleMenor(root, O, BP, BC);
  const A = atlas(Q, 4096, 3072); A.mesh.name = 'murales-ferro'; A.mesh.userData.lejos = 3500; root.add(A.mesh); FERRO.escala = A.scale; TRK.nightMats = (TRK.nightMats || []).concat([A.mat]);
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: .05, side: THREE.DoubleSide }), mp = BP.mesh(vc, true, 0); mp.name = 'piezas-ferro'; mp.userData.lejos = 1100; root.add(mp);
  const mc = BC.mesh(vc, false, 0); mc.name = 'cables-ferro'; mc.userData.lejos = 320; root.add(mc);
  copas(root, MONTE, sueloFer); const ob = O.fin(); ob.traverse(o => { if (o.isMesh) o.userData.lejos = 900; }); root.add(ob);
  root.traverse(o => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); FERRO.tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } });
  G.scene.add(root); FERRO.group = root; FERRO.ready = true;
}
