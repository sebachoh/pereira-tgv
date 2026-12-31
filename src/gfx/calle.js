/* El motor de las calles rehechas casa por casa (carrera 8.ª, carrera 9.ª…), como se ven en Street View:
   · antes de levantar la ciudad se buscan los edificios del mapa que dan a la calle (su muro de fachada, su cuadra y su costado),
     se les corrige altura y color y se les quita la fachada genérica; los andenes, postes y carros de siempre se apartan del tramo;
   · después cada fachada se pinta a mano —zócalo, puertas, portones, rejas, cortinas, balcones, avisos— en dos lienzos (uno por
     costado) y se cuelga de su muro; lo que no se alcanzó a ver en las fotos sale de un surtido propio del barrio;
   · la calle se rehace entera: calzada de losas de concreto con su nombre pintado en cada cuadra, sardineles (amarillos en las
     esquinas), andenes hasta el paramento con la baldosa de cada casa, rejillas y tapas, postes con su maraña de cables y
     acometidas, carros, taxis, camiones de estacas y motos.
   Cada calle (carrera8.js, carrera9.js) trae su eje, su tabla de casas y sus piezas sueltas; aquí está lo común. */
import * as THREE from 'three';
import { clamp, lerp, hash2 } from '../util.js';
import { W, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { PROPS } from './props.js';
import { poner } from './carros.js';
import { tex } from './landmarks.js';
import { Buf } from './victoria.js';
import { rnd, ringOf, atlas } from './pintadas.js';
import { texPrado } from './talud6a.js';
import { hilos } from './hilos.js';

const BORD = .15, ZC = .15, ZA = .32, UNA = {};
const una = (k, f) => UNA[k] || (UNA[k] = f());   /* texturas y materiales que comparten todas las calles */
export const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
export const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const hex3 = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/* el muro k del edificio b visto desde fuera: a (izquierda), c (derecha), tangente y normal hacia la calle */
export function marco(b, k, hacia) {
  const R0 = ringOf(b); let a = R0.P[k], c = R0.P[(k + 1) % R0.P.length]; if (!R0.ccw) { const t = a; a = c; c = t; }
  let ex = c[0] - a[0], ey = c[1] - a[1]; const l = Math.hypot(ex, ey) || 1;
  if (hacia && (hacia[0] - (a[0] + c[0]) / 2) * ey - (hacia[1] - (a[1] + c[1]) / 2) * ex < 0) { const t = a; a = c; c = t; ex = -ex; ey = -ey; }
  return { a, c, l, tx: ex / l, ty: ey / l, nx: ey / l, ny: -ex / l };
}
export const enF = (F, u, o, z) => [F.a[0] + F.tx * u + F.nx * o, F.a[1] + F.ty * u + F.ny * o, z];

/* ───────── las casas ─────────
   n pisos · h altura · w muro (w2: pisos altos) · m material (lad ladrillo, bal baldosa, cua enchape en cuadrícula, pie piedra, gra granito lavado;
   mg: solo la planta baja) · zo zócalo (zm material, zh alto) · tr remates · fr franjas de entrepiso · g vanos de la planta baja · u vanos de los pisos
   altos (p puerta, P portón, v ventana enrejada, V ventanal, c cortina enrollable, a local abierto, r reja, m bodega de maderas, t postigo de madera,
   b puerta-balcón, B balcón corrido, J ventana corrida) · dc puerta · pc portón · rj reja · sh cortina · ds 'mad' hojas de madera · bal baranda (par antepecho,
   rej reja, bal balaustres, mad madera) · aw toldo o alerillo · teja alero de teja de barro · av aviso · and baldosa del andén (1 salmón, 2 ajedrez, 3 veteada) */
export const K = { bl: '#e8e5db', hu: '#dcd6c6', cr: '#e2d3a8', be: '#d2c29c', du: '#e8c6a4', sa: '#e0a08a', co: '#de6a56', ro: '#e2afac', oc: '#d7a136', am: '#e7c648', na: '#df7838', te: '#b25e3e', rj: '#b3382e', vt: '#7c292b', la: '#a2543a', tu: '#3dbda4', va: '#a8d2c2', vl: '#a4d048', ve: '#3d8d50', vo: '#2d5b48', ce: '#48a6da', ar: '#1e4eae', ag: '#aab4c4', ga: '#8d97a9', gr: '#a8a8a3', go: '#54575b', gv: '#989e8f', nv: '#2a2952', ca: '#69482f', ne: '#1d1d21', gc: '#c9c7bf', zi: '#b9bcc0' };
export const N = 1, S = -1;
const pisos = (sp, h) => { const n = sp.n || 1, par = sp.par === undefined ? (sp.teja ? .15 : .42) : sp.par, hg = n === 1 ? h - par : Math.min(sp.hg || 2.95, h - par - 2.3 * (n - 1)); return { n, par, hg, hu: n > 1 ? (h - par - hg) / (n - 1) : 0 }; };

/* ───────── el pincel de las casas ───────── */
const NAT = { p: 1, P: 2.7, v: 1.35, V: 2.3, c: 2.9, C: 3.9, a: 3.2, r: 1.15, m: 5, t: 1.1, '.': 1.3 }, NATU = { v: 1.3, V: 2.4, b: 1.6, B: 1.6, J: 3.4, '.': 1.2 };
function huecos(tok, w, T) { const A = (tok || '').split(''), sum = A.reduce((s, t) => s + (T[t] || 1.2), 0) || 1, W0 = w - .5, out = []; let x = .25;
  for (const t of A) { const sw = (T[t] || 1.2) / sum * W0, ow = Math.min((T[t] || 1.2) * 1.3, sw - .34); if (t !== '.' && ow > .55) out.push({ t, x: x + (sw - ow) / 2, w: ow, sx: x, sw }); x += sw; } return out; }
function mater(d, x, y, w, h, m, col) {
  d.f(x, y, w, h, col);
  if (m === 'lad') { for (let q = y + .075; q < y + h; q += .075) d.f(x, q, w, .016, 'rgba(232,222,205,.4)'); d.n(x, y, w, h, 7, ['rgba(60,24,14,.22)', 'rgba(255,170,130,.14)', 'rgba(40,20,14,.16)'], .2, .24); }
  else if (m === 'bal' || m === 'cua') { const st = m === 'cua' ? .6 : .3, c = m === 'cua' ? 'rgba(255,235,215,.3)' : 'rgba(0,0,0,.22)'; for (let q = y; q < y + h; q += st) d.f(x, q, w, .016, c); for (let q = x; q < x + w; q += st) d.f(q, y, .016, h, c); d.n(x, y, w, h, 5, ['rgba(255,255,255,.1)', 'rgba(0,0,0,.08)'], .26, .29); }
  else if (m === 'pie') { const R = d.R, T = ['rgba(255,255,255,.22)', 'rgba(90,70,50,.26)', 'rgba(150,120,90,.22)', 'rgba(0,0,0,0)']; for (let q = y; q < y + h; q += .21) { let px = x - R() * .3; while (px < x + w) { const bw = .28 + R() * .42; d.f(px, q, bw - .02, .19, T[(R() * 4) | 0]); px += bw; } } }
  else if (m === 'gra') d.n(x, y, w, h, 55, ['rgba(60,60,60,.2)', 'rgba(255,255,255,.25)', 'rgba(120,110,100,.2)'], .03, .07);
  else d.n(x, y, w, h, 2.5, ['rgba(70,60,50,.07)', 'rgba(255,255,255,.1)'], .08, .4);
}
function puerta(d, sp, x, w, hg) {
  const h = Math.min(2.12, hg - .45), c = sp.dc || K.ca; d.f(x - .07, 0, w + .14, h + .07, 'rgba(255,255,255,.32)'); d.f(x - .03, 0, w + .06, h + .03, 'rgba(0,0,0,.35)'); d.f(x, 0, w, h, c);
  if (sp.ds === 'mad') { for (let q = x + .16; q < x + w - .05; q += .16) d.f(q, 0, .015, h, 'rgba(0,0,0,.3)'); d.f(x, h * .48, w, .05, 'rgba(0,0,0,.22)'); }
  else { d.f(x + .1, .14, w - .2, h * .36, 'rgba(0,0,0,.14)'); d.f(x + .1, h * .5, w - .2, h * .42, 'rgba(0,0,0,.14)'); if (sp.orn || sp.rj === K.bl) { d.f(x + .14, h * .54, w - .28, h * .34, '#20262c'); d.bars(x + .14, h * .54, w - .28, h * .34, sp.rj || K.ne, .11); } }
  d.f(x + w - .17, h * .47, .06, .1, '#c9b46a'); d.f(x - .12, -.03, w + .24, .1, '#9c9a92');
  if (hg - h > .95) { d.f(x, h + .14, w, .3, '#1d2328'); d.bars(x, h + .14, w, .3, sp.rj || K.ne, .12); }
  return h;
}
function porton(d, sp, x, w, hg) {
  const h = Math.min(2.5, hg - .4), c = sp.pc || sp.dc || K.gr; d.f(x - .06, 0, w + .12, h + .06, 'rgba(0,0,0,.3)'); d.f(x, 0, w, h, c);
  if (sp.ds === 'mad') for (let q = x + .14; q < x + w; q += .14) d.f(q, 0, .014, h, 'rgba(0,0,0,.3)');
  else { const nh = Math.max(2, Math.round(w / .9)); for (let k = 1; k < nh; k++) d.f(x + w * k / nh - .012, 0, .024, h, 'rgba(0,0,0,.4)'); for (let q = x + .09; q < x + w; q += .09) d.f(q, 0, .008, h, 'rgba(0,0,0,.1)'); d.f(x, h - .42, w, .03, 'rgba(0,0,0,.3)'); for (let q = x + .1; q < x + w - .1; q += .07) d.f(q, h - .36, .03, .26, 'rgba(0,0,0,.45)'); }
  d.g(x, 0, w, .5, 'rgba(40,30,20,0)', 'rgba(40,30,20,.3)'); return h;
}
function ventana(d, sp, x, y, w, h, lit) {
  const az = sp.gl === 'az'; d.f(x - .08, y - .1, w + .16, .1, 'rgba(255,255,255,.3)'); d.f(x - .05, y - .05, w + .1, h + .1, 'rgba(0,0,0,.22)');
  d.gl(x, y, w, h, { c0: az ? '#6f9ec4' : '#5f7482', c1: az ? '#2d4f74' : '#1c252c', m: w > 1.7 ? w / 3 : w / 2, fr: sp.vf || '#e6e3da', lit: lit ? 'rgba(255,214,150,.55)' : null });
  if (d.R() < .6) d.f(x + .06, y + .06, w * (.3 + d.R() * .25), h - .12, 'rgba(236,228,210,.45)');
  if (sp.rj) d.bars(x - .03, y - .03, w + .06, h + .06, sp.rj, sp.orn ? .1 : .15);
}
/* locales de varios oficios (sp.va): vitrina de maniquíes, ropa colgada, mostrador de comidas, mesas o estantes, para que no haya dos seguidos iguales */
function vario(d, sp, x, w, hg) {
  const h = Math.min(2.6, hg - .35), R = d.R, k = (R() * 5) | 0, T = ['#c83a4a', '#2f5fb0', '#e8e4da', '#1c1c20', '#d8b04a', '#5a7a5a', '#8a6a8a', '#c88a6a'], pared = ['#d8d2c4', '#4a443c', '#c9ccd0', '#6a5a4c', '#e4ddc8'][(R() * 5) | 0], c = () => T[(R() * T.length) | 0];
  d.f(x, 0, w, h, pared); d.g(x, h * .55, w, h * .45, 'rgba(20,18,16,0)', 'rgba(20,18,16,.45)'); d.f(x, 0, w, .12, '#8a8478');
  if (k === 0) { for (let q = x + .35; q < x + w - .3; q += .75) { const a = c(); d.f(q - .1, .12, .08, .75, '#3a3a40'); d.f(q + .02, .12, .08, .75, '#3a3a40'); d.poly([[q - .2, .85], [q + .2, .85], [q + .17, 1.5], [q - .17, 1.5]], a); d.el(q, 1.64, .09, .12, '#d8c4ae'); } d.gl(x, .1, w, h - .2, { c0: 'rgba(210,225,230,.22)', c1: 'rgba(90,110,120,.18)', m: w / 2, fr: '#c9ccd0' }); }
  else if (k === 1) { for (const y of [.35, 1.35]) { d.f(x + .1, y + .95, w - .2, .04, '#8a8c90'); for (let q = x + .15; q < x + w - .25; q += .13) { const l = .55 + R() * .3; d.f(q, y + .93 - l, .11, l, c()); } } }
  else if (k === 2) { d.f(x + .1, 0, w - .5, .95, '#b8bcc0'); d.gl(x + .15, .95, w - .6, .5, { c0: '#f0dca0', c1: '#c88a3a', m: 1, fr: '#e8e8e4', lit: 'rgba(255,220,150,.9)' }); for (let q = x + .2; q < x + w - .5; q += .7) { d.f(q, 1.8, .62, .5, ['#c8322a', '#e8c83a', '#f0ece0'][(R() * 3) | 0]); d.f(q + .08, 1.9, .46, .06, 'rgba(0,0,0,.35)'); d.f(q + .08, 2.05, .3, .05, 'rgba(0,0,0,.3)'); } d.el(x + w * .4, 1.65, .13, .16, '#a87a5a'); d.f(x + w * .4 - .2, 1.2, .4, .35, '#e8e8e4'); }
  else if (k === 3) { for (let q = x + .3; q < x + w - .5; q += 1) { const a = ['#c8322a', '#e8e4da', '#2f6fb8'][(R() * 3) | 0]; d.f(q, .72, .6, .06, '#6a4a34'); d.f(q + .27, .1, .06, .65, '#4a4a4e'); for (const u of [-.14, .56]) { d.f(q + u, .42, .2, .05, a); d.f(q + u + (u < 0 ? 0 : .15), .1, .05, .85, a); } } d.f(x + w * .15, 1.5, w * .5, .6, c()); }
  else { for (let r = 0; r < 4; r++) { d.f(x + .1, .5 + r * .5, w - .2, .04, '#6a5a48'); for (let q = x + .12; q < x + w - .25;) { const a = .1 + R() * .22; d.f(q, .54 + r * .5, a, .14 + R() * .26, c()); q += a + .03 + R() * .06; } } d.f(x + w * .55, 0, w * .4, .9, '#9a8a74'); }
  if (R() < .22) d.sh(x, h * .55, w, h * .45, sp.sh || '#8d8f92'); d.lit(x, 0, w, h, 'rgba(255,232,190,.5)'); d.f(x - .05, h, w + .1, .08, 'rgba(0,0,0,.4)'); return h;
}
function abierto(d, sp, x, w, hg) {
  if (sp.va) return vario(d, sp, x, w, hg);
  const h = Math.min(2.6, hg - .35), CC = ['#c8423a', '#e8c63a', '#3f8fd0', '#e8e8e0', '#4aa85a', '#e08a3a']; d.g(x, 0, w, h, '#2a2620', '#4a4238');
  for (let r = 0; r < 3; r++) for (let q = x + .15; q < x + w - .2; q += .22) d.f(q, 1.05 + r * .45, .17, .3, CC[(d.R() * 6) | 0]);
  d.f(x + .1, 0, w * .55, .95, '#7a6a58'); d.f(x + .05, .95, w * .6, .05, '#a8947a'); for (let q = x + w * .7; q < x + w - .3; q += .5) { d.f(q, 0, .04, .8, '#e8e8e0'); d.f(q - .1, .42, .34, .05, '#e8e8e0'); }
  d.lit(x, 0, w, h, 'rgba(255,226,170,.8)'); d.f(x - .05, h, w + .1, .08, 'rgba(0,0,0,.4)'); return h;
}
function maderas(d, sp, x, w, hg) {
  const h = Math.min(4.3, hg - .6), CC = ['#c9a36a', '#b98a52', '#d8b47a', '#a87a48']; d.g(x, 0, w, h, '#1c1812', '#3a3026');
  for (let k = 0; k < 16; k++) { const px = x + .2 + d.R() * (w - .7), ph = h * (.5 + d.R() * .4), lean = (d.R() - .5) * .5; d.poly([[px, 0], [px + .16, 0], [px + .16 + lean, ph], [px + lean, ph]], CC[(d.R() * 4) | 0]); }
  for (let r = 0; r < 5; r++) d.f(x + w * .55, r * .15, w * .4, .12, CC[r % 4]); d.sh(x, h, w, Math.min(.8, hg - h - .15), '#8d8a80'); d.lit(x, 0, w, h, 'rgba(255,220,160,.3)'); return h;
}
function aviso(d, av, x, y, w, h) {
  if (av.bg) { d.f(x - .03, y - .03, w + .06, h + .06, 'rgba(0,0,0,.35)'); d.f(x, y, w, h, av.bg); d.lit(x, y, w, h, 'rgba(255,255,255,.2)'); }
  if (av.sub) { d.t(av.t, x + w / 2, y + h * .63, h * .34, av.fg, { mw: w * .92, wt: '900', lit: av.fg }); d.t(av.sub, x + w / 2, y + h * .24, h * .19, av.fg, { mw: w * .92, lit: av.fg }); }
  else d.t(av.t, x + w / 2, y + h * .5, h * .5, av.fg, { mw: w * .9, wt: '900', lit: av.fg });
}
function casa(sp, lado, placa) {
  return (d, w, h) => {
    const { n, par, hg, hu } = pisos(sp, h), R = d.R, tr = sp.tr || 'rgba(0,0,0,.16)';
    mater(d, 0, -1.2, w, hg + 1.2, sp.mg || sp.m, sp.w); mater(d, 0, hg, w, h - hg, sp.m, sp.w2 || sp.w);
    if (sp.cen) d.f(0, h - par - .3, w, par + .3, sp.cen);
    if (sp.lis) sp.lis.forEach((c, k) => d.f(0, h - .5 - k * .28, w, .2, c));
    if (sp.zo) { const zh = sp.zh || .95; mater(d, 0, -1.2, w, zh + 1.2, sp.zm, sp.zo); d.f(0, zh, w, .035, 'rgba(0,0,0,.22)'); }
    d.g(0, -1.2, w, 1.8, 'rgba(50,42,34,0)', 'rgba(50,42,34,.32)');
    for (let f = 1; f < n; f++) { const z = hg + (f - 1) * hu; if (sp.fr) d.f(0, z - .16, w, .22, tr); else d.f(0, z - .05, w, .05, 'rgba(0,0,0,.16)'); }
    if (!sp.teja) { d.f(0, h - .2, w, .2, sp.fr ? tr : 'rgba(255,255,255,.16)'); d.f(0, h - .24, w, .04, 'rgba(0,0,0,.28)'); } else d.g(0, h - .55, w, .55, 'rgba(0,0,0,.42)', 'rgba(0,0,0,0)');
    for (let k = 0, m = Math.round(w / (sp.sucio ? .8 : 2.2)); k < m; k++) { const x = R() * w, l = .6 + R() * 1.8; d.g(x, h - l - .2, .1 + R() * .25, l, 'rgba(40,36,30,.22)', 'rgba(40,36,30,0)'); }
    if (sp.desc) { d.n(0, .3, w, h - .5, 1.6, ['rgba(150,140,125,.3)', 'rgba(120,110,98,.22)', 'rgba(255,255,255,.2)'], .12, .45); for (let k = 0; k < w * .7; k++) d.el(R() * w, .3 + R() * 1.2, .12 + R() * .3, .06 + R() * .14, 'rgba(140,128,112,.38)'); }
    if (sp.graf) { const gw = w * Math.min(1, sp.graf); d.graf(.2, .25, gw - .4, Math.min(2.2, hg - .7), Math.max(2, Math.round(gw / 2.2))); d.scr(0, .1, w, 1.3, Math.round(w / 2)); }
    /* planta baja */
    const gtok = lado ? Array(Math.max(1, Math.round(w / 5))).fill('v').join('.') : sp._g !== undefined ? sp._g : sp.g, H = huecos(gtok, w, NAT); let pu = null, tope = 0;
    for (const o of H) {
      let ht = 0;
      if (o.t === 'p') { ht = puerta(d, sp, o.x, o.w, hg); if (!pu) pu = o; } else if (o.t === 'P') ht = porton(d, sp, o.x, o.w, hg);
      else if (o.t === 'v' || o.t === 'V') { ventana(d, sp, o.x, 1, o.w, Math.min(1.3, hg - 1.6), R() < .35); ht = 2.3; }
      else if (o.t === 'c' || o.t === 'C') { ht = Math.min(o.t === 'C' ? 3.1 : 2.6, hg - .32); d.f(o.x - .07, 0, o.w + .14, ht + .2, 'rgba(0,0,0,.28)'); d.sh(o.x, 0, o.w, ht, sp.sh || '#8d8f92'); d.f(o.x, ht, o.w, .16, 'rgba(60,60,64,.9)'); }
      else if (o.t === 'a') ht = abierto(d, sp, o.x, o.w, hg); else if (o.t === 'm') ht = maderas(d, sp, o.x, o.w, hg);
      else if (o.t === 'r') { ht = Math.min(2.2, hg - .4); d.f(o.x - .05, 0, o.w + .1, ht + .05, 'rgba(0,0,0,.3)'); d.g(o.x, 0, o.w, ht, '#2a2c30', '#14161a'); d.bars(o.x, 0, o.w, ht, sp.rj || K.ne, .11); }
      else if (o.t === 't') { d.f(o.x - .06, .94, o.w + .12, 1.32, 'rgba(60,40,24,.8)'); d.f(o.x, 1, o.w, 1.2, sp.post || '#3f8f3a'); for (let q = o.x + .14; q < o.x + o.w; q += .14) d.f(q, 1, .014, 1.2, 'rgba(0,0,0,.3)'); d.f(o.x + o.w / 2 - .012, 1, .024, 1.2, 'rgba(0,0,0,.45)'); ht = 2.3; }
      if (sp.cal && (o.t === 'p' || o.t === 'v') && hg > 2.8) { const y = Math.min(hg - .7, 2.4); d.f(o.x, y, o.w, .5, '#f2f0e8'); for (let a = o.x + .1; a < o.x + o.w - .05; a += .2) for (let b = y + .08; b < y + .45; b += .19) d.el(a + .04, b + .05, .06, .06, '#2a2c30'); }
      tope = Math.max(tope, ht);
    }
    if (pu) { d.f(pu.x + pu.w + .12, 1.35, .24, .34, '#b9b7ae'); d.f(pu.x + pu.w + .15, 1.4, .18, .16, '#3a3c40'); if (sp.num) { d.f(pu.x + .1, 2.2, .5, .17, '#f0efe9'); d.t(sp.num, pu.x + .35, 2.285, .1, '#1a1a1a', { mw: .44 }); } }
    /* pisos altos */
    for (let f = 1; f < n; f++) { const zf = hg + (f - 1) * hu, U = huecos(lado ? Array(Math.max(1, Math.round(w / 4.5))).fill('v').join('.') : (f === n - 1 && sp.u2) || sp.u || 'v', w, NATU), hv = Math.min(1.25, hu - 1.3);
      if (sp.ante) mater(d, 0, zf + .06, w, .86, sp.antem || 'bal', sp.ante);
      for (const o of U) {
        if (o.t === 'v' || o.t === 'V') ventana(d, sp, o.x, zf + .95, o.w, hv, R() < .4);
        else if (o.t === 'J') { d.f(o.sx + .05, zf + .92, o.sw - .1, hv + .16, 'rgba(0,0,0,.25)'); d.gl(o.sx + .1, zf + 1, o.sw - .2, hv, { c0: '#8fa9a4', c1: '#33443f', m: .62, tr: [hv * .5], fr: sp.vf || '#d8d2bc', lit: R() < .5 ? 'rgba(255,224,170,.5)' : null }); }
        else { d.f(o.x - .07, zf, o.w + .14, 2.14, 'rgba(0,0,0,.22)'); d.gl(o.x, zf + .04, o.w, 2.04, { c0: sp.gl === 'az' ? '#6f9ec4' : '#5f7482', c1: '#1c252c', m: o.w / 2, fr: sp.vf || '#e6e3da', lit: R() < .45 ? 'rgba(255,214,150,.55)' : null }); }
      } }
    /* avisos, rótulos de letras sueltas y cables de fachada */
    if (sp.av && !lado) { const av = sp.av, aw = av.ch ? Math.min(1.7, w * .5) : Math.min(w - .5, av.sub ? 6.4 : 5.2), ah = av.ch ? .55 : av.sub ? .95 : .7, y = av.alto && n > 1 ? hg + .25 : n === 1 ? Math.min(h - ah - .3, Math.max(tope + .25, h - ah - .9)) : Math.max(tope + .1, hg - ah - .08); aviso(d, av, av.ch ? w * .32 - aw / 2 : (w - aw) / 2, y, aw, ah); }
    if (sp.rot && !lado) d.t(sp.rot, w / 2, hg + .32, .24, 'rgba(90,86,80,.9)', { mw: w * .8, wt: '900' });
    if (!lado) for (let k = 0, m = 1 + ((R() * 2) | 0); k < m; k++) d.f(0, Math.min(h - .5, hg + .18 + k * .13 + R() * .1), w, .028, 'rgba(18,18,22,.8)');
    if (sp.conc) for (let x = 0; x < w; x += .22) d.el(x + .11, h - .06, .11, .1, 'rgba(70,70,74,.55)');
    if (placa && h > 3.2) { const px = placa.d ? w - .9 : .22, py = Math.min(h - .5, 2.62); d.f(px - .025, py - .025, .7, .33, '#f4f4f0'); d.f(px, py, .65, .28, '#1c7a3e'); d.t(placa.t, px + .325, py + .14, .12, '#ffffff', { mw: .56 }); }
  };
}
export { pisos, huecos, mater, puerta, porton, ventana, abierto, maderas, aviso, casa, NAT, NATU };

/* ───────── texturas ───────── */
const repetida = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const texPiso = () => una('piso', () => {   /* cuatro andenes en un lienzo: concreto, baldosa salmón, ajedrez crema y rojo, granito veteado; cada cuadrante son 1,2 m */
  return tex(512, 512, (c, w) => { const R = rnd(81), q = w / 2;
    const cel = (ox, oy, n, col) => { const s = q / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { c.fillStyle = col(i, j); c.fillRect(ox + i * s, oy + j * s, s, s); } c.fillStyle = 'rgba(40,34,30,.5)'; for (let k = 0; k <= n; k++) { c.fillRect(ox + k * s - 1, oy, 2, q); c.fillRect(ox, oy + k * s - 1, q, 2); } };
    cel(0, 0, 2, () => ['#b6b3aa', '#aeaba2', '#bbb8af', '#b1aea6'][(R() * 4) | 0]); cel(q, 0, 4, () => ['#d99a84', '#d4937c', '#de a28c'.replace(' ', ''), '#cf8e78'][(R() * 4) | 0]);
    cel(0, q, 4, (i, j) => ((i + j) & 1 ? '#b8523e' : '#e6dcc0')); cel(q, q, 3, () => ['#c9c5bb', '#c2beb4', '#d0ccc2'][(R() * 3) | 0]);
    for (let k = 0; k < 9000; k++) { c.fillStyle = k % 3 ? 'rgba(60,56,50,.1)' : 'rgba(255,255,255,.1)'; c.fillRect(R() * w, R() * w, 1 + R() * 2, 1 + R() * 2); }
    for (let k = 0; k < 1500; k++) { c.fillStyle = k % 2 ? 'rgba(40,40,44,.3)' : 'rgba(250,250,250,.3)'; c.fillRect(q + R() * q, q + R() * q, 1 + R() * 3, 1 + R() * 1.5); }
    for (let k = 0; k < 14; k++) { const x = R() * w, y = R() * w, r = 16 + R() * 40, g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, 'rgba(50,46,40,.16)'); g.addColorStop(1, 'rgba(50,46,40,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } });
});
const texCalzada = () => una('calzada', () => {   /* una losa de 4 × 3,5 m: concreto viejo y gris, juntas, fisuras, parches y manchas de aceite */
  return repetida(tex(256, 256, (c, w) => { const R = rnd(53); c.fillStyle = '#8a8984'; c.fillRect(0, 0, w, w);
    for (let k = 0; k < 6200; k++) { c.fillStyle = k % 3 ? 'rgba(40,40,42,.08)' : 'rgba(225,223,215,.08)'; const s = 1 + R() * 3; c.fillRect(R() * w, R() * w, s * 1.6, s * .8); }
    for (let k = 0; k < 9; k++) { const x = R() * w, y = R() * w, r = 12 + R() * 30, g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, k % 3 ? 'rgba(30,30,34,.16)' : 'rgba(215,212,200,.12)'); g.addColorStop(1, 'rgba(30,30,34,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    for (const x of [62, 192]) { const g = c.createLinearGradient(x - 26, 0, x + 26, 0); g.addColorStop(0, 'rgba(40,40,42,0)'); g.addColorStop(.5, 'rgba(40,40,42,.1)'); g.addColorStop(1, 'rgba(40,40,42,0)'); c.fillStyle = g; c.fillRect(x - 26, 0, 52, w); }
    c.strokeStyle = 'rgba(34,34,36,.4)'; c.lineWidth = 1; c.beginPath(); let x = 150, y = 40; c.moveTo(x, y); while (y < 200) { x += (R() - .5) * 30; y += 8 + R() * 16; c.lineTo(x, y); } c.stroke();
    c.fillStyle = 'rgba(40,40,42,.5)'; c.fillRect(0, 0, w, 1.6); c.fillRect(0, 0, 1.6, w); c.fillRect(128, 0, 1.2, w); }));
});
/* asfalto gastado, sin juntas de losa (cfg.piso: 'asfalto') */
const texAsfalto = () => una('asfalto', () => repetida(tex(256, 256, (c, w) => { const R = rnd(91); c.fillStyle = '#5c5d5f'; c.fillRect(0, 0, w, w);
  for (let k = 0; k < 9000; k++) { c.fillStyle = k % 2 ? 'rgba(20,20,24,.16)' : 'rgba(190,190,188,.12)'; const s = .8 + R() * 1.6; c.fillRect(R() * w, R() * w, s, s); }
  for (let k = 0; k < 7; k++) { const x = 40 + R() * (w - 80), y = 40 + R() * (w - 80), r = 14 + R() * 24, g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(24,24,28,.2)'); g.addColorStop(1, 'rgba(24,24,28,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  c.strokeStyle = 'rgba(24,24,28,.45)'; c.lineWidth = 1; for (const x0 of [70, 190]) { c.beginPath(); let x = x0, y = 30; c.moveTo(x, y); while (y < 220) { x += (R() - .5) * 18; y += 8 + R() * 14; c.lineTo(x, y); } c.stroke(); } })));
/* 4 × 3,5 m de adoquín gris en espina de pez, como el de las carreras 7.ª y 8.ª en el Centro (cfg.piso: 'adoquin') */
const texAdoquin = () => una('adoquin', () => repetida(tex(512, 448, (c, w, h) => { h = h || 448; const R = rnd(67), a = 25.6, b = 12.8; c.fillStyle = '#5f5d58'; c.fillRect(0, 0, w, h);
  for (let j = 0; j < h / b; j++) for (let i = 0; i < w / a; i++) { const v = 128 + R() * 34 | 0, vert = (((i * a / 51.2) | 0) + ((j * b / 51.2) | 0)) & 1; c.fillStyle = `rgb(${v},${v - 3},${v - 10})`; const x = i * a, y = j * b; if (vert) { const X = ((x / 25.6) | 0) * 25.6, Y = ((y / 25.6) | 0) * 25.6, k = ((y - Y) / 12.8) | 0; c.fillRect(X + k * 12.8 + .7, Y + .7, 11.4, 24.2); } else c.fillRect(x + .7, y + .7, a - 1.4, b - 1.4); }
  for (let k = 0; k < 7000; k++) { c.fillStyle = k % 3 ? 'rgba(40,38,34,.1)' : 'rgba(235,230,218,.1)'; c.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 1.5); }
  for (let k = 0; k < 8; k++) { const x = R() * w, y = R() * h, r = 20 + R() * 50, g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(34,32,30,.2)'); g.addColorStop(1, 'rgba(34,32,30,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } })));
export const CAL = { cra: [0, 0, 768, 160], cl4: [0, 176, 768, 336], reja: [784, 0, 912, 256], tapa: [784, 272, 912, 400], raya: [928, 0, 1008, 256], flecha: [0, 352, 320, 512], peaton: [336, 352, 496, 512], sentido: [516, 356, 764, 444] };
function texCalcos(cra, cl) {   /* lo pintado y lo empotrado en la calzada, con transparencia */
  const t = tex(1024, 512, c => { const R = rnd(29), letra = (s, x, y) => { c.font = '900 150px Arial, Helvetica, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = 'rgba(238,236,226,.92)'; c.fillText(s, x, y + 6); };
    c.clearRect(0, 0, 1024, 512); letra(cra, 384, 80); if (cl) letra(cl, 384, 256);
    c.fillStyle = 'rgba(238,236,226,.9)'; c.fillRect(934, 4, 68, 248); c.beginPath(); c.moveTo(10, 432); c.lineTo(110, 366); c.lineTo(110, 408); c.lineTo(310, 408); c.lineTo(310, 456); c.lineTo(110, 456); c.lineTo(110, 498); c.closePath(); c.fill();
    c.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 5200; k++) { c.fillStyle = 'rgba(0,0,0,' + (.25 + R() * .6).toFixed(2) + ')'; const s = 1 + R() * 5; c.fillRect(R() * 1024, R() * 512, s * 1.8, s * .7); } c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#2a2a2c'; c.fillRect(784, 0, 128, 256); c.fillStyle = '#0e0e10'; for (let y = 14; y < 244; y += 22) c.fillRect(796, y, 104, 12); c.strokeStyle = '#4a4a4c'; c.lineWidth = 6; c.strokeRect(787, 3, 122, 250);
    c.fillStyle = '#6f6d68'; c.beginPath(); c.arc(848, 336, 62, 0, 6.2832); c.fill(); c.fillStyle = '#4c4b48'; c.beginPath(); c.arc(848, 336, 52, 0, 6.2832); c.fill(); c.strokeStyle = '#6a6964'; c.lineWidth = 3; for (let k = -40; k <= 40; k += 16) { c.beginPath(); c.moveTo(848 + k, 296); c.lineTo(848 + k, 376); c.stroke(); c.beginPath(); c.moveTo(808, 336 + k); c.lineTo(888, 336 + k); c.stroke(); }
    /* señal de peatones (rombo amarillo) y de sentido único */
    c.save(); c.translate(416, 432); c.rotate(Math.PI / 4); c.fillStyle = '#f2c21a'; c.fillRect(-54, -54, 108, 108); c.strokeStyle = '#1a1a1a'; c.lineWidth = 5; c.strokeRect(-47, -47, 94, 94); c.restore();
    c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(417, 402, 9, 0, 6.2832); c.fill(); c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#1a1a1a'; c.beginPath(); c.moveTo(416, 416); c.lineTo(414, 442); c.lineTo(402, 468); c.moveTo(414, 442); c.lineTo(430, 466); c.moveTo(400, 434); c.lineTo(416, 422); c.lineTo(432, 436); c.stroke();
    c.fillStyle = '#f4f4f0'; c.fillRect(518, 358, 244, 84); c.fillStyle = '#141414'; c.fillRect(524, 364, 232, 72); c.fillStyle = '#f4f4f0'; c.beginPath(); c.moveTo(744, 400); c.lineTo(700, 374); c.lineTo(700, 390); c.lineTo(538, 390); c.lineTo(538, 410); c.lineTo(700, 410); c.lineTo(700, 426); c.closePath(); c.fill(); });
  return t;
}
const texMalla = () => una('malla', () => repetida(tex(64, 64, c => { c.clearRect(0, 0, 64, 64); c.strokeStyle = 'rgba(150,152,150,.95)'; c.lineWidth = 2.2; for (let k = -64; k <= 128; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 64, 64); c.stroke(); c.beginPath(); c.moveTo(k + 64, 0); c.lineTo(k, 64); c.stroke(); } })));

/* ───────── piezas ───────── */
function caja(B, F, u0, u1, o0, o1, z0, z1, col) {
  const p = (u, o, z) => enF(F, u, o, z);
  B.quad(p(u0, o1, z0), p(u1, o1, z0), p(u1, o1, z1), p(u0, o1, z1), null, col); B.quad(p(u1, o0, z0), p(u0, o0, z0), p(u0, o0, z1), p(u1, o0, z1), null, col);
  B.quad(p(u0, o0, z1), p(u0, o1, z1), p(u1, o1, z1), p(u1, o0, z1), null, col); B.quad(p(u0, o0, z0), p(u1, o0, z0), p(u1, o1, z0), p(u0, o1, z0), null, col);
  B.quad(p(u0, o0, z0), p(u0, o1, z0), p(u0, o1, z1), p(u0, o0, z1), null, col); B.quad(p(u1, o1, z0), p(u1, o0, z0), p(u1, o0, z1), p(u1, o1, z1), null, col);
}
/* barra de sección cuadrada entre dos puntos del mapa */
function barra(B, a, b, r, col) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = l > .01 ? -dy / l * r : r, uy = l > .01 ? dx / l * r : 0, tx = l > .01 ? dx / l * r : 0, ty = l > .01 ? dy / l * r : r;
  const C = (p, i) => [p[0] + (i === 0 || i === 3 ? -1 : 1) * ux + (i < 2 ? -1 : 1) * tx, p[1] + (i === 0 || i === 3 ? -1 : 1) * uy + (i < 2 ? -1 : 1) * ty, p[2]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.quad(C(a, i), C(a, j), C(b, j), C(b, i), null, col); } }
/* tubo de n caras, de radio r0 abajo y r1 arriba */
function tubo(B, x, y, z0, z1, r0, r1, col, n) { n = n || 7; for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), sh = .8 + .2 * Math.cos(a0 - .9), c = [col[0] * sh, col[1] * sh, col[2] * sh];
  B.quad([x + c0 * r0, y + s0 * r0, z0], [x + c1 * r0, y + s1 * r0, z0], [x + c1 * r1, y + s1 * r1, z1], [x + c0 * r1, y + s0 * r1, z1], null, c); B.tri([x, y, z1], [x + c0 * r1, y + s0 * r1, z1], [x + c1 * r1, y + s1 * r1, z1], null, col); } }
/* disco de canto (una rueda, una antena): eje a lo ancho, centro en (u, zc) */
function disco(B, F, u, o0, o1, zc, r, col, n) { n = n || 10; const P = (a, o) => enF(F, u + Math.cos(a) * r, o, zc + Math.sin(a) * r);
  for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832; B.quad(P(a0, o0), P(a1, o0), P(a1, o1), P(a0, o1), null, col); B.tri(enF(F, u, o0, zc), P(a1, o0), P(a0, o0), null, col); B.tri(enF(F, u, o1, zc), P(a0, o1), P(a1, o1), null, col); } }
/* moto parqueada: F en su centro, u hacia delante */
function moto(B, F, z, col) { const ne = [.05, .05, .06], c = rgb(col), cr = [.6, .61, .63];
  for (const u of [-.64, .66]) { disco(B, F, u, -.055, .055, z + .3, .3, ne, 10); disco(B, F, u, -.065, .065, z + .3, .13, cr, 6); }
  caja(B, F, -.3, .3, -.11, .11, z + .28, z + .58, [.22, .22, .24]); caja(B, F, -.08, .42, -.13, .13, z + .6, z + .86, c); caja(B, F, -.72, -.08, -.12, .12, z + .7, z + .82, ne); caja(B, F, -.95, -.62, -.08, .08, z + .7, z + .9, c);
  caja(B, F, -.95, -.6, -.07, .07, z + .54, z + .6, ne); caja(B, F, -.85, -.2, .12, .19, z + .3, z + .38, cr); barra(B, enF(F, .66, 0, z + .3), enF(F, .43, 0, z + 1.03), .03, cr);
  caja(B, F, .4, .46, -.32, .32, z + 1, z + 1.05, ne); caja(B, F, .5, .58, -.08, .08, z + .82, z + .98, [.92, .92, .86]); }
/* toldos, aleros de teja y balcones de una casa (o de una parte de ella): F es el muro, u0 su arranque, w su ancho, zb el andén */
function relieve(B, F, u0, w, zb, h, sp, gtok) {
  const { n, hg, hu } = pisos(sp, h), H = huecos(gtok, w, NAT), col = c => rgb(c);
  for (const o of H) if (o.t === 'p') caja(B, F, u0 + o.x - .12, u0 + o.x + o.w + .12, .1, .46, zb - .6, zb + .13, [.6, .59, .56]);
  if (sp.aw || sp.awp || sp.awu) { const c = col(sp.aw || sp.awp || sp.awu), corrido = /[ca]/.test(gtok || '') && sp.aw, T = corrido ? [[.15, w - .15, Math.min(2.9, hg - .1)]] : H.filter(o => (sp.awp ? o.t === 'P' : sp.awu ? o === H[H.length - 1] : 'vVpt'.includes(o.t))).map(o => [o.x - .2, o.x + o.w + .2, o.t === 'v' || o.t === 'V' || o.t === 't' ? 2.62 : Math.min(2.75, hg - .12)]);
    for (const [a, b, z] of T) { const p = (u, o, zz) => enF(F, u0 + u, o, zb + zz), dp = corrido ? 1.15 : .7; B.quad(p(a, .1, z), p(a, dp, z - .34), p(b, dp, z - .34), p(b, .1, z), null, c); B.quad(p(a, dp, z - .34), p(a, dp, z - .5), p(b, dp, z - .5), p(b, dp, z - .34), null, [c[0] * .8, c[1] * .8, c[2] * .8]); } }
  if (sp.teja) { const dp = sp.teja > 1 ? 1 : .72, zt = zb + h; for (let a = 0; a < w; a += .5) { const b = Math.min(w, a + .5), k = .82 + hash2(a * 3.1 + u0, w) * .3, c = [.62 * k, .3 * k, .2 * k], p = (u, o, zz) => enF(F, u0 + u, o, zz); B.quad(p(a, -.1, zt + .16), p(a, dp, zt - .2), p(b, dp, zt - .2), p(b, -.1, zt + .16), null, c); }
    const p = (u, o, zz) => enF(F, u0 + u, o, zz); B.quad(p(0, .05, zt - .02), p(w, .05, zt - .02), p(w, dp, zt - .26), p(0, dp, zt - .26), null, [.2, .14, .1]); B.quad(p(0, dp, zt - .2), p(0, dp, zt - .28), p(w, dp, zt - .28), p(w, dp, zt - .2), null, [.45, .22, .15]); }
  for (let f = 1; f < n; f++) { const zf = zb + hg + (f - 1) * hu, tok = (f === n - 1 && sp.u2) || sp.u || 'v', U = huecos(tok, w, NATU), cor = tok.includes('B'), T = cor ? [[.15, w - .15]] : U.filter(o => o.t === 'b').map(o => [o.sx + .08, o.sx + o.sw - .08]);
    for (const [a, b] of T) { const cs = [.78, .76, .72]; caja(B, F, u0 + a, u0 + b, .08, .88, zf - .13, zf, cs);
      if (sp.bal === 'par') { const c = col(sp.balc || sp.w); caja(B, F, u0 + a, u0 + b, .8, .88, zf, zf + .9, c); caja(B, F, u0 + a, u0 + a + .08, .08, .8, zf, zf + .9, c); caja(B, F, u0 + b - .08, u0 + b, .08, .8, zf, zf + .9, c); }
      else { const c = sp.bal === 'bal' ? [.9, .88, .82] : sp.bal === 'mad' ? [.3, .2, .13] : col(sp.rj || K.ne), g = sp.bal === 'bal' ? .07 : .025, st2 = sp.bal === 'bal' ? .22 : .16; caja(B, F, u0 + a, u0 + b, .82, .88, zf + .9, zf + .96, c); caja(B, F, u0 + a, u0 + b, .83, .87, zf + .06, zf + .1, c);
        for (let u = a + .04; u < b; u += st2) caja(B, F, u0 + u, u0 + u + g, .85 - g / 2, .85 + g / 2, zf + .1, zf + .9, c); for (const u of [a, b - .04]) { caja(B, F, u0 + u, u0 + u + .04, .08, .88, zf + .9, zf + .96, c); caja(B, F, u0 + u, u0 + u + .04, .44, .48, zf, zf + .9, c); } }
      if (sp.mat) for (let u = a + .3; u < b - .2; u += .55) caja(B, F, u0 + u, u0 + u + .3, .5, .78, zf + .9, zf + 1.25, [.2, .42 + hash2(u, zf) * .2, .16]); } }
  if (!sp.teja && w > 3.5 && hash2(u0 * 1.7 + w, zb) < .3) { const u = u0 + w * (.25 + hash2(zb, w) * .5), z = zb + h; caja(B, F, u - .03, u + .03, -.5, -.44, z - .1, z + .55, [.5, .5, .52]); antena(B, F, u, -.47, z + .72); }
  if (sp.perg) { const z = zb + h; for (let u = .3; u < w; u += .8) caja(B, F, u0 + u, u0 + u + .08, -2.2, .2, z + 2.1, z + 2.2, [.36, .24, .16]); for (const u of [.3, w - .4]) caja(B, F, u0 + u, u0 + u + .1, -.1, 0, z, z + 2.1, [.36, .24, .16]); }
}
/* antena parabólica: un plato inclinado que mira al cielo del norte */
function antena(B, F, u, o, z) { const n = 9, r = .36, P = a => enF(F, u + Math.cos(a) * r, o + Math.sin(a) * r * .55, z + Math.sin(a) * r * .8), c0 = enF(F, u, o + .1, z - .06);
  for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832; B.tri(c0, P(a0), P(a1), null, k % 2 ? [.82, .83, .84] : [.74, .75, .77]); } barra(B, c0, enF(F, u, o + .34, z + .12), .012, [.4, .4, .42]); }
/* camión de estacas con su carpa negra: F en el centro del costado derecho, mirando hacia +u */
function camion(B, F, col) {
  const c = rgb(col), ne = [.06, .06, .07], ma = [.42, .3, .2]; caja(B, F, -3.4, 3.2, .25, 1.95, .55, .75, [.12, .12, .13]);
  caja(B, F, 1.5, 3.3, .1, 2.1, .75, 2.5, c); caja(B, F, 3.1, 3.32, .25, 1.95, 1.55, 2.3, [.1, .14, .18]); caja(B, F, 3.3, 3.42, .15, 2.05, .6, 1.05, [.7, .7, .72]);
  caja(B, F, -3.5, 1.35, .05, 2.15, .75, .9, ma); for (let u = -3.5; u < 1.3; u += .6) { caja(B, F, u, u + .08, .03, .09, .9, 2.1, ma); caja(B, F, u, u + .08, 2.11, 2.17, .9, 2.1, ma); } for (const z of [1.2, 1.6, 2]) { caja(B, F, -3.5, 1.35, .04, .08, z, z + .16, ma); caja(B, F, -3.5, 1.35, 2.12, 2.16, z, z + .16, ma); }
  caja(B, F, -3.45, 1.3, .1, 2.1, 2.1, 3.05, ne); caja(B, F, -3.3, 1.15, .4, 1.8, 3.05, 3.3, ne);
  for (const u of [-2.4, -1.5, 2.3]) for (const o of [.1, 1.75]) caja(B, F, u - .42, u + .42, o, o + .35, 0, .84, [.05, .05, .055]);
}
export { caja, barra, tubo, disco, moto, relieve, antena, camion };

/* una pieza modelada en su propio marco (u hacia delante, o hacia su derecha, z desde el suelo) que se suelta sobre la calle en el marco F */
export function suelta(BL, F, z, haz) {
  const B2 = new Buf(); haz(B2); const base = BL.u.length / 2;
  for (let k = 0; k < B2.p.length; k += 3) { const u = B2.p[k], zz = B2.p[k + 1], o = B2.p[k + 2]; BL.p.push(F.a[0] + F.tx * u - F.nx * o, z + zz, -(F.a[1] + F.ty * u - F.ny * o)); }
  for (const v of B2.u) BL.u.push(v); for (const v of B2.c) BL.c.push(v); for (const v of B2.i) BL.i.push(v + base);
}
/* el marco propio de esas piezas */
export const PROPIO = { a: [0, 0], tx: 1, ty: 0, nx: 0, ny: -1 };

/* ───────── una calle ─────────
   cfg: id (nombre del grupo) · rotulo («Cra. 8»: placas y letrero del piso) · calles (el nombre de cada bocacalle, de s menor a mayor) ·
   eje() → { AX: [[x, y]…], P: [las vías del mapa que la forman] } · largo (para comprobar que es ella) · HW (media calzada) · S0 y S1 (el tramo
   rehecho) · cruces (s de las bocacalles) · cierra (la calle acaba en una T pasada la última) · pasa (sigue más allá del tramo: la última
   bocacalle también dobla hacia fuera) · tabla y esp (las casas) · comercio(s) · semilla · sentido (+1: se circula hacia s creciente) ·
   anden (ancho máximo del andén, 3,3 m si no se dice) · escalones (los edificios de frente partido llevan fachada en cada tramo) · postes (+1 costado norte, −1 sur, 0 sin postes), posteCol, hilos, sinPoste(s) y corte [s que
   ningún cable cruza] · farola (+1: las farolas del juego van al costado derecho según crece s) y hwFarola · dens(cuadra, costado), libre(s, costado),
   taxi(cuadra), camion(cuadra), motos [por cuadra] · caja (dónde buscar las bocacalles) · y los ganchos antes(ctx), prep(ctx), calcos(ctx),
   carros(ctx, lista) y piezas(ctx) para lo que solo tiene esa calle · salta(lote) (los edificios que son de otra calle), tapa (cuánto más atrás
   ha de quedar un muro para que otro lo tape, 2,5 m), sinEsquina [bocacalles sin remate de andén: las pavimenta otro módulo],
   sale (cuánto se despega la fachada de su muro, 0,12 m) · baldosa (la del andén donde la casa no diga otra) y tinteBaldosa (el color que la multiplica) ·
   paramento [[costado, s0, s1, desvío]…] (hasta dónde va el andén donde el mapa no trae edificios), tono (claridad
   de la calzada: .5, asfalto) y lienzo [ancho, alto] del lienzo de fachadas. */
export function calle(cfg) {
  const C = { id: cfg.id, ready: false, listo: false, group: null, lotes: [], L: 0, cruces: cfg.cruces.slice(), n: 0, tri: 0, carros: 0, postes: 0, motos: 0, esquinas: 0 };
  const HW = cfg.HW, BOCA = cfg.BOCA || 3.15, S0 = cfg.S0, S1 = cfg.S1, AND = cfg.anden || 3.3, FM = HW + AND + .1, SEM = cfg.semilla || 0, SENT = cfg.sentido || 1, LZ = cfg.lienzo || [4096, 2048], LP = cfg.postes === undefined ? 1 : cfg.postes, TABLA = cfg.tabla || [], ESP = cfg.esp || {}, SALE = cfg.sale || .12, BALD = cfg.baldosa || 0;
  let AX = null, AD = null, BB = null, VIAS = null;

  /* el eje: s crece a lo largo; o > 0 es el costado izquierdo según se avanza (el norte, en las carreras que van hacia el oriente) */
  function eje() {
    const e = cfg.eje(); if (!e) return false; AX = e.AX; VIAS = e.P;
    AD = [0]; for (let k = 1; k < AX.length; k++) AD.push(AD[k - 1] + Math.hypot(AX[k][0] - AX[k - 1][0], AX[k][1] - AX[k - 1][1]));
    C.L = AD[AD.length - 1]; if (cfg.largo && Math.abs(C.L - cfg.largo) > 25) return false;
    BB = [1e9, 1e9, -1e9, -1e9]; for (let s = S0; s < S1 + 2; s += 2) { const p = at(Math.min(s, S1)); BB[0] = Math.min(BB[0], p[0]); BB[1] = Math.min(BB[1], p[1]); BB[2] = Math.max(BB[2], p[0]); BB[3] = Math.max(BB[3], p[1]); }
    return true;
  }
  function st(x, y) {
    let bd = 1e18, bs = 0, bo = 0; const n = AX.length;
    for (let k = 1; k < n; k++) { const a = AX[k - 1], b = AX[k], sx = b[0] - a[0], sy = b[1] - a[1], l2 = sx * sx + sy * sy || 1, u = ((x - a[0]) * sx + (y - a[1]) * sy) / l2, t = k === 1 ? Math.min(1, u) : k === n - 1 ? Math.max(0, u) : clamp(u, 0, 1), dx = x - a[0] - sx * t, dy = y - a[1] - sy * t, d = dx * dx + dy * dy;
      if (d < bd) { const l = Math.sqrt(l2); bd = d; bs = AD[k - 1] + l * t; bo = (sx * dy - sy * dx) / l; } }
    return [bs, bo];
  }
  function at(s) { const n = AX.length; let k = 1; while (k < n - 1 && AD[k] < s) k++; const a = AX[k - 1], b = AX[k], l = AD[k] - AD[k - 1] || 1, t = (s - AD[k - 1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  const pt = (s, o) => { const q = at(s); return [q[0] - q[3] * o, q[1] + q[2] * o]; };
  const p3 = (s, o, dz) => { const p = pt(s, o); return [p[0], p[1], gt(p[0], p[1]) + dz]; };
  const en = (x, y, m) => x > BB[0] - m && x < BB[2] + m && y > BB[1] - m && y < BB[3] + m;
  const dentro = (x, y) => { if (!en(x, y, 16)) return false; const q = st(x, y); return q[0] > S0 - 1.5 && q[0] < S1 + 1.5 && Math.abs(q[1]) < FM; };
  /* ¿pisa el tramo la calle rehecha? (los andenes de siempre se cortan por tramos enteros, de hasta 10 m) */
  const enTramo = (x0, y0, x1, y1) => { if (Math.min(x0, x1) > BB[2] + 16 || Math.max(x0, x1) < BB[0] - 16 || Math.min(y0, y1) > BB[3] + 16 || Math.max(y0, y1) < BB[1] - 16) return false; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) if (dentro(lerp(x0, x1, i / n), lerp(y0, y1, i / n))) return true; return false; };
  /* marco de una pieza suelta sobre la calle: u a lo largo (hacia s creciente), o hacia la izquierda */
  const marcoEje = (s, o) => { const q = at(s); return { a: [q[0] - q[3] * o, q[1] + q[2] * o], tx: q[2], ty: q[3], nx: -q[3], ny: q[2] }; };

  /* los lotes: el muro de cada edificio que mira a la calle */
  function lotes() {
    const L = [], sA = cfg.lot0 === undefined ? S0 + 1.4 : cfg.lot0, sB = cfg.lot1 === undefined ? S1 - 5.8 : cfg.lot1;
    for (let b = 0; b < W.nb; b++) { const cx = W.bCx[b], cy = W.bCy[b]; if (!en(cx, cy, HW + (cfg.hondo || 30) + 10) || W.bHide[b]) continue;
      const c = st(cx, cy); if (c[0] < sA || c[0] > sB || Math.abs(c[1]) > HW + (cfg.hondo || 30)) continue;
      const P = ringOf(b).P, n = P.length, E = []; let best = null;
      for (let k = 0; k < n; k++) { const p = P[k], q = P[(k + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < 1.5) continue; const a = st(p[0], p[1]), e = st(q[0], q[1]); if (Math.abs(a[0] - e[0]) / len < .8 || a[1] * e[1] <= 0) continue;
        const off = (Math.abs(a[1]) + Math.abs(e[1])) / 2, m = { b, k, s0: Math.min(a[0], e[0]), s1: Math.max(a[0], e[0]), off, sd: a[1] > 0 ? 1 : -1 }; E.push(m); if (!best || off < best.off) best = m; }
      if (!best || best.off > HW + 10 || (cfg.salta && cfg.salta(best))) continue; L.push(best);
      /* frente en escalón: los demás muros del edificio que dan a la calle sin taparse unos a otros */
      if (cfg.escalones) { const ya = [best]; E.sort((p, q) => p.off - q.off); for (const m of E) if (m !== best && m.sd === best.sd && m.s1 - m.s0 >= 2.4 && m.off <= best.off + 2.6 && !ya.some(y => Math.min(m.s1, y.s1) - Math.max(m.s0, y.s0) > 1)) { m.esc = 1; ya.push(m); L.push(m); } } }
    for (const l of L) { let cov = 0; for (const m of L) if (m !== l && m.sd === l.sd && (l.esc ? m.b !== l.b && m.off < l.off - 1 : m.off < l.off - (cfg.tapa || 2.5))) cov += Math.max(0, Math.min(l.s1, m.s1) - Math.max(l.s0, m.s0)); l.front = cov <= (l.esc ? .5 : .6) * (l.s1 - l.s0); }
    return L.filter(l => l.front).sort((p, q) => q.sd - p.sd || p.s0 - q.s0);
  }
  /* lo que no se vio en las fotos: un surtido del barrio, sembrado por lote; cfg.comercio dice dónde hay más locales */
  function generar(l, i) {
    const R = rnd(7000 + SEM + i * 131 + Math.round(l.s0 * 7)), w = l.s1 - l.s0, hm = W.bH[l.b], n = hm < 4.9 ? 1 : hm < 8.6 ? 2 : hm < 11.6 ? 3 : 4, pc = cfg.comercio ? cfg.comercio(l.s0) : 0, com = pc > 0 && R() < pc;
    const PW = [K.bl, K.bl, K.hu, K.cr, K.cr, K.be, K.du, K.sa, K.ro, K.oc, K.am, K.va, K.ag, K.gc, K.ce, K.vl, K.na, K.gr], lad = R() < .12, wc = lad ? K.la : PW[(R() * PW.length) | 0], q = R();
    const sp = { n, w: wc, m: lad ? 'lad' : undefined, zo: lad ? undefined : q < .25 ? K.la : q < .8 ? 'rgba(0,0,0,.2)' : K.gr, zm: q < .25 ? 'lad' : undefined, dc: [K.ne, K.ca, K.bl, K.go, '#7a2a24', '#2f5d4a'][(R() * 6) | 0], rj: R() < .6 ? K.ne : K.bl, ds: R() < .3 ? 'mad' : undefined, gen: 1 };
    sp.pc = R() < .5 ? sp.dc : [K.gr, K.bl, K.ca, '#8a5a3a'][(R() * 4) | 0]; sp.sh = ['#8d8f92', '#c9c9c9', '#3a3c40', '#6a7a8a', '#9a6a4a'][(R() * 5) | 0];
    sp.g = com ? (w > 6.5 ? 'cpc' : w > 4 ? 'cp' : 'c') : w > 8 ? 'PvpV' : w > 6 ? 'Pvp' : w > 4.2 ? (R() < .5 ? 'pv' : 'Pp') : w > 3 ? 'pv' : 'p';
    sp.u = w > 7 ? (R() < .5 ? 'vbv' : 'VV') : w > 4.5 ? (R() < .45 ? 'bv' : 'vv') : R() < .3 ? 'b' : 'v'; sp.bal = ['rej', 'rej', 'par', 'bal'][(R() * 4) | 0]; sp.balc = sp.w;
    if (n === 1 && R() < .3) sp.teja = 1; if (com && R() < .5) sp.aw = ['#c83a30', '#2f6fb8', '#2f9a5a', '#d8a52c'][(R() * 4) | 0]; if (R() < .18) sp.and = 1 + ((R() * 3) | 0); if (R() < .3) { sp.tr = ['#f0efe9', K.go, K.ca, K.ar, K.rj][(R() * 5) | 0]; sp.fr = 1; }
    return sp;
  }
  function espec(l, i) { const c = (l.s0 + l.s1) / 2; for (const t of TABLA) if (t[0] === l.sd && c >= t[1] && c < t[2]) return t[3]; return generar(l, i); }
  const ctx = { C, cfg, W, HW, AND, BOCA, BORD, ZC, ZA, S0, S1, FM, st, at, pt, p3, gt, en, dentro, enTramo, marcoEje };

  /* ───────── antes de levantar la ciudad ───────── */
  function prep() {
    if (!W.roads || !W.nb || !eje()) return;
    W.bPlain = W.bPlain || new Map();
    /* las bocacalles de verdad (el mapa las suele traer sin nudo: cruzan sin tocarse) y los ganchos: en el tramo no van el andén, los carros ni los postes de siempre */
    const otros = new Set(), cj = cfg.caja || [BB[0] - 130, BB[1] - 130, BB[2] + 130, BB[3] + 130];
    W.roads.forEach(r => { if (r.cls > 2 || VIAS.includes(r.P) || otros.has(r.P)) return; const Q = r.P; for (let k = r.a; k < r.b; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (x < cj[0] || x > cj[2] || y < cj[1] || y > cj[3]) continue; const a = st(x, y), b = st(Q[k * 2 + 2], Q[k * 2 + 3]); if (a[0] > S0 - 4 && a[0] < S1 + 4 && (Math.abs(a[1]) < HW + 5 || a[1] * b[1] < 0)) { otros.add(Q); if (a[1] * b[1] < 0 && Math.abs(a[0] - b[0]) < 6) { const sc = (a[0] + b[0]) / 2; C.cruces.forEach((c, i) => { if (Math.abs(c - sc) < 6) C.cruces[i] = sc; }); } break; } } });
    const gancho = (Q, k) => { const prev = Q[k]; Q[k] = (x, y) => (prev && prev(x, y)) || dentro(x, y); };
    const tramo = Q => { const prev = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => (prev && prev(a, b, c, d)) || enTramo(a, b, c, d); };
    for (const P of VIAS) { gancho(P, 'sinAnden'); gancho(P, 'sinPoste'); tramo(P); if (cfg.farola) { const n = P.length; P.ladoFarola = cfg.farola * (st(P[n - 2], P[n - 1])[0] >= st(P[0], P[1])[0] ? 1 : -1); } if (cfg.hwFarola) P.hwFarola = cfg.hwFarola; }
    for (const Q of otros) { gancho(Q, 'sinAnden'); gancho(Q, 'sinPoste'); gancho(Q, 'sinFarola'); tramo(Q); } C.otros = otros;
    if (W.junc) for (const J of W.junc) if (dentro(J.x, J.y)) J.sinAnden = true;   /* los nudos del tramo no llevan su rosca de andén */
    ctx.vias = VIAS; if (cfg.antes) cfg.antes(ctx);
    const L = lotes();
    L.forEach((l, i) => {
      const sp = l.sp = espec(l, i), F = l.F = marco(l.b, l.k, pt((l.s0 + l.s1) / 2, 0)), b = l.b, R = rnd(900 + SEM + i * 17);
      const partes = sp.multi || [[0, 1, sp]], nmax = Math.max(...partes.map(p => p[2].n || 1)), mayor = partes.slice().sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0][2];
      l.h = mayor.h || [0, 4.1, 6.6, 9.4, 12.3, 15.2, 18.1, 21][nmax] + (R() - .5) * .5;
      for (const p of partes) if (Array.isArray(p[2].g)) { const s2 = p[2]; s2._k = s2._k || 0; l.g = s2.g[Math.min(s2.g.length - 1, s2._k++)]; }
      const g0 = gz(F.a[0] + F.nx * 1.2, F.a[1] + F.ny * 1.2), g1 = gz(F.c[0] + F.nx * 1.2, F.c[1] + F.ny * 1.2); l.zb = (g0 + g1) / 2 + Math.abs(g1 - g0) * .2 + ZA - .02;
      const piso = W.bZ1[b] - W.bH[b]; W.bZ1[b] = l.zb + l.h; W.bH[b] = Math.max(2.6, W.bZ1[b] - piso); W.bKind[b] = 0; if (nmax >= 3 || mayor.terr || mayor.esp) W.bRect[b] = 0;
      const c = hex3(mayor.w); W.bAttr[b] |= 16; W.bRGB[b * 3] = c[0]; W.bRGB[b * 3 + 1] = c[1]; W.bRGB[b * 3 + 2] = c[2]; W.bPlain.set(b, -1);
    });
    C.lotes = L; ctx.L = L;
    if (cfg.prep) cfg.prep(ctx);
    /* árboles del mapa y monte silvestre: en la calle no hay (los que sí hay los siembra cfg.prep después de esta limpieza… por eso va antes) */
    if (W.cellPT) for (let c = 0; c < W.cellPT.length; c++) { const T = W.cellPT[c]; if (!T) continue; let w = 0; for (let k = 0; k < T.length; k += 2) if (!dentro(T[k], T[k + 1]) || (W.forceTree && W.forceTree.has(Math.round(T[k] * 2) + '_' + Math.round(T[k + 1] * 2)))) { T[w++] = T[k]; T[w++] = T[k + 1]; } if (w < T.length) T.length = w; }
    W.noWild = (W.noWild || []).concat([[pt(S0, FM), pt(S1, FM), pt(S1, -FM), pt(S0, -FM)]]);
    C.listo = true;
  }

  /* ───────── las mallas ───────── */
  function build() {
    if (!C.listo || C.ready || !W.cellR) return; const grp = new THREE.Group(); grp.name = cfg.id; C.group = grp;
    const CR = C.cruces, CC = cfg.cierra ? [...CR, C.L] : CR.slice(), FIN = CC[CC.length - 1], DS = THREE.DoubleSide, off = f => ({ polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f });
    const mPiso = una('mPiso', () => new THREE.MeshStandardMaterial(Object.assign({ map: texPiso(), vertexColors: true, roughness: .95, side: DS }, off(2)))), mCalz = una('mCalz', () => new THREE.MeshStandardMaterial(Object.assign({ map: texCalzada(), vertexColors: true, roughness: .93, side: DS }, off(1.6)))), mAdoq = cfg.piso === 'adoquin' ? una('mAdoq', () => new THREE.MeshStandardMaterial(Object.assign({ map: texAdoquin(), vertexColors: true, roughness: .94, side: DS }, off(1.6)))) : cfg.piso === 'asfalto' ? una('mAsf', () => new THREE.MeshStandardMaterial(Object.assign({ map: texAsfalto(), vertexColors: true, roughness: .95, side: DS }, off(1.6)))) : null;
    const mCalco = new THREE.MeshStandardMaterial(Object.assign({ map: texCalcos(cfg.rotulo, cfg.rotulo2), transparent: true, depthWrite: false, roughness: .9, side: DS }, off(5))), mLiso = una('mLiso', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: DS })), mMalla = una('mMalla', () => new THREE.MeshStandardMaterial({ map: texMalla(), alphaTest: .4, roughness: .7, metalness: .3, side: DS }));
    const BP = new Buf(), BC = new Buf(), BK = new Buf(), BL = new Buf(), BM = new Buf(), BG = new Buf(), L = C.lotes, QN = [], QS = [];
    /* 1. fachadas: cada lote cuelga la suya (o las suyas, si el mapa juntó dos casas en un solo edificio) y, si hace esquina, también el costado */
    const PAR = {};
    const cuelga = (Q, F, paint, u0, u1, z0, z1, lo) => Q.push({ p0: enF(F, u0, SALE, 0), p1: enF(F, u1, SALE, 0), z0, z1, paint, below: 1.1, w: u1 - u0, h: z1 - z0, k: lo });
    for (const l of L) {
      const sp = l.sp, F = l.F, Q = l.sd > 0 ? QN : QS, partes = sp.multi || [[0, 1, sp]], zt = W.bZ1[l.b];
      /* ¿hace esquina? entonces lleva placa de nomenclatura y se le pinta también el costado sobre la bocacalle */
      const ci = CC.findIndex(c => Math.abs(c + 3.4 - l.s0) < 4.5 || Math.abs(c - 3.4 - l.s1) < 4.5), cerca = ci < 0 ? undefined : CC[ci], este = cerca !== undefined && Math.abs(cerca - 3.4 - l.s1) < 4.5, pe = este === (l.sd > 0) ? partes.length - 1 : 0;
      partes.forEach(([f0, f1, s2], pi) => { const u0 = f0 * F.l, u1 = f1 * F.l, s3 = s2 === sp && l.g !== undefined ? Object.assign({}, s2, { _g: l.g }) : s2, gtok = s3._g !== undefined ? s3._g : Array.isArray(s3.g) ? s3.g[0] : s3.g;
        if (Array.isArray(s3.g) && s3._g === undefined) s3._g = gtok; cuelga(Q, F, s3.esp ? ESP[s3.esp] : casa(s3, false, cerca !== undefined && pi === pe ? { t: cfg.rotulo, d: este === (l.sd > 0) } : null), u0, u1, l.zb, zt, s3.lo || 1); if (!s3.esp) relieve(BL, F, u0, u1 - u0, l.zb, zt - l.zb, s3, gtok || ''); });
      if (cerca === undefined || partes[pe][2].sinLado) continue;   /* sinLado: ese costado ya lo pinta la otra calle */
      const P = ringOf(l.b).P; let bk = -1, bl = 3;
      for (let k = 0; k < P.length; k++) { if (k === l.k) continue; const p = P[k], q = P[(k + 1) % P.length], a = st(p[0], p[1]), e = st(q[0], q[1]), len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (Math.abs(a[1] - e[1]) / len < .8) continue; const sm = (a[0] + e[0]) / 2; if ((este ? sm > l.s1 - 1.5 : sm < l.s0 + 1.5) && len > bl) { bl = len; bk = k; } }
      if (bk >= 0) { const F2 = marco(l.b, bk, pt(cerca, l.sd * (l.off + 4))), base = partes[pe][2]; PAR[ci + '_' + l.sd + '_' + (este ? -1 : 1)] = Math.abs(st((F2.a[0] + F2.c[0]) / 2, (F2.a[1] + F2.c[1]) / 2)[0] - cerca); const pl = { t: cfg.calles[ci], d: Math.abs(st(F2.c[0], F2.c[1])[1]) < Math.abs(st(F2.a[0], F2.a[1])[1]) }; cuelga(Q, F2, base.esp ? casa({ n: base.ln || 1, w: base.w, m: base.lm === undefined ? 'lad' : base.lm }, true, pl) : casa(base, true, pl), 0, F2.l, l.zb, zt, .6); }
    }
    /* 2. el paramento: hasta dónde llega el andén en cada punto (cada medio metro), y con qué baldosa */
    const NF = Math.ceil((S1 - S0) / .5) + 1, FN = new Float32Array(NF).fill(NaN), FS = new Float32Array(NF).fill(NaN), TN = new Uint8Array(NF).fill(BALD), TS = new Uint8Array(NF).fill(BALD);
    for (const [sd, a, b, o] of cfg.paramento || []) for (let i = Math.max(0, Math.ceil((a - S0) / .5)); i <= Math.min(NF - 1, Math.floor((b - S0) / .5)); i++) (sd > 0 ? FN : FS)[i] = clamp(o, HW + 1.2, HW + AND);
    for (const l of L) { const A = l.sd > 0 ? FN : FS, T = l.sd > 0 ? TN : TS, sp = (l.sp.multi ? l.sp.multi[0][2] : l.sp); for (let i = Math.max(0, Math.ceil((l.s0 - S0) / .5)); i <= Math.min(NF - 1, Math.floor((l.s1 - S0) / .5)); i++) { A[i] = clamp(l.off, HW + 1.2, HW + AND); T[i] = sp.and || BALD; } }
    for (const A of [FN, FS]) { let last = -1; for (let i = 0; i < NF; i++) if (!isNaN(A[i])) { if (last < 0) for (let k = 0; k < i; k++) A[k] = A[i]; else for (let k = last + 1; k < i; k++) A[k] = lerp(A[last], A[i], (k - last) / (i - last)); last = i; } for (let k = last + 1; k < NF; k++) A[k] = last >= 0 ? A[last] : HW + AND - .7; }
    const Fd = (sd, s) => { const A = sd > 0 ? FN : FS, x = clamp((s - S0) / .5, 0, NF - 1.001), i = x | 0; return lerp(A[i], A[i + 1], x - i); }, Td = (sd, s) => (sd > 0 ? TN : TS)[clamp(Math.round((s - S0) / .5), 0, NF - 1)];
    /* 3. calzada: losas de 4 × 3,5 m, de sardinel a sardinel */
    const NC = Math.round(HW), WC = 2 * HW / NC;
    for (let i = Math.floor(S0 / 1.75); i * 1.75 < S1; i++) { const sa = Math.max(S0, i * 1.75), sb = Math.min(S1, (i + 1) * 1.75); if (sb - sa < .05) continue;
      for (let j = 0; j < NC; j++) { const o = -HW + j * WC, k = (.84 + hash2(Math.floor(i / 2) * 1.7, o < 0 ? 3 : 9) * .16) * (cfg.tono || 1), c = [k, k, k * .99], va = sa / 3.5, vb = sb / 3.5, ua = j * WC / 4, ub = (j + 1) * WC / 4; BC.quad(p3(sa, o, ZC), p3(sb, o, ZC), p3(sb, o + WC, ZC), p3(sa, o + WC, ZC), [ua, va, ua, vb, ub, vb, ub, va], c); } }
    /* 4. andenes, sardineles y remates de esquina */
    const segs = []; for (let k = 0; k < CC.length - 1; k++) segs.push([CC[k] + BOCA, CC[k + 1] - BOCA]);
    const sub = t => [(t % 2) * .5, t < 2 ? .5 : 0], E = .006;
    for (const sd of [1, -1]) for (const [A, B] of segs) {
      const cortes = new Set([A, B]); for (const l of L) if (l.sd === sd) for (const s of [l.s0, l.s1]) if (s > A + .3 && s < B - .3) cortes.add(Math.round(s * 10) / 10);
      const Cs = [...cortes].sort((p, q) => p - q), gris = [.86, .86, .84], ama = [.95, .74, .12];
      for (let k = 0; k < Cs.length - 1; k++) { const n = Math.max(1, Math.ceil((Cs[k + 1] - Cs[k]) / 1.2 - .01)), t = Td(sd, (Cs[k] + Cs[k + 1]) / 2), [U0, V0] = sub(t), tinte = t ? cfg.tinteBaldosa || [1, 1, 1] : [.93, .93, .91];
        for (let j = 0; j < n; j++) { const sa = Cs[k] + j * 1.2, sb = Math.min(Cs[k + 1], sa + 1.2), fa = Fd(sd, sa), fb = Fd(sd, sb), ub2 = U0 + E + (sb - sa) / 1.2 * (.5 - 2 * E);
          for (let o = HW + BORD; o < Math.max(fa, fb) - .02; o += 1.2) { const oa = Math.min(o + 1.2, fa), ob = Math.min(o + 1.2, fb); if (oa <= o && ob <= o) continue; const va = V0 + E + Math.max(0, oa - o) / 1.2 * (.5 - 2 * E), vb = V0 + E + Math.max(0, ob - o) / 1.2 * (.5 - 2 * E), q = [p3(sa, sd * o, ZA), p3(sb, sd * o, ZA), p3(sb, sd * Math.max(o, ob), ZA), p3(sa, sd * Math.max(o, oa), ZA)], uv = [U0 + E, V0 + E, ub2, V0 + E, ub2, vb, U0 + E, va];
            if (sd > 0) BP.quad(q[0], q[1], q[2], q[3], uv, tinte); else BP.quad(q[1], q[0], q[3], q[2], [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]], tinte); }
          /* sardinel: cara y lomo; amarillo junto a las esquinas */
          const c = Math.min(sa - A, B - sb) < 7 ? ama : gris, a0 = p3(sa, sd * HW, ZC), b0 = p3(sb, sd * HW, ZC), a1 = p3(sa, sd * HW, ZA), b1 = p3(sb, sd * HW, ZA), a2 = p3(sa, sd * (HW + BORD), ZA), b2 = p3(sb, sd * (HW + BORD), ZA), uk = [E, .5 + E, .1, .5 + E, .1, .55, E, .55];
          BP.quad(a0, b0, b1, a1, uk, c); BP.quad(a1, b1, b2, a2, uk, c); } }
      /* testeros del andén en las bocacalles */
      for (const s of [A, B]) { const f = Fd(sd, s); BP.quad(p3(s, sd * HW, ZC), p3(s, sd * f, ZC - .1), p3(s, sd * f, ZA), p3(s, sd * HW, ZA), [E, .5 + E, .2, .5 + E, .2, .55, E, .55], gris); }
    }
    /* remates de esquina: el andén dobla por cada bocacalle hasta donde vuelve el de siempre (que se corta por tramos enteros) */
    { const EXT = CC.map(() => ({ 1: 99, [-1]: 99 })), cara = (a, b, c, d, uv, col) => { if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) >= 0) BP.quad(a, b, c, d, uv, col); else BP.quad(b, a, d, c, [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]], col); };
      W.roads.forEach(r => { if (r.cls > 2 || !C.otros || !C.otros.has(r.P)) return; const Q = r.P; for (let k = r.a + 1; k <= r.b; k++) { const x0 = Q[k * 2 - 2], y0 = Q[k * 2 - 1], x1 = Q[k * 2], y1 = Q[k * 2 + 1], m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10)); let ax = x0, ay = y0;
        for (let q = 1; q <= m; q++) { const bx = lerp(x0, x1, q / m), by = lerp(y0, y1, q / m); if (en(ax, ay, 60) && !enTramo(ax, ay, bx, by)) { const a = st(ax, ay), b = st(bx, by); if (a[1] * b[1] > 0) CC.forEach((c, i) => { if (Math.abs(a[0] - c) < 7 && Math.abs(b[0] - c) < 7) { const sd = a[1] > 0 ? 1 : -1; EXT[i][sd] = Math.min(EXT[i][sd], Math.abs(a[1]), Math.abs(b[1])); } }); } ax = bx; ay = by; } } });
      CC.forEach((sc, i) => { for (const sd of [1, -1]) for (const f of i < CC.length - 1 || cfg.pasa ? [-1, 1] : [-1]) { if (EXT[i][sd] > 40 || (cfg.sinEsquina && cfg.sinEsquina.includes(i)) || (cfg.sinRemate && cfg.sinRemate(i, sd, f))) continue; const sA = sc + f * BOCA, wd = clamp((PAR[i + '_' + sd + '_' + f] || BOCA + 1.9) - BOCA, 1.6, 5.5), sB = sA + f * wd, o0 = Fd(sd, sA) - .02, o1 = Math.min(EXT[i][sd], 20) + .4, gris = [.86, .86, .84]; if (o1 - o0 < .5) continue; C.esquinas++;
        for (let o = o0; o < o1 - .01; o += 1.2) { const ob = Math.min(o1, o + 1.2), vv = .5 + E + (ob - o) / 1.2 * (.5 - 2 * E);
          for (let u = 0; u < wd - .01; u += 1.2) { const ub = Math.min(wd, u + 1.2), uu = E + (ub - u) / 1.2 * (.5 - 2 * E); cara(p3(sA + f * u, sd * o, ZA), p3(sA + f * ub, sd * o, ZA), p3(sA + f * ub, sd * ob, ZA), p3(sA + f * u, sd * ob, ZA), [E, .5 + E, uu, .5 + E, uu, vv, E, vv], [.93, .93, .91]); }
          BP.quad(p3(sA, sd * o, .02), p3(sA, sd * ob, .02), p3(sA, sd * ob, ZA), p3(sA, sd * o, ZA), [E, .5 + E, .1, .5 + E, .1, .55, E, .55], gris); }
        BP.quad(p3(sA, sd * o1, .02), p3(sB, sd * o1, .02), p3(sB, sd * o1, ZA), p3(sA, sd * o1, ZA), [E, .5 + E, .1, .5 + E, .1, .55, E, .55], gris); } }); }
    /* 5. lo pintado en el piso: el nombre de la calle antes de cada esquina (se lee según se circula), rejillas y tapas; lo demás lo pone cfg.calcos */
    const calco = (cx, cy, ux, uy, lu, lv, r, dz) => { const vx = -uy, vy = ux, n = Math.max(1, Math.round(lu / 2.2)), u0 = r[0] / 1024, u1 = r[2] / 1024, v0 = 1 - r[3] / 512, v1 = 1 - r[1] / 512, P = (a, b) => { const x = cx + ux * a + vx * b, y = cy + uy * a + vy * b; return [x, y, gt(x, y) + (dz || ZC + .035)]; };
      for (let k = 0; k < n; k++) { const a0 = -lu / 2 + lu * k / n, a1 = -lu / 2 + lu * (k + 1) / n, ua = lerp(u0, u1, k / n), ub = lerp(u0, u1, (k + 1) / n); BK.quad(P(a0, -lv / 2), P(a1, -lv / 2), P(a1, lv / 2), P(a0, lv / 2), [ua, v0, ub, v0, ub, v1, ua, v1]); } };
    const cartel = (x, y, z, ux, uy, w, h, r) => { const u0 = r[0] / 1024, u1 = r[2] / 1024, v0 = 1 - r[3] / 512, v1 = 1 - r[1] / 512; BK.quad([x - ux * w / 2, y - uy * w / 2, z], [x + ux * w / 2, y + uy * w / 2, z], [x + ux * w / 2, y + uy * w / 2, z + h], [x - ux * w / 2, y - uy * w / 2, z + h], [u0, v0, u1, v0, u1, v1, u0, v1]); };
    (SENT > 0 ? CC.slice(1) : CC.slice(0, -1)).forEach(c => { const s = c - 8.5 * SENT, q = at(s), p = pt(s, -.7 * SENT); calco(p[0], p[1], q[2] * SENT, q[3] * SENT, 5, 1.05, CAL.cra); });
    for (const c of CC) for (const [ds, o] of [[-5, HW - .45], [5, -HW + .45]]) { if (c + ds > S1 - 1 || c + ds < S0 + 1) continue; const q = at(c + ds), p = pt(c + ds, o); calco(p[0], p[1], q[2], q[3], 1, .5, CAL.reja); }
    for (let s = CR[0] + 30; s < FIN - 10; s += 47) { const q = at(s), p = pt(s, .9); calco(p[0], p[1], q[2], q[3], .8, .8, CAL.tapa); }
    Object.assign(ctx, { grp, CR, CC, FIN, segs, L, QN, QS, BP, BC, BK, BL, BM, BG, Fd, Td, E, calco, cartel, PAR });
    if (cfg.calcos) cfg.calcos(ctx);
    /* 6. postes por un costado, con sus cables, y las acometidas a las casas de los dos lados */
    const postes = [], hilo = []; if (LP) for (const [A, B] of segs) { const n = Math.max(2, Math.round((B - A) / 31)); for (let k = 0; k < n; k++) postes.push(A + 4 + (B - A - 8) * k / (n - 1)); }
    const PP = postes.filter(s => !cfg.sinPoste || !cfg.sinPoste(s)).map(s => { const p = pt(s, LP * (HW + .42)), q = at(s); return { s, x: p[0], y: p[1], z: gt(p[0], p[1]) + ZA - .05, tx: q[2], ty: q[3] }; }); ctx.PP = PP;
    const tiende = (a, b, flecha, n) => { for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, f = t => flecha * 4 * t * (1 - t); hilo.push(lerp(a[0], b[0], t0), lerp(a[2], b[2], t0) - f(t0), -lerp(a[1], b[1], t0), lerp(a[0], b[0], t1), lerp(a[2], b[2], t1) - f(t1), -lerp(a[1], b[1], t1)); } }; ctx.tiende = tiende;
    const HILOS = cfg.hilos || [[.75, 8.95, .45], [-.75, 8.95, .45], [.5, 7.95, .5], [-.5, 7.95, .5], [.12, 6.7, .7], [-.1, 6.45, .85], [.16, 6.2, .95], [-.14, 5.95, 1.05]];
    for (let k = 0; k < PP.length - 1; k++) { const a = PP[k], b = PP[k + 1]; if (cfg.corte && cfg.corte.some(c => (a.s - c) * (b.s - c) < 0)) continue; for (const [lat, h, fl] of HILOS) tiende([a.x - a.ty * lat, a.y + a.tx * lat, a.z + h], [b.x - b.ty * lat, b.y + b.tx * lat, b.z + h], fl, 6); }
    for (const l of L) { if (l.sp.sinCable) continue; const sm = (l.s0 + l.s1) / 2; let pb = null; for (const p of PP) if (!pb || Math.abs(p.s - sm) < Math.abs(pb.s - sm)) pb = p; if (!pb || Math.abs(pb.s - sm) > 24) continue; const q = enF(l.F, l.F.l * (.25 + hash2(l.b, 1.7) * .5), .15, l.zb + Math.min(l.h - .35, 3.4 + hash2(l.b, 5.1) * 2.2)); tiende([pb.x, pb.y, pb.z + 6.3 + hash2(l.b, 2.2) * .5], q, l.sd === LP ? .25 : .55, 4); }
    PP.forEach((p, k) => { const F = { a: [p.x, p.y], tx: p.tx, ty: p.ty, nx: p.ty, ny: -p.tx }, pc = cfg.posteCol, mad = pc ? [pc[0] + hash2(k, 3) * .04, pc[1] + hash2(k, 3) * .04, pc[2] + hash2(k, 3) * .04] : [.31 + hash2(k, 3) * .07, .235, .17], hi = [.8, .82, .82];
      tubo(BL, p.x, p.y, p.z - .4, p.z + 9.4, .15, .1, mad, 7); caja(BL, F, -.06, .06, -.85, .85, p.z + 8.86, p.z + 8.97, mad); caja(BL, F, -.05, .05, -.6, .6, p.z + 7.87, p.z + 7.97, mad);
      for (const o of [-.75, -.28, .28, .75]) caja(BL, F, -.04, .04, o - .04, o + .04, p.z + 8.97, p.z + 9.12, hi); for (const o of [-.5, .5]) caja(BL, F, -.04, .04, o - .04, o + .04, p.z + 7.97, p.z + 8.1, hi);
      if (k % 3 === 1) { const c = enF(F, .44, 0, 0); tubo(BL, c[0], c[1], p.z + 6.55, p.z + 7.45, .27, .27, [.5, .52, .54], 8); caja(BL, F, .1, .44, -.04, .04, p.z + 7.2, p.z + 7.28, [.3, .3, .32]); }
      if (k % 2 === 0) tubo(BL, p.x + p.tx * .24, p.y + p.ty * .24, p.z + 5.7, p.z + 5.82, .25, .25, [.07, .07, .08], 8); });   /* el rollo de cable sobrante */
    C.postes = PP.length;
    /* 7. carros parqueados a los dos lados y camiones de estacas */
    { const cars = [], R = rnd(4242 + SEM), COL = [0xd6d6d1, 0xb4b7bc, 0x8d9096, 0x2a2c30, 0x1a1a1c, 0xa8322a, 0x2f4f8a, 0x7a2a2a, 0x3f6f5a, 0xd8d2c0, 0x5a4a3a], TAXI = 0xe8c420, camiones = [], libre = cfg.libre || (() => true);
      segs.forEach(([A, B], bi) => { for (const sd of [1, -1]) { const dens = cfg.dens ? cfg.dens(bi, sd) : .4, pt2 = cfg.taxi ? cfg.taxi(bi) : 0, pg = cfg.camion ? cfg.camion(bi) : 0; for (let s = A + 8; s < B - 8; s += 5.6) { if (R() > dens) continue; const taxi = pt2 > 0 && R() < pt2, grande = pg > 0 && !taxi && R() < pg && s < B - 14; if (PP.some(p => sd === LP && Math.abs(p.s - s) < 1) || !libre(s, sd)) continue;
        if (grande) { camiones.push([s, sd, ['#e8e8e4', '#a8322a', '#2f6fb8', '#e8e8e4'][(R() * 4) | 0]]); s += 3.4; continue; } cars.push(s + (R() - .5) * .8, sd * (HW - 1.02 + (R() - .5) * .16), (R() < .1 ? Math.PI : 0) + (SENT < 0 ? Math.PI : 0), taxi ? TAXI : COL[(R() * COL.length) | 0], .92 + R() * .14); } } });
      if (cfg.carros) cfg.carros(ctx, cars, TAXI);
      for (let o = 0; o < cars.length; o += 5) { const a = at(cars[o]), p = pt(cars[o], cars[o + 1]), g = Math.cos(cars[o + 2]) < 0 ? -1 : 1; poner(p, [a[2] * g, a[3] * g], gt(p[0], p[1]) + ZC + .03, { taxi: cars[o + 3] === TAXI }); }
      C.carros = cars.length / 5;
      for (const [s, sd, col] of camiones) { const F0 = marcoEje(s, SENT > 0 ? (sd > 0 ? HW - .25 : -HW + 2.35) : (sd > 0 ? HW - 2.4 : -HW + .2)), F = SENT > 0 ? F0 : { a: F0.a, tx: -F0.tx, ty: -F0.ty, nx: -F0.nx, ny: -F0.ny }, p = pt(s, sd * (HW - 1.3)), z = gt(p[0], p[1]) + ZC + .02; suelta(BL, F, z, B2 => camion(B2, { a: [0, 0], tx: 1, ty: 0, nx: 0, ny: -1 }, col)); } }
    /* motos sobre el andén */
    { const R = rnd(977 + SEM), MC = ['#b3261e', '#16161a', '#1f4fa8', '#e8e8e4', '#2f8f4a', '#d8a020'], NM = cfg.motos || []; segs.forEach(([A, B], bi) => { const n = NM[bi] || 0; for (let k = 0; k < n; k++) { const sd = R() < .6 ? 1 : -1, s = A + 6 + R() * (B - A - 12), o = sd * (HW + .55 + R() * .5), q = at(s), an = Math.atan2(q[3], q[2]) + sd * (.9 + R() * .5), p = pt(s, o), F = { a: p, tx: Math.cos(an), ty: Math.sin(an) }; F.nx = F.ty; F.ny = -F.tx;
        if (PP.some(pp => Math.abs(pp.s - s) < 1.6 && sd === LP)) continue; moto(BL, F, gt(p[0], p[1]) + ZA, MC[(R() * MC.length) | 0]); C.motos++; } }); }
    /* la cerca de los edificios retirados del paramento */
    for (const l of L) if (l.sp.cerca && l.off > HW + AND + .3) { const o = HW + AND - .2, n = Math.max(2, Math.round((l.s1 - l.s0) / 2.2)); for (let k = 0; k <= n; k++) { const s = lerp(l.s0, l.s1, k / n), F = marcoEje(s, l.sd * o), z = gt(F.a[0], F.a[1]) + ZA - .05; caja(BL, F, -.15, .15, -.15, .15, z, z + 1.5, [.86, .6, .5]); if (k < n) { const dl = (l.s1 - l.s0) / n; for (const zz of [.35, .8, 1.25]) caja(BL, F, .15, dl - .15, -.03, .03, z + zz, z + zz + .06, [.2, .2, .22]); for (let u = .4; u < dl - .2; u += .22) caja(BL, F, u, u + .03, -.015, .015, z + .35, z + 1.3, [.2, .2, .22]); } } }
    /* 8. lo que solo tiene esta calle */
    if (cfg.piezas) cfg.piezas(ctx);
    /* 9. los dos lienzos de fachadas y las mallas */
    const AT = [atlas(QN, ...LZ), atlas(QS, ...LZ)]; for (const a of AT) grp.add(a.mesh);
    if (hilo.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(hilo, 3)); wg.computeBoundingSphere(); const ln = hilos(wg, PROPS.mWire); ln.matrixAutoUpdate = false; grp.add(ln); }
    const add = (B, m, cast, ord, name) => { const me = B.mesh(m, cast, ord); if (me) { me.name = name; grp.add(me); C.tri += B.i.length / 3; } };
    add(BC, mAdoq || mCalz, false, 1, 'calzada'); add(BP, mPiso, false, 2, 'andenes'); add(BK, mCalco, false, 3, 'calcos'); add(BL, mLiso, true, 0, 'relieve'); add(BM, mMalla, false, 0, 'malla'); if (BG.i.length) add(BG, una('mPrado', () => new THREE.MeshStandardMaterial(Object.assign({ map: texPrado(), vertexColors: true, roughness: 1, side: DS }, off(2)))), false, 2, 'prado');
    TRK.nightMats = (TRK.nightMats || []).concat(AT.map(a => a.mat)); G.scene.add(grp); C.n = QN.length + QS.length; C.scale = AT.map(a => a.scale); C.ready = true;
  }
  return { C, prep, build, ctx };
}
