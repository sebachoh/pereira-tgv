/* Bianco, el restaurante de la carrera 15 n.º 5-56, junto a la Circunvalar.
   Planta sacada del contorno de OpenStreetMap y de la foto aérea; fachada, patio y salones, de las vistas a pie de calle y
   de las fotos públicas del local. Son aproximados el reparto del segundo piso, la escalera de atrás, la terraza de baldosa
   roja del oriente y todo lo que no se ve desde la carrera.
   Coordenadas locales en metros: u hacia la derecha mirando la fachada, v hacia adentro, z desde el piso del local. */
import * as THREE from 'three';
import { W, M as META } from '../world.js';
import { G } from './scene.js';
import { gt, caja, tubo, moto, rgb } from './calle.js';
import { Buf } from './victoria.js';
import { Mascara } from './bloques.js';
import { arbol } from './arboles.js';
import { rnd } from './pintadas.js';

const X0 = 4076.3, Y0 = 2599.7, GIRO = Math.atan2(-.114, .9936), CU = Math.cos(GIRO), SU = Math.sin(GIRO);
const xy = (u, v) => [X0 + CU * u - SU * v, Y0 + SU * u + CU * v], uv = (x, y) => [CU * (x - X0) + SU * (y - Y0), -SU * (x - X0) + CU * (y - Y0)];
const Z0 = 1448.1;            /* piso del local: cuatro gradas sobre el andén en la esquina de abajo, casi a ras en la de arriba */
const Z2 = 3.35, PLACA = 3.05, ALTO = 7.5, GR = .25;
/* contorno del edificio: frente, chaflán grande, costado del patio, chaflán de la escalera, fondo y medianera */
const CASA = [[0, 0], [6.14, 0], [11.27, 4.41], [11.24, 10.85], [9.65, 12.38], [.11, 12.19]];
const PATIO = [[-.2, -.1], [15.35, -.1], [17.8, 16.6], [-.1, 16.6]], TERR = [[15.35, 3.6], [24, 3.6], [24, 13], [15.35, 13]], ZT = .34;
const LP = PATIO.map(p => xy(p[0], p[1])), LT = TERR.map(p => xy(p[0], p[1]));
export const BIAN = { group: null, vista: { n: 'Pereira · Bianco, carrera 15', x: 4083.6, y: 2602, h: 2.9, d: 15.4, az: 199, el: 6 } };

/* ───────── antes de levantar la ciudad ───────── */
export function padBianco() {
  const c = [...LP, ...LT], x0 = Math.min(...c.map(p => p[0])) - 1, x1 = Math.max(...c.map(p => p[0])) + 1, y0 = Math.min(...c.map(p => p[1])) - 1, y1 = Math.max(...c.map(p => p[1])) + 1;
  const top = (x, y, z) => { const [u, v] = uv(x, y); if (u > -.1 && v > .05 && v < 16.6 && (u < 15.35 || (u < 17.8 && v >= 13))) return Z0 - .3; if (u >= 15.35 && u < 24 && v > 3.6 && v < 13) return Z0 + ZT - .3; return z; };
  (W.pads = W.pads || []).push({ x0, y0, x1, y1, top, cut: (x, y, z) => { const h = top(x, y, z); return h === z ? z : Math.min(h, z) - .5; } });
}
export function prepBianco() {
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (Math.abs(x - X0) > 30 || Math.abs(y - Y0) > 25) continue; const [u, v] = uv(x, y); if (u > .5 && u < 24 && v > 0 && v < 14) W.bHide[b] = 1; }
  const m = new Mascara(X0 - 4, Y0 - 12, X0 + 30, Y0 + 20, 1), P = [[-1, -5.6], [25, -5.6], [25, 14], [18.5, 17.2], [-.2, 17.2]].map(p => xy(...p)); m.poli(P, 0); m.aplica();
  if (META.labels && !META.labels.some(l => l[0] === 'Bianco')) META.labels.push(['Bianco', 4084, 2605, 2]);
  /* el árbol claro del andén, los dos ficus recortados y los de la terraza de atrás */
  for (const [u, v, h, e] of [[7.4, -4.3, 5.2, 'casco'], [13.6, -4.4, 3.5, 'ficus'], [18.2, -4.4, 3.3, 'ficus'], [22.6, 12.2, 4.6, 'arrayan'], [19.5, 15.4, 5, 'arrayan'], [21.5, 1.6, 3.2, 'platano']]) { const [x, y] = xy(u, v); arbol(x, y, h, e); }
}

/* ───────── texturas ───────── */
const lienzo = (w, h, f, rep) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/* baldosa clara de 4×4 piezas con su junta: el color lo pone cada superficie */
const texBaldosa = () => lienzo(512, 512, (c, w) => { const R = rnd(515); c.fillStyle = '#8d8a86'; c.fillRect(0, 0, w, w); const s = w / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = 226 + R() * 26 | 0; c.fillStyle = `rgb(${k},${k},${k - 2})`; c.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3); for (let q = 0; q < 70; q++) { c.fillStyle = q & 1 ? 'rgba(90,85,80,.07)' : 'rgba(255,255,255,.12)'; c.fillRect(i * s + 3 + R() * (s - 16), j * s + 3 + R() * (s - 12), 2 + R() * 11, 1 + R() * 6); } } }, true);
const texLadrillo = () => lienzo(512, 512, (c, w) => { const R = rnd(77); c.fillStyle = '#a9a49d'; c.fillRect(0, 0, w, w); const a = w / 4, b = w / 12;
  for (let j = 0; j < 12; j++) for (let i = -1; i < 4; i++) { const k = 208 + R() * 44 | 0; c.fillStyle = `rgb(${k},${k - 2},${k - 5})`; c.fillRect((i + (j & 1) * .5) * a + 2, j * b + 2, a - 4, b - 4); if (i === -1 && (j & 1)) c.fillRect(3.5 * a + 2, j * b + 2, a, b - 4); } }, true);
/* letras de la fachada, vinilos del vidrio, la B del patio y las pizarras, todo en un lienzo */
const LET = { casa: [0, 0, 1024, 150], vinilo: [0, 160, 512, 420], hora: [0, 430, 512, 620], b: [560, 170, 900, 620], carta: [0, 640, 420, 1010], bpan: [440, 640, 1010, 760], num: [440, 780, 760, 860] };
const texLetras = () => lienzo(1024, 1024, c => { c.textAlign = 'center'; c.textBaseline = 'middle'; const serif = 'Didot,"Bodoni MT","Playfair Display",Georgia,serif', T = (s, x, y, t, col, an, f, p) => { c.font = (p || 700) + ' ' + t + 'px ' + (f || serif); c.fillStyle = col; an ? c.fillText(s, x, y, an) : c.fillText(s, x, y); };
  T('B I A N C O', 360, 78, 124, '#141414', 690); T('C A S A', 875, 78, 124, '#141414', 270);
  T('BIANCO', 256, 240, 116, '#ffffff', 490); T('C  A  S  A', 256, 352, 62, '#ffffff', 420);
  T('LUNES A DOMINGO', 256, 480, 44, '#ffffff', 460, 'Arial,sans-serif', 600); T('7:30 a. m. – 10:00 p. m.', 256, 556, 44, '#ffffff', 460, 'Arial,sans-serif', 400);
  c.fillStyle = '#17181a'; c.fillRect(610, 188, 240, 13); c.fillRect(610, 592, 240, 13); T('B', 730, 402, 380, '#17181a');
  c.fillStyle = '#1b1c1d'; c.fillRect(0, 640, 420, 370); T('BIANCO', 210, 688, 50, '#f4efe4'); for (const [k, s] of ['Desayunos', 'Café de la región', 'Pan de masa madre', 'Pastas y pizzas', 'Postres'].entries()) T(s, 210, 750 + k * 52, 34, '#e9dfc9', 380, 'Georgia,serif', 400);
  T('panadería · café · cocina', 725, 700, 48, '#f6e9cd', 560, serif, 400); T('5-56', 600, 820, 76, '#1a1a1a'); });

/* ───────── obra ───────── */
export function buildBianco() {
  if (BIAN.group) return;
  const grupo = new THREE.Group(); grupo.name = 'bianco'; grupo.position.set(X0, Z0, -Y0); grupo.rotation.y = GIRO;
  const muros = new Buf(), salon = new Buf(), menudo = new Buf(), verde = new Buf(), luz = new Buf(), vid = new Buf(), letras = new Buf(), bald = new Buf(), lad = new Buf(), somb = new Buf(), median = new Buf();
  const F0 = { a: [0, 0], tx: 1, ty: 0, nx: 0, ny: -1 }, TT = new Map(), R = rnd(1556), t = c => { if (Array.isArray(c)) return c; let q = TT.get(c); if (!q) TT.set(c, q = rgb(c)); return q; };
  /* caja por esquina y medidas: u, v, z, ancho, fondo, alto */
  const b = (B, u, v, z, w, d, h, c) => caja(B, F0, u, u + w, -v - d, -v, z, z + h, t(c)), cil = (B, u, v, z, r, s, h, c, n) => tubo(B, u, v, z, z + h, r, s, t(c), n);
  /* barra cuadrada entre dos puntos cualesquiera, con la sección siempre perpendicular al eje */
  const bar = (B, p, q, r, c) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d) || 1, l = Math.hypot(d[0], d[1]), n = l > 1e-4 * L ? [-d[1] / l, d[0] / l, 0] : [1, 0, 0], w = [(n[1] * d[2] - n[2] * d[1]) / L, (n[2] * d[0] - n[0] * d[2]) / L, (n[0] * d[1] - n[1] * d[0]) / L], col = t(c);
    const C = (e, i) => { const a = i === 0 || i === 3 ? -r : r, f = i < 2 ? -r : r; return [e[0] + n[0] * a + w[0] * f, e[1] + n[1] * a + w[1] * f, e[2] + n[2] * a + w[2] * f]; }; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.quad(C(p, i), C(p, j), C(q, j), C(q, i), null, col); } };
  const BL = '#ebe5da', BLS = '#cfc9be', NE = '#17181a', AC = '#2a2b2e', ROB = '#b98d5b', NOG = '#6d4a30', GRIS = '#8b8a87', CREMA = '#eee6d6', DEN = '#ebe4d8';
  const marco = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return { a: p, tx: dx / l, ty: dy / l, nx: dy / l, ny: -dx / l, l }; };   /* contorno antihorario: n hacia la calle */
  const E = (F, s, o, z) => [F.a[0] + F.tx * s + F.nx * o, F.a[1] + F.ty * s + F.ny * o, z];
  /* techo de un vano: recto o rebajado con las esquinas en curva */
  const techo = (h, s) => { if (!h.arco) return h.z1; const m = (h.a + h.b) / 2, r = (h.b - h.a) / 2, k = Math.min(1, Math.abs(s - m) / r), n = h.n || 2; return h.z1 - h.arco * (1 - Math.pow(Math.max(0, 1 - Math.pow(k, n)), 1 / n)); };
  const cortes = h => { const L = [], N = h.arco ? 16 : 1; for (let k = 0; k <= N; k++) L.push(h.arco ? (h.a + h.b) / 2 - Math.cos(k / N * Math.PI) * (h.b - h.a) / 2 : k ? h.b : h.a); return L; };
  /* muro con vanos: tiras verticales entre los cortes, las dos caras y el grueso de cada hueco */
  function muro(F, s0, s1, z0, z1, H, th, cf, cd) {
    s0 -= .004; s1 += .004;   /* las esquinas se montan un pelo: sin rendijas de luz */
    const S = new Set([s0, s1]); for (const h of H) for (const s of cortes(h)) if (s > s0 && s < s1) S.add(s); const L = [...S].sort((x, y) => x - y), A = t(cf), D = t(cd), J = A.map(x => x * .9);
    const cara = (a, c, za, zc, ya, yc) => { if (ya - za < .002 && yc - zc < .002) return; muros.quad(E(F, a, 0, za), E(F, c, 0, zc), E(F, c, 0, yc), E(F, a, 0, ya), null, A); const i = Math.max(a, s0 + F.e0), j = Math.min(c, s1 - F.e1); if (j <= i) return; salon.quad(E(F, j, -th, zc), E(F, i, -th, za), E(F, i, -th, ya), E(F, j, -th, yc), null, D); };
    for (let k = 1; k < L.length; k++) { const a = L[k - 1], c = L[k], m = (a + c) / 2, V = H.filter(h => m > h.a && m < h.b).sort((x, y) => x.z0 - y.z0); let pa = z0, pc = z0;
      for (const h of V) { cara(a, c, pa, pc, h.z0, h.z0); const ya = techo(h, a), yc = techo(h, c); muros.quad(E(F, a, 0, h.z0), E(F, c, 0, h.z0), E(F, c, -th, h.z0), E(F, a, -th, h.z0), null, J); muros.quad(E(F, a, -th, ya), E(F, c, -th, yc), E(F, c, 0, yc), E(F, a, 0, ya), null, J); pa = ya; pc = yc; }
      cara(a, c, pa, pc, z1, z1); }
    for (const h of H) for (const [s, d] of [[h.a, 1], [h.b, -1]]) { const y = techo(h, s); if (y > h.z0) muros.quad(E(F, s, d > 0 ? -th : 0, h.z0), E(F, s, d > 0 ? 0 : -th, h.z0), E(F, s, d > 0 ? 0 : -th, y), E(F, s, d > 0 ? -th : 0, y), null, J); }
    muros.quad(E(F, s0, 0, z1), E(F, s1, 0, z1), E(F, s1, -th, z1), E(F, s0, -th, z1), null, A);
  }
  /* carpintería de acero negro que sigue el arco; paso: tramo sin vidrio ni barrotes */
  function vano(F, h, o, cols, filas, paso, tono) {
    const C = cortes(h), g = .032; for (let k = 1; k < C.length; k++) { const a = C[k - 1], c = C[k], ya = techo(h, a), yc = techo(h, c); bar(menudo, E(F, a, o, ya - g), E(F, c, o, yc - g), g, NE); }
    for (const s of [h.a + g, h.b - g]) bar(menudo, E(F, s, o, h.z0), E(F, s, o, techo(h, s)), g, NE);
    const libre = (a, c) => paso && c > paso[0] + .01 && a < paso[1] - .01, X = [h.a, ...cols, h.b], pz = paso ? paso[2] : 0;
    for (const s of cols) bar(menudo, E(F, s, o, h.z0), E(F, s, o, techo(h, s)), .022, NE);
    for (let k = 1; k < X.length; k++) { const lib = libre(X[k - 1], X[k]); if (!lib) caja(menudo, { a: F.a, tx: F.tx, ty: F.ty, nx: F.nx, ny: F.ny }, X[k - 1], X[k], o - .03, o + .03, h.z0, h.z0 + .06, t(NE)); for (const z of filas) if (!(lib && z < pz)) { let a = X[k - 1], c = X[k]; while (techo(h, a) < z && a < c) a += .05; while (techo(h, c) < z && c > a) c -= .05; bar(menudo, E(F, a, o, z), E(F, c, o, z), .02, NE); } }
    for (let k = 1; k < C.length; k++) { const m = (C[k - 1] + C[k]) / 2, lib = paso && m > paso[0] && m < paso[1], a = C[k - 1], c = C[k], z = lib ? pz : h.z0, ya = techo(h, a), yc = techo(h, c); if (Math.max(ya, yc) > z) vid.quad(E(F, a, o, Math.min(z, ya)), E(F, c, o, Math.min(z, yc)), E(F, c, o, yc), E(F, a, o, ya), null, t(tono || '#cfe3e6')); }
  }
  const RIN = [.22, .07, .09, .08, .08, .22], [FR, CH, OR, ES, NO, OC] = CASA.map((p, k) => ({ ...marco(p, CASA[(k + 1) % 6]), e0: RIN[k], e1: RIN[(k + 1) % 6] }));   /* e0, e1: lo que se recorta la cara de adentro en cada rincón */

  /* ── muros ── */
  const aF = { a: .35, b: 4.75, z0: 0, z1: 2.85, arco: 1.15, n: 2.4 }, aFs = { a: 1.24, b: 4.89, z0: 4, z1: 6.15, arco: .95, n: 2.2 };
  const cB = { a: 1.05, b: 5.7, z0: .35, z1: 2.55 }, cA = [[.95, 2.85], [3.92, 5.82]].map(q => ({ a: q[0], b: q[1], z0: 3.95, z1: 6.1, arco: .95 }));
  const oB = [{ a: .5, b: 3.05, z0: 0, z1: 2.65 }, { a: 3.35, b: 5.9, z0: 0, z1: 2.65 }], oA = [[.7, 2.4], [3.9, 5.6]].map(q => ({ a: q[0], b: q[1], z0: 3.95, z1: 6.05, arco: .85 }));
  const eP = { a: .5, b: 1.62, z0: Z2, z1: 5.7, arco: .56 };
  muro(FR, 0, FR.l, -1.3, ALTO, [aF, aFs], GR, BL, DEN); muro(CH, 0, CH.l, -.6, ALTO, [cB, ...cA], GR, BL, DEN); muro(OR, 0, OR.l, -.3, ALTO, [...oB, ...oA], GR, BL, DEN);
  muro(ES, 0, ES.l, -.3, ALTO, [eP], GR, BL, DEN); muro(NO, 0, NO.l, -.3, ALTO, [], GR, BL, DEN); muro(OC, 0, OC.l, -1.3, ALTO, [], GR, BLS, DEN);
  /* medianera de bloque a la vista */
  median.quad(E(OC, 0, .02, -1.3), E(OC, OC.l, .02, -1.3), E(OC, OC.l, .02, ALTO - .1), E(OC, 0, .02, ALTO - .1), [0, 0, 7.6, 0, 7.6, 5.5, 0, 5.5], t('#a5836d'));
  /* moldura del remate y línea de entrepiso */
  for (const F of [FR, CH, OR, ES, NO]) { caja(muros, F, -.06, F.l + .06, -.29, .07, ALTO, ALTO + .09, t(BL)); caja(muros, F, -.03, F.l + .03, 0, .045, ALTO - .42, ALTO - .36, t(BL)); }
  caja(muros, OC, 0, OC.l, -.27, .02, ALTO, ALTO + .09, t(BLS));
  /* alféizares negros y contramarcos */
  for (const [F, L] of [[FR, [aFs]], [CH, cA], [OR, oA]]) for (const h of L) { caja(muros, F, h.a - .07, h.b + .07, -.24, .09, h.z0 - .07, h.z0, t(BLS)); }
  vano(FR, aF, -.12, [1.55, 2.62, 3.69], [2.02], [.35, 1.55, 2.02]); vano(FR, aFs, -.12, [2.15, 3.07, 3.98], [5.2]);
  for (const h of cA) vano(CH, h, -.12, [(h.a + h.b) / 2], [5.15]); for (const h of oA) vano(OR, h, -.12, [(h.a + h.b) / 2], [5.1]);
  vano(CH, cB, -.12, [2.2, 3.37, 4.53], [], null, '#2f8f90'); caja(luz, CH, cB.a, cB.b, -.135, -.13, cB.z0, cB.z1, t('#6fb9b4'));
  /* hojas abiertas: la de la calle, contra el pasillo, y la del segundo piso */
  const hoja = (F, s, z, w, h) => { for (const [o0, o1, za, zb] of [[-.14, -.2, z, z + h], [-.14 - w + .06, -.14 - w, z, z + h]]) caja(menudo, F, s, s + .045, o1, o0, za, zb, t(NE)); for (const zz of [z, z + h * .5, z + h - .06]) caja(menudo, F, s, s + .045, -.14 - w, -.14, zz, zz + .06, t(NE)); vid.quad(E(F, s + .02, -.14, z), E(F, s + .02, -.14 - w, z), E(F, s + .02, -.14 - w, z + h), E(F, s + .02, -.14, z + h), null, t('#cfe3e6')); };
  hoja(FR, .36, .02, 1.12, 1.98); hoja(ES, .5, Z2 + .02, 1.0, 2.05);

  /* ── balcón-jardinera del frente y su mata ── */
  b(muros, -.02, -.72, 3.2, 6.2, .09, .8, BL); b(muros, -.02, -.63, 3.2, .09, .63, .8, BL); b(muros, 6.09, -.63, 3.2, .09, .63, .8, BL); b(muros, .07, -.63, 3.2, 6.02, .63, .5, BLS); b(menudo, .07, -.63, 3.7, 6.02, .6, .02, '#3a2c22');
  b(muros, -.05, -.76, 3.95, 6.26, .16, .06, BL);

  /* ── hojas ── */
  const VE = ['#2f5a2a', '#3f7434', '#55893f', '#6f9f4d', '#28502c'];
  /* hoja larga partida por la nervadura: de p sale con rumbo a, alcance l, sube h y cae c */
  function hojaL(p, a, l, h, c, an, col) { const n = 4, dx = Math.cos(a), dy = Math.sin(a), Q = []; for (let k = 0; k <= n; k++) { const f = k / n, w = an * Math.sin(Math.PI * Math.min(1, .12 + f * .88)) * (f < 1 ? 1 : 0); Q.push([p[0] + dx * l * f, p[1] + dy * l * f, p[2] + h * f - c * f * f, w]); }
    const A = t(col), B = A.map(x => x * .82); for (let k = 1; k <= n; k++) { const q = Q[k - 1], r = Q[k], P = (e, s) => [e[0] - dy * e[3] * s, e[1] + dx * e[3] * s, e[2] + e[3] * .22]; verde.quad(q.slice(0, 3), r.slice(0, 3), P(r, 1), P(q, 1), null, A); verde.quad(P(q, -1), P(r, -1), r.slice(0, 3), q.slice(0, 3), null, B); } }
  const mata = {
    ave: (u, v, z, h) => { for (let k = 0; k < 9; k++) { const a = R() * 6.28, f = .55 + R() * .45, x = u + Math.cos(a) * .06, y = v + Math.sin(a) * .06, q = [u + Math.cos(a) * h * .2 * f, v + Math.sin(a) * h * .2 * f, z + h * .62 * f]; bar(verde, [x, y, z], q, .011, '#5d7f41'); hojaL(q, a, h * .36, h * .36, h * .2, h * .085, VE[k % 4]); } },
    helecho: (u, v, z, h) => { for (let k = 0; k < 16; k++) hojaL([u, v, z], k * .393 + R() * .3, h * (.8 + R() * .5), h * .9, h * (1.05 + R() * .4), h * .09, VE[1 + k % 3]); },
    monstera: (u, v, z, h) => { for (let k = 0; k < 10; k++) { const a = R() * 6.28, d = h * (.25 + R() * .3), q = [u + Math.cos(a) * d, v + Math.sin(a) * d, z + h * (.45 + R() * .5)]; bar(verde, [u, v, z], q, .01, '#4b6e38'); hojaL(q, a, h * .42, .03, h * .16, h * .19, VE[k % 5]); } },
    croton: (u, v, z, h) => { for (let k = 0; k < 15; k++) hojaL([u + (R() - .5) * .16, v + (R() - .5) * .16, z + h * R() * .6], R() * 6.28, h * .5, h * .4, h * .22, h * .07, ['#8d3a22', '#c98f2c', '#4c7031', '#a84a28'][k % 4]); },
    cuelga: (u, v, z, h) => { for (let k = 0; k < 6; k++) { const x = u + (R() - .5) * .3, l = h * (.5 + R() * .6), y = v - R() * .05; bar(verde, [x, y, z], [x + (R() - .5) * .08, y - .03, z - l], .006, '#4d7038'); for (let j = 0; j < l * 13; j++) { const zz = z - j / 13, a = R() * 6.28; hojaL([x, y, zz], a, .1, .0, .05, .035, VE[1 + (j + k) % 3]); } } },
    cactus: (u, v, z, h) => { const cs = ['#6d8463', '#4c6447'], T = (r, z0, z1, x) => { for (let k = 0; k < 14; k++) { const a = k * .4488, d = a + .4488, q = k & 1 ? .72 : 1, w = k & 1 ? 1 : .72; verde.quad([x + Math.cos(a) * r * q, v + Math.sin(a) * r * q, z0], [x + Math.cos(d) * r * w, v + Math.sin(d) * r * w, z0], [x + Math.cos(d) * r * w, v + Math.sin(d) * r * w, z1], [x + Math.cos(a) * r * q, v + Math.sin(a) * r * q, z1], null, t(cs[k & 1])); verde.tri([x + Math.cos(a) * r * q, v + Math.sin(a) * r * q, z1], [x + Math.cos(d) * r * w, v + Math.sin(d) * r * w, z1], [x, v, z1 + r * .8], null, t(cs[0])); } }; T(.085, z, z + h, u); if (h > 1.3) { const s = R() < .5 ? 1 : -1; bar(verde, [u, v, z + h * .5], [u + s * .2, v, z + h * .56], .04, cs[1]); T(.055, z + h * .54, z + h * .86, u + s * .2); } }
  };
  for (let k = 0; k < 12; k++) { const u = .4 + k * .48; mata[['ave', 'helecho', 'monstera', 'helecho'][k % 4]](u, -.34 + R() * .12, 3.72, [1.35, .5, .8, .55][k % 4]); if (k % 2 === 0) mata.cuelga(u + .15, -.75, 4, .55); }

  /* ── terraza de la entrada, gradas y andén ── */
  const zs = (u, v) => { const [x, y] = xy(u, v); return gt(x, y) - Z0; };
  const piso = (P, z, s, c, zf) => { for (const [u0, v0, u1, v1] of P) { const f = (u, v) => [u, v, zf ? zf(u, v) + z : z]; bald.quad(f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1), [u0 / s, v0 / s, u1 / s, v0 / s, u1 / s, v1 / s, u0 / s, v1 / s], t(c)); } };
  b(muros, -.1, -1.9, -1.5, 15.45, 1.95, 1.49, BLS); piso([[-.1, -1.9, 15.35, .05]], 0, 2.4, '#9d9a94');
  for (let k = 1; k <= 5; k++) { b(muros, 1.4, -1.9 - k * .36, -1.9, 6.4, .37, 1.9 - k * .17, '#b5b1a8'); b(muros, 12, -1.9 - k * .36, -1.9, 2.4, .37, 1.9 - k * .17, '#b5b1a8'); }
  /* andén de adoquín gris con su franja de ladrillo junto a las gradas; sigue la cuesta de la carrera */
  for (let u = -.2; u < 24.6; u += 1.24) for (const [v0, v1, c, s] of [[-5.75, -5.1, '#8f8c85', 1], [-5.1, -3.55, '#96938b', 1], [-3.55, -2.9, '#96503c', .8], [-2.9, -1.9, '#96503c', .8]]) { if (v0 === -5.1 && ((u > 6.2 && u < 8.4) || (u > 12.6 && u < 14.6) || (u > 17.2 && u < 19.2))) continue; if (v1 === -1.9 && u > 15) continue; piso([[u, v0, u + 1.24, v1]], .1, s, c, zs); }
  /* materas blancas del frente, con sus soportes de tubo negro */
  for (const [u, w] of [[-.05, 1.3], [5.1, 1.5], [8, 1.9], [10, 1.9], [14.5, .85]]) { b(muros, u, -1.85, .12, w, .5, .46, BL); b(menudo, u + .05, -1.8, .56, w - .1, .4, .025, '#3a2c22'); for (const x of [u + .15, u + w - .19]) { b(menudo, x, -1.88, 0, .04, .56, .12, NE); b(menudo, x, -1.89, .1, .04, .03, .4, NE); }
    for (let x = u + .28; x < u + w - .1; x += .42) mata[R() < .55 ? 'monstera' : 'croton'](x, -1.6, .57, .62 + R() * .3); }
  for (const u of [-.6, .2, 1]) { const z = zs(u, -2.6); mata.monstera(u, -2.45, z + .05, 1.1); }
  cil(salon, 6.75, -.75, 0, .2, .3, .85, '#77756f', 12); mata.cactus(6.75, -.75, .82, 1.5); mata.cactus(6.62, -.66, .82, .8);
  /* poste de la esquina y motos */
  { const z = zs(-.9, -5.4); cil(salon, -.9, -5.4, z, .16, .1, 9.2, '#a7a49c', 9); b(menudo, -1.5, -5.45, z + 8.2, 1.2, .1, .1, '#6a5a48'); }
  for (const [u, c] of [[9.6, '#a11d22'], [10.6, '#22262c'], [11.5, '#2b4f8f']]) moto(menudo, { a: [u, -4.35], tx: .25, ty: -.97, nx: -.97, ny: -.25 }, zs(u, -4.35) + .1, c);

  /* ── placa, piso y pasillo del primer piso ── */
  const uR = (v, k) => Math.min(6.14 + v * 1.1633 - k * 1.534, 11.27 - .0047 * (v - 4.41) - k, 11.24 - (v - 10.85) * 1.0392 - k * 1.44), uL = v => .009 * v + GR, V0 = GR, V1 = 12.0;
  const tiras = (paso, f) => { const L = [V0, V1, 4.41 - .06, 10.85 - .1]; for (let v = V0 + paso; v < V1 - .01; v += paso) L.push(v); L.sort((a, c) => a - c); for (let k = 1; k < L.length; k++) if (L[k] - L[k - 1] > .003) f(L[k - 1], L[k], k); };
  const PP = (B, z, s, c) => tiras(1.2, (a, d) => { const u0 = uL(a), u1 = uR(a, GR), w1 = uR(d, GR), w0 = uL(d); B.quad([u0, a, z], [u1, a, z], [w1, d, z], [w0, d, z], [u0 / s, a / s, u1 / s, a / s, w1 / s, d / s, w0 / s, d / s], t(c)); });
  PP(bald, 0, 2.4, '#7d7c7a'); PP(salon, PLACA, 1, '#d6d0c4'); PP(bald, Z2, 2.4, '#b9ae9c');
  bald.quad([.35, 0, 0], [4.75, 0, 0], [4.75, .26, 0], [.35, .26, 0], [0, 0, 1.8, 0, 1.8, .1, 0, .1], t('#7d7c7a'));
  for (const h of oB) { const p = [E(OR, h.a, 0, 0), E(OR, h.b, 0, 0), E(OR, h.b, -GR, 0), E(OR, h.a, -GR, 0)]; bald.quad(...p, [0, 0, 1, 0, 1, .1, 0, .1], t('#7d7c7a')); }
  bald.quad(E(ES, eP.a, 0, Z2), E(ES, eP.b, 0, Z2), E(ES, eP.b, -GR - .02, Z2), E(ES, eP.a, -GR - .02, Z2), null, t('#b9ae9c'));
  const tab = (u, v, w, d, h, c) => b(salon, u, v, 0, w, d, h || PLACA, c || DEN);
  /* pasillo blanco con la puerta de persiana negra al fondo; a la derecha se entra a Bianco Casa */
  tab(1.66, .25, .12, 2.55); b(salon, 1.66, 2.8, 2.3, .12, 1.4, .75, DEN); tab(1.66, 4.2, .12, .9); tab(.26, 4.98, 6.5, .12); b(salon, 6.76, 4.98, 2.35, 1.75, .12, .7, DEN); tab(8.51, 4.98, 2.4, .12);
  b(menudo, .5, 4.92, 0, .95, .07, 2.15, NE); for (let k = 0; k < 24; k++) b(menudo, .57, 4.895, .16 + k * .08, .81, .04, .045, '#2d2e31'); cil(menudo, 1.36, 4.88, 1, .018, .018, .14, '#c9b27a', 6);
  /* ventana de madera entre el pasillo y la tienda */
  for (const [v, z, d, h] of [[.75, .95, 1.6, .07], [.75, 2.15, 1.6, .07], [.75, .95, .07, 1.27], [2.28, .95, .07, 1.27], [1.52, .95, .05, 1.27]]) b(menudo, 1.63, v, z, .18, d, h, ROB);
  b(luz, 1.65, .82, 1.02, .005, 1.46, 1.13, '#e8dcc0'); b(luz, 1.785, .82, 1.02, .005, 1.46, 1.13, '#e8dcc0');

  /* ── muebles de uso repetido ── */
  /* mesa de mármol negro sobre pedestal, silla de listones blancos y sillón metálico del patio */
  const sombra = (u, v, z, a, d) => somb.quad([u - a, v - d, z + .008], [u + a, v - d, z + .008], [u + a, v + d, z + .008], [u - a, v + d, z + .008], null, [0, 0, 0]);
  const mesa = (u, v, z, w, c, serv) => { sombra(u, v, z, w * 1.35, w * 1.35); b(salon, u - w / 2, v - w / 2, z + .71, w, w, .035, c || '#1d1e20'); cil(salon, u, v, z, .035, .035, .71, NE, 6); b(salon, u - .2, v - .2, z, .4, .4, .025, NE); if (serv !== false) { cil(menudo, u - .05, v + .03, z + .745, .035, .045, .12, '#f3efe6', 8); mata.croton(u - .05, v + .03, z + .86, .16); for (const s of [-1, 1]) { cil(menudo, u + s * .2, v - s * .06, z + .746, .1, .115, .014, '#f7f5f0', 12); cil(menudo, u + s * .14, v + s * .2, z + .746, .03, .038, .08, '#dfe9ea', 8); } } };
  const silla = (u, v, z, a, c) => { sombra(u, v, z, .4, .4); const ca = Math.cos(a), sa = Math.sin(a), F = { a: [u, v], tx: ca, ty: sa, nx: sa, ny: -ca }, C = t(c || '#f4f3ef'); for (let k = 0; k < 5; k++) caja(menudo, F, -.2 + k * .083, -.135 + k * .083, -.21, .21, z + .44, z + .46, C);
    for (const p of [-.2, .2]) for (const q of [-.2, .2]) bar(menudo, E(F, p, q, z), E(F, p, q, z + (q < 0 ? .86 : .44)), .013, C); for (let k = 0; k < 5; k++) caja(menudo, F, -.2, .2, -.215, -.195, z + .52 + k * .075, z + .57 + k * .075, C); for (const p of [-.22, .22]) { caja(menudo, F, p - .015, p + .015, -.2, .18, z + .64, z + .66, C); bar(menudo, E(F, p, .17, z + .44), E(F, p, .17, z + .65), .011, C); } salon.quad(E(F, -.2, .2, z + .462), E(F, .2, .2, z + .462), E(F, .2, -.2, z + .462), E(F, -.2, -.2, z + .462), null, C.map(x => x * .93)); };
  /* silla: mira hacia −v con a = 0; el espaldar queda del lado contrario de la mesa */
  const juego = (u, v, z, w, n, c) => { mesa(u, v, z, w || .8, c); for (const [du, dv, a] of [[0, .68, 0], [0, -.68, Math.PI], [.68, 0, -Math.PI / 2], [-.68, 0, Math.PI / 2]].slice(0, n || 4)) silla(u + du, v + dv, z, a); };
  const domo = (u, v, z, zt) => { cil(menudo, u, v, z + .22, .007, .007, zt - z - .22, NE, 4); cil(menudo, u, v, z, .24, .07, .2, NE, 14); cil(menudo, u, v, z + .2, .05, .03, .06, '#b8995a', 8); cil(luz, u, v, z - .004, .215, .2, .012, '#fff1d2', 14); };
  const gota = (u, v, z) => { cil(menudo, u, v, z + .2, .005, .005, PLACA - z - .2, NE, 4); cil(vid, u, v, z, .05, .09, .1, '#f5efe0', 9); cil(vid, u, v, z + .1, .09, .025, .12, '#f5efe0', 9); cil(luz, u, v, z + .06, .024, .024, .06, '#ffd89a', 7); };

  /* ── Bianco Casa: la tienda del frente ── */
  const lote3 = ['#e9e2d3', '#c9b08a', '#7f9a83', '#d8d2c6', '#4c4f52', '#b77a4e', '#f4f0e8'];
  const estante = (u, v, w, d, n, h, f) => { b(salon, u, v, 0, w, d, .06, ROB); for (let k = 0; k <= n; k++) b(salon, u, v, .3 + k * h, w, d, .035, ROB); for (const [x, y] of [[u, v], [u + w - .04, v], [u, v + d - .04], [u + w - .04, v + d - .04]]) b(salon, x, y, 0, .04, .04, .33 + n * h, NE); for (let k = 0; k <= n; k++) { b(luz, u + .02, v + .02, .28 + k * h, w - .04, .015, .012, '#ffe3b0'); f(.335 + k * h, k); } };
  estante(2.1, 4.58, 3.6, .38, 4, .45, z => { for (let x = 2.3; x < 5.5; x += .27) { const q = R(); q < .4 ? cil(menudo, x, 4.77, z, .055 + R() * .03, .08, .1 + R() * .18, lote3[R() * 7 | 0], 10) : q < .7 ? b(menudo, x - .09, 4.66, z, .19, .22, .06 + R() * .2, lote3[R() * 7 | 0]) : cil(menudo, x, 4.77, z, .1, .11, .03 + R() * .05, '#f7f5f0', 12); } });
  mesa(3.4, 2.5, 0, 1.15, '#c49a68', false); for (let k = 0; k < 9; k++) cil(menudo, 3 + (k % 3) * .36, 2.15 + (k / 3 | 0) * .33, .746, .05 + R() * .05, .07 + R() * .06, .06 + R() * .2, lote3[k % 7], 10); juego(6.2, 2.9, 0, .8, 3); juego(5.5, .98, 0, .7, 0); silla(4.75, .98, 0, Math.PI / 2); mata.ave(2.15, .75, .4, 1.7); cil(salon, 2.15, .75, 0, .19, .23, .42, BL, 12);
  for (const [u, v] of [[3.4, 2.5], [6.2, 2.9], [5.5, 1.2], [8.6, 4.2]]) domo(u, v, 2.02, PLACA);

  /* ── barra, vitrina y panadería, de cara al patio ── */
  tab(3.5, 5.1, .14, 6.95); b(menudo, 3.63, 9.9, 0, .04, .92, 2.1, '#d9d5cc'); cil(menudo, 3.68, 10.35, 1.55, .13, .13, .02, '#8fb3b8', 12);
  { const u = 3.645, U = [[5.1, .55, 0], [9.85, .55, 0]]; for (const [a, d] of [[5.1, 4.8], [10.82, 1.2]]) bald.quad([u, a, .9], [u, a + d, .9], [u, a + d, 2.75], [u, a, 2.75], [a / .52, 1.7, (a + d) / .52, 1.7, (a + d) / .52, 5.3, a / .52, 5.3], t('#d9c4a0')); }
  b(salon, 3.65, 5.3, 0, .6, 4.4, .88, '#4a3b30'); b(salon, 3.63, 5.28, .88, .64, 4.44, .04, '#d9d6cf');
  for (const z of [1.42, 1.86, 2.3]) { b(salon, 3.65, 5.4, z, .34, 4.2, .035, ROB); b(luz, 3.96, 5.42, z - .012, .015, 4.16, .01, '#ffe0a8'); for (let v = 5.55; v < 9.5; v += .3) { const q = R(); if (q < .4) { cil(menudo, 3.83, v, z + .035, .11, .06, .1, ['#b9743a', '#c98b4c', '#a35d2c'][R() * 3 | 0], 9); } else if (q < .7) for (let j = 0; j < 4; j++) cil(menudo, 3.83, v, z + .035 + j * .018, .1, .115, .014, '#f7f5f0', 12); else { cil(menudo, 3.83, v, z + .035, .03, .03, .14, '#f7f5f0', 7); cil(menudo, 3.83, v, z + .17, .13, .13, .015, '#f7f5f0', 12); cil(menudo, 3.83, v, z + .185, .1, .09, .08, ['#e9d9b8', '#6a3a22', '#d9a0a0'][R() * 3 | 0], 11); } } }
  /* máquina de café, molinos y horno sobre el mostrador de atrás */
  b(menudo, 3.72, 5.75, .92, .46, .85, .42, '#c6c8ca'); b(menudo, 3.76, 5.8, 1.34, .38, .75, .05, NE); for (const v of [5.95, 6.4]) b(menudo, 4.18, v - .05, 1.05, .1, .1, .06, NE); for (const v of [6.8, 7.05]) { b(menudo, 3.8, v, .92, .2, .16, .3, NE); cil(menudo, 3.9, v + .08, 1.22, .06, .09, .2, '#7a5a3c', 9); }
  /* mostrador de concreto y vitrina de pasteles en la punta norte */
  const BU = 5.55; b(salon, BU, 5.7, 0, .72, 3.3, 1.02, '#a19f9a'); b(salon, BU - .05, 5.66, 1.02, .84, 3.38, .06, '#b4b2ac'); for (let k = 1; k < 4; k++) b(menudo, BU + .718, 5.7 + k * .825, 0, .006, .012, 1.02, '#7d7b76');
  b(salon, BU, 9, 0, .72, 1.75, .52, '#a19f9a'); b(menudo, BU, 9, .52, .72, 1.75, .03, NE); for (const v of [9, 10.72]) for (const u of [BU, BU + .69]) b(menudo, u, v, .52, .03, .03, .78, NE); b(menudo, BU, 9, 1.29, .72, 1.75, .03, NE);
  for (const z of [.55, .92]) { b(menudo, BU + .03, 9.03, z, .66, 1.69, .012, '#e8f1f3'); b(luz, BU + .66, 9.04, z + .34, .02, 1.66, .015, '#dff2ff'); for (let v = 9.2; v < 10.65; v += .21) for (const u of [BU + .2, BU + .5]) { const c = ['#6a3a22', '#f0dfc0', '#c7762f', '#b13246', '#e6b45c'][R() * 5 | 0]; R() < .5 ? cil(menudo, u, v, z + .015, .07, .06, .07, c, 9) : b(menudo, u - .07, v - .05, z + .015, .14, .1, .07, c); } }
  for (const [a, c] of [[[BU + .725, 9, .55], [BU + .725, 10.75, 1.29]]]) vid.quad([a[0], a[1], a[2]], [a[0], c[1], a[2]], [a[0], c[1], c[2]], [a[0], a[1], c[2]], null, t('#cfeaf2'));
  b(menudo, BU + .2, 8.5, 1.08, .3, .22, .03, NE); b(menudo, BU + .2, 8.68, 1.1, .3, .03, .26, NE); b(luz, BU + .22, 8.676, 1.13, .26, .003, .2, '#a9cfd6'); mata.croton(BU + .3, 6.1, 1.08, .4);
  for (let v = 6; v < 10.6; v += .62) gota(BU + .36, v, 2.0 + (v * 7 % 3) * .08);
  /* columnas negras y viga de acero del costado abierto; mesas junto al patio */
  for (const s of [.42, 3.2, 5.98]) { const p = E(OR, s, -.34, 0); cil(salon, p[0], p[1], 0, .06, .06, PLACA, NE, 8); } { const p = E(OR, .1, -.34, 0), q = E(OR, 6.3, -.34, 0); bar(salon, [p[0], p[1], 2.92], [q[0], q[1], 2.92], .09, NE); }
  for (const [u, v] of [[8.35, 6.35], [8.35, 8.5]]) juego(u, v, 0, .8, 4); juego(7.7, 11.05, 0, .75, 2); for (const [u, v] of [[8.35, 6.35], [8.35, 8.5], [7.7, 11.05]]) domo(u, v, 2, PLACA);
  for (let k = 0; k < 9; k++) for (let j = 0; j < 2; j++) cil(luz, 5 + j * 4.6, 5.6 + k * .75, PLACA - .02, .055, .055, .015, '#fff0cc', 9);

  /* ── segundo piso: cerchas blancas, cielo de tabla y lámparas negras ── */
  const zc = u => 7.32 - Math.abs(u - 5.62) * .172, CUM = 5.62;
  tiras(.19, (a, d, k) => { const c = t(['#c79f6d', '#bd9361', '#d0aa79', '#c49865'][(k * 7) % 4]), u0 = uL(a) - .1, w0 = uL(d) - .1, u1 = uR(a, GR - .1), w1 = uR(d, GR - .1), g = .006, bl = [.86, .86, .85];
    const pl = (B, p, q, r, s, z, col) => B.quad([p, a + g, zc(p) + z], [q, a + g, zc(q) + z], [r, d - g, zc(r) + z], [s, d - g, zc(s) + z], null, col);
    const m = Math.min(CUM, u1), n = Math.min(CUM, w1); pl(salon, u0, m, n, w0, -.1, c); pl(muros, u0, m, n, w0, .02, bl); if (u1 > CUM || w1 > CUM) { const p = Math.max(CUM, u1), q = Math.max(CUM, w1); pl(salon, CUM, p, q, CUM, -.1, c); pl(muros, CUM, p, q, CUM, .02, bl); } });
  bar(muros, [CUM, .2, 7.36], [CUM, 12.1, 7.36], .06, '#dcdcda');
  for (const v of [1.5, 3.6, 5.7, 7.8, 9.9, 11.4]) { const l = uL(v), r = uR(v, GR), zi = 6.18, q = '#f1efe9'; bar(salon, [l, v, zi], [r, v, zi], .07, q); const e = Math.min(r, CUM); bar(salon, [l, v, zc(l) - .17], [e, v, zc(e) - .17], .06, q); if (r > CUM + .1) bar(salon, [CUM, v, zc(CUM) - .17], [r, v, zc(r) - .17], .06, q); if (r > CUM + .3) bar(salon, [CUM, v, zi], [CUM, v, zc(CUM) - .17], .055, q);
    for (const [p, s] of [[CUM - 1.9, -1], [CUM + 1.9, 1]]) if (p < r - .2) { bar(menudo, [p, v, zi], [p, v, zc(p) - .17], .045, q); if (CUM < r) bar(menudo, [CUM, v, zi + .05], [p, v, zc(p) - .2], .04, q); if (p + s * 1.7 < r) bar(menudo, [p, v, zi + .05], [p + s * 1.7, v, zc(p + s * 1.7) - .2], .04, q); }
    for (const u of [2.4, 4.7, 7.3, 9.4]) if (u < r - .8) domo(u, v, Z2 + 2.02, zi); }
  /* barra oscura del costado occidental, con botellas */
  { const z = Z2; b(salon, 1.35, 6.1, z, .6, 3.8, 1.05, '#2b2623'); b(salon, 1.3, 6.05, z + 1.05, .74, 3.9, .05, '#16171a'); b(salon, .38, 6.1, z, .4, 3.8, .9, '#2b2623'); for (const h of [1.25, 1.65, 2.05]) { b(salon, .38, 6.1, z + h, .26, 3.8, .03, NOG); b(luz, .62, 6.12, z + h - .012, .012, 3.76, .01, '#ffdc9c'); for (let v = 6.25; v < 9.8; v += .14) { const c = ['#2f4f35', '#7b4a22', '#cfd8d3', '#5b1f24', '#c8a14e'][R() * 5 | 0], k = .2 + R() * .06; cil(menudo, .5, v, z + h + .03, .035, .035, k, c, 7); cil(menudo, .5, v, z + h + .03 + k, .014, .014, .07, c, 5); } } for (let v = 6.6; v < 9.8; v += .8) { cil(salon, 2.35, v, z, .17, .17, .02, NE, 10); cil(salon, 2.35, v, z, .025, .025, .72, NE, 6); cil(salon, 2.35, v, z + .72, .17, .18, .06, '#4a3426', 12); } }
  /* sofás con cojines contra la ventana del frente y mesas */
  const sofa = (u, v, w) => { const z = Z2; b(salon, u, v, z + .08, w, .82, .32, '#cfc6b6'); b(salon, u, v, z + .4, w, .22, .42, '#cfc6b6'); for (const x of [u - .14, u + w]) b(salon, x, v, z + .08, .14, .82, .55, '#c4bbab'); for (let k = 0; k < w / .55 - 1; k++) b(menudo, u + .1 + k * .55, v + .22, z + .42, .42, .13, .36, ['#2b2c2e', '#f1ede4', '#8a9a86', '#c08a4d'][k % 4]); };
  sofa(1.5, .45, 2.4); b(salon, 2.1, 1.75, Z2 + .36, 1.1, .55, .04, NOG); for (const x of [2.15, 3.12]) b(salon, x, 1.8, Z2, .04, .45, .36, NE); sofa(1, 10.95, 2.2);
  for (const [u, v, n] of [[5.2, 2.2, 3], [7.4, 4, 4], [4.6, 5, 4], [9.55, 5.4, 4], [5.2, 8, 4], [9.5, 8.1, 4], [6.6, 10.6, 3]]) juego(u, v, Z2, .8, n, '#3b2a20'); for (const [u, v] of [[.65, 1.3], [10.4, 10.35], [.6, 5.2]]) { cil(salon, u, v, Z2, .17, .22, .42, BL, 12); mata.ave(u, v, Z2 + .4, 1.9); }
  /* baranda de la ventana del frente hacia la jardinera */
  for (const z of [Z2 + 1]) bar(menudo, [1.3, .33, z], [4.85, .33, z], .018, NE);

  /* ── patio bajo cubierta de vidrio ── */
  const G0 = 11.36, G1 = 15.25, GC = (G0 + G1) / 2, VP0 = .15, VP1 = 11.2, ZA = 3.05, ZC = 4.35;
  piso([[11.2, .05, 15.35, 16.6], [6.2, .05, 11.2, 4.4], [9.6, 10.85, 11.2, 13.4], [.0, 12.4, 9.6, 13.4], [15.35, 11.2, 15.55, 13], [15.35, 13, 17.7, 16.6]], -.012, 2.4, '#8f8d89');
  for (let v = VP0; v <= VP1 + .01; v += (VP1 - VP0) / 6) { for (const [p, q] of [[G0, GC], [G1, GC]]) bar(salon, [p, v, ZA], [q, v, ZC], .04, NE); bar(salon, [G0, v, ZA], [G1, v, ZA], .03, NE); bar(menudo, [GC, v, ZA], [GC, v, ZC], .02, NE); cil(salon, G1 - .06, v, 0, .045, .045, ZA, NE, 6); if (v < 4.3) cil(salon, G0 + .02, v, 0, .045, .045, ZA, NE, 6); }
  for (const [u, z] of [[G0, ZA], [G1, ZA], [GC, ZC]]) bar(salon, [u, VP0, z], [u, VP1, z], .045, NE); for (const f of [.33, .67]) for (const [p, s] of [[G0, 1], [G1, -1]]) { const u = p + s * f * (GC - G0), z = ZA + f * (ZC - ZA); bar(menudo, [u, VP0, z], [u, VP1, z], .022, NE); }
  const VT = '#dbe9ea', q3 = (a, c, d, e) => vid.quad(a, c, d, e, null, t(VT)); q3([G0, VP0, ZA + .05], [GC, VP0, ZC + .05], [GC, VP1, ZC + .05], [G0, VP1, ZA + .05]); q3([GC, VP0, ZC + .05], [G1, VP0, ZA + .05], [G1, VP1, ZA + .05], [GC, VP1, ZC + .05]); for (const v of [VP0, VP1]) vid.tri([G0, v, ZA], [G1, v, ZA], [GC, v, ZC], null, t(VT));
  /* triángulo de vidrio plano delante del chaflán */
  vid.tri([6.5, .15, ZA], [G0, .15, ZA], [G0, 4.4, ZA], null, t(VT)); bar(salon, [6.3, .15, ZA], [G0, .15, ZA], .045, NE); bar(salon, [6.4, .2, ZA], [G0 - .04, 4.36, ZA], .035, NE); for (const u of [8, 9.7]) { bar(menudo, [u, .15, ZA], [u, (u - 6.14) / 1.1633, ZA], .025, NE); cil(salon, u, .15, 0, .045, .045, ZA, NE, 6); }
  /* alero acanalado a rayas del frente */
  for (let u = 6.5, k = 0; u < 15.4; u += .16, k++) { const c = t(k % 4 < 2 ? '#e9e8e4' : '#b9bab8'), h = k & 1 ? .02 : 0; salon.quad([u, -1.75, 2.62 + h], [u + .16, -1.75, 2.64 - h], [u + .16, .2, 3.02 - h], [u, .2, 3 + h], null, c); }
  bar(salon, [6.5, -1.72, 2.58], [15.4, -1.72, 2.58], .035, NE); for (const u of [6.6, 9.6, 12, 15.3]) cil(salon, u, -1.72, 0, .035, .035, 2.6, NE, 6);
  /* antepecho del frente con matas altas; se entra entre 12,1 y 14,2 */
  for (const [u, w] of [[7.6, 4.5], [14.2, 1.1]]) { b(muros, u, .06, 0, w, .5, .72, BL); b(menudo, u + .05, .1, .72, w - .1, .42, .02, '#3a2c22'); for (let x = u + .25; x < u + w - .1; x += .45) mata[['ave', 'monstera', 'helecho'][R() * 3 | 0]](x, .32, .74, .8 + R() * .9); }
  /* muro oriental de ladrillo blanco con la B, materas y cactus; más al fondo se pasa a la terraza */
  const muroL = (u, v0, v1, z, th) => { const l = v1 - v0, k = .92; lad.quad([u, v1, 0], [u, v0, 0], [u, v0, z], [u, v1, z], [0, 0, l / k, 0, l / k, z / k, 0, z / k], t('#f2f0ea')); lad.quad([u + th, v0, -.8], [u + th, v1, -.8], [u + th, v1, z], [u + th, v0, z], [0, 0, l / k, 0, l / k, z / k, 0, z / k], t('#eceae4')); b(muros, u - .03, v0 - .03, z, th + .06, l + .06, .06, BL); for (const v of [v0, v1]) lad.quad([u, v, 0], [u + th, v, 0], [u + th, v, z], [u, v, z], [0, 0, th / k, 0, th / k, z / k, 0, z / k], t('#e8e6e0')); };
  muroL(15.33, .1, 8.9, 2.95, .2);
  b(muros, 14.72, 2.1, 0, .58, 6.3, .5, BLS); b(menudo, 14.77, 2.15, .5, .48, 6.2, .02, '#c9c0ae'); for (let v = 2.4; v < 8.3; v += .42) if (Math.abs(v - 4.75) > .75) mata.cactus(15, v + R() * .1, .5, .7 + R() * 1.5); else mata.cactus(15, v, .5, .35 + R() * .2);
  /* toldo rayado sobre la puerta que da al patio */
  for (let k = 0; k < 11; k++) { const s0 = .35 + k * .53, s1 = s0 + .53, c = t(k & 1 ? '#1b1c1e' : '#f1efe9'); salon.quad(E(OR, s0, .02, 3), E(OR, s1, .02, 3), E(OR, s1, .82, 2.72), E(OR, s0, .82, 2.72), null, c); salon.quad(E(OR, s0, .82, 2.72), E(OR, s1, .82, 2.72), E(OR, s1, .82, 2.55), E(OR, s0, .82, 2.55), null, c); }
  /* sombrillas a rayas: ocho caras con tres listas negras cada una, varillas de madera */
  const sombrilla = (u, v) => { const r = 1.02, z = 2.18, h = 2.72; cil(salon, u, v, 0, .022, .022, 2.8, ROB, 6); cil(salon, u, v, 0, .22, .2, .07, '#3a3a3c', 12); for (let k = 0; k < 8; k++) { const a = k * .7854, c = a + .7854, P = (f, g) => { const x = Math.cos(a) * (1 - g) + Math.cos(c) * g, y = Math.sin(a) * (1 - g) + Math.sin(c) * g; return [u + x * r * f, v + y * r * f, h - (h - z) * f]; }; for (let j = 0; j < 6; j++) { const col = t(j & 1 ? '#f4f2ec' : '#1a1b1d'); menudo.quad(P(.02, j / 6), P(1, j / 6), P(1, (j + 1) / 6), P(.02, (j + 1) / 6), null, col); const p = P(1, j / 6), q = P(1, (j + 1) / 6); menudo.quad([p[0], p[1], p[2] - .13], [q[0], q[1], q[2] - .13], q, p, null, col); } const e = P(1, 0); bar(menudo, [u, v, h - .06], [e[0], e[1], e[2] - .02], .009, ROB); const m = P(.55, 0); bar(menudo, [u, v, 2.05], [m[0], m[1], m[2] - .02], .008, ROB); } };
  for (const [u, v] of [[13.35, 2.9], [13.35, 5.2], [13.35, 7.5], [13.35, 9.75]]) { juego(u + .32, v, 0, .75, 4); sombrilla(u - .22, v + .42); } juego(9.6, 1.75, 0, .75, 3);
  /* banca de madera junto al chaflán, globos de luz en poste curvo y matas grandes */
  b(salon, 11.55, 4.75, .4, .42, 1.2, .06, ROB); for (const v of [4.8, 5.8]) b(salon, 11.6, v, 0, .32, .06, .4, NE);
  const globo = (u, v, s) => { cil(salon, u, v, 0, .09, .09, .03, NE, 10); let p = [u, v, 0]; for (let k = 1; k <= 7; k++) { const a = k / 7, q = [u + s * .42 * Math.pow(a, 3), v, 2.1 * a - .16 * Math.pow(a, 6)]; bar(menudo, p, q, .016, NE); p = q; } const c = [p[0], p[1], p[2] - .2], r = .14; for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) { const S = (a, e) => [c[0] + r * Math.sin(a * Math.PI / 6) * Math.cos(e * Math.PI / 6), c[1] + r * Math.sin(a * Math.PI / 6) * Math.sin(e * Math.PI / 6), c[2] + r * Math.cos(a * Math.PI / 6)]; luz.quad(S(i, j), S(i + 1, j), S(i + 1, j + 1), S(i, j + 1), null, t('#fff3da')); } for (let k = 0; k < 14; k++) { const a = k * .4488, d = a + .4488; bar(menudo, [c[0] + Math.cos(a) * .19, c[1], c[2] + Math.sin(a) * .19], [c[0] + Math.cos(d) * .19, c[1], c[2] + Math.sin(d) * .19], .009, NE); } };
  for (const [u, v, s] of [[14.55, 1.2, -1], [14.55, 8.75, -1], [11.7, 4.1, 1], [11.75, 10.6, 1], [8.4, 1.1, 1]]) globo(u, v, s);
  const palo = (u, v, h) => { cil(salon, u, v, .4, .035, .022, h - .4, '#8b7a66', 7); cil(salon, u, v, 0, .24, .3, .45, BL, 12); for (let k = 0; k < 46; k++) { const a = R() * 6.28, d = R() * .75, z = h - .5 + R() * .75; hojaL([u + Math.cos(a) * d * .6, v + Math.sin(a) * d * .6, z], a, .26, .06, .1, .055, VE[1 + k % 3]); } for (let k = 0; k < 6; k++) bar(verde, [u, v, h - .6], [u + Math.cos(k) * .5, v + Math.sin(k) * .5, h - .05], .01, '#8b7a66'); };
  palo(11.75, 8.2, 2.7); palo(12, 1, 2.65); palo(14.6, 9.6, 2.7); palo(7.9, 1.05, 2.5);
  for (const [u, v, k, h] of [[11.7, 3.3, 'ave', 2], [11.72, 6.4, 'monstera', 1.1], [10.4, 3.05, 'monstera', 1.2], [14.9, 10.9, 'helecho', .8], [11.75, 9.5, 'helecho', .7], [10.5, .95, 'ave', 1.8]]) { cil(salon, u, v, 0, .17, .24, .42, k === 'ave' ? '#77756f' : BL, 12); mata[k](u, v, .4, h); }

  /* ── escalera de atrás, con pasamanos encendido y muro curvo de piedra ── */
  { const D = E(ES, (eP.a + eP.b) / 2, 0, 0), dx = .845, dy = .535, n = 20, hu = .262, w = .6, c0 = 1.0, P = (l, o, z) => [D[0] + dx * l - dy * o, D[1] + dy * l + dx * o, z], F = { a: [D[0], D[1]], tx: dx, ty: dy, nx: -dy, ny: dx }, cc = '#cbc8c0';
    caja(muros, F, -.12, c0, -w, w, Z2 - .2, Z2, t(cc)); for (let k = 1; k < n; k++) { const z = Z2 - k * Z2 / n; caja(muros, F, c0 + (k - 1) * hu, c0 + k * hu + .02, -w, w, Math.max(0, z - .3), z, t(cc)); } for (const l of [.75, 3]) for (const o of [-.45, .45]) { const p = P(l, o, 0), h = l < c0 ? Z2 - .2 : Z2 * (1 - ((l - c0) / hu) / n) - .3; cil(muros, p[0], p[1], 0, .07, .07, h, NE, 8); }
    const lar = c0 + (n - 1) * hu; for (const o of [-w + .03, w - .03]) { const A = P(.05, o, Z2 + .95), B = P(c0, o, Z2 + .95), C = P(lar, o, 1.05); bar(salon, A, B, .022, NE); bar(salon, B, C, .022, NE); bar(luz, [A[0], A[1], A[2] - .035], [B[0], B[1], B[2] - .035], .01, '#ffe2a6'); bar(luz, [B[0], B[1], B[2] - .035], [C[0], C[1], C[2] - .035], .01, '#ffe2a6'); for (let l = .05; l <= lar; l += .131) { const z = l < c0 ? Z2 : Z2 - (l - c0) / hu * Z2 / n; bar(menudo, P(l, o, z - (l < c0 ? 0 : .16)), P(l, o, z + .95), .008, NE); } }
    let a = null; for (let k = 0; k <= 16; k++) { const f = k / 16, l = -.6 + f * 7.2, o = 1.15 + 5 * Math.pow(Math.max(0, f - .6), 2), p = P(l, o, 0); if (p[1] > 16.15) p[1] = 16.15; if (a) { const h = 2.4 - f * .9, c = t(k & 1 ? '#b7ada0' : '#aaa194'), L = Math.hypot(p[0] - a[0], p[1] - a[1]); lad.quad([a[0], a[1], 0], [p[0], p[1], 0], [p[0], p[1], h], [a[0], a[1], h], [0, 0, L / 1.4, 0, L / 1.4, h / 1.4, 0, h / 1.4], c); lad.quad([p[0] - dy * .3, p[1] + dx * .3, 0], [a[0] - dy * .3, a[1] + dx * .3, 0], [a[0] - dy * .3, a[1] + dx * .3, h], [p[0] - dy * .3, p[1] + dx * .3, h], [0, 0, L / 1.4, 0, L / 1.4, h / 1.4, 0, h / 1.4], c); muros.quad([a[0], a[1], h], [p[0], p[1], h], [p[0] - dy * .3, p[1] + dx * .3, h], [a[0] - dy * .3, a[1] + dx * .3, h], null, t('#c9c2b6')); if (k % 3 === 0) mata.helecho(p[0] - dy * .15, p[1] + dx * .15, h, .3); } a = p; } }
  /* cerramiento bajo del fondo y del lindero */
  b(muros, -.1, 16.5, -.3, 17.9, .15, 2.1, BLS); b(muros, 17.65, 13, -.3, .15, 3.65, 2.1, BLS); b(muros, 0, 12.3, 0, .15, 4.2, 1.6, BLS);

  /* ── terraza de baldosa roja, dos gradas arriba ── */
  { const [u0, v0, u1, v1] = [15.53, 3.6, 24, 13], pt = (a, c, d, e) => bald.quad([a, c, ZT], [d, c, ZT], [d, e, ZT], [a, e, ZT], [a / 1.8, c / 1.8, d / 1.8, c / 1.8, d / 1.8, e / 1.8, a / 1.8, e / 1.8], t('#bb6a48')); pt(u0 + .3, v0, u1, v1); pt(15.35, 8.9, 15.84, 11.2); b(salon, 15.02, 8.95, 0, .34, 2.2, ZT / 2, '#a9593b');
    for (const [a, c, w, d] of [[u0, v0, 8.47, .18], [u1 - .18, v0, .18, 9.4], [u0, v1 - .18, 8.47, .18]]) { b(muros, a, c, -.9, w, d, 1.9, BL); b(muros, a - .02, c - .02, 1, w + .04, d + .04, .05, BL); }
    for (const [a, c, w, d] of [[15.6, 4.1, 3, .7], [20.2, 4.1, 3.4, .7], [22.9, 6.4, .7, 4.4], [16.5, 12, 6, .65]]) { b(muros, a, c, ZT, w, d, .4, BLS); b(menudo, a + .06, c + .06, ZT + .38, w - .12, d - .12, .03, '#3a2c22'); const n = Math.max(w, d) / .5 | 0; for (let k = 0; k < n; k++) { const f = (k + .5) / n; mata[['ave', 'helecho', 'monstera', 'croton'][(k * 3 + (a | 0)) % 4]](w > d ? a + w * f : a + w / 2, w > d ? c + d / 2 : c + d * f, ZT + .4, .5 + R() * .35); } }
    for (const [u, v] of [[17.6, 6.7], [20.6, 6.7], [17.6, 10], [20.6, 10]]) juego(u, v, ZT, .8, 4); }

  /* campana de zinc de la cocina, sobre el lado occidental */
  b(muros, 1.3, 9.2, 6.55, .8, .8, 1.7, '#a9adb0'); b(muros, 1.15, 9.05, 8.3, 1.1, 1.1, .08, '#c0c4c6'); for (const [u, v] of [[1.2, 9.1], [2.15, 9.1], [1.2, 10.05], [2.15, 10.05]]) b(menudo, u, v, 8.2, .04, .04, .12, '#8c9092');

  /* ── letras ── */
  const pinta = (q, F, s, o, z, w, h) => { const r = LET[q], a = r[0] / 1024, c = r[2] / 1024, y0 = 1 - r[3] / 1024, y1 = 1 - r[1] / 1024; letras.quad(E(F, s, o, z), E(F, s + w, o, z), E(F, s + w, o, z + h), E(F, s, o, z + h), [a, y0, c, y0, c, y1, a, y1]); };
  pinta('casa', FR, 3.55, .02, 2.88, 2.35, .3); pinta('vinilo', FR, 2.72, -.085, 1.1, .85, .43); pinta('hora', FR, 2.77, -.085, .78, .75, .28); pinta('num', FR, 4.98, .012, 1.75, .55, .14);
  { const W1 = { a: [15.31, 5.41], tx: 0, ty: -1, nx: -1, ny: 0 }; pinta('b', W1, 0, .01, 1.05, 1.32, 1.72); b(luz, 15.29, 4, 2.88, .02, 1.5, .02, '#ffe9c0'); }
  { const W2 = { a: [3.66, 9.85], tx: 0, ty: 1, nx: 1, ny: 0 }; pinta('carta', { ...W2, a: [3.66, 10.9] }, 0, .02, 1.35, .95, .84); pinta('bpan', { a: [5.62, 6.3], tx: 0, ty: 1, nx: 1, ny: 0 }, 0, .66, .42, 1.9, .4); }

  /* sombras de contacto de los muebles grandes */
  for (const [u, v, z, a, d] of [[5.9, 8.2, 0, .85, 3.2], [3.95, 7.5, 0, .75, 2.9], [3.9, 4.77, 0, 2.2, .5], [1.65, 8, Z2, .8, 2.4], [2.7, .9, Z2, 1.7, .8], [2.1, 11.3, Z2, 1.6, .8], [15, 5.2, 0, .7, 3.7], [11.75, 5.3, 0, .5, .9]]) sombra(u, v, z, a, d);

  /* ── materiales ── */
  /* revoque: manchas suaves, y sombra de contacto donde los muros tocan piso y cielo (cuesta dos senos por píxel) */
  const PATINA = `#include <color_fragment>
    { float m = sin(vLoc.x * 1.7 + sin(vLoc.z * 2.3) * 1.3) * sin(vLoc.y * 2.1 + vLoc.z * 1.1 + sin(vLoc.x * .9)); float q = vLoc.y < 3.2 ? vLoc.y : vLoc.y - 3.35; float vert = 1. - abs(normalize(cross(dFdx(vLoc), dFdy(vLoc)) + vec3(1e-9)).y);
      float s = (exp(-max(q, 0.) * 5.) * .2 + (vLoc.y < 3.05 ? exp(-(3.05 - vLoc.y) * 4.) * .13 : 0.)) * vert; diffuseColor.rgb *= (1. + m * .022) * (1. - s); }`;
  const mate = (calor, o) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.DoubleSide, ...o }); m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vLoc;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLoc = position;'); s.fragmentShader = 'varying vec3 vLoc;\n' + s.fragmentShader.replace('#include <color_fragment>', PATINA); if (calor) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.5,.39,.26) * ' + calor.toFixed(2) + ' * (.76 + .24 * normal.y);'); }; m.customProgramCacheKey = () => 'bianco' + calor; return m; };
  const pon = (buf, mat, lejos, choca, sombra) => { const m = buf.mesh(mat, sombra); if (!m) return; m.userData.lejos = lejos; if (!choca) m.userData.sinChoque = true; grupo.add(m); };
  pon(muros, mate(0, { roughness: .9 }), 2600, true, true); { const map = texLadrillo(); pon(median, mate(0, { map, roughness: .9 }), 700, false); pon(lad, mate(.3, { map, roughness: .9 }), 700, true); } pon(bald, mate(.5, { map: texBaldosa(), roughness: .6 }), 260, true); pon(salon, mate(.9), 260, true); pon(menudo, mate(.7), 110, false); pon(verde, mate(.18, { roughness: .7 }), 170, false, true);
  { const tS = lienzo(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.5, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }); pon(somb, new THREE.MeshBasicMaterial({ map: tS, vertexColors: true, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 60, false); }
  pon(luz, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 240, false); pon(letras, new THREE.MeshBasicMaterial({ map: texLetras(), alphaTest: .4 }), 260, false);
  pon(vid, new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, opacity: .2, roughness: .12, metalness: .1, vertexColors: true, side: THREE.DoubleSide }), 500, true);
  grupo.updateMatrixWorld(true); grupo.matrixAutoUpdate = false; G.scene.add(grupo); BIAN.group = grupo; BIAN.z = Z0; BIAN.xy = xy;
  BIAN.tri = grupo.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
}
