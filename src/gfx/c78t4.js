/* Carreras 7.ª y 8.ª, tramo 4: de la calle 25 a la 29. Street View de marzo de 2024.
   · Carrera 7.ª: asfalto, con el carril «SOLO BUS» en concreto al costado izquierdo, tras los taches amarillos, dos carriles y la ciclorruta; árboles grandes en los dos andenes.
     Hotel Milán, Audifarma, Surtimuebles, la torre blanca curva, la licorera de la 26, el edificio salmón de la 27, los hoteles Consota y César, las
     pinturas, la escuela de música, el restaurante Pekín y la estación Cañarte.
   · Carrera 8.ª: concreto, carril del bus al norte tras el sardinel amarillo y un solo carril para los demás. Listo el Pollo, hotel El Edén, Musical Cedar,
     el SENA (bloque crema y bloque verde), Contraseña, Comfamiliar, el parqueadero de rayas, el almacén azul y naranja y la estación Mercados.
   Estimado: alturas en metros, fondo de las casas que el mapa no trae, letreros ilegibles (van por su oficio), mercancía, y el largo exacto de cada frente. */
import { W } from '../world.js';
import { tramo, A, N, S, K, rgb, enF, caja, barra, tubo, gt, pie, sucia, local, letrero } from './carreras78.js';
import { ROPA, VAR, g, fondo, locales, media, clampo, pCurvo, pCiego } from './c78t3b.js';

/* ───────── carrera 7.ª ───────── */
/* la licorera de la 26: azul y rojo con las botellas pintadas */
function pLicorera(d, w, h) { fondo(d, w, h, '#5aa6d8'); d.f(0, h - .9, w, .9, '#c8242a'); d.t('LICORERA', w * .5, h - .45, .62, '#ffffff', { wt: '900', mw: w * .6, lit: '#fff0c0' }); d.f(w * .62, -1.2, w * .38, h + .3, '#26262e'); const B = ['#3f7a3a', '#8a4a1c', '#e8c83a', '#c8322a', '#e8e4da'];
  for (let k = 0; k < 7; k++) { const x = w * .03 + k * w * .035, c = B[k % 5]; d.f(x, .9, .26, 1.1, c); d.f(x + .08, 2, .1, .4, c); d.f(x + .02, 1.2, .22, .35, '#f4f0e4'); } local(d, w * .3, 0, w * .3, 2.6, B); for (let k = 0; k < 6; k++) d.f(w * .65 + (k % 3) * w * .11, .8 + (k > 2 ? 1.05 : 0), w * .09, .9, ['#e8c83a', '#e8e4da', '#c8242a', '#3f8fd0', '#e08a2a', '#8a3a9a'][k]); pie(d, w); }
/* el edificio salmón de la 27: balcones de concreto y ventanas corridas */
const pSalmon = (t, bg, fg) => (d, w, h) => { fondo(d, w, h, '#dc8a64'); const f = Math.max(3, Math.round((h - 3.9) / 2.8)), hf = (h - 3.9) / f; for (let j = 0; j < f; j++) { const y = 3.9 + j * hf; d.gl(.3, y + 1, w - .6, hf - 1.35, g(1.1)); d.f(0, y, w, .95, '#b8b2a6'); d.n(0, y, w, .95, 8, ['rgba(70,64,56,.25)', 'rgba(255,255,255,.18)'], .08, .3); d.f(0, y + .92, w, .08, '#d8d2c6'); } d.f(0, h - .4, w, .4, '#c87650'); d.f(0, -1.2, w, 5.1, '#3a3430'); if (t) letrero(d, .15, 2.8, w - .3, .95, t, bg, fg); locales(d, w, Math.max(1, Math.round(w / 3.6)), VAR); pie(d, w); };
/* vidriera y cortinas azules de la eléctrica */
function pElec(d, w, h) { fondo(d, w, h, '#efeeea'); const hf = (h - 3.9) / 2; for (let j = 0; j < 2; j++) { const y = 3.9 + j * hf; d.gl(.4, y + .8, w - .8, hf - 1.3, g(1.1)); for (let q = .4; q < w - 1; q += 2.2) d.f(q, y + .8, .7, hf - 1.3, 'rgba(36,72,180,.82)'); d.f(0, y, w, .16, '#17171b'); } d.f(0, h - .4, w, .4, '#17171b'); d.f(0, 2.75, w, 1, '#1c3fa8'); d.t('AZUL ELÉCTRICO', w / 2, 3.25, .62, '#ffffff', { wt: '900', mw: w * .84, lit: '#bcd0ff' }); d.f(0, -1.2, w, 3.9, '#17171b'); locales(d, w, 2, ['#2f5fb0', '#e8e4da', '#8a8c90', '#e0b030']); pie(d, w); }
/* la nave blanca de franjas ocres */
function pNaveOcre(d, w, h) { fondo(d, w, h, '#efece2'); for (const x of [0, w * .3, w * .64, w - .6]) d.f(clampo(x, w), -1.2, .6, h + 1.2, '#c8923a'); d.f(0, h - 1.1, w, .3, '#c8923a'); d.f(0, 3.1, w, .25, '#c8923a'); d.f(w * .4, 0, w * .2, 2.8, '#5a3a26'); for (let q = 0; q < 5; q++) d.f(w * .4 + q * w * .04, 0, .03, 2.8, '#2a1a10'); for (const x of [.12, .74]) { d.gl(w * x, 1, w * .13, 1.5, g(.6)); d.bars(w * x, 1, w * .13, 1.5, '#e8e4da', .16); } d.el(w / 2, h - 2.1, .7, .7, '#c8923a'); d.el(w / 2, h - 2.1, .55, .55, '#33404a'); d.t('CENTRO CRISTIANO', w / 2, 3.65, .42, '#7a4a1a', { wt: '900', mw: w * .5 }); pie(d, w); }
/* casa antigua de ladrillo con balcón de madera */
function pMadera(d, w, h) { fondo(d, w, h, '#a8583e'); for (let q = 0; q < h; q += .075) d.f(0, q, w, .016, 'rgba(232,222,205,.35)'); const y = 3.2, n = Math.max(2, Math.round(w / 2)), m = w / n; for (let k = 0; k < n; k++) { d.f(m * k + m * .22, y + .1, m * .56, 2.3, '#5a3420'); d.f(m * k + m * .49, y + .1, .03, 2.3, '#2a160c'); d.f(m * k + m * .16, y + 2.4, m * .68, .12, '#e8dcc0'); } d.f(0, y - .15, w, .2, '#4a2a18'); for (let q = .1; q < w; q += .2) d.f(q, y, .07, .95, '#6a4024'); d.f(0, y + .92, w, .1, '#4a2a18'); for (let k = 0; k <= n; k++) d.f(Math.min(w - .14, m * k), y, .14, h - y, '#4a2a18'); d.g(0, h - .5, w, .5, '#7a3c28', '#a85a3e'); locales(d, w, n, VAR, 2.5); pie(d, w); }
/* azul claro con flores pintadas y arcos */
function pFloral(d, w, h) { fondo(d, w, h, '#a8cfe4'); const C = ['#e0508e', '#f0c83a', '#ffffff', '#c83a4a', '#8a4a9a']; for (let k = 0; k < w * 4; k++) { const x = .3 + d.R() * (w - .6), y = .6 + d.R() * (h - 1.6), c = C[(d.R() * 5) | 0], r = .1 + d.R() * .1; for (let q = 0; q < 5; q++) d.el(x + Math.cos(q * 1.257) * r, y + Math.sin(q * 1.257) * r, r * .75, r * .75, c); d.el(x, y, r * .5, r * .5, '#e8a82a'); d.f(x - .015, y - r * 4, .03, r * 3, '#3f8a4a'); }
  for (let k = 0; k < 2; k++) { const x = w * (k + .5) / 2, r = w * .17; d.f(x - r - .12, 0, r * 2 + .24, 1.9, '#f4f2ec'); d.poly(media(x, 1.9, r + .12, .72), '#f4f2ec'); local(d, x - r, 0, r * 2, 1.9, C); d.poly(media(x, 1.9, r, .6), '#2a3038'); } d.f(0, h - .95, w, .8, '#1c2f6a'); d.t('DETALLES Y FLORES', w / 2, h - .55, .46, '#ffffff', { wt: '900', mw: w * .84, lit: '#dce6ff' }); pie(d, w); }
/* cuadro de llantas y rines */
function pLlantas(d, w, h) { fondo(d, w, h, '#1f1f23'); d.f(0, h - 1.15, w, 1, '#2f8a3a'); d.t('LLANTAS Y RINES', w / 2, h - .65, .6, '#f4e03a', { wt: '900', mw: w * .84, lit: '#fff48a' }); d.g(.3, 0, w - .6, 2.6, '#101012', '#2c2c32'); d.lit(.3, .8, w - .6, 1.8, 'rgba(230,240,255,.5)'); for (let r = 0; r < 2; r++) for (let x = .9, k = 0; x < w - .6; x += 1.05, k++) { const y = .55 + r * 1.1; d.el(x, y, .5, .5, '#0a0a0c'); d.el(x, y, .32, .32, k % 3 ? '#b8bcc2' : '#8a8e94'); d.el(x, y, .1, .1, '#26262a'); for (let q = 0; q < 5; q++) d.el(x + Math.cos(q * 1.257) * .2, y + Math.sin(q * 1.257) * .2, .06, .06, '#26262a'); } pie(d, w); }

/* ───────── carrera 8.ª ───────── */
/* el SENA: bloque crema de franjas salmón y ventanas largas */
function pSenaCrema(d, w, h) { fondo(d, w, h, '#ece0c0'); const f = 3, hf = (h - 1.2) / f, n = Math.round(w / 4.2), m = w / n; for (let j = 0; j < f; j++) { const y = j * hf; d.f(0, y + hf - .55, w, .55, '#dc9078'); for (let k = 0; k < n; k++) if (j || k % 4 !== 1) { d.f(m * k + .3, y + .95, m - .6, hf - 1.75, '#f6efdc'); d.gl(m * k + .4, y + 1.05, m - .8, hf - 1.95, g(.85, { fr: '#8a8c90' })); } else { d.f(m * k + .6, 0, m - 1.2, 2.7, '#a8322a'); d.f(m * (k + .5) - .03, 0, .06, 2.7, '#5a1a16'); } } for (let k = 0; k <= n; k += 2) d.f(clampo(m * k - .2, w), 0, .4, h, '#e0d2ae'); d.f(0, h - .5, w, .5, '#dc9078'); d.f(0, -1.2, w, 1.7, '#b8745e'); if (w > 20) d.t('SENA', w * .12, h - 1.05, .8, '#2f8a3a', { wt: '900', lit: '#8af09a' }); pie(d, w); }
/* el bloque verde, con los parteluces negros y la celosía de madera */
function pSenaVerde(d, w, h) { fondo(d, w, h, '#a8c49a'); const n = Math.round(w / 3.4), m = w / n, f = 3, hf = (h - 1.6) / f; for (let k = 0; k < n; k++) { const x = m * k, cel = k === n - 4, ent = k === n - 6; for (let j = 0; j < f; j++) { const y = 1.2 + j * hf; if (cel) { for (let q = y; q < y + hf - .2; q += .22) d.f(x + .2, q, m - .4, .13, '#9a6a3e'); continue; } if (ent && !j) { d.g(x + .1, 0, m - .2, hf + .4, '#22282a', '#4a5450'); d.lit(x + .1, .8, m - .2, hf - .6, 'rgba(255,240,206,.7)'); for (let q = 0; q < 6; q++) d.f(x + .1, -.1 + q * .17, m - .2, .11, q % 2 ? '#9a9a94' : '#b4b4ae'); d.f(x - .3, hf + 1, m + .6, .3, '#2f5a3a'); continue; } d.gl(x + .3, y + .4, m - .6, hf - .9, g(.7, { c0: '#7a96a0', fr: '#26302c' })); for (let q = 1; q < 4; q++) d.f(x + .3 + (m - .6) * q / 4 - .05, y + .2, .1, hf - .5, '#17201c'); d.f(x + .2, y + hf - .45, m - .4, .16, '#c4dab6'); } d.f(clampo(x - .16, w), 0, .32, h, '#8fae82'); } d.f(0, -1.2, w, 2.2, '#2f5a3a'); d.f(0, h - .6, w, .6, '#2f5a3a'); d.t('SENA · CENTRO DE COMERCIO Y SERVICIOS', w * .3, h - .3, .42, '#f0f4ea', { wt: '900', mw: w * .4, lit: '#f0f4ea' }); pie(d, w); }
/* Comfamiliar: blanco con pilastras y zócalo azules y calados de ladrillo */
function pComfa(d, w, h) { fondo(d, w, h, '#f0f0ec'); const n = Math.max(2, Math.round(w / 3.8)), m = w / n, f = 2, hf = (h - .8) / f; for (let k = 0; k < n; k++) for (let j = 0; j < f; j++) { const x = m * k + .5, y = j * hf; if ((k + j) % 4 === 1) { for (let q = 0; q < 7; q++) for (let r = 0; r < 6; r++) d.f(x + q * (m - 1) / 7, y + 1.1 + r * .24, (m - 1) / 7 - .06, .18, q + r & 1 ? '#a8583e' : '#8a4430'); } else d.gl(x, y + 1.1, m - 1, hf - 1.7, g((m - 1) / 3)); d.f(m * k, y + hf - .1, m, .2, '#d8d8d2'); } for (let k = 0; k <= n; k++) d.f(clampo(m * k - .25, w), -1.2, .5, h + 1.2, '#2a62b8'); d.f(0, -1.2, w, 2, '#2a62b8'); d.f(0, h - .5, w, .5, '#2a62b8'); if (w > 8) d.t('Comfamiliar', w / 2, h - .95, .62, '#2a62b8', { wt: '900', mw: w * .5, lit: '#8ab8ff' }); pie(d, w); }
/* El Placer: crema con franjas verdes voladas y pilares azules */
function pPlacer(d, w, h) { fondo(d, w, h, '#ece2c4'); const f = 4, hf = (h - 4) / f; for (let j = 0; j < f; j++) { const y = 4 + j * hf; d.gl(.4, y + .95, w - .8, hf - 1.35, g(1)); d.f(0, y, w, .7, '#5a9a5a'); d.f(0, y, w, .12, '#3a6a3c'); } d.f(0, h - .4, w, .4, '#5a9a5a'); letrero(d, .15, 2.85, w - .3, 1.05, 'EL PLACER', '#f6f5f0', '#17171b', 'COLCHONES'); locales(d, w, 2, ['#e8ecf4', '#8aa0c8', '#c8d0e0', '#e8e4da']); for (let q = 0; q < 4; q++) d.f(clampo(w * q / 3 - .3, w), -1.2, .55, 4, '#24489a'); pie(d, w); }
/* el almacén azul de cornisas naranja */
function pAzulNar(d, w, h) { fondo(d, w, h, '#2458b0'); d.f(0, h - .7, w, .7, '#e8782a'); d.f(0, h * .55, w, .45, '#e8782a'); const n = Math.round(w / 3.6), m = w / n; for (let k = 0; k < n; k++) { d.gl(m * k + .5, h * .55 + .7, m - 1, h * .45 - 1.8, g(.8)); if (k === n - 1) { d.g(m * k + .3, 0, m - .6, 2.9, '#1c2a1c', '#3f5a34'); for (let q = 0; q < 60; q++) d.el(m * k + .4 + d.R() * (m - .8), d.R() * 1.9, .16, .13, ['#3f8a3a', '#5aa84a', '#2f6a2c', '#c83a6a'][(d.R() * 4) | 0]); } else local(d, m * k + .3, 0, m - .6, 2.9, VAR); } for (let k = 0; k <= n; k++) d.f(clampo(m * k - .25, w), -1.2, .5, h * .55 + 1.2, '#1a4490'); letrero(d, .4, 3.05, m * 1.3, .9, 'ZENÚ', '#c8242a', '#ffffff'); letrero(d, m * 1.6, 3.05, m * 2.1, .9, 'EL PROVEEDOR DEL PERRERO', '#f0c82c', '#c8242a'); letrero(d, m * 3.9, 3.05, w - m * 3.9 - .3, .9, 'VIVERO', '#2f8a3a', '#ffffff'); pie(d, w); }
/* Mundo Mascotas: antepechos de rombos */
function pMascotas(d, w, h) { fondo(d, w, h, '#e6d8b4'); const f = 3, hf = (h - 3.9) / f; for (let j = 0; j < f; j++) { const y = 3.9 + j * hf; d.gl(.4, y + 1, w - .8, hf - 1.35, g(1)); d.f(0, y, w, .95, '#7a4a30'); for (let x = .4; x < w - .3; x += .8) d.poly([[x - .3, y + .47], [x, y + .85], [x + .3, y + .47], [x, y + .1]], '#e6d8b4'); } d.f(0, h - .35, w, .35, '#7a4a30'); d.f(0, 2.8, w, 1.05, '#3a9a4a'); d.t('MUNDO MASCOTAS', w / 2, 3.33, .62, '#ffffff', { wt: '900', mw: w * .86, lit: '#d8ffd8' }); d.f(0, -1.2, w, 4, '#f0f0ea'); locales(d, w, 2, ['#e0b030', '#c83a3a', '#3f8fd0', '#8a5a34']); pie(d, w); }
/* los billares San Diego y la cantina de la 29 */
function pBillares(d, w, h) { fondo(d, w, h, '#e8dcb4'); d.f(0, h * .52, w, h * .48, '#2a5aa8'); for (const q of [.1, .42, .72]) { d.gl(w * q, h * .6, w * .18, h * .24, g(.6)); } d.f(0, -1.2, w, 2.1, '#a8583e'); for (let q = 0; q < .9; q += .075) d.f(0, q, w, .016, 'rgba(232,222,205,.4)'); d.g(w * .32, 0, w * .36, 2.5, '#14201a', '#2c4a3a'); d.f(w * .36, .8, w * .28, .12, '#2f8a4a'); d.lit(w * .32, .4, w * .36, 2.1, 'rgba(150,255,190,.45)'); d.f(w * .06, 2.5, w * .88, .35, '#2f8a4a'); letrero(d, .3, 2.95, w - .6, .95, 'SAN DIEGO', '#f0ead4', '#24489a', 'CLUB DE BILLARES'); for (let k = 0; k < 6; k++) d.el(w * (.12 + k * .028), 1.5, .11, .11, ['#e8c83a', '#c8242a', '#2458b0', '#2f8a3a', '#17171b', '#e08a2a'][k]); pie(d, w); }
const pCantina = av => (d, w, h) => { fondo(d, w, h, '#f0c42c'); d.f(0, -1.2, w, 2, '#c8872a'); const n = Math.max(2, Math.round(w / 3)), m = w / n; for (let k = 0; k < n; k++) { d.f(m * k + m * .25, 0, m * .5, 2.3, '#1f4ea8'); d.f(m * (k + .5) - .02, 0, .04, 2.3, '#0f2a60'); d.f(m * k + m * .25, 3.9, m * .5, h - 5, '#1f4ea8'); d.gl(m * k + m * .3, 4, m * .4, h - 5.2, g(.6)); } d.f(0, 2.55, w, .22, '#1f4ea8'); if (av) { d.f(w * .06, 2.55, w * .88, 1, '#1f4ea8'); d.t('CANTINA BAR', w * .5, 3.05, .62, '#f4e03a', { wt: '900', mw: w * .7, lit: '#fff48a' }); } else { d.f(w * .3, 3.1, w * .4, .7, '#e8dcb4'); d.t('LA 29', w * .5, 3.46, .4, '#8a2420', { wt: '900', mw: w * .3 }); } d.f(0, h - .4, w, .4, '#1f4ea8'); sucia(d, w, h, .8); pie(d, w); };
/* hotel El Edén: baldosa blanca y balcones curvos de baranda roja */
function pEden(d, w, h) { fondo(d, w, h, '#efefec'); for (let q = 0; q < h; q += .3) d.f(0, q, w, .014, 'rgba(0,0,0,.14)'); for (let q = 0; q < w; q += .3) d.f(q, 0, .014, h, 'rgba(0,0,0,.1)'); const f = Math.max(3, Math.round((h - 3.9) / 2.9)), hf = (h - 3.9) / f; for (let j = 0; j < f; j++) for (const q of [.05, .55]) { const y = 3.9 + j * hf; d.g(w * q, y + .2, w * .4, hf - .6, '#2a2f34', '#5a5e62'); if (d.R() < .5) d.lit(w * q, y + .4, w * .4, hf - .9, 'rgba(255,220,170,.6)'); d.f(w * q - .1, y, w * .4 + .2, .22, '#dcdcd8'); d.bars(w * q - .1, y + .2, w * .4 + .2, .8, '#c8242a', .13); d.f(w * q - .1, y + .98, w * .4 + .2, .08, '#c8242a'); } d.f(w * .475, 5, .55, h - 6.4, '#c8242a'); [...'HOTEL EL EDÉN'].forEach((c, i) => d.t(c, w * .475 + .27, h - 1.8 - i * .62, .46, '#ffffff', { wt: '900', lit: '#ffd0d0' })); letrero(d, .15, 2.8, w - .3, .95, 'COLHOGAR', '#c8242a', '#ffffff'); locales(d, w, 2, ['#e8ecf4', '#8aa0c8', '#c8a878', '#e8e4da']); pie(d, w); }
/* Musical Cedar: terracota de balcones con la banda gris */
const pCedar = t => (d, w, h) => { fondo(d, w, h, '#b8603e'); const f = Math.round((h - 4.2) / 2.75), hf = (h - 4.2) / f; for (let j = 0; j < f; j++) { const y = 4.2 + j * hf; d.g(.35, y + .9, w - .7, hf - 1.1, '#2c3034', '#5c6064'); for (let q = .35; q < w - .5; q += 1.25) d.f(q, y + .9, .07, hf - 1.1, '#e0dcd2'); if (d.R() < .6) d.lit(.35, y + .9, w * .45, hf - 1.1, 'rgba(255,226,180,.6)'); d.g(.1, y, w - .2, .92, '#a04e30', '#cc7450'); } d.f(0, h - .5, w, .5, '#a04e30'); d.f(0, 3, w, 1.15, '#3a3c42'); if (t) d.t(t, w / 2, 3.57, .66, '#f4f2ea', { wt: '900', mw: w * .82, lit: '#ffffff' }); d.f(0, -1.2, w, 4.2, '#4a4c50'); locales(d, w, Math.max(1, Math.round(w / 3.5)), ['#8a4a24', '#c8842a', '#17171b', '#e8e4da'], 2.8); pie(d, w); };
/* Contraseña: cristal negro */
function pContra(d, w, h) { fondo(d, w, h, '#17171b'); d.gl(.2, 3.6, w - .4, h - 4.1, { c0: '#3a4048', c1: '#0c0e12', m: 1.1, fr: '#2a2c32', lit: 'rgba(230,240,255,.35)' }); for (let y = 3.6; y < h; y += 1.6) d.f(0, y, w, .06, '#3a3c44'); d.f(0, 2.75, w, .95, '#0c0c10'); d.t('CONTRASEÑA', w / 2, 3.2, .6, '#ffffff', { wt: '700', mw: w * .8, lit: '#ffffff' }); locales(d, w, 1, ROPA); pie(d, w); }
/* el pórtico de columnas con la balaustrada */
function pBalaus(d, w, h) { fondo(d, w, h, '#c4c6c8'); const n = Math.max(2, Math.round(w / 3)), m = w / n, y = 3.7; d.g(0, 0, w, 3.4, '#3a3e42', '#6a6e72'); for (let k = 0; k < n; k++) { local(d, m * k + .5, 0, m - 1, 2.6, VAR); d.gl(m * k + .5, y + .9, m - 1, h - y - 1.5, g(.8)); } d.f(0, 3.2, w, .5, '#f0f0ec'); for (let q = .1; q < w; q += .24) { d.f(q, y, .1, .75, '#f4f3ee'); d.el(q + .05, y + .3, .09, .16, '#f4f3ee'); } d.f(0, y + .75, w, .14, '#f4f3ee'); for (let k = 0; k <= n; k++) { const x = clampo(m * k - .25, w); d.g(x, -1.2, .5, 4.4, '#dededa', '#fbfaf6'); d.f(x - .08, 3, .66, .22, '#f4f3ee'); } d.f(0, h - .4, w, .4, '#f0f0ec'); pie(d, w); }
/* tapia crema con el mural de flores */
function pMuroFlor(d, w, h) { fondo(d, w, h, '#e8d8b0'); d.f(0, 0, w, h * .72, '#4a8a4e'); d.graf(.3, .2, w * .45, 1.8, 4); const C = ['#e8782a', '#f0a83a', '#e0508e', '#f4e8c8']; for (let k = 0; k < w * 2.4; k++) { const x = w * .45 + d.R() * w * .52, y = .4 + d.R() * h * .55, r = .16 + d.R() * .16, c = C[(d.R() * 4) | 0]; for (let q = 0; q < 6; q++) d.el(x + Math.cos(q * 1.047) * r, y + Math.sin(q * 1.047) * r, r * .6, r * .6, c); d.el(x, y, r * .5, r * .5, '#5a2a14'); } d.f(0, h - .25, w, .25, '#a8583e'); d.f(w * .02, 0, 1, 2.1, '#5a3a26'); pie(d, w); }
/* el parqueadero: muro bajo de rayas negras y amarillas y techo metálico */
function pParqueo(d, w, h) { d.g(0, -1.2, w, h + 1.2, '#17181a', '#34363a'); d.f(0, h - .5, w, .5, '#a4a8ac'); for (let q = 0; q < w; q += .4) d.f(q, h - .5, .05, .5, '#7a7e82'); for (let k = 0; k < Math.round(w / 2.6); k++) { const x = .4 + k * 2.6; if (x > w - 2.2) break; const c = ['#d6d6d1', '#a8322a', '#2f4f8a', '#26262a'][k % 4]; d.f(x, .35, 2, .7, c); d.f(x + .3, 1, 1.4, .5, '#3a4650'); d.f(x + .15, .15, .4, .4, '#0a0a0c'); d.f(x + 1.45, .15, .4, .4, '#0a0a0c'); } d.f(0, -1.2, w, 2, '#f0c42c'); for (let q = -.5; q < w; q += .9) d.poly([[Math.max(0, q), 0], [Math.min(w, q + .45), 0], [Math.min(w, q + .95), .8], [Math.max(0, q + .5), .8]], '#17171b'); for (let q = 0; q <= w - .2; q += (w - .2) / Math.max(1, Math.round(w / 4))) d.f(q, 0, .2, h, '#f0c42c'); letrero(d, w * .3, h - 1.35, Math.min(5, w * .5), .8, 'PARQUEADERO', '#24489a', '#ffffff'); }

const ESP = { licorera: pLicorera, salmon: pSalmon(), dime: pSalmon('DIME', '#5ac8b8', '#ffffff'), matera: pSalmon('LA MATERA', '#2a2420', '#e8c86a'), curva: pCurvo('#f0f0ee', '#f7f7f5', 'LA CAMPANA', '#2458b0', '#ffffff'), elec: pElec, naveOcre: pNaveOcre, madera: pMadera, floral: pFloral, llantas: pLlantas,
  senaCrema: pSenaCrema, senaVerde: pSenaVerde, comfa: pComfa, placer: pPlacer, azulNar: pAzulNar, mascotas: pMascotas, billares: pBillares, cantina: pCantina(1), cantina0: pCantina(), eden: pEden, cedar: pCedar('MUSICAL CEDAR'), cedar0: pCedar(), contra: pContra, balaus: pBalaus, muroFlor: pMuroFlor, parqueo: pParqueo, ciego: pCiego('#e6e4de'), gris: pCiego('#9c9a94') };

/* baranda metálica de estación o de rampa: del punto (x0,o0) al (x1,o1) */
function baranda(X, x0, x1, o, h) { const { c, s } = X, { BL } = c, a = s(Math.min(x0, x1)), b = s(Math.max(x0, x1)); for (let q = a; q < b - .1; q += 1.5) { const F = c.marcoEje(q, o), z = gt(F.a[0], F.a[1]) + c.ZA; tubo(BL, F.a[0], F.a[1], z, z + (h || 1), .03, .03, [.62, .64, .66], 5); for (const k of [.35, .68, 1]) caja(BL, F, 0, Math.min(1.5, b - q), -.02, .02, z + (h || 1) * k - .03, z + (h || 1) * k, [.7, .72, .74]); } }
/* la franja que cubre el cambio de ancho entre dos tramos */
function empate(X, x, col) { const { c, s } = X; for (let o = -X.HW - .1; o < X.HW; o += 1.6) X.BT.quad(c.p3(s(x) - .3, o, c.ZC - .02), c.p3(s(x) + 1.6, o, c.ZC - .02), c.p3(s(x) + 1.6, o + 1.6, c.ZC - .02), c.p3(s(x) - .3, o + 1.6, c.ZC - .02), null, col || [.42, .42, .41]); }
function taches(X, a, b, o) { const { c, s } = X; for (let q = s(a); q < s(b); q += 1.6) { if (X.CR.some(z => Math.abs(z - q) < c.BOCA + 2)) continue; const F = c.marcoEje(q, o), g0 = gt(F.a[0], F.a[1]); caja(c.BL, F, 0, .3, -.06, .06, g0 + c.ZC, g0 + c.ZC + .07, [.94, .72, .12]); } }

/* ───────── carrera 7.ª, de la calle 29 a la 25 ───────── */
export const T7G = tramo({
  id: 'c78-7g', cra: 7, x0: 1993.6, x1: 2364.5, HW: 4.9, corr: [[1998, -1.2], [2090, -1.1], [2183, -1], [2276, -.7], [2369, -.6]], semilla: 7700, esp: ESP, vario: 1, vecino: true, piso: 'asfalto', tono: .95, postes: 0, comercio: 1, anden: 4.2, lienzo: [2048, 2048], farola: 1, estaciones: ['Cañarte K7-CL 28'],
  cruces: [[1998, 'Cl. 29', { cebra: 'b' }], [2090, 'Cl. 28', { cebra: 'b' }], [2183, 'Cl. 27', { cebra: 'b' }], [2276, 'Cl. 26', { cebra: 'b' }], [2369, 'Cl. 25', { cebra: 'z' }]],
  casas: [
    /* norte, de la calle 25 a la 26 (f0 es el occidente) */
    [N, 2345, 2365.7, { n: 5, h: 15.6, w: '#a8aaac', multi: [[0, .36, { n: 5, w: '#a8aaac', zo: K.go, and: 1, g: 'aa', u: 'BB', bal: 'par', balc: '#c4c6c8', mat: 1, av: A('LAS VEGAS', '#f0c82c', '#c8242a', 'RESTAURANTE') }], [.36, .66, { n: 5, w: '#a8aaac', zo: K.go, and: 1, g: 'aa', u: 'B', bal: 'par', balc: '#c4c6c8', mat: 1, av: A('tigo', '#1a2f6a', '#f0c83a') }], [.66, 1, { n: 5, w: '#a8aaac', zo: K.go, and: 1, g: 'ac', u: 'BB', bal: 'par', balc: '#c4c6c8', mat: 1, av: A('CERRAJERÍA UNIVERSAL', '#f2f2ee', '#24489a') }]] }],
    [N, 2339, 2345, { n: 2, h: 7.2, w: '#e2d3a8', and: 1, zo: K.gr, g: 'aa', u: 'VV', av: A('SABOR DE PEREIRA', '#c8322a', '#f4e03a') }],
    [N, 2330.9, 2338.9, { n: 3, h: 10, w: '#f0efea', and: 1, zo: '#b8302a', g: 'aP', dc: '#24489a', pc: '#24489a', u: 'BB', bal: 'rej', rj: '#26262a', av: A('HOTEL', '#b8302a', '#ffffff') }],
    [N, 2322, 2330.5, { n: 2, h: 7.4, w: '#f0efea', and: 1, zo: '#b8302a', g: 'aap', dc: '#24489a', u: 'VBV', bal: 'rej', rj: '#26262a' }],
    [N, 2312, 2322, { esp: 'curva', n: 6, h: 18.4, w: '#f0f0ee' }],
    [N, 2300.9, 2311.8, { n: 1, h: 4.4, w: '#f0efea', and: 1, zo: K.gr, g: 'vpvv', rj: '#26262a', teja: 1, av: A('LA LICUADORA', '#f0c82c', '#17171b') }],
    [N, 2295.4, 2300.9, { n: 1, h: 4.4, w: '#3f8fd0', and: 1, zo: '#e0508e', g: 'aP', pc: '#8d8f92', av: A('MUNDO DEL HOGAR', '#8ac8f0', '#1a3a8a') }],
    [N, 2281.9, 2295.4, { n: 1, h: 4.6, w: '#e0843a', and: 1, teja: 1, multi: [[0, .33, { n: 1, w: '#d8c49a', and: 1, zo: K.gr, g: 'a', teja: 1, av: A('COMIDAS', '#c8322a', '#f4e03a') }], [.33, .6, { n: 1, w: '#d8d2c4', and: 1, g: 'c', graf: 1, teja: 1, aw: '#c8322a' }], [.6, 1, { n: 1, w: '#e0843a', and: 1, zo: '#8a4a24', g: 'aa', teja: 1, aw: '#f0c82c', av: A('PANADERÍA', '#e0843a', '#ffffff') }]] }],
    /* norte, de la calle 26 a la 27 */
    [N, 2258.4, 2269.9, { esp: 'licorera', n: 1, h: 4.6, w: '#5aa6d8' }],
    [N, 2249.9, 2258.4, { n: 1, h: 4.4, w: '#6a4630', and: 1, zo: '#3a2418', g: 'aca', aw: '#e0843a', av: A('CACHARRERÍA MA CO', '#e8c83a', '#5a2414') }],
    [N, 2242.1, 2249.9, { n: 1, h: 4.2, w: '#f0efea', and: 1, zo: K.gr, g: 'vPv', pc: '#7a8a9a', teja: 1 }],
    [N, 2237.5, 2242, { n: 4, h: 12.4, w: '#a8583e', m: 'lad', and: 1, zo: K.go, g: 'a', u: 'V', av: A('MODISTERÍA', '#f0ead8', '#8a2430') }],
    [N, 2233.5, 2237.5, { n: 2, h: 7, w: '#f0efea', and: 1, zo: '#a8c83a', g: 'a', u: 'B', bal: 'rej', rj: '#26262a', av: A('JUGOS', '#a8c83a', '#2a5a1c') }],
    [N, 2229.1, 2233.6, { n: 3, h: 10, w: '#e6dcbc', and: 1, zo: K.gr, g: 'P', u: 'V', av: A('NOTARIAL', '#efe6cc', '#c8242a') }],
    [N, 2222.9, 2229.4, { n: 1, h: 4.4, w: '#26262a', and: 1, zo: '#17171b', g: 'CC', sh: '#3a3c42', rot: 'NO PARQUEAR' }],
    [N, 2212.9, 2222.9, { n: 3, h: 10.4, w: '#f0efea', w2: '#e8e8e6', and: 1, zo: '#1c2f6a', g: 'aaa', u: 'BB', bal: 'par', balc: '#1c2f6a', fr: 1, tr: '#1c2f6a', aw: '#f0c82c', av: A('REPUESTOS', '#1c2f6a', '#ffffff', 'FRENOS Y EMBRAGUES') }],
    [N, 2207.9, 2212.9, { n: 3, h: 9.8, w: '#9c9ea0', and: 1, zo: K.go, g: 'ca', u: 'VV', vf: '#e8e8e4' }],
    [N, 2203.1, 2207.9, { n: 3, h: 9.8, w: '#9c9ea0', and: 1, zo: K.go, g: 'ac', u: 'VV', vf: '#e8e8e4', av: A('CUMMINS', '#17171b', '#e83a3a', 'REPUESTOS') }],
    [N, 2198, 2203, { n: 2, h: 7, w: '#a2543a', m: 'lad', and: 1, zo: '#5a3a26', g: 'a', u: 'b', bal: 'mad', teja: 1, av: A('CAFÉ', '#5a3a26', '#f0e4c8') }],
    [N, 2186.5, 2198.1, { n: 5, h: 15.6, w: '#a4aa9c', multi: [[0, .55, { n: 5, w: '#a4aa9c', and: 1, zo: '#c8242a', g: 'aa', u: 'VV', sucio: 1, av: A('COMAPANES', '#c8242a', '#ffffff', 'CAFETERÍA') }], [.55, 1, { n: 5, w: '#a4aa9c', and: 1, zo: '#17171b', g: 'ac', u: 'VV', sucio: 1, av: A('REPUESTOS', '#17171b', '#ffffff') }]] }],
    /* norte, de la calle 27 a la 28 */
    [N, 2162.1, 2168.6, { esp: 'matera', n: 6, h: 18, w: '#dc8a64' }],
    [N, 2156.6, 2162.1, { esp: 'salmon', n: 6, h: 18, w: '#dc8a64' }],
    [N, 2152.6, 2156.6, { n: 4, h: 13, w: '#e2d3a8', fr: 1, tr: '#4a8a5a', and: 1, zo: '#4a8a5a', g: 'a', u: 'V', aw: '#24489a' }],
    [N, 2148.4, 2152.5, { n: 4, h: 13, w: '#e2d3a8', fr: 1, tr: '#4a8a5a', and: 1, zo: '#4a8a5a', g: 'a', u: 'V', aw: '#24489a', av: A('MISCELÁNEA', '#4a8a5a', '#ffffff') }],
    [N, 2144.4, 2148.4, { n: 3, h: 10, w: '#f0efea', and: 1, zo: K.gr, g: 'a', u: 'B', bal: 'rej', rj: '#26262a' }],
    [N, 2136.5, 2144.1, { n: 3, h: 10, w: '#f0efea', and: 1, zo: K.gr, g: 'aa', u: 'BB', bal: 'rej', rj: '#26262a', av: A('EL BARUCHI', '#5a2a1c', '#f0d890', 'ESTADERO') }],
    [N, 2126, 2131, { esp: 'madera', n: 2, h: 7.2, w: '#a8583e' }],
    [N, 2120.9, 2125.9, { n: 5, h: 16, w: '#9ea2a6', w2: '#b4b8bc', and: 1, zo: K.go, g: 'g', u: 'J', vf: '#26262a' }],
    [N, 2113.6, 2119.1, { n: 1, h: 4.8, w: '#24489a', and: 1, zo: '#c8242a', g: 'a', av: A('GRECOLOR', '#f0c82c', '#24489a', 'PINTURAS') }],
    [N, 2108.2, 2113.6, { n: 1, h: 4.6, w: '#b8242a', and: 1, zo: '#8a1c20', g: 'a', av: A('LA BODEGA', '#c8242a', '#ffffff') }],
    [N, 2103.5, 2108, { n: 1, h: 5, w: '#2458b0', and: 1, zo: '#1a3a8a', g: 'a', av: A('PINTUMEZCLAS', '#2458b0', '#f4e03a') }],
    [N, 2094.2, 2103.5, { n: 4, h: 13, w: '#8fa0b0', w2: '#a4b2c0', and: 1, zo: '#5ab0d8', g: 'aaa', u: 'BB', bal: 'par', balc: '#c4ccd4', av: A('TODO EN PINTURA', '#5ab0d8', '#ffffff') }],
    /* norte, de la calle 28 a la 29 */
    [N, 2082.4, 2086.6, { n: 2, h: 7.4, w: '#f2f1ec', zo: '#d8d6cc', zm: 'pie', g: 'v', u: 'v', rj: '#17171b' }],
    [N, 2062.5, 2069.9, { n: 2, h: 7.6, w: '#df7838', and: 1, zo: '#a84a1c', g: 'aa', u: 'BV', bal: 'rej', rj: '#f0efea', av: A('LA UNIVERSAL', '#f2f2ee', '#c8242a') }],
    [N, 2056.4, 2062.5, { n: 2, h: 7.6, w: '#f0efea', and: 1, zo: K.gr, g: 'aP', u: 'BB', bal: 'rej', rj: '#26262a', aw: '#8ac8f0' }],
    [N, 2044.1, 2056.4, { n: 3, h: 9.8, w: '#8a9cb0', multi: [[0, .52, { n: 3, w: '#8a9cb0', and: 1, zo: '#c8242a', g: 'aa', u: 'VV', av: A('PEKÍN', '#2f8a3a', '#f4e03a', 'RESTAURANTE CHINO') }], [.52, 1, { n: 3, w: '#f0efea', and: 1, zo: K.gr, g: 'aP', u: 'BB', bal: 'rej', rj: '#26262a', aw: '#8ac8f0' }]] }],
    [N, 2041.1, 2044.1, { n: 3, h: 9.8, w: '#d7a136', and: 1, zo: '#8a5a1c', g: 'p', u: 'v' }],
    [N, 2034.6, 2041.1, { n: 3, h: 9.8, w: '#e0cca4', fr: 1, tr: '#b8302a', and: 1, zo: '#b8302a', g: 'aa', u: 'BB', bal: 'par', balc: '#d8c090', av: A('DABDA', '#f0c82c', '#c8242a') }],
    [N, 2025.1, 2034.1, { esp: 'elec', n: 3, h: 10, w: '#efeeea' }],
    [N, 2017, 2025, { n: 3, h: 9.6, w: '#e4dccc', and: 1, zo: K.gr, g: 'aap', u: 'BB', bal: 'rej', rj: '#26262a', av: A('PELUQUERÍA', '#17171b', '#f0d060') }],
    [N, 2009, 2017, { n: 2, h: 7.4, w: '#5a5e62', and: 1, zo: '#26262a', g: 'aa', u: 'BB', bal: 'rej', rj: '#17171b', av: A('RESTAURANTE', '#26262a', '#f0d890') }],
    [N, 2001.6, 2009, { n: 2, h: 7.4, w: '#e7c648', multi: [[0, .5, { n: 2, w: '#df7838', and: 1, zo: '#8a3a14', g: 'a', u: 'V', av: A('FRUTERÍA', '#3f8a3a', '#f4e03a') }], [.5, 1, { n: 2, w: '#e7c648', and: 1, zo: '#a8842a', g: 'a', u: 'V' }]] }],
    /* sur, de la calle 25 a la 26 (f0 es el oriente) */
    [S, 2353.6, 2365.3, { n: 3, h: 10.6, w: '#b8302a', and: 1, zo: '#a89c88', zm: 'pie', zh: 1.4, g: 'apa', u: 'BVB', bal: 'par', balc: '#e8dcc4', mat: 1, av: A('HOTEL MILÁN', '#8a1c1c', '#f4e8c8') }],
    [S, 2346.6, 2353.6, { n: 3, h: 10.6, w: '#b8302a', and: 1, zo: '#a89c88', zm: 'pie', zh: 1.4, g: 'aa', u: 'VB', bal: 'par', balc: '#e8dcc4', mat: 1 }],
    [S, 2339.6, 2346.6, { n: 3, h: 9.8, w: '#d2c29c', and: 1, zo: '#6a4630', g: 'aa', u: 'BB', bal: 'par', balc: '#7a5438', aw: '#f0c82c' }],
    [S, 2334.6, 2339.6, { n: 3, h: 9.8, w: '#d2c29c', and: 1, zo: '#6a4630', g: 'a', u: 'B', bal: 'par', balc: '#7a5438', aw: '#f0c82c', av: A('CAFETERÍA', '#f0c82c', '#5a2414') }],
    [S, 2322.7, 2334.6, { n: 6, h: 18, w: '#d0963a', w2: '#d8a24a', and: 1, zo: '#f0efea', g: 'aaaa', u: 'BVB', bal: 'par', balc: '#ececea', vf: '#e8e8e4', av: A('AUDIFARMA', '#f2f2ee', '#1c4ea0', 'DROGUERÍA') }],
    [S, 2310.2, 2322.7, { n: 4, h: 13, w: '#96999c', multi: [[0, .4, { n: 4, w: '#96999c', and: 1, zo: '#24489a', g: 'a', u: 'B', bal: 'rej', rj: '#17171b', av: A('SUZUKI', '#c8242a', '#ffffff', 'MOTOS') }], [.4, 1, { n: 4, w: '#96999c', and: 1, zo: '#17171b', g: 'aa', u: 'BB', bal: 'rej', rj: '#17171b', av: A('SURTIMUEBLES', '#17171b', '#f0c82c') }]] }],
    [S, 2298.7, 2310.2, { n: 2, h: 7.8, w: '#f0efea', and: 1, terr: 1, multi: [[0, .5, { n: 2, w: '#f0efea', and: 1, zo: '#6a3a8a', g: 'aa', u: 'VV', vf: '#6a4630', av: A('TERRAZA', '#6a3a8a', '#ffffff') }], [.5, 1, { n: 2, w: '#f0efea', and: 1, zo: '#c8322a', g: 'aa', u: 'VV', vf: '#6a4630', av: A('COMIDAS', '#c8322a', '#ffffff') }]] }],
    [S, 2290.2, 2298.7, { n: 2, h: 7.4, w: '#f2f1ec', and: 1, zo: K.gr, g: 'vPv', pc: '#6a4630', u: 'vvv', vf: '#6a4630', teja: 1 }],
    [S, 2282.2, 2290.2, { n: 2, h: 7.6, w: '#e2afac', and: 1, zo: '#b8302a', g: 'aa', u: 'VV', aw: '#c8242a', av: A('LA ESQUINA', '#b8302a', '#ffffff') }],
    /* sur, de la calle 26 a la 27 */
    [S, 2258.2, 2272.1, { n: 2, h: 7.6, w: '#e8dcbc', and: 1, zo: '#8a7a5a', g: 'aaaa', u: 'JJJ', vf: '#8a8c90', terr: 1, av: A('RESTAURANTE', '#5a3a26', '#f0e4c8') }],
    [S, 2252.7, 2258.2, { n: 2, h: 7.2, w: '#f0efea', and: 1, zo: K.gr, g: 'pV', u: 'VV', rj: '#26262a' }],
    [S, 2247.7, 2252.7, { n: 3, h: 10, w: '#c0342e', w2: '#f0efea', and: 1, zo: '#8a1c1c', g: 'a', u: 'B', bal: 'par', balc: '#f0efea', av: A('ZAPATERÍA', '#f0efea', '#c0342e') }],
    [S, 2243.2, 2247.7, { n: 3, h: 10, w: '#9a9c9e', and: 1, zo: K.go, g: 'P', u: 'V' }],
    [S, 2232.7, 2243.2, { n: 3, h: 10.2, w: '#f0efea', w2: '#f0efea', fr: 1, tr: '#c0342e', and: 1, zo: '#c0342e', g: 'aaa', u: 'VBV', bal: 'rej', rj: '#c0342e', av: A('ALMACÉN', '#c0342e', '#ffffff') }],
    [S, 2229.2, 2232.7, { n: 2, h: 7, w: '#e2d3a8', and: 1, zo: '#df7838', g: 'p', u: 'v', terr: 1 }],
    [S, 2224.2, 2229.2, { n: 2, h: 7, w: '#e2d3a8', and: 1, zo: '#df7838', g: 'a', u: 'V', terr: 1, av: A('TIENDA', '#df7838', '#ffffff') }],
    [S, 2218.7, 2224.2, { n: 2, h: 7.4, w: '#a2543a', m: 'lad', and: 1, zo: K.go, g: 'aP', u: 'VV' }],
    [S, 2208.2, 2218.7, { n: 4, h: 13, w: '#d8c8a4', and: 1, zo: K.gr, g: 'aaa', u: 'BB', bal: 'par', balc: '#e8dcc0', av: A('MUEBLES', '#5a3a26', '#f0e4c8') }],
    [S, 2202.7, 2208.2, { n: 5, h: 16, w: '#a8a8a3', and: 1, zo: K.go, g: 'P', u: 'v', sucio: 1 }],
    [S, 2200.2, 2202.7, { n: 4, h: 13, w: '#b25e3e', and: 1, zo: K.go, g: 'p', u: 'v' }],
    [S, 2187.4, 2197.3, { n: 4, h: 13.4, w: '#b25e3e', and: 1, zo: K.go, g: 'aaa', u: 'JJ', vf: '#e8e4da', av: A('CENTRO MÉDICO', '#f0efea', '#24489a') }],
    /* sur, de la calle 27 a la 28 */
    [S, 2163.3, 2175.9, { n: 4, h: 13, w: '#f0efea', fr: 1, tr: '#a2543a', and: 1, zo: '#6a4630', g: 'aaa', u: 'VBV', bal: 'par', balc: '#f0efea', aw: '#c8242a', av: A('MUNDO PERFUMES', '#6a4630', '#f0e4c8') }],
    [S, 2150.8, 2163.3, { n: 4, h: 12.4, w: '#a2543a', m: 'lad', multi: [[0, .66, { n: 4, w: '#a2543a', m: 'lad', and: 1, zo: '#17171b', g: 'aa', u: 'VV', av: A('CRUZ VERDE', '#17171b', '#5ad86a', 'DROGUERÍA') }], [.66, 1, { n: 4, w: '#df7838', w2: '#e4b48c', and: 1, zo: '#8a3a14', g: 'a', u: 'V' }]] }],
    [S, 2143.8, 2150.8, { n: 2, h: 7.6, w: '#f0efea', and: 1, zo: K.gr, g: 'pV', u: 'VV', av: A('HOTEL CONSOTA', '#f0efea', '#c8242a') }],
    [S, 2134.3, 2143.8, { n: 2, h: 7.4, w: '#e8b4b0', w2: '#a8d2b0', and: 1, zo: '#4a8a5a', g: 'cpV', graf: .35, u: 'VVV', av: A('HOTEL CÉSAR', '#c8242a', '#ffffff') }],
    [S, 2126.3, 2134.3, { esp: 'llantas', n: 1, h: 4.6, w: '#1f1f23' }],
    [S, 2113.8, 2126.3, { n: 2, h: 7, w: '#b3382e', multi: [[0, .4, { n: 2, w: '#f0efea', and: 1, zo: K.gr, g: 'P', u: 'V' }], [.4, 1, { n: 2, w: '#b3382e', and: 1, zo: '#7c292b', g: 'rPr', rj: '#26262a', u: 'VV' }]] }],
    [S, 2107.8, 2113.8, { n: 2, h: 7, w: '#f0efea', and: 1, zo: K.gr, g: 'aa', u: 'VV', aw: '#f0c82c' }],
    [S, 2102.3, 2107.8, { esp: 'floral', n: 1, h: 4.6, w: '#a8cfe4' }],
    [S, 2094.1, 2102.3, { n: 2, h: 7.2, w: '#a2543a', m: 'lad', w2: '#f0efea', and: 1, zo: '#b3382e', g: 'aa', u: 'VV', av: A('FERRETERÍA', '#b3382e', '#ffffff') }],
    /* sur, de la calle 28 a la 29 */
    [S, 2069.3, 2086.1, { n: 3, h: 10, w: '#e8e0c8', w2: '#efece2', mg: 'lad', zo: '#a2543a', zm: 'lad', g: 'aapaa', u: 'BVBV', bal: 'rej', rj: '#26262a', av: A('TIENDA LA 28', '#f0efea', '#a2543a') }],
    [S, 2064.5, 2069.3, { n: 2, h: 7, w: '#a4a6a8', and: 1, zo: K.go, g: 'a', u: 'V', av: A('AMBAR', '#24489a', '#ffffff') }],
    [S, 2045.2, 2064.5, { n: 2, h: 7.4, w: '#efece2', multi: [[0, .24, { n: 2, w: '#c4c0b4', and: 1, zo: K.go, g: 'a', u: 'V', av: A('ALQUIMIA', '#26262a', '#e0c878') }], [.24, .46, { n: 2, w: '#efece2', w2: '#d7a136', and: 1, zo: '#a8842a', g: 'P', u: 'V' }], [.46, 1, { esp: 'naveOcre', n: 1, w: '#efece2' }]] }],
    [S, 2033.6, 2045.2, { esp: 'naveOcre', n: 1, h: 6.8, w: '#efece2' }],
    [S, 2026.6, 2033.6, { n: 2, h: 7.2, w: '#c8643a', m: 'lad', and: 1, zo: K.go, g: 'aP', u: 'VV', av: A('BODEGA', '#f0efea', '#a2543a') }],
    [S, 2018.1, 2026.6, { n: 2, h: 7.2, w: '#c8643a', m: 'lad', and: 1, zo: K.go, g: 'aa', u: 'VV', av: A('COMPRAVENTA', '#e8c83a', '#26262a') }],
    [S, 2012.5, 2018, { n: 3, h: 9.8, w: '#f0efea', w2: '#b4b6b8', and: 1, zo: '#3f8a4a', g: 'a', u: 'B', bal: 'rej', rj: '#26262a', aw: '#c8322a', av: A('CAFETERÍA', '#3f8a4a', '#ffffff') }],
    [S, 2002.4, 2012.5, { n: 4, h: 13, w: '#a2543a', m: 'lad', and: 1, zo: K.go, g: 'aaa', u: 'BB', bal: 'par', balc: '#e0d8c4', av: A('VARIEDADES', '#e8c83a', '#26262a') }],
  ],
  libres: [
    [N, 2168.8, 2176.2, { esp: 'dime', n: 6, h: 18, w: '#dc8a64', lado: 1 }, 8.9, 10],
    [N, 2131.2, 2136.3, { esp: 'madera', n: 2, h: 7.2, w: '#a8583e' }, 9.7, 10],
    [N, 2070.2, 2082.2, { n: 2, h: 7.4, w: '#f2f1ec', zo: '#d8d6cc', zm: 'pie', g: 'vvPvv', pc: '#26262a', u: 'vvVv', rj: '#17171b', av: A('ADORARTE', '#f2f1ec', '#26262a', 'ESCUELA DE MÚSICA') }, 9.8, 10],
  ],
  separa: [[2003, 2364, -1.6, 'tache']], letras: [[2357, -3.25, 'SOLO'], [2352.5, -3.25, 'BUS'], [2264, -3.25, 'SOLO'], [2259.5, -3.25, 'BUS'], [2171, -3.25, 'SOLO'], [2166.5, -3.25, 'BUS'], [2078, -3.25, 'SOLO'], [2073.5, -3.25, 'BUS']],
  rayas: [['c', 2003, 2364, -1.3, .1], ['t', 2003, 2364, 1.05, .1], ['c', 2003, 2364, 3.45, .1, 'a']], flechas: [[2290, -.1], [2290, 2.2], [2197, -.1], [2197, 2.2], [2104, -.1], [2104, 2.2], [2012, -.1], [2012, 2.2]],
  trafico: [[-.1, .42, .35], [2.25, .42, .3]], buses: [[2318, -3.3, { d: 'CUBA', r: 'T2' }], [2150, -3.3, { d: 'CUBA', r: 'T1' }]],
  motor: { motos: [2, 5, 8], dens: () => 0 },
  puestos: [[N, 2174, '#c8322a', 6.6], [N, 2160, '#24489a', 6.6], [N, 2104, '#e8c83a', 6.6], [S, 2320, '#c8322a', 6.4], [S, 2250, '#3f9a5a', 6.4]],
  exhibe: [[S, 2314, 2.4, 'sillas'], [N, 2286, 1.5, 'frutas'], [N, 2005, 1.8, 'frutas'], [N, 2116, 1, 'tablero', '#24489a']],
  arboles: [[2352, N, 11, 'ficus', 5.9], [2333, N, 12, 'ficus', 5.9], [2296, N, 12, 'ficus', 5.9], [2253, N, 11, 'ficus', 5.9], [2228, N, 10, 'ficus', 5.9], [2209, N, 11, 'ficus', 5.9], [2141, N, 10, 'ficus', 5.9], [2122, N, 9, 'ficus', 5.9], [2064, N, 9, 'ficus', 5.9], [2040, N, 9, 'ficus', 5.9], [2022, N, 11, 'ficus', 5.9], [2345, S, 11, 'ficus', 5.9], [2328, S, 12, 'ficus', 5.9], [2294, S, 12, 'ficus', 5.9], [2262, S, 10, 'ficus', 5.9], [2236, S, 11, 'ficus', 5.9], [2214, S, 10, 'ficus', 5.9], [2158, S, 10, 'ficus', 5.9], [2130, S, 10, 'ficus', 5.9], [2106, S, 9, 'ficus', 5.9]],
  piezas: X => { empate(X, 2364.5);
    /* el carril del bus es de concreto claro */
    { const { c, s } = X; for (let q = s(2003), k = 0; q < s(2364) - 3; q += 3.6, k++) { if (X.CR.some(z => q < z + c.BOCA + 4.2 && q + 3.6 > z - c.BOCA - 4.2)) continue; const t = .25 + ((k * 37) % 11) * .004; X.tira(q, q + 3.56, -X.HW + .02, -1.78, [t, t, t * .97], X.zC - .006); } }
    taches(X, 2003, 2364, 3.6); baranda(X, 2041, 2064, -5.5, 1.05); baranda(X, 2041, 2064, -8.3, 1.05); },
});

/* ───────── carrera 8.ª, de la calle 29 a la 25 ───────── */
export const T8E = tramo({
  id: 'c78-8e', cra: 8, x0: 1981.6, x1: 2354.6, HW: 3.3, corr: [[1986, -.8], [2042, -.8], [2062, .6], [2079, .7], [2172, 1.1], [2265, 1.4], [2359, 1.4]], semilla: 8600, esp: ESP, vario: 1, vecino: true, tono: .95, postes: 0, comercio: 1, anden: 4.6, lienzo: [2048, 2048], farola: -1, estaciones: ['Mercados'],
  paramento: [[N, 2177, 2192, 6.2], [N, 2138, 2168, 7.5]],
  cruces: [[1986, 'Cl. 29', { cebra: 'z' }], [2079, 'Cl. 28', { cebra: 'z' }], [2172, 'Cl. 27', { cebra: 'z' }], [2265, 'Cl. 26', { cebra: 'z' }], [2359, 'Cl. 25', { cebra: 'z' }]],
  casas: [
    /* norte, de la calle 25 a la 26 */
    [N, 2339.1, 2353.3, { n: 3, h: 10.2, w: '#d7a136', multi: [[0, .5, { n: 3, w: '#d7a136', zo: '#8a5a1c', g: 'aa', u: 'BB', bal: 'rej', rj: '#c8242a', av: A('MISCELÁNEA', '#c8242a', '#ffffff') }], [.5, 1, { n: 3, w: '#d0a040', fr: 1, tr: '#4a8a5a', zo: '#6a3a8a', g: 'aap', u: 'VV', av: A('HOTEL', '#6a3a8a', '#ffffff') }]] }],
    [N, 2331.1, 2339.1, { n: 2, h: 7.2, w: '#ecebe6', zo: K.gr, g: 'apv', u: 'bb', bal: 'rej', rj: '#26262a', desc: 1, teja: 1, av: A('SE ARRIENDA', '#f0c82c', '#c8242a') }],
    [N, 2322.6, 2331.1, { n: 2, h: 7.4, w: '#d8ccaa', multi: [[0, .45, { n: 2, w: '#a8d0e8', w2: '#f0efea', zo: '#3f8fd0', g: 'a', u: 'V' }], [.45, 1, { n: 2, w: '#d8ccaa', mg: 'pie', zo: '#a89c88', zm: 'pie', g: 'aa', u: 'VV', av: A('JOYERÍA', '#5a3a26', '#f0d890') }]] }],
    [N, 2312.6, 2322.6, { n: 3, h: 10.2, w: '#dccaa4', zo: '#6a3a6a', g: 'aaa', u: 'BB', bal: 'par', balc: '#c8923a', fr: 1, tr: '#7a4a7a', av: A('ALMACÉN', '#6a3a6a', '#ffffff') }],
    [N, 2307.1, 2312.6, { n: 3, h: 10, w: '#d7a136', zo: '#c8242a', g: 'a', u: 'B', bal: 'rej', rj: '#17171b', av: A('LISTO EL POLLO', '#c8242a', '#ffffff') }],
    [N, 2301.1, 2307.1, { n: 2, h: 7.4, w: '#f0efea', w2: '#e4ecf4', zo: '#24489a', g: 'aa', u: 'VV', av: A('EL RÁPIDO', '#24489a', '#ffffff') }],
    [N, 2291.1, 2301.1, { n: 2, h: 7.4, w: '#e8dcb8', multi: [[0, .4, { n: 2, w: '#4a4c50', zo: '#17171b', g: 'a', u: 'V', av: A('PREMIUM', '#17171b', '#ffffff') }], [.4, 1, { n: 2, w: '#e8dcb8', zo: '#a8d06a', g: 'aa', u: 'BB', bal: 'rej', rj: '#c8242a', teja: 1, av: A('PRADOS', '#a8d06a', '#2a5a1c') }]] }],
    [N, 2278.8, 2291.1, { n: 4, h: 13, w: '#e8dcb8', multi: [[0, .4, { n: 4, w: '#e8dcb8', zo: '#24489a', g: 'a', u: 'V', av: A('VÁRICES', '#24489a', '#ffffff') }], [.4, 1, { n: 4, w: '#e8dcb8', zo: K.gr, g: 'aa', u: 'BB', bal: 'par', balc: '#f0e8d0' }]] }],
    [N, 2271, 2276.6, { n: 3, h: 10, w: '#b4b6b8', w2: '#ecebe6', zo: '#7c292b', g: 'aa', u: 'VV', mg: 'bal', av: A('BAR LA 26', '#7c292b', '#f0d890') }],
    /* norte, de la calle 26 a la 27 */
    [N, 2255.1, 2261, { n: 1, h: 4.4, w: '#26262a', zo: '#c8242a', g: 'aa', av: A('LA NUEVA CASERA', '#17171b', '#e83a3a') }],
    [N, 2242.6, 2255.1, { esp: 'muroFlor', n: 1, h: 3.8, w: '#e8d8b0' }],
    [N, 2233.6, 2242.6, { n: 1, h: 4.4, w: '#a2543a', m: 'lad', multi: [[0, .45, { n: 1, w: '#a2543a', m: 'lad', zo: K.go, g: 'a' }], [.45, 1, { n: 1, w: '#a2543a', m: 'lad', zo: '#c8242a', g: 'aa', av: A('REVISTAS', '#c8242a', '#ffffff') }]] }],
    [N, 2225.1, 2231.7, { n: 4, h: 13, w: '#e2afac', mg: 'lad', zo: '#17171b', g: 'aa', u: 'VV', av: A('DOS POR LA MODA', '#17171b', '#ffffff') }],
    [N, 2211.8, 2225, { n: 1, h: 4.4, w: '#8ac8e8', zo: '#3f8fb8', g: 'vpvVp', rj: '#f0efea', dc: '#f0efea', teja: 1 }],
    [N, 2204.6, 2211.6, { n: 1, h: 4.2, w: '#e8dcb8', zo: K.gr, g: 'av', rj: '#26262a', teja: 1, av: A('FLORISTERÍA', '#3f8a4a', '#ffffff') }],
    [N, 2198.2, 2204.6, { esp: 'contra', n: 3, h: 10.4, w: '#17171b' }],
    [N, 2185.1, 2190.1, { esp: 'balaus', n: 2, h: 8, w: '#c4c6c8' }],
    /* norte, de la calle 27 a la 28 */
    [N, 2126, 2138, { esp: 'comfa', n: 2, h: 8.4, w: '#f0f0ec' }],
    [N, 2121, 2126, { n: 2, h: 7.2, w: '#a4a6a8', zo: K.go, g: 'P', u: 'V' }],
    [N, 2114.6, 2121, { n: 2, h: 7.2, w: '#c0342e', w2: '#24489a', zo: '#8a1c1c', g: 'aa', u: 'VV', av: A('TIENDA', '#24489a', '#ffffff') }],
    [N, 2107.5, 2114.6, { n: 3, h: 9.8, w: '#a89c94', m: 'pie', w2: '#a2543a', zo: K.go, g: 'aP', u: 'VV' }],
    [N, 2102.5, 2107.5, { n: 2, h: 7.2, w: '#dcd6c6', zo: K.gr, g: 'aa', u: 'V', av: A('CAFETERÍA', '#df7838', '#ffffff') }],
    [N, 2097.7, 2102.5, { n: 3, h: 9.6, w: '#f0efea', zo: K.gr, g: 'pV', u: 'V', rj: '#26262a' }],
    [N, 2092.4, 2097.7, { n: 2, h: 7, w: '#9c9ea0', zo: '#3f8a4a', g: 'a', u: 'V', aw: '#c8242a', av: A('LA ECONOMÍA', '#3f8a4a', '#ffffff') }],
    /* norte, de la calle 28 a la 29 */
    [N, 2067, 2072.9, { n: 2, h: 7, w: '#f0efea', zo: K.gr, g: 'aa', u: 'V', aw: '#3f8a4a' }],
    [N, 2053.8, 2064.6, { esp: 'placer', n: 5, h: 15.6, w: '#ece2c4' }],
    [N, 2042.7, 2053.8, { n: 4, h: 12.6, w: '#efeeea', zo: K.gr, g: 'aapa', u: 'VBV', bal: 'par', balc: '#efeeea', av: A('PAPELERÍA', '#24489a', '#ffffff') }],
    [N, 2037.2, 2042.7, { n: 3, h: 9.8, w: '#7a5438', w2: '#a4a6a8', zo: '#3a2418', g: 'aa', u: 'B', bal: 'par', balc: '#c4c6c8', av: A('SABA', '#5a3420', '#f0e4c8') }],
    [N, 2028.5, 2036, { n: 1, h: 4.6, w: '#b8302a', zo: '#7c292b', g: 'CC', sh: '#9a9c9e', teja: 1, av: A('LA IGLESIA EN PEREIRA', '#f0efea', '#b8302a') }],
    [N, 2020.6, 2028.5, { n: 1, h: 4.4, w: '#e8dcb8', zo: K.gr, g: 'aP', av: A('PARQUEADERO', '#24489a', '#ffffff') }],
    [N, 2003.1, 2020.6, { n: 3, h: 10, w: '#e8dcb8', zo: K.gr, g: 'aapaa', u: 'VBVB', bal: 'par', balc: '#f0e8d0', av: A('HOTEL', '#24489a', '#ffffff') }],
    [N, 1990.8, 2002.9, { n: 1, h: 5.2, w: '#f2f2ee', zo: '#24489a', g: 'aaaa', aw: '#24489a', av: A('PLÁSTICOS LA 29', '#f2f2ee', '#24489a', '', { alto: 1 }) }],
    /* sur, de la calle 25 a la 26 (f0 es el oriente) */
    [S, 2345.2, 2352.1, { n: 2, h: 7.8, w: '#7c292b', zo: '#4a1416', g: 'aa', u: 'JJ', vf: '#e0d0c0', av: A('MIRADOR', '#5a1a1c', '#ffffff', 'HOTEL') }],
    [S, 2325, 2328, { n: 4, h: 12.4, w: '#dcdad2', zo: K.gr, g: 'a', u: 'V', sucio: 1 }],
    [S, 2316.6, 2324.6, { n: 2, h: 7.2, w: '#a8d0e8', zo: '#3f8fb8', g: 'aa', u: 'VV', av: A('TENDENCIAS CON ESTILO', '#a8d0e8', '#1a3a8a') }],
    [S, 2307.1, 2316.6, { n: 1, h: 4.6, w: '#e8dcb8', zo: K.gr, g: 'aap', av: A('IDEAS & DISEÑOS', '#5a3a26', '#f0e4c8') }],
    [S, 2297.5, 2307, { n: 4, h: 13, w: '#9a9a96', multi: [[0, .45, { n: 4, w: '#9a9a96', zo: K.go, g: 'a', u: 'V', conc: 1 }], [.45, 1, { n: 4, w: '#f0efea', zo: '#c8242a', g: 'aa', u: 'BB', bal: 'rej', rj: '#c8242a', av: A('MUEBLES', '#c8242a', '#ffffff') }]] }],
    [S, 2288, 2297.5, { esp: 'eden', n: 4, h: 14, w: '#efefec' }],
    [S, 2278.5, 2288, { esp: 'cedar', n: 6, h: 18, w: '#b8603e', multi: [[0, .28, { n: 6, w: '#9c9ea0', m: 'bal', zo: '#17171b', g: 'P', pc: '#6a3a8a', u: 'v', av: A('CERRAJERÍA', '#f0c82c', '#24489a') }], [.28, 1, { esp: 'cedar', n: 6, w: '#b8603e' }]] }],
    [S, 2273.6, 2278.5, { esp: 'cedar0', n: 6, h: 18, w: '#b8603e' }],
    /* sur, de la calle 26 a la 27: el SENA */
    [S, 2226.1, 2255.6, { esp: 'senaCrema', n: 3, h: 11.4, w: '#ece0c0' }],
    [S, 2177.4, 2225.9, { esp: 'senaVerde', n: 3, h: 12.6, w: '#a8c49a' }],
    /* sur, de la calle 27 a la 28 */
    [S, 2137.2, 2152.1, { n: 2, h: 7.4, w: '#f0efea', multi: [[0, .55, { n: 2, w: '#f0efea', zo: '#8a2430', g: 'aa', u: 'VV', av: A('CORTINAS', '#8a2430', '#ffffff') }], [.55, 1, { n: 2, w: '#26262a', zo: '#17171b', g: 'aa', u: 'V' }]] }],
    [S, 2129.3, 2137.2, { n: 3, h: 9.4, w: '#8ac8b4', w2: '#8ab8a8', desc: 1, sucio: 1, zo: '#17171b', g: 'aa', u: 'v.v', av: A('MORE', '#17171b', '#ffffff', 'MUEBLES') }],
    [S, 2126.2, 2129.3, { n: 3, h: 9.4, w: '#8ac8b4', desc: 1, sucio: 1, g: 'c', u: 'v' }],
    [S, 2117.7, 2126.2, { n: 1, h: 4.4, w: '#a2543a', m: 'lad', zo: K.go, g: 'aac', av: A('TAPICERÍA', '#df7838', '#ffffff') }],
    [S, 2112.8, 2117.7, { esp: 'parqueo', n: 1, h: 4, w: '#c8322a' }],
    [S, 2098.8, 2107.3, { esp: 'parqueo', n: 1, h: 4, w: '#8a8c90' }],
    [S, 2086.3, 2098.8, { esp: 'parqueo', n: 1, h: 4, w: '#8a8c90' }],
    /* sur, de la calle 28 a la 29 */
    [S, 2053.8, 2071.6, { esp: 'azulNar', n: 2, h: 8.4, w: '#2458b0' }],
    [S, 2046.3, 2053.8, { n: 3, h: 10, w: '#c89a4a', zo: '#7c292b', g: 'aa', u: 'rr', rj: '#26262a', aw: '#7c292b', sucio: 1 }],
    [S, 2039.6, 2046.3, { n: 3, h: 10, w: '#c89a4a', zo: '#7c292b', g: 'aa', u: 'rr', rj: '#26262a', aw: '#7c292b', sucio: 1 }],
    [S, 2032.3, 2039.6, { esp: 'mascotas', n: 4, h: 13, w: '#e6d8b4' }],
    [S, 2027.8, 2032.3, { esp: 'ciego', n: 6, h: 19, w: '#e6e4de' }],
    [S, 2023.3, 2027.8, { esp: 'ciego', n: 6, h: 19, w: '#e6e4de' }],
    [S, 2011.4, 2023.3, { esp: 'billares', n: 2, h: 7.2, w: '#e8dcb4' }],
    [S, 2004.9, 2011.4, { n: 1, h: 4.8, w: '#dca8a0', mg: 'pie', zo: '#a89c88', zm: 'pie', g: 'aP', pc: '#24489a', av: A('JUEGOS', '#24489a', '#ffffff', 'BIENVENIDOS') }],
    [S, 1998.9, 2004.9, { esp: 'cantina', n: 2, h: 7, w: '#f0c42c' }],
    [S, 1992, 1998.9, { esp: 'cantina0', n: 2, h: 7, w: '#f0c42c' }],
  ],
  libres: [
    [N, 2138.2, 2167.6, { esp: 'comfa', n: 2, h: 9.8, w: '#f0f0ec', lado: 1 }, 7.6, 22],
    [S, 2255.8, 2261.8, { esp: 'senaCrema', n: 3, h: 11.4, w: '#ece0c0', lado: 1 }, 6.6, 14],
    [S, 2336.4, 2345, { n: 2, h: 7.4, w: '#d8d0c0', multi: [[0, .4, { n: 2, w: '#d8d0c0', zo: '#7c292b', g: 'a', u: 'V', aw: '#7c292b' }], [.4, 1, { n: 2, w: '#a2543a', m: 'lad', zo: '#24489a', g: 'aa', u: 'VV', av: A('COMPRAVENTA', '#f0c82c', '#24489a') }]] }, 6.9, 7],
    [S, 2328.2, 2336.2, { n: 4, h: 12.4, w: '#dcdad2', zo: K.gr, g: 'aa', u: 'VV', rj: '#26262a', sucio: 1, av: A('COMPRA Y VENTA', '#c8242a', '#ffffff') }, 6.5, 9],
    [N, 2190.3, 2198, { n: 1, h: 4.4, w: '#f0efea', multi: [[0, .5, { n: 1, w: '#f0efea', zo: '#c8242a', g: 'a', av: A('FLORES', '#3f8a4a', '#ffffff') }], [.5, 1, { n: 1, w: '#c0342e', zo: '#8a1c1c', g: 'a' }]] }, 6.4, 8],
    [N, 2177.4, 2184.9, { esp: 'balaus', n: 2, h: 8, w: '#c4c6c8', lado: -1 }, 6.3, 9],
    [S, 2155, 2167.6, { n: 1, h: 4.6, w: '#f0efea', zo: '#c8923a', g: 'vPav', pc: '#6a4630', rj: '#26262a', teja: 1, av: A('CAFÉ', '#6a4630', '#f0e4c8') }, 7.2, 5],
    [N, 2080.5, 2092, { esp: 'parqueo', n: 1, h: 4.4, w: '#8a8c90' }, 7.6, 8],
  ],
  separa: [[1990, 2350, -.05, 'cordon']], letras: [[2336, 1.7, 'SOLO'], [2340.5, 1.7, 'BUS'], [2242, 1.7, 'SOLO'], [2246.5, 1.7, 'BUS'], [2149, 1.7, 'SOLO'], [2153.5, 1.7, 'BUS'], [2056, 1.7, 'SOLO'], [2060.5, 1.7, 'BUS']],
  rayas: [['c', 1990, 2350, -.4, .1]], flechas: [[2343, -1.8], [2250, -1.8], [2157, -1.8], [2064, -1.8]],
  trafico: [[-1.85, .55, .35]], buses: [[2300, 1.7, { d: 'DOSQUEBRADAS', r: 'T1' }], [2120, 1.7, { d: 'EL VIAJERO', r: 'T3' }]],
  motor: { motos: [3, 6], dens: () => 0 },
  andenRayas: [[S, 2087, 2107]], puestos: [[N, 2240, '#c8242a', 4.6], [S, 2262, '#e8c83a', 4.5], [N, 2094, '#3f8a4a', 4.6]], exhibe: [[S, 2292, 1.8, 'colchones'], [N, 2058, 2, 'colchones'], [N, 2207, 1.6, 'frutas']],
  arboles: [[2293, N, 9, 'ficus', 4.4], [2300, N, 9, 'ficus', 4.4], [2332, N, 9, 'ficus', 4.4], [2236, N, 9, 'ficus', 4.4], [2215, N, 8, 'ficus', 4.4], [2148, N, 9, 'ficus', 4.4], [2126, N, 9, 'ficus', 4.4], [2293, S, 9, 'ficus', 4.4], [2252, S, 10, 'ficus', 4.4], [2234, S, 10, 'ficus', 4.4], [2206, S, 9, 'ficus', 4.4], [2184, S, 9, 'ficus', 4.4], [2097, S, 9, 'ficus', 4.4], [2064, S, 8, 'ficus', 4.4]],
  prep: () => { for (let b = 0; b < W.nb; b++) if (Math.hypot(W.bCx[b] - 2259, W.bCy[b] - 3533) < 5 && W.bR[b] < 9) W.bHide[b] = 1; },   /* la casita del mapa delante del SENA no está en las fotos */
  piezas: X => { empate(X, 2354.6); baranda(X, 2026, 2042, 3.7, 1.05); baranda(X, 2026, 2042, 6.6, 1.05); },
});
export { empate, taches, baranda };
