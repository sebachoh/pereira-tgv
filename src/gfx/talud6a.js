/* Los costados de la vía entre la avenida del Ferrocarril y el viaducto del Otún (Pereira): el talud de la carrera 6.ª, los solares del
   corte de la manzana y el andén de las casas que quedan pegadas a la vía.

   Sobre Street View (marzo de 2024): la carrera 6.ª baja hacia el río pegada al pie de una ladera corta y muy pendiente, de 8 a 14 m de
   alto, que sube a la carrera 7.ª. Es un manto continuo de enredaderas y maleza, con matas de hoja grande y plataneras al pie y árboles
   en la coronación, bajo los patios de las casas de arriba. Enfrente, al norte, casas de dos y tres pisos con la puerta a la calle.
   Aquí la vía ocupa la calzada de la carrera 6.ª y, antes, corta en diagonal la manzana que hay entre la avenida y esa calle. La foto
   aérea, estirada sobre la ladera y sobre el suelo de las casas que el corredor quita, dejaba manchas borrosas a los dos lados.
   Este módulo recorre los dos costados cada 2 m y mide el suelo libre desde el cerramiento hasta la primera casa, calle o sendero:
   · ladera de la carrera 6.ª (costado sur, de la calle 9 en adelante): manto de hojas con relieve, matas bajas junto al cerramiento y
     siembra densa (matas, plataneras, guaduas, árboles; los dibuja veg.js). Donde la calle se aparta de la vía y corre a su lado, se
     cubre también la ladera del otro lado de la calzada;
   · solares y bermas: prado con calvas de tierra, alguna mata y, donde el solar es ancho, árboles sueltos;
   · franja estrecha delante de una casa: andén de losas de concreto hasta el muro.
   Se monta después de la ciudad, cuando ya se sabe qué casas quita el corredor de la vía, y antes de que se siembre la primera celda. */
import * as THREE from 'three';
import { clamp, lerp, smooth, hash2, vnoise } from '../util.js';
import { W, gz, gzDraw, inPoly, nearRoad, CELL } from '../world.js';
import { T, nearest } from '../track.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { Buf } from './victoria.js';
import { VEG } from './veg.js';

export const TAL = { ready: false, group: null, n: 0, plantas: 0, matas: 0, sec: [], bodega: -1 };
const TRAMOS = [{ s0: 1292, s1: 1944, sg: 1 }, { s0: 1292, s1: 1934, sg: -1 }];   /* abscisas (m) del costado derecho de la marcha (el sur) y del izquierdo */
const S_TALUD = 1594;                    /* desde aquí, el costado sur es la ladera de la carrera 6.ª */
const PASO = 2;                          /* separación de las secciones */
const D0 = 3.75, DMIN = 8.6, DMAX = 46;  /* del eje de la vía: borde de la franja (pasado el cerramiento), primera fila que siembra veg.js (más cerca no deja nada) y tope */
const DPRADO = 24;                       /* fuera de la ladera no se cubre más allá: lo de detrás es patio o parqueadero de verdad */
const COL = [0, .05, .11, .18, .27, .38, .5, .63, .76, .89, 1];   /* reparto de la malla a lo ancho: más fina junto al pie */
const SALTO = 1.8;                       /* lo más que cambia el borde de fuera entre dos secciones vecinas */

/* punto del eje en la abscisa s y su rumbo, suavizado entre los puntos del trazado (uno cada 10 m) */
function eje(s) {
  const f = clamp(s / 10, 1, T.n - 2.001), i = f | 0, u = f - i, tg = k => [T.X[k + 1] - T.X[k - 1], T.Y[k + 1] - T.Y[k - 1]], a = tg(i), b = tg(i + 1);
  const tx = lerp(a[0], b[0], u), ty = lerp(a[1], b[1], u), l = Math.hypot(tx, ty) || 1;
  return [lerp(T.X[i], T.X[i + 1], u), lerp(T.Y[i], T.Y[i + 1], u), tx / l, ty / l];
}
/* a o metros del eje, a la derecha de la marcha (sg = 1) o a la izquierda (sg = -1) */
const lado = (e, o, sg) => [e[0] + e[3] * o * sg, e[1] - e[2] * o * sg];
/* ¿cae dentro de una casa que se dibuja, o a menos de un metro de su muro? */
export function enCasa(x, y) {
  const li = clamp((x / CELL) | 0, 0, W.lx - 1), lj = clamp((y / CELL) | 0, 0, W.ly - 1);
  for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const lc = j * W.lx + i;
    for (let k = W.bStart[lc]; k < W.bStart[lc + 1]; k++) { const b = W.bIdx[k]; if (W.bHide[b]) continue; const r = W.bR[b] + 1.6; if (Math.abs(x - W.bCx[b]) > r || Math.abs(y - W.bCy[b]) > r) continue;
      if (inPoly(b, x, y) || inPoly(b, x + 1.1, y) || inPoly(b, x - 1.1, y) || inPoly(b, x, y + 1.1) || inPoly(b, x, y - 1.1)) return true; } }
  return false;
}
/* ¿pisa una calle con su andén, o un sendero? La calle que va debajo de la propia vía no cuenta: de ella no se dibuja nada */
const bajoVia = c => !!nearest(c.px, c.py, 3.6);
export function enCalle(x, y) { const c = nearRoad(x, y, 4, 14); if (c && c.d < c.hw + 2.5 && !bajoVia(c)) return true; const p = nearRoad(x, y, 6, 6); return !!p && p.d < p.hw + 1 && !bajoVia(p); }
export const treeNear = (x, y, r) => { const li = clamp((x / CELL) | 0, 0, W.lx - 1), lj = clamp((y / CELL) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const P = W.cellPT[j * W.lx + i]; if (P) for (let k = 0; k < P.length; k += 2) if (Math.hypot(P[k] - x, P[k + 1] - y) < r) return true; } return false; };
export const forceTree = (x, y, h, sp) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / CELL) | 0) * W.lx + Math.min(W.lx - 1, (x / CELL) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), { sp, h }); };

/* Las franjas libres de una sección. A: del cerramiento a la primera casa o calle. B (solo en la ladera): si esa calle queda a menos de
   13 m, es que corre junto a la vía, y B es lo que hay al otro lado de ella hasta el siguiente obstáculo.
   Cada una es { a, w, casa } (de dónde a dónde, en metros desde el eje, y si acaba contra una casa) */
function franjas(e, sg, conB, tope) {
  let A = null, B = null, a = -1, corte = -1, fin = false;
  const cierra = (w, casa) => { if (a < 0) return; const I = { a, w, w0: w, casa }; if (corte < 0) A = I; else B = I; a = -1; };
  for (let o = D0; o <= tope && !fin; o += .5) { const p = lado(e, o, sg);
    if (enCasa(p[0], p[1])) { cierra(o - .5, 1); fin = true; }
    else if (enCalle(p[0], p[1])) { cierra(o - .5, 0); if (!conB || B || (corte < 0 && o > 13) || (corte >= 0 && o - corte > 15)) fin = true; else if (corte < 0) corte = o; }
    else if (a < 0) a = o; }
  if (!fin) cierra(tope, 0);
  return [A, B];
}
function secciones(tr) {
  const sec = [];
  for (let s = tr.s0; s <= tr.s1; s += PASO) { const e = eje(s), talud = tr.sg > 0 && s >= S_TALUD, F = franjas(e, tr.sg, talud, talud ? DMAX : DPRADO); sec.push({ s, e, sg: tr.sg, talud, A: F[0], B: F[1] }); }
  for (const K of ['A', 'B']) {
    /* el borde de fuera no da saltos entre secciones vecinas (la franja se mete, como mucho, bajo el muro de la casa) */
    for (let k = 1; k < sec.length; k++) if (sec[k][K] && sec[k - 1][K]) sec[k][K].w = Math.min(sec[k][K].w, sec[k - 1][K].w + SALTO);
    for (let k = sec.length - 2; k >= 0; k--) if (sec[k][K] && sec[k + 1][K]) sec[k][K].w = Math.min(sec[k][K].w, sec[k + 1][K].w + SALTO);
    for (const q of sec) { const I = q[K]; if (!I) continue; if (I.w - I.a < (K === 'B' ? 3 : 1.2)) { q[K] = null; continue; }
      /* qué es: ladera con su manto, andén delante de una casa pegada a la vía, o prado */
      I.k = K === 'B' || (q.talud && I.w >= DMIN + 3) ? 'manto' : I.casa && I.w < 9.6 ? 'anden' : 'prado';
      if (I.k !== 'manto' && I.casa && I.w === I.w0) I.w += 1.3; }   /* hasta el pie del muro */
    /* en los cabos de cada tramo de ladera el relieve del manto baja a cero */
    const manto = k => k >= 0 && k < sec.length && sec[k][K] && sec[k][K].k === 'manto';
    for (let k = 0; k < sec.length; k++) { if (!sec[k][K]) continue; let n = 0; while (manto(k) && n < 4 && manto(k - n - 1) && manto(k + n + 1)) n++; sec[k][K].cabo = n / 4; }
  }
  return sec;
}
/* lo que se abulta el manto sobre el suelo: nada en los bordes, hasta algo más de un metro en mitad de la ladera */
const bulto = (I, x, y, o) => I.k !== 'manto' ? 0 : smooth(I.a + .6, I.a + 5.5, o) * clamp((I.w - o) / 3.5, 0, 1) * I.cabo * (.35 + .85 * vnoise(x / 3.1 + 5.3, y / 3.1));

/* siembra: en la ladera, filas espesas y más altas hacia la coronación; en los solares, alguna mata y árboles sueltos donde caben */
function siembra(sec) {
  let n = 0;
  for (const q of sec) for (const K of ['A', 'B']) { const I = q[K]; if (!I || I.k === 'anden') continue; const o0 = Math.max(DMIN + .7, I.a + 1.2), prado = I.k === 'prado';
    for (let r = 0, o = o0; o < I.w - 1.1; r++, o += prado ? 2.6 : 1.7) {
      const e = eje(q.s + (r % 2 ? PASO / 2 : 0) + (hash2(q.s * .37, r * 1.7) - .5) * 1.2), p = lado(e, Math.min(I.w - 1.1, o + (hash2(q.s * .91 + 3, r * .53) - .5) * 1.1), q.sg);
      const x = p[0], y = p[1], f = (o - o0) / Math.max(1, I.w - o0), r1 = hash2(x * .51 + 7.7, y * .73), r2 = hash2(x * 1.31 + 4.1, y * .29 + 8.8);
      const alto = I.w - o > (prado ? 4.6 : 5.5) && o - I.a > (K === 'A' ? (prado ? 5.5 : 9.8) : 3.5);   /* sitio para una copa sin que se meta en las casas, en la calle ni en la vía */
      let sp = 4, h = 2.2 + r2 * 1.4;   /* por defecto, una mata */
      if (prado) { if (alto && r1 > .82 && !treeNear(x, y, 5)) { sp = r2 < .6 ? 0 : r2 < .8 ? 7 : 6; h = 6.5 + hash2(x * .23, y * .61) * 4; } else if (r1 > .62 && r1 <= .82) h = 1.5 + r2 * 1.1; else continue; }
      else if (r1 < .07) continue;
      else if (f < .32) { if (r1 < .42) { sp = 5; h = 3.2 + r2 * 1.6; } }
      else if (f < .7) { if (r1 < .2) { sp = 5; h = 3.4 + r2 * 1.4; } else if (alto && r1 < .26) { sp = 3; h = 8 + r2 * 3; } else if (alto && r1 < .33) { sp = 7; h = 8 + r2 * 3; } else if (alto && r1 < .39) { sp = 0; h = 7 + r2 * 3; } else h = 2.4 + r2 * 1.5; }
      else { if (alto && r1 < .3) { sp = 0; h = 8 + r2 * 4; } else if (alto && r1 < .39) { sp = 1; h = 12 + r2 * 4; } else if (alto && r1 < .47) { sp = 7; h = 9 + r2 * 3; } else if (r1 < .58) { sp = 5; h = 3.4 + r2 * 1.4; } else h = 2.5 + r2 * 1.6; }
      if (enCasa(x, y) || enCalle(x, y) || treeNear(x, y, 1.1)) continue;
      forceTree(x, y, h, sp); n++; } }
  return n;
}

/* ───────── texturas ───────── */
const azar = sd => () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
const repetida = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
/* el manto: hojas anchas en tres pasadas (sombra, cuerpo, luz) con claros y sombras de bulto; se repite cada 5 m */
export function texManto() {
  return repetida(tex(512, 512, (c, w, h) => { const R = azar(977);
    c.fillStyle = '#1b3a1a'; c.fillRect(0, 0, w, h);
    /* cada cosa se repite al otro lado del borde para que la textura case consigo misma */
    const rep = (x, y, r, f) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (x + dx > -r && x + dx < w + r && y + dy > -r && y + dy < h + r) f(x + dx, y + dy); };
    const hoja = (x, y, l, a, col) => rep(x, y, l, (px, py) => { c.save(); c.translate(px, py); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .45, -l * .44, l, 0); c.quadraticCurveTo(l * .45, l * .44, 0, 0); c.fill(); c.strokeStyle = 'rgba(190,220,140,.2)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(l * .08, 0); c.lineTo(l * .9, 0); c.stroke(); c.restore(); });
    const mancha = (x, y, r, col) => rep(x, y, r, (px, py) => { const g = c.createRadialGradient(px, py, 1, px, py, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2); });
    const pasada = (n, pal, l0, l1) => { for (let k = 0; k < n; k++) hoja(R() * w, R() * h, l0 + R() * (l1 - l0), R() * 6.283, pal[(R() * pal.length) | 0]); };
    pasada(950, ['#16321a', '#1a3a1b', '#1f431e'], 24, 42); pasada(1150, ['#26501f', '#2d5a24', '#336428', '#2a5622'], 20, 38);
    for (let k = 0; k < 30; k++) mancha(R() * w, R() * h, 34 + R() * 70, 'rgba(6,20,10,.5)');
    pasada(520, ['#3f7230', '#4a7f33', '#578c38', '#689a40'], 15, 30);
    for (let k = 0; k < 16; k++) mancha(R() * w, R() * h, 30 + R() * 50, 'rgba(140,175,80,.16)'); }));
}
/* prado de solar: hierba corta y desigual; se repite cada 6 m */
export function texPrado() {
  return repetida(tex(256, 256, (c, w, h) => { const R = azar(463);
    c.fillStyle = '#52733c'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 12; k++) { const x = R() * w, y = R() * h, r = 26 + R() * 44; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const g = c.createRadialGradient(x + dx, y + dy, 2, x + dx, y + dy, r); g.addColorStop(0, k % 3 ? 'rgba(34,66,26,.26)' : 'rgba(168,176,96,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } }
    const pal = ['rgba(30,62,20,.3)', 'rgba(150,182,92,.24)', 'rgba(84,120,52,.26)', 'rgba(196,188,110,.12)', 'rgba(52,92,36,.3)'];
    for (let k = 0; k < 6500; k++) { c.fillStyle = pal[(R() * pal.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * 1.6, 2 + R() * 3.4); } }));
}
/* andén: losas de concreto de 1,2 m con sus juntas; el lienzo son 2 × 2 losas */
export function texAnden() {
  return repetida(tex(256, 256, (c, w, h) => { const R = azar(131);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { c.fillStyle = ['#b6b3aa', '#aeaba2', '#bbb8af', '#b1aea6'][(i + j * 2 + ((R() * 2) | 0)) % 4]; c.fillRect(i * 128, j * 128, 128, 128); }
    for (let k = 0; k < 2600; k++) { c.fillStyle = k % 3 ? 'rgba(60,56,50,.1)' : 'rgba(255,255,255,.1)'; c.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
    for (let k = 0; k < 6; k++) { const x = R() * w, y = R() * h, r = 14 + R() * 30, g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, 'rgba(50,46,40,.16)'); g.addColorStop(1, 'rgba(50,46,40,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    c.fillStyle = 'rgba(40,38,34,.55)'; for (const v of [0, 128]) { c.fillRect(v - 1, 0, 3, h); c.fillRect(0, v - 1, w, 3); } c.fillRect(w - 1, 0, 1, h); c.fillRect(0, h - 1, w, 1); }));
}

/* matas bajas al pie, entre el cerramiento y la primera fila de veg.js: las mismas siluetas, en una malla propia */
function matasBajas(sec, gt) {
  const L = [];
  for (const q of sec) { const I = q.A; if (!I || I.k === 'anden') continue; const rala = I.k === 'prado';
    for (let r = 0, o = I.a + 1.1; o < Math.min(I.w - .7, DMIN + .2); r++, o += 1.35) {
      const e = eje(q.s + (r % 2 ? PASO / 2 : 0) + (hash2(q.s * .53 + 1, r * 2.1) - .5) * 1.3), oo = o + (hash2(q.s * .77, r * .91 + 5) - .5) * .7, p = lado(e, oo, q.sg), x = p[0], y = p[1], r1 = hash2(x * .63 + 2.2, y * .41), r2 = hash2(x * 1.17, y * .83 + 6.1);
      if (r1 < (rala ? .8 : .14) || enCasa(x, y) || enCalle(x, y)) continue;
      const pl = !rala && r1 > .88 && oo > 5.6, h = pl ? 1.9 + r2 * .7 : 1 + r2 * .85, g = .8 + r2 * .3;
      L.push(x, y, gt(x, y) - .1 + bulto(I, x, y, oo) * .7, pl ? 5 : 4, h, pl ? h * 1.05 : h * (1.35 + r1 * .4), g * (.94 + r1 * .12), g, g * (.86 + r1 * .16)); } }
  const n = L.length / 9; if (!n || !VEG.mat) return null;
  const im = new THREE.InstancedMesh(VEG.geo.clone(), VEG.mat, n), asp = new Float32Array(n), mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), sc = new THREE.Vector3(), tint = new THREE.Color();
  for (let k = 0; k < n; k++) { const o = k * 9; ps.set(L[o], L[o + 2], -L[o + 1]); qt.setFromAxisAngle(up, hash2(L[o] * .7, L[o + 1] * .3) * 3.14); sc.set(L[o + 5], L[o + 4], L[o + 5]); mt.compose(ps, qt, sc); im.setMatrixAt(k, mt); asp[k] = L[o + 3]; tint.setRGB(Math.min(1, L[o + 6]), Math.min(1, L[o + 7]), Math.min(1, L[o + 8])); im.setColorAt(k, tint); }
  im.geometry.setAttribute('aSp', new THREE.InstancedBufferAttribute(asp, 1)); im.customDepthMaterial = VEG.dep; im.castShadow = true; im.receiveShadow = false; im.matrixAutoUpdate = false; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.name = 'matas-del-pie';
  return im;
}

/* ───────── la bodega de la esquina de la calle 9 (costado norte, abscisa 1.500) ─────────
   En el mapa es una caja blanca con ventanas de vivienda. Street View (marzo de 2024): zócalo de ladrillo a la vista con dos cortinas
   metálicas azules anchas y puertas de lámina, encima una franja de lámina azul calada y, hasta la cubierta, muro pañetado blanco.
   Se le pone esa fachada por delante del muro que da a la vía. */
const BODEGA = [3851.4, 3528.1];   /* un punto de dentro */
function edificioEn(x, y) {
  const li = clamp((x / CELL) | 0, 0, W.lx - 1), lj = clamp((y / CELL) | 0, 0, W.ly - 1);
  for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const lc = j * W.lx + i; for (let k = W.bStart[lc]; k < W.bStart[lc + 1]; k++) { const b = W.bIdx[k]; if (!W.bHide[b] && inPoly(b, x, y)) return b; } }
  return -1;
}
/* la fachada, de L × H metros; el suelo queda a S metros del borde de abajo */
function texBodega(L, H, S) {
  return tex(1024, 512, (c, w, h) => { const R = azar(2917), X = m => m / L * w, Y = m => h - (m + S) / H * h;
    const caja = (x0, y0, x1, y1, col) => { c.fillStyle = col; c.fillRect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1)); };
    const ZOC = 4.4, FRA = 6.2;   /* hasta dónde suben el ladrillo y la franja calada */
    /* pañete blanco, con chorreras bajo el remate */
    c.fillStyle = '#e4e2da'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 110; k++) { const x = R() * w, l = 25 + R() * 110, a = .06 + R() * .12, g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(74,76,70,' + a + ')'); g.addColorStop(1, 'rgba(74,76,70,0)'); c.fillStyle = g; c.fillRect(x, 0, 2 + R() * 6, l); }
    for (let k = 0; k < 2200; k++) { c.fillStyle = k % 2 ? 'rgba(255,255,255,.1)' : 'rgba(90,90,84,.07)'; c.fillRect(R() * w, R() * Y(FRA), 1 + R() * 3, 1 + R() * 2); }
    caja(0, H - S - .28, L, H - S, '#cfcdc4'); caja(0, H - S - .32, L, H - S - .28, 'rgba(60,60,56,.45)');
    /* franja de lámina azul calada */
    caja(0, ZOC, L, FRA, '#27458f');
    for (let j = 0; j < 9; j++) for (let i = 0; i < L / .21; i++) { const x = X((i + (j % 2) * .5 + (R() - .5) * .3) * .21), y = Y(ZOC + .14 + j * .19 + (R() - .5) * .05); c.fillStyle = R() < .8 ? 'rgba(8,16,40,.78)' : 'rgba(120,150,220,.4)'; c.beginPath(); c.ellipse(x, y, 1.4 + R() * 2.2, 1.2 + R() * 1.8, R() * 3.14, 0, 6.283); c.fill(); }
    caja(0, FRA - .07, L, FRA, '#3d5fb0'); caja(0, ZOC, L, ZOC + .06, '#1b3168');
    for (let x = 0; x < L; x += 2.63) caja(x, ZOC, x + .05, FRA, 'rgba(14,28,70,.7)');   /* juntas de los paneles */
    /* zócalo de ladrillo a la vista */
    caja(0, -S, L, ZOC, '#8d8274');
    const hl = .085, ll = .25, pal = ['#b46038', '#a9552f', '#bb693f', '#9f4e2c', '#b05a36', '#c07247'];
    for (let j = 0; j * hl < ZOC + S; j++) for (let i = -1; i * ll < L; i++) { const x0 = (i + (j % 2) * .5) * ll, y0 = -S + j * hl; c.fillStyle = pal[(R() * pal.length) | 0]; c.fillRect(X(x0) + .6, Y(y0 + hl) + .6, X(ll) - 1.2, Y(0) - Y(hl) - 1.1); }
    for (let k = 0; k < 26; k++) { const x = R() * w, y = Y(ZOC) + R() * (Y(0) - Y(ZOC)), r = 16 + R() * 44, g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, k % 3 ? 'rgba(50,34,24,.2)' : 'rgba(230,220,200,.14)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    /* cortinas metálicas, con su dintel de concreto y sus machones */
    const cortina = (x0, x1, y1) => { caja(x0, 0, x1, y1, '#2a4c9c'); for (let y = .04; y < y1; y += .09) { caja(x0, y, x1, y + .03, 'rgba(12,24,62,.55)'); caja(x0, y + .03, x1, y + .05, 'rgba(150,175,235,.22)'); } caja(x0, y1 - .32, x1, y1, '#223f86'); caja(x0, 0, x0 + .07, y1, '#1a2f66'); caja(x1 - .07, 0, x1, y1, '#1a2f66'); caja(x0, 0, x1, .1, 'rgba(20,20,24,.5)'); };
    const puerta = (x0, x1, y1, col) => { caja(x0 - .08, 0, x1 + .08, y1 + .08, '#77726a'); caja(x0, 0, x1, y1, col); caja(x0 + .06, .1, x1 - .06, y1 - .08, 'rgba(255,255,255,.07)'); caja((x0 + x1) / 2 - .01, 0, (x0 + x1) / 2 + .01, y1, 'rgba(8,14,34,.6)'); caja(x1 - .2, 1, x1 - .12, 1.12, '#c9c9c9'); };
    caja(13.3, 4, 24.9, ZOC, '#8b8982'); caja(13.3, 3.97, 24.9, 4, 'rgba(30,30,30,.4)');
    cortina(13.7, 19, 4); cortina(19.4, 24.7, 4); for (const x of [13.3, 19, 24.7]) caja(x, 0, x + .4 - (x > 24 ? .2 : 0), 4, '#2f52a6');
    puerta(11.6, 12.8, 2.5, '#284a98'); puerta(2.6, 3.8, 2.45, '#1f3a7a');
    /* una ventana con reja */
    caja(7.4, 1.45, 9.4, 2.75, '#77726a'); caja(7.5, 1.55, 9.3, 2.65, '#222a33'); for (let x = 7.62; x < 9.3; x += .15) caja(x, 1.55, x + .025, 2.65, '#c8c8c4'); caja(7.5, 2.08, 9.3, 2.11, '#c8c8c4');
    /* salpicadura y mugre junto al andén */
    { const g = c.createLinearGradient(0, Y(.9), 0, Y(0)); g.addColorStop(0, 'rgba(40,36,30,0)'); g.addColorStop(1, 'rgba(40,36,30,.42)'); c.fillStyle = g; c.fillRect(0, Y(.9), w, Y(-S) - Y(.9)); } });
}
function bodega(grp, gt) {
  const b = edificioEn(BODEGA[0], BODEGA[1]); if (b < 0 || W.bN[b] < 3) return;
  /* el muro que da a la vía: el lado cuyo centro queda más cerca del eje */
  const o = W.bOff[b] * 2, n = W.bN[b], V = W.V; let bk = -1, bd = 40;
  for (let k = 0; k < n; k++) { const k2 = (k + 1) % n, r = nearest((V[o + k * 2] + V[o + k2 * 2]) / 2, (V[o + k * 2 + 1] + V[o + k2 * 2 + 1]) / 2, bd); if (r) { bd = r.d; bk = k; } }
  if (bk < 0) return;
  let ax = V[o + bk * 2], ay = V[o + bk * 2 + 1], bx = V[o + ((bk + 1) % n) * 2], by = V[o + ((bk + 1) % n) * 2 + 1];
  const L = Math.hypot(bx - ax, by - ay); if (L < 12 || L > 40) return;
  let nx = (by - ay) / L, ny = -(bx - ax) / L; if (nx * (W.bCx[b] - ax) + ny * (W.bCy[b] - ay) > 0) { nx = -nx; ny = -ny; }   /* hacia fuera */
  /* visto desde la calle, de izquierda a derecha */
  if ((bx - ax) * -ny + (by - ay) * nx < 0) { const tx = ax, ty = ay; ax = bx; ay = by; bx = tx; by = ty; }
  const S = .5, z0 = Math.min(gt(ax + nx, ay + ny), gt(bx + nx, by + ny)) - S, z1 = W.bZ1[b] + .03, H = z1 - z0; if (H < 6.6) return;
  const D = .12, P = [[ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1]], g = new THREE.BufferGeometry(), pos = [];
  for (const q of P) pos.push(q[0] + nx * D, q[2], -(q[1] + ny * D));
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texBodega(L, H, S), roughness: .9, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'bodega-calle-9'; grp.add(m); TAL.bodega = b;
}

export function buildTalud6a() {
  if (!T || T.n < 200 || !W.bStart) return;
  const sec = TAL.sec = [].concat(...TRAMOS.map(secciones)); if (!sec.some(q => q.A || q.B)) return;
  TAL.plantas = siembra(sec);
  /* el suelo que de verdad se ve (junto a la vía la malla del terreno queda algo por encima de la cota lógica) */
  const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y)), BF = { manto: new Buf(), prado: new Buf(), anden: new Buf() }, XY = { manto: [], prado: [], anden: [] };
  /* un vértice de la franja I de la sección q, en la malla de la clase k */
  const vert = (q, I, o, borde, k) => { const p = lado(q.e, o, q.sg), x = p[0], y = p[1], n1 = vnoise(x / 3.1 + 5.3, y / 3.1), n2 = vnoise(x / 9 + 1.7, y / 9 + 4.2), z = gt(x, y) + .1 + (borde ? 0 : bulto(I, x, y, o)); let u, v, c;
    if (k === 'manto') { const g = .5 + .34 * n2 + .2 * n1, seco = 1 - smooth(I.a, I.a + 3.8, o); u = x / 5; v = y / 5; c = [g * lerp(.95, 1.25, seco), g * lerp(1, 1.12, seco), g * lerp(.88, .7, seco)]; }   /* junto al cerramiento y a la calle, hierba más clara */
    else if (k === 'prado') { const g = .6 + .24 * n2 + .1 * n1, seco = 1 - smooth(I.a, I.a + 2.4, o), tierra = smooth(.55, .78, vnoise(x / 5.5 + 9.1, y / 5.5 + 2.3)) * .85; u = x / 6; v = y / 6; c = [g * lerp(1.04, 1.18, seco) * lerp(1, 1.5, tierra), g * lerp(1, 1.05, seco) * lerp(1, 1.04, tierra), g * lerp(.9, .76, seco) * lerp(1, .84, tierra)]; }   /* calvas de tierra */
    else { const g = .86 + .16 * n2; u = q.s / 2.4; v = o / 2.4; c = [g, g, g * .98]; }
    XY[k].push(x, y); return BF[k].v([x, y, z], u, v, c); };
  const tri = (k, a, b, c) => { const P = XY[k], ax = P[a * 2], ay = P[a * 2 + 1]; if ((P[b * 2] - ax) * (P[c * 2 + 1] - ay) - (P[b * 2 + 1] - ay) * (P[c * 2] - ax) > 0) BF[k].i.push(a, b, c); else BF[k].i.push(a, c, b); };
  let nq = 0;
  for (const K of ['A', 'B']) { const filas = new Map(), fila = (j, k) => { const id = j + k; if (!filas.has(id)) { const q = sec[j], I = q[K]; filas.set(id, COL.map((f, c) => vert(q, I, lerp(I.a, I.w, f), c === 0 || c === COL.length - 1, k))); } return filas.get(id); };
    for (let j = 0; j < sec.length - 1; j++) { const q = sec[j], p = sec[j + 1], I = q[K], J = p[K]; if (!I || !J || q.sg !== p.sg || p.s - q.s > PASO + .1 || Math.abs(I.a - J.a) > 6) continue;
      const k = I.k === J.k ? I.k : I.k === 'manto' ? J.k : J.k === 'manto' ? I.k : 'prado', a = fila(j, k), b = fila(j + 1, k);   /* entre dos clases, la menos frondosa */
      for (let c = 0; c < a.length - 1; c++) { tri(k, a[c], a[c + 1], b[c + 1]); tri(k, a[c], b[c + 1], b[c]); nq++; } } }
  const std = (map, r) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: r, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const grp = new THREE.Group(); grp.name = 'costados-carrera-6a';
  for (const [k, mat] of [['manto', std(texManto(), .97)], ['prado', std(texPrado(), .96)], ['anden', std(texAnden(), .9)]]) { const m = BF[k].mesh(mat, 0, 1); if (m) { m.name = k; grp.add(m); } }
  bodega(grp, gt);
  if (!grp.children.length) return;
  const mb = matasBajas(sec, gt); if (mb) { grp.add(mb); TAL.matas = mb.count; }
  G.scene.add(grp); TAL.group = grp; TAL.n = nq * 2; TAL.ready = true;
}
