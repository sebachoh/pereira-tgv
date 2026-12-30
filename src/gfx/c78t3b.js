/* Carreras 7.ª y 8.ª, tramo 3 (segunda parte): carrera 7.ª de la calle 21 a la 25 y carrera 8.ª de la calle 20 a la 25. Street View de marzo de 2024.
   · Carrera 7.ª hasta la calle 24: adoquín gris, un carril y parqueo a la derecha, bolardos negros. Las ópticas de la 21 a la 23, la casa colonial blanca,
     el casino art déco, La Niña, Davivienda, el edificio del arcoíris, la torre blanca de la escalinata y el mercado artesanal del lote de la calle 24.
   · Carrera 8.ª hasta la 24: adoquín de dos carriles. Banco de Occidente, la torre blanca de los balcones azules, la Abadía Plaza, la academia de idiomas,
     Monarca, el hotel El Lago 1, Coomeva y la Posada de Don Quijote.
   · De la 24 a la 25, junto al Parque El Lago: concreto, carril «SOLO BUS» del Megabús pegado a la estación y los demás carriles aparte; en la 7.ª la iglesia
     del Claret con la torre del reloj; en la 8.ª la iglesia Avivamiento, Aladdin y Pollos Mario.
   El parque y las dos estaciones ya eran de lago.js y megabus.js.
   El lote del mercado lo trae el mapa con un edificio de 19 m; en las fotos es un lote con carpas, y así va.
   Estimado: las alturas en metros, el fondo de las casas que el mapa no trae, los letreros que no se alcanzan a leer (van por su oficio), y las fachadas de la
   carrera 7.ª de la esquina oriental de la calle 23 (x 2559-2570), que en las fotos quedaron tapadas. */
import { W } from '../world.js';
import { tramo, A, N, S, K, rgb, enF, caja, barra, tubo, disco, gt, pie, sucia, local, letrero, ventanas } from './carreras78.js';

const ROPA = ['#c83a4a', '#2f5fb0', '#e8e4da', '#1c1c20', '#e0b030', '#d87aa8'], VAR = ['#e0b030', '#c83a4a', '#3f8fd0', '#3f9a5a', '#e8e4da', '#d87a3a'], LENTE = ['#e8e8ec', '#26262a', '#c8ccd4', '#3f6fb0', '#e8e4da'];
const G2 = { c0: '#5a6870', c1: '#1c2329', fr: '#3a3e42', lit: 'rgba(255,226,180,.5)' }, g = (m, x) => Object.assign({}, G2, { m }, x || {});
const fondo = (d, w, h, c) => d.f(0, -1.2, w, h + 1.2, c), locales = (d, w, n, cols, hh) => { for (let k = 0; k < n; k++) local(d, w * (k + .06) / n, 0, w * .88 / n, hh || 2.6, cols); };
const media = (x, y, rx, ry, n) => Array.from({ length: (n || 14) + 1 }, (_, i) => { const t = i / (n || 14) * Math.PI; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
const ojiva = (x, y, r, a) => [[x - r, y], [x - r, y + a], [x - r * .82, y + a + r * .75], [x - r * .45, y + a + r * 1.35], [x, y + a + r * 1.8], [x + r * .45, y + a + r * 1.35], [x + r * .82, y + a + r * .75], [x + r, y + a], [x + r, y]];

/* ───────── carrera 7.ª ───────── */
/* el casino: art déco blanco con molduras de rojo ladrillo, ventanas de punta redonda y ojos de buey */
function pDeco(d, w, h) { fondo(d, w, h, '#e6e3da'); const rj = '#a8503a', f = Math.max(2, Math.round((h - 3.7) / 3)), hf = (h - 3.9) / f, n = Math.max(3, Math.round(w / 2.9)), m = w / n;
  for (let j = 0; j < f; j++) { const y = 3.9 + j * hf; for (let k = 0; k < n; k++) { const x = m * (k + .5); if ((k + j) % 3 === 2) { d.el(x, y + hf * .55, .72, .72, rj); d.el(x, y + hf * .55, .56, .56, '#2a3238'); d.f(x - .56, y + hf * .55 - .03, 1.12, .06, '#e6e3da'); } else { d.f(x - .72, y + .55, 1.44, hf - 1.5, rj); d.poly(media(x, y + hf - .96, .72, .55), rj); d.gl(x - .58, y + .65, 1.16, hf - 1.6, g(.58, { fr: '#e6e3da' })); d.poly(media(x, y + hf - .96, .58, .42), '#2a3238'); d.bars(x - .58, y + .65, 1.16, .8, '#e8e4da', .14); } } d.f(0, y + .1, w, .2, rj); }
  d.f(0, h - .45, w, .45, rj); d.f(0, h - .62, w, .1, '#c9c4b8'); d.f(0, -1.2, w, 4.9, '#efece4'); d.f(0, 2.75, w, .95, '#1c1a1c'); d.t('CASINO', w * .5, 3.22, .7, '#e8c860', { ff: 'Georgia, serif', it: 1, mw: w * .6, lit: '#ffe27a' }); for (let q = .2; q < w; q += .45) d.el(q, 3.63, .05, .05, '#fff2b0');
  for (let k = 0; k < n; k++) { const x = m * k + .25; d.sh(x, 0, m - .5, 2.6, '#e4e1da'); for (let q = 0; q < 6; q++) d.el(x + (m - .5) * (.2 + d.R() * .6), .5 + d.R() * 1.7, .16, .1, '#c8a24a'); } pie(d, w); }
/* muro crema ciego de la plazoleta, con cornisa de teja, seto y reja */
function pMuroCrema(d, w, h) { fondo(d, w, h, '#e4d6b4'); d.g(0, h - .5, w, .5, '#8a4a34', '#b0684a'); d.f(0, h - .66, w, .16, '#cbbb94'); for (let q = 0; q < w; q += 3.2) d.f(q, 0, .35, h - .6, '#d6c69e'); d.f(0, -1.2, w, 1.9, '#b8a884'); for (let q = 0; q < w * 26; q++) d.el(d.R() * w, d.R() * 1.7, .14 + d.R() * .14, .12 + d.R() * .1, ['#2f5a2c', '#3f7236', '#4f8a40', '#26481f'][(d.R() * 4) | 0]); d.bars(0, 0, w, 1.9, '#1c1c20', .16); d.f(0, 1.86, w, .06, '#1c1c20'); sucia(d, w, h, .8); }
/* La Niña y Ok Optic: bandas blancas y antepechos de gravilla, con el balcón corrido */
function pNina(d, w, h) { fondo(d, w, h, '#9a9a96'); const hf = (h - 3.8) / 2; for (let j = 0; j < 2; j++) { const y = 3.8 + j * hf; d.gl(.2, y + 1.05, w - .4, hf - 1.5, g(1.3)); d.f(0, y, w, .95, '#8d8c88'); d.n(0, y, w, .95, 60, ['rgba(50,50,50,.35)', 'rgba(250,250,245,.4)'], .03, .07); d.f(0, y + hf - .42, w, .42, '#f0f0ee'); d.bars(0, y + .95, w, .35, '#c8ccd0', .5); d.f(0, y + 1.28, w, .06, '#d4d8dc'); } d.t('OK OPTIC', w * .7, 3.8 + hf * .62, .55, '#ffffff', { wt: '900', mw: w * .4, lit: '#ffffff' });
  d.f(0, -1.2, w, 5, '#e4e4e0'); letrero(d, .15, 2.75, w * .6, .95, 'LA NIÑA', '#c8242a', '#f4d83a', 'HELADERÍA'); letrero(d, w * .65, 2.75, w * .33, .95, 'VISUAL', '#2a5aa8', '#ffffff', 'ÓPTICA'); local(d, .3, 0, w * .56, 2.6, ['#c8242a', '#e8d83a', '#e8e4da', '#c8242a']); d.f(w * .06, 0, .85, 1.9, '#c8242a'); d.t('Coca-Cola', w * .06 + .42, 1.55, .22, '#ffffff', { it: 1, mw: .8 }); local(d, w * .67, 0, w * .3, 2.6, LENTE); pie(d, w); }
/* Davivienda de la calle 23: piedra gris, pilastras ocres y frontón central */
function pDavi(d, w, h) { fondo(d, w, h, '#a9a7a1'); for (let y = 0; y < h; y += .5) d.f(0, y, w, .02, 'rgba(0,0,0,.18)'); d.f(0, h - .5, w, .5, '#c4a05a'); const n = Math.max(3, Math.round(w / 3.4)), m = w / n; for (let k = 0; k <= n; k++) d.f(clampo(m * k - .3, w), -1.2, .6, h + .6, '#c49a52'); for (let k = 0; k < n; k++) { d.gl(m * k + .5, 4.3, m - 1, h - 5.4, g(.9)); d.gl(m * k + .5, .3, m - 1, 2.4, g(1.1, { lit: 'rgba(255,240,214,.9)' })); } d.poly([[w * .3, h - 1.4], [w * .5, h - .05], [w * .7, h - 1.4]], '#d2ae6a'); d.poly([[w * .36, h - 1.3], [w * .5, h - .4], [w * .64, h - 1.3]], '#a9a7a1'); letrero(d, w * .08, 3, w * .84, 1, 'DAVIVIENDA', '#f2f2ee', '#d8242a'); pie(d, w); }
const clampo = (x, w) => Math.max(0, Math.min(w - .6, x));
/* el edificio de balcones redondos y bandas de arcoíris */
function pArco(d, w, h) { const C = ['#c8322e', '#e07a2a', '#e8c83a', '#3f9a4a', '#2f7ac0', '#4a3f9a', '#8a3a9a']; fondo(d, w, h, '#e6e4de'); const f = Math.round((h - 4) / 2.9), hf = (h - 4) / f; for (let k = 0; k < 7; k++) d.f(w * .04 + k * w * .045, 3.9, w * .046, h - 3.9, C[k]); for (let j = 0; j < f; j++) { const y = 4 + j * hf; d.gl(w * .42, y + .95, w * .54, hf - 1.35, g(.9)); d.g(w * .38, y, w * .62, .9, '#c4c2bc', '#f0eee8'); d.f(w * .38, y + .88, w * .62, .07, '#8a8c90'); } d.f(0, h - .4, w, .4, '#c9c6be'); d.f(0, -1.2, w, 5.1, '#2a2c34'); letrero(d, .1, 2.8, w * .55, .95, 'WASON CELL', '#26306a', '#ffffff', 'CELULARES'); letrero(d, w * .6, 2.8, w * .38, .95, 'tigo', '#1a3a8a', '#f0c83a'); locales(d, w, 2, ['#e8e8ec', '#26262a', '#3f8fd0', '#c8322a']); pie(d, w); }
/* gris y naranja con la fachada en dientes de sierra; abajo, Artesanías de Risaralda */
function pSierra(d, w, h) { fondo(d, w, h, '#8f9194'); const f = Math.max(3, Math.round((h - 4) / 2.9)), hf = (h - 4) / f, n = Math.round(w / 2.7), m = w / n; for (let j = 0; j < f; j++) for (let k = 0; k < n; k++) { const x = m * k, y = 4 + j * hf; d.poly([[x, y], [x + m * .62, y], [x + m * .62, y + hf - .1], [x, y + hf - .1]], '#7a7c80'); d.gl(x + m * .1, y + .85, m * .48, hf - 1.4, g(m * .24)); d.f(x + m * .62, y, m * .38, hf - .1, '#d8702e'); d.g(x + m * .62, y, m * .1, hf - .1, 'rgba(0,0,0,.35)', 'rgba(0,0,0,.35)'); d.f(x, y - .06, m, .1, '#b4b6b8'); } d.f(0, h - .35, w, .35, '#d8702e'); d.f(0, -1.2, w, 5, '#5a5c60'); letrero(d, .2, 2.85, w * .64, .95, 'ARTESANÍAS DE RISARALDA', '#eeece4', '#8a3a24'); locales(d, w, 3, ['#c89a5a', '#8a4a2a', '#d8b87a', '#c83a3a', '#3a7a5a']); pie(d, w); }
/* Flora: art déco crema de ventanas en cuadrícula */
function pFlora(d, w, h) { fondo(d, w, h, '#e2d4ae'); const hf = (h - 3.9) / 2, n = 4, m = w / n; for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) { const x = m * k + .5, y = 3.9 + j * hf + .75, a = m - 1, b = hf - 1.2; d.f(x - .12, y - .12, a + .24, b + .24, '#cbbb8e'); d.gl(x, y, a, b, g(9)); for (let q = x; q <= x + a; q += a / 5) d.f(q - .03, y, .06, b, '#efe6cc'); for (let q = y; q <= y + b; q += b / 4) d.f(x, q - .03, a, .06, '#efe6cc'); } for (const y of [3.75, 3.9 + hf, h - .5]) { d.f(0, y, w, .22, '#cdbd90'); d.f(0, y + .3, w, .07, '#cdbd90'); } for (let k = 0; k <= n; k++) d.f(Math.min(w - .35, m * k), 3.7, .35, h - 3.7, '#ecdfbd'); d.f(0, -1.2, w, 4.9, '#efece4'); const L = ['#c8322a', '#e08a2a', '#3f9a4a', '#2f7ac0', '#8a3a9a']; d.f(.3, 2.75, w * .5, .9, '#fbfaf4'); [...'FLORA'].forEach((c, i) => d.t(c, .3 + w * .5 * (i + 1) / 6, 3.2, .72, L[i], { wt: '900', lit: L[i] })); locales(d, w, 3, VAR); pie(d, w); }
/* la torre blanca de la calle 24: balcones, columnas café y la escalinata */
function pEscalinata(d, w, h) { fondo(d, w, h, '#ecebe6'); const f = Math.round((h - 5) / 2.75), hf = (h - 5) / f; for (let j = 0; j < f; j++) { const y = 5 + j * hf; for (let k = 0; k < 3; k++) { const x = w * (k + .12) / 3; d.g(x, y + .9, w * .25, hf - 1.1, '#2c3238', '#55595e'); if (d.R() < .4) d.lit(x, y + .9, w * .25, hf - 1.1, 'rgba(255,226,180,.6)'); d.f(x - .15, y, w * .25 + .3, .95, '#f6f5f0'); d.f(x - .15, y + .92, w * .25 + .3, .07, '#8a6a50'); } } d.f(0, h - .7, w, .7, '#d4d1c8'); d.g(0, -1.2, w, 6, '#26221f', '#5a4e44'); d.f(0, 4.3, w, .7, '#d9d6cd'); for (let q = 0; q <= w - .8; q += (w - .8) / 4) d.f(q, -1.2, .8, 5.5, '#6a4632'); for (let k = 0; k < 6; k++) d.f(w * .22, -.1 + k * .16, w * .56, .1, k % 2 ? '#b06a4e' : '#c47c5e'); local(d, w * .03, 1, w * .2, 2.4, VAR); d.lit(w * .25, .9, w * .5, 3, 'rgba(255,226,180,.7)'); pie(d, w); }
/* la iglesia del Claret: portada ojival de arenisca, nave y torre */
function pPortada(d, w, h) { fondo(d, w, h, '#cdb487'); for (let y = -1; y < h; y += .55) d.f(0, y, w, .022, 'rgba(110,80,40,.35)'); d.n(0, 0, w, h, 4, ['rgba(120,86,44,.2)', 'rgba(255,240,205,.25)'], .2, .5); const x = w / 2; for (const [r, c] of [[2.5, '#b2966a'], [2.15, '#dcc79c'], [1.8, '#a88a5c'], [1.5, '#3f2718']]) d.poly(ojiva(x, 0, r, 2.7), c); d.f(x - 1.5, 0, 3, 2.9, '#5a3520'); for (let q = -1.5; q < 1.5; q += .3) d.f(x + q, 0, .03, 4.4, '#2a160c'); d.f(x - .04, 0, .08, 4.6, '#1c0e08'); d.f(x - 1.5, 2.85, 3, .12, '#2a160c');
  d.el(x, h * .66, 1.35, 1.35, '#a88a5c'); d.el(x, h * .66, 1.1, 1.1, '#2a3444'); for (let k = 0; k < 8; k++) { const a = k * .7854; d.poly([[x, h * .66], [x + Math.cos(a) * 1.1 - Math.sin(a) * .05, h * .66 + Math.sin(a) * 1.1 + Math.cos(a) * .05], [x + Math.cos(a) * 1.1 + Math.sin(a) * .05, h * .66 + Math.sin(a) * 1.1 - Math.cos(a) * .05]], '#dcc79c'); } d.lit(x - 1, h * .66 - 1, 2, 2, 'rgba(255,214,140,.5)'); for (const q of [0, w - .8]) { d.f(q, -1.2, .8, h + 1.2, '#dcc79c'); d.f(q, h * .5, .8, .2, '#a88a5c'); } d.f(0, h - .4, w, .4, '#a88a5c'); d.f(0, -1.2, w, 1.35, '#8f7a58'); pie(d, w); }
function pNave(d, w, h) { fondo(d, w, h, '#cdb487'); for (let y = -1; y < h; y += .55) d.f(0, y, w, .022, 'rgba(110,80,40,.35)'); const n = Math.max(1, Math.round(w / 3)), m = w / n; for (let k = 0; k < n; k++) { const x = m * (k + .5); d.poly(ojiva(x, 2.2, .85, h * .32), '#a88a5c'); d.poly(ojiva(x, 2.35, .65, h * .32), '#2f3a4c'); for (const q of [-.22, .22]) d.f(x + q - .03, 2.35, .06, h * .36, '#cdb487'); d.lit(x - .6, 2.4, 1.2, h * .36, 'rgba(255,206,130,.45)'); d.f(m * k - .01, -1.2, .7, h * .82, '#a8583e'); d.poly([[m * k, h * .82 - 1.2], [m * k + .7, h * .82 - 1.2], [m * k + .7, h * .82 - .4]], '#dcc79c'); } d.f(0, h - .45, w, .45, '#a88a5c'); d.f(0, -1.2, w, 2, '#8f7a58'); pie(d, w); }
function pTorre(d, w, h) { fondo(d, w, h, '#cdb487'); for (let y = -1; y < h; y += .55) d.f(0, y, w, .022, 'rgba(110,80,40,.35)'); const x = w / 2; for (const q of [0, w - .6]) d.f(q, -1.2, .6, h + 1.2, '#dcc79c'); d.poly(ojiva(x, 2, .7, 2.2), '#2f3a4c'); d.poly(ojiva(x, 8, .55, 1.6), '#2f3a4c'); d.el(x, h * .66, 1.12, 1.12, '#8f7a58'); d.el(x, h * .66, .98, .98, '#f4f1e4'); for (let k = 0; k < 12; k++) { const a = k * .5236; d.el(x + Math.cos(a) * .82, h * .66 + Math.sin(a) * .82, .05, .05, '#26221c'); } d.f(x - .04, h * .66, .08, .7, '#26221c'); d.f(x, h * .66 - .04, .5, .08, '#26221c'); d.lit(x - .9, h * .66 - .9, 1.8, 1.8, 'rgba(255,240,200,.8)'); for (const q of [-.65, .65]) { d.poly(ojiva(x + q, h - 5, .45, 2.4), '#2a2018'); for (let y = h - 4.9; y < h - 2.4; y += .3) d.f(x + q - .42, y, .84, .06, '#a88a5c'); } for (const y of [h - .4, h - 5.7, h * .5]) d.f(0, y, w, .3, '#a88a5c'); pie(d, w); }
/* La Rebaja de la calle 24: hotel gris azulado de bandas rojas y terraza metálica */
function pRebaja(d, w, h) { fondo(d, w, h, '#8a9aa8'); const hf = (h - 4.9) / 2; for (let j = 0; j < 2; j++) { const y = 3.8 + j * hf; d.f(0, y, w, .25, '#b8342e'); d.gl(.4, y + 1, w - .8, hf - 1.4, g(1.1, { fr: '#e8e8e4' })); d.f(.2, y + .3, w - .4, .7, '#eceae4'); } d.f(0, h - 1.1, w, .2, '#b8342e'); d.bars(0, h - .9, w, .9, '#5a5e64', .25); d.f(0, h - .08, w, .08, '#5a5e64'); for (let q = 0, k = 0; q < w - .1; q += .42, k++) d.f(q, 2.75, .42, .95, k % 2 ? '#f0c82c' : '#e0782a'); d.t('LA REBAJA PLUS', w * .5, 3.22, .56, '#d8246a', { wt: '900', mw: w * .7, lit: '#ff5a9a' }); d.f(0, -1.2, w, 3.9, '#2f5fa8'); locales(d, w, 2, ['#e8e4da', '#3f8fd0', '#c83a3a', '#3f9a5a']); d.f(w * .86, 4.4, .75, 3.4, '#2a5aa8'); [...'HOTEL'].forEach((c, i) => d.t(c, w * .86 + .37, 7.4 - i * .62, .5, '#ffffff', { wt: '900', lit: '#ffffff' })); pie(d, w); }
/* el edificio aporticado de la Uniremington */
function pPortico(d, w, h) { fondo(d, w, h, '#eceae4'); const n = Math.round(w / 3.6), m = w / n, f = 3, hf = (h - 3.7) / f; for (let j = 0; j < f; j++) { const y = 3.7 + j * hf; for (let k = 0; k < n; k++) d.gl(m * k + .45, y + .75, m - .9, hf - 1.1, g(.9)); d.f(0, y, w, .3, '#d6d3ca'); } for (let k = 0; k <= n; k++) d.f(clampo(m * k - .25, w), -1.2, .5, h + 1.2, '#f6f5f0'); d.f(w * .05, 5.2, w * .24, 3.4, '#2f8a4a'); d.t('MATRÍCULAS', w * .17, 7.6, .5, '#ffffff', { wt: '900', mw: w * .2 }); d.t('ABIERTAS', w * .17, 6.8, .5, '#e8d83a', { wt: '900', mw: w * .2 }); letrero(d, w * .34, 2.85, w * .5, .95, 'UNIREMINGTON', '#e8b82c', '#26262a'); for (let k = 0; k < n; k++) { if (k % 3 === 2) d.sh(m * k + .4, 0, m - .8, 2.6, '#9a9c9e'); else local(d, m * k + .4, 0, m - .8, 2.6, VAR); } pie(d, w); }

/* ───────── carrera 8.ª ───────── */
/* Banco de Occidente: base de granito con columnas y torre de piedra gris */
function pOccidente(d, w, h) { fondo(d, w, h, '#a3a5a6'); for (let y = 5.4; y < h - 1; y += 2.7) { d.gl(.3, y + .5, w - .6, 1.7, { c0: '#6f8fa8', c1: '#22303a', m: 1.1, fr: '#5a5e62', lit: d.R() < .5 ? 'rgba(255,240,214,.5)' : null }); d.f(0, y, w, .4, '#b8babb'); } d.f(0, h - .9, w, .9, '#b4b6b8'); d.g(0, -1.2, w, 5.4, '#26282c', '#4a5058'); d.gl(.5, 0, w - 1, 3.9, g(1.5, { lit: 'rgba(230,240,255,.8)' })); for (let q = 0; q <= w - .9; q += (w - .9) / 3) { d.f(q, -1.2, .9, 5.5, '#8a8884'); d.n(q, -1.2, .9, 5.5, 60, ['rgba(40,40,40,.3)', 'rgba(255,255,255,.3)'], .03, .06); } d.f(0, 4.1, w, 1.2, '#24509a'); d.t('BANCO DE OCCIDENTE', w / 2, 4.7, .6, '#ffffff', { wt: '900', mw: w * .86, lit: '#ffffff' }); pie(d, w); }
/* la torre blanca de doce pisos con los balcones azul grisáceo */
function pTorreAzul(d, w, h) { fondo(d, w, h, '#eceded'); for (let y = 6.2; y < h - 2; y += 2.8) { for (const q of [.05, .55]) { d.g(w * q, y + .95, w * .4, 1.65, '#2a3036', '#565c62'); if (d.R() < .4) d.lit(w * q, y + .95, w * .4, 1.65, 'rgba(255,226,180,.6)'); d.g(w * q - .1, y, w * .4 + .2, .98, '#6a7f94', '#8aa0b4'); } d.f(w * .47, y, w * .06, 2.8, '#dcdedf'); } d.f(0, h - 1.4, w, 1.4, '#d4d6d8'); d.f(0, -1.2, w, 7, '#e8e8e4'); d.gl(.4, 3.6, w - .8, 1.6, g(1.2)); locales(d, w, 2, VAR, 2.8); pie(d, w); }
/* la base retirada, con la escalera de ladrillo y el omega naranja */
function pOmega(d, w, h) { fondo(d, w, h, '#ebeae6'); d.gl(.4, 4.1, w - .8, h - 5.4, g(1.4)); d.f(0, 3.3, w, .6, '#d8d6d0'); d.g(w * .3, 0, w * .4, 3.2, '#26221e', '#54483e'); d.lit(w * .3, .8, w * .4, 2.4, 'rgba(255,232,190,.8)'); for (let k = 0; k < 6; k++) d.f(w * .28, -.1 + k * .17, w * .44, .11, k % 2 ? '#a85a3e' : '#c0704e'); d.f(w * .05, 4.3, 1.9, 1.9, '#e07a24'); d.t('Ω', w * .05 + .95, 5.2, 1.5, '#ffffff', { wt: '900', lit: '#ffffff' }); local(d, w * .03, .4, w * .22, 2.5, VAR); local(d, w * .76, .4, w * .21, 2.5, VAR); pie(d, w); }
/* la casa republicana crema: arcos y balcones negros */
function pRepub(d, w, h) { fondo(d, w, h, '#e8d694'); const hf = (h - 3.7) / 2, n = 3, m = w / n; for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) { const x = m * (k + .5), y = 3.7 + j * hf; d.f(x - .8, y + .15, 1.6, hf - 1.1, '#f4ecd0'); d.poly(media(x, y + hf - .96, .8, .55), '#f4ecd0'); d.gl(x - .62, y + .15, 1.24, hf - 1.15, g(.62, { fr: '#f4ecd0' })); d.poly(media(x, y + hf - 1.02, .62, .42), '#2a3238'); d.bars(x - 1, y + .1, 2, .85, '#17171b', .13); d.f(x - 1, y + .92, 2, .06, '#17171b'); d.f(x - 1.05, y, 2.1, .12, '#c9b878'); } d.f(0, h - .4, w, .4, '#f4ecd0'); d.f(0, h - .58, w, .12, '#c9b878'); d.f(0, 3.35, w, .22, '#c9b878'); locales(d, w, n, ['#e8e4da', '#c83a4a', '#3f8fd0', '#c8a860']); letrero(d, w * .2, 2.68, w * .6, .62, 'MAYORISTA', '#7a2434', '#f0e4c8'); pie(d, w); }
/* Abadía Plaza: laja blanca, balcones volados y paneles café */
function pAbadia(d, w, h) { fondo(d, w, h, '#e6e2d8'); const R = d.R; for (let y = 0; y < h; y += .3) for (let x = 0; x < w; x += .8) d.f(x, y, .78, .28, ['#ece8de', '#dcd7ca', '#e4dfd3'][(R() * 3) | 0]); const f = Math.round((h - 4) / 3), hf = (h - 4) / f; for (let j = 0; j < f; j++) { const y = 4 + j * hf; d.gl(.4, y + .95, w - .8, hf - 1.4, g(1, { lit: 'rgba(255,222,170,.55)' })); d.f(w * .4, y + .3, w * .2, hf - .7, '#6a4630'); d.f(0, y, w, .25, '#f6f3ea'); d.bars(0, y + .25, w, .7, '#4a3a30', .2); } d.f(0, 3.2, w, .8, '#17171b'); d.t('ABADÍA PLAZA', w / 2, 3.62, .5, '#f2ead6', { ff: 'Georgia, serif', mw: w * .84, lit: '#fff0c8' }); d.gl(.3, 0, w - .6, 3, g(1.5, { c0: '#6a5a48', lit: 'rgba(255,226,170,.95)' })); d.f(0, -1.2, w * .06 + .2, 4.4, '#6a4630'); d.f(w * .94 - .2, -1.2, w * .06 + .2, 4.4, '#6a4630'); pie(d, w); }
/* la academia de idiomas con sus banderas */
function pIdiomas(d, w, h) { fondo(d, w, h, '#ecebe6'); const hf = (h - 4.4) / 2; for (let j = 0; j < 2; j++) d.gl(.4, 4.4 + j * hf + .8, w - .8, hf - 1.4, g(1)); d.f(0, 2.8, w, 1.5, '#24489a'); d.t('ACADEMIA DE IDIOMAS', w / 2, 3.95, .36, '#ffffff', { wt: '900', mw: w * .9, lit: '#ffffff' }); d.t('CIUDAD BILINGÜE', w / 2, 3.35, .56, '#f0d83a', { wt: '900', mw: w * .9, lit: '#fff07a' }); const B = [['#b22234', '#ffffff', '#3c3b6e'], ['#0055a4', '#ffffff', '#ef4135'], ['#000000', '#dd0000', '#ffce00'], ['#009246', '#ffffff', '#ce2b37'], ['#009c3b', '#ffdf00', '#002776']]; B.forEach((b, i) => { const x = w * (.08 + i * .18); b.forEach((c, k) => d.f(x + k * w * .04, 2.86, w * .04, .22, c)); }); locales(d, w, 2, ['#e8e4da', '#3f6fb0', '#c8322a', '#e8c83a']); pie(d, w); }
/* Monarca: pórtico crema y la torre de espejo curvo */
function pMonarca(d, w, h) { fondo(d, w, h, '#d8ceb4'); for (let y = 4.5; y < h - .7; y += 1.45) for (let q = .3; q < w - .4; q += (w - .6) / 8) { const k = Math.sin(q / w * 3.14), c = d.R(); d.f(q + .03, y + .03, (w - .6) / 8 - .06, 1.38, c < .15 ? '#26323c' : k > .7 ? '#9ab4c4' : c < .6 ? '#5a7686' : '#7a96a6'); if (d.R() < .16) d.lit(q + .03, y + .03, (w - .6) / 8 - .06, 1.38, 'rgba(255,236,200,.6)'); } for (let y = 4.4; y < h; y += 2.9) d.f(0, y, w, .3, '#e6dcc4'); d.f(0, 3.2, w, 1.2, '#e6dcc4'); d.t('MONARCA', w * .5, 3.92, .62, '#8a6a24', { ff: 'Georgia, serif', wt: '700', mw: w * .6, lit: '#ffe28a' }); d.t('JOYERÍA Y RELOJERÍA', w * .5, 3.42, .24, '#8a6a24', { mw: w * .6 }); for (let k = 0; k < 4; k++) d.f(clampo(w * k / 3 - .3, w), -1.2, .6, 4.5, '#cdbf9e'); d.gl(.7, .5, w - 1.4, 2.3, g(1.3, { c0: '#8a7a5a', lit: 'rgba(255,236,190,1)' })); pie(d, w); }
/* fachada morada y fucsia, y la de triángulos de colores */
function pFami(d, w, h) { fondo(d, w, h, '#7a2a8a'); d.poly([[0, 3.8], [w, 3.8], [w, h], [w * .35, h]], '#c8308a'); d.gl(w * .08, 4.4, w * .84, h - 5.6, g(1.3, { fr: '#e8c8e8' })); d.t('Q’Fami', w * .5, h - .75, .85, '#ffffff', { wt: '900', it: 1, mw: w * .6, lit: '#ffb0ea' }); letrero(d, .2, 2.75, w - .4, .9, 'TODO PARA LA FAMILIA', '#c8308a', '#ffffff'); locales(d, w, 2, ROPA); pie(d, w); }
function pTriang(d, w, h) { fondo(d, w, h, '#f0eae8'); const C = ['#f0c83a', '#f0a0b8', '#c8a8e0', '#f4f0ec', '#f0b86a', '#e88aa8'], a = 1.5; for (let y = 3.6, r = 0; y < h; y += a, r++) for (let x = -a / 2, k = 0; x < w; x += a / 2, k++) { const p = k % 2 ? [[x, y + a], [x + a, y + a], [x + a / 2, y]] : [[x, y], [x + a, y], [x + a / 2, y + a]]; d.poly(p.map(q => [Math.max(0, Math.min(w, q[0])), Math.min(h, q[1])]), C[(d.R() * 6) | 0]); } d.gl(w * .2, 4.6, w * .6, 1.6, g(.8, { fr: '#ffffff' })); d.f(0, -1.2, w, 4.8, '#e8dcd8'); letrero(d, .2, 2.7, w - .4, .8, 'MODA', '#c8a8e0', '#4a2a6a'); locales(d, w, 1, ROPA); pie(d, w); }
/* la fachada en obra, tapada con malla verde */
function pMalla(d, w, h) { fondo(d, w, h, '#8a8880'); d.f(0, 2.9, w, h - 2.9, '#3f8a5a'); for (let q = 0; q < w; q += .16) d.f(q, 2.9, .03, h - 2.9, 'rgba(20,60,34,.35)'); for (let y = 2.9; y < h; y += .16) d.f(0, y, w, .03, 'rgba(230,255,235,.13)'); for (let q = .6; q < w; q += 2.2) d.f(q, 2.9, .1, h - 2.9, '#c9a24a'); for (let y = 4.6; y < h; y += 1.9) d.f(0, y, w, .1, '#c9a24a'); for (let q = 0; q < w; q += 1.22) d.f(q, 0, 1.18, 2.8, d.R() < .5 ? '#b89a6a' : '#c4a878'); d.graf(.5, .4, w - 1, 1.6, 3); pie(d, w); }
/* hotel El Lago 1: blanco con miradores de vidrio bronce */
function pHotelLago(d, w, h) { fondo(d, w, h, '#efeeea'); const f = Math.max(2, Math.round((h - 4) / 3)), hf = (h - 4) / f; for (let j = 0; j < f; j++) for (const q of [.06, .54]) { const y = 4 + j * hf; d.f(w * q - .1, y + .35, w * .4 + .2, hf - .5, '#d4d2ca'); d.gl(w * q, y + .5, w * .4, hf - .8, { c0: '#a8784a', c1: '#3a2416', m: .7, fr: '#4a3424', lit: d.R() < .5 ? 'rgba(255,214,150,.6)' : null }); } d.t('HOTEL EL LAGO 1', w * .5, h - .28, .4, '#17171b', { wt: '900', mw: w * .8 }); letrero(d, .1, 2.75, w - .2, 1, 'TODO BUENO, BONITO Y BARATO', '#c8242a', '#ffffff'); locales(d, w, 2, VAR); pie(d, w); }
/* Coomeva: blanco clásico de arcos */
function pCoomeva(d, w, h) { fondo(d, w, h, '#efeee8'); const n = 3, m = w / n; for (let k = 0; k < n; k++) { const x = m * (k + .5), r = m * .34; d.f(x - r - .15, 0, r * 2 + .3, 5.2, '#d9d6cc'); d.poly(media(x, 5.2, r + .15, r + .1), '#d9d6cc'); d.gl(x - r, 0, r * 2, 5.2, { c0: '#4a7ac0', c1: '#1c3468', m: r, fr: '#e8e8e4', lit: 'rgba(210,230,255,.8)' }); d.poly(media(x, 5.2, r, r - .05), '#24427c'); } for (let k = 0; k <= n; k++) { d.f(clampo(m * k - .22, w), -1.2, .6, h, '#f8f7f2'); } d.f(0, h - 1.9, w, 1, '#1f5a3a'); d.t('BANCO COOMEVA', w / 2, h - 1.4, .56, '#ffffff', { wt: '900', mw: w * .84, lit: '#ffffff' }); d.f(0, h - .7, w, .7, '#dcd9ce'); d.f(0, h - .8, w, .12, '#b8b4a8'); pie(d, w); }
/* la Posada de Don Quijote */
function pQuijote(d, w, h) { fondo(d, w, h, '#b8342c'); const f = Math.max(3, Math.round((h - 3.9) / 2.9)), hf = (h - 3.9) / f, n = Math.max(3, Math.round(w / 2.6)), m = w / n; for (let j = 0; j < f; j++) { const y = 3.9 + j * hf; for (let k = 0; k < n; k++) { d.f(m * k + m * .18, y + .7, m * .64, hf - 1.1, '#f0e6d0'); d.gl(m * k + m * .24, y + .78, m * .52, hf - 1.26, g(m * .26, { fr: '#f0e6d0' })); } d.f(0, y, w, .16, '#e8d8b8'); } letrero(d, w * .1, 3.95, w * .8, 1, 'HOTEL LA POSADA', '#5a1a14', '#f0d890', 'DE DON QUIJOTE'); d.f(0, 2.75, w, 1, '#f0c82c'); d.t('COMIDAS RÁPIDAS · JUGOS', w / 2, 3.25, .46, '#c8242a', { wt: '900', mw: w * .86, lit: '#ff4a3a' }); d.f(0, -1.2, w, 3.9, '#8a2620'); locales(d, w, 2, ['#e0b030', '#c8322a', '#e8e4da', '#e08a2a']); pie(d, w); }
/* balcones curvos, por el sombreado */
const pCurvo = (c, b, t, bg, fg) => (d, w, h) => { fondo(d, w, h, c); const f = Math.round((h - 3.9) / 2.8), hf = (h - 3.9) / f; for (let j = 0; j < f; j++) { const y = 3.9 + j * hf; d.g(.3, y + .95, w - .6, hf - 1.15, '#2a2f34', '#585c60'); for (let q = .3; q < w - .5; q += 1.3) d.f(q, y + .95, .07, hf - 1.15, '#dcdcd8'); if (d.R() < .5) d.lit(.3, y + .95, w * .45, hf - 1.15, 'rgba(255,226,180,.6)'); for (let k = 0; k < 16; k++) { const s = .62 + .38 * Math.sin((k + .5) / 16 * 3.14); d.f(w * k / 16, y, w / 16 + .02, .96, b); d.f(w * k / 16, y, w / 16 + .02, .96, `rgba(0,0,0,${(.5 * (1 - s)).toFixed(3)})`); } } d.f(0, h - .4, w, .4, b); d.f(0, -1.2, w, 5.1, '#4a4844'); letrero(d, .2, 2.8, w - .4, .95, t, bg, fg); locales(d, w, 2, ROPA); pie(d, w); };
/* plataforma vino con dibujo geométrico: el bar GQ */
function pGQ(d, w, h) { fondo(d, w, h, '#4a1626'); for (let y = 3.6; y < h; y += 1.1) for (let x = 0; x < w; x += 1.1) { d.poly([[x, y], [Math.min(w, x + 1.1), y], [x, Math.min(h, y + 1.1)]], ['#6a2238', '#38101e', '#7a3048', '#2a0c16'][(d.R() * 4) | 0]); } d.t('GQ', w * .3, 5.6, 1.7, '#e8d8b0', { ff: 'Georgia, serif', wt: '700', lit: '#ffe8a0' }); d.t('BAR', w * .68, 5.4, .8, '#e8d8b0', { mw: w * .3, lit: '#ffe8a0' }); d.f(0, -1.2, w, 4.6, '#1c1216'); d.f(w * .12, 0, w * .3, 2.5, '#3a2a20'); d.sh(w * .5, 0, w * .42, 2.6, '#4a4448'); d.f(0, 3.2, w, .2, '#e8d8b0'); pie(d, w); }
/* iglesia Avivamiento: marcos rojo vino sobre vidriera de tres pisos */
function pAviva(d, w, h) { fondo(d, w, h, '#8a2430'); const f = 3, hf = (h - .5) / f, n = Math.max(3, Math.round(w / 2.4)), m = w / n; for (let j = 0; j < f; j++) for (let k = 0; k < n; k++) d.gl(m * k + .14, j * hf + .15, m - .28, hf - .3, { c0: '#8aa0ac', c1: '#26343c', m: (m - .28) / 2, fr: '#a83440', lit: 'rgba(255,236,200,.6)' }); d.f(0, hf - .15, w, 1.1, '#f4f2ee'); d.t('AVIVAMIENTO', w / 2, hf + .62, .5, '#8a2430', { wt: '900', mw: w * .84, lit: '#ff7a8a' }); d.t('IGLESIA CRISTIANA', w / 2, hf + .14, .26, '#4a4c50', { mw: w * .7 }); d.f(0, h - .5, w, .5, '#f0eeea'); pie(d, w); }
/* Aladdin de la calle 24: lentejuelas doradas sobre vidriera negra */
function pAladdin8(d, w, h) { fondo(d, w, h, '#17171b'); for (let y = 3.4; y < h - .3; y += .22) for (let x = .1; x < w - .1; x += .22) d.f(x, y, .19, .19, ['#d8b04a', '#c89a34', '#f0d27a', '#a87c24', '#e8c464'][(d.R() * 5) | 0]); d.t('Aladdin', w / 2, (h + 3.6) / 2, 1.5, '#e0508e', { ff: 'Georgia, serif', wt: '900', it: 1, mw: w * .74, lit: '#ff7ab4' }); d.gl(.2, 0, w - .4, 3.1, { c0: '#2a2c34', c1: '#0c0c10', m: 1.5, fr: '#5a5c64', lit: 'rgba(255,220,160,.7)' }); for (let k = 0; k < 7; k++) { const x = w * (k + .5) / 7; for (let q = 0; q < 12; q++) { const a = q * .7, r = .05 + q * .04; d.el(x + Math.cos(a) * r, 1.6 + Math.sin(a) * r, .035, .035, '#c8a24a'); } } d.t('24-51', w - .8, 2.75, .26, '#f0e6c8', { mw: .9 }); pie(d, w); }
/* Pollos Asados Mario */
function pMario(d, w, h) { fondo(d, w, h, '#efeee8'); const f = Math.max(3, Math.round((h - 3.9) / 2.8)), hf = (h - 3.9) / f; for (let j = 0; j < f; j++) { const y = 3.9 + j * hf; d.gl(.4, y + 1, w - .8, hf - 1.35, g(1)); d.f(0, y, w, .95, '#e0ae3a'); d.f(0, y + .9, w, .08, '#f6f5f0'); } d.f(w * .9, 3, .5, h - 3, '#c4c8cc'); d.g(w * .9, 3, .2, h - 3, '#8a8e92', '#a4a8ac'); d.f(0, 2.75, w, 1.1, '#f0c428'); d.t('POLLOS ASADOS MARIO', w * .47, 3.3, .6, '#c8242a', { wt: '900', mw: w * .86, lit: '#ff4a3a' }); d.f(0, -1.2, w, 3.9, '#c8322a'); locales(d, w, 2, ['#e0a030', '#c86a2a', '#e8e4da', '#c8322a']); pie(d, w); }
function pOro(d, w, h) { fondo(d, w, h, '#8f8f8b'); d.n(0, 0, w, h, 30, ['rgba(50,50,50,.3)', 'rgba(250,250,245,.3)'], .04, .1); for (let y = 4; y < h; y += .9) d.f(0, y, w, .025, 'rgba(0,0,0,.3)'); d.gl(w * .08, 4.4, w * .84, h - 5.7, g(1.1)); letrero(d, .1, 2.8, w - .2, 1.05, 'TAMAÑO DE ORO', '#f0c428', '#3a2414', 'RESTAURANTE'); d.f(0, -1.2, w, 3.9, '#26262a'); locales(d, w, 2, ['#c86a2a', '#e8e4da', '#8a4a2a', '#e0b030']); pie(d, w); }
/* plaza de ladrillo: el muro del fondo de las astas y el medianero del mercado */
const pCiego = (c, gr) => (d, w, h) => { fondo(d, w, h, c); for (let y = 2.8; y < h; y += 2.8) d.f(0, y, w, .05, 'rgba(0,0,0,.12)'); for (let x = 3.6; x < w; x += 3.6) d.f(x, 0, .05, h, 'rgba(0,0,0,.1)'); sucia(d, w, h, 1.6); if (gr) d.graf(.4, .2, w - .8, 1.9, Math.round(w / 2.6)); pie(d, w); };

const ESP = { deco: pDeco, muroCrema: pMuroCrema, nina: pNina, davi: pDavi, arco: pArco, sierra: pSierra, flora: pFlora, escalinata: pEscalinata, portada: pPortada, nave: pNave, torre: pTorre, rebaja: pRebaja, portico: pPortico, occidente: pOccidente, torreAzul: pTorreAzul, omega: pOmega, repub: pRepub, abadia: pAbadia, idiomas: pIdiomas, monarca: pMonarca, fami: pFami, triang: pTriang, malla: pMalla, hotelLago: pHotelLago, coomeva: pCoomeva, quijote: pQuijote, ocres: pCurvo('#eeece6', '#c8944a', 'ALMACÉN', '#26262a', '#ffffff'), real: pCurvo('#f0efec', '#f4f3f0', 'REAL', '#17171b', '#ffffff'), gq: pGQ, aviva: pAviva, aladdin: pAladdin8, mario: pMario, oro: pOro, grisGraf: pCiego('#9c9a94', 1), blanco: pCiego('#e6e4de'), blancoGraf: pCiego('#dcdad4', 1) };

const bolardos = (X, L) => { const { s, c, HW } = X; for (const [sd, a, b] of L) for (let x = a; x < b; x += 3.4) { const p = c.pt(s(x), sd * (HW + .38)), z = gt(p[0], p[1]) + c.ZA; tubo(c.BL, p[0], p[1], z, z + .75, .075, .065, [.08, .08, .09], 7); tubo(c.BL, p[0], p[1], z + .75, z + .84, .085, .05, [.08, .08, .09], 7); } };
/* gradas al frente de una fachada: de a a b, con su retiro */
const gradas = (X, sd, a, b, of, n, col) => { const F = X.frente(sd, a, b, of), z = gt((F.a[0] + F.c[0]) / 2, (F.a[1] + F.c[1]) / 2); for (let k = 0; k < n; k++) caja(X.c.BL, F, 0, F.l, 0, (n - k) * .3, z, z + .16 * (k + 1), col); };
const carpa = (X, F, z, u, o, w, col) => { const B = X.c.BL, P = (a, b, h) => enF(F, u + a, o + b, z + h), r = w / 2, C = rgb(col); for (const [a, b] of [[-r, -r], [r, -r], [r, r], [-r, r]]) { const p = P(a, b, 0); tubo(B, p[0], p[1], z, z + 2.2, .03, .03, [.75, .75, .77], 5); } const V = [[-r, -r], [r, -r], [r, r], [-r, r]]; V.forEach((v, i) => { const q = V[(i + 1) % 4]; B.tri(P(v[0], v[1], 2.2), P(q[0], q[1], 2.2), P(0, 0, 3.1), null, C.map(k => k * (i % 2 ? .88 : 1))); B.quad(P(v[0], v[1], 2.2), P(q[0], q[1], 2.2), P(q[0], q[1], 1.95), P(v[0], v[1], 1.95), null, C.map(k => k * .8)); }); caja(B, F, u - r + .2, u + r - .2, o + r * .2, o + r * .7, z, z + .8, [.6, .42, .26]); for (let k = 0; k < 6; k++) caja(B, F, u - r + .3 + k * .4, u - r + .58 + k * .4, o + r * .25, o + r * .6, z + .8, z + 1 + (k % 3) * .1, rgb(VAR[k])); };

/* ───────── carrera 7.ª, de la calle 24 a la 21 ───────── */
export const T7E = tramo({
  id: 'c78-7e', cra: 7, x0: 2456.8, x1: 2736.5, HW: 2.1, corr: [[2461, -.6], [2520, -.5], [2550, -.5], [2612, -.6], [2630, -.1], [2650, .4], [2680, .4], [2692, .2], [2736, .6], [2741, .6]], semilla: 7500, esp: ESP, vario: 1, vecino: true, piso: 'adoquin', tono: .95, postes: 0, comercio: 1, anden: 4.6, lienzo: [2048, 2048], farola: -1, salta: [[S, 2488, 2517]],
  cruces: [[2461, 'Cl. 24', { cebra: 'z' }], [2555, 'Cl. 23', { cebra: 'b' }], [2648, 'Cl. 22', { cebra: 'b' }], [2741, 'Cl. 21']],
  casas: [
    /* sur, de la calle 21 a la 22 (f0 es el oriente) */
    [S, 2721.2, 2733, { esp: 'deco', n: 4, h: 13, w: '#e6e3da' }],
    [S, 2709.5, 2721.2, { esp: 'deco', n: 3, h: 10, w: '#e6e3da' }],
    [S, 2699, 2709.5, { n: 2, h: 8.6, w: '#e8e8e2', multi: [[0, .45, { n: 2, w: '#e8e8e2', zo: K.gr, g: 'aa', u: 'B', rj: '#3f8a6a', vf: '#3f6a5a', av: A('JOYERÍA Y RELOJERÍA', '#2a5aa0', '#ffffff'), aw: '#2f5fa8' }], [.45, 1, { n: 2, w: '#dfe2dc', zo: '#1c1c20', g: 'ppa', dc: '#eeeeea', u: 'J', vf: '#3f8a6a', av: A('ACADEMIA DE BILLARES', '#17171b', '#f0e6c8') }]] }],
    [S, 2653, 2687, { n: 2, h: 7.4, w: '#f0ede4', multi: [0, 1, 2, 3].map(k => [k / 4, (k + 1) / 4, { n: 2, w: '#f0ede4', zo: '#4a3226', zh: 1.2, g: ['pvpv', 'vpav', 'apvp', 'aPa'][k], dc: '#4a2e20', ds: 'mad', u: 'bvbv', bal: 'mad', vf: '#4a2e20', teja: 1, av: [null, A('CAFÉ BAR', '#3a2418', '#f0dcb0'), null, A('ARTESANÍAS', '#3a2418', '#f0dcb0')][k] || undefined }]) }],
    /* sur, de la calle 22 a la 23 */
    [S, 2639.5, 2642, { n: 4, h: 12.4, w: '#c9bfa6', g: 'a', u: 'v' }],
    [S, 2630, 2639.5, { n: 5, h: 15, w: '#cfc4a8', w2: '#d8ceb4', zo: '#3a3c40', g: 'aaa', u: 'JJ', vf: '#5a5c60', av: A('ÓPTICA', '#e8e8e6', '#2a5aa8', 'EXAMEN VISUAL') }],
    [S, 2622, 2630, { n: 5, h: 15, w: '#ecebe6', zo: K.gr, g: 'aa', u: 'VV', vf: '#3a3c40', av: A('ÓPTICAS PLAZA', '#f2f2ee', '#2450a0', '', { alto: 1 }), aw: '#c8322a' }],
    [S, 2617, 2622, { n: 2, h: 7.4, w: '#d8702e', g: 'aa', u: 'J', av: A('LAS GAFAS', '#c8242a', '#ffffff') }],
    [S, 2588.4, 2611.2, { n: 2, h: 8, w: '#d8702e', multi: [[0, .4, { n: 1, w: '#c8322a', g: 'aaa', zo: '#24408a', av: A('Apostar · SuperGIROS', '#c8242a', '#f4e03a') }], [.4, .84, { n: 2, w: '#dc7430', zo: '#8a3a1c', g: 'CC', sh: '#8d8f92', u: 'VV', vf: '#e8e0d0' }], [.84, 1, { n: 2, w: '#9c9a94', g: 'p', dc: '#5a5c60' }]] }],
    [S, 2578.8, 2588.4, { esp: 'grisGraf', n: 4, h: 13, w: '#9c9a94' }],
    [S, 2570.4, 2578.8, { n: 3, h: 9, w: '#8f908e', zo: K.go, g: 'aaa', u: 'JV', vf: '#3a3c40', av: A('VARIEDADES', '#c8322a', '#f4ece0'), aw: '#b8302a' }],
    /* sur, de la calle 23 a la 24 */
    [S, 2525.6, 2536, { n: 2, h: 8.6, w: '#e8c43a', multi: [[0, .5, { n: 2, w: '#8f9194', w2: '#e8c43a', zo: '#6a3a8a', g: 'aa', u: 'J', av: A('PAPELERÍA', '#6a3a8a', '#ffffff') }], [.5, 1, { n: 2, w: '#e8c43a', w2: '#8f9194', zo: K.gr, g: 'aa', u: 'J', av: A('DEL EJE', '#e8c43a', '#26262a', '', { alto: 1 }) }]] }],
    [S, 2517.4, 2525.6, { n: 4, h: 13.4, w: '#e4d8b8', w2: '#ece2c6', zo: '#cbbd98', fr: 1, tr: '#cbbd98', g: 'aa', u: 'BB', bal: 'par', balc: '#e4d8b8', vf: '#5a4a3a', av: A('CALZADO', '#5a3a2a', '#f0e4c8') }],
    [S, 2471, 2488.4, { esp: 'escalinata', n: 6, h: 19, w: '#ecebe6' }],
    /* norte, de la calle 21 a la 22 (f0 es el occidente) */
    [N, 2719.8, 2738, { n: 2, h: 7.6, w: '#ecebe6', cen: '#c9c8c2', multi: [[0, .5, { n: 1, w: '#ecebe6', zo: '#c8322a', g: 'aaa', av: A('FACTORY', '#c8242a', '#ffffff', 'CUPO FÁCIL') }], [.5, 1, { n: 1, w: '#ecebe6', zo: '#c8322a', g: 'aaa', av: A('JEANS', '#17171b', '#ffffff', 'TODAS LAS MARCAS') }]] }],
    [N, 2708, 2719.8, { n: 4, h: 12.4, w: '#dcdad4', w2: '#e4e2dc', conc: 1, zo: '#cbb98e', g: 'apa', u: 'BVV', bal: 'par', balc: '#c9c7c0', vf: '#3a3c40', av: A('OFTALMOLOGÍA', '#e6dab8', '#5a4a2a', 'HOTEL') }],
    [N, 2684.4, 2708, { n: 2, h: 8.6, w: '#e4d6b4', multi: [[0, .5, { esp: 'muroCrema', n: 2, w: '#e4d6b4' }], [.5, 1, { n: 2, w: '#ecebe6', fr: 1, tr: '#b8302a', zo: K.gr, g: 'aaca', sh: '#3a3c40', u: 'BB', rj: '#9ab4b8', vf: '#5a6a6e', av: A('SERVI GAFAS · CAFÉ LA GINESITA', '#2a5aa8', '#ffffff') }]] }],
    [N, 2677.8, 2684.4, { n: 2, h: 8, w: '#f0efea', zo: K.gr, g: 'aa', u: 'bb', bal: 'rej', rj: '#e0b030', vf: '#e0b030', av: A('ÓPTICA', '#e8e8e4', '#26262a') }],
    [N, 2666, 2677.8, { n: 2, h: 7.4, w: '#eeeeea', w2: '#4a7ab8', multi: [[0, .5, { n: 2, w: '#eeeeea', w2: '#4a7ab8', zo: '#2a5aa0', g: 'Ca', sh: '#8d8f92', u: 'B', rj: '#f0f0ee', av: A('LAFAM', '#24489a', '#ffffff', 'ÓPTICAS') }], [.5, 1, { n: 2, w: '#f0efea', w2: '#4a7ab8', zo: '#2a5aa0', g: 'aa', u: 'B', rj: '#f0f0ee', av: A('ÓPTICA', '#17171b', '#f0d03a') }]] }],
    [N, 2656, 2666, { n: 1, h: 5, w: '#e0a0b0', zo: '#8a5a68', g: 'aa', av: A('MASCOTAS', '#e8b8c4', '#4a2a34'), aw: '#3a3034' }],
    /* norte, de la calle 22 a la 23 */
    [N, 2633, 2645, { n: 2, h: 8.6, w: '#f0efea', fr: 1, tr: '#e0b030', zo: '#e0b030', zh: .6, g: 'aaa', u: 'BB', rj: '#26262a', av: A('ÓPTICAS DEL A', '#24509a', '#ffffff') }],
    [N, 2622.8, 2633, { n: 2, h: 7.4, w: '#f0efea', zo: '#26262a', g: 'aaa', u: 'VV', av: A('CRUZ VERDE', '#17171b', '#7ac83a', 'DROGUERÍA'), and: 0 }],
    [N, 2615, 2622.8, { n: 2, h: 7.4, w: '#f0efea', zo: '#e0b030', zh: 1.1, g: 'aa', u: 'bb', rj: '#26262a', bal: 'rej', vf: '#3a2a20', av: A('MUNDO ÓPTICO', '#24509a', '#ffffff') }],
    [N, 2607.8, 2615, { n: 3, h: 9, w: '#f0efea', zo: '#e0b030', zh: 1.1, g: 'aa', u: 'VV', vf: '#3a3c40', av: A('tigo', '#1a3a8a', '#f0d03a') }],
    [N, 2599.4, 2607.8, { n: 3, h: 9.4, w: '#a4a6a8', zo: '#17171b', g: 'apa', u: 'VV', vf: '#e8e8e4', av: A('HOTEL', '#17171b', '#ffffff') }],
    [N, 2588.8, 2599.4, { esp: 'nina', n: 3, h: 10, w: '#9a9a96' }],
    [N, 2580.5, 2588.8, { n: 3, h: 10, w: '#f0efea', fr: 1, tr: '#d4d2ca', zo: K.gr, g: 'aa', u: 'VV', vf: '#3a3c40', av: A('CONSULTORIOS', '#e8e8e4', '#3a3c40') }],
    [N, 2569.4, 2580.5, { n: 3, h: 10, w: '#8f908e', zo: '#5a5c5e', g: 'aca', sh: '#6a6c70', u: 'JV', vf: '#e0e0dc', av: A('MODA', '#26262a', '#ffffff') }],
    [N, 2560.8, 2569.4, { n: 5, h: 15.6, w: '#e8e7e2', zo: '#8d8c88', g: 'aa', u: 'VV', vf: '#3a3c40', av: A('VARIEDADES', '#3a3c40', '#ffffff') }],
    /* norte, de la calle 23 a la 24 */
    [N, 2532.9, 2551, { esp: 'davi', n: 2, h: 9.4, w: '#a9a7a1' }],
    [N, 2521.4, 2532.9, { n: 6, h: 18.6, w: '#c88474', m: 'lad', zo: '#26262a', g: 'aaa', u: 'BB', bal: 'par', balc: '#a4a29c', vf: '#e8e4da', multi: [[0, .5, { n: 6, w: '#c88474', m: 'lad', zo: '#17171b', g: 'aa', u: 'B', bal: 'par', balc: '#a4a29c', av: A('EL DIAMANTE OCHO', '#17171b', '#e83a2a') }], [.5, 1, { n: 6, w: '#c88474', m: 'lad', zo: '#24509a', g: 'aa', u: 'B', bal: 'par', balc: '#a4a29c', av: A('MUNDO ÓPTICO', '#24509a', '#ffffff') }]] }],
    [N, 2514.2, 2521.4, { esp: 'arco', n: 6, h: 18, w: '#e6e4de' }],
    [N, 2506.7, 2514.2, { n: 2, h: 7.6, w: '#17171b', multi: [[0, .5, { n: 2, w: '#26262a', zo: '#17171b', g: 'a', u: 'V', av: A('CAYRO', '#17171b', '#e8e4da') }], [.5, 1, { n: 2, w: '#1c1c20', g: 'a', u: 'V', av: A('BELLEZAS Y DESTELLOS', '#17171b', '#f0c8d8'), aw: '#3f8a4a' }]] }],
    [N, 2500.8, 2506.7, { n: 2, h: 8, w: '#7a3a8a', w2: '#c83a8a', zo: '#3f9a5a', g: 'aa', u: 'J', vf: '#e8c8e0', av: A('MODA', '#c83a8a', '#ffffff') }],
    [N, 2487.5, 2500.8, { esp: 'sierra', n: 5, h: 15.4, w: '#8f9194' }],
    [N, 2466, 2484, { esp: 'flora', n: 3, h: 11, w: '#e2d4ae' }],
  ],
  libres: [
    [S, 2687.2, 2698.8, { n: 2, h: 7.6, w: '#f0efea', fr: 1, tr: '#b8302a', zo: K.gr, g: 'aaa', u: 'BB', rj: '#9ab4b8', vf: '#5a6a6e', av: A('ÓPTICA VISIÓN 2000', '#24509a', '#ffffff') }, 4.4, 9],
    [S, 2611.4, 2616.8, { n: 1, h: 4.6, w: '#24408a', g: 'a', av: A('SuperGIROS', '#24408a', '#ffffff') }, 4.6, 7],
    [S, 2560.4, 2570.2, { n: 2, h: 7.2, w: '#d8d2c2', zo: K.gr, g: 'aca', u: 'VV', lado: -1, av: A('ALMACÉN', '#5a5c60', '#ffffff') }, 6, 8],
    [S, 2540.6, 2550.6, { n: 2, h: 7.4, w: '#f0efea', w2: '#e6d8b0', zo: '#a8583e', zm: 'lad', zh: 1, g: 'aca', u: 'bVb', bal: 'rej', rj: '#3f8a4a', vf: '#3f8a4a', teja: 2, graf: .3, lado: 1, av: A('ÓPTICA', '#3f8a4a', '#ffffff') }, 5.6, 9],
    [S, 2536.1, 2540.5, { n: 2, h: 7.4, w: '#e6d8b0', w2: '#a8c08a', zo: '#a8583e', zm: 'lad', g: 'a', u: 'V', vf: '#3f8a4a', teja: 2 }, 5.6, 9],
    [N, 2484.1, 2487.4, { n: 2, h: 6.4, w: '#a8583e', m: 'lad', g: '.' }, 3.9, 8],
    [S, 2488.8, 2516.8, { esp: 'blancoGraf', h: 9.6, w: '#dcdad4' }, 21, 9],
  ],
  rayas: [['t', 2468, 2732, 1.05, .11]], flechas: [[2656, -.55], [2563, -.55]],
  trafico: [[-.5, .34, .35, 2468, 2732]],
  motor: { motos: [2, 3, 4], dens: () => 0 },
  puestos: [[S, 2712, '#c8322a'], [N, 2700, '#2f6fb8'], [N, 2689, '#e8c83a'], [S, 2606, '#3f9a5a'], [S, 2573, '#d8482a'], [N, 2549, '#8a5ab0'], [N, 2545, '#e88aa8'], [N, 2541, '#3f8fd0'], [S, 2528, '#e8c83a']],
  exhibe: [[S, 2572, 5, 'ropa'], [N, 2616, .8, 'tablero', '#e8d23a'], [N, 2494, 4, 'ropa'], [S, 2703, .8, 'tablero', '#17171b']],
  arboles: [[2710.5, S, 9.5, 'ficus', 5], [2700, S, 8, 'ficus', 4.4], [2691, N, 7, 'palma', 4.4], [2687, N, 6, 'palma', 4.4], [2612, S, 8.5, 'ficus', 4.4], [2595, S, 8, 'ficus', 5.6], [2572, S, 7.5, 'ficus', 5], [2511, S, 8.5, 'ficus', 4.8], [2497, S, 9, 'ficus', 4.8]],
  prep: () => { for (let b = 0; b < W.nb; b++) if (Math.abs(W.bCx[b] - 2494) < 6 && Math.abs(W.bCy[b] - 3581) < 7 && W.bR[b] > 25) W.bHide[b] = 1; },
  piezas: X => { const { c, s } = X, { BL } = c; bolardos(X, [[N, 2566, 2642], [S, 2566, 2642], [N, 2474, 2548], [S, 2474, 2548], [N, 2654, 2735], [S, 2654, 2735]]);
    gradas(X, S, 2474, 2486, 7.1, 6, [.69, .42, .31]);
    /* el lote del mercado artesanal: piso de concreto, carpas y banderines */
    const F = X.frente(S, 2488.8, 2516.8, 20.8), z = gt(F.a[0], F.a[1]) * .5 + gt(F.c[0], F.c[1]) * .5; for (let k = 0; k < 7; k++) for (let j = 0; j < 4; j++) { const P = (u, o) => { const p = enF(F, u, o, 0); return [p[0], p[1], gt(p[0], p[1]) + .06]; }; X.BT.quad(P(k * 4, j * 4), P(k * 4 + 4, j * 4), P(k * 4 + 4, j * 4 + 4), P(k * 4, j * 4 + 4), null, (k + j) % 2 ? [.5, .49, .46] : [.46, .45, .42]); }
    for (let k = 0; k < 8; k++) for (let j = 0; j < 3; j++) { if (hashM(k, j) < .16) continue; const u = 2.3 + k * 3.4, o = 2.2 + j * 4.9, p = enF(F, u, o, 0); carpa(X, F, gt(p[0], p[1]) + .05, u, o, 2.7, ['#e8e4da', '#2f6fb8', '#e8e4da', '#c8322a', '#e8e4da', '#3f8a4a'][(k + j * 2) % 6]); }
    for (let j = 0; j < 3; j++) { const o = 4.7 + j * 4.9; for (let k = 0; k < 40; k++) { const u = k * .7, h = 4.3 - Math.sin(k / 40 * Math.PI) * .8, P = (a, b) => enF(F, a, o, z + b); BL.tri(P(u, h), P(u + .5, h), P(u + .25, h - .45), null, k % 2 ? [.9, .76, .2] : [.8, .16, .16]); } }
    /* la torre de celular detrás de Davivienda, el tótem de Tigo y las rejas de los árboles */
    for (const [x, sd, o, col] of [[2709, S, 3.2, [.12, .24, .6]], [2615.5, S, 3.2, [.12, .24, .6]]]) { const p = c.pt(s(x), sd * o), G = c.marcoEje(s(x), sd * o), g0 = gt(p[0], p[1]) + c.ZA; caja(BL, G, -.35, .35, -.06, .06, g0, g0 + 1.9, col); caja(BL, G, -.35, .35, -.065, .065, g0 + 1.3, g0 + 1.75, [.8, .15, .15]); } },
});
function hashM(a, b) { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); }

/* ───────── carrera 7.ª, de la calle 25 a la 24: junto al parque ───────── */
export const T7F = tramo({
  id: 'c78-7f', cra: 7, x0: 2364.5, x1: 2456.8, HW: 3.95, corr: [[2369, -.8], [2456, -.8]], semilla: 7600, esp: ESP, vario: 1, vecino: true, tono: .95, postes: 0, comercio: 1, anden: 3.2, lienzo: [2048, 1024], farola: 1, salta: [[S, 2360, 2460]], estaciones: ['Claret'],
  paramento: [[S, 2374, 2456, 5.2]],
  cruces: [[2369, 'Cl. 25', { cebra: 'z' }], [2461, 'Cl. 24']],
  casas: [
    [N, 2444.8, 2458, { esp: 'rebaja', n: 3, h: 11.6, w: '#8a9aa8' }],
    [N, 2437, 2444.8, { n: 3, h: 11, w: '#e8dcb8', zo: '#17171b', and: 1, g: 'apa', u: 'BB', bal: 'par', balc: '#efe4c4', teja: 1, vf: '#5a4a3a', av: A('LA ANTIOQUEÑA', '#17171b', '#7ac84a', 'HOTEL LA MANSIÓN') }],
    [N, 2414.8, 2437, { esp: 'portico', n: 4, h: 12.4, w: '#eceae4' }],
    [N, 2394.4, 2415.4, { esp: 'nave', n: 3, h: 12.4, w: '#cdb487', multi: [[0, .3, { esp: 'nave', n: 3, w: '#cdb487' }], [.3, .78, { esp: 'portada', n: 3, w: '#cdb487' }], [.78, 1, { esp: 'nave', n: 3, w: '#cdb487' }]] }],
    [N, 2386.7, 2394.6, { n: 3, h: 9.4, w: '#dc7430', and: 1, zo: '#17171b', g: 'aa', u: 'J', vf: '#f0e8d8', av: A('PANADERÍA', '#e0a02a', '#5a2414') }],
    [N, 2371.8, 2386.7, { n: 2, h: 7.6, w: '#f0efea', and: 1, zo: '#e0b030', g: 'aapa', u: 'VBV', vf: '#e0b030', av: A('ESCUELA BIOENERGÉTICA', '#f0c83a', '#2a5a3a') }],
  ],
  libres: [
    [N, 2410.2, 2414.7, { esp: 'torre', h: 23, w: '#cdb487', lado: -1 }, 5.75, 4.5],
  ],
  separa: [[2373, 2456, -.75, 'tache']], letras: [[2452, -2.35, 'SOLO'], [2447.5, -2.35, 'BUS'], [2392, -2.35, 'SOLO'], [2387.5, -2.35, 'BUS']],
  rayas: [['c', 2373, 2456, -.45, .1], ['t', 2373, 2456, 1.75, .1]], flechas: [[2380, .6], [2380, 2.9]],
  trafico: [[.6, .5, .3], [2.85, .45, .3]], buses: [[2437, -2.4, { d: 'CUBA', r: 'T2' }]],
  motor: { motos: [2], dens: () => 0 },
  arboles: [[2450, N, 7, 'ficus', 4.9]],
  piezas: X => { const { c, s, zC } = X, { BL } = c; gradas(X, N, 2402.6, 2408.6, 7.5, 3, [.62, .55, .42]);
    /* la franja entre la calzada ancha de este tramo y la angosta del vecino */
    for (let o = -X.HW - .1; o < X.HW; o += 1.6) X.BT.quad(c.p3(s(2456.8) - .3, o, c.ZC - .02), c.p3(s(2456.8) + 1.6, o, c.ZC - .02), c.p3(s(2456.8) + 1.6, o + 1.6, c.ZC - .02), c.p3(s(2456.8) - .3, o + 1.6, c.ZC - .02), null, [.42, .42, .41]);
    /* la aguja de la torre, su cruz, y el techo a dos aguas de la nave */
    { const F = X.frente(N, 2410.2, 2414.7, 5.9), z = (gt(F.a[0], F.a[1]) + gt(F.c[0], F.c[1])) / 2 + c.ZA + 23, V = [enF(F, 0, 0, z), enF(F, F.l, 0, z), enF(F, F.l, -4.5, z), enF(F, 0, -4.5, z)], t = enF(F, F.l / 2, -2.25, z + 6.5); V.forEach((v, i) => BL.tri(v, V[(i + 1) % 4], t, null, i % 2 ? [.42, .3, .24] : [.5, .36, .28])); for (const [u, o] of [[.25, -.25], [F.l - .25, -.25], [F.l - .25, -4.25], [.25, -4.25]]) { const p = enF(F, u, o, 0); tubo(BL, p[0], p[1], z, z + 2, .3, .02, [.84, .74, .56], 6); } caja(BL, F, F.l / 2 - .06, F.l / 2 + .06, -2.31, -2.19, z + 6.3, z + 8, [.15, .15, .16]); caja(BL, F, F.l / 2 - .5, F.l / 2 + .5, -2.31, -2.19, z + 7.2, z + 7.34, [.15, .15, .16]); }
    { const F = X.frente(N, 2394.7, 2415, 7.4), z = (gt(F.a[0], F.a[1]) + gt(F.c[0], F.c[1])) / 2 + c.ZA, m = F.l * .5, P = (u, o, h) => enF(F, u, o, z + h), t = [.56, .33, .25]; BL.quad(P(0, 0, 12.3), P(m, 0, 18), P(m, -26, 18), P(0, -26, 12.3), null, t); BL.quad(P(m, 0, 18), P(F.l, 0, 12.3), P(F.l, -26, 12.3), P(m, -26, 18), null, t.map(v => v * .85)); BL.tri(P(0, 0, 12.3), P(F.l, 0, 12.3), P(m, 0, 18), null, [.8, .7, .52]); }
    /* la ciclorruta: hilera de taches amarillos al costado derecho */
    for (let q = s(2374); q < s(2452); q += 1.6) { const F = c.marcoEje(q, X.HW - .25), g0 = gt(F.a[0], F.a[1]); caja(BL, F, 0, .3, -.06, .06, g0 + c.ZC, g0 + c.ZC + .07, [.94, .72, .12]); } },
});

/* ───────── carrera 8.ª, de la calle 24 a la 20 ───────── */
export const T8C = tramo({
  id: 'c78-8c', cra: 8, x0: 2447.6, x1: 2823.6, HW: 2.6, corr: [[2452, .5], [2536, .6], [2548, 1.7], [2632, 1.8], [2642, 1.7], [2722, 1.7], [2734, 1.2], [2828, 1.1]], semilla: 8400, esp: ESP, vario: 1, vecino: true, piso: 'adoquin', tono: .95, postes: 0, comercio: 1, anden: 4.4, lienzo: [2048, 2048], farola: 1, salta: [[N, 2797, 2822], [S, 2795, 2824]],
  cruces: [[2452, 'Cl. 24', { cebra: 'z' }], [2544, 'Cl. 23', { cebra: 'b' }], [2637, 'Cl. 22', { cebra: 'b' }], [2729, 'Cl. 21', { cebra: 'z' }], [2828, 'Cl. 20']],
  paramento: [[S, 2526, 2541, 9]],
  casas: [
    /* norte, de la calle 20 a la 21 (f0 es el occidente) */
    [N, 2782.6, 2797.6, { n: 3, h: 10, w: '#d8ceb0', multi: [[0, .4, { n: 3, w: '#d8ceb0', zo: '#d8702e', g: 'aa', u: 'V', and: 0, av: A('DECORACIÓN HOGAR', '#d8702e', '#ffffff', 'FLORES'), aw: '#d8702e' }], [.4, 1, { n: 2, w: '#d8ceb0', zo: '#17171b', g: 'apa', u: 'JJ', vf: '#5a4a3a', av: A('CASINO EL FARAÓN', '#17171b', '#d8dce0') }]] }],
    [N, 2775.4, 2782.6, { n: 3, h: 10, w: '#dc8a4a', zo: '#8a4a24', g: 'aa', u: 'J', av: A('DEL SULTÁN', '#8a2430', '#f0d890', 'DECORACIÓN HOGAR'), aw: '#e08a2a' }],
    [N, 2753.8, 2763.2, { esp: 'ocres', n: 8, h: 24, w: '#eeece6' }],
    [N, 2735, 2753.4, { n: 7, h: 21.4, w: '#e6d8b0', w2: '#e8dcb8', multi: [[0, .55, { n: 7, w: '#efe8d4', w2: '#e6d8b4', zo: K.gr, g: 'aaa', u: 'VBV', bal: 'par', balc: '#d8904a', av: A('PAPELERÍA PRIMAVERA', '#f2f2ee', '#c8242a') }], [.55, 1, { n: 7, w: '#c8322a', w2: '#e6d8b4', zo: '#8a1c1c', g: 'aa', u: 'VB', bal: 'par', balc: '#d8904a', av: A('TROPICANA', '#c8242a', '#ffffff') }]] }],
    /* norte, de la calle 21 a la 22 */
    [N, 2707, 2726.6, { n: 2, h: 8.4, w: '#f0efea', multi: [[0, .45, { n: 2, w: '#a8c83a', zo: '#5a7a1c', g: 'aa', u: 'VV', av: A('LA 8.ª', '#5a7a1c', '#ffffff') }], [.45, 1, { n: 2, w: '#f0efea', zo: '#3f9a5a', g: 'aaa', u: 'J', vf: '#3a3c40', av: A('MEDINATE', '#3f9a5a', '#ffffff', 'LABORATORIO CLÍNICO') }]] }],
    [N, 2691.4, 2700.7, { esp: 'torreAzul', n: 14, h: 42, w: '#eceded' }],
    [N, 2670, 2679.2, { n: 4, h: 13, w: '#8a3a2e', w2: '#7a4030', zo: '#2a2422', g: 'apa', u: 'JJ', vf: '#3f8a6a', av: A('CASINO', '#5a1a1c', '#f0d060', 'CLUB DEPORTIVO PEREIRA') }],
    [N, 2641, 2651.7, { n: 3, h: 10.4, w: '#e6d8b0', zo: K.gr, g: 'aaa', u: 'BB', bal: 'par', balc: '#7a90a8', vf: '#3a4a5a', av: A('COMERCIALIZADORA', '#5a3a2a', '#f0e4c8') }],
    /* norte, de la calle 22 a la 23 */
    [N, 2610.3, 2631.5, { n: 3, h: 11.4, w: '#f0efea', multi: [[0, .34, { n: 3, w: '#b8302a', zo: '#17171b', g: 'aa', u: 'J', av: A('ANGEL', '#17171b', '#e83a3a') }], [.34, .68, { n: 3, w: '#f0efea', w2: '#e8e4da', fr: 1, tr: '#7a5034', zo: '#7a5034', g: 'aa', u: 'VV', vf: '#7a5034', av: A('FONDA', '#7a5034', '#f0e0b8') }], [.68, 1, { n: 3, w: '#f0efea', fr: 1, tr: '#7a5034', zo: '#7a5034', g: 'aa', u: 'VV', vf: '#7a5034', av: A('ODONTOLOGÍA', '#1c2f6a', '#ffffff') }]] }],
    [N, 2601.8, 2610.3, { n: 2, h: 8.4, w: '#2450b0', zo: '#1a3a8a', g: 'aaa', u: 'J', vf: '#e8e8e4', av: A('ONLY MUEBLES', '#1a3a9a', '#ffffff', '', { alto: 1 }) }],
    [N, 2585.2, 2594, { esp: 'idiomas', n: 3, h: 10, w: '#ecebe6' }],
    [N, 2576.8, 2585.2, { n: 3, h: 10, w: '#d4d2cc', zo: K.go, g: 'ca', sh: '#8d8f92', u: 'VV', av: A('FRUTOS SECOS', '#c8322a', '#ffffff') }],
    [N, 2569.4, 2576.8, { n: 3, h: 10, w: '#f0efea', zo: '#b8302a', g: 'aa', u: 'BB', rj: '#26262a', av: A('JOYERÍA', '#b8302a', '#f0d890') }],
    [N, 2562.3, 2569.4, { n: 3, h: 9.6, w: '#e0d6bc', zo: K.gr, g: 'aa', u: 'VV', av: A('RELOJERÍA', '#5a4a2a', '#f0e0b0') }],
    [N, 2548.8, 2562.3, { esp: 'monarca', n: 5, h: 15.8, w: '#d8ceb4' }],
    /* norte, de la calle 23 a la 24 */
    [N, 2527.1, 2541.4, { n: 4, h: 13.4, w: '#e6d8b0', multi: [[0, .45, { n: 4, w: '#f0efea', w2: '#e8e4da', zo: '#5a2f24', g: 'aa', u: 'VV', vf: '#5a2f24', av: A('IMPERIO DEL MAQUILLAJE', '#5a2f24', '#f0d8c0') }], [.45, 1, { n: 4, w: '#e6d8b0', zo: '#c8322a', g: 'raa', rj: '#17171b', u: 'BB', bal: 'par', balc: '#efe4c4', av: A('EMPANADAS Y POLLO', '#e8c83a', '#c8242a') }]] }],
    [N, 2520.4, 2527.1, { esp: 'hotelLago', n: 4, h: 12.4, w: '#efeeea' }],
    [N, 2513.2, 2520.4, { esp: 'hotelLago', n: 4, h: 12.4, w: '#efeeea' }],
    [N, 2498.6, 2513.2, { esp: 'real', n: 4, h: 14, w: '#f0efec', multi: [[0, .42, { esp: 'coomeva', n: 3, w: '#efeee8' }], [.42, 1, { esp: 'real', n: 4, w: '#f0efec' }]] }],
    [N, 2487.4, 2498.6, { esp: 'ocres', n: 6, h: 17, w: '#eeece6' }],
    [N, 2479.6, 2487.4, { esp: 'quijote', n: 4, h: 13.4, w: '#b8342c' }],
    [N, 2468.5, 2479.6, { n: 3, h: 10, w: '#d8b88a', zo: '#c8322a', g: 'aaa', u: 'JJ', av: A('ACCESORIOS', '#e8c83a', '#26262a'), aw: '#c8322a' }],
    [N, 2463, 2468.5, { n: 2, h: 7.6, w: '#6a4630', w2: '#d8a83a', zo: '#3a2418', g: 'aa', u: 'J', terr: 1, av: A('SAN PUÉS', '#5a3424', '#f0c83a') }],
    /* sur, de la calle 20 a la 21 (f0 es el oriente) */
    [S, 2779.5, 2794.8, { n: 2, h: 8, w: '#9c9ea0', w2: '#b4b6b8', zo: '#5a5c60', fr: 1, tr: '#8a8c90', g: 'aaaa', u: 'JJJ', vf: '#d4d6d8', av: A('DAVIVIENDA', '#e8e8e6', '#d8242a', '', { alto: 1 }) }],
    [S, 2771.9, 2779.5, { n: 2, h: 7, w: '#2f5fb8', w2: '#e8c43a', zo: '#e8c43a', g: 'aa', u: 'J', av: A('DROGAS SÚPER BARATAS', '#3f8a3a', '#f4e03a') }],
    [S, 2763.7, 2771.9, { esp: 'occidente', n: 8, h: 24, w: '#a3a5a6' }],
    [S, 2747.1, 2763.7, { n: 7, h: 21, w: '#dcdad4', multi: [[0, .5, { n: 7, w: '#dcdad4', zo: '#c8242a', g: 'aaa', u: 'VV', vf: '#3a3c40', av: A('TODO A $', '#c8242a', '#f4e03a', 'MUNDO DE OFERTAS') }], [.5, 1, { n: 7, w: '#e8e8e4', fr: 1, tr: '#26262a', zo: '#17171b', g: 'aa', u: 'JJ', vf: '#17171b', av: A('PIZZA', '#17171b', '#e8c83a') }]] }],
    [S, 2734.5, 2747.1, { n: 7, h: 21.6, w: '#eceae6', fr: 1, tr: '#26262a', zo: '#17171b', g: 'aaa', u: 'JJ', vf: '#17171b', av: A('AMERICAN TENNIS', '#c8242a', '#ffffff', 'HOTEL') }],
    /* sur, de la calle 21 a la 22 */
    [S, 2710.5, 2715.7, { n: 4, h: 13.4, w: '#f0efea', zo: K.gr, g: 'aa', u: 'BB', rj: '#3a3c40', av: A('CALZADO', '#2a5aa0', '#ffffff') }],
    [S, 2696.5, 2710.5, { n: 4, h: 12, w: '#dcd2b8', multi: [[0, .5, { n: 2, w: '#b8242a', w2: '#c02c30', zo: '#8a1c20', g: 'aa', av: A('Claro', '#c8242a', '#ffffff', '', { alto: 1 }) }], [.5, 1, { n: 4, w: '#e4e2dc', zo: '#2a5aa0', g: 'aa', u: 'VV', av: A('SERVICIO TÉCNICO', '#c8322a', '#ffffff'), aw: '#c8322a' }]] }],
    [S, 2684, 2696.5, { n: 3, h: 9.6, w: '#f0efea', zo: '#2a5aa8', g: 'aaaa', u: 'JJ', vf: '#5a6a7a', av: A('UNITÉCNICA', '#2a5aa8', '#ffffff', '', { alto: 1 }) }],
    [S, 2671.5, 2684, { n: 3, h: 11.4, w: '#dcdad4', multi: [[0, .55, { n: 3, w: '#dcdad4', zo: '#3f8a3a', g: 'aa', u: 'VV', av: A('LANAS Y TELAS', '#3f8a3a', '#f4e03a') }], [.55, 1, { n: 3, w: '#26262a', w2: '#dcdad4', zo: '#17171b', g: 'aa', u: 'V', av: A('BELLEZA', '#17171b', '#ffffff', 'MAQUILLAJE') }]] }],
    [S, 2663, 2669.3, { esp: 'abadia', n: 4, h: 14, w: '#e6e2d8' }],
    [S, 2652.6, 2659.2, { esp: 'abadia', n: 4, h: 13, w: '#e6e2d8' }],
    [S, 2647.4, 2652.6, { esp: 'abadia', n: 4, h: 13, w: '#e6e2d8' }],
    /* sur, de la calle 22 a la 23 */
    [S, 2622.6, 2633.4, { n: 3, h: 10, w: '#dcdcd6', multi: [[0, .5, { n: 2, w: '#e8d8b0', zo: '#d8702e', g: 'aa', u: 'V', av: A('CAFETERÍA', '#e08a2a', '#ffffff'), aw: '#e08a2a' }], [.5, 1, { n: 3, w: '#dcdcd6', zo: '#3f8a4a', g: 'aa', u: 'B', mat: 1, rj: '#3f8a4a', av: A('DROGUERÍA', '#3f8a4a', '#ffffff') }]] }],
    [S, 2609.9, 2622.6, { n: 2, h: 8, w: '#e8c0bc', w2: '#f0e4e0', zo: '#c8322a', zh: .7, g: 'apva', u: 'bVb', rj: '#f0efea', av: A('CASA DEPARTAMENTAL', '#f4f2ee', '#c8322a', 'PARTIDO DE LA U') }],
    [S, 2601, 2609.9, { n: 2, h: 8.8, w: '#c02c30', zo: '#8a1c20', g: 'aaa', u: 'J', vf: '#e8d0d0', av: A('ALBURA', '#c8242a', '#ffffff', '', { alto: 1 }) }],
    [S, 2595.6, 2601, { n: 3, h: 9, w: '#e8ece8', zo: K.gr, g: 'aa', u: 'B', bal: 'par', balc: '#7ac8b4', av: A('ASTRAL', '#6a4030', '#f0e4c8') }],
    [S, 2583.4, 2595.6, { n: 3, h: 9, w: '#f0eae8', multi: [[0, .5, { n: 2, w: '#dcceaa', w2: '#b8684a', m: 'lad', zo: K.gr, g: 'aa', u: 'VV', av: A('ALMACÉN', '#5a3a2a', '#f0e4c8') }], [.5, 1, { esp: 'triang', n: 2, w: '#f0eae8' }]] }],
    [S, 2572.4, 2583.4, { esp: 'fami', n: 2, h: 8.8, w: '#7a2a8a' }],
    [S, 2561.6, 2572.4, { esp: 'malla', n: 3, h: 9.4, w: '#3f8a5a' }],
    [S, 2557, 2561.6, { n: 2, h: 8.4, w: '#d8ceb0', zo: '#17171b', g: 'g', u: 'J', vf: '#17171b' }],
    [S, 2548.4, 2557, { n: 3, h: 10, w: '#a8583e', m: 'lad', zo: '#c8242a', g: 'aaa', u: 'JJ', vf: '#8a8c90', av: A('PUNTO DEL DESCUENTO', '#c8242a', '#ffffff') }],
    /* sur, de la calle 23 a la 24 */
    [S, 2517, 2526.8, { n: 2, h: 9, w: '#8a8c8e', m: 'gra', zo: '#5a5c5e', g: 'aaaa', u: 'JJ', vf: '#26262a', av: A('PLICA', '#26262a', '#ffffff', '', { alto: 1 }) }],
    [S, 2511.1, 2517, { n: 3, h: 10, w: '#f0efea', zo: '#c8242a', g: 'aa', u: 'B', bal: 'par', balc: '#f4f3ee', av: A('FUERA DE SERIE', '#c8242a', '#ffffff') }],
    [S, 2497.6, 2511.1, { n: 3, h: 10.4, w: '#c89a94', multi: [[0, .5, { n: 3, w: '#c88a84', zo: '#6a3a8a', g: 'aa', u: 'VV', av: A('MODA HOGAR', '#6a3a8a', '#ffffff') }], [.5, 1, { n: 2, w: '#dcdfe4', w2: '#4a7ab8', zo: '#2a5aa0', g: 'aa', u: 'J', av: A('TEXTILES', '#2a5aa0', '#ffffff') }]] }],
    [S, 2486.9, 2497.6, { n: 2, h: 8.4, w: '#a8583e', m: 'lad', zo: '#17171b', g: 'aaa', u: 'VV', av: A('MIL TELAS', '#f0c428', '#17171b', '', { alto: 1 }) }],
    [S, 2477.2, 2486.9, { esp: 'gq', n: 2, h: 8.4, w: '#4a1626' }],
    [S, 2470.6, 2477.2, { n: 3, h: 10, w: '#e6dcc0', w2: '#dcceaa', zo: '#d8702e', g: 'aa', u: 'V', av: A('CASA DE MANUALIDADES', '#f2f2ee', '#c8242a') }],
    [S, 2461.8, 2470.6, { n: 1, h: 5.4, w: '#1f5a34', zo: '#17452a', g: 'aaa', av: A('DROGAS SÚPER BARATAS', '#17452a', '#f4e03a') }],
  ],
  libres: [
    [N, 2763.4, 2775.2, { n: 7, h: 21, w: '#9c9ea0', zo: '#e8c43a', g: 'aaa', u: 'VJ', vf: '#5a5c60', av: A('LA LOCURA DE LA 21', '#6a3a9a', '#f4e03a') }, 7.2, 12],
    [N, 2700.9, 2706.8, { n: 3, h: 9.6, w: '#f0efea', w2: '#17171b', zo: '#17171b', g: 'g', u: 'B', bal: 'par', balc: '#f4f3ee', av: A('MEDI', '#17171b', '#ffffff') }, 7, 9],
    [N, 2679.4, 2691.2, { esp: 'omega', h: 7.4, w: '#ebeae6' }, 8.4, 11],
    [N, 2659.4, 2669.8, { esp: 'repub', h: 10.6, w: '#e8d694' }, 7.6, 10],
    [N, 2651.9, 2659.2, { n: 3, h: 9.8, w: '#e6d8b0', zo: '#5a2f34', g: 'aa', u: 'VV', vf: '#17171b', av: A('MAYORISTA', '#7a2434', '#f0e4c8'), aw: '#7a2434' }, 7.6, 10],
    [N, 2594.2, 2601.6, { n: 3, h: 9.4, w: '#f0efea', zo: K.gr, g: 'aa', u: 'BB', rj: '#26262a', av: A('HOGAR', '#3a3c40', '#ffffff') }, 7.4, 10],
    [N, 2455.8, 2462.8, { n: 2, h: 7.4, w: '#6a4630', w2: '#d8a83a', zo: '#c8322a', g: 'aa', u: 'J', lado: -1, av: A('DROGUERÍA', '#c8242a', '#ffffff') }, 5.4, 9],
    [S, 2715.9, 2724.6, { n: 3, h: 10, w: '#f0efea', w2: '#e4e2dc', zo: '#7a2434', g: 'aaa', u: 'V', lado: 1, av: A('LA 8.ª', '#7a2434', '#ffffff', 'CAFETERÍA RESTAURANTE') }, 7.2, 9],
    [S, 2795, 2805.6, { n: 2, h: 7.4, w: '#a8c83a', w2: '#b8d84a', zo: '#8a1c20', g: 'aaa', u: 'VV', vf: '#f0efea', av: A('AMA', '#c8242a', '#ffffff', 'MODA') }, 6.7, 9],
    [S, 2659.4, 2662.8, { esp: 'abadia', h: 13, w: '#e6e2d8' }, 7.2, 10],
    [S, 2456.6, 2461.6, { n: 1, h: 5.4, w: '#1f5a34', zo: '#17452a', g: 'a', lado: -1 }, 6.3, 9],
    [S, 2527, 2540, { esp: 'blanco', h: 11, w: '#dcdad4' }, 16, 5],
  ],
  rayas: [['t', 2458, 2822, -1.15, .11]], flechas: [[2622, .6], [2716, .6], [2532, .6], [2812, .6]],
  trafico: [[.55, .4, .35, 2458, 2820]], parqueados: [[2774, -1.85, 0, 0], [2752, -1.85, 0, 1], [2676, -1.85, 0, 0], [2688, -1.85, 0, 0], [2600, -1.85, 0, 0], [2490, -1.85, 0, 1]],
  motor: { motos: [3, 4, 4, 3], dens: () => 0 },
  puestos: [[N, 2800, '#c8322a'], [N, 2790, '#e8c83a'], [S, 2784, '#c8322a'], [N, 2744, '#e8c83a'], [N, 2720, '#3f8fd0'], [S, 2694, '#3f9a5a'], [N, 2662, '#d8482a'], [N, 2648, '#8a5ab0'], [S, 2606, '#2f6fb8'], [N, 2572, '#e8c83a'], [S, 2551, '#c8322a'], [N, 2531, '#3f9a5a'], [N, 2508, '#e88aa8'], [S, 2500, '#e8c83a'], [N, 2474, '#d87a2a']],
  exhibe: [[N, 2784, 5, 'frutas'], [N, 2604, 5, 'sillas'], [S, 2574, 5, 'ropa'], [S, 2566, 3, 'ropa'], [N, 2500, 4, 'ropa'], [S, 2512, 3, 'ropa'], [N, 2470, 3, 'cascos'], [S, 2682, .8, 'tablero', '#e8d23a'], [N, 2756, .8, 'tablero', '#6a3a9a']],
  arboles: [[2777, S, 8, 'ficus', 5], [2705, N, 8.5, 'ficus', 5], [2660, N, 10, 'ficus', 5.1], [2620, S, 8, 'ficus', 5], [2621, N, 8.5, 'ficus', 5.1], [2530, S, 8.5, 'ficus', 6], [2499, N, 8, 'ficus', 4.7], [2512, N, 8.5, 'ficus', 4.7], [2486, S, 8, 'ficus', 4.8], [2459, S, 6, 'palma', 5]],
  piezas: X => { const { c } = X, { BL } = c; gradas(X, N, 2682.6, 2688, 8.4, 5, [.7, .4, .28]);
    /* la plazoleta de ladrillo con las tres astas */
    const F = X.frente(S, 2527, 2540, 15.8); for (let u = 0; u < F.l - .2; u += 1.1) for (let o = 0; o < 9; o += 1.1) { const P = (a, b) => { const p = enF(F, Math.min(F.l, a), b, 0); return [p[0], p[1], gt(p[0], p[1]) + .17]; }, k = .9 + hashM(u * 3, o) * .2; X.BT.quad(P(u, o), P(u + 1.08, o), P(u + 1.08, o + 1.08), P(u, o + 1.08), null, [.66 * k, .36 * k, .27 * k]); }
    [[.82, .72, .16], [.9, .9, .88], [.75, .14, .16]].forEach((col, i) => { const u = 3.4 + i * 2.6, p = enF(F, u, 4.6, 0), z = gt(p[0], p[1]) + .15; tubo(BL, p[0], p[1], z, z + 8, .06, .035, [.8, .81, .83], 7); caja(BL, F, u - .3, u + .3, 4.3, 4.9, z, z + .4, [.72, .7, .66]); const P = (a, h) => enF(F, u + a, 4.6 + Math.sin(a * 2) * .1, z + h); BL.quad(P(.05, 6.7), P(1.5, 6.6), P(1.5, 7.7), P(.05, 7.8), null, col); }); },
});

/* ───────── carrera 8.ª, de la calle 25 a la 24: junto al parque ───────── */
export const T8D = tramo({
  id: 'c78-8d', cra: 8, x0: 2354.6, x1: 2447.6, HW: 3.4, corr: [[2359, 1.4], [2447, 1.4]], semilla: 8500, esp: ESP, vario: 1, vecino: true, tono: .95, postes: 0, comercio: 1, anden: 4.7, lienzo: [2048, 1024], farola: -1, salta: [[N, 2350, 2452]], estaciones: ['El Lago'],
  paramento: [[N, 2363, 2447, 4.6]],
  cruces: [[2359, 'Cl. 25', { cebra: 'z' }], [2452, 'Cl. 24']],
  casas: [
    [S, 2435.4, 2440.3, { n: 2, h: 7.4, w: '#ecebe4', w2: '#dcdad2', zo: '#26262a', g: 'aa', u: 'J', av: A('CASINO', '#17171b', '#f0d060') }],
    [S, 2432.4, 2435.4, { n: 2, h: 7.4, w: '#8f8f8b', zo: '#26262a', g: 'a', u: 'V' }],
    [S, 2428.4, 2432.4, { esp: 'oro', n: 2, h: 7.4, w: '#8f8f8b' }],
    [S, 2424.4, 2428.4, { n: 2, h: 7.4, w: '#3a3c3e', m: 'gra', zo: '#17171b', g: 'aa', u: 'J', av: A('ALMUERZOS', '#f0c428', '#3a2414') }],
    [S, 2414.6, 2424.4, { esp: 'aviva', n: 3, h: 9, w: '#8a2430', multi: [[0, .35, { esp: 'blanco', n: 2, w: '#e6e4de' }], [.35, 1, { esp: 'aviva', n: 3, w: '#8a2430' }]] }],
    [S, 2404.3, 2414.6, { esp: 'aladdin', n: 2, h: 9.4, w: '#17171b' }],
    [S, 2401.5, 2404.3, { n: 2, h: 9.4, w: '#17171b', g: '.', u: '.' }],
    [S, 2383.5, 2394.1, { n: 2, h: 8.6, w: '#dcceaa', zo: K.gr, g: 'aaaa', u: 'VV', av: A('COLCHONES', '#24489a', '#ffffff', 'FÁBRICA', { alto: 1 }), aw: '#c8242a' }],
    [S, 2362, 2372, { n: 4, h: 12.4, w: '#efeee8', fr: 1, tr: '#e0ae3a', zo: '#c8322a', g: 'aa', u: 'BB', bal: 'par', balc: '#e0ae3a', av: A('SÚPER MARIO', '#f0c428', '#c8242a') }],
    [S, 2374, 2383.5, { esp: 'mario', n: 4, h: 12.4, w: '#efeee8' }],
  ],
  libres: [
    [S, 2440.5, 2446.4, { n: 2, h: 7.6, w: '#f0ede2', zo: '#8a1c20', g: 'aa', u: 'BB', rj: '#26262a', lado: 1, av: A('CASINO', '#8a1c20', '#f4e08a', 'HOTEL') }, 6.2, 9],
    [S, 2394.3, 2401.3, { n: 4, h: 12, w: '#f0efea', zo: '#8d8f92', g: 'aa', u: 'VV', vf: '#5a5c60', av: A('VIRTUAL', '#6a6c70', '#ffffff') }, 6.4, 8],
    [S, 2369.4, 2373.8, { n: 4, h: 12.4, w: '#efeee8', fr: 1, tr: '#e0ae3a', zo: '#c8322a', g: 'aa', u: 'B', bal: 'par', balc: '#e0ae3a' }, 6.2, 9],
  ],
  separa: [[2363, 2447, -.15, 'cordon']], letras: [[2368, 1.7, 'SOLO'], [2372.5, 1.7, 'BUS'], [2436, 1.7, 'SOLO'], [2440.5, 1.7, 'BUS']],
  rayas: [['c', 2363, 2447, -.5, .1]], flechas: [[2440, -1.9]],
  trafico: [[-1.95, .6, .35]], buses: [[2398, 1.75, { d: 'DOSQUEBRADAS', r: 'T1' }]],
  motor: { motos: [3], dens: () => 0 },
  puestos: [[S, 2442, '#8a8c90'], [S, 2390, '#e8c83a']], exhibe: [[S, 2388, 2, 'colchones']],
  piezas: X => { const { c, s } = X;
    /* la franja entre la calzada ancha de este tramo y la angosta del vecino */
    for (let o = -X.HW - .1; o < X.HW; o += 1.6) X.BT.quad(c.p3(s(2447.6) - .3, o, c.ZC - .02), c.p3(s(2447.6) + 1.6, o, c.ZC - .02), c.p3(s(2447.6) + 1.6, o + 1.6, c.ZC - .02), c.p3(s(2447.6) - .3, o + 1.6, c.ZC - .02), null, [.42, .42, .41]);
  },
  arboles: [[2395, S, 8, 'ficus', 5.4], [2376, S, 8, 'ficus', 5.4], [2433, S, 7, 'ficus', 5.4]],
});
export { ROPA, VAR, LENTE, g, fondo, locales, media, ojiva, clampo, pCurvo, pCiego, hashM, ESP as ESP3 };
