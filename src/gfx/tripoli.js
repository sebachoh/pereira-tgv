/* Edificio Trípoli (Pereira, avenida Juan B. Gutiérrez n.º 19-12): consultorios y oficinas, con el Oxxo en el primer piso.
   La planta sale de OpenStreetMap (vía 1337150699) y las cotas de cubierta, del IGAC 1:1.000 (elemento 7328): 1449,3 m la barra de la avenida y
   entre 1444,8 y 1446,1 el cuerpo de atrás. Lo demás, de Street View (febrero de 2026), de la foto aérea y de las fotos del sitio en Google Maps:
   · la barra alta remata en una punta afilada; un marco blanco baja del alero por el testero suroccidental hasta la calle;
   · en la avenida, el cajón de vidrio que vuela sobre el Oxxo, cuatro balcones rojos con baranda negra y el muro de paneles gris oscuro con el
     nombre en letras sueltas y la «I» hecha un rombo de tres colores;
   · hacia la Oval Médica, el alero en punta sostenido por un mástil blanco que se abre en ramas, los antepechos rojos y otro cajón de vidrio;
   · en el testero, siete antepechos rojos hundidos junto al muro blanco; la terraza de piedra beis con su escalinata y sus sombrillas rojas;
   · al pie del testero, la construcción baja de concreto y ladrillo del parqueadero público, con la enredadera hacia la avenida.
   Estimado: el alto de los pisos (3,55 m, por el paso de los antepechos rojos en la foto), la profundidad de los retiros, la fachada de atrás, que no se ve
   desde ninguna calle, los equipos de la cubierta y las luces de noche. Los avisos van en letra corriente, sin emblemas. */
import * as THREE from 'three';
import { W } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { cyl, beam } from './victoria.js';
import { Obra, Mascara, caja, dentro, rnd, suelo } from './bloques.js';
import { lado, Lienzo, PALO } from './coomnes.js';

export const TRIPO = { ready: false, tri: 0, ocultos: 0 };

/* esquinas: S y N, los extremos de la fachada de la avenida; R0, el otro canto del testero; W0 y NW, el costado de atrás */
const S = [3868.9, 2191.1], N = [3885.6, 2209.9], R0 = [3852.8, 2193.9], W0 = [3840.1, 2198.8], NW = [3843.4, 2219.6], NE = [3884.6, 2213.4];
const FF = lado(S, N), FN = lado(NE, NW), FS = lado(R0, S), FO = lado(NW, W0), LB = FF.L, LN = FN.L, LS = FS.L;
/* piso de la terraza, alto de piso, cubiertas alta y baja */
const Z0 = 1419.6, HP = 3.55, ZA = 1449.3, ZB = 1445.5, zp = k => Z0 + HP * k, ZV0 = Z0 + 6.15, ZV1 = zp(6) + .65;
const R1 = FF.pt(13.6, -13.5), I1 = FF.pt(13.6, -6.8), I2 = [3878, 2211.6], I3 = [3882.4, 2210.9];
const ALTA = [S, N, I3, I2, I1, R1, R0], BAJA = [W0, [3854.2, 2196.7], R1, I1, I2, I3, NE, NW], PLANTA = [W0, [3854.1, 2196.7], R0, S, N, I3, NE, NW];
/* la terraza: su muro hacia la avenida, de B a N, se abre de la fachada hacia el sur; la escalinata la corta */
const B = [3868, 2186.4], FT = lado(B, [3885.3, 2209.4]), LT = FT.L, E0 = 11.2, E1 = 16.1, NG = 13, HU = .29;
const ZOC = [[3850.5, 2184.6], [3860.8, 2182.7], [3864.6, 2186.9], [3865.2, 2191.5], [3853, 2193.6], [3852.2, 2189.4]], ZZ = Z0 + 2;
/* borde de la zona dura del norte: la punta y el paso junto a la fachada */
const PASO = 2.7, TIP = [[3888.2, 2210.4], [3888.2, 2215.5]];
const TERR = [B, FT.pt(E0, 0), FT.pt(E0, -NG * HU + 1.5), FT.pt(E1, -NG * HU + 1.5), FT.pt(E1, 0), FT.pt(LT, 0), ...TIP, FN.pt(LN, PASO), NW, W0, R0, [3864.9, 2189.2], [3864.6, 2186.9]];
/* andén de la avenida, del borde que ya tiene (juanb.js) hasta la terraza */
const filo = u => [3865.6 + .662 * u, 2181.3 + .75 * u];

const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const BLA = C('#ecebe7'), HUE = C('#d2d1cc'), SOM = C('#a9a9a6'), ROJ = C('#c8322c'), CON = C('#a5a29a'), COO = C('#85827b'), NEG = C('#1d1f21'), LOS = C('#a9a8a2'), OXR = C('#c4202b');
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ───────── antes de levantar la ciudad: fuera el bloque genérico y los árboles del mapa ───────── */
export function prepTripoli() {
  if (!W.cellPT || !W.bHide) return; let nh = 0;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x > 3835 && x < 3890 && y > 2180 && y < 2225 && dentro(x, y, PLANTA)) { W.bHide[b] = 1; nh++; } }
  const m = new Mascara(3825, 2170, 3905, 2230, 2); m.poli(PLANTA, 1.5); m.poli(TERR, 1); m.poli(ZOC, 1); m.poli([filo(-2), filo(47), TIP[1], TIP[0], B, ZOC[1]], .5); m.aplica();
  TRIPO.ocultos = nh; TRIPO.ready = nh > 0;
}

/* ───────── calcas ───────── */
function calcas() {
  const A = new Lienzo(1024, 2048), R = rnd(1912), PERF = '#c3cccd';
  /* muro cortina: nx paños por piso y, de abajo arriba en cada piso, un paño oscuro y tres de vidrio. tono(f): verdoso (1) o azul noche (0); enc: paños encendidos */
  const cortina = (k, w, h, nx, pisos, ppm, tono, enc) => A.add(k, w, h, ppm, d => { d.rr(0, 0, w, h, '#22303c'); const a = w / nx, hp = h / pisos, b = hp / 4;
    for (let f = 0; f < pisos; f++) { const v = tono(f); for (let q = 0; q < 4; q++) for (let i = 0; i < nx; i++) { const x = i * a, y = f * hp + q * b, r = R();
      if (q === 0) d.grad(x, y, a, b, v ? '#4a5d64' : '#3b4a58', v ? '#36474d' : '#2c3947'); else if (v) d.grad(x, y, a, b, r < .12 ? '#6d8a8c' : '#bfe0d2', r < .12 ? '#4a6266' : '#8fb8ac'); else d.grad(x, y, a, b, r < .25 ? '#8aa7a8' : '#5f7883', r < .25 ? '#5b777b' : '#3d505c');
      if (q && r > .55) d.r(x + a * .1, y, a * .8, b * (.3 + r * .5), v ? 'rgba(235,245,235,.16)' : 'rgba(160,185,200,.12)'); }
      let i = 0; while (i < nx) { const n = 2 + ((R() * 3) | 0), on = R() < enc; if (on) d.luz(i * a, f * hp + b, Math.min(n, nx - i) * a, b * 3, ['#e8f0ff', '#ffe6b8', '#dce8f4'][(R() * 3) | 0]); i += n; } }
    for (let i = 0; i <= nx; i++) { d.r(i * a - .03, 0, .06, h, PERF); d.luz(i * a - .03, 0, .06, h, '#000'); } for (let q = 0; q <= pisos * 4; q++) { const g = q % 4 ? .045 : .08; d.r(0, q * b - g / 2, w, g, PERF); d.luz(0, q * b - g / 2, w, g, '#000'); } });
  cortina('cajA', 12.4, ZV1 - ZV0, 12, 4.5, 40, f => f >= 2, .4);
  cortina('cajN', 16.5, ZV1 - ZV0, 14, 4.5, 34, f => f % 3 === 1, .35);
  cortina('atras', 10.5, HP * 2, 8, 2, 34, () => 0, .3);
  cortina('alto', 12, 6.6, 12, 2, 34, () => 0, .15);
  cortina('tira', 2.4, 6.6, 3, 2, 40, () => 0, 0);
  /* ventana de los retiros: baranda de vidrio abajo y paños oscuros */
  const ventana = (k, w, n, enc) => A.add(k, w, 2.6, 40, d => { d.rr(0, 0, w, 2.6, '#8f9597'); const a = w / n; for (let i = 0; i < n; i++) { d.grad(i * a + .04, .05, a - .08, .85, '#39454e', '#262f37'); d.grad(i * a + .04, .95, a - .08, 1.6, '#5a6a74', '#28323a'); if (R() < .4) d.r(i * a + .04, 1.5, a - .08, 1.05, 'rgba(214,214,205,.5)'); if (enc && i % 3 !== 2) d.luz(i * a + .04, .95, a - .08, 1.6, '#ffe2ae'); } });
  ventana('v0', 6, 5, 0); ventana('v1', 6, 5, 1); ventana('w0', 3, 3, 0); ventana('w1', 3, 3, 1);
  /* el Oxxo: vitrina con las puertas a la mitad, aviso y paño rojo */
  A.add('oxxo', 8.4, 3, 64, d => { d.rr(0, 0, 8.4, 3, '#d9dadb'); const K = ['#c4202b', '#e8b62c', '#2e6fb0', '#3d8f4c', '#e6e2d6', '#d8742c'];
    for (let i = 0; i < 7; i++) { const x = .08 + i * 1.18, p = i === 3 || i === 4, a = 1.1; d.grad(x, p ? .04 : .3, a, p ? 2.9 : 2.64, '#5e686b', '#23292c'); d.luz(x, p ? .04 : .3, a, p ? 2.9 : 2.64, '#c9c2ae');
      for (let e = 0; e < 4; e++) for (let q = 0; q < 8; q++) if (R() < .8) { const c = K[(R() * 6) | 0], X = x + .04 + q * .13, Y = .45 + e * .42, h = .16 + R() * .14; d.r(X, Y, .1, h, c); d.luz(X, Y, .1, h, c); } if (p) d.r(x + (i === 3 ? .98 : .06), .9, .05, .9, '#e9ebeb'); }
    for (const [x, y, a, b, c] of [[.35, 1, .75, 1.2, '#f4f1ea'], [5.95, 1.1, .7, 1.25, '#f3ead2'], [6.95, .3, 1.15, .8, '#f0eee8']]) { d.r(x, y, a, b, c); d.luz(x, y, a, b, '#8a867c'); d.r(x + .06, y + b * .55, a - .12, b * .25, '#c4202b'); d.r(x + .06, y + b * .2, a * .5, b * .12, '#e8b62c'); } });
  A.add('oxs', 8.4, .75, 64, d => { d.rr(0, 0, 8.4, .75, '#c4202b'); d.luz(0, 0, 8.4, .75, '#8f1019'); d.r(0, 0, 8.4, .07, '#e8a92c'); d.luz(0, 0, 8.4, .07, '#a87614'); d.texto('24', .55, .34, .3, '#fff', '800', PALO); d.texto('HORAS', .55, .15, .13, '#fff', '700', PALO);
    for (const [y, b, c] of [[.08, .6, '#f0b62c'], [.14, .48, '#c4202b']]) { d.r(3.45, y, 1.5, b, c); d.luz(3.45, y, 1.5, b, c); } d.texto('OXXO', 4.2, .23, .4, '#fff', '900', PALO); d.e.fillStyle = '#fff'; d.e.textAlign = 'center'; d.e.font = '900 ' + Math.round(.4 * d.sy) + 'px ' + PALO; d.e.fillText('OXXO', d.X(4.2), d.Y(.23)); });
  A.add('mezz', 8.4, 2.1, 40, d => { d.rr(0, 0, 8.4, 2.1, '#a9b0b2'); for (let i = 0; i < 6; i++) { d.grad(.06 + i * 1.39, .06, 1.31, 1.6, '#6c7f86', '#333f46'); d.r(.06 + i * 1.39, 1.72, 1.31, .32, '#4a5154'); if (i % 2) d.r(.06 + i * 1.39, .7, 1.31, .9, 'rgba(225,228,224,.45)'); if (i < 4) d.luz(.06 + i * 1.39, .06, 1.31, 1.6, '#cfd8dc'); } });
  A.add('lob', 3, 3, 48, d => { d.rr(0, 0, 3, 3, '#c9cccb'); for (const x of [.08, 1.54]) { d.grad(x, .04, 1.38, 2.88, '#58656a', '#1f2629'); d.luz(x, .04, 1.38, 2.88, '#b9a988'); } d.r(1.34, .9, .05, 1, '#e6e8e8'); d.r(1.61, .9, .05, 1, '#e6e8e8'); });
  A.add('entN', 6, 2.95, 40, d => { d.rr(0, 0, 6, 2.95, '#b9c3c3'); for (let i = 0; i < 5; i++) { d.grad(.05 + i * 1.19, .05, 1.12, 2.85, '#6f8a8a', '#2c3a3d'); if (i !== 2) d.luz(.05 + i * 1.19, .05, 1.12, 2.85, '#93a09a'); d.r(.05 + i * 1.19, 2.1, 1.12, .05, '#b9c3c3'); } });
  A.add('parq', 3.6, .8, 64, d => { d.rr(0, 0, 3.6, .8, '#2360a8'); d.luz(0, 0, 3.6, .8, '#0f2f57'); d.texto('PARQUEADERO', 1.8, .43, .3, '#fff', '800', PALO); d.texto('PÚBLICO', 1.8, .1, .27, '#fff', '800', PALO); });
  A.add('np', .7, .7, 100, d => { d.rr(0, 0, .7, .7, '#f2f2f0'); d.c.clearRect(0, 0, d.X(.7), d.Y(0) + 1); d.c.fillStyle = '#f2f2f0'; d.c.beginPath(); d.c.arc(d.X(.35), d.Y(.35), .34 * d.sx, 0, 6.3); d.c.fill(); d.aro(.35, .35, .29, '#c22a26', .07); d.texto('P', .35, .19, .42, '#1b1b1b', '800', PALO); d.linea(.15, .55, .55, .15, '#c22a26', .06); });
  /* las letras del nombre, recortadas; la «I» es el rombo */
  const nombre = (k, col, rombo) => A.add(k, 5.2, 1, 64, d => { const L = 'TR POLI'; const XL = [.38, 1.13, 0, 2.62, 3.42, 4.13, 4.68]; for (let i = 0; i < 7; i++) if (i !== 2) d.texto(L[i], XL[i], .12, 1.02, col, '700', PALO);
    const T = (P, c) => { d.c.fillStyle = c; d.c.beginPath(); P.forEach((p, j) => d.c[j ? 'lineTo' : 'moveTo'](d.X(p[0]), d.Y(p[1]))); d.c.closePath(); d.c.fill(); }, x = 1.87, K = rombo || [col, col, col, col];
    T([[x - .3, .5], [x, .98], [x, .5]], K[0]); T([[x, .5], [x, .98], [x + .3, .5]], K[1]); T([[x - .3, .5], [x, .5], [x, .02]], K[2]); T([[x, .5], [x + .3, .5], [x, .02]], K[3]); });
  nombre('nom', '#d9dcde', ['#f0c53a', '#d9542b', '#e2572b', '#b9242a']); nombre('nomS', '#777c80');
  return A;
}
/* ───────── texturas propias ───────── */
function propias() {
  const m = (t, o) => new THREE.MeshStandardMaterial(Object.assign({ map: rep(t), vertexColors: true, roughness: .9, side: THREE.DoubleSide }, o || {}));
  return {
    est: m(tex(128, 128, (c, w, h) => { c.fillStyle = '#f8f7f4'; c.fillRect(0, 0, w, h); const r = rnd(81); for (let k = 0; k < 240; k++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.009)' : 'rgba(255,255,255,.02)'; c.fillRect(r() * w, r() * h, 2 + r() * 8, 3 + r() * 26); } })),
    /* paneles gris oscuro: ocho hiladas de 62 cm con juntas verticales salteadas (5 m por vuelta) */
    pan: m(tex(512, 512, (c, w, h) => { const r = rnd(5), a = h / 8; for (let k = 0; k < 8; k++) { let x = -r() * 200; while (x < w) { const l = 170 + r() * 160, v = 88 + r() * 11 | 0; c.fillStyle = `rgb(${v + 3},${v + 2},${v})`; c.fillRect(x, k * a, l, a); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, k * a, 1, a); x += l; } c.fillStyle = '#1f2224'; c.fillRect(0, k * a, w, 4); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(0, k * a + 4, w, 2); } }), { roughness: .62, metalness: .1 }),
    /* piedra beis en tabletas de 90 × 45 cm (3,6 m por vuelta) */
    pie: m(tex(512, 512, (c, w, h) => { const r = rnd(33); c.fillStyle = '#8d7a5e'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const x = (i + (j % 2) * .5) * 128, y = j * 64, v = r() * 26 - 13 | 0; c.fillStyle = `rgb(${178 + v},${152 + v},${116 + v})`; c.fillRect(x + 1, y + 1, 126, 62); for (let k = 0; k < 16; k++) { c.fillStyle = r() < .5 ? 'rgba(90,66,40,.12)' : 'rgba(240,222,190,.14)'; c.fillRect(x + r() * 90, y + 2 + r() * 58, 12 + r() * 26, 1 + r() * 2); } } })),
    lad: m(tex(256, 256, (c, w, h) => { const r = rnd(12); c.fillStyle = '#8b7264'; c.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const v = r() * 26 - 13 | 0; c.fillStyle = `rgb(${126 + v},${72 + v * .7 | 0},${54 + v * .6 | 0})`; c.fillRect((i + (j % 2) * .5) * 32 + 1, j * 16 + 1, 30, 14); } })),
    ver: m(tex(128, 128, (c, w, h) => { c.fillStyle = '#466f2a'; c.fillRect(0, 0, w, h); const r = rnd(9), K = ['#6f9f3a', '#3c6624', '#82ad48', '#2f5520']; for (let k = 0; k < 900; k++) { c.fillStyle = K[(r() * 4) | 0]; c.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); } })),
    piso: m(tex(256, 256, (c, w, h) => { const r = rnd(4); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 172 + r() * 16 | 0; c.fillStyle = `rgb(${v},${v - 2},${v - 8})`; c.fillRect(i * 64, j * 64, 64, 64); } for (let k = 0; k < 500; k++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.04)' : 'rgba(255,255,255,.05)'; c.fillRect(r() * w, r() * h, 2 + r() * 12, 2 + r() * 8); } c.fillStyle = 'rgba(60,58,52,.5)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 64, 0, 2, h); c.fillRect(0, i * 64, w, 2); } }))
  };
}

/* ───────── geometría ───────── */
const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; };
/* paño vertical; t: metros por vuelta de textura */
const pano = (Q, F, s0, s1, e, z0, z1, col, t) => { const k = t || 3, v0 = (z0 - Z0) / k, v1 = (z1 - Z0) / k; Q.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / k, v0, s1 / k, v0, s1 / k, v1, s0 / k, v1], col); };
const plano = (Q, F, s0, s1, e0, e1, z, col, t) => { const k = t || 3; Q.quad(P3(F, s0, e1, z), P3(F, s1, e1, z), P3(F, s1, e0, z), P3(F, s0, e0, z), [s0 / k, e1 / k, s1 / k, e1 / k, s1 / k, e0 / k, s0 / k, e0 / k], col); };
/* costado, de e0 a e1, en la abscisa s */
const canto = (Q, F, s, e0, e1, z0, z1, col, t) => { const k = t || 3; Q.quad(P3(F, s, e0, z0), P3(F, s, e1, z0), P3(F, s, e1, z1), P3(F, s, e0, z1), [e0 / k, (z0 - Z0) / k, e1 / k, (z0 - Z0) / k, e1 / k, (z1 - Z0) / k, e0 / k, (z1 - Z0) / k], col); };
const caj = (Q, F, s0, s1, e0, e1, z0, z1, col, t) => { pano(Q, F, s0, s1, e1, z0, z1, col, t); pano(Q, F, s1, s0, e0, z0, z1, col, t); canto(Q, F, s0, e0, e1, z0, z1, col, t); canto(Q, F, s1, e1, e0, z0, z1, col, t); plano(Q, F, s0, s1, e0, e1, z1, col, t); plano(Q, F, s1, s0, e0, e1, z0, col, t); };
const pon = (Q, A, F, k, s0, s1, z0, z1, e) => Q.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), A.uv(k));

export function buildTripoli() {
  if (!TRIPO.ready) return; const O = new Obra('tripoli'), A = calcas(), cal = A.mat(.85), vid = cal.clone(); Object.assign(vid, { roughness: .14, metalness: .15 }); vid.userData = { night: .4 };
  TRK.nightMats = (TRK.nightMats || []).concat([cal, vid]);
  const M = propias(), E = O.buf(M.est), PN = O.buf(M.pan), PI = O.buf(M.pie), LA = O.buf(M.lad), VE = O.buf(M.ver), PS = O.buf(M.piso), D = O.buf(cal, false, 1), V = O.buf(vid, false, 1), R = rnd(77);
  const muro = (P, z0, z1, col) => P.forEach((a, k) => { const F = lado(a, P[(k + 1) % P.length]); pano(E, F, 0, F.L, 0, z0, z1, col); });
  const losa = (P, z, h, col) => { const cj = caja(P); O.tapa(P, null, z, M.est, 3, cj, col); O.tapa(P, null, z - h, M.est, 3, cj, col); muro(P, z - h, z, col); };
  /* baranda negra de travesaños */
  const baranda = (F, s0, s1, e, z, n, h) => { const m = Math.max(1, Math.round((s1 - s0) / 1.5)); for (let i = 0; i < n; i++) caj(E, F, s0, s1, e - .02, e + .02, z + h * (i + 1) / n - .05, z + h * (i + 1) / n, NEG); for (let i = 0; i <= m; i++) { const s = s0 + (s1 - s0) * i / m; caj(E, F, s - .025, s + .025, e - .025, e + .025, z, z + h, NEG); } };
  const barandaL = (F, s, e0, e1, z, n, h) => { for (let i = 0; i < n; i++) caj(E, F, s - .02, s + .02, e0, e1, z + h * (i + 1) / n - .05, z + h * (i + 1) / n, NEG); };
  /* celosía negra de láminas */
  const celosia = (F, s0, s1, e, z0, z1) => { for (let z = z0 + .1; z < z1 - .05; z += .22) caj(E, F, s0, s1, e - .05, e + .03, z, z + .06, NEG); };
  const zs = Z0 - 5;

  /* 1. las cubiertas: la barra alta con su alero y su pretil, y el cuerpo de atrás con el alero en punta hacia el norte */
  const AL = [FF.pt(-.25, .75), [N[0] + 1.15, N[1] + .75], [3882.6, 2211.5], I2, I1, R1, FS.pt(-1.3, .15)];
  losa(AL, ZA, 1, BLA); losa(BAJA.map((p, k) => k === 6 ? [NE[0] + 1.5, NE[1] - .1] : p), ZB, .9, BLA);
  { const cj = caja(AL); O.tapa(AL.map(p => [p[0] + (3870 - p[0]) * .04, p[1] + (2202 - p[1]) * .04]), null, ZA + .02, M.piso, 6, cj, HUE); const cb = caja(BAJA); O.tapa(BAJA.map(p => [p[0] + (3862 - p[0]) * .05, p[1] + (2208 - p[1]) * .05]), null, ZB + .02, M.piso, 6, cb, HUE); }
  /* muros que asoman de la barra por encima del cuerpo de atrás */
  for (const [a, b] of [[N, I3], [I3, I2], [I2, I1], [I1, R1], [R1, R0]]) { const F = lado(a, b); pano(E, F, 0, F.L, 0, ZB - 1, ZA - .9, BLA); }
  { const F = lado(N, I3); pano(E, F, 0, F.L, 0, Z0 - 1, ZB, HUE); }
  /* topes metálicos del alero, como en la foto */
  for (let s = 1.5; s < LB; s += 3.1) { const p = P3(FF, s, .6, ZA - .1), q = P3(FF, s, 1.25, ZA + .12); beam(O.parts, p, q, .07, .07, O.M.blanco, false); }
  /* patio de equipos y caja de ascensores sobre el cuerpo de atrás */
  { const F = lado([3851, 2212.6], [3864, 2210.7]); caj(E, F, 0, 13, -6, 0, ZB, ZB + 2.4, HUE); plano(E, F, -.3, 13.3, -6.3, .3, ZB + 2.45, BLA); celosia(F, 1, 5, .04, ZB + .8, ZB + 2);
    const Q = lado([3866.8, 2206.6], [3873, 2212]); caj(E, Q, 0, 8.2, .1, 3.6, ZB, ZB + .06, COO); for (let k = 0; k < 4; k++) { caj(E, Q, .6 + k * 1.9, 2 + k * 1.9, .8, 1.9, ZB + .06, ZB + 1.15, HUE); const p = Q.pt(1.3 + k * 1.9, 1.35); cyl(O.parts, p, ZB + 1.15, .42, .42, .08, O.M.oscuro, 12, false); }
    for (const [a, b] of [[NE, NW], [NW, W0]]) { const G0 = lado(a, b); caj(E, G0, .4, G0.L - .2, -.35, -.15, ZB, ZB + .75, BLA); } }

  /* 2. la fachada de la avenida */
  const SG = 1.05, C0 = 3.2, C1 = 15.6, D0 = 15.2, EO = -3.1, zT = ZA - 1;
  caj(E, FF, 0, SG, -.6, .6, zs, zT, BLA);                                                                          /* el canto del marco blanco */
  pano(PN, FF, D0, LB, 0, Z0 - .8, zT, null, 5); canto(E, FF, D0, -3.2, 0, Z0, zT, BLA);                              /* muro de paneles */
  caj(E, FF, D0, LB, 0, .06, Z0 - .02, Z0 + .3, HUE);
  /* el cajón de vidrio, con su cielo raso blanco */
  pon(V, A, FF, 'cajA', C0, C1, ZV0, ZV1, .5); for (const s of [C0, C1]) canto(E, FF, s, -1.7, .5, ZV0, ZV1, BLA); plano(E, FF, C0, C1, EO, .5, ZV0, BLA); plano(E, FF, C0, C1, -1.7, .5, ZV1, HUE); caj(E, FF, C0, C1, .4, .56, ZV0 - .12, ZV0 + .06, BLA);
  /* la terraza alta: fondo de vidrio, y la tira de vidrio junto a los paneles */
  pon(V, A, FF, 'alto', SG, 12.9, zp(6) + .05, zT, -1.7); canto(E, FF, 12.9, -1.7, 0, zp(6), zT, BLA); pon(V, A, FF, 'tira', 12.9, D0, zp(6) + .05, zT, .02);
  /* entre el marco y el cajón: retiro con viguetas blancas y celosías */
  pano(E, FF, SG, C0, -1.8, Z0, zT, SOM); for (let k = 1; k <= 7; k++) { caj(E, FF, SG, C0, -1.8, k > 6 ? -.2 : .1, zp(k) - .35, zp(k), BLA); if (k < 6) celosia(FF, SG, C0, -.9, zp(k), zp(k + 1) - .4); }
  /* bajo el cajón: el Oxxo, el segundo nivel y la bahía de la entrada */
  const X0 = SG + .7, X1 = X0 + 9.4;
  pano(E, FF, SG, D0, EO - .02, Z0, ZV0, HUE); canto(E, FF, SG, EO, 0, Z0, ZV0, BLA); plano(E, FF, SG, C0, EO, .1, ZV0 - .02, BLA);
  pon(D, A, FF, 'oxxo', X0, X1 - .9, Z0, Z0 + 3, EO + .04); caj(E, FF, X1 - .9, X1, EO, EO + .3, Z0, Z0 + 3, OXR); caj(E, FF, X0 - .3, X1, EO, EO + .55, Z0 + 3, Z0 + 3.78, OXR); pon(D, A, FF, 'oxs', X0 - .3, X1, Z0 + 3.02, Z0 + 3.77, EO + .58); pon(V, A, FF, 'mezz', X0 - .3, X1, Z0 + 3.8, ZV0 - .05, EO + .05);
  caj(E, FF, X1, X1 + .3, EO, -1.2, Z0, ZV0, BLA); caj(E, FF, X1 + .3, D0, EO, -.9, zp(1) - .75, zp(1), BLA); pon(D, A, FF, 'lob', X1 + .4, D0 - .1, Z0, zp(1) - .75, EO + .06); celosia(FF, X1 + .3, D0, -1.3, zp(1) + .1, ZV0 - .1);
  /* los cuatro balcones: caja roja, baranda negra y cielo raso blanco */
  for (let k = 2; k < 6; k++) { const z = zp(k), a = C1 + .02, b = 18, e = 1.45; caj(E, FF, a + .1, b - .1, 0, e - .1, z - .26, z, BLA); caj(E, FF, a, b, e - .1, e, z - .22, z + .62, ROJ); caj(E, FF, a, a + .1, 0, e - .1, z - .2, z + .62, ROJ); caj(E, FF, b - .1, b, 0, e - .1, z - .2, z + .62, ROJ);
    baranda(FF, a, b, e + .03, z + .3, 6, .95); for (const s of [a, b]) barandaL(FF, s, .05, e, z + .3, 6, .95); pon(D, A, FF, 'w0', a + .15, b - .3, z + .02, z + 2.5, .03); }
  /* el nombre: letras de unos 10 cm de grueso, separadas del muro */
  for (const [k, e] of [['nomS', .1], ['nomS', .13], ['nomS', .16], ['nom', .2]]) pon(D, A, FF, k, 18.7, 23.9, Z0 + 3, Z0 + 4, e);

  /* 3. el testero suroccidental: muro blanco, siete antepechos rojos hundidos y el machón del borde */
  const G0 = .9, G1 = 6.9;
  caj(E, FS, G1, LS + .03, -1, 0, zs, zT, BLA); caj(E, FS, 0, G0, -1.6, 0, zs, zT, BLA); pano(E, FS, G0, G1, -1.5, zs, zT, SOM); canto(E, FS, G1, -1.5, -.9, zs, zT, BLA);
  for (let k = 1; k <= 7; k++) { caj(E, FS, G0, G1, -1.5, -.25, zp(k) - .3, zp(k), BLA); caj(E, FS, G0, G1, -.3, -.15, zp(k) - .35, zp(k) + .3, ROJ); pon(D, A, FS, k % 3 === 1 ? 'v1' : 'v0', G0, G1, zp(k) + .05, zp(k) + 2.65, -1.42); }

  /* 4. la fachada norte, bajo el alero en punta */
  const zU = ZB - .9, ER = -2.1, H0 = -.7, H1 = 8, H2 = 16.5, H3 = 33, H4 = 37.4;
  pano(E, FN, H0, H1, ER, Z0, zU, HUE); canto(E, FN, H1, ER, -1.5, Z0, zU, BLA);
  for (let k = 2; k <= 6; k++) { const z = zp(k); caj(E, FN, H0, H1, ER, -1, z - .3, z, BLA); caj(E, FN, H0, H1, -1.05, -.9, z - .4, z + .95, ROJ); if (k < 7) pon(D, A, FN, k % 2 ? 'v0' : 'v1', 3.6, H1, z + .05, Math.min(zU, z + 2.6), ER + .05); caj(E, FN, 3.2, 3.6, ER, -1, z, Math.min(zU, z + HP), BLA); }
  pon(D, A, FN, 'entN', 2, H1, Z0, Z0 + 2.95, ER + .06); pon(V, A, FN, 'mezz', H0, H1, zp(1), zp(2) - .4, ER + .06);
  pano(E, FN, H1, H3, -1.52, Z0, zU, SOM); for (let q = 0; q < 4; q++) { const a = H1 + q * 6.25; pon(V, A, FN, 'entN', a, a + 6.25, Z0, Z0 + 2.95, -1.46); pon(V, A, FN, 'mezz', a, a + 6.25, Z0 + 3, ZV0, -1.46); }
  pon(V, A, FN, 'cajN', H1, H2, ZV0, zU, -1.46); pon(V, A, FN, 'cajN', H2, H3, ZV0, zp(6) + .4, -.25); for (const s of [H2, H3]) canto(E, FN, s, -1.5, -.25, ZV0, zp(6) + .4, BLA); plano(E, FN, H2, H3, -1.5, -.25, ZV0, BLA); plano(E, FN, H2, H3, -1.5, -.25, zp(6) + .4, HUE); pon(V, A, FN, 'mezz', H2, H3, zp(6) + .4, zU, -1.46);
  pano(E, FN, H3, H4, -1.52, Z0, zU, SOM); for (let k = 1; k <= 6; k++) { caj(E, FN, H3, H4, -1.5, -.7, zp(k) - .35, zp(k) + .55, ROJ); pon(D, A, FN, k % 3 ? 'w0' : 'w1', H3 + .2, H4 - .1, zp(k) + .55, Math.min(zU, zp(k) + 3.1), -1.46); }
  caj(E, FN, H4, LN + .02, -1.4, 0, zs, zU + .05, BLA);
  /* el mástil que se abre en ramas, junto a la punta */
  { const p = FN.pt(1.6, -.35), T = (h, dx, dy) => { const q = FN.pt(1.6 + dx, -.35 + dy); return [q[0], q[1], h]; }, zr = zU - 4.2, eje = [p[0], p[1]]; cyl(O.parts, eje, Z0 - .3, .16, .14, zr - Z0 + .3, O.M.blanco, 12);
    for (const [dx, dy] of [[-1.3, -.1], [1.8, -.1], [.5, -1.6], [.2, .3]]) beam(O.parts, T(zr, 0, 0), T(zU, dx, dy), .1, .1, O.M.blanco); for (const k of [2, 3, 4, 5]) beam(O.parts, T(zp(k) + .3, 0, 0), T(zp(k) + .3, .4, -.7), .07, .07, O.M.blanco, false); }

  /* 5. atrás: el muro cortina azul entre machones blancos (el costado occidental es estimado) */
  { const F = lado(W0, [3854.1, 2196.7]), L = F.L; pano(E, F, 0, L, -.6, zs, zU, SOM); caj(E, F, 0, .9, -.6, 0, zs, zU, BLA); for (let k = 0; k < 7; k++) { const z = zp(k); caj(E, F, .9, 4, -.6, -.05, z - .5, z, BLA); pon(D, A, F, k % 3 ? 'w0' : 'w1', .95, 4, z, z + HP - .5, -.5); } for (let k = 0; k < 4; k++) pon(V, A, F, 'atras', 4, L, zp(k * 2) - .4, Math.min(zU, zp(k * 2 + 2) - .4), -.1); canto(E, F, 4, -.6, -.1, zs, zU, BLA); pano(E, F, 4, L, -.08, zs, Z0 - .4, HUE);
    const Q = FO, n = 2, a = (Q.L - 1.4) / n; pano(E, Q, 0, Q.L, -.5, zs, zU, HUE); for (const s of [0, Q.L - .7]) caj(E, Q, s, s + .7, -.5, .02, zs, zU, BLA); for (let q = 0; q < n; q++) for (let k = 0; k < 4; k++) pon(V, A, Q, 'atras', .7 + q * a, .7 + (q + 1) * a, zp(k * 2) - .4, Math.min(zU, zp(k * 2 + 2) - .4), -.1); pano(E, Q, .7, Q.L - .7, -.08, zs, Z0 - .4, HUE); }

  /* 6. la terraza, su muro de piedra y la escalinata */
  O.tapa(TERR, null, Z0, M.piso, 2.4, caja(TERR), null);
  for (const [s0, s1] of [[0, E0], [E1, LT]]) { const e = .35; pano(PI, FT, s0, s1, 0, zs, Z0 + (s0 ? .12 : 1), null, 3.6); if (!s0) { pano(PI, FT, s1, s0, -e, Z0, Z0 + 1, null, 3.6); plano(PI, FT, s0, s1, -e, 0, Z0 + 1, null, 3.6); canto(PI, FT, s1, -e, 0, Z0, Z0 + 1, null, 3.6); } else plano(PI, FT, s0, s1, -e, 0, Z0 + .12, null, 3.6); }
  { const F = lado([3864.6, 2186.9], B); caj(PI, F, 0, F.L, -.35, 0, zs, Z0 + 1, null, 3.6); }
  { const P = [FT.pt(LT, 0), ...TIP, FN.pt(LN, PASO), NW]; for (let k = 0; k < P.length - 1; k++) { const F = lado(P[k], P[k + 1]); pano(PI, F, 0, F.L, 0, zs, Z0, null, 3.6); } }
  { const e0 = 1.5, w = [E0, E1], z1 = suelo(...FT.pt((E0 + E1) / 2, 1.8)) + .3, h = (Z0 - z1) / NG;
    for (let q = 0; q < NG; q++) caj(PI, FT, E0, E1, e0 - (q + 1) * HU, e0 - q * HU, zs, z1 + h * (q + 1) - (q === NG - 1 ? .012 : 0), null, 3.6);
    for (const s of w) { canto(PI, FT, s, -NG * HU + e0, 0, zs, Z0 + (s === E0 ? .02 : .12), null, 3.6); }
    /* pasamanos del centro */
    const m = (E0 + E1) / 2 + .3, q0 = P3(FT, m, e0 - .1, z1 + 1), q1 = P3(FT, m, e0 - NG * HU, Z0 + .95); for (const d of [0, -.35]) beam(O.parts, [q0[0], q0[1], q0[2] + d], [q1[0], q1[1], q1[2] + d], .05, .05, O.M.oscuro, false); for (const [p, z] of [[q0, z1], [P3(FT, m, e0 - NG * HU / 2, 0), (z1 + Z0) / 2], [q1, Z0]]) cyl(O.parts, [p[0], p[1]], z, .025, .025, .97, O.M.oscuro, 6, false); }
  baranda(FT, E1 + .1, E1 + 4, -.3, Z0 + .1, 3, .9);
  /* baranda negra del paso del norte */
  { const F = lado(TIP[1], FN.pt(LN, PASO)); baranda(F, 2.5, F.L - .1, -.12, Z0, 3, .95); }
  /* mesas con sombrillas rojas, canecas y el aviso de parquear */
  const roj = new THREE.MeshStandardMaterial({ color: 0xb5202a, roughness: .8, side: THREE.DoubleSide });
  for (const [s, e] of [[1.2, 1.5], [4.2, 1.2]]) { const p = FF.pt(s, e); cyl(O.parts, p, Z0, .28, .25, .12, O.M.hormigon, 10, false); cyl(O.parts, p, Z0, .03, .03, 2.5, O.M.oscuro, 6, false); cyl(O.parts, p, Z0 + 2.2, 1.35, .04, .5, roj, 8); cyl(O.parts, p, Z0 + .7, .45, .45, .05, O.M.oscuro, 12); for (let k = 0; k < 3; k++) { const a = k * 2.1 + s, q = [p[0] + Math.cos(a) * .85, p[1] + Math.sin(a) * .85], F = lado(q, [q[0] + Math.sin(a), q[1] - Math.cos(a)]); caj(E, F, -.22, .22, -.22, .22, Z0 + .4, Z0 + .45, NEG); caj(E, F, -.22, .22, .18, .22, Z0 + .45, Z0 + .9, NEG); for (const u of [-.19, .19]) for (const v of [-.19, .19]) caj(E, F, u - .02, u + .02, v - .02, v + .02, Z0, Z0 + .4, NEG); } }
  for (const [s, c] of [[X1 - 2.2, C('#2f6b3c')], [X1 - 1.6, C('#33383b')]]) caj(E, FF, s, s + .5, EO + .5, EO + 1, Z0, Z0 + 1, c);
  { const p = FT.pt(8.5, 1.9), z = suelo(p[0], p[1]); cyl(O.parts, p, z, .035, .035, 2.9, O.M.blanco, 6, false); const F = lado(FT.pt(8.15, 1.95), FT.pt(8.85, 1.95)); pon(D, A, F, 'np', 0, .7, z + 2.2, z + 2.9, 0);
    const q = FT.pt(18, 1.9), y = suelo(q[0], q[1]); cyl(O.parts, q, y, .07, .06, 4.2, O.M.blanco, 8); beam(O.parts, [q[0], q[1], y + 4.15], [q[0] + .9, q[1] - .75, y + 4.25], .16, .1, O.M.blanco, false); }

  /* 7. el andén que faltaba entre la avenida y la terraza */
  { const P = [filo(-2), filo(46), [3891.6, 2216.2], TIP[1], TIP[0], FT.pt(LT, 0), B, [3864.6, 2186.9], [3860.8, 2182.7]]; O.losa(P, null, .3, M.piso, 2.4, null, 3); }

  /* 8. la construcción baja del parqueadero: ladrillo, faja de concreto y enredadera */
  { const n = ZOC.length; O.tapa(ZOC, null, ZZ, M.est, 3, caja(ZOC), CON); for (let k = 0; k < n; k++) { const F = lado(ZOC[k], ZOC[(k + 1) % n]); pano(LA, F, 0, F.L, -.35, zs, ZZ - 2.4, null, 1.9); plano(E, F, F.L, 0, -.35, 0, ZZ - 2.4, COO); caj(E, F, 0, F.L, -.35, 0, ZZ - 2.4, ZZ, CON); for (const z of [.55, 1.1, 1.65]) caj(E, F, 0, F.L, 0, .04, ZZ - z, ZZ - z + .06, COO); }
    const F = lado(ZOC[0], ZOC[1]); caj(E, F, .3, F.L - .2, -.3, 1.3, ZZ - 3.3, ZZ - 2.45, CON); for (const [a, b] of [[1.2, 2.6], [6.4, 7.6]]) { const z = suelo(...F.pt(a, .5)); caj(E, F, a, b, -.4, -.3, z, Math.min(z + 2.2, ZZ - 3.3), NEG); }
    const H = lado(ZOC[1], ZOC[2]); pano(VE, H, -.1, H.L + .1, .1, zs, ZZ + .15, null, 2); canto(VE, H, H.L + .1, -.3, .1, zs, ZZ + .15, null, 2); for (let k = 0; k < 16; k++) { const s = R() * H.L, z = ZZ - 4 + R() * 4; caj(VE, H, s - .5, s + .5, .1, .16 + R() * .16, z - .5, Math.min(ZZ + .25, z + .5), null, 2); } pon(D, A, H, 'parq', .9, 4.5, ZZ - 2.2, ZZ - 1.4, .42); }

  const g = O.fin(); G.scene.add(g); TRIPO.group = g; TRIPO.tri = O.tri;
}
