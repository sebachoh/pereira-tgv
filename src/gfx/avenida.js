/* Avenida 30 de Agosto frente al Parque Olaya Herrera (Pereira): el costado norte, local por local, como se ve en
   Street View (marzo de 2024) y en la foto de satélite. De occidente a oriente:
   · la bodega blanca de dos pisos con murales y la vitrina de Suzuki (esquina de la calle 21);
   · la estación de servicio Biomax, con su marquesina verde, y el edificio crema de Caldas Motor;
   · la panadería El Cafetal (esquina de la calle 20) y, al otro lado, Madecentro, de lámina naranja;
   · el gimnasio Muscle Center, el edificio negro de cortinas doradas, Ferreinox, Haceb y el parqueadero del mural;
   · el centro comercial Fiducentro, de ladrillo, con su atrio de vidrio.
   Antes de levantar la ciudad se corrigen alturas y colores (el mapa traía cinco torres de 27 a 51 m que no existen y casi toda
   la cuadra a una planta); después cada fachada se pinta a mano en un lienzo —vanos, cortinas, avisos— y se cuelga delante de su muro.
   Los nombres son los de los avisos reales, en letra corriente; murales, vitrinas y precios de la bomba son de adorno. */
import * as THREE from 'three';
import { W, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { findBld } from './landmarks.js';
import { rnd, ringOf, edgeNear, fix, widen, atlas } from './pintadas.js';

export const AV = { fac: [], ids: {}, eds: null, ready: false };
/* fachada pintada sobre el muro del edificio b cuyo punto medio cae más cerca de (mx, my).
   o.up: metros de más sobre la cornisa (valla) · o.ext: el muro sigue esos metros más allá del edificio · o.awn: lleva alero ·
   o.lo: se pinta a menor resolución (muros de las calles laterales) · o.cut: el muro se reparte entre varios pintores */
function face(b, mx, my, paint, o) { if (b < 0) return; const k = edgeNear(b, mx, my); W.bPlain.set(b, (W.bPlain.get(b) || 0) | (1 << k)); AV.fac.push({ b, k, paint, o: o || {} }); }


/* ───────── las fachadas ───────── */
function pBodega(d, w, h) {
  d.f(0, -1, w, h + 1, '#d6d4cc'); d.n(0, 0, w, h, 3, ['rgba(90,86,80,.08)', 'rgba(255,255,255,.14)'], .05, .25);
  const mid = h * .49, P = ['#8fb4d8', '#c9ccd0', '#58a6c8', '#d8d2c4', '#7f93b0'];
  /* planta baja: muro corrido cubierto de murales */
  for (let x = 0, k = 0; x < w; k++) { const pw = Math.min(5.5 + d.R() * 4, w - x); d.f(x, -1, pw, mid + 1, P[k % P.length]); if (pw > 1) d.graf(x + .2, .15, pw - .4, mid - .55, 5); x += pw; }
  d.scr(0, 0, w, 1.1, Math.round(w / 2.5)); d.g(0, -1, w, 1.6, 'rgba(60,56,50,0)', 'rgba(60,56,50,.4)');
  /* viga y piso alto de concreto con ventanales */
  d.f(0, mid - .12, w, .3, '#b9b7af'); d.f(0, mid - .16, w, .05, 'rgba(0,0,0,.3)');
  const nb = Math.max(3, Math.round(w / 5.4)), bw = w / nb;
  for (let k = 0; k < nb; k++) { const x = k * bw; d.f(x, mid + .18, .32, h - mid - .18, '#c4c2ba'); d.f(x + .32, mid + .18, .04, h - mid - .7, 'rgba(0,0,0,.18)'); d.f(x + .85, mid + 1.08, bw - 1.4, .14, '#bdbbb2'); d.gl(x + .95, mid + 1.22, bw - 1.6, h - mid - 2.4, { c0: '#7c8f90', c1: '#2c3836', m: (bw - 1.6) / 2, fr: '#9a9c98', lit: k % 3 === 1 ? 'rgba(255,225,170,.5)' : null }); }
  d.g(0, h - 1.4, w, .9, 'rgba(0,0,0,.14)', 'rgba(0,0,0,0)'); d.f(0, h - .5, w, .5, '#cfcdc5'); d.f(0, h - .56, w, .07, 'rgba(0,0,0,.3)');
}
const SUZ = { c0: '#5d7386', c1: '#18222b', m: 1.55, mw: .04, fr: '#2a2f36', lit: 'rgba(255,240,215,.55)' };
function pSuzuki(d, w, h) {
  d.f(0, -1, w, h + 1, '#e4e4e0'); const top = h - 2.5;
  d.f(0, -1, w, 2.5, '#9b9da0'); d.n(0, -.5, w, 2, 4, ['rgba(60,60,64,.12)', 'rgba(230,230,230,.12)'], .05, .3); d.f(0, 1.5, w, .08, '#c9cacb');   /* zócalo de concreto */
  d.gl(0, 1.58, w, top - 1.9, Object.assign({ tr: [(top - 1.9) * .55] }, SUZ));
  for (let x = 1; x < w - 1.5; x += 1.9 + d.R()) { const col = ['#1e52b8', '#c8ccd2', '#d93025', '#20242a', '#f0c020'][(d.R() * 5) | 0]; d.f(x, 1.64, 1.3, .5, 'rgba(10,12,16,.75)'); d.f(x + .15, 2.0, 1.0, .3, col); d.f(x + .9, 2.28, .28, .3, 'rgba(20,22,26,.8)'); }   /* motos en la vitrina */
  const nb = Math.max(3, Math.round(w / 8)), bw = w / nb; for (let k = 0; k <= nb; k++) { const x = Math.min(w - .5, Math.max(0, k * bw - .25)); d.f(x, 1.5, .5, top - 1.5, k === 0 || k === nb ? '#2f55b4' : '#ecece8'); d.f(x + .5, 1.5, .04, top - 1.5, 'rgba(0,0,0,.25)'); }
  d.f(0, top - .32, w, .32, '#e9e9e5'); d.f(0, top - .36, w, .05, 'rgba(0,0,0,.3)');
  /* cenefa de lámina azul */
  d.g(0, top, w, 2.5, '#2c50b0', '#22409a'); for (let y = top + .22; y < h; y += .31) { d.f(0, y, w, .035, 'rgba(0,0,0,.25)'); d.f(0, y + .035, w, .03, 'rgba(255,255,255,.10)'); } for (let x = 1.1; x < w; x += 1.1) d.f(x, top, .02, 2.5, 'rgba(0,0,0,.12)');
}
const suzPanel = (d, w, h) => { d.f(0, -1, w, h + 1, '#f1f1ee'); d.f(0, -1, w, 2.5, '#9b9da0'); d.f(0, 1.5, w, .08, '#c9cacb'); d.f(0, 4.6, w, h - 4.6, '#f4f4f1'); for (const y of [4.75, 5.05, h - .75, h - .45]) d.f(0, y, w, .16, '#2c50b0'); return (5.3 + h - .9) / 2; };
function pSuzukiEsq(d, w, h) { const cy = suzPanel(d, w, h); d.gl(.25, 1.58, w - .5, 2.9, SUZ); d.t('S', w / 2, cy, Math.min(1.7, w * .45), '#d8262c', { wt: '900', it: 1, lit: '#ff5a50' }); }
function pSuzukiLado(d, w, h) { const cy = suzPanel(d, w, h), th = Math.min(1.45, (h - 6.4) * .8); d.gl(.6, 1.58, w - 1.2, 2.9, SUZ); d.t('SUZUKI', w * .5, cy, th, '#1f44a6', { wt: '900', mw: w * .7, lit: '#7fa2ff' }); }
function pEds(d, w, h) {
  d.f(0, -1, w, h + 1, '#ecebe4'); d.n(0, 0, w, h, 3, ['rgba(90,86,80,.07)'], .05, .25);
  d.gl(.6, .45, w - 1.2, 2.5, { c0: '#5d7380', c1: '#1c262c', m: 1.6, fr: '#e4e4e0', lit: 'rgba(255,240,210,.7)' }); d.f(0, 3.2, w, .12, '#d8d6cc');
  d.f(0, h - 1.15, w, .75, '#43b02a'); d.f(0, h - 1.21, w, .07, '#f08a1e'); d.f(0, h - .12, w, .12, '#c9c8c0');
}
function pCaldas(d, w, h) {
  const CR = '#dacda4', gf = 4.7, nb = 4, bw = w / nb;
  d.f(0, -1, w, h + 1, CR); d.n(0, gf, w, h - gf, 2, ['rgba(110,100,80,.06)', 'rgba(255,255,255,.1)'], .08, .4);
  /* planta baja: sala de ventas entre columnas blancas, con la cenefa negra del aviso */
  d.f(0, -1, w, gf + 1, '#17191c');
  for (let k = 0; k < nb; k++) { d.gl(k * bw + .35, .12, bw - .7, 3.3, { c0: '#42525e', c1: '#11161b', m: (bw - .7) / 3, mw: .05, fr: '#0c0d0f', lit: 'rgba(255,244,220,.75)' });
    for (let q = 0; q < 2; q++) { const x = k * bw + .8 + q * (bw - 1.6) * .5, col = ['#c9ccd0', '#8e1b1b', '#e9e9ea', '#30343a', '#5c6f86'][(d.R() * 5) | 0]; d.f(x, .22, 2.3, .55, col); d.f(x + .45, .77, 1.4, .4, 'rgba(180,200,215,.55)'); d.f(x + .25, .13, .42, .2, '#0a0a0b'); d.f(x + 1.6, .13, .42, .2, '#0a0a0b'); } }
  d.f(bw * .98, 3.45, bw * 2.04, 1.25, '#0d0e10'); d.t('renew', bw * 1.42, 4.1, .52, '#f2f2f2', { wt: '900', lit: '#ffffff' }); d.t('usados', bw * 1.98, 4.22, .22, '#e6e6e6', { lit: '#dddddd' }); d.t('by Renault', bw * 1.99, 3.86, .14, '#bdbdbd', { wt: 'normal' });
  d.f(bw * 2.36, 3.75, .03, .65, '#9a9a9a'); d.t('Caldas Motor', bw * 2.68, 4.08, .25, '#f0f0f0', { lit: '#eeeeee', mw: bw * .58 });
  for (let k = 0; k <= nb; k++) { const x = Math.min(w - .7, Math.max(0, k * bw - .35)); d.f(x, -1, .7, gf + 1, '#efefec'); d.f(x + .7, -1, .05, gf + 1, 'rgba(0,0,0,.3)'); }
  d.f(0, gf, w, .5, '#ece6d2'); d.f(0, gf - .06, w, .07, 'rgba(0,0,0,.35)');
  /* tres pisos de oficinas: antepecho crema y ventana corrida */
  const fh = (h - gf - .95) / 3;
  for (let s = 0; s < 3; s++) { const y = gf + .5 + s * fh, sp = fh * .52, wh = fh - sp - .14; d.gl(.25, y + sp, w - .5, wh, { c0: '#8fa9bd', c1: '#3c5266', m: 1.25, mw: .05, fr: '#e4e6e8', tr: [wh * .32] });
    for (let x = .25; x < w - 1.4; x += 1.25) if (d.R() < .3) d.lit(x + .05, y + sp + .05, 1.15, wh - .1, 'rgba(255,236,190,.6)'); d.f(0, y + fh - .14, w, .14, '#c4b68c'); d.f(0, y + sp - .06, w, .07, 'rgba(0,0,0,.22)'); }
  d.f(0, h - .45, w, .45, '#cdbf96'); d.f(0, h - .5, w, .06, 'rgba(0,0,0,.25)');
}
const pCafetal = sign => (d, w, h) => {
  const BR = '#46302a', oh = Math.min(2.75, h - 1.6), nb = Math.max(1, Math.round(w / 4.2)), bw = w / nb;
  d.f(0, -1, w, h + 1, BR); d.f(0, -1, w, oh + 1, '#1a1412');
  /* locales abiertos entre columnas enchapadas en piedra */
  for (let k = 0; k < nb; k++) { const x = k * bw + .5, ww = bw - 1; d.g(x, 0, ww, oh, '#3a2a20', '#150f0c'); d.lit(x, 0, ww, oh, 'rgba(255,214,150,.6)'); d.f(x + .2, 0, ww - .4, .95, '#5a4634'); d.f(x + .25, .95, ww - .5, .5, 'rgba(230,190,120,.55)'); for (let q = 0; q < 7; q++) d.f(x + .35 + d.R() * Math.max(.1, ww - 1), 1.0 + d.R() * .3, .22, .12, ['#d9a44e', '#c98a3c', '#e8c27a'][q % 3]); }
  for (let k = 0; k <= nb; k++) { const x0 = Math.max(0, k * bw - .5), x1 = Math.min(w, k * bw + .5); for (let y = -1; y < oh; y += .22) d.f(x0, y, x1 - x0, .2, ['#8a6a4a', '#a8855c', '#6e5238', '#c2a070'][(d.R() * 4) | 0]); d.f(x0, .95, x1 - x0, .1, '#e8e2d2'); d.f(x0, .3, x1 - x0, .08, '#7fb04a'); }
  /* alero blanco y cenefa café */
  d.f(0, oh, w, .32, '#eeeeea'); d.f(0, oh - .06, w, .07, 'rgba(0,0,0,.4)'); const y0 = oh + .32, fh = h - y0;
  for (let q = 0, m = w * 1.6; q < m; q++) { const x = d.R() * (w - .4), y = y0 + .12 + d.R() * Math.max(.1, fh - .55); d.f(x, y, .34, .15, 'rgba(120,84,52,.45)'); d.f(x + .05, y + .15, .24, .07, 'rgba(120,84,52,.45)'); }
  d.f(0, h - .2, w, .2, '#b89a52');
  if (sign) { const cx = Math.min(3.6, w * .3), cy = y0 + fh * .5, ry = Math.min(1.0, fh * .46), rx = ry * 2.1; d.el(cx, cy, rx, ry, '#1f3a2a'); d.el(cx, cy, rx * .93, ry * .88, '#f3efe4'); d.t('Cafetal', cx, cy - ry * .08, ry * .72, '#7a2a1e', { it: 1, wt: '900', ff: 'Georgia, "Times New Roman", serif', mw: rx * 1.6, lit: '#ffd9b0' });
    d.t('PANADERÍA', w * .56, cy, Math.min(.42, fh * .26), '#f1ede2', { mw: w * .2, lit: '#fff0d8' }); d.t('24 HORAS', w * .84, cy, Math.min(.42, fh * .26), '#f1ede2', { mw: w * .2, lit: '#fff0d8' }); }
  else d.t('24 HORAS', w / 2, y0 + fh * .5, Math.min(.42, fh * .26), '#f1ede2', { mw: w * .7, lit: '#fff0d8' });
};
function pMade(d, w, h) {
  const OR = '#e2512c', gf = Math.min(3.75, h * .46);
  d.f(0, -1, w, h + 1, OR);
  /* local abierto: tableros arrumados y mostrador */
  d.g(.55, 0, w - 1.1, gf - .1, '#4a3a30', '#1c1512'); d.lit(.55, 0, w - 1.1, gf - .1, 'rgba(255,226,170,.65)'); d.f(.55, -1, w - 1.1, 1, '#8a8478');
  d.f(.9, 0, 2.6, .85, '#d8b888'); d.f(.9, .85, 2.6, .06, '#a8865a'); d.f(1.0, .91, 2.4, .5, '#e0c498'); d.f(w - 3.6, 0, 2.4, 1.05, '#e86a30'); d.f(w - 3.6, 1.05, 2.4, .08, '#f4f0e8');
  for (let q = 0; q < 5; q++) d.f(1 + q * (w - 2.9) / 4, 2.0 + (q % 2) * .3, .9, .7, ['#d8d0c0', '#b8946a', '#e8e0d0', '#8a6a48', '#c9b08a'][q]);
  d.sh(.55, gf - .5, w - 1.1, .4, '#d84a26'); d.f(w / 2 - .06, 0, .12, gf - .5, '#c9431f');
  d.f(0, -1, .55, gf + 1, OR); d.f(w - .55, -1, .55, gf + 1, OR); d.f(.55, 0, .04, gf, 'rgba(0,0,0,.3)'); d.f(w - .59, 0, .04, gf, 'rgba(0,0,0,.3)');
  /* franja blanca con lo que venden */
  d.f(0, gf, w, .5, '#f1efe9'); d.f(0, gf - .05, w, .06, 'rgba(0,0,0,.3)'); d.t('MDF · TRIPLEX · AGLOMERADOS · FERRETERÍA · PUERTAS · MADERA SECA', w / 2, gf + .25, .16, '#c8281e', { mw: w - .5 });
  /* frente de lámina naranja con el nombre */
  const y0 = gf + .5, fh = h - y0, cy = y0 + fh * .55;
  d.g(0, y0, w, fh, '#ea5a32', '#dc4c28'); for (let x = .45; x < w; x += .45) d.f(x, y0, .025, fh, 'rgba(0,0,0,.10)');
  d.poly([[w * .74, cy - .7], [w * .98, cy - .7], [w * .98, cy - .1]], '#f6f4ee'); d.f(w * .12, cy + .62, w * .6, .08, '#f6f4ee'); d.f(w * .12, cy - .7, w * .6, .08, '#f6f4ee');
  d.t('MADECENTRO', w * .43, cy, .6, '#fbfaf6', { wt: '900', mw: w * .62, lit: '#ffffff' }); d.f(0, h - .12, w, .12, '#b53a1c');
}
function pMadeLado(d, w, h) {
  d.f(0, -1, w, h + 1, '#e2582e'); d.n(0, 0, w, h, 2, ['rgba(120,40,20,.08)', 'rgba(255,200,170,.08)'], .08, .4);
  const nb = Math.max(4, Math.round(w / 4.9)), bw = w / nb, m = h * .5, G1 = { c0: '#aebfc6', c1: '#8296a0', mw: .06, fr: '#d8d4c8', rf: 9 };
  for (let k = 0; k < nb; k++) { const x = k * bw + .4, ww = bw - .8;
    d.gl(x, m + .9, ww, h - m - 2.3, Object.assign({ m: ww / 2 }, G1)); d.f(x, h - 1.3, ww, .5, '#b9b5a8'); for (let y = h - 1.27; y < h - .83; y += .1) d.f(x, y, ww, .03, 'rgba(0,0,0,.3)');
    d.gl(x, 1.1, ww, m - 1.9, Object.assign({ m: ww / 2 }, G1, { c0: '#9fb0b8', c1: '#75878f' })); if (d.R() < .75) d.scr(x, 1.1, ww, m - 1.9, 2 + ((d.R() * 3) | 0)); }
  d.f(0, m, w, .22, '#cf4a24'); d.f(0, -1, w, 1.9, '#d24e28'); d.scr(0, 0, w, .9, Math.round(w / 2.2)); d.f(0, h - .14, w, .14, '#b53a1c');
}
function pTorre(d, w, h) {
  d.f(0, -1, w, h + 1, '#3d3d41'); d.n(0, 0, w, h, 14, ['rgba(0,0,0,.14)', 'rgba(255,255,255,.05)'], .05, .3);
  for (let q = 0; q < 4; q++) { const x = d.R() * w; d.g(x, h * .2, .15 + d.R() * .3, h * .8, 'rgba(0,0,0,.25)', 'rgba(0,0,0,0)'); }
  d.sh(.5, 0, w - 1, 2.7, '#2a2a2d'); d.f(.35, 2.7, w - .7, .2, '#27272a'); d.f(0, h - .18, w, .18, '#2a2a2d');
}
function pReja(d, w, h) {
  d.f(0, -1, w, h + 1, '#343437'); d.n(0, 0, w, h, 8, ['rgba(0,0,0,.14)', 'rgba(255,255,255,.04)'], .05, .3);
  const gw = Math.min(w - 1.6, 5.6), gx = (w - gw) / 2; d.f(gx - .25, 0, gw + .5, 3.95, '#232326'); d.g(gx, 0, gw, 3.7, '#17181a', '#0b0b0c'); d.bars(gx, 0, gw, 3.7, '#4a4a4e', .16); d.f(gx + gw / 2 - .04, 0, .08, 3.7, '#4a4a4e');
  d.f(0, 4.25, w, .08, 'rgba(255,255,255,.06)'); d.f(0, h - .15, w, .15, '#232326');
}
function pMuscle(d, w, h) {
  d.f(0, -1, w, h + 1, '#343437'); d.n(0, 0, w, h, 6, ['rgba(0,0,0,.14)', 'rgba(255,255,255,.04)'], .05, .3);
  const bw = w / 2;
  for (let k = 0; k < 2; k++) { const x = k * bw + .7, ww = bw - 1.4; d.f(x - .3, 0, ww + .6, 3.75, '#e9e9e7'); d.g(x, 0, ww, 3.45, '#3a3f44', '#191b1e'); d.lit(x, 0, ww, 3.45, 'rgba(255,240,215,.4)'); d.bars(x, 0, ww, 3.45, '#f0f0ee', .15); d.f(x, 2.3, ww, .07, '#f0f0ee'); d.f(x, 1.15, ww, .07, '#f0f0ee'); }
  /* cenefa con el nombre y el emblema hexagonal */
  const y0 = 4.0, fh = Math.max(1, Math.min(2.2, h - 4.35)), cy = y0 + fh / 2, th = fh * .34, hx = (r, col) => { const p = []; for (let i = 0; i < 6; i++) p.push([w * .515 + Math.sin(i * 1.0472) * r, cy + Math.cos(i * 1.0472) * r]); d.poly(p, col); };
  d.f(.25, y0, w - .5, fh, '#1d1d20'); d.f(.25, y0 + fh - .05, w - .5, .05, 'rgba(255,255,255,.12)');
  d.t('MUSCLE', w * .26, cy, th, '#f4f4f4', { it: 1, wt: '900', mw: w * .32, lit: '#ffffff' }); d.t('CENTER', w * .77, cy, th, '#f4f4f4', { it: 1, wt: '900', mw: w * .32, lit: '#ffffff' });
  hx(fh * .44, '#1f5fd0'); hx(fh * .27, '#f2f2f2'); hx(fh * .14, '#1f5fd0'); d.lit(w * .515 - fh * .4, cy - fh * .4, fh * .8, fh * .8, 'rgba(90,150,255,.6)'); d.f(0, h - .14, w, .14, '#222225');
}
function pNegro(d, w, h) {
  d.f(0, -1, w, h + 1, '#1f1f23'); d.n(0, 0, w, h, 10, ['rgba(0,0,0,.25)', 'rgba(255,255,255,.035)'], .06, .4);
  for (let q = 0; q < 5; q++) { const x = 2 + d.R() * (w - 2); d.poly([[x, h - .4], [x + .5, h - .4], [x - 2.2, h - 3.6], [x - 2.5, h - 3.4]], 'rgba(255,255,255,.03)'); }
  const GO = '#8f7a34', s = w / 17.2, bay = (x, ww, hh) => { d.f(x, 0, ww, hh, '#141417'); d.f(x, hh, ww, .06, 'rgba(255,255,255,.05)'); };
  bay(1.3 * s, 5.2 * s, 5.3); bay(7.0 * s, 4.2 * s, 5.3);
  /* zócalo de mármol café */
  for (let x = 0; x < w; x += .62) d.f(x, -1, .6, 2.33, ['#86644e', '#74543f', '#8f6e58', '#6b4c3a'][(d.R() * 4) | 0]); d.f(0, .66, w, .03, 'rgba(0,0,0,.3)'); d.f(0, 1.33, w, .04, 'rgba(0,0,0,.4)');
  /* cortinas y portón dorados */
  d.sh(2.5 * s, 0, 2.9 * s, 3.3, GO); d.f(7.25 * s, 0, 3.7 * s, 3.45, GO); for (const q of [.25, .5, .75]) d.f((7.25 + 3.7 * q) * s - .02, 0, .04, 3.45, 'rgba(0,0,0,.35)'); for (const q of [.35, .7]) d.f(7.25 * s, 3.45 * q, 3.7 * s, .04, 'rgba(0,0,0,.3)');
  d.f(7.9 * s, 3.75, 2.4 * s, 1.4, '#26262a'); d.t('★ STAR', 9.1 * s, 4.45, .32, '#8c8c90', { mw: 2.1 * s, lit: '#ffe9b0' });
  d.sh(12.0 * s, 0, 1.5 * s, 3.2, GO); d.f(13.8 * s, 1.33, 3.0 * s, 2.3, '#101012'); d.bars(13.8 * s, 1.33, 3.0 * s, 2.3, GO, .22);
  for (let x = .5; x < w; x += w / 5.2) { d.f(x, h - .34, .3, .16, '#a08a4a'); d.lit(x, h - .36, .3, .2, '#ffd98a'); } d.f(0, h - .16, w, .16, '#0e0e10');
}
function pFerre(d, w, h) {
  const YE = '#f4c81e', gf = 3.5, CAN = ['#e8e8e8', '#d93a2b', '#f4c81e', '#2c6fc0', '#f0f0f0', '#3a9a4c'];
  d.f(0, -1, w, h + 1, '#efeee8'); d.n(0, 0, w, h, 3, ['rgba(90,86,80,.07)'], .05, .25);
  /* local: cortina a la izquierda y estantes de pintura a la derecha */
  d.sh(.6, 0, 2.2, 2.9, '#e2e2de'); d.g(3.4, 0, w - 3.85, gf - .35, '#3c3a36', '#1b1a18'); d.lit(3.4, 0, w - 3.85, gf - .35, 'rgba(255,236,190,.7)');
  for (let y = .25; y < gf - 1; y += .55) for (let x = 3.6; x < w - .8; x += .34) d.f(x, y, .26, .36, CAN[(d.R() * 6) | 0]);
  for (const x of [0, 2.95, w - .45]) { d.f(x, -1, .45, gf + 1, YE); d.f(x + .45, 0, .04, gf, 'rgba(0,0,0,.25)'); }
  /* franja de la marca de pinturas */
  d.f(0, gf, w, .5, '#3a3a3c'); for (let q = 0; q < 6; q++) d.el(.8 + q * .55, gf + .25, .17, .17, CAN[(q + 1) % 6]);
  d.f(0, gf + .5, w, 1.0, YE); d.t('Pintuco', w * .3, gf + 1.0, .5, '#d2232a', { it: 1, wt: '900', ff: 'Georgia, "Times New Roman", serif', mw: w * .42, lit: '#ff4a40' });
  for (let q = 0; q < 4; q++) d.f(w * .62 + q * .5, gf + .62 + q * .12, 1.6, .12, ['#d93a2b', '#2c6fc0', '#3a9a4c', '#f08a24'][q]);
  /* piso alto, y el aviso de la ferretería sobre el alero */
  const y1 = Math.max(gf + 2.6, h - 1.25); d.gl(.8, gf + 1.9, w - 1.6, Math.max(.5, y1 - gf - 2.6), { c0: '#8fa2ac', c1: '#4a5a62', m: 1.2, fr: '#f4f4f0' }); d.f(.6, y1 - .6, w - 1.2, .26, YE); d.f(.6, y1 - .64, w - 1.2, .05, 'rgba(0,0,0,.25)');
  d.f(0, y1, w, h - y1, '#f6f5f0'); d.f(0, y1 - .05, w, .06, 'rgba(0,0,0,.25)'); d.t('FERREINOX', w / 2, (y1 + h) / 2, Math.min(.72, (h - y1) * .6), '#d2232a', { wt: '900', mw: w - .6, lit: '#ff3a34' });
}
function pHaceb(d, w, hh) {   /* hh incluye la valla de 2,6 m sobre la cubierta */
  const h = hh - 2.6, LG = '#a9c632';
  d.f(0, -1, w, h + 1, '#2b2d2f'); d.gl(.3, .1, w - .6, 3.0, { c0: '#3c4a52', c1: '#0f1418', m: (w - .6) / 4, mw: .06, fr: '#0b0c0d', lit: 'rgba(255,246,225,.8)' });
  for (let q = 0; q < 4; q++) d.f(.6 + q * (w - 1.2) / 4, .18, .7, 1.5, ['#e6e6e6', '#c9ccd0', '#f2f2f2', '#9aa0a6'][q]);   /* neveras y estufas */
  d.f(0, 3.2, w, 1.25, LG); d.poly([[0, 3.2], [w * .55, 3.2], [0, 4.45]], '#93b024'); d.f(0, 3.15, w, .06, 'rgba(0,0,0,.35)');
  for (let y = 4.75; y < h - .5; y += .16) d.f(.4, y, w - .8, .05, 'rgba(0,0,0,.4)'); d.f(0, h - .2, w, .2, '#1a1b1c');
  d.f(0, h, w, .3, '#1c1d1e'); d.g(0, h + .3, w, 2.3, '#6f8a2a', '#55701f'); d.poly([[0, h + .3], [w * .5, h + .3], [w * .3, h + 2.6], [0, h + 2.6]], '#4a5f1c'); d.f(0, h + 2.52, w, .08, '#c9d86a');
  d.f(w * .06, h + .6, w * .5, .4, '#f2f2ee'); d.t('Punto de venta', w * .31, h + .8, .16, '#2a2a2a', { mw: w * .46 });
  d.f(w * .6, h + 1.2, w * .34, .7, '#f6f6f2'); d.t('Haceb', w * .77, h + 1.55, .3, '#1a1a1a', { wt: '900', mw: w * .3, lit: '#ffffff' });
}
/* un paño del mural del parqueadero: colores y motivos parecidos (fauna, un rostro, pájaros), no una copia */
function mural(d, x, y, w, h, k) {
  d.clip(x, y, w, h, () => {
    if (k % 3 === 0) { d.f(x, y, w, h, '#2f9c8a'); for (let q = 0; q < 7; q++) { const yy = y + q * h / 6; d.poly([[x, yy], [x + w * .25, yy + h * .1], [x + w * .5, yy], [x + w * .75, yy + h * .1], [x + w, yy], [x + w, yy - h * .08], [x + w * .75, yy + h * .02], [x + w * .5, yy - h * .08], [x + w * .25, yy + h * .02], [x, yy - h * .08]], ['#7fd0a0', '#e86a8a', '#f2e6c0', '#3a6fb0'][q % 4]); }
      d.el(x + w * .56, y + h * .4, w * .3, h * .36, '#4a2c1e'); d.el(x + w * .6, y + h * .62, w * .2, h * .22, '#5a3826'); d.el(x + w * .66, y + h * .58, w * .1, h * .12, '#2a1a14'); d.el(x + w * .7, y + h * .64, w * .02, h * .025, '#e8e2d0'); }
    else if (k % 3 === 1) { d.f(x, y, w, h, '#c8323a'); for (let q = 0; q < 60; q++) d.el(x + d.R() * w, y + d.R() * h, .05, .05, '#f0b0b0');
      d.el(x + w * .5, y + h * .55, w * .34, h * .44, '#2a1c1a'); d.el(x + w * .5, y + h * .46, w * .24, h * .36, '#b98468'); d.el(x + w * .4, y + h * .52, w * .045, h * .028, '#2a1a16'); d.el(x + w * .6, y + h * .52, w * .045, h * .028, '#2a1a16'); d.el(x + w * .5, y + h * .3, w * .07, h * .03, '#8a3a3a');
      for (let q = 0; q < 7; q++) d.el(x + w * (.26 + q * .08), y + h * (.84 + (q % 2) * .05), w * .05, h * .07, ['#f2f2f0', '#f0c8d8', '#e8e0b0'][q % 3]); }
    else { d.f(x, y, w, h, '#3a5fb8'); for (let q = 0; q < 6; q++) d.poly([[x + d.R() * w, y + d.R() * h], [x + d.R() * w, y + d.R() * h], [x + d.R() * w, y + d.R() * h]], ['#7f6fd0', '#e8a0c0', '#5fc0d8', '#f2e0a0'][q % 4]);
      d.el(x + w * .3, y + h * .62, w * .16, h * .16, '#f0c830'); d.poly([[x + w * .12, y + h * .64], [x + w * .2, y + h * .7], [x + w * .2, y + h * .58]], '#e87a20'); d.el(x + w * .27, y + h * .66, w * .02, h * .022, '#1a1a1a');
      d.el(x + w * .64, y + h * .36, w * .26, h * .3, '#3f9a4a'); d.el(x + w * .6, y + h * .42, w * .12, h * .14, '#f0d040'); d.el(x + w * .58, y + h * .43, w * .035, h * .04, '#1a1a1a'); d.poly([[x + w * .36, y + h * .3], [x + w * .5, y + h * .4], [x + w * .5, y + h * .24]], '#e8e0c8'); }
  });
}
function pParq(d, w, h) {
  d.f(0, -1, w, h + 1, '#19191b');
  const pier = (x, ww, yel) => { d.f(x, -1, ww, h + 1, '#222224'); for (let y = 0; y < h; y += .12) d.f(x, y, ww, .02, 'rgba(255,255,255,.05)');
    if (yel) d.clip(x, 0, ww, h - .7, () => { for (let q = -6; q < 8; q++) d.poly([[x - 1, q * .9], [x + ww + 1, q * .9 + ww + 2], [x + ww + 1, q * .9 + ww + 2.45], [x - 1, q * .9 + .45]], '#f0b81a'); });
    d.f(x + ww * .26, .5, ww * .48, h - 1.5, '#f2c21c'); d.t('PARQUEADERO', x + ww / 2, h / 2 - .25, ww * .3, '#141414', { rot: Math.PI / 2, mw: h - 1.8, lit: '#ffd84a' }); };
  pier(0, .9, false);
  /* entrada: hueco oscuro y, al fondo, el muro de franjas amarillas y negras con su puerta */
  const ex = .9, ew = Math.min(4.2, w * .32); d.g(ex, 0, ew, h - .7, '#1b1b1d', '#0c0c0d'); d.f(ex, -1, ew, 1, '#3a3a3c');
  d.clip(ex + .15, 0, ew * .62, 3.2, () => { d.f(ex, 0, ew, 3.2, '#151516'); for (let q = -4; q < 6; q++) d.poly([[ex + q * 1.05, 0], [ex + q * 1.05 + .52, 0], [ex + q * 1.05 + 2.1, 3.2], [ex + q * 1.05 + 1.58, 3.2]], '#f0b81a'); }); d.f(ex + ew * .22, 0, .9, 2.1, '#1a1a1c');
  d.f(ex + ew * .68, .15, ew * .28, .9, 'rgba(180,186,192,.45)'); d.f(ex + ew * .72, 1.0, ew * .2, .4, 'rgba(120,140,160,.4)');   /* un carro al fondo */
  /* muro del mural: paños entre machones negros */
  const mx = ex + ew, mw = w - mx - 1.3, np = Math.max(1, Math.round(mw / 3.1)), pw = mw / np;
  d.f(mx, -1, mw, 1.55, '#1d1d20'); for (let k = 0; k < np; k++) mural(d, mx + k * pw + .16, .55, pw - .32, h - 1.45, k + (np < 3 ? 1 : 0)); d.scr(mx, 0, mw, .55, Math.round(mw * 1.6));
  for (let k = 0; k <= np; k++) d.f(mx + k * pw - .16, -1, .32, h + .3, '#1b1b1d');
  d.f(0, h - .7, w, .7, '#1c1c1e'); d.f(0, h - .75, w, .05, 'rgba(255,255,255,.07)'); for (let x = mx + .4; x < mx + mw; x += 1.1) d.f(x, h - .95, .22, .22, '#1c1c1e');
  pier(w - 1.3, 1.3, true);
}
const brick = (d, x, y, w, h) => { d.f(x, y, w, h, '#9c6048'); d.n(x, y, w, h, 5, ['rgba(70,34,22,.16)', 'rgba(196,130,100,.16)', 'rgba(120,70,52,.14)'], .25, .7); for (let yy = y; yy < y + h; yy += .5) d.f(x, yy, w, .04, 'rgba(60,30,20,.12)'); d.f(x, -1, w, 5.4, 'rgba(150,62,40,.5)'); d.f(x, h - .22, w, .22, '#6e3e2c'); };
const plaque = (d, x, n) => { d.f(x, 4.3, 1.9, 1.05, '#8fa0b0'); d.f(x, 4.3, 1.9, .06, 'rgba(0,0,0,.3)'); d.t('ENTRADA', x + .95, 5.03, .22, '#1c2630', { mw: 1.7 }); d.t(n, x + .95, 4.63, .3, '#1c2630'); };
/* Fiducentro, en tres tramos: cuerpo occidental (locales y entrada 7), atrio de vidrio, cuerpo oriental (entrada 9 y muro ciego) */
function pFiduA(d, w, h) {
  brick(d, 0, -1, w, h + 1); const x0 = Math.max(.6, w - 13.5);
  d.gl(x0, .3, 9.6, 2.9, { c0: '#4a5a62', c1: '#161c20', m: 1.6, fr: '#3a2c24', lit: 'rgba(255,236,196,.7)' }); d.f(x0 - .2, 3.3, 10, .58, '#2a2422'); d.t('PAPELERÍA ROMA', x0 + 2.5, 3.59, .3, '#f0ece4', { mw: 4.4, lit: '#fff4e0' }); d.t('PAPELERÍA ROMA', x0 + 7.4, 3.59, .3, '#f0ece4', { mw: 4.4, lit: '#fff4e0' });
  d.gl(x0 + 10.2, .2, 2.7, 3.3, { c0: '#3a4a52', c1: '#0e1316', m: .9, fr: '#5a4a3a' }); plaque(d, x0 + 10.4, '7');
  d.gl(Math.max(.8, x0 - 4), 7.6, Math.min(w - 1.6, 16.5), 2.0, { c0: '#70868e', c1: '#2e3c40', m: 2.2, fr: '#6a3e2c' });
  if (x0 > 6) { d.gl(1.2, .3, x0 - 2.4, 2.9, { c0: '#4a5a62', c1: '#161c20', m: 1.7, fr: '#3a2c24', lit: 'rgba(255,236,196,.55)' }); d.f(1.0, 3.3, x0 - 2.0, .5, '#e8e2d2'); }
}
function pFiduB(d, w, h) {
  d.f(0, -1, w, h + 1, '#3a3c40'); d.g(0, 5.0, w, h - 6.9, '#55585c', '#2a2c2f');
  /* cerchas blancas y cubierta metálica */
  for (let x = 0; x < w; x += 2.3) { d.poly([[x, 5.0], [x + .12, 5.0], [x + 2.3, h - 1.9], [x + 2.18, h - 1.9]], 'rgba(235,235,230,.55)'); d.poly([[x + 2.3, 5.0], [x + 2.18, 5.0], [x, h - 1.9], [x + .12, h - 1.9]], 'rgba(235,235,230,.35)'); d.f(x, 5.0, .1, h - 6.9, 'rgba(235,235,230,.4)'); }
  d.f(0, h - 1.9, w, 1.5, '#c9cbcc'); for (let x = 0; x < w; x += .5) d.f(x, h - 1.9, .04, 1.5, 'rgba(0,0,0,.15)'); d.f(0, h - .4, w, .4, '#2f5fa8');
  /* zócalo blanco y vidriera con los avisos del salón */
  d.f(0, -1, w, 2.3, '#eeeeea'); d.gl(.5, 1.35, w - 1, 3.5, { c0: '#7c949e', c1: '#2c3a40', m: 2.6, mw: .08, fr: '#d9d9d5', lit: 'rgba(255,238,200,.6)' });
  d.f(.5, 2.2, w - 1, .55, '#1f58c8'); d.t('SALÓN CAFETERO', w * .3, 2.47, .3, '#ffffff', { mw: w * .3, lit: '#bcd4ff' }); d.t('SALÓN CAFETERO', w * .76, 2.47, .3, '#ffffff', { mw: w * .3, lit: '#bcd4ff' });
  d.f(.6, 1.4, 3.6, .8, '#5a3a22'); for (let q = 0; q < 16; q++) d.el(.9 + d.R() * 3, 1.55 + d.R() * .5, .14, .11, ['#b82a20', '#3f7a32', '#7a1c16'][q % 3]);
  d.t('FIDUCENTRO', w * .52, 3.5, .36, 'rgba(255,255,255,.85)', { mw: w * .34, lit: '#ffffff' }); d.f(w * .62, -1, .8, 6.9, '#d9cfae'); d.f(w * .62 + .8, -1, .05, 6.9, 'rgba(0,0,0,.3)');
}
function pFiduC(d, w, h) {
  brick(d, 0, -1, w, h + 1);
  d.gl(1.0, .2, 5.4, 3.3, { c0: '#45555c', c1: '#12181b', m: 1.35, fr: '#6a5a3a', lit: 'rgba(255,236,196,.6)' }); plaque(d, 2.2, '9');
  d.gl(6.9, .9, 3.8, 2.3, { c0: '#55656c', c1: '#1a2125', m: 1.9, fr: '#efefe9', lit: 'rgba(255,236,196,.6)' }); d.f(6.7, 3.3, 4.2, .58, '#f1ede4'); d.t('ZAPATOS', 8.8, 3.59, .32, '#e2622a', { mw: 3.8, lit: '#ff8a4a' });
  /* ventana corrida y mirador en punta */
  d.gl(1.6, 7.4, 6.2, 1.9, { c0: '#8fa2a8', c1: '#3a474b', m: 2.07, fr: '#6a3e2c' });
  d.poly([[7.8, 7.4], [11, 7.4], [11, 9.6], [9.4, 11], [7.8, 9.6]], '#3c484c'); d.poly([[7.8, 9.6], [9.4, 11], [11, 9.6], [11, 9.95], [9.4, 11.35], [7.8, 9.95]], '#7a4632'); d.f(9.37, 7.4, .06, 3.6, '#7a4632');
  if (w > 18) { d.f(w * .62, 6.4, .36, 2.9, '#7a4632'); d.f(w * .62 - .1, 9.3, .56, .2, '#2a2a2c'); d.f(w * .86, 1.3, .7, .3, '#b8b0a0'); }
}
const pCenefa = txt => (d, w, h) => { d.f(0, -1, w, h + 2, '#43b02a'); d.f(0, h - .13, w, .13, '#f4f4f0'); d.f(0, 0, w, .07, '#f08a1e'); if (txt) d.t(txt, w / 2, h * .46, h * .5, '#ffffff', { wt: '900', mw: w * .4, lit: '#ffffff' }); };
function pTotem(d, w, h) {
  d.f(0, -1, w, h + 2, '#2f8f2a'); d.f(.12, h - 1.9, w - .24, 1.75, '#43b02a'); d.t('BIOMAX', w / 2, h - 1.02, .3, '#ffffff', { mw: w - .4, wt: '900', lit: '#ffffff' });
  ['CORRIENTE', 'EXTRA', 'ACPM'].forEach((s, k) => { const y = h - 3.3 - k * 1.3; d.f(.12, y, w - .24, 1.15, '#101214'); d.t(s, w / 2, y + .86, .15, '#e8e8e8', { mw: w - .4 }); d.t(['15.890', '21.450', '10.720'][k], w / 2, y + .4, .32, '#ffd23a', { mw: w - .4, lit: '#ffd23a' }); });
}

/* ───────── antes de la ciudad: alturas, colores y qué muro lleva cada fachada ───────── */
export function prepAvenida() {
  W.bPlain = W.bPlain || new Map(); const B = (x, y) => findBld(x, y, 7), I = AV.ids;
  /* al occidente de la calle 21 el mapa traía cinco torres (27 a 51 m): son una bodega de dos pisos, la vitrina de Suzuki y los locales de motos */
  I.bodega = fix(B(2611, 3040), 8.5, [214, 212, 204], 0); I.suzuki = fix(B(2651, 3034), 9, [226, 226, 222], 0);
  fix(B(2631, 3054), 8, [198, 198, 192], 0); fix(B(2640, 3076), 7.5, [205, 205, 200], 0); fix(B(2652, 3075), 7, [150, 152, 156], 0); fix(B(2654, 3101), 7.5, [210, 206, 196], 0);
  /* la marquesina de la bomba deja de ser un bloque macizo: se dibuja aparte */
  { const b = B(2703, 3037); if (b >= 0) { AV.eds = ringOf(b); W.bHide[b] = 1; } }
  I.tienda = fix(B(2712, 3047), 0, [236, 234, 226], 0);
  I.caldas = fix(B(2739, 3043), 0, [218, 205, 164], 0);
  I.cafA = fix(B(2753, 3030), 5.2, [72, 50, 42], 0); I.cafB = fix(B(2761, 3024), 5.2, [72, 50, 42], 0);
  I.made = fix(B(2785, 3030), 8.2, [226, 84, 44], 0); I.torre = fix(B(2791, 3030), 10, [60, 60, 64], 0); I.reja = fix(B(2797, 3029), 6.5, [54, 54, 58], 0); I.muscle = fix(B(2809, 3028), 6.8, [54, 54, 58], 0);
  I.negro = fix(B(2829, 3028), 9.2, [34, 34, 38], 0); I.ferre = fix(B(2837, 3022), 7.6, [236, 234, 226], 0); I.haceb = fix(B(2846, 3015), 7.8, [52, 54, 56], 0); I.parq = fix(B(2853, 3019), 4.8, [40, 40, 42], 0);
  I.fidu = fix(B(2926, 3052), 0, [158, 96, 74], 0);
  widen(I.negro, I.muscle, 2816.5, 3027);
  face(I.bodega, 2610.5, 3030.5, pBodega); face(I.suzuki, 2646, 3026, pSuzuki); face(I.suzuki, 2663.5, 3025, pSuzukiEsq); face(I.suzuki, 2666, 3035, pSuzukiLado, { lo: .75 });
  face(I.tienda, 2719.5, 3025.5, pEds); face(I.tienda, 2706.5, 3054, pEds, { lo: .75 });
  face(I.caldas, 2735.5, 3017.5, pCaldas);
  face(I.cafA, 2752, 3022.5, pCafetal(0), { awn: 1 }); face(I.cafB, 2759, 3013.5, pCafetal(0), { awn: 1 }); face(I.cafB, 2764.5, 3027, pCafetal(1), { awn: 1 });
  face(I.made, 2783, 3010.5, pMade); face(I.made, 2781, 3030.5, pMadeLado, { lo: .75 }); face(I.torre, 2789, 3010, pTorre); face(I.reja, 2795.5, 3009.5, pReja); face(I.muscle, 2807, 3008, pMuscle);
  face(I.negro, 2822.5, 3008, pNegro); face(I.ferre, 2835.5, 3008.5, pFerre); face(I.haceb, 2843, 3007.5, pHaceb, { up: 2.6 }); face(I.parq, 2852.5, 3003, pParq, { ext: 1.6 });
  face(I.fidu, 2911, 2995.5, [pFiduA, pFiduB, pFiduC], { cut: [0, .293, .643, 1] });
  /* los demás muros de estos edificios (culatas y costados) quedan lisos, sin las ventanas genéricas */
  for (const k in I) if (I[k] >= 0) W.bPlain.set(I[k], -1);
  AV.ready = true;
}

/* ───────── mallas ───────── */
const V3 = p => new THREE.Vector3(p[0], p[2], -p[1]);
function quad(g, a, b, c, d, mat, cast) { const geo = new THREE.BufferGeometry().setFromPoints([V3(a), V3(b), V3(c), V3(d)]); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.castShadow = !!cast; m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m); return m; }
/* caja apoyada en z0, con su lado w a lo largo del rumbo yaw (radianes, del este hacia el norte) */
function box(g, x, y, z0, w, dp, h, yaw, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), mat); m.position.set(x, z0 + h / 2, -y); m.rotation.y = yaw; m.castShadow = true; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); return m; }

/* estación de servicio: marquesina sobre columnas, islas con surtidores, tótem de precios y patio de concreto */
function eds(grp, Q, mats) {
  if (!AV.eds) return; let P = AV.eds.P; if (!AV.eds.ccw) P = P.slice().reverse(); const n = P.length; let cx = 0, cy = 0, zg = -1e9; for (const p of P) { cx += p[0] / n; cy += p[1] / n; zg = Math.max(zg, gz(p[0], p[1])); }
  const z0 = zg + 5.1, z1 = zg + 6.0;
  quad(grp, [P[0][0], P[0][1], z1], [P[1][0], P[1][1], z1], [P[2][0], P[2][1], z1], [P[3 % n][0], P[3 % n][1], z1], mats.top, true); quad(grp, [P[0][0], P[0][1], z0], [P[1][0], P[1][1], z0], [P[2][0], P[2][1], z0], [P[3 % n][0], P[3 % n][1], z0], mats.soff);
  for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1, nx = ey / l, ny = -ex / l; Q.push({ p0: [a[0] + nx * .03, a[1] + ny * .03], p1: [b[0] + nx * .03, b[1] + ny * .03], z0, z1, paint: pCenefa(ny < -.7 || nx < -.7 ? 'BIOMAX' : null), below: 0, w: l, h: z1 - z0 }); }
  for (const p of P) { const x = p[0] + (cx - p[0]) * .3, y = p[1] + (cy - p[1]) * .3; box(grp, x, y, gz(x, y) - .2, .5, .5, z0 - gz(x, y) + .2, 0, mats.green); }
  /* islas, paralelas al lado más largo */
  const e0 = [P[1][0] - P[0][0], P[1][1] - P[0][1]], e1 = [P[2][0] - P[1][0], P[2][1] - P[1][1]], lg = Math.hypot(e0[0], e0[1]) >= Math.hypot(e1[0], e1[1]) ? e0 : e1, ll = Math.hypot(lg[0], lg[1]) || 1, tx = lg[0] / ll, ty = lg[1] / ll, yaw = Math.atan2(ty, tx);
  for (const sd of [-1, 1]) { const ix = cx - ty * 3.4 * sd, iy = cy + tx * 3.4 * sd, zi = gz(ix, iy); box(grp, ix, iy, zi, 5.2, 1.1, .2, yaw, mats.white);
    for (const o of [-1.4, 1.4]) { const px = ix + tx * o, py = iy + ty * o; box(grp, px, py, zi + .2, .9, .45, 1.55, yaw, mats.white); box(grp, px, py, zi + 1.75, .96, .5, .32, yaw, mats.green); box(grp, px, py, zi + .95, .6, .47, .42, yaw, mats.dark); } }
  /* tótem en la esquina de la calle 21, de canto a la avenida */
  { const tx0 = 2688.4, ty0 = 3025.6, zt = gz(tx0, ty0), ux = .11, uy = .994, w = 1.7, hT = 8.2, zb = zt + 2.4;
    for (const o of [-.62, .62]) box(grp, tx0 + ux * o, ty0 + uy * o, zt, .2, .2, 2.5, Math.atan2(uy, ux), mats.green); box(grp, tx0, ty0, zb, w, .3, hT, Math.atan2(uy, ux), mats.green);
    const a = [tx0 + ux * w / 2, ty0 + uy * w / 2], b = [tx0 - ux * w / 2, ty0 - uy * w / 2], off = (p, s) => [p[0] - uy * .165 * s, p[1] + ux * .165 * s];
    Q.push({ p0: off(a, 1), p1: off(b, 1), z0: zb, z1: zb + hT, paint: pTotem, below: 0, w, h: hT }, { p0: off(b, -1), p1: off(a, -1), z0: zb, z1: zb + hT, paint: pTotem, below: 0, w, h: hT }); }
  /* patio de concreto, tendido sobre el terreno */
  { const A = [2684.4, 3022.5], Bq = [2722.6, 3018.3], C = [2726.4, 3054], D = [2688.3, 3058], N = 10, pos = [], uv = [], idx = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, x = (A[0] * (1 - u) + Bq[0] * u) * (1 - v) + (D[0] * (1 - u) + C[0] * u) * v, y = (A[1] * (1 - u) + Bq[1] * u) * (1 - v) + (D[1] * (1 - u) + C[1] * u) * v; pos.push(x, gz(x, y) + .07, -y); uv.push(x / 6, y / 6); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i; idx.push(q, q + 1, q + N + 2, q, q + N + 2, q + N + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mats.conc); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 2; grp.add(m); }
}

export function buildAvenida() {
  if (!AV.ready) return; const grp = new THREE.Group(); grp.name = 'avenida-30-agosto';
  const concT = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), R = rnd(77); c.fillStyle = '#9d9c97'; c.fillRect(0, 0, 256, 256); for (let k = 0; k < 2600; k++) { c.fillStyle = R() < .5 ? 'rgba(50,50,52,.10)' : 'rgba(235,233,226,.10)'; const s = 1 + R() * 4; c.fillRect(R() * 256, R() * 256, s, s); } for (let k = 0; k < 7; k++) { const x = R() * 256, y = R() * 256, g = c.createRadialGradient(x, y, 1, x, y, 14 + R() * 26); g.addColorStop(0, 'rgba(30,30,32,.28)'); g.addColorStop(1, 'rgba(30,30,32,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); } c.strokeStyle = 'rgba(50,50,52,.35)'; c.lineWidth = 2; c.strokeRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  const mats = { green: new THREE.MeshStandardMaterial({ color: 0x2f8f2a, roughness: .6 }), white: new THREE.MeshStandardMaterial({ color: 0xe9e9e5, roughness: .7 }), dark: new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: .5 }),
    top: new THREE.MeshStandardMaterial({ color: 0xc9cdca, roughness: .7, side: THREE.DoubleSide }), soff: new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .8, side: THREE.DoubleSide, emissive: 0xfff2d6, emissiveIntensity: 0 }),
    conc: new THREE.MeshStandardMaterial({ map: concT, roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), awn: new THREE.MeshStandardMaterial({ color: 0xf0f0ec, roughness: .8, side: THREE.DoubleSide }), back: new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: .9 }) };
  mats.soff.userData.night = .55;
  /* 1. dónde cuelga cada fachada */
  const Q = [];
  for (const f of AV.fac) {
    const R0 = ringOf(f.b); let a = R0.P[f.k], b = R0.P[(f.k + 1) % R0.P.length]; if (!R0.ccw) { const t = a; a = b; b = t; }
    const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1, tx = ex / l, ty = ey / l, nx = ty, ny = -tx, o = f.o, ext = o.ext || 0, zt = W.bZ1[f.b] + (o.up || 0);
    const g0 = gz(a[0] + nx * 1.2, a[1] + ny * 1.2), g1 = gz(b[0] + nx * 1.2, b[1] + ny * 1.2), zs = (g0 + g1) / 2, paints = Array.isArray(f.paint) ? f.paint : [f.paint], cut = o.cut || [0, 1], L = l + ext;
    paints.forEach((paint, i) => { const u0 = cut[i] * L, u1 = cut[i + 1] * L; Q.push({ p0: [a[0] + tx * u0 + nx * .14, a[1] + ty * u0 + ny * .14], p1: [a[0] + tx * u1 + nx * .14, a[1] + ty * u1 + ny * .14], z0: zs, z1: zt, paint, below: .8, w: u1 - u0, h: zt - zs, k: o.lo }); });
    if (o.up) box(grp, (a[0] + b[0]) / 2 - nx * .02, (a[1] + b[1]) / 2 - ny * .02, zt - o.up - .1, l, .2, o.up + .1, Math.atan2(ty, tx), mats.back);   /* respaldo de la valla */
    if (o.awn) { const z = zs + 2.98, p = (q, d, zz) => [q[0] + nx * d, q[1] + ny * d, zz]; quad(grp, p(a, .1, z), p(b, .1, z), p(b, 1.3, z - .34), p(a, 1.3, z - .34), mats.awn, true); }
    if (ext) box(grp, b[0] + tx * ext / 2 - nx * .1, b[1] + ty * ext / 2 - ny * .1, zs - .5, ext, .3, zt - zs + .5, Math.atan2(ty, tx), mats.back);
  }
  eds(grp, Q, mats);
  /* 2 y 3. el lienzo (4096 × 2048) con todas las fachadas y su malla */
  const A = atlas(Q, 4096, 2048); grp.add(A.mesh);
  AV.canvas = A.canvas; AV.scale = A.scale; AV.n = Q.length; TRK.nightMats = (TRK.nightMats || []).concat([A.mat, mats.soff]); G.scene.add(grp);
}
