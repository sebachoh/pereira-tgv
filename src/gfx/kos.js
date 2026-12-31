/* ───────── Discoteca K-OS (parque La Rebeca) ─────────
   K-OS Club, carrera 13 # 1-76, en la esquina con la calle 2. Es una casa vieja de teja a la que le pusieron delante una terraza negra en L.

   · Planta: IGAC 1:1.000 y OpenStreetMap. Portal, fascia, antepecho y vecinos: Street View de enero de 2026. Terraza y salón: fotos públicas
     de visitantes.
   · Afuera: el portal negro del ochavo, con el filo blancuzco que de noche se prende en naranja, las letras de luz «K-OS» (la O partida y la S al
     revés, como en el aviso) y el pendón del café bar; cinco peldaños curvos.
   · Terraza: techo de lámina sobre vigas, la columna con el arco ámbar, la barra, la tarima con el muro donde se proyecta, la mesa curva del
     centro, los mesones del corredor de la calle 2 y las matas colgadas.
   · Adentro (se entra por la puerta del corredor, abierta): pista, cabina del DJ con los tres triángulos K, O, S, cabezas móviles, tiras de luz
     en el techo, barra y reservados de malla. La luz del salón cambia despacio de color, a cualquier hora.

   La luz artificial va calculada en los vértices (no hay luces de verdad): el atributo «luz» es la fija y «club» la que cambia de color.
   Aproximado: el reparto exacto del salón, la barra de adentro, el costado oriental y los vecinos del norte, que son volúmenes sencillos. */
import * as THREE from 'three';
import { W, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { Obra, Mascara, rnd, dentro } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { rep, ruido } from './plazasol.js';
import { CIRC } from './circunvalar.js';

export const KOS = { ready: false, listo: false, group: null, tri: 0 };

/* ejes: u por la carrera 13 hacia el oriente, v hacia el norte; las cotas se cuentan desde el piso de la terraza (ZP) */
const C0 = [4453.4, 2853.7], DU = [.9956, -.0933], DV = [.0933, .9956], ZP = 1462.15;
const P = (u, v) => [C0[0] + DU[0] * u + DV[0] * v, C0[1] + DU[1] * u + DV[1] * v], PL = Q => Q.map(q => P(q[0], q[1]));
const LOTE = PL([[-1.5, 2.2], [0, -.2], [21, -.2], [21, 11.2], [15.6, 11.2], [15.6, 20.1], [-1.5, 20.1]]);
const NORTE = PL([[-1.5, 19.9], [16, 19.9], [16, 27.2], [30.7, 27.2], [30.7, 34.9], [-1.5, 34.9]]);
/* el portal: s a lo largo del ochavo (de A, sobre la carrera, a B, sobre la calle 2), d hacia adentro */
const PM = [-.715, 1.19], PE = [-.515, .857], PI2 = [.857, .515], pf = (s, d) => [PM[0] + PE[0] * s + PI2[0] * d, PM[1] + PE[1] * s + PI2[1] * d];
const HB = 3.05, HC = 3.32;       /* cielo raso de la disco y cara de abajo del techo de la terraza */

export function prepKos() {
  if (!W.bHide || !W.cellPT) return;
  /* el mapa traía aquí un solo bloque de cuatro pisos que tapaba la casa y a sus vecinas del norte */
  const pts = PL([[6, 14], [6, 3], [12, 8]]);
  for (let b = 0; b < W.nb; b++) { if (W.bHide[b]) continue; if (Math.abs(W.bCx[b] - C0[0]) > 60 || Math.abs(W.bCy[b] - C0[1]) > 60) continue; const Q = []; for (let k = W.bOff[b]; k < W.bOff[b + 1]; k++) Q.push([W.V[2 * k], W.V[2 * k + 1]]); if (dentro(W.bCx[b], W.bCy[b], LOTE) || pts.some(p => dentro(p[0], p[1], Q))) W.bHide[b] = 1; }
  const m = new Mascara(4430, 2840, 4500, 2900, 1); m.poli(LOTE, 1); m.poli(NORTE, 0); m.aplica();
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || dentro(x, y, LOTE) || dentro(x, y, NORTE); }
  /* el poste de la cuadra caía dentro de la terraza: va en la franja verde, delante del antepecho */
  { const prev = CIRC.mueve; CIRC.mueve = p => { const q = prev ? prev(p) : p; return dentro(q[0], q[1], LOTE) ? P((q[0] - C0[0]) * DU[0] + (q[1] - C0[1]) * DU[1], -1) : q; }; }
  KOS.listo = true;
}

/* ───────── luz de vértice ───────── */
const UN = { uT: { value: 0 }, uF: { value: 0 }, uC1: { value: new THREE.Color(.3, .2, 1) }, uC2: { value: new THREE.Color(.9, .1, .9) }, uUno: { value: 1 } };
const LUC = { T: [], I: [] };
const vis = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
function alumbra(z, p, n, o) {
  let r = o[0], g = o[1], b = o[2], c1 = 0, c2 = 0;
  for (const l of LUC[z]) { const dx = l.p[0] - p[0], dy = l.p[1] - p[1], dz = l.p[2] - p[2], d2 = dx * dx + dy * dy + dz * dz, R = l.r; if (d2 > R * R * 16) continue; const d = Math.sqrt(d2) || .01, q = (dx * n[0] + dy * n[1] + dz * n[2]) / d, w = Math.max(0, q * .85 + .15) / ((1 + d2 / (R * R)) ** 2) * (l.i || 1); if (w <= 0) continue;
    if (l.club === 1) c1 += w; else if (l.club === 2) c2 += w; else { r += w * l.c[0]; g += w * l.c[1]; b += w * l.c[2]; } }
  return [r, g, b, c1, c2];
}
/* el material suma esa luz a la del día (estándar) o es toda la que hay (básico, para el salón cerrado) */
function conLuz(m, basico) {
  m.onBeforeCompile = s => {
    s.uniforms.uT = UN.uT; s.uniforms.uF = basico ? UN.uUno : UN.uF; s.uniforms.uC1 = UN.uC1; s.uniforms.uC2 = UN.uC2;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 luz; attribute vec2 club; attribute vec2 baila; uniform float uT; varying vec3 vLuz; varying vec2 vClub;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLuz = luz; vClub = club;\nif (baila.x > 0.) { float f = uT * 6.6 + baila.y; transformed.y += abs(sin(f)) * .045 * min(1., baila.x * 2.); transformed.x += sin(f) * .05 * baila.x; transformed.z += cos(f * .5 + baila.y) * .045 * baila.x; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uF; uniform vec3 uC1; uniform vec3 uC2; varying vec3 vLuz; varying vec2 vClub;')
      .replace(basico ? '#include <color_fragment>' : '#include <emissivemap_fragment>', basico ? '#include <color_fragment>\ndiffuseColor.rgb *= vLuz * uF + vClub.x * uC1 + vClub.y * uC2;' : '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vLuz * uF;');
  };
  m.customProgramCacheKey = () => 'kos' + (basico ? 'B' : 'S'); return m;
}
/* constructor de mallas en los ejes de la casa: reparte cada cara en cuadros de «paso» metros y les calcula la luz */
class Pieza {
  constructor(mat, zona, paso, t) { this.mat = mat; this.z = zona; this.paso = paso || .5; this.t = t || 1; this.amb = zona === 'I' ? [.012, .011, .016] : [.012, .012, .015]; this.p = []; this.n = []; this.u = []; this.c = []; this.l = []; this.k = []; this.b = []; this.i = []; this.bl = null; this.lz = null; }
  v(p, n, u, v, c) { const q = P(p[0], p[1]); this.p.push(q[0], ZP + p[2], -q[1]); this.n.push(DU[0] * n[0] + DV[0] * n[1], n[2], -(DU[1] * n[0] + DV[1] * n[1])); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); const L = this.lz || alumbra(this.z, p, n, this.amb); this.l.push(L[0], L[1], L[2]); this.k.push(L[3] || 0, L[4] || 0); if (this.bl) this.b.push(Math.max(.001, p[2] - this.bl[0]), this.bl[1]); else this.b.push(0, 0); return this.p.length / 3 - 1; }
  /* cara a-b-c-d (antihoraria vista de frente). o: t metros por vuelta, uv propias, h hacia dónde mira, p paso, ns normales */
  cara(a, b, c, d, col, o) {
    o = o || {}; let n = cruz(a, b, d); if (n[3] < 1e-7) n = cruz(a, c, d); if (o.h && n[0] * o.h[0] + n[1] * o.h[1] + n[2] * o.h[2] < 0) { [b, d] = [d, b]; n = [-n[0], -n[1], -n[2]]; if (o.ns) o.ns = [o.ns[0], o.ns[3], o.ns[2], o.ns[1]]; }
    const ps = o.p || this.paso, t = o.t || this.t, nx = Math.max(1, Math.ceil(Math.max(dis(a, b), dis(d, c)) / ps - .01)), ny = Math.max(1, Math.ceil(Math.max(dis(a, d), dis(b, c)) / ps - .01)), i0 = this.p.length / 3, pl = Math.abs(n[2]) > .7, gu = Math.abs(n[1]) >= Math.abs(n[0]);
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const s = i / nx, r = j / ny, q = [0, 1, 2].map(k => (a[k] * (1 - s) + b[k] * s) * (1 - r) + (d[k] * (1 - s) + c[k] * s) * r); let m = n; if (o.ns) m = norma([0, 1, 2].map(k => (o.ns[0][k] * (1 - s) + o.ns[1][k] * s) * (1 - r) + (o.ns[3][k] * (1 - s) + o.ns[2][k] * s) * r));
      if (o.uv) this.v(q, m, o.uv[0] + (o.uv[2] - o.uv[0]) * s, o.uv[1] + (o.uv[3] - o.uv[1]) * r, col); else this.v(q, m, pl ? q[0] / t : (gu ? q[0] : q[1]) / t, pl ? q[1] / t : q[2] / t, col); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const e = i0 + j * (nx + 1) + i; this.i.push(e, e + 1, e + nx + 2, e, e + nx + 2, e + nx + 1); }
  }
  /* caja en un marco F (centro y giro). o.sin: caras que se omiten (a arriba, b abajo, n s e o) */
  cajaF(F, x0, x1, y0, y1, z0, z1, col, o) { const q = (x, y, z) => { const r = F(x, y); return [r[0], r[1], z]; }, a0 = F(0, 0), a1 = F(1, 0), a2 = F(0, 1), rev = (a1[0] - a0[0]) * (a2[1] - a0[1]) - (a1[1] - a0[1]) * (a2[0] - a0[0]) < 0, no = (o && o.sin) || '', f = (l, a, b, c, d) => { if (!no.includes(l)) rev ? this.cara(a, d, c, b, col, o ? { t: o.t, p: o.p } : null) : this.cara(a, b, c, d, col, o ? { t: o.t, p: o.p } : null); };
    f('a', q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)); f('b', q(x0, y1, z0), q(x1, y1, z0), q(x1, y0, z0), q(x0, y0, z0)); f('s', q(x0, y0, z0), q(x1, y0, z0), q(x1, y0, z1), q(x0, y0, z1)); f('n', q(x1, y1, z0), q(x0, y1, z0), q(x0, y1, z1), q(x1, y1, z1)); f('e', q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1), q(x1, y0, z1)); f('o', q(x0, y1, z0), q(x0, y0, z0), q(x0, y0, z1), q(x0, y1, z1)); }
  caja(u0, u1, v0, v1, z0, z1, col, o) { this.cajaF(ID, u0, u1, v0, v1, z0, z1, col, o); }
  /* anillos elípticos apilados: L = [[x, y, z, ra, rb], …] con giro ang; redondea la sombra */
  anillos(L, ang, n, col, tapa) { const ca = Math.cos(ang || 0), sa = Math.sin(ang || 0), pt = (r, k) => { const a = k / n * 6.28319, x = Math.cos(a) * r[3], y = Math.sin(a) * r[4]; return [r[0] + ca * x - sa * y, r[1] + sa * x + ca * y, r[2]]; }, nr = (r, k, s) => { const a = k / n * 6.28319, x = Math.cos(a) * r[4], y = Math.sin(a) * r[3], l = Math.hypot(x, y) || 1; return norma([(ca * x - sa * y) / l, (sa * x + ca * y) / l, s]); };
    const pe = j => { const a = L[Math.max(0, j - 1)], b = L[Math.min(L.length - 1, j + 1)], dz = b[2] - a[2]; return Math.max(-3, Math.min(3, (a[3] - b[3]) / (Math.abs(dz) < .001 ? .001 : dz))); };
    let i0 = this.p.length / 3; for (let j = 0; j < L.length; j++) for (let k = 0; k <= n; k++) this.v(pt(L[j], k), nr(L[j], k, pe(j)), k / n, L[j][2], col);
    for (let j = 0; j < L.length - 1; j++) for (let k = 0; k < n; k++) { const e = i0 + j * (n + 1) + k; this.i.push(e, e + 1, e + n + 2, e, e + n + 2, e + n + 1); }
    if (tapa) for (const [r, s] of tapa === 2 ? [[L[L.length - 1], 1], [L[0], -1]] : [[L[L.length - 1], 1]]) { i0 = this.p.length / 3; this.v([r[0], r[1], r[2]], [0, 0, s], r[0] / this.t, r[1] / this.t, col); for (let k = 0; k <= n; k++) { const q = pt(r, k); this.v(q, [0, 0, s], q[0] / this.t, q[1] / this.t, col); } for (let k = 1; k <= n; k++) s > 0 ? this.i.push(i0, i0 + k, i0 + k + 1) : this.i.push(i0, i0 + k + 1, i0 + k); } }
  cil(u, v, r0, r1, z0, z1, n, col, tapa) { this.anillos([[u, v, z0, r0, r0], [u, v, z1, r1, r1]], 0, n, col, tapa === undefined ? 1 : tapa); }
  /* tubo entre dos puntos cualesquiera */
  tubo(a, b, r0, r1, n, col) { const d = norma([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), e = norma(Math.abs(d[2]) > .9 ? [d[2], 0, -d[0]] : [-d[1], d[0], 0]), f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], i0 = this.p.length / 3;
    for (const [q, r] of [[a, r0], [b, r1]]) for (let k = 0; k <= n; k++) { const t = k / n * 6.28319, c = Math.cos(t), s = Math.sin(t), m = [0, 1, 2].map(i => e[i] * c + f[i] * s); this.v([q[0] + m[0] * r, q[1] + m[1] * r, q[2] + m[2] * r], m, k / n, 0, col); }
    for (let k = 0; k < n; k++) { const e2 = i0 + k; this.i.push(e2, e2 + 1, e2 + n + 2, e2, e2 + n + 2, e2 + n + 1); } }
  barra(a, b, w, h, col, o) { const d = norma([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), e = Math.abs(d[2]) > .98 ? [1, 0, 0] : norma([-d[1], d[0], 0]), f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], q = (r, s, t) => [0, 1, 2].map(i => r[i] + e[i] * s * w / 2 + f[i] * t * h / 2), R = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) { const [s, t] = R[k], [s2, t2] = R[(k + 1) % 4], m = [0, 1, 2].map(i => e[i] * (s + s2) + f[i] * (t + t2)); this.cara(q(a, s, t), q(b, s, t), q(b, s2, t2), q(a, s2, t2), col, { ...(o || {}), h: m }); }
    this.cara(q(a, -1, -1), q(a, 1, -1), q(a, 1, 1), q(a, -1, 1), col, { h: d.map(x => -x) }); this.cara(q(b, -1, -1), q(b, 1, -1), q(b, 1, 1), q(b, -1, 1), col, { h: d }); }
  /* polígono plano a la cota z, partido en triángulos menudos; s: 1 mira arriba, −1 abajo */
  losa(Q, z, col, s, paso) { const V = Q.map(q => new THREE.Vector2(q[0], q[1])), n = [0, 0, s], idx = new Map(), ps = paso || this.paso, id = q => { const k = q[0].toFixed(3) + ',' + q[1].toFixed(3); let i = idx.get(k); if (i === undefined) idx.set(k, i = this.v([q[0], q[1], z], n, q[0] / this.t, q[1] / this.t, col)); return i; };
    const sub = (a, b, c, k) => { const L = [dis2(a, b), dis2(b, c), dis2(c, a)], m = Math.max(...L); if (m > ps * 1.5 && k < 14) { const j = L.indexOf(m), T = [a, b, c], p = T[j], q = T[(j + 1) % 3], r = T[(j + 2) % 3], h = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; sub(p, h, r, k + 1); sub(h, q, r, k + 1); return; } const ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (ar * s > 0) this.i.push(id(a), id(b), id(c)); else this.i.push(id(a), id(c), id(b)); };
    for (const f of THREE.ShapeUtils.triangulateShape(V, [])) sub(Q[f[0]], Q[f[1]], Q[f[2]], 0); }
  malla(cast) { if (!this.i.length) return null; const g = new THREE.BufferGeometry(), A = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); A('position', this.p, 3); A('normal', this.n, 3); A('uv', this.u, 2); A('color', this.c, 3); A('luz', this.l, 3); A('club', this.k, 2); A('baila', this.b, 2); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, this.mat); m.castShadow = !!cast; m.receiveShadow = this.z === 'T'; m.matrixAutoUpdate = false; m.userData.keep = 1; return m; }
}
const ID = (x, y) => [x, y], marco = (u, v, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y) => [u + c * x - s * y, v + s * x + c * y]; };
const dis = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), dis2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), norma = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cruz = (a, b, d) => { const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n); return [n[0] / (l || 1), n[1] / (l || 1), n[2] / (l || 1), l]; };

/* ───────── con qué se tropieza ─────────
   Lo que se dibuja es demasiado menudo para las colisiones de a pie (libre/colision.js admite 9.000 triángulos a la mano): va una malla aparte,
   que no se dibuja, con pisos, muros y muebles en cajas. T: triángulos sueltos en los ejes de la casa. */
const CHO = [];
const cuadro = (a, b, c, d) => CHO.push(a, b, c, a, c, d);
function tope(u0, u1, v0, v1, z0, z1, F) { const q = (x, y, z) => { const r = F ? F(x, y) : [x, y]; return [r[0], r[1], z]; }, A = q(u0, v0, z0), B = q(u1, v0, z0), C = q(u1, v1, z0), D = q(u0, v1, z0), a = q(u0, v0, z1), b = q(u1, v0, z1), c = q(u1, v1, z1), d = q(u0, v1, z1); cuadro(a, b, c, d); cuadro(A, B, b, a); cuadro(B, C, c, b); cuadro(C, D, d, c); cuadro(D, A, a, d); }
const bulto = (u, v, r, z, h) => tope(u - r, u + r, v - r, v + r, z, z + h);
/* lo fijo: pisos, peldaños, muros, antepecho, techos y vecinos */
function estorbos(PISO, fr, g0, hu, zt, casas) {
  for (const f of THREE.ShapeUtils.triangulateShape(PISO.map(q => new THREE.Vector2(q[0], q[1])), [])) CHO.push(...f.map(i => [PISO[i][0], PISO[i][1], 0]));
  const R = (a, b, c, d, z) => cuadro([a, c, z], [b, c, z], [b, d, z], [a, d, z]), L3 = (x, d, z) => { const q = pf(x, d); return [q[0], q[1], z]; }, W1 = (x, y) => pf(x, y), W2 = (x, y) => pf(-x, y);
  R(1.85, 15.4, 9.7, 19.7, 0); R(5.2, 15.4, 6.4, 9.75, 0); R(1.85, 5.25, 6.35, 9.75, 0); R(-1.7, 15.5, -.26, 20, HC); R(1.9, 15.5, 6.4, 19.8, HB);
  const n = 4; for (let j = 0; j < 5; j++) for (let k = 0; k < n; k++) { const a = -1.37 + 2.74 * k / n, b = -1.37 + 2.74 * (k + 1) / n, za = g0 + j * hu, zb = za + hu; if (j < 4) cuadro(L3(a, fr(j, a), zb), L3(b, fr(j, b), zb), L3(b, fr(j + 1, b) + .02, zb), L3(a, fr(j + 1, a) + .02, zb)); cuadro(L3(a, fr(j, a), za - .1), L3(b, fr(j, b), za - .1), L3(b, fr(j, b), zb), L3(a, fr(j, a), zb)); }
  for (const F of [W1, W2]) { tope(1.37, 1.65, -.17, .26, -1.4, 4.2, F); tope(1.37, 1.6, .2, 2.05, -1.4, .92, F); } tope(-1.65, 1.65, -.14, .24, 2.75, 4.2, W1);
  tope(0, 15.4, -.05, .2, -1.6, .95); tope(-1.48, -1.23, 2.4, 19.9, -1.6, .95); tope(15.35, 15.6, -.2, 6.4, -1.6, 3.42);
  tope(5.2, 15.6, 6.38, 6.6, 0, 3.4); tope(1.86, 2.12, 9.7, 12.2, 0, 3.4); tope(1.86, 2.12, 13.8, 19.9, 0, 3.4); tope(1.86, 2.12, 12.2, 13.8, 2.32, 3.4); tope(-1.5, 15.6, 19.7, 19.95, -1.6, 3.4); tope(15.4, 15.6, 6.4, 19.9, -1.6, 3.4); tope(5.2, 5.4, 6.4, 9.8, 0, 3.4); tope(1.9, 6.2, 9.58, 9.8, 0, 3.4); tope(14.6, 15.4, 9.6, 9.8, 0, 3);
  { const a0 = 1.45, a1 = 16.05, b0 = 5.95, b1 = 20, z = 3.46, h = Math.min(a1 - a0, b1 - b0) / 2, vm = (b0 + b1) / 2, r0 = [a0 + h, vm, zt], r1 = [a1 - h, vm, zt]; cuadro([a0, b0, z], [a1, b0, z], r1, r0); cuadro([a1, b1, z], [a0, b1, z], r0, r1); CHO.push([a0, b1, z], [a0, b0, z], r0, [a1, b0, z], [a1, b1, z], r1); }
  /* terraza: barra, columna, tarima, mesa curva, barra alta y mesones */
  tope(2, 4.55, 6.45, 7.02, 0, 1.1); tope(2, 2.5, 7, 8.7, 0, 1.1); tope(2.7, 5.1, 9.2, 9.7, 0, 2.3); tope(3, 3.6, 3.5, 4.6, 0, HC); for (let j = 0; j < 3; j++) { const e = .3 * (2 - j); tope(5.6 - e, 11.2 + e, 3.9 - e, 6.4, j * .14, (j + 1) * .14); }
  for (let k = 0; k < 6; k++) { const a = Math.PI * (.55 + 1.2 * k / 6), b = Math.PI * (.55 + 1.2 * (k + 1) / 6), q = (w, r, z) => [4.9 + Math.cos(w) * r, 3.7 + Math.sin(w) * r, z]; for (const r of [.6, .96]) cuadro(q(a, r, 0), q(b, r, 0), q(b, r, 1.02), q(a, r, 1.02)); cuadro(q(a, .56, 1.02), q(b, .56, 1.02), q(b, 1, 1.02), q(a, 1, 1.02)); }
  tope(-1.23, -.8, 3.4, 8.6, 0, 1.05); for (const [a, b] of [[9.7, 11.7], [14.6, 17.8]]) tope(-.48, .24, a, b, 0, .75); for (const v of [12.05, 13.95]) tope(-.05, .75, v - .05, v + .05, 0, .92);
  for (const v of [12.2, 13.8]) tope(2.14, 2.92, v + (v < 13 ? -.03 : -.06), v + (v < 13 ? .06 : .03), 0, 2.3);
  /* salón: cabina, parlantes, barra, reservados, postes */
  tope(6.3, 11.1, 17.7, 19.7, 0, .34); tope(7.2, 10.2, 17.7, 18.4, .34, 1.5); for (const u of [5.65, 11.75]) tope(u - .36, u + .36, 18.3, 18.95, 0, 2.08); tope(8.4, 14.4, 6.6, 6.95, 0, 2.1); tope(8.74, 14.26, 7.7, 8.32, 0, 1.09); for (const [u, v] of [[8.6, 9.7], [12.2, 9.7], [5.2, 14.2], [12.9, 14.2]]) bulto(u, v, .1, 0, HB);
  for (const [a, b] of [[10.2, 11.5], [13.4, 15], [16, 17.6]]) { tope(14.9, 15.4, a, b, 0, .9); for (const v of [a, b]) tope(13.3, 15.4, v - .03, v + .03, 0, 1.06); bulto(14.35, (a + b) / 2, .28, 0, 1.06); } for (const v of [15.2, 17.2]) { tope(2.1, 2.62, v - .7, v + .7, 0, .9); bulto(3.2, v, .28, 0, 1.06); } bulto(6.9, 8.4, .28, 0, 1.06);
  for (const c of casas) tope(...c);
}

/* ───────── las letras del aviso, en unidades de su altura ───────── */
function letras() {
  const arco = (cx, cy, rx, ry, a0, a1, n) => { const L = []; for (let k = 0; k <= n; k++) { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; L.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return L; };
  const K = [[[0, 0], [.2, 0], [.2, 1], [0, 1]], [[.34, .43], [.74, 0], [1.02, 0], [1.02, .1], [.62, .5], [1.02, .9], [1.02, 1], [.74, 1], [.34, .57]], [[.84, .4], [1.17, .4], [1.17, .6], [.84, .6]]];
  const O = [[-43, 118], [137, 298]].map(([a, b]) => arco(1.8, .5, .52, .5, a, b, 18).concat(arco(1.8, .5, .3, .285, b, a, 18)));
  const eje = arco(2.86, .715, .27, .185, 175, -38, 16).concat(arco(2.86, .285, .33, .185, 142, 372, 18)), S = [], S2 = [];
  eje.forEach((p, k) => { const a = eje[Math.max(0, k - 1)], b = eje[Math.min(eje.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * .1, (b[0] - a[0]) / l * .1]; S.push([p[0] + n[0], p[1] + n[1]]); S2.unshift([p[0] - n[0], p[1] - n[1]]); });
  return { K, O, S: [S.concat(S2)], ancho: 3.3 };
}
/* cuerpo de las letras: pt(x, y, e) lleva la letra a su sitio (e hacia el que mira) */
function cuerpo(L, pt, e, mat, extra) { const p = [], ix = []; for (const Q of L) { const o = p.length / 3, n = Q.length, V = Q.map(q => new THREE.Vector2(q[0], q[1])), ccw = THREE.ShapeUtils.area(V) > 0; for (const h of [e, 0]) for (const q of Q) p.push(...pt(q[0], q[1], h)); for (const f of THREE.ShapeUtils.triangulateShape(V, [])) ix.push(o + f[0], o + f[1], o + f[2]); for (let k = 0; k < n; k++) { const a = o + k, b = o + (k + 1) % n; ccw ? ix.push(a, a + n, b + n, a, b + n, b) : ix.push(a, b + n, a + n, a, b, b + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const gg = g.toNonIndexed(); gg.computeVertexNormals(); const m = new THREE.Mesh(gg, mat); m.userData.keep = 1; m.userData.sinChoque = true; m.matrixAutoUpdate = false; extra.push(m); return m; }

/* ───────── gente ───────── */
const PIEL = ['#c58d69', '#a56c49', '#deb08c', '#7a5036', '#b97f5a'].map(vis), PELO = ['#15100e', '#2a1d16', '#4a3022', '#0f0d0d', '#8a6236'].map(vis), ROPA = ['#101114', '#e9e7e0', '#b3262c', '#17181b', '#2d4f86', '#d9a62e', '#5c2f7d', '#e6e4de', '#d94f8a', '#1f3b34', '#8f9298', '#222a3a'].map(vis), TELA = ['#1d2433', '#15161a', '#3d4d66', '#2a2623', '#64605a'].map(vis), ZAP = vis('#e4e4e0'), ZAN = vis('#111113');
/* pose: 'pie', 'baila' (se mueve), 'sienta' (z es el piso; el asiento queda a as) */
function persona(B, u, v, z, ang, k, pose, as) {
  const ca = Math.cos(ang), sa = Math.sin(ang), h = .93 + (k * 7 % 6) * .022, q = (f, s, y) => [u + ca * f - sa * s, v + sa * f + ca * s, z + y], mu = k % 2 === 1, pi = PIEL[k * 3 % 5], pe = PELO[k * 7 % 5], ro = ROPA[k * 5 % 12], pa = mu && k % 3 === 0 ? pi : TELA[k % 5], si = pose === 'sienta', dy = si ? (as || .46) - .82 * h : 0, y = a => a * h + dy, g = ang + Math.PI / 2;
  B.bl = pose === 'baila' ? [z, k * 1.7] : null; bulto(u, v, .17, z, si ? 1.35 : 1.7);
  for (const s of [-1, 1]) { const cad = q(0, s * .085, y(.86)); let rod, tob; if (si) { rod = q(.42, s * .1, y(.84)); tob = q(.44 - .1 * (k % 2), s * .1, .07); } else { const p = pose === 'baila' ? .05 : 0; rod = q(.05 + p * s, s * .1, y(.47)); tob = q(p * s * 1.6, s * .11, .07); }
    B.tubo(cad, rod, .083, .056, 7, pa); B.tubo(rod, tob, .056, .038, 7, pa); const f = marco(tob[0], tob[1], ang); B.cajaF(f, -.07, .17, -.043, .043, z, z + .09, k % 3 ? ZAP : ZAN, { sin: 'b' }); }
  const w = mu ? .84 : 1, T = (a, ra, rb, f) => { const e = q(f || 0, 0, 0); return [e[0], e[1], z + y(a), ra, rb]; };
  if (mu && k % 3 === 0 && !si) B.anillos([T(.62, .2, .16), T(.88, .165, .13)], g, 10, ro);
  B.anillos([T(.82, .145 * (mu ? 1.05 : 1), .1), T(.92, .15, .11), T(1.05, .135 * w, .095), T(1.24, .175 * w, .115), T(1.38, .185 * w, .1), T(1.45, .1, .07), T(1.47, .055, .055)], g, 10, ro, 1);
  B.anillos([T(1.44, .052, .055), T(1.55, .05, .055, .01)], g, 8, pi);
  B.anillos([T(1.5, .04, .05, .02), T(1.54, .066, .08, .018), T(1.61, .077, .098, .012), T(1.68, .078, .1, .005), T(1.73, .06, .075), T(1.755, .02, .03)], g, 10, pi, 1);
  B.anillos(mu ? [T(1.36, .07, .04, -.09), T(1.5, .09, .06, -.065), T(1.62, .09, .092, -.03), T(1.7, .09, .108, -.012), T(1.76, .066, .082, -.008), T(1.785, .02, .03)] : [T(1.6, .08, .07, -.04), T(1.67, .085, .1, -.018), T(1.73, .078, .1, -.004), T(1.775, .045, .06)], g, 10, !mu && k % 5 === 0 ? ZAP : pe, 1);
  if (!mu && k % 5 === 0) { const e = q(.13, 0, 0); B.anillos([[e[0], e[1], z + y(1.7), .075, .07], [e[0], e[1], z + y(1.715), .07, .065]], g, 8, ZAP, 2); }
  { const e = (s, y0, w0, h0, f, c) => B.cara(q(f, s + w0, y(y0)), q(f, s - w0, y(y0)), q(f, s - w0, y(y0 + h0)), q(f, s + w0, y(y0 + h0)), c, { h: [ca, sa, 0], p: 9 }); for (const s of [-1, 1]) { e(s * .036, 1.652, .017, .013, .109, ZAN); e(s * .037, 1.683, .021, .007, .106, pe); } e(0, 1.572, .024, .009, .105, vis('#8a3f38')); B.anillos([[...q(.105, 0, y(1.6)).slice(0, 2), z + y(1.6), .014, .02], [...q(.105, 0, 0).slice(0, 2), z + y(1.65), .006, .008]], g, 5, pi); }
  for (const s of [-1, 1]) { const ho = q(0, s * .185 * w, y(1.38)); let co, ma; const m = (k + (s > 0 ? 1 : 0)) % 3;
    if (pose === 'baila' && m !== 2) { co = q(.12, s * .27, y(1.5 + .1 * m)); ma = q(.2 + .06 * m, s * (.2 - .05 * m), y(1.86 + .09 * m)); } else if (si) { co = q(.12, s * .25, y(1.13)); ma = q(.36, s * .12, y(1.08 + .1 * m)); } else if (pose === 'dj') { co = q(.1, s * .27, y(1.14)); ma = q(.36, s * .2, y(1.12)); } else if (m === 0) { co = q(.04, s * .25, y(1.12)); ma = q(.27, s * .13, y(1.2)); } else { co = q(-.02, s * .24, y(1.12)); ma = q(.05, s * .23, y(.86)); }
    B.tubo(ho, co, .05, .04, 6, mu ? pi : ro); B.tubo(co, ma, .037, .028, 6, pi); B.anillos([[ma[0], ma[1], ma[2] - .05, .015, .015], [ma[0], ma[1], ma[2], .035, .035], [ma[0], ma[1], ma[2] + .05, .012, .012]], 0, 6, pi, 1); }
  B.bl = null;
}

/* ───────── texturas y calcas ───────── */
function texturas() {
  const R = rnd(4127), T = {};
  T.gen = rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 1500, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.35)'], 3); }));
  T.conc = rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#d6d4cd'; c.fillRect(0, 0, w, h); for (let k = 0; k < 46; k++) { const x = R() * w, y = R() * h, r = 20 + R() * 90, g = c.createRadialGradient(x, y, 1, x, y, r), a = R() < .6; g.addColorStop(0, a ? 'rgba(70,66,58,.16)' : 'rgba(255,255,250,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } ruido(R, c, w, h, 9000, ['rgba(40,38,34,.12)', 'rgba(255,255,250,.2)'], 3); c.fillStyle = 'rgba(30,28,25,.6)'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); c.strokeStyle = 'rgba(40,36,32,.35)'; c.lineWidth = 1; for (let k = 0; k < 4; k++) { c.beginPath(); let x = R() * w, y = R() * h; c.moveTo(x, y); for (let j = 0; j < 9; j++) c.lineTo(x += (R() - .4) * 40, y += (R() - .4) * 40); c.stroke(); } }));
  T.mad = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#efe6d8'; c.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) { c.fillStyle = `rgba(${60 + R() * 40},30,10,${.05 + R() * .18})`; c.fillRect(0, k * 64, w, 64); for (let j = 0; j < 26; j++) { c.fillStyle = `rgba(70,36,14,${.05 + R() * .16})`; c.fillRect(0, k * 64 + R() * 64, w, 1 + R() * 2); } c.fillStyle = 'rgba(30,14,6,.7)'; c.fillRect(0, k * 64, w, 2); } }));
  T.malla = rep(tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 7; for (const d of [-64, 0, 64]) { c.beginPath(); c.moveTo(d, 0); c.lineTo(d + 64, 64); c.moveTo(d + 64, 0); c.lineTo(d, 64); c.stroke(); } }));
  T.persiana = rep(tex(32, 128, (c, w, h) => { for (let y = 0; y < h; y += 16) { const g = c.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, '#8a8a8a'); g.addColorStop(.3, '#ffffff'); g.addColorStop(1, '#b4b4b4'); c.fillStyle = g; c.fillRect(0, y, w, 16); } }));
  return T;
}
function calcas() {
  const A = new Lienzo(2048, 1024), R = rnd(913), N = '#111214', fuente = (c, px, txt, x, y, col, est, al) => { c.fillStyle = col; c.font = `${est} ${px}px ${PALO}`; c.textAlign = al || 'left'; c.textBaseline = 'alphabetic'; c.fillText(txt, x, y); };
  /* pendón del café bar */
  A.add('pendon', 1.3, 1.05, 300, Q => { const { c, X, Y, sx } = Q; Q.r(0, 0, 1.3, 1.05, '#0f1012'); Q.r(1.255, 0, .045, 1.05, '#e9e9e6'); fuente(c, .19 * sx, 'CAFÉ BAR', X(.62), Y(.8), '#f4f1ea', '800', 'center'); fuente(c, .105 * sx, '12PM A 12AM', X(.62), Y(.63), '#f0a63a', '700', 'center'); const col = ['#c8452e', '#e8a02c', '#7d3a1e', '#d9d2c4', '#5f8f3a'];
    for (let k = 0; k < 5; k++) { const x = .08 + k * .232; Q.r(x, .1, .2, .42, '#25211e'); const cx = X(x + .1), y0 = Y(.17); c.fillStyle = col[k]; c.beginPath(); c.moveTo(cx - .06 * sx, y0 - .26 * sx); c.lineTo(cx + .06 * sx, y0 - .26 * sx); c.lineTo(cx + .042 * sx, y0); c.lineTo(cx - .042 * sx, y0); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(cx - .06 * sx, y0 - .29 * sx, .12 * sx, .035 * sx); } { const { e } = Q; e.drawImage(A.cv, -A.x, -A.y); e.fillStyle = 'rgba(0,0,0,.5)'; e.fillRect(0, 0, X(1.3), Y(0)); } });
  /* «By HOLLY», con la copa en la Y: tubo de luz sobre el tablero negro */
  A.add('holly', 1.12, .3, 420, Q => { const { c, e, X, Y, sx } = Q; for (const [k, b] of [[c, 0], [e, 1]]) { k.fillStyle = b ? '#07080a' : '#101113'; k.fillRect(0, 0, Q.X(1.12), Q.Y(0)); k.shadowColor = b ? '#fff' : 'transparent'; k.shadowBlur = b ? 14 : 0; fuente(k, .15 * sx, 'By', X(.02), Y(.09), '#f7f7f4', '600'); k.strokeStyle = '#f7f7f4'; k.lineWidth = .017 * sx; k.lineCap = 'round'; const L = (...p) => { k.beginPath(); p.forEach((q, i) => i ? k.lineTo(X(q[0]), Y(q[1])) : k.moveTo(X(q[0]), Y(q[1]))); k.stroke(); };
      L([.27, .07], [.27, .24]); L([.39, .07], [.39, .24]); L([.27, .155], [.39, .155]); k.beginPath(); k.arc(X(.54), Y(.155), .085 * sx, 0, 6.3); k.stroke(); L([.67, .24], [.67, .07], [.76, .07]); L([.8, .24], [.8, .07], [.89, .07]); L([.93, .22], [1.0, .14], [1.07, .22], [.93, .22]); L([1, .14], [1, .06]); L([.95, .055], [1.05, .055]); L([1.04, .26], [.99, .17]); k.shadowBlur = 0; } });
  /* lo que se proyecta en el muro blanco y el televisor: manchas de concierto */
  const escena = (Q, h0) => { const { c, e, sx, sy, Wm, Hm } = Q, w = Wm * sx, h = Hm * sy; for (const k of [c, e]) { const g = k.createLinearGradient(0, 0, w, h); g.addColorStop(0, h0[0]); g.addColorStop(.5, h0[1]); g.addColorStop(1, h0[2]); k.fillStyle = g; k.fillRect(0, 0, w, h); } const r = rnd(77 + h0[0].charCodeAt(2)); for (let j = 0; j < 7; j++) { const x = r() * w, a = r() * .5 - .25; for (const k of [c, e]) { k.fillStyle = 'rgba(255,240,220,.16)'; k.beginPath(); k.moveTo(x, 0); k.lineTo(x + w * (a + .1), h); k.lineTo(x + w * (a - .06), h); k.fill(); } } for (let j = 0; j < 30; j++) { const x = r() * w, s = h * (.08 + r() * .05), y = h * (.82 + r() * .14); for (const k of [c, e]) { k.fillStyle = 'rgba(6,4,10,.92)'; k.beginPath(); k.arc(x, y, s, 0, 6.3); k.fill(); k.fillRect(x - s * 1.4, y + s * .8, s * 2.8, h); if (j % 3 === 0) k.fillRect(x + s, y - s * 2.6, s * .4, s * 3); } } };
  A.add('proy', 2.9, 1.65, 130, Q => escena(Q, ['#8c5a1e', '#d9b26a', '#3a5a3c'])); A.add('tele', 1.2, .68, 220, Q => { escena(Q, ['#2350c8', '#6fa8ff', '#1a2470']); });
  /* medallón de la M con su greca */
  A.add('eme', 1.4, 1.4, 170, Q => { const { c, X, Y, sx } = Q, cx = X(.7), cy = Y(.7); c.clearRect(0, 0, X(1.4), Y(0)); const D = (r, col) => { c.fillStyle = col; c.beginPath(); c.arc(cx, cy, r * sx, 0, 6.3); c.fill(); }; D(.69, '#0c0c0e'); c.strokeStyle = '#efece4'; c.lineWidth = .018 * sx; for (let k = 0; k < 28; k++) { c.save(); c.translate(cx, cy); c.rotate(k / 28 * 6.2832); const r0 = .545 * sx, w = .062 * sx, a = .085 * sx; c.beginPath(); c.moveTo(-w, -r0); c.lineTo(-w, -r0 - a); c.lineTo(w * .7, -r0 - a); c.lineTo(w * .7, -r0 - a * .3); c.lineTo(-w * .3, -r0 - a * .3); c.lineTo(-w * .3, -r0 - a * .62); c.stroke(); c.restore(); } D(.5, '#efece4'); c.fillStyle = '#0c0c0e'; c.font = `700 ${.72 * sx}px Georgia, "Times New Roman", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', cx, cy + .03 * sx); });
  /* puerta del mural azul, ventanas de los vecinos, tabla de zona azul */
  A.add('mural', 1, 2.1, 160, Q => { Q.r(0, 0, 1, 2.1, '#2c5f94'); const { c, sx, X, Y } = Q; for (let k = 0; k < 40; k++) { c.strokeStyle = ['#7fc0dc', '#f2d36a', '#1c3f6c', '#e58a5a', '#bfe3ee'][k % 5]; c.lineWidth = (.012 + R() * .03) * sx; c.beginPath(); c.arc(X(R()), Y(R() * 2.1), (.05 + R() * .28) * sx, R() * 6, R() * 6 + 2.4); c.stroke(); } Q.r(.88, .98, .05, .08, '#d8d8d4'); });
  for (const [k, lz] of [['va', '#ffdca8'], ['vb', 0]]) A.add(k, 1.4, 1.3, 130, Q => { Q.r(0, 0, 1.4, 1.3, '#f1efe8'); for (const x of [.07, .73]) { Q.grad(x, .08, .6, 1.14, '#2b3840', '#5b6d74'); Q.r(x, .08, .22, 1.14, 'rgba(226,220,206,.85)'); if (lz) Q.luz(x, .08, .6, 1.14, lz); } });
  A.add('puerta', 1, 2.15, 130, Q => { Q.r(0, 0, 1, 2.15, '#efeee8'); Q.r(.07, 0, .86, 2.08, '#5a3a26'); for (const y of [.15, 1.1]) Q.r(.18, y, .64, .8, 'rgba(0,0,0,.22)'); Q.r(.8, 1, .05, .08, '#c9b27a'); });
  A.add('azul', .5, .7, 260, Q => { const { c, X, Y, sx } = Q; Q.r(0, 0, .5, .7, '#f3f3ef'); Q.r(.025, .025, .45, .65, '#1c4fa3'); fuente(c, .34 * sx, 'P', X(.25), Y(.32), '#fff', '800', 'center'); fuente(c, .075 * sx, 'ZONA AZUL', X(.25), Y(.16), '#fff', '700', 'center'); });
  A.add('horas', .62, .42, 260, Q => { const { c, X, Y, sx } = Q; Q.r(0, 0, .62, .42, '#17181a'); fuente(c, .085 * sx, 'K-OS', X(.31), Y(.29), '#f4f1ea', '800', 'center'); fuente(c, .045 * sx, 'SOLO MAYORES DE 18', X(.31), Y(.19), '#f0a63a', '700', 'center'); fuente(c, .038 * sx, 'PROHIBIDO FUMAR', X(.31), Y(.09), '#cfcfca', '600', 'center'); });
  return A;
}

/* ───────── la obra ───────── */
const NEG = vis('#17181a'), NEG2 = vis('#222427'), ANT = vis('#2e3135'), CONC = vis('#8f8b82'), PANEL = vis('#c4c2ba'), BLA = vis('#e9e7e0'), MAD = vis('#a9713d'), MADO = vis('#573f2b'), GRI = vis('#a3a5a6'), ACE = vis('#9ea2a6'), BEI = vis('#b7a98c'), VINO = vis('#4a2220'), CREMA = vis('#ded6c3');
const VER = ['#2f5a2a', '#3f7034', '#4f8038', '#274c26'].map(vis), BOT = ['#c98a2e', '#7a3a16', '#2f6a3a', '#d9d4c0', '#8a1f22', '#e0b45a', '#3a5f8a', '#b9c9c4'].map(vis);

export function buildKos() {
  if (!KOS.listo) return null;
  const O = new Obra('discoteca-k-os'), T = texturas(), A = calcas(), R = rnd(20261), DS = THREE.DoubleSide, std = (map, o) => conLuz(new THREE.MeshStandardMaterial(Object.assign({ map, vertexColors: true, roughness: .86, metalness: 0 }, o || {}))), bas = (map, o) => conLuz(new THREE.MeshBasicMaterial(Object.assign({ map, vertexColors: true }, o || {})), true);
  const noche = (m, n) => { m.userData.night = n; (TRK.nightMats = TRK.nightMats || []).push(m); return m; };
  TRK.nightMats = (TRK.nightMats || []).concat([{ userData: { night: 1 }, set emissiveIntensity(v) { UN.uF.value = v; } }]);
  const mSol = std(T.gen), mPla = std(T.gen, { side: DS }), mCon = std(T.conc, { roughness: .93 }), mMad = std(T.mad, { roughness: .55 }), mPer = std(T.persiana, { roughness: .6 }), mMalT = std(T.malla, { side: DS, alphaTest: .5, roughness: .5 }), iSol = bas(T.gen, { side: DS }), iCon = bas(T.conc), iMal = bas(T.malla, { side: DS, alphaTest: .5 });
  const mNeon = noche(new THREE.MeshStandardMaterial({ color: 0xe9dfd6, emissive: 0xff3a08, emissiveIntensity: 0, roughness: .5 }), 1.15), mLet = noche(new THREE.MeshStandardMaterial({ color: 0xf4f4f1, emissive: 0xf4f8ff, emissiveIntensity: 0, roughness: .45 }), 1.7), mAmb = noche(new THREE.MeshStandardMaterial({ color: 0xf0d9a8, emissive: 0xff8a10, emissiveIntensity: 0, roughness: .5 }), 1.5), mBar = noche(new THREE.MeshStandardMaterial({ color: 0xf6f4ee, emissive: 0xfff0d6, emissiveIntensity: 0, roughness: .5 }), 2);
  const mLed1 = new THREE.MeshBasicMaterial({ color: 0x8a7cff }), mLed2 = new THREE.MeshBasicMaterial({ color: 0xff3fae }), mLedN = new THREE.MeshBasicMaterial({ color: 0xff5a1e }), mPan = new THREE.MeshBasicMaterial({ color: 0x8a7cff, side: DS }), mLetI = new THREE.MeshBasicMaterial({ color: 0xffffff }), mDec = noche(A.mat(1.15), 1.15), mDecI = new THREE.MeshBasicMaterial({ map: mDec.map, color: 0x9a96a8, alphaTest: .5, side: DS });
  /* piezas: t* terraza, i* salón */
  const t = new Pieza(mSol, 'T', .55, 1), tp = new Pieza(mPla, 'T', 9, 1), tf = new Pieza(mSol, 'T', .14, 1), tc = new Pieza(mCon, 'T', .42, 2.4), tm = new Pieza(mMad, 'T', .6, .8), tr = new Pieza(mPer, 'T', .7, 1), tg = new Pieza(mMalT, 'T', .7, .09), tn = new Pieza(mSol, 'T', 9, 1), s = new Pieza(iSol, 'I', .42, 1), sc = new Pieza(iCon, 'I', .36, 2.4), sg = new Pieza(iMal, 'I', .5, .07), sp = new Pieza(iSol, 'I', 9, 1), sb = new Pieza(iSol, 'I', 9, 1);
  const TOD = [[t, 1], [tp, 1], [tf, 1], [tc, 0], [tm, 1], [tr, 0], [tg, 0], [tn, 1], [s, 0], [sc, 0], [sg, 0], [sp, 0], [sb, 0]], pie = (u, v) => gz(...P(u, v)) - ZP, g0 = Math.min(-.6, pie(...pf(0, -.2)) + .02);
  const p3 = (q, z) => { const r = P(q[0], q[1]); return [r[0], r[1], ZP + z]; }, W3 = (u, v, z) => { const r = P(u, v); return [r[0], ZP + z, -r[1]]; };
  const luzT = (u, v, z, c, r, i) => LUC.T.push({ p: [u, v, z], c, r, i: (i || 1) * 3.2 }), luzI = (u, v, z, c, r, i) => LUC.I.push(typeof c === 'number' ? { p: [u, v, z], club: c, r, i: i * 2.1 } : { p: [u, v, z], c, r, i });
  /* tira de luz (recta) y calca de pie: mira hacia n */
  const tira = (mat, a, b, w, h) => { const B = O.buf(mat, false), d = norma([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), e = Math.abs(d[2]) > .98 ? [1, 0, 0] : norma([-d[1], d[0], 0]), f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], q = (r, x, y) => { const z = [0, 1, 2].map(i => r[i] + e[i] * x * w / 2 + f[i] * y * (h || w) / 2); return p3(z, z[2]); }, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let k = 0; k < 4; k++) { const x = C[k], y = C[(k + 1) % 4]; B.quad(q(b, ...x), q(b, ...y), q(a, ...y), q(a, ...x)); } B.quad(q(a, 1, -1), q(a, -1, -1), q(a, -1, 1), q(a, 1, 1)); B.quad(q(b, -1, -1), q(b, 1, -1), q(b, 1, 1), q(b, -1, 1)); };
  const calca = (mat, k, c, n, w, h, z, inc) => { const e = [-n[1], n[0]], a = [c[0] - e[0] * w / 2, c[1] - e[1] * w / 2], b = [c[0] + e[0] * w / 2, c[1] + e[1] * w / 2], o = inc || 0, m = q => [q[0] + n[0] * o, q[1] + n[1] * o]; O.buf(mat, false, 1).quad(p3(a, z), p3(b, z), p3(m(b), z + h), p3(m(a), z + h), A.uv(k)); };

  /* ── luces ── */
  const BL = [1, .9, .74], ANA = [1, .3, .1], AMB = [1, .56, .16];
  for (const q of [[3.4, 1.4], [7.6, 3.2], [11.4, 1.6], [14.2, 4.2]]) luzT(q[0], q[1], 3, BL, 2.6, .62);
  for (const v of [6, 9.6, 13.2, 16.6]) luzT(.2, v, 3, BL, 2.4, .5); luzT(.3, 19.2, 1.9, [1, .62, .3], 1.9, .5);
  for (const q of [[-.45, -.45], [.45, -.45], [-.45, .45], [.45, .45]]) luzT(3.3 + q[0], 4.3 + q[1], 1.3, AMB, 1.5, .55);
  luzT(3.4, 7.8, 2.5, [1, .72, .4], 2.2, 1); luzT(3.4, 9.1, 1.6, [1, .66, .3], 1, .9); luzT(8.2, 5.5, 1.9, [.95, .8, .5], 2.1, .75); luzT(13.4, 6, 2.2, [.35, .5, 1], 1.6, .8);
  for (const x of [-1.05, -.5, 0, .5, 1.05]) { const q = pf(x, -.34); luzT(q[0], q[1], 3.55, [.86, .93, 1], .62, .8); }
  for (const x of [-1.6, 1.6]) for (const z of [-.3, .9, 2.1, 3.3]) { const q = pf(x, -.22); luzT(q[0], q[1], z, ANA, .8, .5); } for (const x of [-.8, 0, .8]) { const q = pf(x, -.25); luzT(q[0], q[1], 4.3, ANA, .8, .4); }
  for (const x of [-1.2, 1.2]) { const q = pf(x, 1); luzT(q[0], q[1], .12, [1, .82, .5], .75, .9); }
  for (const u of [3.6, 6.8, 10, 13.2]) for (const v of [11, 13.6, 16.2]) luzI(u, v, 2.55, ((u * 10 + v * 10) | 0) % 2 ? 1 : 2, 2, .5);
  for (const u of [7, 11, 14]) luzI(u, 8.2, 2.5, u === 11 ? 1 : 2, 1.8, .45); luzI(8.7, 16.9, 2.2, 1, 1.7, 1.1); luzI(6.6, 17.2, 2.3, 1, 1.3, .7); luzI(10.8, 17.2, 2.3, 1, 1.3, .7);
  luzI(11.4, 6.95, 1.5, [1, .6, .26], 1.2, .9); luzI(9.6, 7, 1.7, [1, .6, .26], 1, .6); luzI(13.2, 7, 1.7, [1, .6, .26], 1, .6); luzI(8.7, 18.3, 1.5, [.85, .85, 1], .9, .5); for (const u of [5, 8.7, 12.4]) luzI(u, 15.9, 2.55, ANA, 1, .35); luzI(2.4, 13, 2.2, [1, .22, .1], 1.2, .5);

  let fpel = null, zcum = 0;
  /* ── portal: dos postes y el dintel con la panza en arco; el filo de luz los recorre por fuera ── */
  { const HP = 4.18, w0 = 1.37, w1 = 1.65, F = (x, y) => pf(x, y), arc = x => 2.42 + .46 * Math.sqrt(Math.max(0, 1 - (x / 1.42) ** 2));
    for (const e of [-1, 1]) t.cajaF((x, y) => F(e * x, y), w0, w1, -.14, .26, g0 - .4, HP, NEG, { p: .3 });
    const n = 16; for (let k = 0; k < n; k++) { const a = -w0 + 2 * w0 * k / n, b = -w0 + 2 * w0 * (k + 1) / n, q = (x, d, z) => { const r = F(x, d); return [r[0], r[1], z]; }; tf.cara(q(a, -.1, arc(a)), q(b, -.1, arc(b)), q(b, -.1, HP), q(a, -.1, HP), NEG2, { h: [-PI2[0], -PI2[1], 0], p: .17 }); t.cara(q(a, .22, arc(a)), q(b, .22, arc(b)), q(b, .22, HP), q(a, .22, HP), NEG, { h: [PI2[0], PI2[1], 0] }); t.cara(q(a, -.1, arc(a)), q(b, -.1, arc(b)), q(b, .22, arc(b)), q(a, .22, arc(a)), NEG, { h: [0, 0, -1] }); }
    t.cajaF(F, -w1, w1, -.14, .26, HP, HP + .05, NEG);
    const L3 = (x, d, z) => { const r = F(x, d); return [r[0], r[1], z]; };
    for (const e of [-1, 1]) { tira(mNeon, L3(e * (w1 + .005), -.13, g0 - .3), L3(e * (w1 + .005), -.13, HP + .06), .075, .15); tira(mNeon, L3(e * (w1 - .1), -.175, g0 - .3), L3(e * (w1 - .1), -.175, HP - .02), .05, .035); }
    tira(mNeon, L3(-w1 - .04, -.13, HP + .06), L3(w1 + .04, -.13, HP + .06), .15, .075); tira(mNeon, L3(-w1 + .1, -.175, HP - .04), L3(w1 - .1, -.175, HP - .04), .035, .05);
    /* letras de caja, separadas del tablero */
    const G0 = letras(), h = .74, x0 = -h * G0.ancho / 2 + .02, z0 = 3.29; for (const k of ['K', 'O', 'S']) cuerpo(G0[k], (x, y, e) => { const r = F(-(x0 + x * h), -.15 - e); return W3(r[0], r[1], z0 + y * h); }, .07, mLet, O.extra);
    { const c = F(-.76, -.13); calca(mDec, 'holly', c, [-PI2[0], -PI2[1]], .98, .27, 2.93); } { const c = F(.62, -.02); calca(mDec, 'pendon', c, [-PI2[0], -PI2[1]], 1.12, .9, 1.72); }
    { const c = F(1.51, -.146); calca(mDec, 'horas', c, [-PI2[0], -PI2[1]], .24, .17, .95); }
    /* peldaños curvos entre dos muritos con baranda */
    const N5 = 5, hu = -g0 / N5, fr = (j, x) => .34 + .33 * j + x * x * .19, m = 12; for (let j = 0; j < N5; j++) for (let k = 0; k < m; k++) { const a = -1.37 + 2.74 * k / m, b = -1.37 + 2.74 * (k + 1) / m, za = g0 + j * hu, zb = za + hu; if (j < N5 - 1) tc.cara(L3(a, fr(j, a), zb), L3(b, fr(j, b), zb), L3(b, fr(j + 1, b), zb), L3(a, fr(j + 1, a), zb), CONC, { h: [0, 0, 1], p: .25 }); tc.cara(L3(a, fr(j, a), za - (j ? 0 : .3)), L3(b, fr(j, b), za - (j ? 0 : .3)), L3(b, fr(j, b), zb), L3(a, fr(j, a), zb), CONC.map(x => x * .84), { h: [-PI2[0], -PI2[1], 0], p: .25 }); }
    tc.cara(L3(-1.37, -.3, g0 + .004), L3(1.37, -.3, g0 + .004), L3(1.37, .8, g0 + .004), L3(-1.37, .8, g0 + .004), CONC, { h: [0, 0, 1] });
    for (const e of [-1, 1]) { t.cajaF((x, y) => F(e * x, y), 1.37, 1.6, .2, 2.05, g0 - .3, .02, NEG, { p: .25 }); for (let k = 0; k < 6; k++) { const q = F(e * 1.46, .3 + k * .33); t.barra([q[0], q[1], .02], [q[0], q[1], .92], .03, .03, NEG2); } for (const z of [.36, .64, .92]) t.barra(L3(e * 1.46, .28, z), L3(e * 1.46, 1.98, z), .04, .04, NEG2); for (const d of [.75, 1.45]) { const q = L3(e * 1.36, d, -.2 + (d > 1 ? .1 : -.05)); tira(mBar, [q[0] - PE[0] * e * .02, q[1] - PE[1] * e * .02, q[2]], [q[0] + PE[0] * e * .02, q[1] + PE[1] * e * .02, q[2]], .09, .09); } }
    fpel = fr; }

  /* ── piso de la terraza ── */
  const SU = 15.4, VN = 19.9, NO = -1.43, arcoP = []; for (let k = 0; k <= 12; k++) { const x = 1.39 - 2.78 * k / 12; arcoP.push(pf(x, fpel(4, x))); }
  const PISO = [[0, 0], [SU, 0], [SU, 6.4], [1.9, 6.4], [1.9, VN], [NO, VN], [NO, 2.38]].concat(arcoP); tc.losa(PISO, 0, CONC, 1, .5); tc.caja(1.9, 5.2, 6.4, 9.7, -.02, 0, CONC, { sin: 'bnseo' });

  /* ── antepecho: base y pilastras negras, tableros claros; adentro, negro ── */
  const antep = (a, b, n) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), F = marco(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])), l = L / n, pb = Math.min(pie(a[0], a[1]), pie(b[0], b[1])) - .35; t.cajaF(F, 0, L, 0, .16, pb, .5, NEG, { sin: 'b' }); for (let k = 0; k < n; k++) { t.cajaF(F, k * l + .13, (k + 1) * l - .13, -.03, 0, -.28, .42, PANEL, { sin: 'bn' }); } for (let k = 0; k <= n; k++) { const x = Math.min(L - .1, Math.max(.1, k * l)); t.cajaF(F, x - .1, x + .1, -.06, .2, pb, .56, NEG, { sin: 'b' }); t.cajaF(F, x - .05, x + .05, .03, .13, .56, HC, NEG, { sin: 'ab' }); } t.cajaF(F, 0, L, -.05, .21, .5, .56, NEG2); for (const z of [.74, .92]) t.cajaF(F, 0, L, .06, .1, z, z + .035, NEG2); };
  antep([0, 0], [SU, 0], 6); antep([NO, VN], [NO, 2.38], 7);

  /* ── techo de la terraza: vigas, correas, lámina, fascia y toldos recogidos ── */
  { const Q = [[0, 0], [SU, 0], [SU, 6.4], [1.9, 6.4], [1.9, VN], [NO, VN], [NO, 2.38]], ex = [[.05, -.26], [SU, -.26], [SU, 6.5], [1.95, 6.5], [1.95, VN], [NO - .26, VN], [NO - .26, 2.42]]; t.losa(Q, HC, vis('#2a2c30'), -1, .7); tn.losa(ex, 3.4, vis('#4a4d50'), 1, 9);
    for (let u = 2.2; u < SU; u += 2.5) t.caja(u - .05, u + .05, 0, 6.4, 3.06, 3.24, ANT, { sin: 'a' }); for (const v of [.8, 2.2, 3.6, 5]) t.caja(.2, SU, v - .03, v + .03, 3.24, HC, ANT, { sin: 'a' }); for (let v = 4.4; v < VN; v += 2.45) t.caja(NO, 1.9, v - .05, v + .05, 3.06, 3.24, ANT, { sin: 'a' }); for (const u of [-.8, .2, 1.2]) t.caja(u - .03, u + .03, 6.4, VN, 3.24, HC, ANT, { sin: 'a' });
    const fas = (a, b) => { const F = marco(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])), L = Math.hypot(b[0] - a[0], b[1] - a[1]); t.cajaF(F, 0, L, -.26, -.2, 2.38, 3.42, NEG, { p: .8 }); t.cajaF(F, 0, L, -.27, -.19, 3.42, 3.46, NEG2, { p: 2 }); for (let x = 1.6; x < L; x += 1.6) tn.cajaF(F, x - .008, x + .008, -.264, -.26, 2.38, 3.42, vis('#0b0c0d')); const n = Math.round(L / 2.55), l = L / n; for (let k = 0; k < n; k++) { const p = F(k * l + .1, .08), q = F((k + 1) * l - .1, .08); t.tubo([p[0], p[1], 2.33], [q[0], q[1], 2.33], .075, .075, 8, NEG2); t.barra([p[0], p[1], 2.22], [q[0], q[1], 2.22], .03, .05, ANT); } };
    fas([.08, 0], [SU, 0]); fas([NO, VN], [NO, 2.46]); t.caja(SU - .06, SU, -.26, 6.4, 2.38, 3.42, NEG);
    /* barras de luz bajo las vigas */
    for (const [a, b] of [[[2.6, 1.4], [4.4, 1.4]], [[6.7, 3.2], [8.5, 3.2]], [[10.5, 1.6], [12.3, 1.6]], [[13.4, 4.2], [15, 4.2]], [[.2, 5.2], [.2, 6.8]], [[.2, 8.8], [.2, 10.4]], [[.2, 12.4], [.2, 14]], [[.2, 15.8], [.2, 17.4]]]) tira(mBar, [...a, 3.03], [...b, 3.03], .05, .035); }

  /* ── la casa: muros, frentes negros hacia la terraza y tejado viejo de barro ── */
  { const U0 = 1.9, U1 = 15.6, pb = -1.5; /* costados que dan afuera */ tn.caja(U1 - .02, U1, 0, 6.4, pb, 3.42, BLA, { sin: 'a' }); tn.caja(SU, U1, -.02, .16, pb, 3.42, NEG); tn.cara([U1, 6.4, pb], [U1, VN, pb], [U1, VN, 3.5], [U1, 6.4, 3.5], CREMA, { h: [1, 0, 0] }); tn.cara([U1, VN, pb], [NO, VN, pb], [NO, VN, 3.45], [U1, VN, 3.45], CREMA, { h: [0, 1, 0] });
    /* hacia la terraza: negro junto a la barra, blanco donde se proyecta y otra vez negro */
    const mu = (a, b, z0, z1, c, h, o) => t.cara([...a, z0], [...b, z0], [...b, z1], [...a, z1], c, { h, ...(o || {}) });
    mu([5.2, 6.4], [11.6, 6.4], 0, HC, BLA, [0, -1, 0], { p: .4 }); mu([11.6, 6.4], [SU, 6.4], 0, HC, NEG2, [0, -1, 0]); mu([1.9, 6.4], [5.2, 6.4], 2.55, HC, NEG, [0, -1, 0]); mu([1.9, 6.4], [1.9, 9.7], 2.55, HC, NEG, [-1, 0, 0]); mu([1.9, 9.7], [1.9, 12.2], 0, HC, NEG2, [-1, 0, 0]); mu([1.9, 12.2], [1.9, 13.8], 2.35, HC, NEG2, [-1, 0, 0]); mu([1.9, 13.8], [1.9, 15], 0, HC, NEG2, [-1, 0, 0]); mu([1.9, 17.4], [1.9, VN], 0, HC, NEG2, [-1, 0, 0]); mu([1.9, 15], [1.9, 17.4], 2.6, HC, NEG2, [-1, 0, 0]); mu([NO, VN], [1.9, VN], 0, HC, NEG2, [0, -1, 0]);
    /* tejado a cuatro aguas con caballetes y dos buitrones */
    const e = .45, a0 = U0 - e, a1 = U1 + e, b0 = 6.4 - e, b1 = VN + .1, zr = 3.46, mz = (b1 - b0) / 2, pd = .46, zt = zr + (a1 - a0) / 2 * pd < zr + mz * pd ? zr + (a1 - a0) / 2 * pd : zr + mz * pd, hg = Math.min(a1 - a0, b1 - b0) / 2, BT = O.buf(O.T.teja, true), k = 2.4, q = (x, y, z) => p3([x, y], z), vm = (b0 + b1) / 2, r0 = a0 + hg, r1 = a1 - hg, sl = Math.hypot(hg, zt - zr) / k;
    BT.quad(q(a0, b0, zr), q(a1, b0, zr), q(r1, vm, zt), q(r0, vm, zt), [a0 / k, 0, a1 / k, 0, r1 / k, sl, r0 / k, sl]); BT.quad(q(a1, b1, zr), q(a0, b1, zr), q(r0, vm, zt), q(r1, vm, zt), [a1 / k, 0, a0 / k, 0, r0 / k, sl, r1 / k, sl]); BT.tri(q(a0, b1, zr), q(a0, b0, zr), q(r0, vm, zt), [b1 / k, 0, b0 / k, 0, vm / k, sl]); BT.tri(q(a1, b0, zr), q(a1, b1, zr), q(r1, vm, zt), [b0 / k, 0, b1 / k, 0, vm / k, sl]);
    zcum = zt; const TE = vis('#9a5a3c'); for (const [a, b] of [[[a0, b0, zr], [r0, vm, zt]], [[a0, b1, zr], [r0, vm, zt]], [[a1, b0, zr], [r1, vm, zt]], [[a1, b1, zr], [r1, vm, zt]], [[r0, vm, zt], [r1, vm, zt]]]) tn.tubo([a[0], a[1], a[2] + .02], [b[0], b[1], b[2] + .02], .11, .11, 6, TE);
    tn.caja(a0, a1, b0, b0 + .04, zr - .14, zr, MADO); tn.caja(a0, a0 + .04, b0, b1, zr - .14, zr, MADO); tn.caja(a1 - .04, a1, b0, b1, zr - .14, zr, MADO);
    for (const [u, v, h, l] of [[4.3, 15, 6.4, .34], [5.3, 15.7, 5.9, .26]]) { tn.caja(u - l, u + l, v - l, v + l, 4.4, h, vis('#8c8a84')); tn.caja(u - l * .8, u + l * .8, v - l * .8, v + l * .8, h, h + .18, NEG); tn.caja(u - l * 1.35, u + l * 1.35, v - l * 1.35, v + l * 1.35, h + .18, h + .25, vis('#7d5a45')); } }

  /* ── matas ── */
  /* n frondas que salen de (u, v, z): largo r, alza (cuánto suben antes de caer), ancho w */
  const mata = (B, u, v, z, n, r, alza, w, sem) => { const q = rnd(sem || ((u * 91 + v * 57) | 0) + 13); for (let k = 0; k < n; k++) { const a = k / n * 6.283 + q() * .7, l = r * (.65 + q() * .5), al = alza * (.6 + q() * .7), c = VER[(q() * 4) | 0], S = 4, pt = i => { const x = i / S, d = l * x; return [u + Math.cos(a) * d, v + Math.sin(a) * d, z + al * x * 1.9 - (al * 1.35 + l * .32) * x * x * 1.25]; }, wd = i => w * Math.sin(Math.min(1, .25 + i / S * .95) * 3.0), px = [-Math.sin(a), Math.cos(a)];
    for (let i = 0; i < S; i++) { const A1 = pt(i), B1 = pt(i + 1), w0 = wd(i), w1 = i === S - 1 ? .004 : wd(i + 1); B.cara([A1[0] - px[0] * w0, A1[1] - px[1] * w0, A1[2]], [B1[0] - px[0] * w1, B1[1] - px[1] * w1, B1[2]], [B1[0] + px[0] * w1, B1[1] + px[1] * w1, B1[2]], [A1[0] + px[0] * w0, A1[1] + px[1] * w0, A1[2]], c, { h: [0, 0, 1], p: 9 }); } } };
  const matera = (u, v, l, sem, alto) => { t.cajaF(marco(u, v, 0), -l / 2, l / 2, -.2, .2, 0, .42, NEG2); for (let x = -l / 2 + .2; x < l / 2; x += .34) mata(tp, u + x, v, .42, 13, .6, alto || .95, .035, sem += 7); };
  /* jardineras a los dos lados de la llegada, areca y dracaena por dentro del antepecho */
  { const q1 = pf(-2.3, 1.55), q2 = pf(2.3, 1.55); t.cajaF(marco(q1[0], q1[1], .1), -.65, .65, -.2, .2, 0, .46, NEG2); t.cajaF(marco(q2[0], q2[1], 1.5), -.65, .65, -.2, .2, 0, .46, NEG2); for (let [q, s0] of [[q1, 5], [q2, 41]]) for (const d of [-.42, 0, .42]) { const e = q === q1 ? [q[0] + d, q[1] + d * .1] : [q[0] + d * .07, q[1] + d]; mata(tp, e[0], e[1], .46, 15, .68, 1.05, .034, s0 += 9); mata(tp, e[0], e[1], .46, 9, .42, .7, .06, s0 += 5); } }
  /* la franja verde del pie del antepecho */
  for (let u = 1.2; u < SU - .4; u += .95) { const z = pie(u, -.75) + .02, k = (u * 7 | 0) % 3; if (k === 0) mata(tp, u, -.6, z, 15, .8, 1.5, .04, 300 + u * 9 | 0); else if (k === 1) mata(tp, u, -.62, z + .15, 13, .5, 1.1, .055, 500 + u * 9 | 0); else mata(tp, u, -.58, z, 11, .55, .7, .11, 700 + u * 9 | 0); }
  for (let v = 3.4; v < VN - .6; v += 1.05) { const z = pie(-2.05, v) + .02, k = (v * 5 | 0) % 3; mata(tp, -2, v, z, k ? 14 : 10, k ? .7 : .55, k === 1 ? 1.5 : .9, k === 2 ? .1 : .04, 900 + v * 11 | 0); }
  /* cajones de madera colgados con helechos */
  const colgante = (u, v, l, a, z) => { const F = marco(u, v, a); tm.cajaF(F, -l / 2, l / 2, -.17, .17, z, z + .2, MADO); for (const x of [-l / 2 + .08, l / 2 - .08]) for (const y of [-.14, .14]) { const q = F(x, y); tn.barra([q[0], q[1], z + .2], [q[0], q[1], HC], .012, .012, NEG); } for (let x = -l / 2 + .15; x < l / 2; x += .3) { const q = F(x, 0); mata(tp, q[0], q[1], z + .2, 14, .62, .32, .05, (u * 31 + x * 77 + v * 13 + 200) | 0); } };
  colgante(6.2, 2.4, 2.2, 0, 2.35); colgante(10, 2.4, 2.2, 0, 2.35); colgante(.3, 8.6, 1.9, Math.PI / 2, 2.45); colgante(.3, 15.4, 1.9, Math.PI / 2, 2.45);
  for (const [u, v] of [[1.72, 11.9], [1.72, 14.2], [1.72, 17.9]]) { t.caja(u - .12, u + .16, v - .16, v + .16, 2.02, 2.2, NEG2); mata(tp, u, v, 2.2, 20, .7, .28, .05, (v * 100) | 0); }

  /* ── columna con el arco ámbar y el muro que se proyecta ── */
  { const u = 3.3, v = 4.3, l = .28; t.caja(u - l, u + l, v - l, v + l, 0, HC, NEG, { p: .25 }); for (const f of [(x, z) => [u - l - .03, v + x, z], (x, z) => [u + x, v - l - .03, z], (x, z) => [u + l + .03, v + x, z]]) { const r = .19, L = [f(-r, .3), f(-r, 2.5)]; for (let k = 1; k <= 8; k++) { const a = Math.PI - k / 8 * Math.PI; L.push(f(Math.cos(a) * r, 2.5 + Math.sin(a) * r)); } L.push(f(r, .3)); for (let k = 1; k < L.length; k++) tira(mAmb, L[k - 1], L[k], .035); } matera(3.3, 3.75, .7, 61, .8); }
  { const a = 5.6, b = 11.2; for (let j = 0; j < 3; j++) tc.caja(a - .3 * (2 - j), b + .3 * (2 - j), 3.9 - .3 * (2 - j), 6.4, j * .14, (j + 1) * .14, CONC, { sin: 'b' }); for (let j = 0; j < 3; j++) tira(mBar, [a - .3 * (2 - j) + .1, 3.9 - .3 * (2 - j) - .006, (j + 1) * .14 - .025], [b + .3 * (2 - j) - .1, 3.9 - .3 * (2 - j) - .006, (j + 1) * .14 - .025], .012, .014);
    calca(mDec, 'proy', [8.4, 6.37], [0, -1], 2.9, 1.65, 1.25); t.caja(8.2, 8.6, 2.9, 3.3, 2.9, 3.05, BLA); tn.barra([8.4, 3.1, 3.05], [8.4, 3.1, HC], .04, .04, NEG); }
  /* televisor de la esquina */
  { const F = marco(14.6, .55, 2.5); t.cajaF(F, -.63, .63, -.03, .03, 1.98, 2.7, NEG); const n = [Math.sin(2.5) * -1, Math.cos(2.5)]; calca(mDec, 'tele', [14.6 + n[0] * .04, .55 + n[1] * .04], n, 1.2, .67, 2.01); luzT(14.2, 1.1, 2.3, [.3, .45, 1], .9, .5); tn.barra([14.6, .55, 2.7], [14.6, .55, HC], .05, .05, NEG); }

  /* ── muebles ── */
  const silla = (B, u, v, a, z, col) => { const F = marco(u, v, a), S = 9, c = col || GRI; z = z || 0; bulto(u, v, .24, z, .8); /* mira hacia +x; la concha envuelve por detrás */ B.anillos([[u, v, z + .4, .2, .19], [u, v, z + .46, .245, .235]], a, 12, c, 2); for (let k = 0; k < S; k++) { const q = i => { const b = Math.PI * (.32 + 1.36 * i / S), e = Math.sin((i / S) * Math.PI); return [Math.cos(b), Math.sin(b), .62 + .22 * Math.pow(e, .7)]; }, p = q(k), r = q(k + 1), f = (w, s0, h) => { const m = F(w[0] * s0, w[1] * s0); return [m[0], m[1], z + h]; }; B.cara(f(p, .24, .44), f(r, .24, .44), f(r, .3, r[2]), f(p, .3, p[2]), c, { h: [u - F(p[0], p[1])[0], v - F(p[0], p[1])[1], .2], p: 9 }); B.cara(f(p, .255, .43), f(r, .255, .43), f(r, .32, r[2]), f(p, .32, p[2]), c, { h: [F(p[0], p[1])[0] - u, F(p[0], p[1])[1] - v, 0], p: 9 }); B.cara(f(p, .3, p[2]), f(r, .3, r[2]), f(r, .32, r[2]), f(p, .32, p[2]), c, { h: [0, 0, 1], p: 9 }); } for (const x of [-1, 1]) for (const y of [-1, 1]) { const p = F(x * .13, y * .13), q = F(x * .24, y * .23); B.tubo([p[0], p[1], z + .42], [q[0], q[1], z], .014, .011, 5, NEG); } };
  const vaso = (B, u, v, z, k) => { const c = [vis('#d9a23a'), vis('#e8e6dc'), vis('#b8452e'), vis('#7a4a1e')][k % 4]; if (k % 3) { B.cil(u, v, .032, .04, z, z + .13, 8, c); } else { B.cil(u, v, .035, .008, z, z + .015, 8, BLA, 0); B.cil(u, v, .005, .005, z, z + .1, 5, BLA, 0); B.cil(u, v, .012, .06, z + .1, z + .16, 9, c); } };
  const mesaT = (u, v, r, z) => { z = z || 0; bulto(u, v, r * .8, z, .75); tm.anillos([[u, v, z + .71, r, r], [u, v, z + .75, r, r]], 0, 18, MAD, 2); tn.cil(u, v, .035, .035, z + .03, z + .71, 8, NEG, 0); tn.cil(u, v, .24, .2, z, z + .035, 12, NEG); };
  const tol = (B, u, v, a, z, c) => { const F = marco(u, v, a); z = z || 0; bulto(u, v, .17, z, .76); B.cajaF(F, -.16, .16, -.16, .16, z + .73, z + .76, c || NEG2); for (const x of [-1, 1]) for (const y of [-1, 1]) { const p = F(x * .13, y * .13), q = F(x * .21, y * .21); B.barra([p[0], p[1], z + .73], [q[0], q[1], z], .035, .03, c || NEG2); } for (const [x, y, x2, y2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const p = F(x * .185, y * .185), q = F(x2 * .185, y2 * .185); B.barra([p[0], p[1], z + .25], [q[0], q[1], z + .25], .02, .025, c || NEG2); } };
  let kg = 3; const G4 = [];   /* gente de la terraza */
  const grupo = (u, v, n, a0, z, oc) => { mesaT(u, v, .44, z); for (let k = 0; k < n; k++) { const a = a0 + k * 6.2832 / n, x = u + Math.cos(a) * .78, y = v + Math.sin(a) * .78; silla(tn, x, y, a + Math.PI, z); if (oc > k) { persona(tn, x, y, z || 0, a + Math.PI, kg++, 'sienta', .52); vaso(tn, u + Math.cos(a) * .25, v + Math.sin(a) * .25, (z || 0) + .75, kg); } } tn.cil(u, v, .03, .03, (z || 0) + .75, (z || 0) + .82, 6, BLA); };
  grupo(7, 1.45, 4, .4, 0, 3); grupo(9.6, 1.5, 4, .9, 0, 2); grupo(12.3, 1.6, 4, .2, 0, 4); grupo(14.2, 3.8, 4, .6, 0, 0); grupo(6.8, 5.1, 3, 3.4, .42, 2); grupo(9.9, 5.1, 3, 3.1, .42, 3); grupo(13.3, 5.4, 3, 3.6, 0, 1);
  /* la mesa curva del centro: medio anillo negro a la altura de una barra, con su banca */
  { const c = [4.9, 3.7], r0 = .62, n = 14; for (let k = 0; k < n; k++) { const a = Math.PI * (.55 + 1.2 * k / n), b = Math.PI * (.55 + 1.2 * (k + 1) / n), q = (w, r, z) => [c[0] + Math.cos(w) * r, c[1] + Math.sin(w) * r, z]; t.cara(q(a, r0 + .3, 0), q(b, r0 + .3, 0), q(b, r0 + .3, 1.02), q(a, r0 + .3, 1.02), NEG2, { h: [Math.cos(a), Math.sin(a), 0], p: .5 }); t.cara(q(a, r0, 0), q(b, r0, 0), q(b, r0, 1.02), q(a, r0, 1.02), NEG2, { h: [-Math.cos(a), -Math.sin(a), 0], p: .5 }); t.cara(q(a, r0 - .06, 1.02), q(b, r0 - .06, 1.02), q(b, r0 + .38, 1.02), q(a, r0 + .38, 1.02), NEG, { h: [0, 0, 1], p: .5 }); t.cara(q(a, r0 + .38, .97), q(b, r0 + .38, .97), q(b, r0 + .38, 1.02), q(a, r0 + .38, 1.02), NEG, { h: [Math.cos(a), Math.sin(a), 0], p: .5 }); } for (const a of [Math.PI * .55, Math.PI * 1.75]) { const q = (r, z) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, z]; t.cara(q(r0, 0), q(r0 + .3, 0), q(r0 + .3, 1), q(r0, 1), NEG2, { h: a > 3 ? [.7, .7, 0] : [1, .4, 0] }); } }
  /* barra larga pegada al antepecho de la calle 2, con butacos de lámina */
  { t.caja(NO + .2, NO + .62, 3.4, 8.6, 1.0, 1.05, NEG2); for (const v of [3.6, 5.2, 6.8, 8.4]) t.caja(NO + .54, NO + .58, v - .02, v + .02, 0, 1, NEG); for (let v = 3.9, k = 0; v < 8.5; v += .82, k++) tol(tn, NO + .92, v, .1 * (k % 3), 0); persona(tn, NO + .95, 5.54, 0, Math.PI, 12, 'sienta', .8); persona(tn, NO + .95, 6.36, 0, Math.PI, 15, 'sienta', .8); vaso(tn, NO + .42, 5.5, 1.05, 3); vaso(tn, NO + .42, 6.3, 1.05, 1); }
  /* mesones largos del corredor */
  for (const [v0, v1, oc] of [[9.7, 11.7, 3], [14.6, 17.8, 5]]) { const u0 = NO + .95, u1 = u0 + .72; tm.caja(u0, u1, v0, v1, .71, .75, MAD); for (const v of [v0 + .15, v1 - .15]) { tn.caja(u0 + .08, u0 + .13, v - .025, v + .025, 0, .71, NEG); tn.caja(u1 - .13, u1 - .08, v - .025, v + .025, 0, .71, NEG); } let k = 0; for (let v = v0 + .42; v < v1 - .1; v += .72) for (const e of [-1, 1]) { const u = e < 0 ? u0 - .33 : u1 + .33; silla(tn, u, v, e < 0 ? 0 : Math.PI, 0); if ((k++ * 5) % 8 < oc) { persona(tn, u, v, 0, e < 0 ? 0 : Math.PI, kg++, 'sienta', .52); vaso(tn, (u0 + u1) / 2 + e * .2, v, .75, k); } } }
  /* fondo del corredor: espejo de arco entre postigos rojizos y dos apliques */
  { const v = VN - .03; for (const [a, b] of [[-1.05, -.35], [.75, 1.45]]) { t.caja(a, b, v - .05, v, .9, 2.5, VINO); for (let z = 1; z < 2.42; z += .11) t.caja(a + .06, b - .06, v - .065, v - .05, z, z + .05, VINO.map(x => x * .6)); } const F = (x, z) => [.2 + x, v - .02, z]; const r = .42, L = [[-r, 1], [r, 1], [r, 2.05]]; for (let k = 1; k < 9; k++) { const a = k / 9 * Math.PI; L.push([Math.cos(a) * r, 2.05 + Math.sin(a) * r]); } L.push([-r, 2.05]); for (let k = 1; k < L.length - 1; k++) t.cara(F(...L[0]), F(...L[k]), F(...L[k + 1]), F(...L[k + 1]), vis('#aeb9bd'), { h: [0, -1, 0], p: .5 }); for (let k = 0; k < L.length; k++) { const a = L[k], b = L[(k + 1) % L.length]; t.barra(F(a[0], a[1]), F(b[0], b[1]), .06, .06, BLA); } for (const u of [-.3, .7]) { tira(mAmb, [u, v - .09, 2.12], [u, v - .09, 2.26], .09, .09); } }
  /* persiana enrollable, reja y puerta de la disco */
  tr.cara([1.93, 15, 0], [1.93, 17.4, 0], [1.93, 17.4, 2.6], [1.93, 15, 2.6], BEI, { h: [-1, 0, 0] }); t.caja(1.86, 1.92, 14.92, 15.02, 0, 2.7, NEG); t.caja(1.86, 1.92, 17.38, 17.48, 0, 2.7, NEG); t.caja(1.8, 1.92, 14.92, 17.48, 2.6, 2.85, NEG2); tg.cara([1.86, 9.9, .1], [1.86, 11.6, .1], [1.86, 11.6, 2.5], [1.86, 9.9, 2.5], ANT, { h: [-1, 0, 0] }); for (const v of [9.88, 11.6]) t.caja(1.82, 1.9, v - .03, v + .03, 0, 2.55, NEG2); t.caja(1.82, 1.9, 9.88, 11.6, 2.5, 2.56, NEG2);
  for (const v of [12.2, 13.8]) t.caja(1.84, 2.14, v - .05, v + .05, 0, 2.4, NEG); t.caja(1.84, 2.14, 12.15, 13.85, 2.32, 2.4, NEG); { const L = [[1.83, 12.13, .05], [1.83, 12.13, 2.43], [1.83, 13.87, 2.43], [1.83, 13.87, .05]]; for (let k = 1; k < 4; k++) tira(mLedN, L[k - 1], L[k], .025); } luzT(1.5, 13, 2, [1, .25, .12], .9, .7);
  s.cajaF(marco(2.16, 12.2, -Math.PI / 2 + .12), 0, .78, -.03, .03, .02, 2.3, NEG2); s.cajaF(marco(2.16, 13.8, Math.PI / 2 - .12), 0, .78, -.03, .03, .02, 2.3, NEG2);
  { for (const [u, v] of [[.75, 12.05], [-.05, 12.05], [.75, 13.95], [-.05, 13.95]]) { tn.cil(u, v, .15, .12, 0, .03, 12, ACE); tn.cil(u, v, .022, .022, .03, .92, 8, ACE); tn.cil(u, v, .035, .02, .92, .97, 8, ACE); } for (const v of [12.05, 13.95]) for (let k = 0; k < 6; k++) { const f = x => [.75 - .8 * x, v, .86 - .24 * Math.sin(x * Math.PI)]; tn.tubo(f(k / 6), f((k + 1) / 6), .02, .02, 6, vis('#7d1520')); } persona(tn, 1.68, 14.3, 0, Math.PI, 20, 'pie'); persona(tn, .5, 12.6, 0, .1, 21, 'pie'); persona(tn, -.05, 13.25, 0, .2, 28, 'pie'); }

  /* ── barra de la terraza: nicho con estantes de luz ── */
  { const u0 = 1.9, u1 = 5.2, v1 = 9.7; t.cara([u1, 6.4, 0], [u1, v1, 0], [u1, v1, 2.7], [u1, 6.4, 2.7], NEG2, { h: [-1, 0, 0] }); t.cara([u0, v1, 0], [u1, v1, 0], [u1, v1, 2.7], [u0, v1, 2.7], vis('#3a2a20'), { h: [0, -1, 0] }); t.cara([u0, 6.4, 2.6], [u1, 6.4, 2.6], [u1, v1, 2.6], [u0, v1, 2.6], NEG, { h: [0, 0, -1] });
    for (const [a, b, c, d] of [[2.0, 4.5, 6.5, 7.0], [2.0, 2.5, 7.0, 8.7]]) { t.caja(a, b, c, d, 0, 1.06, NEG2, { sin: 'ab' }); tm.caja(a - .05, b + .05, c - .06, d + .05, 1.06, 1.11, MAD); } for (let u = 2.1; u < 4.45; u += .16) tm.caja(u, u + .12, 6.475, 6.5, .1, 1, MADO, { p: 2 });
    t.caja(2.7, 5.1, 9.2, 9.68, 0, .95, NEG2); for (const z of [.95, 1.36, 1.77, 2.18]) { t.caja(2.7, 5.1, 9.4, 9.68, z, z + .03, MADO); tira(mAmb, [2.75, 9.66, z + .045], [5.05, 9.66, z + .045], .02, .02); let k = z * 9 | 0; for (let u = 2.8; u < 5.05; u += .098 + R() * .03) { const c = BOT[(R() * 8) | 0], h = .2 + R() * .08, r = .03 + R() * .01; k++; tn.anillos([[u, 9.53, z + .03, r, r], [u, 9.53, z + .03 + h * .66, r, r], [u, 9.53, z + .03 + h * .8, r * .4, r * .4], [u, 9.53, z + .03 + h, r * .38, r * .38]], 0, 6, c, 1); } }
    /* cocuyos en el borde del nicho */
    for (let k = 0; k < 30; k++) { const u = 1.95 + k * .11, z = 2.5 - .06 * Math.abs(Math.sin(k * .8)); tira(mBar, [u, 6.36, z], [u + .025, 6.36, z], .025); } for (let k = 0; k < 28; k++) { const v = 6.45 + k * .115, z = 2.5 - .06 * Math.abs(Math.sin(k * .8)); tira(mBar, [1.86, v, z], [1.86, v + .025, z], .025); }
    for (const u of [2.6, 3.3, 4]) tol(tn, u, 6.02, 0, 0); persona(tn, 3.3, 7.9, 0, -Math.PI / 2, 8, 'dj'); persona(tn, 4.3, 8.5, 0, 2.6, 13, 'pie'); persona(tn, 2.6, 6.04, 0, Math.PI / 2, 10, 'sienta', .8); for (const u of [2.5, 3.1, 3.9]) vaso(tn, u, 6.75, 1.11, (u * 10) | 0); t.caja(3.9, 4.3, 6.75, 6.98, 1.11, 1.4, NEG); }

  salon({ O, s, sc, sg, sp, sb, tira, calca, luzI, p3, W3, mLed1, mLed2, mLedN, mPan, mLetI, mAmb, mDecI, R, vaso });
  const casas = vecinos({ O, tn, tc, tp, mata, calca, mDec, pie }); estorbos(PISO, fpel, g0, -g0 / 5, zcum, casas);

  /* ── salida ── */
  const g = O.fin(); let tri = O.tri; for (const [b, c] of TOD) { const m = b.malla(c); if (m) { g.add(m); tri += b.i.length / 3; } }
  g.traverse(o => { if (o.isMesh) o.userData.sinChoque = true; });
  { const p = []; for (const q of CHO) { const w = W3(...q); p.push(...w); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.computeBoundingSphere(); const m = new THREE.Mesh(ge, new THREE.MeshBasicMaterial()); m.name = 'kos-estorbos'; m.visible = false; m.matrixAutoUpdate = false; g.add(m); KOS.choque = CHO.length / 3; CHO.length = 0; }
  /* el color del salón cambia despacio: azul violeta, rojo, verde agua */
  { const C = [[[.32, .2, 1.25], [.85, .12, 1]], [[1.25, .08, .22], [1, .2, .62]], [[.06, .92, .72], [.1, .42, 1.1]], [[.72, .16, 1.2], [1.2, .3, .16]]].map(p => p.map(c => new THREE.Color(...c))), a = new THREE.Color(), b = new THREE.Color(), m = g.children.find(o => o.material === iCon);
    const pone = () => { const tt = G.time || 0, f = tt / 16, k = Math.floor(f) % 4, x = Math.min(1, Math.max(0, (f % 1 - .8) / .2)), y = x * x * (3 - 2 * x), pu = .86 + .14 * Math.pow(Math.max(0, Math.sin(tt * 6.6)), 4); a.copy(C[k][0]).lerp(C[(k + 1) % 4][0], y); b.copy(C[k][1]).lerp(C[(k + 1) % 4][1], y); UN.uT.value = tt; UN.uC1.value.copy(a).multiplyScalar(pu); UN.uC2.value.copy(b); mLed1.color.copy(a).multiplyScalar(.8).addScalar(.36); mLed2.color.copy(b).multiplyScalar(.8).addScalar(.32); mPan.color.copy(a).multiplyScalar(.42); KOS.haces.color.copy(a).multiplyScalar(.5).addScalar(.06); };
    pone(); if (m) m.onBeforeRender = pone; }
  g.userData.zona = [4436, 2838, 4500, 2900]; LUC.T.length = LUC.I.length = 0;
  G.scene.add(g); KOS.group = g; KOS.tri = Math.round(tri); KOS.ready = true; return g;
}

/* ───────── el salón ───────── */
function salon(K) {
  const { O, s, sc, sg, sp, sb, tira, calca, p3, W3, mLed1, mLed2, mLedN, mPan, mLetI, mAmb, mDecI, R, vaso } = K, N = vis('#3c3c43'), N2 = vis('#5a5a62'), GR = vis('#a9a6a1'), U0 = 2.12, U1 = 15.4, V0 = 9.8, V1 = 19.7, S0 = 6.6;
  const m = (a, b, z0, z1, c, h) => s.cara([...a, z0], [...b, z0], [...b, z1], [...a, z1], c, { h: [...h, 0] });
  /* cascarón en L */
  sc.caja(1.9, U1, V0, V1, -.02, 0, vis('#a5a29e'), { sin: 'bnseo' }); sc.caja(5.4, U1, S0, V0, -.02, 0, vis('#a5a29e'), { sin: 'bnseo' }); s.cara([U0, V0, HB], [U1, V0, HB], [U1, V1, HB], [U0, V1, HB], N, { h: [0, 0, -1] }); s.cara([5.4, S0, HB], [U1, S0, HB], [U1, V0, HB], [5.4, V0, HB], N, { h: [0, 0, -1] });
  m([U0, V0], [U0, 12.2], 0, HB, N2, [1, 0]); m([U0, 12.2], [U0, 13.8], 2.32, HB, N2, [1, 0]); m([U0, 13.8], [U0, V1], 0, HB, N2, [1, 0]); m([U0, V1], [U1, V1], 0, HB, GR.map(x => x * .7), [0, -1]); m([U1, V0], [U1, V1], 0, HB, GR, [-1, 0]); m([U1, S0], [U1, V0], 0, HB, N2, [-1, 0]); m([5.4, S0], [U1, S0], 0, HB, N2, [0, 1]); m([5.4, S0], [5.4, V0], 0, HB, N2, [1, 0]);
  s.caja(U0, 6.2, 9.6, V0, 0, HB, N2); s.caja(14.6, U1, 9.6, V0, 0, HB, N2); s.caja(6.2, 14.6, 9.6, V0, 2.55, HB, N2);
  /* postes de canto blanco */
  for (const [u, v] of [[8.6, 9.7], [12.2, 9.7], [5.2, 14.2], [12.9, 14.2]]) { s.caja(u - .09, u + .09, v - .09, v + .09, 0, HB, N); for (const e of [-1, 1]) s.caja(u + e * .095 - .008, u + e * .095 + .008, v - .1, v + .1, 0, HB, vis('#e6e6e4')); }
  /* vigas, ducto y tuberías */
  for (let u = 3.4; u < U1; u += 2.4) s.caja(u - .06, u + .06, V0, V1, 2.86, HB, N2, { sin: 'a' }); for (const v of [11.6, 14.2, 16.8]) s.caja(U0, U1, v - .05, v + .05, 2.82, HB, N, { sin: 'a' }); sp.tubo([14.3, V0, 2.7], [14.3, V1, 2.7], .19, .19, 12, GR); for (let v = 10.4; v < V1; v += 1.1) sp.tubo([14.3, v, 2.7], [14.3, v + .05, 2.7], .205, .205, 12, vis('#b5b3b0')); sp.tubo([2.6, V0, 2.9], [2.6, V1, 2.9], .035, .035, 6, GR);
  /* tiras de luz del cielo raso: hexágonos, puntas de flecha y la línea naranja */
  const pol = (mat, L, z, c) => { for (let k = 1; k < L.length + (c ? 1 : 0); k++) tira(mat, [...L[k - 1], z], [...L[k % L.length], z], .045, .03); }, hex = (u, v, r) => [0, 1, 2, 3, 4, 5].map(k => [u + Math.cos(k * 1.0472 + .5) * r, v + Math.sin(k * 1.0472 + .5) * r * .9]);
  pol(mLed1, hex(5.6, 12.6, 1.35), 2.8, 1); pol(mLed1, hex(11.6, 12.6, 1.35), 2.8, 1); pol(mLed2, hex(8.6, 13.4, 1.15), 2.8, 1); pol(mLed2, [[3, 10.4], [4.4, 11], [3, 11.6]], 2.8); pol(mLed1, [[2.9, 16.8], [4.4, 15.6], [5.8, 16.8], [4.4, 18]], 2.8); pol(mLed2, [[12.2, 16.6], [13.3, 15.4], [13.9, 16.6]], 2.8); pol(mLed1, [[6.4, 8.8], [7.6, 7.6], [8.8, 8.8], [10, 7.6], [11.2, 8.8], [12.4, 7.6], [13.6, 8.8]], 2.85); pol(mLedN, [[6.25, 9.58], [14.55, 9.58]], 2.52); pol(mLedN, [[U0 + .06, V0 + .06], [U0 + .06, V1 - .06]], 2.96);
  /* cercha con espejo y cabezas móviles */
  { const a = 4.6, b = 12.4, v = 15.9; s.caja(a, b, v - .16, v + .16, 2.7, 2.82, vis('#b9bcc4'), { p: .3 }); for (const y of [-.17, .17]) tira(mLedN, [a, v + y, 2.7], [b, v + y, 2.7], .025); for (const u of [4.9, 6, 7.85, 9.65, 12]) { s.caja(u - .1, u + .1, v - .09, v + .09, 2.58, 2.7, N); for (const e of [-1, 1]) s.caja(u + e * .12 - .02, u + e * .12 + .02, v - .05, v + .05, 2.34, 2.6, N); const F = [u, v, 2.41]; sp.tubo([F[0], F[1] + .1, F[2] + .1], [F[0], F[1] - .12, F[2] - .11], .1, .085, 10, N); tira(mLetI, [F[0], F[1] - .122, F[2] - .112], [F[0], F[1] - .128, F[2] - .118], .11, .11); } }
  /* haces: conos que barren la pista, sumados al fondo */
  { const n = 14, L = 3.1, r = .42, p = [], c = [], ix = []; for (let k = 0; k <= n; k++) { const a = k / n * 6.2832; p.push(Math.cos(a) * .05, 0, Math.sin(a) * .05, Math.cos(a) * r, -L, Math.sin(a) * r); c.push(.34, .34, .34, 0, 0, 0); if (k < n) { const e = k * 2; ix.push(e, e + 1, e + 3, e, e + 3, e + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius = 5;
    const mt = KOS.haces = new THREE.MeshBasicMaterial({ color: 0x5a4cff, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), q = new THREE.Quaternion(), e = new THREE.Euler(), v1 = new THREE.Vector3(), uno = new THREE.Vector3(1, 1, 1);
    [4.9, 6, 7.85, 9.65, 12].forEach((u, k) => { const h = new THREE.Mesh(g, mt), o = W3(u, 15.78, 2.3); h.position.set(...o); h.updateMatrix(); h.matrixAutoUpdate = false; h.renderOrder = 12; h.userData.keep = 1; h.userData.sinChoque = true; h.castShadow = false; h.onBeforeRender = () => { const t = (G.time || 0) * .7; e.set(-.55 + .32 * Math.sin(t + k * 1.3), 0, .42 * Math.sin(t * .8 + k * 2.1)); q.setFromEuler(e); h.matrixWorld.compose(v1.set(...o), q, uno); }; O.extra.push(h); }); }
  /* cabina del DJ: tarima, mesa, tornamesas y los tres triángulos con K, O y S */
  { const c = 8.7; sc.caja(6.3, 11.1, 17.7, V1, 0, .34, vis('#4a4846'), { sin: 'b' }); s.caja(7.2, 10.2, 17.72, 17.8, .34, 1.4, N); s.caja(7.2, 10.2, 17.72, 18.4, 1.36, 1.42, N2); for (const u of [7.2, 10.14]) s.caja(u, u + .06, 17.72, 18.4, .34, 1.36, N); for (let u = 7.35; u < 10.1; u += .28) tira(u % .56 < .28 ? mLed1 : mLed2, [u, 17.7, .5], [u + .14, 17.7, 1.26], .02);
    for (const u of [7.75, 9.65]) { s.caja(u - .24, u + .24, 17.86, 18.26, 1.42, 1.49, N); sp.cil(u, 18.06, .15, .15, 1.49, 1.51, 14, vis('#55565c')); tira(mLed2, [u - .16, 18.22, 1.515], [u + .16, 18.22, 1.515], .02); } s.caja(8.45, 8.95, 17.86, 18.26, 1.42, 1.52, N2); for (let k = 0; k < 8; k++) tira(k % 2 ? mLed1 : mAmb, [8.5 + k * .055, 17.95, 1.525], [8.52 + k * .055, 17.95, 1.525], .02); s.cajaF(marco(9.2, 18.2, 0), -.17, .17, -.01, .01, 1.45, 1.68, GR);
    persona(sp, 8.6, 18.66, .34, -Math.PI / 2, 10, 'dj'); persona(sb, 9.9, 18.95, .34, -Math.PI / 2, 27, 'baila'); persona(sb, 7.3, 18.95, .34, -Math.PI / 2, 14, 'baila');
    const Lt = letras(), tri = (Q, u, k, x0) => { const z = y => 2.72 - y * .72, vv = y => 16.72 + y * .6, B = O.buf(mPan, false), q = Q.map(r => p3([u + r[0], vv(r[1])], z(r[1]))); B.tri(q[0], q[1], q[2]); for (let j = 0; j < 3; j++) { const a = Q[j], b = Q[(j + 1) % 3]; tira(mLed1, [u + a[0], vv(a[1]), z(a[1])], [u + b[0], vv(b[1]), z(b[1])], .025); } const h = .44, w = k === 'K' ? 1.17 : k === 'O' ? 1.04 : 1; cuerpo(Lt[k], (x, y, e) => { const r = .3 + (1 - y) * h, X = u + (x - x0 - w / 2) * h; return W3(X, vv(r) - .012 - e * .75, z(r) - .012 - e * .62); }, .03, mLetI, O.extra); };
    tri([[-.95, 0], [.75, 0], [.55, 1.1]], c - 1.75, 'K', 0); tri([[-.15, 0], [-.55, 1.1], [1, 1.1]], c - .1, 'O', 1.28); tri([[-.95, 0], [.95, 0], [.05, 1.1]], c + 1.95, 'S', 2.36);
    for (const e of [-1, 1]) { const u = c + e * 3.05; for (const [z, h] of [[0, .72], [.74, .72], [1.48, .6]]) { s.caja(u - .36, u + .36, 18.3, 18.95, z, z + h, N); sp.anillos([[u, 18.285, 0, 0, 0]], 0, 3, N); for (const r of [.24, .1]) { const L = []; for (let k = 0; k <= 14; k++) L.push([u + Math.cos(k / 14 * 6.2832) * r, z + h / 2 + Math.sin(k / 14 * 6.2832) * r]); for (let k = 0; k < 14; k++) sp.cara([u, 18.29 - (r < .2 ? .01 : 0), z + h / 2], [L[k][0], 18.29 - (r < .2 ? .01 : 0), L[k][1]], [L[k + 1][0], 18.29 - (r < .2 ? .01 : 0), L[k + 1][1]], [L[k + 1][0], 18.29 - (r < .2 ? .01 : 0), L[k + 1][1]], r < .2 ? GR : vis('#4a4a50'), { h: [0, -1, 0] }); } } } }
  /* medallón de la M en el muro de cemento y barra del fondo sur */
  calca(mDecI, 'eme', [15.37, 12.4], [-1, 0], 1.4, 1.4, 1.35);
  { s.caja(8.4, 14.4, 6.62, 6.95, 0, .95, N); for (const z of [.95, 1.4, 1.85]) { s.caja(8.4, 14.4, 6.62, 6.95, z, z + .03, N2); tira(mAmb, [8.5, 6.65, z + .05], [14.3, 6.65, z + .05], .025); for (let u = 8.5; u < 14.35; u += .1 + R() * .05) { const h = .2 + R() * .1, r = .032 + R() * .01, c = BOT[(R() * 8) | 0]; sp.anillos([[u, 6.8, z + .03, r, r], [u, 6.8, z + .03 + h * .66, r, r], [u, 6.8, z + .03 + h * .82, r * .4, r * .4], [u, 6.8, z + .03 + h, r * .38, r * .38]], 0, 6, c, 1); } } s.caja(8.8, 14.2, 7.75, 8.25, 0, 1.04, N, { p: .4 }); s.caja(8.74, 14.26, 7.7, 8.32, 1.04, 1.09, N2); tira(mLedN, [8.8, 8.3, 1.02], [14.2, 8.3, 1.02], .02); persona(sp, 10.2, 7.35, 0, Math.PI / 2, 6, 'pie'); persona(sp, 12.6, 7.35, 0, Math.PI / 2, 17, 'dj'); for (let u = 9.2; u < 14; u += .55) vaso(sp, u, 8.1, 1.09, (u * 7) | 0); }
  /* reservados: banca negra, frente de malla y mesas de canto redondo */
  const mesaD = (u, v) => { sp.cil(u, v, .33, .33, 1.02, 1.06, 16, N2); sp.cil(u, v, .335, .335, 1.0, 1.02, 16, GR, 0); sp.cil(u, v, .3, .3, .52, .54, 14, N, 2); sp.cil(u, v, .035, .035, .03, 1, 8, N, 0); sp.cil(u, v, .24, .2, 0, .035, 12, N); vaso(sp, u + .12, v + .05, 1.06, 1); vaso(sp, u - .1, v + .1, 1.06, 2); vaso(sp, u, v - .15, 1.06, 5); };
  for (const [u0, u1, v0, v1] of [[13.3, 15.38, 10.2, 11.5], [13.3, 15.38, 13.4, 15], [13.3, 15.38, 16, 17.6]]) { s.caja(14.9, u1, v0, v1, 0, .42, N); s.caja(15.2, u1, v0, v1, .42, .95, N); for (const v of [v0, v1]) { sg.cara([u0, v, .06], [u1, v, .06], [u1, v, 1.02], [u0, v, 1.02], GR, { h: [0, -1, 0] }); s.barra([u0, v, 1.04], [u1, v, 1.04], .05, .05, N2); s.barra([u0, v, 0], [u0, v, 1.04], .05, .05, N2); } mesaD(14.35, (v0 + v1) / 2); }
  for (const v of [15.2, 17.2]) { s.caja(U0 + .02, 2.62, v - .7, v + .7, 0, .42, N); s.caja(U0 + .02, 2.3, v - .7, v + .7, .42, .95, N); mesaD(3.2, v); } mesaD(6.9, 8.4);
  /* la gente: pista llena, con un pasillo libre desde la puerta y otro hacia la barra */
  let k = 0; for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { const u = 5.6 + i * .86 + (j % 2) * .4 + (R() - .5) * .34, v = 17 - j * .76 + (R() - .5) * .3; if (R() < .2 || [[5.2, 14.2], [12.9, 14.2]].some(q => Math.hypot(q[0] - u, q[1] - v) < .45) || u > 13) continue; persona(sb, u, v, 0, Math.PI / 2 + (R() - .5) * .9, k++ + 1, 'baila'); }
  for (const [u, v, a, n, p] of [[14.98, 10.7, Math.PI, 3, 's'], [15, 11.15, Math.PI, 8, 's'], [15, 14, Math.PI, 5, 's'], [15, 14.6, Math.PI, 12, 's'], [14, 13.8, .4, 9, 'b'], [15, 16.6, Math.PI, 7, 's'], [2.55, 15.2, 0, 11, 's'], [2.55, 17.1, 0, 4, 's'], [3.8, 15.4, Math.PI, 19, 'b'], [3.85, 17.4, 2.9, 16, 'b'], [9.7, 8.75, -Math.PI / 2, 22, 'b'], [10.5, 8.8, -1.3, 23, 'p'], [12.4, 8.75, -1.8, 26, 'p'], [6.4, 8.8, -.6, 30, 'b'], [7.4, 8.9, 3.8, 31, 'b'], [11.5, 11.7, 1.9, 33, 'b'], [10.6, 11.3, .8, 36, 'b']]) persona(p === 'b' ? sb : sp, u, v, 0, a, n, p === 's' ? 'sienta' : p === 'b' ? 'baila' : 'pie', .5);
}

/* ───────── alrededor: el patio del oriente y las casas del norte ───────── */
function vecinos(K) {
  const casas = [];
  const { O, tn, tc, tp, mata, calca, mDec, pie } = K, B4 = vis('#e4e2da');
  /* oriente: gradas, puerta del mural, muro blanco y jardincito cercado */
  { const u0 = 15.6, u1 = 20.9, z0 = Math.min(pie(18, 0), pie(20, 0)); tn.caja(u0, u1, 5.6, 5.8, z0 - .6, z0 + 3.9, B4); tn.caja(u0, u1, 5.5, 5.9, z0 + 3.9, z0 + 3.98, vis('#8a4a36')); tn.caja(u1 - .2, u1, .2, 5.6, z0 - .6, z0 + 1.1, B4); casas.push([u0, u1, 5.55, 5.85, z0 - .6, z0 + 3.95], [u1 - .2, u1, .2, 5.6, z0 - .6, z0 + 1.1], [17.8, u1, 0, .2, z0 - .5, z0 + 1.5], [17.8, 18, .2, 4.4, z0 - .5, z0 + 1.5]); for (let j = 0; j < 3; j++) casas.push([15.85, 17.4, 3.9 + j * .32, 5.6, z0 - .2, z0 + .17 * (j + 1)]); calca(mDec, 'mural', [16.6, 5.585], [0, -1], 1.05, 2.2, z0 + .52);
    for (let j = 0; j < 3; j++) tc.caja(15.85, 17.4, 3.9 + j * .32, 5.6, z0 - .2, z0 + .17 * (j + 1), CONC, { sin: 'b' }); tc.caja(u0, 17.8, .2, 5.6, z0 - .3, z0 + .015, CONC, { sin: 'bnseo' }); tn.caja(17.8, u1, 0, .2, z0 - .5, z0 + .7, B4); tn.caja(17.8, 18, .2, 4.4, z0 - .5, z0 + .7, B4); for (let u = 17.95; u < u1; u += .16) tn.caja(u - .01, u + .01, .09, .11, z0 + .7, z0 + 1.55, NEG); for (let v = .4; v < 4.4; v += .16) tn.caja(17.89, 17.91, v - .01, v + .01, z0 + .7, z0 + 1.55, NEG); tn.caja(17.8, u1, .08, .12, z0 + 1.52, z0 + 1.56, NEG); tn.caja(17.88, 17.92, .1, 4.4, z0 + 1.52, z0 + 1.56, NEG);
    for (const [u, v] of [[18.8, 1.2], [20, 2.4], [19, 3.6], [20.2, .9], [18.7, 2.5]]) { mata(tp, u, v, z0, 14, .8, 1.5, .05, (u * 77) | 0); } }
  /* casa blanca de dos pisos, con el hastial a la calle 2 y su cerca de flores caladas */
  { const u0 = 2.6, u1 = 10.1, v0 = 20, v1 = 33.8, zb = Math.min(pie(2.6, 22), pie(2.6, 33)), z1 = zb + 5.5, vm = (v0 + v1) / 2, zr = z1 + 2.5, tk = 2.4, q = (u, v, z) => { const r = P(u, v); return [r[0], r[1], ZP + z]; }; tn.caja(u0, u1, v0, v1, zb - .8, z1, B4, { sin: 'ab' }); for (const [u, h] of [[u0, -1], [u1, 1]]) tn.cara([u, v0, z1], [u, v1, z1], [u, vm, zr], [u, vm, zr], B4, { h: [h, 0, 0] });
    const BT = O.buf(O.T.teja, true), a = u0 - .6, b = u1 + .3, sl = 7.6 / tk, d = .18; BT.quad(q(a, v0 - .5, z1 - d), q(b, v0 - .5, z1 - d), q(b, vm, zr + .05), q(a, vm, zr + .05), [a / tk, 0, b / tk, 0, b / tk, sl, a / tk, sl]); BT.quad(q(b, v1 + .5, z1 - d), q(a, v1 + .5, z1 - d), q(a, vm, zr + .05), q(b, vm, zr + .05), [b / tk, 0, a / tk, 0, a / tk, sl, b / tk, sl]); tn.tubo([a, vm, zr + .08], [b, vm, zr + .08], .1, .1, 6, vis('#9a5a3c'));
    for (const v of [22.6, 26, 29.4]) { calca(mDec, v === 26 ? 'va' : 'vb', [u0 - .02, v], [-1, 0], 1.8, 1.5, zb + 3.5); } calca(mDec, 'va', [u0 - .02, 23], [-1, 0], 1.8, 1.5, zb + 1); calca(mDec, 'puerta', [u0 - .02, 26.6], [-1, 0], 1.1, 2.25, zb + .1); calca(mDec, 'vb', [u0 - .02, 30.4], [-1, 0], 1.8, 1.5, zb + 1); tn.caja(u0 - .9, u0, v0, v1, zb + 2.85, zb + 2.97, B4);
    const uf = -1.3; casas.push([u0, u1, v0, v1, zb - .8, z1], [uf, uf + .14, v0, 26, zb - .5, zb + 1.86], [uf, uf + .14, 27.4, v1, zb - .5, zb + 1.86], [uf, u0, v0, v1, zb - .3, zb + .01]); tn.caja(uf, uf + .14, v0, 26, zb - .5, zb + .8, B4); tn.caja(uf, uf + .14, 27.4, v1, zb - .5, zb + .8, B4); for (let v = v0 + .5; v < v1; v += .95) { if (v > 25.6 && v < 27.8) continue; for (let k = 0; k < 8; k++) { const w = k / 8 * 6.2832; tn.caja(uf - .012, uf, v + Math.cos(w) * .2 - .07, v + Math.cos(w) * .2 + .07, zb + .4 + Math.sin(w) * .2 - .07, zb + .4 + Math.sin(w) * .2 + .07, vis('#6e6a62')); } }
    for (let v = v0 + .1; v < v1; v += .17) { if (v > 26 && v < 27.4) continue; tn.caja(uf + .06, uf + .085, v - .012, v + .012, zb + .8, zb + 1.9, vis('#f0efea'), { p: 9 }); } for (const [x, y] of [[v0, 26], [27.4, v1]]) tn.caja(uf + .05, uf + .095, x, y, zb + 1.8, zb + 1.86, vis('#f0efea')); for (const v of [21.4, 24, 29, 31.6]) mata(tp, .6, v, zb, 14, .8, 1.3, .06, (v * 31) | 0); tc.caja(uf, u0, v0, v1, zb - .3, zb + .01, CONC, { sin: 'bnseo' }); }
  /* cuerpos bajos de atrás */
  for (const [u0, u1, v0, v1, h] of [[10.1, 16, 19.95, 31, 3.4], [16, 30.7, 27.25, 34.9, 3.8]]) { const z = Math.min(pie(u0, v0), pie(u1, v1), pie(u1, v0)), q = (u, v, w) => { const r = P(u, v); return [r[0], r[1], ZP + w]; }, tk = 2.4, zt = z + h, largo = u1 - u0 > v1 - v0, r = Math.min(u1 - u0, v1 - v0) / 2 * .34; casas.push([u0, u1, v0, v1, z - 1, zt]); tn.caja(u0, u1, v0, v1, z - 1, zt, vis('#cfc6b2'), { sin: 'ab' }); const BT = O.buf(O.T.fib, true), e = .3;
    if (largo) { const vm = (v0 + v1) / 2; BT.quad(q(u0 - e, v0 - e, zt), q(u1 + e, v0 - e, zt), q(u1 + e, vm, zt + r), q(u0 - e, vm, zt + r), [u0 / tk, 0, u1 / tk, 0, u1 / tk, 1.6, u0 / tk, 1.6]); BT.quad(q(u1 + e, v1 + e, zt), q(u0 - e, v1 + e, zt), q(u0 - e, vm, zt + r), q(u1 + e, vm, zt + r), [u1 / tk, 0, u0 / tk, 0, u0 / tk, 1.6, u1 / tk, 1.6]); for (const u of [u0, u1]) tn.cara([u, v0, zt], [u, v1, zt], [u, vm, zt + r], [u, vm, zt + r], vis('#cfc6b2'), { h: [u === u0 ? -1 : 1, 0, 0] }); }
    else { const um = (u0 + u1) / 2; BT.quad(q(u0 - e, v1 + e, zt), q(u0 - e, v0 - e, zt), q(um, v0 - e, zt + r), q(um, v1 + e, zt + r), [v1 / tk, 0, v0 / tk, 0, v0 / tk, 1.3, v1 / tk, 1.3]); BT.quad(q(u1 + e, v0 - e, zt), q(u1 + e, v1 + e, zt), q(um, v1 + e, zt + r), q(um, v0 - e, zt + r), [v0 / tk, 0, v1 / tk, 0, v1 / tk, 1.3, v0 / tk, 1.3]); for (const v of [v0, v1]) tn.cara([u0, v, zt], [u1, v, zt], [um, v, zt + r], [um, v, zt + r], vis('#cfc6b2'), { h: [0, v === v0 ? -1 : 1, 0] }); } }
  /* tabla de la zona azul sobre la calle 2 */
  { const u = -2.6, v = 9, z = pie(u, v); tn.cil(u, v, .03, .03, z - .3, z + 2.7, 8, ACE); calca(mDec, 'azul', [u - .035, v], [-1, 0], .5, .7, z + 2); }
  return casas;
}
