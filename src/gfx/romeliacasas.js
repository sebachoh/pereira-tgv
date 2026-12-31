/* La Romelia: casas, bodegas y negocios. Las 363 plantas, su altura, el lado que da a la calle y el color de la cubierta vienen de
   romeliadata.js; aquí se levantan los muros, la cubierta inclinada y la fachada. Los negocios de la avenida van uno por uno en la
   tabla NEG (color, pisos, marco, aleros y aviso, según las vistas de calle de 2026); las casas del barrio, por reglas. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, gz } from '../world.js';
import { TRK } from './trackgfx.js';
import { cyl, drape } from './victoria.js';
import { hash, dentro, areaP, dlinea } from './bloques.js';
import { arbol } from './arboles.js';
import { Lienzo, PALO } from './coomnes.js';
import { ROD as D } from './romeliadata.js';
import { par, st, ROM, PATIOS } from './romelia.js';

const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, U1 = [0, 0, 1, 0, 1, 1, 0, 1], B3 = [1, 1, 1];
/* barrio y negocios: aquí las casas genéricas del mapa se cambian por las de la cartografía */
const BARRIO = [[6920, 7900], [7060, 7965], [7090, 7930], [7105, 7893], [7180, 7850], [7300, 7830], [7420, 7960], [7400, 8180], [7345, 8330], [7332, 8395], [7256, 8412], [7200, 8405], [7150, 8330], [7135, 8300], [7085, 8290], [7030, 8260], [7030, 8080], [6920, 8000]];

/* ───────── los negocios: [punto dentro de la planta, opciones] ─────────
   n pisos · h alto · c muro · b franja de arriba [color, alto] · tc cubierta · pl cubierta plana con antepecho · L módulos del primer piso
   (co comercio, ga portón, pe persiana, pu puerta, ve ventana, mu muro, ta taller abierto) · v ventana de los pisos altos · bal balcones ·
   ale alero [color, vuelo] · marco pórtico [color] · av avisos [[calca, centro 0..1, ancho, z]] · m material */
const NEG = [
  [[7098, 7986], { n: 1, h: 4.2, c: '#eceae4', b: ['#2d5f9e', .7], pl: 1, L: ['com', 'far', 'pu'], av: [['serv', .5, 5, 3.3]] }],
  [[7125, 8020], { n: 1, h: 4.4, c: '#e9dcc2', tc: '#7a2f26', teja: 1, L: ['aba', 'bar', 'aba'], ale: ['#7a2f26', 2.2], av: [['thalia', .5, 5, 3.05]] }],
  [[7122, 8040], { n: 3, h: 8.6, c: '#efece4', tc: '#8a3a2c', teja: 1, v: 'g', bal: 1, L: ['bar', 'pu', 'com', 'bar'], ale: ['#8a3a2c', 1.8], av: [['hotel', .5, 6.4, 3], ['billar', .16, 3.4, 2.2]] }],
  [[7171, 8101], { n: 1, h: 4.6, c: '#eceae6', b: ['#b3382c', .8], L: ['com', 'pe', 'com', 'pe', 'com', 'pe'], ale: ['#8f9296', 1.8] }],
  [[7180, 8121], { n: 2, h: 7.4, c: '#d9dadb', b: ['#1f2f55', 1.9], pl: 1, v: 'g', L: ['far', 'far', 'far'], av: [['muebles', .5, 6.6, 5.7]] }],
  [[7170, 8160], { n: 1, h: 4.8, c: '#eeeeea', pl: 1, L: ['ta', 'ta', 'com'], av: [['lubri', .5, 6.2, 3.8]] }],
  [[7208, 8178], { n: 2, h: 6.4, c: '#ecebe6', v: 'n', L: ['com', 'pe'], pl: 1 }],
  [[7213, 8187], { n: 6, h: 18.5, c: '#4b4e54', v: 'n', pl: 1, torre: 1, L: ['com', 'pu', 'com'] }],
  [[7232, 8219], { n: 2, h: 6.4, c: '#e0b43c', v: 'w', L: ['pe', 'com', 'pe'], bal: 1 }],
  [[7253, 8262], { n: 1, h: 6, c: '#e6e6e4', b: ['#c4302a', .6], pl: 1, L: ['com', 'far', 'far', 'com'], ale: ['#8d9094', 2.6], incl: 1, av: [['super', .5, 6.6, 4.4]] }],
  [[7270, 8290], { n: 3, h: 9, c: '#e6d6ae', v: 'w', bal: 1, L: ['pe', 'com', 'pu'], pl: 1 }],
  [[7288, 8298], { n: 3, h: 9, c: '#d8a878', v: 'c', L: ['rop', 'aba', 'com'], ale: ['#b3382c', 1.4], pl: 1 }],
  [[7128, 7945], { n: 2, h: 6.6, c: '#e4b52e', v: 'n', L: ['ta', 'com', 'ta'], pl: 1, b: ['#1d1f22', .5], av: [['motos', .5, 5.4, 3.1]] }],
  [[7200, 8015], { n: 2, h: 7.6, c: '#8f9090', m: 'pie', almena: 1, v: 'arco', L: ['ga', 'arco', 'pu', 'arco'], tc: '#9a9c9c' }],
  [[7220, 8118], { n: 2, h: 7, c: '#f0f1f2', v: 'n', marco: '#27549a', tc: '#7a3a30', L: ['ta', 'com', 'ta'], av: [['carro', .5, 6.4, 3.3]] }],
  [[7242, 8161], { n: 2, h: 9, c: '#eeeeec', b: ['#3b4046', 2.2], pl: 1, marco: '#f4f4f2', v: 'n', L: ['ga', 'far', 'far', 'ga'], av: [['fresmar', .5, 6.6, 7]] }],
  [[7288, 8205], { n: 1, h: 4, c: '#efeeea', L: ['com', 'pe', 'pu'], ale: ['#a7a59d', 1.2] }],
  [[7308, 8233], { n: 1, h: 5, c: '#f0f0ee', tc: '#b23a2e', b: ['#c62f28', .9], L: ['com', 'far', 'com', 'pu'], ale: ['#b23a2e', 2], av: [['palmira', .5, 6.8, 4.15]] }],
  [[7322, 8264], { n: 1, h: 4.6, c: '#e8b820', b: ['#17181a', .5], L: ['ta', 'ta', 'com'], chev: 1, av: [['llantas', .5, 5, 3.5]] }],
  [[7361, 8333], { n: 1, h: 3, c: '#efeee8', tc: '#a5402f', teja: 1, L: ['ve', 'pu'], ale: ['#a5402f', .9], av: [['control', .5, 2.8, 2.25]] }]
];

/* interiores de la cartilla de calcas: tras vidrio (vi) o abiertos (ab) */
const INT = { com: 'vicom', far: 'vifar', bar: 'abbar', aba: 'ababa', rop: 'virop', tec: 'abosc' };
/* dos quioscos de cubierta roja al pie de la glorieta, que la cartografía no trae */
const QUIOSCOS = [[7352, 8320, 5, 3.6], [7362.5, 8332, 6, 4]].map(([x, y, a, b]) => { const d = [.66, .75], q = (u, v) => [x + d[0] * u - d[1] * v, y + d[1] * u + d[0] * v]; return [[...q(-a / 2, -b / 2), ...q(a / 2, -b / 2), ...q(a / 2, b / 2), ...q(-a / 2, b / 2)], 0, 3, 'eeee', 0xa5402f]; });
export function prepCasasROM() {
  let nh = 0; const P = [BARRIO, ...PATIOS.map(p => p[1])]; for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (W.bHide[b] || x < 6880 || x > 7480 || y < 7640 || y > 8480) continue; if (P.some(p => dentro(x, y, p))) { W.bHide[b] = 1; nh++; } } ROM.ocultos = nh;
}

/* avisos redibujados con letra sencilla */
function avisos() {
  const L = new Lienzo(1024, 1024), a = (k, t, w, h, bg, fg, sub) => L.add(k, w, h, 74, P => { P.r(0, 0, w, h, bg); const pon = (s, y, al) => { let px = al; const m = () => { P.c.font = '700 ' + Math.round(px * P.sy) + 'px ' + PALO; return P.c.measureText(s).width / P.sx; }; while (m() > w * .9 && px > .1) px *= .94; P.texto(s, w / 2, y, px, fg, '700', PALO); }; if (sub) { pon(t, h * .42, h * .5); pon(sub, h * .12, h * .22); } else pon(t, h * .27, h * .64); P.luz(0, 0, w, h, 'rgba(255,240,210,.45)'); });
  a('serv', 'SERVITECA · LAVADO', 5, .75, '#2d5f9e', '#fff'); a('thalia', 'RESTAURANTE THALÍA', 5, .8, '#7a2f26', '#f6e7bd'); a('hotel', 'HOTEL BUENAVISTA', 6.4, .85, '#efece4', '#8a3a2c'); a('billar', 'BILLARES Y CAFETERÍA', 3.4, .5, '#1f4a35', '#f3efe0');
  a('muebles', 'MUEBLES SANTA', 6.6, 1.25, '#1f2f55', '#f4f4f0'); a('lubri', 'CENTRO DE LUBRICACIÓN', 6.2, .8, '#f0f0ec', '#b3282a'); a('super', 'SUPERMERCADO', 6.6, 1.1, '#c4302a', '#fff'); a('motos', 'MOTOS · REPUESTOS', 5.4, .8, '#1d1f22', '#f0c22e');
  a('carro', 'CARROCERÍA SAN LÁZARO', 6.4, .9, '#c22f2a', '#fff', 'LATONERÍA Y PINTURA'); a('fresmar', 'FRESMAR', 6.6, 1.5, '#3b4046', '#f04a3a'); a('palmira', 'EXPRESO PALMIRA', 6.8, .85, '#c62f28', '#fff'); a('llantas', 'LLANTAS · MONTALLANTAS', 5, .7, '#17181a', '#f0c22e'); a('control', 'CONTROL TERMINAL', 2.8, .45, '#1d5c3a', '#fff');
  a('buenav', 'EDS BUENAVISTA', 6, .7, '#c42a26', '#fff'); a('lineas', 'LÍNEAS PEREIRANAS', 6, .7, '#17181a', '#fff'); a('valla', 'LA ROMELIA', 9, 3.6, '#1f6a4a', '#f4f2e6', 'DOSQUEBRADAS · RISARALDA'); a('tCo', 'CORRIENTE', 1.7, .42, '#f4f4f0', '#222'); a('tDi', 'DIÉSEL', 1.7, .42, '#f4f4f0', '#222'); a('tEx', 'EXTRA', 1.7, .42, '#f4f4f0', '#222');
  return L;
}

export function casasROM(X) {
  const { O, M, K, mK, Bg, Bt, Bc, Bk, Bl, Bj, LUCES, at, pt, kS, tubo } = X, Z = avisos(), mZ = Z.mat(.8); mZ.vertexColors = true; mZ.side = THREE.FrontSide; TRK.nightMats.push(mZ);
  const Bs = O.buf(mZ, false), Bw = O.buf(mK, false), Bm = O.buf(M.mur), Bf = O.buf(M.fib), Btj = O.buf(M.teja), Bx = O.buf(M.lona), MU = { mur: Bm, lad: O.buf(M.lad), pie: O.buf(M.pie) }, NEGRO = C('#1b1c1e'), GRIS = C('#bdbab0');
  const PAL = ['#ece6d6', '#e4d3ac', '#d9b98a', '#cfd8d2', '#e8c7a6', '#d98f6a', '#b9cbd6', '#e3cf6e', '#c9d6b0', '#d7a9a0', '#f0efe9', '#bfae94'];
  /* marco de un frente: x a lo largo (a→b: de izquierda a derecha para quien mira), o hacia afuera */
  const marco = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [u[1], -u[0]], q3 = (x, o, z) => [a[0] + u[0] * x + v[0] * o, a[1] + u[1] * x + v[1] * o, z];
    const pano = (B, x0, x1, o, za, zb, uv, c) => B.quad(q3(x0, o, za), q3(x1, o, za), q3(x1, o, zb), q3(x0, o, zb), uv || [x0 / 2, za / 2, x1 / 2, za / 2, x1 / 2, zb / 2, x0 / 2, zb / 2], c || B3);
    const caja = (x0, x1, o0, o1, za, zb, c, B) => { B = B || Bl; const q = q3; pano(B, x0, x1, o1, za, zb, null, c); B.quad(q(x1, o0, za), q(x0, o0, za), q(x0, o0, zb), q(x1, o0, zb), U1, c); B.quad(q(x0, o0, za), q(x0, o1, za), q(x0, o1, zb), q(x0, o0, zb), U1, c); B.quad(q(x1, o1, za), q(x1, o0, za), q(x1, o0, zb), q(x1, o1, zb), U1, c); B.quad(q(x0, o1, zb), q(x1, o1, zb), q(x1, o0, zb), q(x0, o0, zb), U1, c); B.quad(q(x0, o0, za), q(x1, o0, za), q(x1, o1, za), q(x0, o1, za), U1, c.map(w => w * .7)); };
    const reja = (x0, x1, o0, o1, z, h, c) => { const n = Math.hypot(x1 - x0, o1 - o0); Bj.quad(q3(x0, o0, z), q3(x1, o1, z), q3(x1, o1, z + h), q3(x0, o0, z + h), [0, 0, n, 0, n, 1, 0, 1], c || NEGRO); };
    const aviso = (k, xc, w, o, z) => { const [aw, ah] = Z.m[k], h = ah * w / aw; caja(xc - w / 2 - .05, xc + w / 2 + .05, o, o + .1, z - .04, z + h + .04, C('#33363a')); pano(Bs, xc - w / 2, xc + w / 2, o + .115, z, z + h, Z.uv(k), B3); return h; };
    return { l, u, v, q3, pano, caja, reja, aviso }; };
  /* recorta un contorno por el semiplano f ≥ 0 */
  const corta = (P, f) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b); if (fa >= 0) o.push(a); if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) { const t = fa / (fa - fb); o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } } return o; };
  const tapa = (B, P, zf, uvf, c) => { if (P.length < 3) return; const V = P.map(p => new THREE.Vector2(p[0], p[1])); for (const f of THREE.ShapeUtils.triangulateShape(V, [])) { let [a, b, d] = f.map(i => P[i]); if ((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0) [b, d] = [d, b]; const g = p => [p[0], p[1], zf(p)]; B.tri(g(a), g(b), g(d), [...uvf(a), ...uvf(b), ...uvf(d)], c); } };
  const cubTinte = (rgb, teja) => { const r = rgb >> 16, g = rgb >> 8 & 255, b = rgb & 255, m = teja ? [176, 96, 74] : [167, 165, 157], f = v => Math.pow(v / 255, 2.2); return [r, g, b].map((v, i) => clamp(f(v * .92 + 22) / f(m[i]), .18, 2)); };

  /* ── un edificio ── */
  const nPiso = ['w', 'n', 'r', 'c'], hechos = new Set();
  function levanta(e, i, op) {
    const P = par(e[0]), N = P.length, neg = !!op; op = op || {}; const H = h => hash(i * 7.31 + h * 3.17), ar = Math.abs(areaP(P)), galp = !neg && ar > 260, zs = P.map(p => gz(p[0], p[1])), zlo = Math.min(...zs), zhi = Math.max(...zs), zm = zs.reduce((a, b) => a + b, 0) / N;
    let h = op.h || Math.max(e[2], galp ? 4.4 : 2.9); if (!neg) h = Math.min(h, galp ? 9 : 13.5);
    const ex = [...e[3]]; if (neg) { /* el frente que mira a la avenida */ let b = -1e9, k0 = 0; for (let k = 0; k < N; k++) { const a = P[k], c = P[(k + 1) % N], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 2.5) continue; const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], q = at(clamp(st(...m)[0], 0, 770)), d = Math.hypot(q[0] - m[0], q[1] - m[1]), cs = ((c[1] - a[1]) * (q[0] - m[0]) - (c[0] - a[0]) * (q[1] - m[1])) / l / d, v = cs * 14 + Math.min(l, 16) * .7 - d * .25; if (v > b) { b = v; k0 = k; } } op.k = k0;
      { const a = P[k0], c = P[(k0 + 1) % N], l0 = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let k = 0; k < N; k++) { if (k === k0 || ex[k] === 'm') continue; const p = P[k], q = P[(k + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]); ex[k] = l > 2.4 && ((q[0] - p[0]) * (c[0] - a[0]) + (q[1] - p[1]) * (c[1] - a[1])) / l / l0 > .7 ? 'f' : 'e'; } } }
    /* el frente principal: el de la avenida o el lado de calle más largo */
    let kf = neg ? op.k : -1; if (!neg) { let b = 0; for (let k = 0; k < N; k++) { const a = P[k], c = P[(k + 1) % N], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (ex[k] === 'f' && l > b) { b = l; kf = k; } } }
    const kr = kf >= 0 ? kf : 0;
    /* los pisos se cuentan desde el suelo del frente; en ladera, la cubierta libra también el terreno de atrás */
    const piso = k => { const a = P[k], b = P[(k + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l * .6, ny = -(b[0] - a[0]) / l * .6; let z = -1e9; for (const t of [.05, .35, .65, .95]) z = Math.max(z, gz(lerp(a[0], b[0], t) + nx, lerp(a[1], b[1], t) + ny)); return z; }, zf = piso(kr), zt = Math.max(neg ? zf + h : zm + h, zf + 2.6, zhi + 2.1), n = neg ? (op.n > 1 ? Math.max(op.n, Math.round((zt - zf) / 3.3)) : 1) : galp ? 1 : clamp(Math.round((zt - zf) / 2.85), 1, 7);
    const A = P[kr], B = P[(kr + 1) % N], F0 = marco(A, B), prof = p => -((p[0] - A[0]) * F0.v[0] + (p[1] - A[1]) * F0.v[1]), D0 = Math.max(...P.map(prof)), lar = p => (p[0] - A[0]) * F0.u[0] + (p[1] - A[1]) * F0.u[1];
    /* en ladera fuerte el edificio va escalonado: delante, el cuerpo del negocio; detrás, otro más alto que libra el terreno */
    if (neg && !op.partido && zhi + 2.1 > zf + h + 2 && D0 > 9) { let dS = D0; for (let k = 0; k < N; k++) for (let t = 0; t < 1; t += .05) { const p = [lerp(P[k][0], P[(k + 1) % N][0], t), lerp(P[k][1], P[(k + 1) % N][1], t)]; if (gz(...p) > zf + h - 2.6) dS = Math.min(dS, prof(p)); } dS = Math.max(6, dS - .5); if (dS < D0 - 2) { const par2 = Q => [Q.flat(), 0, 0, 'e'.repeat(Q.length), e[4]]; levanta(par2(corta(P, p => prof(p) - dS)), i + 500, { n: 1, h: 3, c: op.c, pl: 1, L: ['mu'], partido: 1 }); return levanta(par2(corta(P, p => dS - prof(p))), i, { ...op, partido: 1 }); } }
    /* la forma de la cubierta: plana con antepecho, un agua hacia la calle o dos aguas */
    const plana = op.pl || (!neg && !galp && n > 1 && H(1) < .42), dos = !plana && (galp || op.teja || H(2) < .5) && D0 > 5, pend = galp ? .12 : op.teja ? .3 : .17, R = Math.min(D0, 26) / 2, zc = plana ? () => zt : dos ? p => zt + pend * clamp(D0 / 2 - Math.abs(prof(p) - D0 / 2), 0, R) : p => zt + Math.min(pend, 1.9 / D0) * prof(p);
    const teja = op.teja || (!neg && !galp && ((e[4] >> 16) - (e[4] & 255) > 38)), Bz = teja ? Btj : Bf, cc = op.tc ? cubTinte(parseInt(op.tc.slice(1), 16), teja) : cubTinte(e[4] || 0x9a968c, teja), uvr = p => [lar(p) / 1.6, prof(p) / 1.6];
    if (dos) { tapa(Bz, corta(P, p => D0 / 2 - prof(p)), zc, uvr, cc); tapa(Bz, corta(P, p => prof(p) - D0 / 2), zc, uvr, cc.map(v => v * .93)); } else tapa(plana ? Bk : Bz, P, plana ? () => zt - .05 : zc, uvr, plana ? cubTinte(e[4] || 0x9a968c, 0).map(v => v * .7) : cc);
    const cU = C(op.c || (galp ? ['#d9d6cc', '#c9c5b8', '#b7bcbe', '#e2dccb'][(H(3) * 4) | 0] : PAL[(H(3) * PAL.length) | 0])), rev = !neg && !galp && H(4) < .3, Bu = MU[op.m] || (rev ? MU.lad : Bm), cF = op.m === 'pie' ? cU : rev ? C('#b0583c') : cU, cM = neg ? cU.map(v => v * .9) : H(5) < .55 ? C('#a45c44') : GRIS.map(v => v * .8), Bme = neg ? Bu : H(5) < .55 ? MU.lad : Bm;
    const base = zlo - .7, HP = (zt - zf - (plana ? .1 : 0)) / n, zp = j => zf + .06 + j * HP;
    for (let k = 0; k < N; k++) { const a = P[k], b = P[(k + 1) % N], F = marco(a, b), t = k === kf ? 'f' : ex[k]; if (F.l < .15) continue; const B1 = t === 'f' ? Bu : t === 'e' ? (H(6) < .45 ? Bme : Bu) : Bme, c = t === 'f' ? cF : t === 'e' ? (H(6) < .45 ? cM : cF.map(v => v * .94)) : cM;
      const cs = [0, F.l]; if (dos) { const pa = prof(a) - D0 / 2, pb = prof(b) - D0 / 2; if (pa * pb < 0) cs.splice(1, 0, F.l * pa / (pa - pb)); }
      for (let s = 1; s < cs.length; s++) { const x0 = cs[s - 1], x1 = cs[s], p0 = F.q3(x0, 0, 0), p1 = F.q3(x1, 0, 0), z0 = zc(p0) + (plana ? .75 : 0), z1 = zc(p1) + (plana ? .75 : 0); B1.quad([p0[0], p0[1], base], [p1[0], p1[1], base], [p1[0], p1[1], z1], [p0[0], p0[1], z0], [x0 / 2, base / 2, x1 / 2, base / 2, x1 / 2, z1 / 2, x0 / 2, z0 / 2], c); }
      if (plana) { const q = [F.q3(0, 0, zt + .75), F.q3(F.l, 0, zt + .75), F.q3(F.l, -.16, zt + .75), F.q3(0, -.16, zt + .75)]; Bk.quad(...q, U1, GRIS); Bm.quad(F.q3(F.l, -.16, zt - .05), F.q3(0, -.16, zt - .05), q[3], q[2], U1, cM); }
      else if (t !== 'm') { const w = op.teja ? .7 : .42, z = p => zc(p), a0 = F.q3(-.02, 0, 0), b0 = F.q3(F.l + .02, 0, 0), a1 = F.q3(-.02, w, 0), b1 = F.q3(F.l + .02, w, 0), da = prof(a) < D0 / 2 || !dos ? -1 : 1, baja = Math.abs(prof(a) - prof(b)) < F.l * .5 && (dos || prof(a) < 1) ? w * pend : 0; if (!dos || Math.abs(prof(a) - prof(b)) < F.l * .5) Bz.quad([a1[0], a1[1], z(a) - baja], [b1[0], b1[1], z(b) - baja], [b0[0], b0[1], z(b)], [a0[0], a0[1], z(a)], [0, 0, F.l / 1.6, 0, F.l / 1.6, .3, 0, .3], cc); if (k === kf) F.caja(0, F.l, w - .06, w + .04, z(a) - baja - .16, z(a) - baja, C('#8d9094')); }
      if (F.l < 1.6 || t === 'm') continue;
      if (t === 'e') { if (galp || (neg && n < 2) || H(k + 9) < .4) continue; for (let j = 0; j < n; j++) for (let x = 1.4; x < F.l - 1.4; x += 4.2) if (hash(i + j * 3 + x * 1.7 + k) < .6 && zp(j) > gz(...F.q3(x, .5, 0)) - .5) F.pano(Bw, x - .7, x + .7, .02, zp(j) + .95, zp(j) + 1.95, K.uv('n' + (hash(x + i + j) < .4 ? 1 : 0)), B3); continue; }
      frente(F, k === kf, k === kf ? zf : piso(k));
    }
    /* tanque de agua y antena, donde la cubierta es placa */
    if (plana && ar > 40 && H(7) < .6) { const q = F0.q3(F0.l * .5, -Math.min(D0 * .7, D0 - 1.2), 0); if (dentro(q[0], q[1], P) && dlinea(q[0], q[1], P, true) > .8) { cyl(O.parts, [q[0], q[1]], zt, .62, .56, 1.15, M.negro, 10); } }
    if (op.torre) { /* cuerpo central de vidrio negro, curvo */ const xm = F0.l / 2, r = Math.min(2.6, F0.l * .24), p = F0.q3(xm, .2, 0); cyl(O.parts, [p[0], p[1]], zp(1) - .3, r, r, zt - zp(1) + 1.6, O.M.oscuro, 24); for (let j = 1; j <= n; j++) cyl(O.parts, [p[0], p[1]], zp(j) - .3, r + .05, r + .05, .14, M.galv, 24, false); }
    if (op.almena) for (let x = .5; x < F0.l - .4; x += 1.5) F0.caja(x, x + .8, -.4, .04, zc(A) - .1, zc(A) + .8, cU, MU.pie);
    if (op.marco) { const c = C(op.marco), z1 = zt + .5; F0.caja(-.1, F0.l + .1, 0, .9, z1 - .8, z1, c); for (const x of [-.1, F0.l - .5]) F0.caja(x, x + .6, 0, .9, zlo - .4, z1, c); }
    ROM.casas++; if (neg) ROM.locales += op.L.length;

    function frente(F, prin, zl) {
      const L = F.l, g = x => { const p = F.q3(x, .6, 0); return gz(p[0], p[1]) + .1; }, cz = C(['#6d4a3a', '#7f8a8e', '#8a5a44', '#4f5a60', '#b9b2a2'][(H(11) * 5) | 0]), cp = C(['#e8e6e0', '#6b7a86', '#8a3b30', '#3f6a55', '#5b4a3c', '#c9c5ba'][(H(12) * 6) | 0]), ol = zt - .02;
      if (!op.m) F.pano(Bl, 0, L, .012, base, zl + .55, null, cz);
      if (op.b && prin) F.caja(0, L, 0, .12, ol - op.b[1] + (plana ? .75 : 0), ol + (plana ? .78 : 0), C(op.b[0]));
      let mod = prin && op.L ? op.L : null; if (!mod) { const m = Math.max(1, Math.round(L / 3)); mod = []; for (let q = 0; q < m; q++) { const r = hash(i * 5.7 + q * 2.3 + (prin ? 0 : 50)); mod.push(galp ? (r < .5 ? 'ga' : r < .75 ? 'mu' : 've') : prin ? (q === 0 ? 'pu' : r < .3 ? 'ga' : r < .43 ? 'pe' : r < .5 ? 'aba' : 've') : r < .55 ? 've' : r < .7 ? 'pu' : 'mu'); } if (prin && m === 1) mod[0] = L > 2.6 ? 'puve' : 'pu'; if (prin && m > 1 && H(13) < .5) mod.reverse(); }
      const w = L / mod.length, hv = Math.min(HP - .35, op.L && HP > 3.4 ? 3 : 2.35);
      mod.forEach((t, q) => { const x0 = q * w + .16, x1 = (q + 1) * w - .16, xm = (x0 + x1) / 2, z = Math.max(g(xm), zlo), hh = Math.min(hv, ol - .3 - z), pon = (k, a, b, za, zb, c, o) => F.pano(Bw, a, b, o || .025, za, zb, K.uv(INT[k] || k), c);
        if (t === 'mu') return; const ven = (a, b) => { const m = (a + b) / 2, v = Math.min(b - a, 2) / 2; if (v < .3) return; pon(H(q + 20) < .6 ? 've' : 'r' + (q & 1), m - v, m + v, zl + 1, Math.min(zl + 2.25, ol - .2), B3); F.caja(m - v - .06, m + v + .06, 0, .1, zl + .92, zl + 1, GRIS); };
        if (t === 've') return ven(x0, x1); if (t === 'pu') { const v = Math.min(x1 - x0, 1.05) / 2; pon('pu', xm - v, xm + v, z, z + 2.15, op.L ? B3 : cp); F.caja(xm - v - .15, xm + v + .15, 0, .5, z - .5, z, GRIS); return; }
        if (t === 'puve') { pon('pu', x0, x0 + .95, z, z + 2.15, cp); return ven(x0 + 1.15, x1); }
        if (t === 'arco') { const v = Math.min(x1 - x0, 2.2) / 2; pon('arco', xm - v, xm + v, z + .5, z + 2.9, B3); return; }
        if (t === 'ta') { /* taller abierto: vano oscuro con su dotación y la persiana recogida */ pon('tec', x0, x1, z, z + hh, [.7, .7, .7]); F.caja(x0, x1, 0, .16, z + hh, z + hh + .28, C('#b9bcbe')); return; }
        const m = Math.max(1, Math.round((x1 - x0) / 4.2)); for (let s = 0; s < m; s++) pon(t, lerp(x0, x1, s / m), lerp(x0, x1, (s + 1) / m) - (s < m - 1 ? .1 : 0), z, z + hh, t === 'ga' || t === 'pe' ? cp : B3); if (!op.L && t !== 'ga' && H(q + 30) < .5) { const c = C(['#b3382c', '#2f6a4a', '#2d5f9e', '#d8a02a'][(H(q + 31) * 4) | 0]); Bx.quad(F.q3(x0, 1.1, z + hh - .35), F.q3(x1, 1.1, z + hh - .35), F.q3(x1, 0, z + hh + .08), F.q3(x0, 0, z + hh + .08), [x0, 0, x1, 0, x1, 1, x0, 1], c); } });
      if (op.chev && prin) for (let q = 0; q <= mod.length; q++) { const x = clamp(q * w, .25, L - .25); for (let s = 0; s < 8; s++) F.caja(x - .24, x + .24, 0, .2, zlo + s * .5, zlo + (s + 1) * .5, s & 1 ? C('#e8b820') : NEGRO); }
      /* pisos altos: ventanas o balcones, y la línea de placa */
      for (let j = 1; j < n; j++) { if (zp(j) < zl + 2.2) continue; const z = zp(j), m = Math.max(1, Math.round(L / 3.3)), cb = H(15) < .5 ? NEGRO : C('#e9e8e2'); if (!op.m) F.caja(0, L, 0, .06, z - .16, z + .04, GRIS.map(v => v * .95)); for (let q = 0; q < m; q++) { const xc = L * (q + .5) / m; if (op.torre && prin && Math.abs(xc - L / 2) < 2.4) continue; const hw = Math.min(1.35, L / m / 2 - .15), lz = hash(i * 3 + q * 5 + j * 9) < .45 ? 1 : 0; if (hw < .45) continue; const bal = prin && hw > .95 && HP > 2.4 && (op.bal ? q % 2 === 0 : !neg && hash(i + q * 7 + (j - 1) * .1) < .45);
          if (bal) { F.pano(Bw, xc - Math.min(1.3, hw), xc + Math.min(1.3, hw), .02, z + .04, z + Math.min(2.15, HP - .2), K.uv('b' + lz), B3); F.caja(xc - hw, xc + hw, 0, .85, z - .16, z + .04, GRIS); F.reja(xc - hw + .03, xc + hw - .03, .82, .82, z + .04, .95, cb); F.reja(xc - hw + .03, xc - hw + .03, 0, .82, z + .04, .95, cb); F.reja(xc + hw - .03, xc + hw - .03, .82, 0, z + .04, .95, cb); }
          else { const k = op.v === 'arco' ? 'arco' : (op.v || nPiso[(H(16) * 4) | 0]) + lz, v = Math.min(hw, op.v === 'g' ? 1.45 : 1.05), zb = Math.min(z + (op.v === 'arco' ? 2.5 : 2.15), z + HP - .3); F.pano(Bw, xc - v, xc + v, .02, z + .85, zb, K.uv(k), B3); F.caja(xc - v - .06, xc + v + .06, 0, .1, z + .77, z + .85, GRIS); } } }
      if (op.ale && prin) { const s = op.ale[1], z = zl + Math.min(HP, 3.6) - .1, c = cubTinte(parseInt(op.ale[0].slice(1), 16), op.teja), Bb = op.teja ? Btj : Bf; Bb.quad(F.q3(-.1, s, z - s * .22), F.q3(L + .1, s, z - s * .22), F.q3(L + .1, 0, z), F.q3(-.1, 0, z), [0, 0, L / 1.6, 0, L / 1.6, s / 1.6, 0, s / 1.6], c); F.caja(-.1, L + .1, s - .05, s + .05, z - s * .22 - .18, z - s * .22 + .02, C(op.ale[0])); const m = Math.max(1, Math.round(L / 4)); for (let q = 0; q <= m; q++) { const x = lerp(.15, L - .15, q / m), b = F.q3(x, s - .15, 0), t = F.q3(op.incl ? x + .5 : x, op.incl ? s + .3 : s - .15, z - s * .22 - .05); tubo([b[0], b[1], gz(b[0], b[1]) - .2], t, op.incl ? .11 : .055, op.incl ? C('#d8d9da') : NEGRO); } }
      if (op.av && prin) for (const [k, f, w0, z] of op.av) { const w = Math.min(w0, L - .4), o = op.marco ? .92 : op.ale && z < HP ? .16 : .14; F.aviso(k, clamp(L * f, w / 2 + .1, L - w / 2 - .1), w, o, zl + z); }
    }
  }
  const ED = D.ed.concat(QUIOSCOS), PL = ED.map(e => par(e[0])), op = new Map(); for (const [p, o] of NEG) { let b = -1, bd = 9; PL.forEach((P, i) => { const d = dentro(p[0], p[1], P) ? 0 : dlinea(p[0], p[1], P, true); if (d < bd && !op.has(i)) { bd = d; b = i; } }); if (b < 0) { console.warn('La Romelia: sin planta para', p); continue; } op.set(b, o); hechos.add(b); }
  /* cubiertas de estaciones y quioscos que se hacen aparte */
  const TECHO = [[7144, 8052], [7193, 8153], [7328, 8248]], salta = new Set(); for (const p of TECHO) PL.forEach((P, i) => { if (!op.has(i) && dentro(p[0], p[1], P)) salta.add(i); });
  ED.forEach((e, i) => { if (salta.has(i) || (Math.abs(areaP(PL[i])) < 9 && !op.has(i))) return; const c = PL[i].reduce((a, p) => [a[0] + p[0] / PL[i].length, a[1] + p[1] / PL[i].length], [0, 0]), [s, o] = st(...c); if (s > 1 && s < 733 && Math.abs(o) < kS(s, o > 0 ? 1 : -1)) return; levanta(e, i, op.get(i)); });

  /* ── estaciones de servicio: marquesina, columnas, islas, surtidores y tótem ── */
  const eds = (c, dir, L, An, h, col, franja, clave, tot) => { const d = [Math.cos(dir), Math.sin(dir)], a = [c[0] - d[0] * L / 2 + d[1] * An / 2, c[1] - d[1] * L / 2 - d[0] * An / 2], F = marco(a, [a[0] + d[0] * L, a[1] + d[1] * L]), z = gz(...c) + h; F.caja(0, L, -An, 0, z, z + .85, C(col)); F.caja(-.03, L + .03, -An - .03, .03, z + .3, z + .5, C(franja)); F.pano(Bl, .2, L - .2, -.2, z, z, null, B3); Bm.quad(F.q3(0, 0, z + .87), F.q3(L, 0, z + .87), F.q3(L, -An, z + .87), F.q3(0, -An, z + .87), U1, C('#d9d9d5')); Bm.quad(F.q3(.1, -.1, z - .02), F.q3(L - .1, -.1, z - .02), F.q3(L - .1, -An + .1, z - .02), F.q3(.1, -An + .1, z - .02), U1, C('#f2f2ee')); F.aviso(clave, L / 2, Math.min(5.6, L - 1), .04, z + .08); { const G = marco(F.q3(L, -An, 0), F.q3(0, -An, 0)); G.aviso(clave, L / 2, Math.min(5.6, L - 1), .04, z + .08); }
    const n = Math.max(2, Math.round(L / 7)); for (let i = 0; i < n; i++) { const x = L * (i + .5) / n; for (const o of [-An * .5]) { const p = F.q3(x, o, 0), zg = gz(p[0], p[1]) + .1; F.caja(x - 2.2, x + 2.2, o - .55, o + .55, zg - .1, zg + .16, C('#d8d6cc')); F.caja(x - .25, x + .25, o - .25, o + .25, zg, z, C('#e8e8e4')); for (const s of [-1.35, 1.35]) { F.caja(x + s - .4, x + s + .4, o - .28, o + .28, zg + .16, zg + 1.85, C('#eceae6')); F.caja(x + s - .41, x + s + .41, o - .29, o + .29, zg + 1.45, zg + 1.88, C(col)); for (const g of [-1, 1]) F.caja(x + s - .24, x + s + .24, g > 0 ? o + .28 : o - .31, g > 0 ? o + .31 : o - .28, zg + 1, zg + 1.36, NEGRO); } for (const s of [-2.6, 2.6]) cyl(O.parts, F.q3(x + s, o, 0), zg, .09, .09, .9, M.amar, 8, false); }
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, .05, .5), O.M.luz), q = F.q3(x, -An * .28, 0); m.position.set(q[0], z - .05, -q[1]); m.rotation.y = Math.atan2(d[1], d[0]); m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); LUCES.push([q[0], q[1], gz(q[0], q[1]) + .1, 7]); }
    if (tot) { const T = marco([tot[0] - F.u[0] * .9, tot[1] - F.u[1] * .9], [tot[0] + F.u[0] * .9, tot[1] + F.u[1] * .9]), zg = gz(...tot); T.caja(0, 1.8, -.2, .2, zg - .3, zg + 6.6, C('#e9e9e5')); T.caja(-.05, 1.85, -.24, .24, zg + 5, zg + 6.7, C(col)); for (const g of [0, 1]) { const G = g ? marco(T.q3(1.8, 0, 0), T.q3(0, 0, 0)) : T; ['tCo', 'tEx', 'tDi'].forEach((k, j) => G.pano(Bs, .05, 1.75, .22, zg + 4.3 - j * .62, zg + 4.72 - j * .62, Z.uv(k), B3)); } } };
  const dirA = s => { const q = at(s); return Math.atan2(q[3], q[2]); };
  eds([7144, 8052], dirA(st(7144, 8052)[0]) + Math.PI, 13, 8, 4.7, '#c42a26', '#f2f2ee', 'buenav', [7151, 8029]); eds([7193, 8153], dirA(st(7193, 8153)[0]), 15, 9, 4.9, '#c42a26', '#17181a', 'lineas', [7205, 8168]);

  /* ── portada de la bodega de piedra: pilares, reja abierta y faroles ── */
  { const F = marco([7178, 8052], [7189, 8046]); for (const x of [0, F.l]) { const p = F.q3(x, 0, 0), z = gz(p[0], p[1]); F.caja(x - .45, x + .45, -.45, .45, z - .5, z + 3, C('#a09f9b'), MU.pie); F.caja(x - .55, x + .55, -.55, .55, z + 3, z + 3.16, GRIS); cyl(O.parts, p, z + 3.16, .16, .2, .45, O.M.luz, 8, false); LUCES.push([p[0], p[1], z + .1, 5]); } }
  /* ── valla publicitaria del patio de maquinaria ── */
  { const s = st(7185, 7945)[0], q = at(s), c = pt(s, -kS(s, -1) - 9), F = marco([c[0] - q[3] * 4.5, c[1] + q[2] * 4.5], [c[0] + q[3] * 4.5, c[1] - q[2] * 4.5]), z = gz(...c); for (const x of [2, F.l - 2]) { const p = F.q3(x, 0, 0); cyl(O.parts, p, z - .5, .2, .16, 9.6, M.galv, 10); } F.caja(0, F.l, -.15, .15, z + 5.6, z + 9.3, C('#4b4e52')); for (const g of [0, 1]) { const G = g ? marco(F.q3(F.l, 0, 0), F.q3(0, 0, 0)) : F; G.pano(Bs, .05, F.l - .05, .17, z + 5.65, z + 9.25, Z.uv('valla'), B3); } }

  /* ── muros y cercas de la cartografía ── */
  const enAv = (x, y) => { const [s, o] = st(x, y); return s > 0 && s < 735 && Math.abs(o) < kS(s, o > 0 ? 1 : -1) + .3; }, tramo = (L, haz) => { const P = par(L); for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3)); for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)]; if (!enAv(p[0], p[1]) && !enAv(q[0], q[1])) haz(p, q); } } };
  const alza = (p, q, B, h, c) => { const n = [(q[1] - p[1]), -(q[0] - p[0])], l = Math.hypot(...n), d = [n[0] / l * .08, n[1] / l * .08], z0 = gz(...p), z1 = gz(...q), l2 = l / 2, v = (r, g, z) => [r[0] + d[0] * g, r[1] + d[1] * g, z]; for (const g of [1, -1]) B.quad(v(p, g, z0 - .5), v(q, g, z1 - .5), v(q, g, z1 + h), v(p, g, z0 + h), [0, 0, l2, 0, l2, h / 2, 0, h / 2], c); Bk.quad(v(p, 1, z0 + h), v(q, 1, z1 + h), v(q, -1, z1 + h), v(p, -1, z0 + h), U1, GRIS); };
  for (const m of D.muros) if (m.length < 40 && Math.hypot(Math.max(...par(m).map(p => p[0])) - Math.min(...par(m).map(p => p[0])), Math.max(...par(m).map(p => p[1])) - Math.min(...par(m).map(p => p[1]))) > 7 && !par(m).every(p => { const [s, o] = st(...p); return Math.abs(o) < 14; })) tramo(m, (p, q) => alza(p, q, MU.lad, 2.1, C('#a45c44'))); for (const m of D.cercas) tramo(m, (p, q) => { const z0 = gz(...p), z1 = gz(...q), l = Math.hypot(q[0] - p[0], q[1] - p[1]); alza(p, q, Bm, .4, GRIS); Bj.quad([p[0], p[1], z0 + .4], [q[0], q[1], z1 + .4], [q[0], q[1], z1 + 2], [p[0], p[1], z0 + 2], [0, 0, l, 0, l, 1, 0, 1], C('#5a6064')); });
  /* placas de concreto de solares y zonas duras */
  for (const d of D.duras) { const P = par(d), c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]); if (P.some(p => enAv(...p)) || PATIOS.some(p => dentro(c[0], c[1], p[1]))) continue; drape(Bc, P, [], .1, (x, y) => [x / 8, y / 8], 4, gz); }
}
