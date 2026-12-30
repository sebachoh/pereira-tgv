/* ───────── Universidad Libre, campus Belmonte: los edificios, las canchas, los senderos cubiertos y las dos porterías ─────────
   Las plantas y la cota de las cubiertas son las de la cartografía 1:1.000 del IGAC (objeto 13, construcciones); el aspecto de cada fachada,
   de fotos de calle y de usuarios de Google Maps (2024 a 2026): malla verde perforada en el edificio de laboratorios, ladrillo con corredores
   abiertos y torre redonda blanca en el bloque C, ladrillo y teja en el B, caja blanca con volumen rojo en la biblioteca, ladrillo y lamas blancas
   en el administrativo, marco rojo en posgrados, y los senderos con cubierta amarilla curva que los unen.
   Aproximado: el número de vanos, la altura de cada piso, lo que no se ve desde esas fotos (fachadas de atrás, detalles de cubierta), el escudo
   —va simplificado—, los carros, las luminarias y la altura de las torres de luz. El suelo y los árboles los pone unilibre.js. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { TRK } from './trackgfx.js';
import { box, cyl, beam, drape } from './victoria.js';
import { Obra, TILE, cancha, caja, dentro, dlinea, corrido, areaP, rnd, hash } from './bloques.js';
import { kit, dib, ruido } from './plazasol.js';
import { tex } from './landmarks.js';
import { muestreo } from './matecana.js';
import { tiende } from './matecanaeje.js';
import { UNID as D } from './unilibredata.js';
import { R4, FUTBOL, MULTI, ARENA, BASKET, PLAZA, PARQ, ACCESO, INTERNA, SENDEROS, ATRIOS, SINT } from './unilibreplan.js';

/* ───────── fachadas: lienzos de cuatro vanos por dos pisos, en metros; luz: el hueco que se enciende de noche ───────── */
const LAD = ['#8f4632', '#b05e44', '#99503a', '#b4654a'], ladr = (R, x0, y0, x1, y1, base) => { R(x0, y0, x1, y1, base || '#a5563c'); for (let y = y0; y < y1; y += .24) R(x0, y, x1, y + .03, 'rgba(60,30,20,.22)'); };
const vid = (R, x0, y0, x1, y1, a, b) => { const n = 6; for (let k = 0; k < n; k++) { const t = k / (n - 1), c = i => Math.round(lerp(parseInt((a || '#2c3942').slice(1 + i * 2, 3 + i * 2), 16), parseInt((b || '#5b727e').slice(1 + i * 2, 3 + i * 2), 16), t)); R(x0, y0 + (y1 - y0) * k / n, x1, y0 + (y1 - y0) * (k + 1) / n + .01, `rgb(${c(0)},${c(1)},${c(2)})`); } };
const FACH = {
  /* malla verde perforada sobre bastidor: laboratorios */
  verde: { bw: 3.7, fh: 4.2, f: (R, r) => { R(0, 0, 3.7, 4.2, '#46a93c'); for (let x = .1; x < 3.7; x += .16) for (let y = .08; y < 4.2; y += .16) R(x, y, x + .06, y + .06, 'rgba(18,70,22,.55)'); R(.6, 1.1, 3.1, 2.9, 'rgba(15,50,25,.18)'); for (const x of [0, 1.23, 2.46]) R(x, 0, x + .05, 4.2, 'rgba(220,245,215,.55)'); R(0, 0, 3.7, .16, '#dfe2de'); R(0, 2.1, 3.7, 2.14, 'rgba(220,245,215,.4)'); if (r() < .5) R(0, .16, 3.7, 4.2, 'rgba(255,255,140,.06)'); }, luz: [.5, 1, 2.7, 2], tenue: '#4d6a2c' },
  /* laboratorios por el oriente: vanos abiertos entre losas blancas, con fondo de ladrillo y baranda */
  labE: { bw: 3.7, fh: 4.2, f: (R, r, b) => { R(0, 0, 3.7, 4.2, '#d9dad6'); ladr(R, .28, .45, 3.7, 3.6, '#8d4a35'); R(.28, .45, 3.7, 3.6, 'rgba(15,12,12,.38)'); if (b % 2) vid(R, .9, 1.2, 3.3, 3); else { R(1.2, .45, 2.3, 2.7, '#5b6a72'); vid(R, 2.5, 1.4, 3.5, 2.7); } R(.28, 1.42, 3.7, 1.5, '#c9ccce'); for (let x = .4; x < 3.7; x += .16) R(x, .45, x + .03, 1.45, 'rgba(205,210,212,.8)'); R(0, 0, .28, 4.2, '#e6e7e3'); R(0, 3.6, 3.7, 3.64, 'rgba(0,0,0,.3)'); }, luz: [.9, 1.5, 2.4, 1.4] },
  /* bloque C: antepecho de ladrillo, corredor abierto en sombra y canto de losa */
  corr: { bw: 3.6, fh: 3.7, f: (R, r, b) => { ladr(R, 0, 0, 3.6, 3.7); R(0, 1.1, 3.6, 3.1, '#26211f'); vid(R, .3, 1.3, 1.9, 2.9, '#1d2529', '#38474e'); R(2.2, 1.1, 3.1, 2.9, '#4b3a30'); R(0, 2.6, 3.6, 3.1, 'rgba(0,0,0,.35)'); R(0, 1.02, 3.6, 1.12, '#c7bfb0'); R(0, 3.1, 3.6, 3.32, '#b9b1a2'); ladr(R, 0, 0, .34, 3.7, '#9c5039'); R(.34, 1.12, .4, 3.1, 'rgba(0,0,0,.4)'); }, luz: [.4, 1.2, 3.1, 1.8] },
  /* bloque B: ladrillo con ventana cuadrada de marco blanco */
  venB: { bw: 3.4, fh: 3.45, f: (R, r) => { ladr(R, 0, 0, 3.4, 3.45, '#a8583e'); R(.82, .85, 2.58, 2.61, '#f0efe9'); vid(R, .94, .97, 2.46, 2.49, '#27333b', '#5d727c'); R(1.67, .97, 1.73, 2.49, '#f0efe9'); R(.94, 1.7, 2.46, 1.75, '#f0efe9'); R(.8, .76, 2.6, .85, 'rgba(0,0,0,.25)'); R(0, 3.2, 3.4, 3.45, '#c4b9a8'); R(0, 3.16, 3.4, 3.2, 'rgba(0,0,0,.25)'); }, luz: [.94, .97, 1.52, 1.52] },
  /* bloque A: pórtico blanco con ladrillo y ventana alta */
  blA: { bw: 3.6, fh: 4, f: (R, r, b) => { ladr(R, 0, 0, 3.6, 4); if (b === 1) { R(.9, 0, 2.7, 2.6, '#e9e8e2'); R(1, 0, 2.6, 2.5, '#4a565e'); R(1.78, 0, 1.82, 2.5, '#222'); } else { R(.5, 1.5, 3.4, 2.9, '#e9e8e2'); vid(R, .6, 1.6, 3.3, 2.8); for (const x of [1.45, 2.35]) R(x, 1.6, x + .06, 2.8, '#e9e8e2'); } R(0, 0, .36, 4, '#ecebe6'); R(0, 3.45, 3.6, 4, '#ecebe6'); R(0, 3.4, 3.6, 3.45, 'rgba(0,0,0,.25)'); }, luz: [.6, 1.6, 2.7, 1.2] },
  /* administrativo: muro blanco con ventana corrida */
  cinta: { bw: 3.6, fh: 3.7, f: (R, r) => { R(0, 0, 3.6, 3.7, '#eeeeea'); vid(R, 0, 1, 3.6, 2.6, '#25313a', '#5a7280'); for (const x of [0, 1.2, 2.4]) R(x, 1, x + .05, 2.6, '#c7cbcd'); R(0, .94, 3.6, 1, '#d2d2cc'); R(0, 2.6, 3.6, 2.68, 'rgba(0,0,0,.25)'); R(0, 3.6, 3.6, 3.63, 'rgba(0,0,0,.1)'); }, luz: [.05, 1, 3.5, 1.6] },
  /* lamas verticales blancas sobre vidrio */
  lama: { bw: 3.6, fh: 3.7, f: R => { vid(R, 0, 0, 3.6, 3.7, '#1f2a31', '#465a66'); for (let x = 0; x < 3.6; x += .3) { R(x, 0, x + .16, 3.7, '#f1f1ed'); R(x + .13, 0, x + .16, 3.7, '#c3c5c3'); } R(0, 0, 3.6, .14, '#e4e4df'); }, luz: [0, .2, 3.6, 3.3], rayas: 1 },
  /* posgrados: blanco con balcones en sombra */
  pos: { bw: 4, fh: 3.35, f: (R, r, b) => { R(0, 0, 4, 3.35, '#eceae5'); if (b % 2) { R(.35, .1, 3.75, 2.75, '#2a2d30'); vid(R, .7, .1, 3.3, 2.5, '#1e282e', '#3f5059'); R(.35, 1.05, 3.75, 1.12, '#5b6166'); for (let x = .4; x < 3.75; x += .15) R(x, .1, x + .025, 1.08, 'rgba(100,106,112,.9)'); } else { R(.6, .95, 3.5, 2.45, '#cfd1d0'); vid(R, .68, 1.03, 3.42, 2.37); for (const x of [1.55, 2.45]) R(x, 1.03, x + .05, 2.37, '#cfd1d0'); } R(0, 3.1, 4, 3.35, '#d6d6d1'); }, luz: [.68, 1.03, 2.7, 1.3] },
  /* paneles: blanco, crema y rojo de la biblioteca; vidrio y persiana gris */
  panel: { bw: 3.6, fh: 3.9, f: R => { R(0, 0, 3.6, 3.9, '#efefec'); for (const x of [0, 1.2, 2.4]) R(x, 0, x + .03, 3.9, 'rgba(0,0,0,.16)'); for (const y of [0, 1.3, 2.6]) R(0, y, 3.6, y + .03, 'rgba(0,0,0,.13)'); } },
  crema: { bw: 3.6, fh: 3.9, f: R => { R(0, 0, 3.6, 3.9, '#d9c9a4'); for (const x of [0, 1.8]) R(x, 0, x + .04, 3.9, 'rgba(0,0,0,.14)'); R(0, 0, 3.6, .05, 'rgba(0,0,0,.14)'); R(0, 2.9, 3.6, 3.5, '#39454c'); for (const x of [.9, 1.8, 2.7]) R(x, 2.9, x + .05, 3.5, '#d9c9a4'); }, luz: [0, 2.9, 3.6, .6] },
  rojo: { bw: 3.6, fh: 3.9, f: (R, r) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R(i * 1.2, j * 1.3, i * 1.2 + 1.2, j * 1.3 + 1.3, ['#7c1f26', '#84242b', '#741b22'][(r() * 3) | 0]); for (const x of [0, 1.2, 2.4]) R(x, 0, x + .03, 3.9, 'rgba(0,0,0,.35)'); for (const y of [0, 1.3, 2.6]) R(0, y, 3.6, y + .03, 'rgba(0,0,0,.3)'); } },
  vidr: { bw: 3.6, fh: 3.9, f: R => { vid(R, 0, 0, 3.6, 3.9, '#2a3a44', '#7793a0'); for (const x of [0, 1.2, 2.4]) R(x, 0, x + .06, 3.9, '#d5d8d8'); R(0, 0, 3.6, .2, '#e6e6e2'); R(0, 2.6, 3.6, 2.66, '#d5d8d8'); }, luz: [.06, .2, 3.5, 3.5] },
  pers: { bw: 3.6, fh: 3.9, f: R => { R(0, 0, 3.6, 3.9, '#efefec'); R(0, 1.2, 3.6, 3.1, '#6d757a'); for (let y = 1.2; y < 3.1; y += .16) { R(0, y, 3.6, y + .06, '#aab1b5'); R(0, y + .06, 3.6, y + .08, 'rgba(0,0,0,.35)'); } }, luz: [0, 1.2, 3.6, 1.9], rayas: 2 },
  ladri: { bw: 3.6, fh: 3.6, f: (R, r) => { ladr(R, 0, 0, 3.6, 3.6); for (let k = 0; k < 90; k++) { const x = r() * 3.3, y = Math.floor(r() * 14) * .24 + .04; R(x, y, x + .26, y + .19, LAD[(r() * 4) | 0]); } } },
  naran: { bw: 3.6, fh: 3.7, f: (R, r) => { ladr(R, 0, 0, 3.6, 3.7, '#bb6240'); for (let k = 0; k < 70; k++) { const x = r() * 3.3, y = Math.floor(r() * 15) * .24 + .04; R(x, y, x + .26, y + .19, ['#c26d4a', '#b05836', '#c87552'][(r() * 3) | 0]); } R(1.3, 1.1, 2.3, 2.5, '#e8e6df'); vid(R, 1.36, 1.16, 2.24, 2.44); }, luz: [1.36, 1.16, .88, 1.28] },
  zoc: { bw: 3.6, fh: 3.6, f: (R, r) => { R(0, 0, 3.6, 3.6, '#a3a098'); for (let k = 0; k < 160; k++) { const x = r() * 3.4, y = r() * 3.5; R(x, y, x + .2, y + .08, r() < .5 ? 'rgba(50,50,44,.08)' : 'rgba(230,226,212,.1)'); } } }
};
let MF = null;
function fachadas() {
  if (MF) return MF; MF = {}; let s = 91; const noches = [];
  for (const k in FACH) { const e = FACH[k], W = e.bw * 4, H = e.fh * 2, r = rnd(s += 37), rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, celdas = f => { for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) f(i, j); };
    const map = rep(dib(1024, 512, W, H, (c, X, Y, R) => celdas((i, j) => { c.save(); c.beginPath(); c.rect(X(i * e.bw), Y((j + 1) * e.fh), X(e.bw), Y(0) - Y(e.fh)); c.clip(); e.f((x0, y0, x1, y1, col) => R(i * e.bw + x0, j * e.fh + y0, i * e.bw + x1, j * e.fh + y1, col), r, i, j); c.restore(); })));
    const o = { map, roughness: k === 'vidr' ? .35 : .88, metalness: 0, side: THREE.DoubleSide };
    if (e.luz) { const l = e.luz; o.emissiveMap = rep(dib(256, 128, W, H, (c, X, Y, R) => { R(0, 0, W, H, '#000'); celdas((i, j) => { if (((i * 7 + j * 5 + s) % 5) > 2) return; R(i * e.bw + l[0], j * e.fh + l[1], i * e.bw + l[0] + l[2], j * e.fh + l[1] + l[3], e.tenue || ((i + j) % 3 ? '#ffd99a' : '#e8efff')); if (e.rayas === 1) for (let x = 0; x < e.bw; x += .3) R(i * e.bw + x, j * e.fh, i * e.bw + x + .16, (j + 1) * e.fh, '#000'); }); })); o.emissive = 0xffffff; o.emissiveIntensity = 0; }
    const m = MF[k] = new THREE.MeshStandardMaterial(o); if (e.luz) { m.userData.night = .9; noches.push(m); } }
  TRK.nightMats = (TRK.nightMats || []).concat(noches); return MF;
}

export function buildUnilibreEdif(root, suelo) {
  const O = new Obra('universidad-libre'), K = kit(O), F = fachadas(), T = O.T, S = O.S, PI = Math.PI, DS = THREE.DoubleSide, R = rnd(6157), LUCES = [], std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0 }, o || {}));
  const M = { blanco: std(0xf0f0ec), rojo: std(0x8c1f28, { roughness: .6 }), negro: std(0x1c1e20, { roughness: .5, metalness: .3 }), gris: std(0x8f9496), grisT: std(0x565b5f), amar: std(0xe2ad3a, { roughness: .55, side: DS }), ladr: std(0xa3573d), seto: std(0x3c6b2e, { roughness: 1 }), seto2: std(0x4d7f36, { roughness: 1 }), oscuro: std(0x23292d, { roughness: .4 }), conc: std(0xb3b0a7), tejaO: T.teja.clone(), sal: S.ado.clone(), roja: std(0x6d2a24, { roughness: .8, side: DS }), domo: std(0xd9dad6, { roughness: .6 }) };
  M.tejaO.color.setRGB(.72, .6, .56); M.sal.color.setRGB(1.35, .98, .86);
  const RD = (t, rx, ry) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rx) t.repeat.set(rx, ry); return t; };
  const mReja = std(0xffffff, { map: RD(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#1d1f21'; for (let k = 0; k < 8; k++) c.fillRect(k * 16 + 5, 0, 5, h); c.fillRect(0, 6, w, 7); c.fillRect(0, h - 13, w, 7); })), side: DS, alphaTest: .4, roughness: .5 }), mMalla = std(0xffffff, { map: RD(tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(150,158,150,.95)'; c.lineWidth = 1.4; for (let k = -8; k < 16; k++) { c.beginPath(); c.moveTo(k * 8, 0); c.lineTo(k * 8 + h, h); c.moveTo(k * 8, h); c.lineTo(k * 8 + h, 0); c.stroke(); } c.fillStyle = '#7d857d'; c.fillRect(0, 0, 4, h); c.fillRect(0, 0, w, 4); })), side: DS, alphaTest: .42 });
  const mLam = std(0xffffff, { map: RD(tex(64, 64, (c, w, h) => { c.fillStyle = '#e0a932'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(110,70,0,.32)'; c.fillRect(x, 0, 4, h); c.fillStyle = 'rgba(255,240,180,.35)'; c.fillRect(x + 7, 0, 5, h); } })), side: DS, roughness: .5 });
  const mSeto = std(0xffffff, { map: RD(tex(128, 128, (c, w, h) => { const r = rnd(77); c.fillStyle = '#3f6e30'; c.fillRect(0, 0, w, h); ruido(r, c, w, h, 2600, ['#2f5724', '#54883c', '#467a34', '#6a9b48', '#28491f'], 5); })), roughness: 1 });
  const zs = p => suelo(p[0], p[1]), ccw = P => areaP(P) < 0 ? [...P].reverse() : P, B = m => O.buf(m), p3 = K.p3, con = id => ccw(D.con[id].slice(1));

  /* cuerpo de edificio: muros por aristas con la fachada que diga sel(normal, punto medio, largo), zócalo hasta el suelo, antepecho y cubierta */
  const cuerpo = (P, z0, zT, fh, sel, o = {}) => {
    P = ccw(P); const n = P.length, pp = o.pp === undefined ? .7 : o.pp, zoc = o.zoc || 'zoc', cj = caja(P);
    for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .06) continue; const nr = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = typeof sel === 'string' ? sel : sel(nr, m, L), kf = L < 1.7 && o.liso ? o.liso : q, e = FACH[kf], nb = L < 1.7 ? L / e.bw : Math.max(1, Math.round(L / e.bw)), u0 = L < 1.7 ? .02 : ((hash(k * 3.1 + P[0][0]) * 4) | 0) / 4, u1 = u0 + nb / 4, V = z => (z - z0) / (fh * 2);
      B(F[kf]).quad(p3(a, z0), p3(b, z0), p3(b, zT), p3(a, zT), [u0, V(z0), u1, V(z0), u1, V(zT), u0, V(zT)]);
      const zb = Math.min(zs(a), zs(b), zs(m)) - .7; if (zb < z0 && !o.vuela) B(F[zoc]).quad(p3(a, zb), p3(b, zb), p3(b, z0), p3(a, z0), [0, 0, L / 14.4, 0, L / 14.4, (z0 - zb) / 7.2, 0, (z0 - zb) / 7.2]);
      if (pp) { const f = F[o.lisoA || o.liso || 'panel']; B(f).wall(a, b, zT + pp, zT + pp, zT - .02, zT - .02, .25, 3.6); } }
    if (o.techo !== null) { const t = o.techo || 'met'; if (o.agua) O.cuatroAguas(corrido(P, o.alero || .7), [], zT - .05, o.mt || T.teja, TILE.teja, cj, { pend: o.pend || .42, alto: o.alto || 3, malla: o.malla || 3 }); else O.tapa(P, null, zT + Math.min(.12, pp || .12), T[t], TILE[t], cj); }
    if (o.agua) for (let k = 0, Q = corrido(P, o.alero || .7); k < n; k++) { const a = Q[k], b = Q[(k + 1) % n]; O.buf(M.blanco).quad(p3(a, zT - .3), p3(b, zT - .3), p3(b, zT - .04), p3(a, zT - .04)); O.buf(M.conc).quad(p3(b, zT - .3), p3(a, zT - .3), p3(P[k], zT - .3), p3(P[(k + 1) % n], zT - .3)); }
    return cj; };
  /* prisma liso de material simple */
  const prisma = (P, z0, z1, m, tapa) => { P = ccw(P); for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; B(m).quad(p3(a, z0), p3(b, z0), p3(b, z1), p3(a, z1)); } const cj = caja(P); O.tapa(P, null, z1, tapa || m, 3, cj); if (z0 > zs(P[0]) + .5) { const Q = [...P]; for (let k = 1; k < Q.length - 1; k++) B(m).tri(p3(Q[0], z0), p3(Q[k + 1], z0), p3(Q[k], z0)); } };
  const girado = (c, u, L, W) => { const v = [-u[1], u[0]], q = (a, b) => [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b]; return [q(-L / 2, -W / 2), q(L / 2, -W / 2), q(L / 2, W / 2), q(-L / 2, W / 2)]; };
  /* letreros y escudo */
  const letras = (t, w, h, col, fondo, px) => { const m = std(0xffffff, { map: tex(1024, Math.max(32, Math.round(1024 * h / w)), (c, cw, ch) => { c.clearRect(0, 0, cw, ch); if (fondo) { c.fillStyle = fondo; c.fillRect(0, 0, cw, ch); } const L = [].concat(t), a = ch / L.length; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; L.forEach((s, k) => { let f = a * (px || .78); c.font = `700 ${f}px Archivo, Arial, sans-serif`; const an = c.measureText(s).width; if (an > cw * .94) { f *= cw * .94 / an; c.font = `700 ${f}px Archivo, Arial, sans-serif`; } c.fillText(s, cw / 2, a * (k + .54)); }); }), alphaTest: fondo ? 0 : .4, emissive: 0xffffff, emissiveIntensity: 0, side: DS, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); m.emissiveMap = m.map; m.userData.night = .35; TRK.nightMats.push(m); return m; };
  const mEsc = std(0xffffff, { alphaTest: .5, side: DS, map: tex(256, 256, (c, w) => { c.clearRect(0, 0, w, w); const C = (r, f) => { c.fillStyle = f; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); }; C(126, '#f4f2ea'); C(118, '#8c1f28'); C(84, '#f4f2ea'); C(78, '#c9a243'); C(72, '#8c1f28'); c.fillStyle = '#f4f2ea'; c.font = '700 21px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; const s = 'UNIVERSIDAD LIBRE · COLOMBIA · '; for (let k = 0; k < s.length; k++) { c.save(); c.translate(128, 128); c.rotate(k / s.length * 6.283 - 1.5); c.fillText(s[k], 0, -101); c.restore(); } c.beginPath(); c.moveTo(88, 92); c.lineTo(168, 92); c.lineTo(168, 132); c.quadraticCurveTo(162, 172, 128, 184); c.quadraticCurveTo(94, 172, 88, 132); c.fill(); c.fillStyle = '#c9a243'; c.fillRect(122, 104, 12, 62); c.beginPath(); c.moveTo(128, 96); c.lineTo(142, 116); c.lineTo(114, 116); c.fill(); }) });
  const cartel = (m, c, nr, w, h, z0) => { const dx = -nr[1], dy = nr[0], a = [c[0] - dx * w / 2, c[1] - dy * w / 2], b = [c[0] + dx * w / 2, c[1] + dy * w / 2]; O.buf(m, false).quad(p3(a, z0), p3(b, z0), p3(b, z0 + h), p3(a, z0 + h)); };
  /* aparatos y paneles de cubierta */
  const solar = (P, z) => O.tapa(P, null, z, T.sol, TILE.sol, caja(P)), aire = (x, y, z) => { box(O.parts, [x, y], z, 1.3, .9, .95, [1, 0], M.gris); };
  /* torre redonda de bandas blancas apiladas */
  const torre = (c, r, z0, zT, fh, techo) => { const n = Math.round((zT - z0) / fh); cyl(O.parts, c, Math.min(zs(c), z0) - 1, r - .55, r - .55, zT - Math.min(zs(c), z0) + 1, M.oscuro, 32); cyl(O.parts, c, z0 - 1.6, r - .3, r - .3, 2.4, M.blanco, 32); for (let k = 1; k <= n; k++) { const z = z0 + k * fh; cyl(O.parts, c, z - .75, r, r, 1.6, M.blanco, 32); } for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI; box(O.parts, [c[0] + Math.cos(a) * (r - .4), c[1] + Math.sin(a) * (r - .4)], z0, .3, .5, zT - z0, [-Math.sin(a), Math.cos(a)], M.blanco); } void techo; };

  /* ── edificio de laboratorios: tres pisos largos frente a la cancha, tras la malla verde ── */
  { const P = con('30105'), z0 = 1240.6, zT = 1253.2, xw = -4440.75;
    cuerpo(P, z0, zT, 4.2, (n, m, L) => n[0] < -.7 ? 'verde' : n[0] > .7 ? 'labE' : 'ladri', { liso: 'panel' });
    box(O.parts, [xw - .3, 2615.4], zT - .2, 75, .8, 1, [0, 1], M.blanco); box(O.parts, [xw - .25, 2615.4], zs([xw - 2, 2615]) - 1, 75, .6, z0 - zs([xw - 2, 2615]) + 1.3, [0, 1], M.ladr);
    for (let k = 0; k <= 10; k++) box(O.parts, [xw - .3, 2578.6 + k * 7.38], z0 - 2, .42, .62, zT - z0 + 2, [0, 1], M.blanco);
    /* pantalla verde con marco blanco en la fachada del oriente */
    { const a = [-4418.4, 2596], b = [-4420.1, 2619], u = K.un(a, b), nr = [u[1], -u[0]], c = K.mix(a, b, .5), L = Math.hypot(b[0] - a[0], b[1] - a[1]), of = d => q => [q[0] + nr[0] * d, q[1] + nr[1] * d], A = of(1.1)(a), Bb = of(1.1)(b); B(F.verde).quad(p3(A, z0 + 3.6), p3(Bb, z0 + 3.6), p3(Bb, zT + .4), p3(A, zT + .4), [0, 0, 1.5, 0, 1.5, 1.1, 0, 1.1]); for (const z of [z0 + 3.3, zT + .3]) box(O.parts, of(.75)(c), z, L + .8, 1.3, .45, u, M.blanco); for (const e of [a, b]) box(O.parts, of(.75)(e), z0 + 3.3, .45, 1.3, zT - z0 - 2.6, u, M.blanco); }
    for (const [a, b, c, d] of [[-4439.5, 2640, -4433, 2649], [-4439.5, 2614, -4433, 2631], [-4439.5, 2590, -4433, 2607], [-4439.5, 2580, -4433, 2584.5], [-4424, 2592, -4419.6, 2606], [-4425, 2607, -4421, 2619], [-4425.5, 2624, -4422.5, 2641], [-4425, 2580.5, -4418.5, 2588.5]]) solar(R4(a, b, c, d), zT + .45);
    for (let k = 0; k < 7; k++) aire(-4429.5, 2584 + k * 10, zT + .12); }

  /* ── bloque C, Daniel Becerra Pedrahíta: cuatro pisos de corredores de ladrillo, cubierta de teja y la torre redonda ── */
  { const z0 = 1241.4, zT = 1256.2; cuerpo([[-4415.3, 2616.5], [-4343.2, 2621.2], [-4344.1, 2634.2], [-4416.4, 2629.1]], z0, zT, 3.7, n => Math.abs(n[1]) > .7 ? 'corr' : 'ladri', { liso: 'ladri', pp: 0, agua: 1, alto: 2.8 });
    cuerpo([[-4415, 2611.6], [-4410.6, 2611.9], [-4410.8, 2616.6], [-4415.3, 2616.5]], z0, zT - .4, 3.7, 'ladri', { liso: 'ladri', lisoA: 'ladri', techo: 'losa' });
    const c = [-4379, 2615.2]; torre(c, 6.9, z0, zT + 1.6, 3.7); cyl(O.parts, c, zT + 2.3, 6.7, 6.7, .3, M.blanco, 32); O.cupula(c, 5, zT + 2.5, 1.9, M.domo); LUCES.push([c[0], c[1] - 9, z0, 8]); }

  /* ── bloque B, Eduardo Jaramillo González, y auditorio Benjamín Herrera ── */
  { const z0 = 1242.2, zT = 1252.5, tj = { liso: 'ladri', pp: 0, agua: 1, mt: M.tejaO, alto: 3 }, f = 3.45;
    cuerpo([[-4332.1, 2586.2], [-4284, 2589.2], [-4284.5, 2597.8], [-4332.8, 2594.4]], z0, zT, f, 'venB', tj);
    cuerpo([[-4326, 2582.4], [-4313.6, 2583.3], [-4313.3, 2587.3], [-4326.2, 2586.5]], z0, zT - .6, f, 'venB', { liso: 'ladri', pp: .15, techo: 'teja' }); cuerpo([[-4302, 2584], [-4289.8, 2584.8], [-4289.9, 2588.8], [-4302.3, 2588]], z0, zT - .6, f, 'venB', { liso: 'ladri', pp: .15, techo: 'teja' });
    cuerpo([[-4340.5, 2560], [-4325, 2560.6], [-4325.6, 2576.3], [-4341.2, 2575]], z0, zT, f, 'venB', tj);
    cuerpo([[-4325, 2561.2], [-4320, 2561.5], [-4320.5, 2574.6], [-4325.6, 2575]], z0, zT - .4, f, 'venB', { liso: 'ladri', lisoA: 'ladri', pp: .3, techo: 'gris' });
    cuerpo([[-4320, 2561.3], [-4276.3, 2564.4], [-4277, 2575.7], [-4320.6, 2574.2]], z0, zT, f, 'venB', tj);
    cuerpo([[-4293.4, 2575], [-4283, 2575.2], [-4283.2, 2580], [-4293.3, 2579]], z0, zT - .3, f, 'venB', { liso: 'ladri', pp: .15, techo: 'teja' });
    torre([-4307.6, 2578.3], 6.9, z0, zT + 1, 3.45); cyl(O.parts, [-4307.6, 2578.3], zT + 1.7, 6.7, 6.7, .25, M.blanco, 32); cyl(O.parts, [-4307.6, 2578.3], zT + 1.9, 4.9, .5, 1.3, M.grisT, 32);
    /* auditorio: planta en herradura, friso blanco y cubierta cónica de teja */
    const P = [[-4296.6, 2563.2], [-4295.7, 2548.4]]; for (let k = 1; k < 12; k++) { const a = PI + k / 12 * PI; P.push([-4287.5 + Math.cos(a) * 8.2, 2549.9 + Math.sin(a) * 7.7]); } P.push([-4279.1, 2551.3], [-4280, 2564.4]);
    cuerpo(P, z0, zT - 1.4, f, (n, m, L) => m[1] > 2551 && L > 5 ? 'venB' : 'ladri', { liso: 'ladri', pp: 0, agua: 1, mt: M.tejaO, alto: 3.4, malla: 1.8, alero: .5 });
    for (let k = 0, Q = corrido(ccw(P), .14), n = Q.length; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n]; if (Math.min(a[1], b[1]) > 2562) continue; B(M.blanco).quad(p3(a, zT - 3), p3(b, zT - 3), p3(b, zT - 1.7), p3(a, zT - 1.7)); }
    /* ventanal blanco en arco sobre la plazoleta */
    const mArco = std(0xffffff, { alphaTest: .5, side: DS, map: tex(256, 512, (c, w, h) => { c.clearRect(0, 0, w, h); const arco = (m, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(m, h); c.lineTo(m, 128); c.arc(128, 128, 128 - m, PI, 0); c.lineTo(w - m, h); c.fill(); }; arco(0, '#f4f3ee'); arco(18, '#33434d'); c.fillStyle = '#f4f3ee'; for (const x of [84, 160]) c.fillRect(x, 20, 10, h); for (const y of [128, 230, 332, 420]) c.fillRect(0, y, w, 9); }) }); cartel(mArco, [-4309.6, 2561.8], [.07, -1], 4.2, 8.2, z0); }

  /* ── bloque A: un piso, pórticos blancos con ladrillo y cubiertas grises ── */
  { const z0 = 1247.9, zT = 1251.7, o = { liso: 'panel', pp: 0, techo: null }; for (const [P, nv] of [[[[-4322, 2504.9], [-4289.6, 2507.1], [-4290.3, 2518.9], [-4322.7, 2516.9]], 1], [[[-4316.2, 2520], [-4288.5, 2521.7], [-4288.9, 2528.8], [-4316.8, 2526.8]], 1]]) { cuerpo(P, z0, zT, 3.8, 'blA', o); O.dosAguas(caja(P), zT + .1, T.gris, TILE.gris, nv, 'bla', { pend: .24 }); }
    cuerpo([[-4311.1, 2516.6], [-4301.8, 2517.2], [-4301.8, 2521.4], [-4311.2, 2520.8]], z0, zT - .5, 3.8, 'blA', { liso: 'panel', techo: 'gris', pp: .2 }); O.kiosco(R4(-4328, 2519.6, -4321.4, 2527.6), { m: 'teja', h: 3 }); }

  /* ── biblioteca: caja blanca con el volumen rojo del escudo ── */
  { const z0 = 1243.2, zT = 1251, P = con('30086'); cuerpo(P, z0, zT, 3.9, (n, m, L) => n[0] < -.7 ? 'crema' : n[1] > .7 ? (m[0] < -4378 ? 'pers' : 'vidr') : n[0] > .7 ? 'vidr' : 'panel', { liso: 'panel' });
    const Q = [[-4366.4, 2571.8], [-4355, 2572.6], [-4355.5, 2581], [-4366.9, 2580.2]]; cuerpo(Q, z0 + 2.9, zT + 1.4, 4.2, 'rojo', { liso: 'rojo', lisoA: 'rojo', pp: .3, vuela: 1, techo: 'roja' });
    cartel(mEsc, [-4361, 2580.75], [-.07, 1], 3.6, 3.6, z0 + 4.2); cartel(mEsc, [-4355.1, 2576.8], [1, .07], 3.6, 3.6, z0 + 4.2);
    box(O.parts, [-4386, 2574.2], zT - .1, 19, 1.5, .35, [.998, -.07], M.blanco); for (let k = 0; k < 4; k++) aire(-4399 + k * 9, 2553, zT + .12);
    for (let k = 0; k < 3; k++) { const p = [-4352.5 + k * 1.8, 2583.4], z = zs(p); cyl(O.parts, p, z - .3, .06, .04, 9.3, M.blanco, 8); const col = [0xf2c21b, 0x9c1f2a, 0x1f7a3a][k]; box(O.parts, [p[0] + .8, p[1]], z + 7.6, 1.5, .03, 1.1, [1, .15], std(col, { side: DS }), false); } }

  /* ── tienda redonda de techo cónico ── */
  { const c = [-4272.3, 2531], z = 1248, g = (m, r0, r1, z0, h) => cyl(O.parts, c, z0, r0, r1, h, m, 28); g(M.conc, 6, 6, z - 3.5, 3.6); g(M.ladr, 3.6, 3.6, z, 1.1); g(M.oscuro, 3.4, 3.4, z + 1, 1.7); g(M.roja, 6.7, .7, z + 2.6, 2.6); g(M.roja, 1, .1, z + 5.2, .7); for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI; cyl(O.parts, [c[0] + Math.cos(a) * 5.7, c[1] + Math.sin(a) * 5.7], z - .2, .1, .1, 3, M.blanco, 6); } LUCES.push([c[0], c[1], z, 8]); }

  /* ── edificio administrativo César Augusto López Arias ── */
  { const z0 = 1247.6, zT = 1262.2, f = 3.65, P = [[-4325.5, 2445.4], [-4265.8, 2450], [-4268.3, 2466.2], [-4327.2, 2463.6]];
    cuerpo(P, z0, zT, f, (n, m) => n[1] > .7 ? 'lama' : n[0] > .7 ? 'vidr' : 'cinta', { liso: 'panel' });
    cuerpo([[-4328.8, 2446.4], [-4321.2, 2445.2], [-4320.6, 2464.6], [-4328.4, 2464]], z0, zT + 1.1, 3.7, 'naran', { liso: 'naran', lisoA: 'naran', pp: .5 }); cuerpo([[-4277, 2448.2], [-4269, 2448.9], [-4269.3, 2456], [-4277.4, 2455.4]], z0, zT + 1.1, 3.7, 'naran', { liso: 'naran', lisoA: 'naran', pp: .5 });
    /* volumen de ladrillo en voladizo hacia el parqueadero, sobre un pie retranqueado */
    const N = [[-4314.6, 2463.5], [-4300.4, 2464.5], [-4301.3, 2480.9], [-4315.7, 2480]]; cuerpo(corrido(ccw(N), -1.6), z0, z0 + 4, 4, 'vidr', { pp: 0, techo: null }); cuerpo(N, z0 + 3.8, zT - 1.6, 3.7, n => n[1] > .7 ? 'cinta' : 'naran', { liso: 'naran', lisoA: 'panel', vuela: 1 }); prisma(N, z0 + 3.5, z0 + 3.9, M.blanco);
    /* marquesina blanca de la entrada del oriente */
    prisma([[-4269, 2450.5], [-4253, 2451.5], [-4253.6, 2465], [-4269, 2465]], z0 + 5.1, z0 + 5.8, M.blanco); for (const p of [[-4254.4, 2453], [-4254.8, 2463.6]]) box(O.parts, p, zs(p) - 1, .5, .5, z0 + 6.2 - zs(p), [1, 0], M.blanco);
    for (const [a, b, c, d] of [[-4319, 2458.6, -4284, 2461.6], [-4319, 2455, -4279.5, 2457.4], [-4319, 2448.5, -4308, 2452.6], [-4294, 2450, -4280, 2453.4]]) solar(R4(a, b, c, d), zT + .5); for (let k = 0; k < 5; k++) aire(-4305 + k * 2.4, 2450.5, zT + .12);
    LUCES.push([-4260, 2458, z0, 11], [-4308, 2485, z0, 9]);
    /* materas de ladrillo de las terrazas */
    for (const [a, b] of [[[-4263, 2476], [-4250, 2476.6]], [[-4262, 2469.5], [-4252, 2470]], [[-4246, 2464], [-4240.5, 2450]], [[-4249.5, 2474], [-4244, 2460]]]) { O.buf(M.ladr).wall(a, b, zs(a) + .9, zs(b) + .9, zs(a) - .8, zs(b) - .8, 1.5, 3); B(mSeto).wall(a, b, zs(a) + 1.5, zs(b) + 1.5, zs(a) + .85, zs(b) + .85, 1.1, 2); } }

  /* ── posgrados: tres pisos blancos con el marco rojo ── */
  { const z0 = 1240.2, zT = 1250.2, P = con('30029'); cuerpo(P, z0, zT, 3.35, (n, m, L) => L > 6 && Math.abs(n[0]) > .6 ? 'pos' : 'panel', { liso: 'panel' });
    const a = [-4303.9, 2343.8], b = [-4314.3, 2367.1], u = K.un(a, b), nr = [u[1], -u[0]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), of = (t, d) => { const q = K.mix(a, b, t); return [q[0] + nr[0] * d, q[1] + nr[1] * d]; };
    for (const z of [z0 + 3.2, zT + .3]) box(O.parts, of(.5, .55), z, L, 1.1, .5, u, M.rojo); for (const t of [0, 1]) box(O.parts, of(t, .55), z0 + 3.2, .5, 1.1, zT - z0 - 2.5, u, M.rojo);
    for (const q of [[-4318, 2362], [-4315, 2355], [-4311, 2348], [-4316, 2334], [-4312, 2326], [-4308, 2334]]) { aire(q[0], q[1], zT + .12); aire(q[0] + 1.6, q[1] - .8, zT + .12); }
    const Q = con('32829'); cuerpo(Q, z0, 1248.4, 3.35, 'panel', { liso: 'panel' }); LUCES.push([-4300, 2358, z0, 9]); }

  /* ── construcciones menores: casetas, quioscos de teja, cubiertas de motos ── */
  for (const id of ['30107', '30125', '33010', '32919', '32920']) { const P = con(id); O.edificio(P, null, { n: 1, e: id === '30107' ? 'bla' : 'cas', r: id === '30125' || id === '33010' ? 'dos' : 'losa', m: 'fib', pp: .3 }, 5); }
  for (const id of ['32836', '32932', '32936', '32938', '32945', '32950', '32958', '32972', '32929', '32885']) O.kiosco(con(id), { m: 'teja', h: id === '32929' || id === '32885' ? 3.1 : 2.6 });
  O.cobertizo(con('32883'), { h: 2.7, m: 'met', paso: 4 });
  for (const id of ['32974', '32991']) { const P = con(id), cj = caja(P); O.cobertizo(P, { h: 3.2, m: 'roja', paso: 4.2 }); for (let k = 0; k < 3; k++) { const q = cj.pt(0, 1.1 - k * 1.05), east = cj.pt(0, 1)[0] > cj.cx ? 1 : -1, w = cj.pt(0, (1.1 - k * 1.05) * east); void q; box(O.parts, w, zs(w) - .5, 12.4, 1, .9 + k * .42, [cj.ux, cj.uy], M.conc); } }

  /* ── senderos cubiertos: lámina amarilla curva sobre postes, con su piso de concreto ── */
  for (const id of ['33284', '33283', '33527']) { const P = con(id), hw = id === '33527' ? 1.25 : 1.15, zr = (x, y) => { const t = 1 - clamp(dlinea(x, y, P, true) / hw, 0, 1); return suelo(x, y) + 2.75 + .62 * Math.sqrt(Math.max(0, 1 - t * t)); };
    drape(O.buf(mLam), P, [], 0, (x, y) => [x / 1.6, y / 1.6], 1.25, zr); tiende(O.bs(S.con), P, [], .1, (x, y) => [x / 2, y / 2], suelo);
    let s = 1.5; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = K.un(a, b); if (L < .05) continue;
      { const m = Math.max(1, Math.ceil(L / 4)); for (let q = 0; q < m; q++) { const c = K.mix(a, b, q / m), d = K.mix(a, b, (q + 1) / m); O.buf(M.amar, false).quad(p3(c, zs(c) + 2.55), p3(d, zs(d) + 2.55), p3(d, zs(d) + 2.8), p3(c, zs(c) + 2.8)); } }
      for (; s < L; s += 4.4) { const q = [a[0] + u[0] * s - u[1] * .22, a[1] + u[1] * s + u[0] * .22]; if (!INTERNA.some(I => dlinea(q[0], q[1], I, false) < 3.4)) cyl(O.parts, q, zs(q) - .2, .055, .055, 2.95, M.amar, 6); } s -= L; } }

  /* ── canchas ── */
  const campo = (P, m, dz) => { const cj = caja(P); O.losa(P, null, dz || .1, m, 0, cj, 6); return cj; }, poste = (p, h, dir) => { const z = zs(p); cyl(O.parts, p, z - .4, .16, .1, h + .4, O.M.poste, 8); box(O.parts, p, z + h - .2, 2.2, .3, .9, [-dir[1], dir[0]], O.M.luz, false); LUCES.push([p[0] + dir[0] * 13, p[1] + dir[1] * 13, z, 17]); };
  { const P = FUTBOL, x0 = P[0][0], y0 = P[0][1], x1 = P[1][0], y1 = P[2][1], cx = (x0 + x1) / 2; { const m = cancha('pasto'); m.color.setRGB(.42, .62, .4); campo(P, m); }
    for (const [y, s] of [[y0 + 5, 1], [y1 - 5, -1]]) { const z = zs([cx, y]); for (const d of [-3.66, 3.66]) { cyl(O.parts, [cx + d, y], z, .07, .07, 2.44, M.blanco, 8); beam(O.parts, [cx + d, y, z + 2.4], [cx + d, y - s * 1.8, z + .1], .05, .05, M.blanco, false); } beam(O.parts, [cx - 3.66, y, z + 2.44], [cx + 3.66, y, z + 2.44], .13, .13, M.blanco, false); O.buf(mMalla, false).quad([cx - 3.66, y - s * 1.8, z], [cx + 3.66, y - s * 1.8, z], [cx + 3.66, y - s * .1, z + 2.4], [cx - 3.66, y - s * .1, z + 2.4], [0, 0, 6, 0, 6, 2, 0, 2]); }
    const Q = [[x0 - 1.6, y0 - 1.6], [x1 + 1.6, y0 - 1.6], [x1 + 1.6, y1 + 1.6], [x0 - 1.6, y1 + 1.6], [x0 - 1.6, y0 - 1.6]]; { const G = Q.slice(), ym = (y0 + y1) / 2 + 12; /* con dos entradas: por los laboratorios y por las canchas múltiples */
      K.valla(O.buf(mMalla, false), [[G[1][0], ym + 1.6], G[2], G[3], [G[0][0], ym + 1.6]], 3.4, 1.6, zs); K.valla(O.buf(mMalla, false), [[G[0][0], ym - 1.6], G[0], G[1], [G[1][0], ym - 1.6]], 3.4, 1.6, zs); }
    for (let k = 0; k < 4; k++) for (const p of muestreo([Q[k], Q[k + 1]], 5)) cyl(O.parts, [p[0], p[1]], zs(p) - .3, .04, .04, 3.8, O.M.poste, 5);
    for (const y of [y0 + 15, (y0 + y1) / 2, y1 - 15]) { poste([x0 - 2.6, y], 14, [1, 0]); if (y !== (y0 + y1) / 2) poste([x1 + 2.6, y], 14, [-1, 0]); } }
  { const mm = cancha('multi'); for (const P of [...MULTI, BASKET]) { const cj = campo(P, mm), u = [cj.ux, cj.uy], z = zs([cj.cx, cj.cy]); for (const s of [-1, 1]) { const p = cj.pt(s * (cj.L / 2 - .9), 0), q = cj.pt(s * (cj.L / 2 - 2.3), 0); cyl(O.parts, p, z, .09, .09, 3.3, O.M.poste, 6); beam(O.parts, [...p, z + 3.2], [...q, z + 3.4], .1, .1, O.M.poste, false); box(O.parts, q, z + 2.9, .06, 1.8, 1.05, [u[0] * s, u[1] * s], M.blanco, false); } const p = cj.pt(0, cj.W / 2 + .9); poste(p, 9, K.un(p, [cj.cx, cj.cy])); } campo(ARENA, cancha('arena')); campo(SINT, cancha('sint')); { const Q = corrido(ccw(SINT), 1.5); K.valla(O.buf(mMalla, false), [[Q[0][0], 2430], Q[0], Q[1], Q[2], Q[3], [Q[3][0], 2434]], 4, 1.6, zs); } }

  /* ── plazas, senderos y parqueaderos ── */
  tiende(O.bs(M.sal), PLAZA, [], .1, (x, y) => [x / 3, y / 3], suelo); for (const P of ATRIOS) tiende(O.bs(S.con), P, [], .09, (x, y) => [x / 3, y / 3], suelo);
  for (const [P, hw] of SENDEROS) { O.cinta(P, hw, .12, S.con, 2.4, suelo); for (const p of muestreo(P, 16)) { if (p[2] < 4) continue; const q = [p[0] - p[4] * (hw + .5), p[1] + p[3] * (hw + .5)]; O.farola(q, 4.2); LUCES.push([q[0], q[1], zs(q), 7]); } }
  const mRaya = std(0xe3e2da, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), hilera = (a, b, dir, oc) => { const u = K.un(a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 2.6); for (let k = 0; k <= n; k++) { const p = [a[0] + u[0] * k * 2.6, a[1] + u[1] * k * 2.6], q = [p[0] + dir[0] * 2.4, p[1] + dir[1] * 2.4], r = [p[0] - dir[0] * 2.4, p[1] - dir[1] * 2.4], w = .06, v = (e, s) => [e[0] + u[0] * s, e[1] + u[1] * s, zs(e) + .16]; O.buf(mRaya, false, 3).quad(v(r, -w), v(r, w), v(q, w), v(q, -w)); if (k < n && R() < oc) { const c = [p[0] + u[0] * 1.3 + (R() - .5) * .2, p[1] + u[1] * 1.3 + (R() - .5) * .2]; O.carro(c, R() < .5 ? dir : [-dir[0], -dir[1]], (R() * 6) | 0, zs(c) + .12); } } };
  tiende(O.bs(S.asf), R4(-4229.2, 2377.4, -4218, 2397), [], .13, (x, y) => [x / 5, y / 5], suelo);
  for (const e of PARQ) tiende(O.bs(S.asf), ccw(e.P), [], .1, (x, y) => [x / 5, y / 5], suelo);
  hilera([-4362, 2497], [-4263, 2497], [0, 1], .78); hilera([-4330, 2485.5], [-4264, 2485.5], [0, 1], .7); for (const y of [2486, 2480.6, 2469.5, 2464.2, 2453]) hilera([-4362.5, y], [-4334, y], [0, 1], .72);
  hilera([-4333, 2600], [-4333, 2621], [1, 0], .6); hilera([-4326, 2600], [-4300, 2601.6], [0, 1], .6); hilera([-4208, 2472], [-4218, 2430], [1, .2], .7); hilera([-4236, 2474], [-4215, 2474], [0, 1], .8); hilera([-4229, 2446], [-4218, 2462], [.8, -.55], .7); hilera([-4418, 2676], [-4384, 2662], [.38, .92], .8); hilera([-4360, 2376], [-4343, 2384], [-.42, .9], .7);
  /* rotonda de sardinel blanco del parqueadero norte */
  for (let k = 0; k < 20; k++) { if (k % 7 === 0) continue; const a = k / 20 * 2 * PI, p = [-4324 + Math.cos(a) * 3, 2609.4 + Math.sin(a) * 3]; box(O.parts, p, zs(p), .95, .3, .35, [-Math.sin(a), Math.cos(a)], M.blanco); }
  /* setos redondos y bancas del jardín central */
  for (const [x, y, r] of [[-4384, 2602.5, 2.6], [-4371, 2600, 2.4], [-4396, 2597, 2], [-4362, 2596, 1.8], [-4388, 2594, 1.4], [-4368, 2593, 1.4], [-4352, 2602, 1.6]]) { const z = zs([x, y]); cyl(O.parts, [x, y], z - .3, r, r * .96, 1, M.seto, 18); cyl(O.parts, [x, y], z + .6, r * .5, r * .42, .7, M.seto2, 14); }
  for (const [x, y] of [[-4390, 2590.8], [-4370, 2590], [-4381.6, 2598], [-4376, 2598], [-4349, 2578], [-4349, 2568], [-4318, 2558], [-4300, 2558], [-4318, 2543], [-4300, 2543]]) { const z = zs([x, y]); box(O.parts, [x, y], z + .1, 1.8, .5, .38, [1, 0], M.conc); }
  for (const [x, y] of [[-4319.5, 2559.5], [-4298.5, 2559.5], [-4319.5, 2542], [-4298.5, 2542], [-4262, 2478], [-4246, 2470], [-4334, 2496], [-4300, 2494], [-4270, 2494], [-4348, 2470], [-4348, 2450], [-4330, 2612], [-4226, 2470], [-4400, 2670]]) { O.farola([x, y], 5); LUCES.push([x, y, zs([x, y]), 9]); }
  for (const P of INTERNA.slice(0, 3)) for (const p of muestreo(P, 27)) { const q = [p[0] - p[4] * 3.8, p[1] + p[3] * 3.8]; if (p[2] < 12 || PARQ.some(e => dentro(q[0], q[1], e.P))) continue; K.luminaria(q, zs(q), [p[4], -p[3]], 7, 1.6, O.M.poste); LUCES.push([p[0], p[1], zs(p), 10]); }

  /* ── cerramiento: antepecho de ladrillo con seto, segundo seto en el talud y malla ── */
  { const lin = (P, d) => muestreo(P, 5).map(p => [p[0] - p[4] * d, p[1] + p[3] * d]), corta = (L, f) => { const o = []; let r = []; for (const p of L) { if (f(p)) r.push(p); else { if (r.length > 1) o.push(r); r = []; } } if (r.length > 1) o.push(r); return o; }, PZ = [-4457, 2524], ok = p => p[0] > -4588 && p[0] < -4338 && dlinea(p[0], p[1], ACCESO, false) > 9 && Math.hypot(p[0] - PZ[0], p[1] - PZ[1]) > 5.5;
    for (const L of corta(lin(D.av.A, -8.8), ok)) { K.valla(B(M.ladr), L, .5, 3, zs, .3); K.valla(B(mSeto), L.map(p => p), 1.65, 2, p => zs(p) + .02, .95); }
    for (const L of corta(lin(D.av.A, -12.6), ok)) K.valla(B(mSeto), L, 1.1, 2, zs, .9); for (const L of corta(lin(D.av.A, -14), ok)) K.valla(O.buf(mMalla, false), L, 2.3, 1.6, zs);
    const E = lin(ACCESO, 6.6).filter(p => p[1] > 2640 && p[1] < 2696); K.valla(B(mSeto), E, 1.5, 2, zs, .9); K.valla(O.buf(mMalla, false), lin(ACCESO, 7.6).filter(p => p[1] > 2640 && p[1] < 2696), 2.3, 1.6, zs);
    /* puerta peatonal de la avenida, con sus gradas */
    const d = [.6, .8], t = [.8, -.6], g = (a, b) => [PZ[0] + t[0] * a + d[0] * b, PZ[1] + t[1] * a + d[1] * b]; for (const a of [-2.2, 2.2]) { const p = g(a, 0); box(O.parts, p, zs(p) - .5, .5, .5, 3.4, t, M.conc); } { const a = g(-2, 0), b = g(2, 0), z = Math.max(zs(a), zs(b)); O.buf(mReja, false).quad(p3(a, z), p3(b, z), p3(b, z + 2.4), p3(a, z + 2.4), [0, 0, 3, 0, 3, 1, 0, 1]); box(O.parts, g(0, 0), z + 2.5, 4.9, .6, .3, t, M.conc); }
    O.cinta([g(0, -9), g(0, -.4), g(0, 4), [-4454, 2525.5]], 1.6, .14, S.con, 2, suelo); }

  /* ── portería Belmonte: cubierta blanca de franja roja sobre la vía, caseta y rejas ── */
  { const u = [.957, -.29], c = [-4533, 2711], v = [-u[1], u[0]], q = (a, b) => [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b], z = zs(c), CP = girado(q(0, -1), u, 8, 14.5); prisma(CP, z + 4.7, z + 5.5, M.blanco); prisma(corrido(ccw(CP), .06), z + 5.32, z + 5.62, M.rojo, T.met);
    const cs = girado(q(-1, -13), u, 12, 8.5), zc = Math.max(...cs.map(zs)); prisma(cs, zc - 2.5, zc + 3.6, M.blanco); prisma(corrido(ccw(cs), .05), zc - 2.5, zc + .9, M.oscuro); prisma(corrido(ccw(cs), .5), zc + 3.5, zc + 3.95, M.blanco); prisma(corrido(ccw(cs), .56), zc + 3.82, zc + 4.02, M.rojo, T.met); { const Q = girado(q(-1, -13), u, 12.12, 5.5); prisma(Q, zc + 1.3, zc + 2.7, M.oscuro); }
    for (const b of [-7.4, 5.4]) for (const a of [-3, 3]) { const p = q(a, b); box(O.parts, p, zs(p) - .8, .6, .6, z + 5 - zs(p) + .8, u, M.blanco); }
    for (const [b0, b1] of [[-7.2, -5.2], [3.7, 5.2]]) { const a = q(-3, b0), b = q(-3, b1); O.buf(mReja, false).quad(p3(a, zs(a)), p3(b, zs(b)), p3(b, zs(b) + 2.6), p3(a, zs(a) + 2.6), [0, 0, Math.round((b1 - b0) / 1.2), 0, Math.round((b1 - b0) / 1.2), 1, 0, 1]); }
    /* talanqueras levantadas, para que se pueda entrar a pie y en carro, y la garita a un lado */
    for (const [b, d] of [[3.3, -.8], [-3.3, .8]]) { const p = q(-3.2, b); box(O.parts, p, zs(p), .4, .4, 1.15, u, M.rojo); beam(O.parts, p3(p, z + 1.05), p3(q(-3.2, b + d), z + 4.3), .1, .1, M.blanco, false); } { const p = q(-.5, -4.4), zz = zs(p); box(O.parts, p, zz - .3, 2.4, 1.3, 1.4, u, M.conc); box(O.parts, p, zz + 1.1, 2.2, 1.2, 1.5, u, M.oscuro); box(O.parts, p, zz + 2.6, 2.8, 1.7, .2, u, M.blanco); }
    cartel(letras('UNIVERSIDAD LIBRE', 8, .62, '#8c1f28'), q(-4.08, -1), [-u[0], -u[1]], 8, .56, z + 4.74); { const a = q(-6.5, -9.5), b = q(-6.5, -15); O.buf(M.conc).wall(a, b, zs(a) + .6, zs(b) + .6, zs(a) - .6, zs(b) - .6, 1.4, 3); B(mSeto).wall(a, b, zs(a) + 1.3, zs(b) + 1.3, zs(a) + .55, zs(b) + .55, 1.1, 2); }
    { const p = q(-7.6, -8.4), zz = zs(p); box(O.parts, p, zz - .4, .3, 4.4, 2.9, u, M.rojo); cartel(letras(['UNIVERSIDAD LIBRE', '¡Bienvenidos!'], 4.2, 1.6, '#f6f3ea'), [p[0] - u[0] * .17, p[1] - u[1] * .17], [-u[0], -u[1]], 4.2, 1.6, zz + .6); }
    LUCES.push([c[0], c[1], z, 9]); }

  /* ── portería La Villa: torre cilíndrica con el escudo entre dos losas blancas ── */
  { const y = 2393, z = zs([-4221, y]), t = [-4216.4, 2394.2]; cyl(O.parts, t, z - 1, 1.9, 1.9, 9.2, M.blanco, 32); cyl(O.parts, t, z + 8.2, 2, 2, .25, M.rojo, 32); cartel(mEsc, [t[0], t[1] - 1.98], [0, -1], 2.4, 2.4, z + 5.4);
    prisma(R4(-4230.4, y - 3, -4217.6, y + 3), z + 4.6, z + 5.9, M.blanco); prisma(R4(-4215.2, y - 3, -4208, y + 3), z + 4.6, z + 5.9, M.blanco); cartel(letras('UNIVERSIDAD', 9, 1, '#2a2c2e'), [-4224.6, y - 3.04], [0, -1], 9, 1, z + 4.75); cartel(letras('LIBRE', 4, 1, '#2a2c2e'), [-4211.3, y - 3.04], [0, -1], 4, 1, z + 4.75);
    for (const x of [-4230, -4208.4]) box(O.parts, [x, y], z - 1, .7, 3.4, 5.8, [1, 0], M.blanco); for (const [a, b] of [[-4229.6, -4225], [-4214.4, -4208.8]]) O.buf(mReja, false).quad([a, y, z], [b, y, z], [b, y, z + 2.7], [a, y, z + 2.7], [0, 0, 4, 0, 4, 1, 0, 1]);
    box(O.parts, [-4218.9, y + 1], z, 1.1, 1.1, 2.7, [1, 0], M.oscuro); box(O.parts, [-4224.5, y - .5], z, .4, .4, 1.15, [1, 0], M.rojo); beam(O.parts, [-4224.5, y - .5, z + 1.05], [-4223.7, y - .5, z + 4.3], .1, .1, M.blanco, false); LUCES.push([-4221, y - 4, z, 10]);
    /* el edificio blanco de vidrio oscuro que hace esquina con la portería (vecino) */
    cuerpo([[-4207, 2385.5], [-4158.5, 2386.6], [-4158.7, 2396.8], [-4207.2, 2395.8]], z + .3, z + 7.7, 3.7, 'cinta', { liso: 'panel' }); }

  K.charcos(LUCES);
  const g = O.fin(); g.traverse(o => { if (o.isMesh && o.userData.lejos === undefined) o.userData.lejos = 4500; }); root.add(g);
  return { tri: O.tri, grupo: g, luces: LUCES.length };
}
