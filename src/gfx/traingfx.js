/* El TGV M como modelo 3D, sobre fotos de las ramas 997 y 1402 (Wikimedia Commons). Motriz: morro en cuña —capó tendido, frente romo y ancho
   con su trampilla, máscara negra del parabrisas hasta la punta, faros rasgados dentro de la máscara, ventanilla de cabina en «ojo» y carenado
   gris que sube detrás del frente—, persianas de ventilación en los hombros del techo y dos pantógrafos. Remolques de dos pisos con ventanas
   sueltas de esquinas redondas, una puerta carmillón por costado y pasos de rueda en los extremos, porque la rama es articulada: los remolques
   comparten bogie bajo cada fuelle (sim.js). Ejes del coche: x adelante, y a la izquierda, z arriba. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { cars, poses, bogies, bposes, S, LT, LP, GAPC, BOGF, BOGR, BOGE } from '../sim.js';
import { tunAt } from '../track.js';
import { G, reflejo } from './scene.js';
import { halfW, WIN } from './interior.js';

const HALF = [[0, .30], [1.16, .30], [1.36, .46], [1.45, .86], [1.455, 1.6], [1.455, 2.5], [1.45, 3.08], [1.38, 3.56], [1.16, 4.02], [.72, 4.25], [0, 4.32]], TOP = 4.32, BOT = .30;
const TOPM = 4.2, E = LT / 2, XT = LP / 2, ARC = 1.08, EJE = 1.43;   /* techo de la motriz, medio remolque, punta del morro, alto del paso de rueda, medio empate del bogie */
const RING = []; for (let k = 0; k < HALF.length; k++) RING.push([-HALF[k][0], HALF[k][1]]); for (let k = HALF.length - 2; k > 0; k--) RING.push([HALF[k][0], HALF[k][1]]);   /* de abajo-centro, por la derecha... cierra en abajo-centro */
const NR = RING.length, LOW = [17, 18, 19, 0, 1, 2, 3];
export const TR = { group: null, cars: [], bogies: [], wheels: [], mats: {}, refl: [], tri: 0 };

/* punto k del contorno en una sección: o la sección trae sus puntos (r.P, el morro), o es el perfil del coche a escala, r = [x, ancho, techo,
   fondo, corte]; el corte aplana por abajo (pasos de rueda) */
const rp = (r, k) => { if (r.P) return [r[0], r.P[k][0], r.P[k][1]]; const sc = (r[2] - r[3]) / (TOP - BOT); let z = r[3] + (RING[k][1] - BOT) * sc; if (r[4] && z < r[4]) z = r[4]; return [r[0], RING[k][0] * r[1], z]; };
const ringAt = (R, x) => { let i = 0; while (i < R.length - 2 && x > R[i + 1][0]) i++; const a = R[i], b = R[i + 1], t = clamp((x - a[0]) / (b[0] - a[0] || 1), 0, 1), o = [x]; o.P = RING.map((_, k) => { const p = rp(a, k), q = rp(b, k); return [lerp(p[1], q[1], t), lerp(p[2], q[2], t)]; }); return o; };
const rowsIn = (R, x0, x1) => [ringAt(R, x0), ...R.filter(r => r[0] > x0 + .02 && r[0] < x1 - .02), ringAt(R, x1)];
const geo = (pos, idx, nor, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g; };
function loft(rings, capA, capB) {
  const pos = [], idx = [];
  for (const r of rings) for (let k = 0; k < NR; k++) { const p = rp(r, k); pos.push(p[0], p[1], p[2]); }
  for (let q = 0; q < rings.length - 1; q++) for (let e = 0; e < NR; e++) { const a = q * NR + e, b = q * NR + (e + 1) % NR, c = b + NR, d = a + NR; idx.push(a, c, b, a, d, c); }
  const cap = (q, flip) => { const base = pos.length / 3, r = rings[q]; let zc = 0; for (let k = 0; k < NR; k++) zc += rp(r, k)[2] / NR; pos.push(r[0], 0, zc); for (let e = 0; e < NR; e++) { const a = q * NR + e, b = q * NR + (e + 1) % NR; if (flip) idx.push(base, a, b); else idx.push(base, b, a); } };
  if (capA) cap(0, true); if (capB) cap(rings.length - 1, false);
  return geo(pos, idx);
}
/* curva suave y sin rebotes por unos puntos [d, valor] (interpolación monótona) */
function curva(P) {
  const n = P.length, h = [], m = [], t = new Array(n); for (let i = 0; i < n - 1; i++) { h.push(P[i + 1][0] - P[i][0]); m.push((P[i + 1][1] - P[i][1]) / h[i]); }
  t[0] = m[0]; t[n - 1] = m[n - 2]; for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / m[i - 1] + (h[i] + 2 * h[i - 1]) / m[i]);
  return d => { if (d <= P[0][0]) return P[0][1]; if (d >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (d > P[i + 1][0]) i++; const s = (d - P[i][0]) / h[i], s2 = s * s, s3 = s2 * s;
    return P[i][1] * (2 * s3 - 3 * s2 + 1) + h[i] * t[i] * (s3 - 2 * s2 + s) + P[i + 1][1] * (3 * s2 - 2 * s3) + h[i] * t[i + 1] * (s3 - s2); };
}
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const cyl = (r, h, x, y, z, ax, seg) => { const g = new THREE.CylinderGeometry(r, r, h, seg || 14); if (ax === 'z') g.rotateX(Math.PI / 2); else if (ax === 'x') g.rotateZ(Math.PI / 2); g.translate(x, y, z); return g; };
const bar = (x0, z0, x1, z1, w, t, y) => { const l = Math.hypot(x1 - x0, z1 - z0), g = new THREE.BoxGeometry(l, w, t); g.rotateY(-Math.atan2(z1 - z0, x1 - x0)); g.translate((x0 + x1) / 2, y || 0, (z0 + z1) / 2); return g; };
const barra = (p, q, w) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), g = new THREE.BoxGeometry(l, w, w); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize())); g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return g; };
function merge(list) {
  let nv = 0, ni = 0; const uvs = list.every(g => g.attributes.uv); for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = uvs ? new Float32Array(nv * 2) : null, idx = new Uint32Array(ni); let vo = 0, io = 0;
  for (const g of list) { pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3); if (uvs) uv.set(g.attributes.uv.array, vo * 2); const ia = g.index.array; for (let k = 0; k < ia.length; k++) idx[io + k] = ia[k] + vo; vo += g.attributes.position.count; io += ia.length; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (uvs) m.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); m.setIndex(new THREE.BufferAttribute(idx, 1)); return m;
}
const cruz = (a, b) => { const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }, resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/* el punto (fila q, contorno k) de unas secciones, sacado `off` hacia fuera por la normal de la carrocería */
const fuera = (rows, q, k, off) => { const p = rp(rows[q], k), n = cruz(resta(rp(rows[Math.min(rows.length - 1, q + 1)], k), rp(rows[Math.max(0, q - 1)], k)), resta(rp(rows[q], (k + 1) % NR), rp(rows[q], (k + NR - 1) % NR))); return [p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off]; };
/* piel: un parche que sigue la carrocería entre varias secciones y varios puntos del contorno, un pelo por fuera (pintura, cristales, carenado).
   Con su y sv lleva además coordenadas de textura (a lo largo y alrededor, en vueltas por metro) */
function skin(list, rows, ks, off, su, sv) {
  const pos = [], idx = [], uv = su ? [] : null, nk = ks.length;
  for (let q = 0; q < rows.length; q++) { let arc = 0, prev = null; for (const k of ks) { const p = fuera(rows, q, k, off); if (prev) arc += Math.hypot(p[1] - prev[1], p[2] - prev[2]); prev = p; pos.push(p[0], p[1], p[2]); if (uv) uv.push(p[0] * su, arc * sv); } }
  for (let q = 0; q < rows.length - 1; q++) for (let e = 0; e < nk - 1; e++) { const a = q * nk + e, b2 = a + 1, c = b2 + nk, d = a + nk; idx.push(a, c, b2, a, d, c); }
  list.push(geo(pos, idx, null, uv));
}
/* la carrocería como superficie continua: sección x y contorno k con decimales (k crece de abajo-centro por la derecha y vuelve por la izquierda) */
const surf = (R, x, k) => { const r = ringAt(R, x), k0 = Math.floor(k), f = k - k0, a = rp(r, ((k0 % NR) + NR) % NR), b = rp(r, (k0 + 1) % NR); return [x, lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; };
const sobre = (R, x, k, off) => { const p = surf(R, x, k), n = cruz(resta(surf(R, x + .04, k), surf(R, x - .04, k)), resta(surf(R, x, k + .2), surf(R, x, k - .2))); return [p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off]; };
/* parche redondeado sobre la carrocería (óptica, ventanilla): centro (x, k), semiejes (a en metros a lo largo, b en puntos de contorno) y exponente */
function parche(list, R, cx, ck, a, b, e, off, n) {
  const pos = [], idx = [], N = n || 28, put = (x, k) => { const p = sobre(R, x, k, off); pos.push(p[0], p[1], p[2]); };
  put(cx, ck); for (const q of [.5, 1]) for (let i = 0; i < N; i++) { const f = i / N * Math.PI * 2, c = Math.cos(f), s = Math.sin(f); put(cx + a * q * Math.sign(c) * Math.abs(c) ** (2 / e), ck + b * q * Math.sign(s) * Math.abs(s) ** (2 / e)); }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; idx.push(0, 1 + i, 1 + j, 1 + i, 1 + N + i, 1 + N + j, 1 + i, 1 + N + j, 1 + j); }
  list.push(geo(pos, idx));
}
/* tira rasgada sobre la carrocería, de (x0, k0) a (x1, k1), de media anchura w en metros y con las puntas afiladas: las ópticas del morro */
function tira(list, R, x0, k0, x1, k1, w, off) {
  const pos = [], idx = [], n = 10, xm = (x0 + x1) / 2, km = (k0 + k1) / 2, pa = surf(R, xm, km - .5), pb = surf(R, xm, km + .5), mk = Math.hypot(pa[1] - pb[1], pa[2] - pb[2]) || 1;   /* metros por punto de contorno */
  const dx = x1 - x0, dk = (k1 - k0) * mk, l = Math.hypot(dx, dk), px = -dk / l, pk = dx / l;
  for (let i = 0; i <= n; i++) { const t = i / n, h = w * Math.sin(Math.PI * (.06 + .88 * t)) ** .6; for (const sg of [-1, 1]) { const p = sobre(R, lerp(x0, x1, t) + px * h * sg, lerp(k0, k1, t) + pk * h * sg / mk, off); pos.push(p[0], p[1], p[2]); } }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 3, a + 1, a, a + 2, a + 3); }
  list.push(geo(pos, idx));
}
/* rótulo: una rejilla con textura pegada a la carrocería; `izq` lo voltea para que se lea desde el costado izquierdo */
function rotulo(R, x0, x1, k0, k1, off, izq) {
  const pos = [], uv = [], idx = [], nu = 6, nv = 4;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = sobre(R, lerp(x0, x1, i / nu), lerp(k0, k1, j / nv), off); pos.push(p[0], p[1], p[2]); uv.push(izq ? 1 - i / nu : i / nu, izq ? 1 - j / nv : j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = b + nu + 1, d = a + nu + 1; idx.push(a, b, c, a, c, d); }
  return geo(pos, idx, null, uv);
}
/* rectángulo sobre el costado plano del coche (y = ±1.464), mirando hacia fuera */
function sidePanel(list, x0, x1, z0, z1, sgn, y) { const Y = (y || 1.464) * sgn; list.push(geo([x0, Y, z0, x1, Y, z0, x1, Y, z1, x0, Y, z1], sgn > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], [0, sgn, 0, 0, sgn, 0, 0, sgn, 0, 0, sgn, 0])); }
/* ventana de esquinas redondas que sigue la curva de la caja: el cristal y, por debajo, su junta negra */
function ventana(gl, fr, x0, x1, z0, z1, sg, r) {
  const una = (list, xa, xb, za, zb, rr, off) => {
    const zs = [za, za + rr * .3, za + rr]; for (const z of [3.08, 3.3, 3.56]) if (z > za + rr + .03 && z < zb - rr - .03) zs.push(z); zs.push(zb - rr, zb - rr * .3, zb);
    const pos = [], nor = [], idx = [];
    for (const z of zs) { const dz = Math.min(z - za, zb - z), ins = dz < rr ? rr - Math.sqrt(Math.max(0, rr * rr - (rr - dz) * (rr - dz))) : 0, y = (halfW(z) + off) * sg, dy = halfW(z + .02) - halfW(z - .02), l = Math.hypot(dy, .04); pos.push(xa + ins, y, z, xb - ins, y, z); nor.push(0, sg * .04 / l, -dy / l, 0, sg * .04 / l, -dy / l); }
    for (let i = 0; i < zs.length - 1; i++) { const a = i * 2, b = a + 1, c = a + 3, d = a + 2; if (sg > 0) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); }
    list.push(geo(pos, idx, nor));
  };
  una(fr, x0 - .045, x1 + .045, z0 - .045, z1 + .045, r + .045, .005); una(gl, x0, x1, z0, z1, r, .012);
}
/* rotulación de un costado: un lienzo con dos filas (arriba el lado izquierdo, abajo el derecho, cada uno dibujado para leerse desde fuera)
   sobre un panel plano pegado a la chapa. dibuja(R, T, C, lado): R rectángulo en metros, T texto, C contexto con X() y Z() */
function livery(x0, x1, z0, z1, pxm, draw) {
  const w = Math.round((x1 - x0) * pxm), h = Math.round((z1 - z0) * pxm), cv = document.createElement('canvas'); cv.width = w; cv.height = h * 2; const c = cv.getContext('2d');
  for (const side of [0, 1]) { const X = x => (side ? x - x0 : x1 - x) * pxm, Z = z => side * h + (z1 - z) * pxm;
    const R = (xa, xb, za, zb, fill, rad) => { const px = Math.min(X(xa), X(xb)), py = Math.min(Z(za), Z(zb)), pw = Math.abs(X(xb) - X(xa)), ph = Math.abs(Z(zb) - Z(za)); c.fillStyle = fill; if (rad) { c.beginPath(); c.roundRect(px, py, pw, ph, rad * pxm); c.fill(); } else c.fillRect(px, py, pw, ph); };
    const T = (str, x, z, hm, fill, wt, al) => { c.fillStyle = fill; c.font = `${wt || 700} ${Math.round(hm * pxm)}px "Barlow Condensed","Arial Narrow",sans-serif`; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(str, X(x), Z(z)); return c.measureText(str).width / pxm; };
    const marco = (xa, xb, za, zb, rad, col, lw) => { c.strokeStyle = col; c.lineWidth = lw || 2; c.beginPath(); c.roundRect(Math.min(X(xa), X(xb)), Z(zb), Math.abs(X(xb) - X(xa)), Z(za) - Z(zb), rad * pxm); c.stroke(); };
    c.save(); c.beginPath(); c.rect(0, side * h, w, h); c.clip(); draw(R, T, { c, X, Z, pxm, side, marco }); c.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  const pos = [], nor = [], uv = [], idx = []; for (const sg of [1, -1]) { const Y = 1.4612 * sg, o = pos.length / 3, v0 = sg > 0 ? .5 : 0; pos.push(x0, Y, z0, x1, Y, z0, x1, Y, z1, x0, Y, z1); for (let k = 0; k < 4; k++) nor.push(0, sg, 0); if (sg > 0) uv.push(1, v0, 0, v0, 0, v0 + .5, 1, v0 + .5); else uv.push(0, v0, 1, v0, 1, v0 + .5, 0, v0 + .5); idx.push(...(sg > 0 ? [o, o + 2, o + 1, o, o + 3, o + 2] : [o, o + 1, o + 2, o, o + 2, o + 3])); }
  const m = new THREE.MeshPhysicalMaterial({ map: t, transparent: true, alphaTest: .03, depthWrite: false, roughness: .3, metalness: .04, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1 }); TR.refl.push(m);
  return new THREE.Mesh(geo(pos, idx, nor, uv), m);
}
const CARM = '#d6164a', NEGRO = '#191b20', GRIS = '#4a4f58', LINEA = 'rgba(30,34,40,.3)';
const logo = (T, x, z, h) => { const w1 = T('TGV', x, z, h, NEGRO, 800, 'center'); T('INOUI', x, z - h * .86, h * .62, CARM, 600, 'center'); return w1; };
/* costado de un remolque: la puerta carmillón (una por costado) con su ventana, umbral y botón, cifra de clase, letrero de destino, trampillas
   de equipos sobre los bogies y el logotipo en el otro extremo. El remolque de extremo (fin) lo lleva todo al revés: la puerta, hacia el bogie
   compartido, y el logotipo sobre su bogie propio */
function liveryTrailer(fin, first) {
  const m = fin ? -1 : 1, xa = fin ? -6.45 : 5.45, xb = xa + 1, pasos = fin ? [[-E, -E + 2.1], [BOGE - 2.2, BOGE + 2.2]] : [[-E, -E + 2.1], [E - 2.1, E]];
  return livery(-E + .1, E - .1, .86, 2.86, 166, (R, T, { c, X, Z, pxm, marco }) => {
    R(xa - .05, xb + .05, .86, 2.77, 'rgba(40,42,48,.9)', .06); R(xa, xb, .86, 2.72, CARM, .05); R(xa, xb, .86, .92, '#e8c21f'); R(xa + .2, xb - .2, 1.6, 2.52, 'rgba(20,22,26,.9)', .06);
    const bx = m > 0 ? xa + .11 : xb - .11; c.fillStyle = '#eef2f4'; c.beginPath(); c.arc(X(bx), Z(1.3), .05 * pxm, 0, 7); c.fill(); c.fillStyle = '#19c26a'; c.beginPath(); c.arc(X(bx), Z(1.3), .032 * pxm, 0, 7); c.fill();
    c.strokeStyle = 'rgba(40,42,48,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(xa - .1), Z(2.84)); c.lineTo(X(xb + .1), Z(2.84)); c.stroke();   /* vierteaguas */
    const dx = m > 0 ? xa - .36 : xb + .36; T(first ? '1' : '2', dx, 2.44, .5, first ? '#b8891a' : GRIS, 800); R(dx - .2, dx + .2, 2.12, 2.15, first ? '#e8c21f' : 'rgba(0,0,0,0)');
    const lx = m > 0 ? xa - 1.4 : xb + 1.4; R(lx - .62, lx + .62, 2.3, 2.58, '#0c0d10', .03); T('MANIZALES', lx, 2.44, .17, '#ffb02e', 600);
    /* trampilla lisa junto a la puerta; al otro lado, la de la persiana y el logotipo encima */
    const t1 = m > 0 ? 8.2 : -8.2, t2 = fin ? BOGE : -8.3; marco(t1 - .6, t1 + .6, 1.22, 2.02, .09, LINEA);
    marco(t2 - .62, t2 + .62, 1.24, 1.98, .09, LINEA); R(t2 - .36, t2 + .36, 1.4, 1.82, '#2a2d33', .02); c.fillStyle = 'rgba(160,166,176,.55)'; for (let z = 1.44; z < 1.8; z += .04) c.fillRect(Math.min(X(t2 - .33), X(t2 + .33)), Z(z), .66 * pxm, 2);
    logo(T, t2, 2.52, .27); T('F-SNCF  93 87 0310 0' + (fin ? '1' : '4') + (first ? '1' : '7') + '-' + (fin ? 2 : 5), t2, 1.12, .055, GRIS, 500);
    c.fillStyle = 'rgba(30,34,40,.14)'; for (const x of [-3.72, 3.72]) c.fillRect(X(x) - 1, Z(2.86), 2, Z(1.98) - Z(2.86));   /* juntas de chapa */
    for (const [pa, pb] of pasos) c.clearRect(Math.min(X(pa), X(pb)), Z(1.1), (pb - pa) * pxm, Z(.86) - Z(1.1));   /* nada cuelga sobre los pasos de rueda */
  });
}
/* costado de la motriz: puerta de cabina alta con su ventana y pasamanos, logotipo, matrícula, registros y el triángulo de alta tensión */
function liveryPower() {
  return livery(-XT + .12, 4.95, .86, 3.1, 200, (R, T, { c, X, Z, pxm, marco }) => {
    for (const [xa, xb, za, zb] of [[-8.5, -6.9, 1.0, 2.18], [-6.7, -5.9, 1.0, 2.18], [1.2, 2.5, 1.0, 2.18], [-1.0, .6, 1.0, 1.5]]) marco(xa, xb, za, zb, .05, 'rgba(30,34,40,.22)');
    logo(T, -3.3, 2.0, .56); R(-8.2, -7.3, 2.42, 2.78, NEGRO, .05); T('SNCF', -7.75, 2.6, .25, '#f4f4f4', 800); T('TGV M · 1007', 1.85, 2.56, .15, GRIS, 600); T('RISARALDA – CALDAS', 1.85, 2.36, .09, GRIS, 500);
    marco(3.9, 4.55, 1.23, 3.06, .07, 'rgba(30,34,40,.7)', 3); R(4.02, 4.43, 2.22, 2.78, 'rgba(20,22,26,.9)', .06); R(4.12, 4.33, 1.62, 1.74, 'rgba(120,126,134,.8)', .02);   /* puerta de cabina, con su manilla */
    for (const x of [3.7, 4.75]) { R(x - .045, x + .045, 1.45, 2.92, 'rgba(70,74,82,.5)', .04); R(x - .012, x + .012, 1.52, 2.85, '#9aa0a8', .01); }   /* pasamanos en su rebaje */
    c.fillStyle = '#f2c81e'; c.beginPath(); c.moveTo(X(-.3), Z(2.72)); c.lineTo(X(-.48), Z(2.44)); c.lineTo(X(-.12), Z(2.44)); c.closePath(); c.fill(); T('!', -.3, 2.54, .17, NEGRO, 800);
  });
}
/* matrícula del morro, detrás de la trampilla, como en las ramas de verdad */
function matricula() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#1b1d22'; c.font = '800 80px "Barlow Condensed","Arial Narrow",sans-serif'; c.fillText('1007', 128, 46); c.fillStyle = '#5a5f68'; c.font = '600 30px "Barlow Condensed","Arial Narrow",sans-serif'; c.fillText('TGV 21007', 128, 104);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/* persiana de los hombros del techo: lamas a lo largo y un montante cada tanto */
function persiana() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = '#c3c7cc'; c.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 16) { c.fillStyle = '#33363c'; c.fillRect(0, y, 64, 6); c.fillStyle = '#f1f3f5'; c.fillRect(0, y + 6, 64, 2); } c.fillStyle = '#878b92'; c.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/* bogie de 3 m de empate: largueros acodados, traviesas, cajas de grasa, muelles y amortiguadores. tipo 0 portador compartido (con las balonas
   en que descansan los dos coches, los amortiguadores antilazo y la corona del fuelle) · 1 motor (cajas de engranajes) · 2 portador de extremo */
function bogieGeo(tipo) {
  const D = [], St = [], D2 = [], S2 = [];
  for (const y of [-1.02, 1.02]) { D.push(box(1.5, .17, .26, 0, y, .5), bar(.75, .5, 1.3, .66, .17, .2, y), bar(-.75, .5, -1.3, .66, .17, .2, y), box(.5, .17, .2, 1.52, y, .66), box(.5, .17, .2, -1.52, y, .66));
    for (const x of [-1.1, 1.1]) { D.push(box(.36, .24, .3, x, y, .46)); St.push(cyl(.1, .24, x, y, .78, 'z', 10), cyl(.045, .5, x + (x > 0 ? .34 : -.34), y * 1.06, .62, 'z', 8)); }
    St.push(cyl(.27, .22, 0, y * .93, .76, 'z', 16), bar(-.2, .62, .95, .74, .06, .06, y * 1.13)); }
  D.push(box(.34, 2.0, .22, 0, 0, .56), cyl(.07, 2.0, 1.72, 0, .62, 'y', 8), cyl(.07, 2.0, -1.72, 0, .62, 'y', 8), box(1.5, 1.5, .1, 0, 0, .86));
  if (tipo === 1) for (const x of [-1.1, 1.1]) D.push(box(.5, .34, .56, x + (x > 0 ? -.42 : .42), .5, .48), cyl(.26, .8, x + (x > 0 ? -.55 : .55), -.1, .5, 'y', 14));
  else { for (const y of [-.98, .98]) { D2.push(cyl(.3, .26, 0, y, 1.0, 'z', 16)); S2.push(cyl(.34, .04, 0, y, 1.15, 'z', 16), cyl(.34, .04, 0, y, .86, 'z', 16)); }
    for (const y of [-1.25, 1.25]) { S2.push(cyl(.05, 1.7, 0, y, .82, 'x', 8)); D2.push(cyl(.075, .8, -.2, y, .82, 'x', 10), box(.14, .1, .22, .92, y * .97, .82), box(.14, .1, .22, -.92, y * .97, .82)); }
    if (tipo === 0) D2.push(box(.62, 1.0, .44, 0, 0, 1.1), cyl(.42, .16, 0, 0, 1.34, 'z', 16)); }
  const k = EJE / 1.1, dark = merge(D).scale(k, 1, 1), steel = merge(St).scale(k, 1, 1); dark.computeVertexNormals(); steel.computeVertexNormals();   /* el bastidor, estirado al empate real */
  return { dark: merge([dark, ...D2]), steel: merge([steel, ...S2]) };
}
/* eje montado: dos ruedas con pestaña y cubo, el eje y tres discos de freno; gira entero */
const wheelset = () => { const L = [cyl(.085, 1.86, 0, 0, 0, 'y', 10)]; for (const y of [-.72, .72]) L.push(cyl(.46, .135, 0, y, 0, 'y', 28), cyl(.5, .03, 0, y - Math.sign(y) * .06, 0, 'y', 28), cyl(.17, .2, 0, y, 0, 'y', 12), box(.1, .15, .62, 0, y, 0), box(.62, .15, .1, 0, y, 0)); for (const y of [-.3, 0, .3]) L.push(cyl(.31, .05, 0, y, 0, 'y', 20)); return merge(L); };

/* ── remolque de dos pisos. El de extremo (fin) lleva un bogie propio hacia la motriz, en x = BOGE, y va con todo al revés ── */
function remolque(fin) {
  const R = [[-E, .96, TOP - .08, BOT + .04, ARC], [-E + .25, 1, TOP, BOT, ARC], [-E + 1.9, 1, TOP, BOT, ARC], [-E + 1.97, 1, TOP, BOT, .7], [-E + 2.05, 1, TOP, BOT]];   /* medio paso de rueda: el bogie va bajo el fuelle */
  if (fin) R.push([BOGE - 2.15, 1, TOP, BOT], [BOGE - 2.07, 1, TOP, BOT, .7], [BOGE - 2, 1, TOP, BOT, ARC], [BOGE + 2, 1, TOP, BOT, ARC], [BOGE + 2.07, 1, TOP, BOT, .7], [BOGE + 2.15, 1, TOP, BOT], [E - .25, 1, TOP, BOT], [E, .96, TOP - .08, BOT + .04]);
  else R.push([E - 2.05, 1, TOP, BOT], [E - 1.97, 1, TOP, BOT, .7], [E - 1.9, 1, TOP, BOT, ARC], [E - .25, 1, TOP, BOT, ARC], [E, .96, TOP - .08, BOT + .04, ARC]);
  const gl = [], fr = [], low = [], carm = [], roof = [], dark = [], steel = [], xa = fin ? -6.45 : 5.45, xb = xa + 1;
  skin(low, R, LOW, .006);   /* zócalo gris: toda la panza de la caja */
  for (const sg of [1, -1]) {
    for (let k = 0; k < WIN.n; k++) { const x0 = WIN.x0 + k * WIN.pitch; ventana(gl, fr, x0, x0 + WIN.w, WIN.z0, WIN.z1, sg, .13); if (k <= 5 && (k > 0 || !fin)) ventana(gl, fr, x0 + .08, x0 + WIN.w - .08, 1.16, 1.9, sg, .1); }   /* piso alto, y piso bajo donde no hay puerta */
    sidePanel(gl, xa + .22, xb - .22, 1.62, 2.5, sg, 1.468); skin(carm, [ringAt(R, xa), ringAt(R, xb)], sg > 0 ? [17, 18] : [2, 3], .011);   /* la puerta baja hasta el estribo */
    steel.push(box(1.1, .16, .05, (xa + xb) / 2, 1.43 * sg, .47), box(.03, .04, 1.1, xa - .1, 1.475 * sg, 1.75), box(.03, .04, 1.1, xb + .1, 1.475 * sg, 1.75));   /* estribo y pasamanos */
    roof.push(box(LT - 1.6, .05, .07, 0, .66 * sg, 4.27));   /* canalones */
  }
  for (const x of [-4.6, 4.6]) { roof.push(box(2.9, 1.5, .2, x, 0, 4.3)); dark.push(box(2.5, 1.1, .03, x, 0, 4.41)); for (let k = -4; k <= 4; k++) dark.push(box(.05, 1.1, .05, x + k * .28, 0, 4.42)); }   /* climatización con su rejilla */
  roof.push(box(4.6, .9, .1, 0, 0, 4.31), box(.9, 1.9, .16, -E + .5, 0, 4.2), box(.9, 1.9, .16, E - .5, 0, 4.2)); dark.push(box(.5, .06, .22, 1.4, 0, 4.45));   /* carenado, remates junto al fuelle y antena */
  dark.push(box(7.6, 2.3, .22, 0, 0, .21)); for (const x of [-2.6, 0, 2.6]) dark.push(box(1.8, 2.5, .16, x, 0, .2));   /* equipos bajo bastidor */
  return { geo: loft(R, true, true), low: merge(low), frame: merge(fr), glass: merge(gl), carm: merge(carm), roof: merge(roof), dark: merge(dark), steel: merge(steel) };
}

/* ── el morro, medido sobre una foto de perfil: d son los metros desde la punta. Línea de techo (ZT), fondo (ZB), media anchura en planta (WD),
   borde alto del carenado gris (ZF), hasta dónde sube el costado vertical (ZW) y lo redondo que es el hombro (NX: 2 elipse, más = más cajón) ── */
const ZT = curva([[0, 1.05], [.03, 1.11], [.08, 1.17], [.15, 1.23], [.3, 1.33], [.68, 1.57], [1.15, 1.89], [1.62, 2.21], [2.09, 2.52], [2.57, 2.84], [3.32, 3.30], [3.7, 3.50], [4.17, 3.74], [4.83, 4.03], [5.3, 4.15], [5.7, 4.19], [6.2, TOPM]]);
const ZB = curva([[0, .62], [.03, .57], [.08, .52], [.15, .47], [.25, .42], [.5, .36], [.9, .32], [1.4, BOT], [9, BOT]]);
const WD = curva([[0, .5], [.03, .66], [.08, .78], [.15, .87], [.25, .96], [.5, 1.06], [.9, 1.15], [1.5, 1.25], [2.3, 1.345], [3.2, 1.415], [4.0, 1.45], [4.4, 1.455], [9, 1.455]]);
const ZF = curva([[0, .66], [.15, .63], [.35, .67], [.8, .84], [1.5, 1.0], [2.3, 1.02], [3.2, .92], [4.2, .86], [9, .86]]);
const ZW = curva([[0, .88], [.3, 1.0], [1.5, 1.36], [2.2, 1.85], [3.0, 2.38], [3.6, 2.5], [4.4, 2.48], [5.6, 2.434], [9, 2.434]]);
const NX = curva([[0, 2.3], [1.5, 2.5], [3, 2.9], [4.4, 3.6], [5.6, 4.6], [9, 4.6]]);
const CUERPO = HALF.map(p => [p[0], BOT + (p[1] - BOT) * (TOPM - BOT) / (TOP - BOT)]), HOMBRO = [22, 45, 64, 79, 90].map(a => a * Math.PI / 180);
function seccionMorro(d) {
  const zt = ZT(d), zb = ZB(d), W = WD(d), zf = ZF(d), zw = ZW(d), e = 2 / NX(d), t = clamp((d - 4.4) / 1.2, 0, 1), s = t * t * (3 - 2 * t), x = XT - d, corte = x < BOGF + 2 ? .5 : x < BOGF + 2.15 ? .5 * (BOGF + 2.15 - x) / .15 : 0;
  const N = [[0, zb], [W * .78, zb], [W * .95, zb + (zf - zb) * .35], [W, zf], [W, (zf + zw) / 2], [W, zw], ...HOMBRO.map(a => [W * Math.max(0, Math.cos(a)) ** e, zw + (zt - zw) * Math.sin(a) ** e])];
  const H = N.map((p, j) => [lerp(p[0], CUERPO[j][0], s), Math.max(corte, lerp(p[1], CUERPO[j][1], s))]), r = [x]; r.P = [];   /* hacia atrás se funde con la sección del coche */
  for (let k = 0; k <= 10; k++) r.P.push([-H[k][0], H[k][1]]); for (let k = 9; k > 0; k--) r.P.push([H[k][0], H[k][1]]); return r;
}
/* lo que se refleja en la chapa y en los cristales: el cielo del juego, un suelo y una franja de cerros y ciudad en el horizonte (el entorno
   general de la escena es solo cielo, y con él el tren quedaba plano, sin línea de horizonte en la pintura) */
function entorno() {
  const sc = new THREE.Scene(), cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#a9b8ae'); g.addColorStop(.4, '#6c8462'); g.addColorStop(1, '#5a6152'); c.fillStyle = g; c.fillRect(0, 0, 1024, 64);
  let a = 7; const rnd = () => (a = a * 16807 % 2147483647) / 2147483647;
  for (let x = 0; x < 1024;) { const w = 6 + rnd() * 26, h = 4 + rnd() * rnd() * 34; if (rnd() < .72) { c.fillStyle = ['#c9c4b8', '#a9675a', '#d8d6cf', '#8f949a', '#b98a6a', '#e6e2d8'][Math.floor(rnd() * 6)]; c.fillRect(x, 50 - h, w, h + 14); } x += w + rnd() * 10; }
  c.fillStyle = '#77776e'; c.fillRect(0, 52, 1024, 12); c.globalCompositeOperation = 'destination-out'; const f = c.createLinearGradient(0, 0, 0, 14); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = f; c.fillRect(0, 0, 1024, 14);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping;
  TR.mHor = new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide, transparent: true }); TR.mSuelo = new THREE.MeshBasicMaterial({ color: 0x77776e });
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(9, 32, 16), G.skyMat), new THREE.Mesh(new THREE.CircleGeometry(9.2, 48).rotateX(-Math.PI / 2).translate(0, -.24, 0), TR.mSuelo), new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 1, 64, 1, true).translate(0, .26, 0), TR.mHor));
  return sc;
}
function reflejos() {
  if (TR.envDe === G.envAt) { if (TR.envR) TR.envR.paso(); return; } if (TR.envR && TR.envR.k >= 0) { TR.envR.paso(); return; } TR.envDe = G.envAt; const m = lerp(.05, 1, 1 - G.night); TR.mSuelo.color.setRGB(.19 * m, .19 * m, .165 * m); TR.mHor.color.setScalar(m);
  if (TR.envR) { TR.envR.pide(); TR.envR.paso(); return; } TR.envR = reflejo(TR.escena, .1, 12); for (const mt of TR.refl) mt.envMap = TR.envR.rt.texture;
}

export function buildTrain() {
  const M = TR.mats;
  M.body = new THREE.MeshPhysicalMaterial({ color: 0xf0f1f3, roughness: .3, metalness: .04, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1 });   /* blanco nacarado, con su barniz */
  M.grey = new THREE.MeshPhysicalMaterial({ color: 0x3f434a, roughness: .42, metalness: .25, clearcoat: .6, clearcoatRoughness: .2, envMapIntensity: .9 });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: .6, metalness: .4, envMapIntensity: .6 });
  M.goma = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: .85, metalness: 0, envMapIntensity: .35 });
  M.roof = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: .55, metalness: .35 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0x738090, roughness: .04, metalness: 1, envMapIntensity: 1.1, emissive: 0xffd9a0, emissiveIntensity: 0 });   /* vidrio tintado: de día es un espejo azulado */
  M.cab = new THREE.MeshPhysicalMaterial({ color: 0x46546a, roughness: .04, metalness: 1, envMapIntensity: 1.1 });   /* cristales de la cabina: más oscuros, y de noche a oscuras */
  M.carm = new THREE.MeshPhysicalMaterial({ color: 0xd6164a, roughness: .35, metalness: .1, clearcoat: .8, clearcoatRoughness: .1 });
  M.mask = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0f, roughness: .2, metalness: 0, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .55 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0x8c9098, roughness: .35, metalness: .9 });
  M.rej = new THREE.MeshStandardMaterial({ map: persiana(), color: 0xc4c8ce, roughness: .45, metalness: .6, envMapIntensity: .8 });
  M.ins = new THREE.MeshStandardMaterial({ color: 0xb9b3a4, roughness: .45 }); M.wheel = new THREE.MeshStandardMaterial({ color: 0x5b5f67, roughness: .5, metalness: .75, envMapIntensity: .6 });
  M.head = new THREE.MeshBasicMaterial({ color: 0xfff4d0, toneMapped: false }); M.tail = new THREE.MeshBasicMaterial({ color: 0xff2a22, toneMapped: false }); M.off = new THREE.MeshStandardMaterial({ color: 0x30333a, roughness: .25, metalness: .5 });
  M.num = new THREE.MeshStandardMaterial({ map: matricula(), transparent: true, alphaTest: .05, depthWrite: false, roughness: .4 });
  for (const k in M) if (M[k].isMeshStandardMaterial) TR.refl.push(M[k]);
  TR.escena = entorno();
  const mT = [remolque(false), remolque(true)];
  /* ── motriz: caja técnica y morro ── */
  const RP = [[-XT, .96, TOPM - .08, BOT + .04], [-XT + .25, 1, TOPM, BOT], [BOGR - 2.15, 1, TOPM, BOT], [BOGR - 2, 1, TOPM, BOT, .5], [BOGR + 2, 1, TOPM, BOT, .5], [BOGR + 2.15, 1, TOPM, BOT], [BOGF - 2.15, 1, TOPM, BOT], [BOGF - 2, 1, TOPM, BOT, .5]];   /* el faldón tapa medio bogie */
  for (const d of [5.6, 5.4, 5.1, 4.8, 4.5, 4.2, 3.9, 3.6, 3.3, 3.0, 2.7, 2.4, 2.1, 1.95, 1.8, 1.5, 1.25, 1.0, .75, .55, .38, .25, .15, .08, .03, 0]) RP.push(seccionMorro(d));
  const gP = loft(RP, true, true), glP = [], lowP = [], maskP = [], roofP = [], darkP = [], steelP = [], insP = [], rejP = [], lampL = [], lampR = [], lampT = [];
  skin(lowP, RP, LOW, .006);   /* carenado gris, que sube detrás del frente */
  skin(maskP, rowsIn(RP, XT - 4.42, XT - .015), [7, 8, 9, 10, 11, 12, 13], .012); for (const ks of [[6, 7], [13, 14]]) skin(maskP, rowsIn(RP, XT - .5, XT - .015), ks, .011);   /* máscara negra: del foco alto a la punta, donde abraza el frente */
  skin(glP, rowsIn(RP, XT - 3.85, XT - 2.2), [8, 9, 10, 11, 12], .028);   /* parabrisas */
  for (const k of [5.55, NR - 5.55]) { parche(maskP, RP, XT - 3.25, k, .67, .95, 3.2, .011); parche(glP, RP, XT - 3.25, k, .6, .86, 3.2, .022); }   /* ventanillas de cabina: un «ojo» a cada lado */
  tira(lampR, RP, XT - 1.95, 7.3, XT - 1.3, 8.75, .055, .03); tira(lampL, RP, XT - 1.3, NR - 8.75, XT - 1.95, NR - 7.3, .055, .03); parche(lampT, RP, XT - 4.2, 10, .07, .5, 4, .03, 20);   /* faros rasgados en el capó y foco alto sobre el parabrisas */
  for (const ks of [[3, 4, 5, 6], [14, 15, 16, 17]]) skin(darkP, rowsIn(RP, XT - .9, XT - .875), ks, .004);   /* junta de la trampilla del enganche */
  for (const sg of [-1, 1]) { const n = .06, a = sobre(RP, XT - 2.3, 10 + sg * .3, n), b = sobre(RP, XT - 3.15, 10 + sg * 1.2, n); darkP.push(barra(a, b, .035)); }   /* limpiaparabrisas */
  for (const [xa, xb] of [[-8.7, -6.7], [-6.5, -4.5], [-4.3, -2.3], [-2.1, -.1], [.1, 2.6]]) for (const ks of [[7, 8, 9], [11, 12, 13]]) skin(rejP, rowsIn(RP, xa, xb), ks, .012, 2, 22);   /* persianas en los hombros del techo */
  for (const sg of [1, -1]) { sidePanel(glP, 4.04, 4.41, 2.24, 2.76, sg, 1.468); for (const z of [.5, .78, 1.06]) steelP.push(box(.46, .07, .035, 4.22, 1.455 * sg, z)); }   /* ventana y peldaños de la puerta de cabina */
  darkP.push(box(1.5, 1.8, .16, 8.25, 0, .22), bar(8.55, .2, 9.3, .44, 1.5, .05));   /* deflector y quitapiedras bajo el morro */
  roofP.push(box(6.5, 1.36, .26, -5.2, 0, 4.2), box(2.4, 1.2, .2, -.3, 0, 4.2), box(1.3, .9, .16, 1.9, 0, 4.2));
  for (const x of [-8.1, -6.9, -5.7]) { darkP.push(box(.95, 1.1, .03, x, 0, 4.345)); for (let k = -1; k <= 1; k++) darkP.push(box(.05, 1.1, .05, x + k * .28, 0, 4.355)); }   /* rejillas de ventilación del techo */
  /* dos pantógrafos: el de 25 kV levantado y el de 1,5 kV plegado; aisladores, mesilla con dos frotadores y cuernos, y la barra de alta tensión */
  { const pan = (xb, up) => { for (const [dx, dy] of [[-.45, -.5], [-.45, .5], [.45, -.5], [.45, .5]]) insP.push(cyl(.07, .26, xb + dx, dy, 4.47, 'z', 10)); darkP.push(box(1.1, 1.2, .06, xb, 0, 4.62));
      if (up) { for (const y of [-.22, .22]) darkP.push(bar(xb + .45, 4.66, xb - 1.0, 5.22, .07, .07, y)); darkP.push(bar(xb - 1.0, 5.22, xb + .1, 5.74, .5, .05), bar(xb + .45, 4.66, xb - .9, 5.25, .03, .03, .5), cyl(.05, .9, xb - 1.0, 0, 5.22, 'y', 8));
        for (const dx of [-.14, .14]) { steelP.push(box(.07, 1.5, .05, xb + .1 + dx, 0, 5.78)); for (const sg of [1, -1]) darkP.push(bar(0, 0, .34, -.22, .05, .04).rotateZ(Math.PI / 2 * sg).translate(xb + .1 + dx, .75 * sg, 5.78)); } darkP.push(box(.5, .06, .05, xb + .1, 0, 5.74)); }
      else { darkP.push(box(1.5, .46, .06, xb - .3, 0, 4.72), box(1.5, .07, .07, xb - .3, .2, 4.78), box(1.5, .07, .07, xb - .3, -.2, 4.78)); steelP.push(box(.07, 1.5, .05, xb + .45, 0, 4.84), box(.07, 1.5, .05, xb + .2, 0, 4.84)); } };
    pan(-2.9, true); pan(-6.3, false); steelP.push(cyl(.03, 3.4, -4.6, .45, 4.66, 'x', 8)); for (const x of [-4.0, -5.2]) insP.push(cyl(.05, .22, x, .45, 4.5, 'z', 8)); darkP.push(box(.4, .3, .34, -1.5, .3, 4.5), box(.36, .05, .26, .9, 0, 4.42)); insP.push(cyl(.09, .1, .2, -.3, 4.33, 'z', 12)); }
  const mP = { geo: gP, low: merge(lowP), mask: merge(maskP), glass: merge(glP), roof: merge(roofP), dark: merge(darkP), steel: merge(steelP), ins: merge(insP), rej: merge(rejP), num: merge([rotulo(RP, XT - .68, XT - .3, 4.35, 5.75, .008, false), rotulo(RP, XT - .68, XT - .3, NR - 5.75, NR - 4.35, .008, true)]) };
  const BG = [bogieGeo(0), bogieGeo(1), bogieGeo(2)], gWS = wheelset(), decT = {}, decP = liveryPower(), dec = (fin, first) => decT[fin + '-' + first] || (decT[fin + '-' + first] = liveryTrailer(fin, first));
  /* entre remolques, el fuelle de goma con el perfil de la caja, un poco metido: va sobre el bogie compartido, a la bisectriz de los dos coches, y
     entra un palmo en cada uno para que en curva cerrada no se abra el hueco por fuera. Entre motriz y remolque no hay paso, solo el hueco en sombra */
  const fuelle = loft([-.34, -.26, -.2, -.14, -.07, 0, .07, .14, .2, .26, .34].map((x, k) => k % 2 ? [x, .9, TOP - .18, 1.03] : [x, .93, TOP - .12, 1.0]), false, false), enlace = loft([[-.3, .88, 3.9, 1.1], [.3, .88, 3.9, 1.1]], false, false);
  TR.group = new THREE.Group(); TR.group.name = 'tren';
  cars.forEach((car, ci) => {
    const g = new THREE.Group(); g.matrixAutoUpdate = false; const add = (ge, mat, sh) => { const m = new THREE.Mesh(ge, mat); m.castShadow = sh !== false; m.receiveShadow = true; g.add(m); TR.tri += ge.index.count / 3; return m; }, pega = (ge, mat) => { const d = add(ge, mat, false); d.renderOrder = 3; };
    if (car.power) { add(mP.geo, M.body); add(mP.low, M.grey, false); add(mP.mask, M.mask, false); add(mP.glass, M.cab, false); add(mP.roof, M.roof); add(mP.dark, M.dark); add(mP.steel, M.steel, false); add(mP.ins, M.ins, false); add(mP.rej, M.rej, false);
      pega(decP.geometry, decP.material); pega(mP.num, M.num); g.userData.lights = [add(lampL[0], M.off, false), add(lampR[0], M.off, false)]; g.userData.top = add(lampT[0], M.off, false); }
    else { const t = mT[car.fin ? 1 : 0], dt = dec(car.fin ? 1 : 0, car.k < 2 ? 1 : 0); add(t.geo, M.body); add(t.low, M.grey, false); add(t.frame, M.mask, false); add(t.glass, M.glass, false); add(t.carm, M.carm, false); add(t.roof, M.roof); add(t.dark, M.dark); add(t.steel, M.steel, false); pega(dt.geometry, dt.material); }
    if (ci < cars.length - 1 && (car.power || cars[ci + 1].power)) { const bl = add(enlace, M.goma, false); bl.position.x = -car.mir * (car.len / 2 + GAPC / 2); }   /* hacia el coche de atrás */
    TR.group.add(g); TR.cars.push(g);
  });
  bogies.forEach(b => {
    const g = new THREE.Group(), bg = BG[b.tipo], f = new THREE.Mesh(bg.dark, M.dark); g.matrixAutoUpdate = false; f.castShadow = true; g.add(f, new THREE.Mesh(bg.steel, M.steel)); TR.tri += (bg.dark.index.count + bg.steel.index.count + 2 * gWS.index.count) / 3;
    if (b.tipo === 0) { g.add(new THREE.Mesh(fuelle, M.goma)); TR.tri += fuelle.index.count / 3; }
    for (const ax of [-EJE, EJE]) { const w = new THREE.Mesh(gWS, M.wheel); w.position.set(ax, 0, .46); w.castShadow = true; g.add(w); TR.wheels.push(w); }
    TR.group.add(g); TR.bogies.push(g);
  });
  for (const m of TR.refl) m.userData.env = m.envMapIntensity;
  /* faro: un foco que alumbra la vía de noche */
  const sp = TR.spot = new THREE.SpotLight(0xfff0d2, 0, 380, .36, .75, 1.3); G.scene.add(sp, sp.target);
  G.scene.add(TR.group); return TR;
}
const F3 = new THREE.Vector3(), L3 = new THREE.Vector3(), U3 = new THREE.Vector3(), m4 = new THREE.Matrix4();
const coloca = (g, p, mir) => { F3.set(p.fx, p.fz, -p.fy).multiplyScalar(mir); L3.set(p.lx, p.lz, -p.ly).multiplyScalar(mir); U3.set(p.ux, p.uz, -p.uy); m4.makeBasis(F3, L3, U3); m4.setPosition(p.cx, p.cz, -p.cy); g.matrix.copy(m4); g.matrixWorldNeedsUpdate = true; };
export function updateTrain(dt, hideHead) {
  const spin = S.v * dt / .46;
  for (let k = 0; k < cars.length; k++) {
    const g = TR.cars[k]; coloca(g, poses[k], cars[k].mir); g.visible = !(hideHead && k === 0);
    if (g.userData.lights) { for (const l of g.userData.lights) l.material = k === 0 ? TR.mats.head : TR.mats.tail; g.userData.top.material = k === 0 ? TR.mats.head : TR.mats.off; }   /* blanco en cabeza (tres luces), rojo en cola (dos) */
  }
  for (let k = 0; k < bogies.length; k++) coloca(TR.bogies[k], bposes[k], 1);
  for (const w of TR.wheels) w.rotation.y += spin * S.dir;
  TR.mats.glass.emissiveIntensity = G.night * .6;
  { const p = poses[0], sp = TR.spot; sp.position.set(p.cx + p.fx * 9.2 + p.ux * 1.3, p.cz + p.fz * 9.2 + p.uz * 1.3, -(p.cy + p.fy * 9.2 + p.uy * 1.3)); sp.target.position.set(p.cx + p.fx * 90, p.cz + p.fz * 90 - 1.5, -(p.cy + p.fy * 90)); sp.target.updateMatrixWorld(); TR.tun = (TR.tun || 0) + ((tunAt(S.s) ? 1 : 0) - (TR.tun || 0)) * Math.min(1, dt * 2); sp.intensity = Math.max(G.night * 9000, TR.tun * 1800); }
  reflejos(); { const k = 1 - .88 * TR.tun; for (const m of TR.refl) m.envMapIntensity = m.userData.env * k; }   /* en túnel no hay cielo que reflejar */
}
