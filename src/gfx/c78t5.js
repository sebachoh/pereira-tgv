/* Carreras 7.ª y 8.ª, tramo 5: de la calle 29 a la 33, el sector del cementerio San Camilo. Street View de marzo de 2024.
   · Carrera 7.ª: Pastel Pan, Droxi, el edificio Priscila, Materiales Art, la compraventa y el Oxxo de la calle 30, el colegio blanco de molduras azules con su
     capilla, el cementerio San Camilo (seto sobre muro de piedra, naves de bóvedas, capilla neogótica, portón rojo e iglesia), Salufarma, Innovacerámica y la
     estación Las Flores. Al sur, Standard, La Grúa, D1, la avícola, Muebles Integrales, Mac Pollo, Ferticampo, Decorhome y los almacenes de cerámica.
   · Carrera 8.ª: Memos, Continental, Óptica Liz, panadería Primavera, Muebles Suárez, hotel Santiago, el centro comercial San Andrés del Eje, la torre
     curva de la esquina de la calle 31, el edificio verde de balcones redondos, los talleres de motos y la veterinaria de la calle 33.
   Estimado: alturas en metros, el fondo y el interior del cementerio (desde la calle solo asoma por encima del seto), el fondo de las casas que el mapa no trae,
   los letreros ilegibles (van por su oficio) y el largo exacto de cada frente. */
import { tramo, A, N, S, K, rgb, enF, caja, barra, tubo, gt, pie, sucia, local, letrero } from './carreras78.js';
import { ROPA, VAR, g, fondo, locales, media, ojiva, clampo, pCurvo, pCiego } from './c78t3b.js';
import { empate, taches, baranda } from './c78t4.js';

/* ───────── carrera 7.ª ───────── */
function pPriscila(d, w, h) { fondo(d, w, h, '#f0efea'); const f = Math.round((h - 4) / 2.8), hf = (h - 4) / f; for (const q of [0, w * .42, w - .9]) d.f(clampo(q, w), 3.6, .9, h - 3.6, '#d7a136'); for (let j = 0; j < f; j++) { const y = 4 + j * hf; d.f(0, y, w, .8, '#7c292b'); for (const q of [.12, .55]) d.gl(w * q, y + .95, w * .3, hf - 1.35, g(.9)); } d.f(0, h - .6, w, .6, '#7c292b'); d.f(0, -1.2, w, 5, '#7c292b'); letrero(d, .2, 2.85, w * .62, .95, 'PRISCILA', '#f0efea', '#7c292b'); locales(d, w * .68, 2, ROPA); d.f(w * .72, 0, w * .22, 2.7, '#20242a'); d.bars(w * .72, 0, w * .22, 2.7, '#c8ccd0', .13); pie(d, w); }
/* el colegio blanco de molduras azules y su capilla de ventanas ojivales */
function pColegio(d, w, h) { fondo(d, w, h, '#f2f2ee'); const n = Math.max(2, Math.round(w / 3.4)), m = w / n, y2 = h * .52; for (let k = 0; k < n; k++) for (const y of [1.3, y2 + .7]) { const x = m * k + m * .24, a = m * .52, b = (h - y2) - 1.9; d.f(x - .15, y - .15, a + .3, b + .3, '#2f6ab8'); d.gl(x, y, a, b, g(a / 2)); d.bars(x, y, a, b, '#f0f0ec', .17); } d.f(0, y2 - .1, w, .28, '#2f6ab8'); d.f(0, h - .5, w, .5, '#2f6ab8'); d.f(0, -1.2, w, 2.1, '#2f6ab8'); pie(d, w); }
function pCapillaCol(d, w, h) { fondo(d, w, h, '#f4f4f0'); d.f(0, -1.2, w, 2.2, '#3a62a0'); for (let x = 0; x < w; x += .55) for (let y = -.2; y < .95; y += .38) d.f(x + (y > .3 ? .2 : 0), y, .5, .34, ['#3f6aa8', '#345a94', '#4a76b4'][(d.R() * 3) | 0]); const x = w * .5; for (const q of [.12, .28, .72, .88]) { d.poly(ojiva(w * q, 1.7, .62, h * .4), '#c4d0dc'); d.poly(ojiva(w * q, 1.8, .5, h * .4), '#2c3a4a'); for (let y = 1.9; y < 1.8 + h * .4; y += .32) d.f(w * q - .5, y, 1, .09, '#d8dee4'); d.f(w * q - .04, 1.8, .08, h * .46, '#d8dee4'); d.lit(w * q - .45, 1.9, .9, h * .38, 'rgba(255,214,140,.4)'); }
  d.f(x - 1.5, 0, 3, 2.7, '#dfe4e8'); d.poly(media(x, 2.7, 1.5, 1.2), '#dfe4e8'); d.f(x - 1.2, 0, 2.4, 2.7, '#f6f6f2'); d.poly(media(x, 2.7, 1.2, .95), '#f6f6f2'); d.bars(x - 1.2, 0, 2.4, 2.9, '#b8c0c8', .15); for (const [a, b] of [[0, .3], [0, -.3], [.3, 0], [-.3, 0]]) d.el(x + a, h * .74 + b, .34, .34, '#2f6ab8'); d.el(x, h * .74, .28, .28, '#22303e'); d.f(0, h - .4, w, .4, '#2f6ab8'); pie(d, w); }
/* cementerio San Camilo: galería de arcos con las bóvedas al fondo */
function pBovedas(d, w, h) { fondo(d, w, h, '#e8dcb8'); const n = Math.max(2, Math.round(w / 2.7)), m = w / n; for (let k = 0; k < n; k++) { const x = m * (k + .5), r = m * .38; d.f(x - r, 0, r * 2, h * .5, '#4a4438'); d.poly(media(x, h * .5, r, r * .75), '#4a4438'); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const a = r * 2 / 3; d.f(x - r + i * a + .04, .15 + j * .55, a - .08, .47, (i + j + k) % 4 ? '#cfc8b4' : '#a8a498'); if (d.R() < .45) d.el(x - r + (i + .5) * a, .3 + j * .55, .08, .08, ['#c83a4a', '#e0b030', '#e8e4da', '#8a4a9a'][(d.R() * 4) | 0]); } } for (let k = 0; k <= n; k++) { d.f(clampo(m * k - .18, w), 0, .36, h * .5, '#f2e8c8'); } d.f(0, h - .4, w, .4, '#d2c298'); sucia(d, w, h, .7); d.f(0, -1.2, w, 1.35, '#b8a884'); }
/* la capilla neogótica: rosetón, ventanas ojivales y puerta */
function pCapilla(d, w, h) { fondo(d, w, h, '#e6d8b0'); const x = w / 2; for (const q of [0, w * .24, w * .7, w - .6]) d.f(clampo(q, w), -1.2, .6, h + 1.2, '#f2e8cc'); d.poly(ojiva(x, 0, 1.4, 2.4), '#cdbb8c'); d.poly(ojiva(x, 0, 1.1, 2.3), '#5a3520'); d.f(x - .03, 0, .06, 4, '#2a160c'); for (const q of [.14, .86]) { d.poly(ojiva(w * q, 1.6, .6, h * .36), '#cdbb8c'); d.poly(ojiva(w * q, 1.75, .44, h * .36), '#33424e'); } d.el(x, h * .74, 1.2, 1.2, '#cdbb8c'); d.el(x, h * .74, .98, .98, '#33424e'); for (let k = 0; k < 8; k++) d.el(x + Math.cos(k * .785) * .6, h * .74 + Math.sin(k * .785) * .6, .24, .24, ['#8a3a4a', '#3a6a9a', '#c8a23a'][k % 3]); d.lit(x - .8, h * .74 - .8, 1.6, 1.6, 'rgba(255,210,140,.5)'); d.f(0, h - .35, w, .35, '#cdbb8c'); sucia(d, w, h, .5); pie(d, w); }
/* el frontis de la iglesia: tres portadas ojivales y la hornacina */
function pIglesia(d, w, h) { fondo(d, w, h, '#dccba0'); for (const q of [0, .28, .68, 1]) { const x = clampo(w * q - .4, w + .2); d.f(Math.min(x, w - .8), -1.2, .8, h + 1.2, '#efe2bc'); for (let y = 2.5; y < h; y += 2.6) d.f(Math.min(x, w - .8), y, .8, .16, '#b8a270'); } for (const [q, r, a] of [[.15, .75, 2.1], [.49, 1.25, 2.7], [.85, .75, 2.1]]) { d.poly(ojiva(w * q, 0, r + .22, a), '#b8a270'); d.poly(ojiva(w * q, 0, r, a), '#6a4028'); d.f(w * q - .03, 0, .06, a + r, '#2e180e'); } for (const q of [.15, .85]) { d.poly(ojiva(w * q, h * .56, .5, 1.6), '#3a4854'); } d.poly(ojiva(w * .49, h * .56, .8, 1.7), '#8f7a50'); d.f(w * .49 - .2, h * .56 + .2, .4, 1.25, '#f4f2ea'); d.el(w * .49, h * .56 + 1.62, .17, .2, '#f4f2ea'); d.f(0, h * .5, w, .22, '#b8a270'); d.f(0, h - .4, w, .4, '#b8a270'); sucia(d, w, h, .5); pie(d, w); }
/* mural de la Virgen */
function pVirgen(d, w, h) { fondo(d, w, h, '#8ab8dc'); const x = w / 2; for (let k = 0; k < 9; k++) d.el(d.R() * w, h * (.55 + d.R() * .4), .5, .22, 'rgba(255,255,255,.65)'); d.el(x, h * .55, .75, h * .42, 'rgba(255,232,150,.75)'); d.poly([[x - .62, .3], [x + .62, .3], [x + .36, h * .7], [x + .22, h * .84], [x - .22, h * .84], [x - .36, h * .7]], '#2f5fb0'); d.poly([[x - .34, .3], [x + .34, .3], [x + .2, h * .66], [x - .2, h * .66]], '#f4f2ea'); d.el(x, h * .76, .2, .24, '#2f5fb0'); d.el(x, h * .745, .13, .17, '#d8a884'); d.el(x, h * .52, .14, .1, '#d8a884'); d.f(x - .22, h * .44, .44, .07, '#8ab8dc'); d.f(0, 0, w, .28, '#5a8a4a'); d.f(0, h - .15, w, .15, '#e6d8b0'); }
/* Salufarma */
function pSalu(d, w, h) { fondo(d, w, h, '#d0963a'); const f = 2, hf = (h - 3.9) / f, n = Math.round(w / 2.9), m = w / n; for (let j = 0; j < f; j++) for (let k = 0; k < n; k++) d.gl(m * k + .5, 3.9 + j * hf + .7, m - 1, hf - 1.2, g((m - 1) / 2)); d.f(0, h - .4, w, .4, '#e8c07a'); d.f(0, 2.75, w * .62, 1.05, '#e8782a'); d.t('SALUFARMA', w * .3, 3.3, .66, '#ffffff', { wt: '900', mw: w * .5, lit: '#ffe0c0' }); d.f(w * .62, 2.75, w * .38, 1.05, '#24489a'); d.t('FARMAGENCIAS', w * .81, 3.3, .46, '#ffffff', { wt: '900', mw: w * .34, lit: '#d0e0ff' }); d.f(0, -1.2, w, 3.9, '#f0efea'); locales(d, w, 4, ['#e8e4da', '#3f8fd0', '#c83a3a', '#3f9a5a']); for (let k = 0; k <= 4; k++) { const x = clampo(w * k / 4 - .3, w); d.f(x, -1.2, .6, 3.95, '#a89c88'); for (let y = -1; y < 2.7; y += .3) d.f(x, y, .6, .03, 'rgba(60,50,40,.4)'); } pie(d, w); }
/* Decorhome y las vitrinas de cerámica */
const pVitrina = (c, t, fg, c2, sub) => (d, w, h) => { fondo(d, w, h, c); if (h > 5.5) { const y = 3.9; d.gl(.4, y + .6, w - .8, h - y - 1.2, g(1.2)); } d.f(0, h > 5.5 ? 2.8 : h - 1.25, w, 1.05, c); d.t(t, w / 2, (h > 5.5 ? 2.8 : h - 1.25) + (sub ? .64 : .52), sub ? .5 : .62, fg, { wt: '900', mw: w * .86, lit: fg }); if (sub) d.t(sub, w / 2, (h > 5.5 ? 2.8 : h - 1.25) + .22, .26, fg, { mw: w * .7 }); d.gl(.25, 0, w - .5, 2.65, g(1.5, { lit: 'rgba(255,240,214,.95)' })); for (let x = .5; x < w - 1; x += 1.2) { d.f(x, .15, .9, 1.7, [c2, '#e8e4da', '#b8a890', '#8a8c90', '#c8b494'][(d.R() * 5) | 0]); for (let q = .3; q < 1.7; q += .42) d.f(x, .15 + q, .9, .025, 'rgba(0,0,0,.25)'); d.f(x + .44, .15, .025, 1.7, 'rgba(0,0,0,.25)'); } pie(d, w); };
/* Mac Pollo de la 31: blanco con balcones naranja */
function pMac(d, w, h) { fondo(d, w, h, '#f2f1ec'); const f = 3, hf = (h - 3.9) / f; for (let j = 0; j < f; j++) { const y = 3.9 + j * hf; d.gl(.4, y + 1, w - .8, hf - 1.35, g(1)); d.f(0, y, w, .92, '#e8782a'); d.f(0, y + .88, w, .08, '#f6f5f0'); } d.f(0, 2.75, w, 1.1, '#17171b'); d.t('MAC POLLO', w / 2, 3.3, .72, '#f0c42c', { wt: '900', mw: w * .7, lit: '#ffe27a' }); d.f(0, -1.2, w, 3.9, '#17171b'); locales(d, w, 3, ['#e8e4da', '#e0b030', '#c8322a', '#e8d8c8']); pie(d, w); }

/* ───────── carrera 8.ª ───────── */
/* óptica Liz: balcones curvos con columnas */
function pLiz(d, w, h) { fondo(d, w, h, '#f2f1ec'); const f = 2, hf = (h - 3.9) / f; for (let j = 0; j < f; j++) { const y = 3.9 + j * hf; d.g(.3, y + .9, w - .6, hf - 1.1, '#2a3036', '#5c6268'); for (const q of [.08, .5, .92]) { d.f(w * q - .14, y + .9, .28, hf - 1.1, '#f8f7f2'); d.f(w * q - .2, y + hf - .35, .4, .14, '#e0ddd2'); } for (let k = 0; k < 14; k++) { const s = .62 + .38 * Math.sin((k + .5) / 14 * 3.14); d.f(w * k / 14, y, w / 14 + .02, .92, '#f4f3ee'); d.f(w * k / 14, y, w / 14 + .02, .92, `rgba(0,0,0,${(.5 * (1 - s)).toFixed(3)})`); } } d.f(0, h - .35, w, .35, '#d8d4c8'); d.f(0, -1.2, w, 5.1, '#e4e2dc'); letrero(d, .15, 2.8, w - .3, .95, 'ÓPTICA LIZ', '#24489a', '#ffffff'); locales(d, w, 2, ['#e8e8ec', '#26262a', '#c8ccd4', '#3f6fb0']); pie(d, w); }
/* hotel Santiago */
const pSantiago = av => (d, w, h) => { fondo(d, w, h, '#e8c43a'); const f = Math.max(2, Math.round((h - 3.9) / 2.9)), hf = (h - 3.9) / f, n = Math.max(2, Math.round(w / 2.7)), m = w / n; for (let j = 0; j < f; j++) { const y = 3.9 + j * hf; d.f(0, y, w, .22, '#24489a'); for (let k = 0; k < n; k++) { d.f(m * k + m * .2, y + .7, m * .6, hf - 1.15, '#24489a'); d.gl(m * k + m * .24, y + .78, m * .52, hf - 1.3, g(m * .26, { fr: '#f0efea' })); } } d.f(0, h - .4, w, .4, '#24489a'); d.f(0, -1.2, w, 5.1, '#24489a'); d.f(.1, 2.55, w - .2, .3, '#c8242a'); if (av) letrero(d, .3, 2.95, w - .6, .9, 'HOTEL SANTIAGO', '#f0c82c', '#24489a'); else { d.f(w * .8, 4.4, .7, 5, '#f0c82c'); [...'HOTEL'].forEach((c, i) => d.t(c, w * .8 + .35, 8.8 - i * .9, .6, '#24489a', { wt: '900', lit: '#24489a' })); } locales(d, w, n, ['#e0b030', '#c8322a', '#e8e4da', '#e08a2a'], 2.45); pie(d, w); };
/* San Andrés del Eje: muro blanco ciego de nueve metros, con la entrada volada ocre */
const pSanAndres = ent => (d, w, h) => { fondo(d, w, h, '#f0efeb'); for (let x = 5; x < w; x += 5) d.f(x, 0, .05, h, 'rgba(0,0,0,.12)'); d.f(0, h - .35, w, .35, '#d8d6d0'); d.f(0, 3.1, w, .12, 'rgba(0,0,0,.14)'); sucia(d, w, h, .5);
  if (ent) { const a = w * .16, b = w * .68; d.f(a, 0, b, 3.6, '#17171b'); d.gl(a + .3, 0, b - .6, 3, g(1.4, { c0: '#3a4048', lit: 'rgba(255,236,200,.9)' })); d.f(a - .4, 3.5, b + .8, h - 4.6, '#d0963a'); d.f(a - .4, 3.5, b + .8, .18, '#8a5a1c'); d.el(a + b / 2, h * .66, 1.35, 1.35, '#f0d060'); d.el(a + b / 2 + .3, h * .66, 1, 1, '#d0963a'); d.t('ENTRADA', a + b / 2, 3.24, .34, '#ffffff', { wt: '900', lit: '#ffffff' }); } else { d.t('San Andrés del Eje', w * .5, h * .62, 1.3, '#3a3c42', { ff: 'Georgia, serif', wt: '700', mw: Math.min(15, w * .84), lit: '#ffe8b0' }); d.t('CENTRO COMERCIAL', w * .5, h * .62 - 1.15, .45, '#8a5a1c', { wt: '900', mw: w * .4 }); for (let k = 0; k < 4; k++) d.f(w * .5 - 3.4 + k * 1.8, 1.2, 1.4, .8, ['#c8242a', '#24489a', '#f0c82c', '#17171b'][k]); } pie(d, w); };
/* la esquina curva de la 31: marquesina negra con el sol */
function pSol(d, w, h) { fondo(d, w, h, '#f2f2ef'); const f = Math.max(3, Math.round((h - 4.4) / 2.8)), hf = (h - 4.4) / f; for (let j = 0; j < f; j++) { const y = 4.4 + j * hf; d.gl(.3, y + .9, w - .6, hf - 1.3, g(1.05)); d.f(0, y, w, .85, '#f8f8f5'); for (let k = 0; k < 14; k++) d.f(w * k / 14, y, w / 14 + .02, hf, `rgba(0,0,0,${(.2 * (1 - Math.sin((k + .5) / 14 * 3.14))).toFixed(3)})`); } d.f(0, 3.2, w, 1.2, '#17171b'); d.el(w * .5, 3.8, .42, .42, '#f0c42c'); for (let k = 0; k < 10; k++) d.el(w * .5 + Math.cos(k * .628) * .62, 3.8 + Math.sin(k * .628) * .54, .09, .09, '#f0c42c'); d.gl(.4, .5, w - .8, 2.5, g(1.4, { lit: 'rgba(255,240,214,.95)' })); for (let k = 0; k < 3; k++) d.f(0, -.1 + k * .18, w, .13, k % 2 ? '#d89a94' : '#e4aca6'); pie(d, w); }
/* el edificio verde de mármol y balcones redondos */
function pVerde(d, w, h) { fondo(d, w, h, '#4f7a66'); d.n(0, 0, w, h, 6, ['rgba(220,240,228,.2)', 'rgba(16,44,32,.25)'], .12, .5); const f = 4, hf = (h - 3.7) / f; for (let j = 0; j < f; j++) { const y = 3.7 + j * hf; d.g(w * .1, y + .8, w * .8, hf - 1, '#26302c', '#566660'); for (let k = 0; k < 14; k++) { const s = Math.sin((k + .5) / 14 * 3.14); d.f(w * .04 + w * .92 * k / 14, y, w * .92 / 14 + .02, .85, `rgb(${70 + 90 * s | 0},${112 + 80 * s | 0},${94 + 80 * s | 0})`); } } d.f(w * .16, 5.2, w * .68, .7, '#f0c82c'); d.t('SE VENDE', w * .5, 5.55, .44, '#c8242a', { wt: '900', mw: w * .6 }); d.f(0, -1.2, w, 4.9, '#26302c'); locales(d, w, 2, VAR); pie(d, w); }
/* el blanco de cajas de ladrillo */
function pCajas(d, w, h) { fondo(d, w, h, '#f0f0ec'); const f = 3, hf = (h - 3.4) / f; for (let j = 0; j < f; j++) { const y = 3.4 + j * hf; d.gl(.4, y + .9, w - .8, hf - 1.4, g(1.2)); d.f(0, y, w, .3, '#d8d8d2'); const x = w * [.1, .55, .28][j]; d.f(x, y + .4, w * .22, hf - .5, '#c86a42'); for (let q = y + .4; q < y + hf - .1; q += .09) d.f(x, q, w * .22, .018, 'rgba(240,220,200,.45)'); d.gl(x + w * .05, y + .9, w * .12, hf - 1.5, g(1.2)); } d.g(0, 0, w, 3, '#2a2e32', '#565a5e'); for (let k = 0; k < 5; k++) d.f(clampo(w * k / 4 - .25, w), -1.2, .5, 4.4, '#e8e8e4'); d.sh(w * .06, 0, w * .16, 2.6, '#8d8f92'); d.sh(w * .56, 0, w * .16, 2.6, '#8d8f92'); pie(d, w); }
/* taller de motos */
function pMotos(d, w, h) { fondo(d, w, h, '#f0efea'); d.gl(.4, 4.6, w - .8, h - 5.6, g(1)); d.f(0, 3.6, w, .35, '#e8782a'); letrero(d, .15, 2.7, w * .42, .85, 'MOTUL', '#c8242a', '#ffffff'); letrero(d, w * .5, 2.7, w * .48, .85, 'BAJAJ', '#24489a', '#ffffff', 'SERVICIO'); d.g(.3, 0, w - .6, 2.6, '#1c1e22', '#3a3e44'); d.lit(.3, .8, w - .6, 1.8, 'rgba(230,240,255,.6)'); for (let x = .7, k = 0; x < w - 1.4; x += 1.5, k++) { const c = ['#c8242a', '#24489a', '#17171b', '#e0b030'][k % 4]; d.el(x + .1, .32, .3, .3, '#0a0a0c'); d.el(x + 1.05, .32, .3, .3, '#0a0a0c'); d.f(x + .2, .45, .75, .35, c); d.f(x + .05, .8, .6, .12, '#26262a'); d.f(x + .95, .5, .07, .6, '#8a8c90'); } pie(d, w); }
/* el muro amarillo verdoso con las manos moradas */
function pManos(d, w, h) { fondo(d, w, h, '#c8c84a'); d.f(0, -1.2, w, 1.9, '#a2543a'); for (let k = 0; k < w * 1.6; k++) { const x = .4 + d.R() * (w - .8), y = .9 + d.R() * (h - 2), a = d.R() * 3; d.el(x, y, .2, .22, '#7a3a9a'); for (let q = 0; q < 5; q++) d.el(x + Math.cos(a + q * .5) * .34, y + Math.sin(a + q * .5) * .34, .06, .09, '#7a3a9a'); } d.f(0, h - .2, w, .2, '#8a8c90'); }

const ESP = { priscila: pPriscila, colegio: pColegio, capillaCol: pCapillaCol, bovedas: pBovedas, capilla: pCapilla, iglesia: pIglesia, virgen: pVirgen, salu: pSalu, decor: pVitrina('#1f4a36', 'DECORHOME', '#f0e4c8', '#5a3a26'), mundoCer: pVitrina('#24489a', 'MUNDO CERÁMICA', '#ffffff', '#8ab0d8'), multiCer: pVitrina('#2458b0', 'MULTICERÁMICAS', '#ffffff', '#c8b494', 'PEREIRA'), marmoles: pVitrina('#8ac0e0', 'MÁRMOLES Y GRANITOS LTDA', '#1a3a8a', '#b4b0a8'), innova: pVitrina('#c0342e', 'INNOVACERÁMICA', '#ffffff', '#e0d0b4', 'PEREIRA'), integ: pVitrina('#17171b', 'MUEBLES INTEGRALES', '#ffffff', '#7a4a2e'), mac: pMac,
  liz: pLiz, santiago: pSantiago(1), santiago0: pSantiago(), sanAndres: pSanAndres(), sanEntrada: pSanAndres(1), sol: pSol, verde: pVerde, cajas: pCajas, motos: pMotos, manos: pManos, muroGraf: pCiego('#b0a490', 1), gris: pCiego('#9c9a94'), franja: pCurvo('#eef0f2', '#3a6ab0', 'GRANITOS', '#8a8c90', '#ffffff'), azulGris: pCurvo('#aab8c8', '#eef0f2', 'DROGUERÍA', '#3f8a4a', '#ffffff'), azulGris2: pCurvo('#aab8c8', '#eef0f2', 'ELÉCTRICOS', '#26262a', '#f0c82c') };

/* techo a dos aguas: caballete paralelo a la calle (l) o de frente a ella (f) */
function techo(BL, F, u0, u1, o0, o1, z, alto, col, modo, muro) { const P = (u, o, h) => enF(F, u, o, z + h), c2 = col.map(v => v * .84); if (modo === 'f') { const m = (u0 + u1) / 2; BL.quad(P(u0, o0, 0), P(m, o0, alto), P(m, o1, alto), P(u0, o1, 0), null, col); BL.quad(P(m, o0, alto), P(u1, o0, 0), P(u1, o1, 0), P(m, o1, alto), null, c2); if (muro) BL.tri(P(u0, o0 - .1, 0), P(u1, o0 - .1, 0), P(m, o0 - .1, alto), null, muro); } else { const m = (o0 + o1) / 2; BL.quad(P(u0, o0, 0), P(u1, o0, 0), P(u1, m, alto), P(u0, m, alto), null, col); BL.quad(P(u1, o1, 0), P(u0, o1, 0), P(u0, m, alto), P(u1, m, alto), null, c2); if (muro) { BL.tri(P(u0, o1, 0), P(u0, o0, 0), P(u0, m, alto), null, muro); BL.tri(P(u1, o0, 0), P(u1, o1, 0), P(u1, m, alto), null, muro); } } }
const base = (c, F) => (gt(F.a[0], F.a[1]) + gt(F.c[0], F.c[1])) / 2 + c.ZA - .02;
/* el seto del cementerio sobre su muro de piedra */
function seto(X, x0, x1, of) { const { BL } = X.c, F = X.frente(N, x0, x1, of), az = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let u = 0, k = 0; u < F.l - .05; u += .9, k++) { const e = Math.min(F.l, u + .9), p = enF(F, u, 0, 0), z = gt(p[0], p[1]) + X.c.ZA; for (let r = 0; r < 3; r++) { const v = .7 + az(k, r + 9) * .5, d = r % 2 ? .45 : 0; caja(BL, F, Math.max(0, u - d), Math.min(F.l, u - d + .88), -.55, -.02 + az(k, r) * .05, z - .6 + (r ? .6 + (r - 1) * .31 : 0), z + (r ? .29 + (r - 1) * .31 + .6 - .3 : -.02), [.2 * v, .185 * v, .15 * v]); } caja(BL, F, u, e, -.85, -.05, z + .55, z + 2.4, [.012, .04, .008]); }
  /* las hojas: manojos menudos sobre el frente y el lomo */
  for (let u = .1, k = 0; u < F.l; u += .21, k++) { const p = enF(F, u, 0, 0), z = gt(p[0], p[1]) + X.c.ZA; for (let r = 0; r < 8; r++) { const a = az(k, r), b = az(r + 3, k), v = .5 + b * .9, q = z + .62 + r * .235 + a * .12, w = .14 + b * .1; caja(BL, F, Math.max(0, u - w), Math.min(F.l, u + w), -.3, .03 + a * .11, q, q + .16 + a * .1, [.022 * v, .078 * v, .014 * v]); } caja(BL, F, Math.max(0, u - .2), Math.min(F.l, u + .2), -.8 + az(k, 1) * .3, -.1, z + 2.3, z + 2.42 + az(k, 2) * .2, [.026, .09, .016]); } }
function cementerio(X) { const { c } = X, { BL } = c, crema = rgb('#e8dcb8'), claro = rgb('#f2e8cc'), eter = [.46, .45, .42];
  seto(X, 1776, 1806.6, 8.9); seto(X, 1751, 1763.6, 8.9); seto(X, 1719.4, 1726.5, 8.9);
  for (const [a, b, of, l, h] of [[1777.5, 1806, 15, 5, 4], [1777.5, 1806, 27, 5, 4], [1746, 1760, 21, 5, 4]]) { const F = X.frente(N, a, b, of), z = base(c, F) + h; techo(BL, F, -.4, F.l + .4, .45, -l - .45, z, 1.5, eter, 'l', crema); for (let u = 0; u < F.l; u += .5) caja(BL, F, u, u + .06, .3, .46, z - .02, z + .1, [.36, .35, .33]); }
  /* la capilla: techo, frontón y pináculos */
  { const F = X.frente(N, 1763, 1775, 18), z = base(c, F) + 7.4; techo(BL, F, -.2, F.l + .2, .05, -16, z, 4.6, eter, 'f', crema); for (const u of [.3, F.l * .27, F.l * .73, F.l - .3]) { const p = enF(F, u, .1, 0), hi = u > F.l * .2 && u < F.l * .8 ? 3.4 : 1.4; caja(BL, F, u - .3, u + .3, -.2, .3, z - 7.4, z + hi, claro); tubo(BL, p[0], p[1], z + hi, z + hi + 1.7, .34, .02, claro, 4); } caja(BL, F, F.l / 2 - .07, F.l / 2 + .07, 0, .14, z + 4.5, z + 6.1, claro); caja(BL, F, F.l / 2 - .45, F.l / 2 + .45, 0, .14, z + 5.4, z + 5.54, claro); }
  /* el portón rojo entre pilares */
  { const F = X.frente(N, 1764.6, 1775, 8.7), z = base(c, F), w = F.l, rj = rgb('#a8241e'); for (const u of [.4, w * .27, w * .73, w - .4]) { const p = enF(F, u, 0, 0); caja(BL, F, u - .42, u + .42, -.42, .42, z - .4, z + 3.4, crema); caja(BL, F, u - .54, u + .54, -.54, .54, z + 3.3, z + 3.55, claro); tubo(BL, p[0], p[1], z + 3.55, z + 4.4, .4, .03, claro, 4); } for (const [a, b, h] of [[.85, w * .27 - .42, 2.4], [w * .27 + .42, w * .73 - .42, 2.9], [w * .73 + .42, w - .85, 2.4]]) { for (let u = a + .08; u < b; u += .17) caja(BL, F, u, u + .035, -.02, .02, z + .05, z + h - .1 + .25 * Math.sin((u - a) / (b - a) * 3.14), rj); for (const q of [.15, 1.1, h - .3]) caja(BL, F, a, b, -.03, .03, z + q, z + q + .07, rj); } }
  /* la iglesia: remate escalonado, cruz y techo */
  { const F = X.frente(N, 1728, 1743, 9.4), z = base(c, F) + 10.4, w = F.l, C = rgb('#dccba0'); techo(BL, F, 0, w, -.6, -24, z - .6, 4.2, [.42, .24, .18], 'f'); for (let o = -3; o > -23; o -= 4) for (const u of [-.35, w + .05]) caja(BL, F, u, u + .3, o - .4, o + .4, z - 10.6, z - 1.6, claro); for (const [a, b, h] of [[.12, .88, 1.1], [.24, .76, 2.3], [.36, .64, 3.6]]) { caja(BL, F, w * a, w * b, -.7, 0, z - .05, z + h, C); caja(BL, F, w * a - .1, w * b + .1, -.8, .1, z + h, z + h + .16, claro); } for (const u of [.4, w - .4]) { const p = enF(F, u, -.4, 0); caja(BL, F, u - .5, u + .5, -.9, .1, z - .1, z + 2.6, C); tubo(BL, p[0], p[1], z + 2.6, z + 5, .55, .03, claro, 4); } caja(BL, F, w / 2 - .09, w / 2 + .09, -.45, -.27, z + 3.7, z + 5.7, claro); caja(BL, F, w / 2 - .6, w / 2 + .6, -.45, -.27, z + 4.8, z + 4.98, claro); }
}

/* ───────── carrera 7.ª, de la calle 33 a la 29 ───────── */
export const T7H = tramo({
  id: 'c78-7h', cra: 7, x0: 1621.6, x1: 1993.6, HW: 4.9, corr: [[1626, -1.4], [1715, -1.5], [1811, -1.4], [1904, -1.2], [1998, -1.2]], semilla: 7800, esp: ESP, vario: 1, vecino: true, piso: 'asfalto', tono: .95, postes: 0, comercio: 1, anden: 4.2, lienzo: [2048, 2048], farola: 1, estaciones: ['Las Flores K7-CL 32'],
  paramento: [[N, 1719, 1807, 8.8]],
  cruces: [[1626, 'Cl. 33', { cebra: 'b' }], [1715, 'Cl. 32', { cebra: 'b' }], [1811, 'Cl. 31', { cebra: 'b' }], [1904, 'Cl. 30', { cebra: 'b' }], [1998, 'Cl. 29', { cebra: 'b' }]],
  casas: [
    /* norte, de la calle 29 a la 30 (f0 es el occidente) */
    [N, 1976.8, 1993.7, { n: 2, h: 7.8, w: '#c8a27a', m: 'lad', multi: [[0, .4, { n: 2, w: '#c8a27a', m: 'lad', and: 1, zo: '#e7c648', g: 'aa', u: 'JJ', vf: '#17171b', av: A('REPOSTERÍA', '#f0c82c', '#5a2414') }], [.4, 1, { n: 2, w: '#c8a27a', m: 'lad', and: 1, zo: '#17171b', g: 'aaa', u: 'JJ', vf: '#17171b', av: A('PASTEL PAN', '#17171b', '#ffffff', 'PANADERÍA') }]] }],
    [N, 1970, 1976.2, { n: 3, h: 9.6, w: '#f0efea', and: 1, zo: '#24489a', g: 'aa', u: 'VV', aw: '#c8242a', av: A('DROXI', '#24489a', '#ffffff', 'DROGUERÍA') }],
    [N, 1961.2, 1969.8, { n: 3, h: 9.4, w: '#f2f1ec', and: 1, zo: K.gr, g: 'apa', u: 'VBV', bal: 'par', balc: '#f0efea', av: A('HOTEL', '#f0efea', '#24489a') }],
    [N, 1950.1, 1957.7, { n: 3, h: 10, w: '#f0efea', and: 1, zo: '#7a5438', g: 'aa', u: 'VV', av: A('ALMACÉN', '#7a5438', '#ffffff') }],
    [N, 1940.2, 1950.1, { esp: 'priscila', n: 6, h: 18.6, w: '#f0efea' }],
    [N, 1933.7, 1940.2, { n: 3, h: 10, w: '#d88a84', and: 1, zo: '#b3382e', g: 'ra', rj: '#3a3c40', u: 'VV', av: A('PAPAS Y MÁS', '#c0342e', '#f4e03a') }],
    [N, 1930.2, 1933.7, { n: 4, h: 13, w: '#f0efea', fr: 1, tr: '#c0342e', and: 1, zo: '#c0342e', g: 'a', u: 'B', bal: 'rej', rj: '#17171b', av: A('EL BARATÓN', '#c0342e', '#ffffff') }],
    [N, 1926.2, 1930.2, { n: 3, h: 10, w: '#a2543a', m: 'lad', w2: '#f0efea', and: 1, zo: '#c0342e', g: 'a', u: 'B', bal: 'rej', rj: '#26262a', mat: 1 }],
    /* norte, de la calle 30 a la 31 */
    [N, 1887.8, 1899.2, { n: 2, h: 7.4, w: '#a8b4c0', and: 1, zo: '#c8242a', g: 'VVa', u: '..', vf: '#e0b030', av: A('OXXO', '#c8242a', '#f4e03a', '', { alto: 1 }), fr: 1, tr: '#e0b030' }],
    [N, 1880.4, 1887.8, { n: 2, h: 7.4, w: '#9c9ea0', and: 1, zo: K.go, g: 'vPv', rj: '#17171b', u: 'VV' }],
    [N, 1874.4, 1880, { n: 2, h: 7.6, w: '#e8dcb8', and: 1, zo: '#c0342e', g: 'aa', u: 'BB', bal: 'rej', rj: '#c0342e' }],
    [N, 1867.5, 1874.4, { n: 2, h: 7.4, w: '#a4a6a8', and: 1, zo: '#c8242a', g: 'aa', u: 'VV', av: A('SOCODA', '#c8242a', '#ffffff') }],
    [N, 1862.5, 1867, { n: 3, h: 10.4, w: '#7a4030', m: 'lad', and: 1, zo: '#3a2018', g: 'g', u: 'J', vf: '#26262a' }],
    [N, 1857.4, 1862.4, { n: 3, h: 10.4, w: '#f0efea', and: 1, zo: K.gr, g: 'aP', u: 'VV' }],
    [N, 1821.4, 1857.4, { esp: 'colegio', n: 2, h: 8.4, w: '#f2f2ee', multi: [[0, .44, { esp: 'capillaCol', n: 2, w: '#f4f4f0' }], [.44, .84, { esp: 'colegio', n: 2, w: '#f2f2ee' }], [.84, 1, { n: 2, w: '#f0efea', and: 1, zo: '#17171b', g: 'aa', u: 'VV', av: A('EL ROPERO', '#17171b', '#e83a3a') }]] }],
    /* norte, de la calle 32 a la 33 */
    [N, 1692.6, 1710.2, { esp: 'salu', n: 3, h: 10.6, w: '#d0963a' }],
    [N, 1688.1, 1692.6, { n: 3, h: 10, w: '#e7c648', and: 1, zo: '#c0342e', g: 'a', u: 'B', bal: 'par', balc: '#f0e0a0', mat: 1 }],
    [N, 1682.6, 1688.1, { esp: 'innova', n: 3, h: 10, w: '#e7c648', multi: [[0, 1, { esp: 'innova', n: 3, w: '#e7c648' }]] }],
    [N, 1677, 1682.6, { n: 4, h: 12.6, w: '#a8432e', m: 'lad', and: 1, zo: '#3f8a4a', g: 'aa', u: 'JJ', vf: '#26262a', av: A('PISOS Y ENCHAPES', '#3f8a4a', '#ffffff') }],
    [N, 1671.7, 1677, { n: 4, h: 12.6, w: '#a8432e', m: 'lad', and: 1, zo: K.gr, g: 'aa', u: 'JJ', vf: '#26262a', av: A('PVC', '#f0efea', '#24489a') }],
    [N, 1663.6, 1667.6, { esp: 'muroGraf', n: 1, h: 4.4, w: '#a2543a' }],
    [N, 1637.1, 1647, { esp: 'multiCer', n: 1, h: 5, w: '#2458b0' }],
    /* sur, de la calle 29 a la 30 (f0 es el oriente) */
    [S, 1980.1, 1989.6, { n: 3, h: 10, w: '#e8e8e4', w2: '#b8babc', and: 1, zo: '#e8782a', g: 'aaa', u: 'BB', bal: 'rej', rj: '#26262a', av: A('STANDARD', '#c8322a', '#ffffff', 'PRÉSTAMOS') }],
    [S, 1977.1, 1980.1, { n: 3, h: 10, w: '#e8e8e4', w2: '#b8babc', and: 1, zo: '#e8782a', g: 'a', u: 'B', bal: 'rej', rj: '#26262a' }],
    [S, 1962.8, 1977.1, { n: 2, h: 7.4, w: '#f0efea', multi: [[0, .55, { n: 2, w: '#f0efea', and: 1, zo: '#e8782a', g: 'vPv', rj: '#f0efea', u: 'VV', av: A('REPUESTOS', '#8ac8f0', '#1a3a8a') }], [.55, 1, { n: 2, w: '#f0efea', and: 1, zo: '#24489a', g: 'aa', u: 'V', av: A('PAVCO', '#24489a', '#ffffff') }]] }],
    [S, 1948.1, 1962.6, { n: 2, h: 7.6, w: '#a8d048', multi: [[0, .5, { n: 2, w: '#a8d048', and: 1, zo: '#5a8a1c', g: 'aa', u: 'VV', av: A('LA GRÚA', '#a8d048', '#c8242a') }], [.5, 1, { n: 2, w: '#f0efea', fr: 1, tr: '#c8242a', and: 1, zo: K.gr, g: 'gc', sh: '#9a9c9e', av: A('D1', '#f0efea', '#c8242a', '', { alto: 1 }) }]] }],
    [S, 1945.1, 1948.1, { n: 2, h: 7.6, w: '#f0efea', fr: 1, tr: '#c8242a', and: 1, zo: K.gr, g: 'c', sh: '#9a9c9e' }],
    [S, 1930.6, 1937.6, { n: 3, h: 10, w: '#e8d0a8', and: 1, zo: '#e8782a', g: 'aa', u: 'BB', bal: 'par', balc: '#e08a4a', av: A('KENNEDY', '#f0c82c', '#c8242a') }],
    [S, 1924.1, 1927.6, { n: 2, h: 7.4, w: '#a2543a', m: 'lad', and: 1, zo: '#17171b', g: 'a', u: 'V' }],
    [S, 1909.1, 1915, { n: 2, h: 7.6, w: '#a8432e', m: 'lad', w2: '#d8c8a4', and: 1, zo: '#17171b', g: 'aa', u: 'VV', av: A('LG 2', '#17171b', '#e83a3a', 'SERVICIO TÉCNICO') }],
    /* sur, de la calle 30 a la 31 */
    [S, 1891.9, 1898.3, { n: 1, h: 4.6, w: '#e7c648', and: 1, zo: '#17171b', g: 'aa', aw: '#24489a', av: A('LA 30', '#24489a', '#ffffff') }],
    [S, 1887.4, 1891.9, { n: 1, h: 4.6, w: '#c0342e', and: 1, zo: '#8a1c1c', g: 'a', av: A('APOSTAR', '#c8242a', '#ffffff') }],
    [S, 1879.4, 1887.4, { n: 2, h: 7.4, w: '#f0efea', and: 1, zo: K.gr, g: 'vPa', u: 'VV', rj: '#26262a' }],
    [S, 1872.4, 1879.4, { n: 1, h: 4.8, w: '#f0efea', and: 1, zo: '#c8242a', g: 'aa', av: A('AVÍCOLA EL GALLO', '#f0efea', '#c8242a', 'FRESCO TODOS LOS DÍAS') }],
    [S, 1867.9, 1872.4, { n: 1, h: 4.4, w: '#e8dcb8', and: 1, zo: '#c0342e', g: 'p' }],
    [S, 1857.9, 1867.9, { n: 1, h: 4.4, w: '#e8dcb8', and: 1, multi: [[0, .55, { n: 1, w: '#e8dcb8', and: 1, zo: '#c0342e', g: 'vpv', rj: '#26262a', aw: '#3f8a4a' }], [.55, 1, { n: 1, w: '#e7c648', and: 1, zo: K.gr, g: 'aP' }]] }],
    [S, 1852.9, 1857.9, { n: 2, h: 7.2, w: '#a4a6a8', and: 1, zo: K.go, g: 'aa', u: 'VV' }],
    [S, 1848.9, 1852.9, { n: 2, h: 7.4, w: '#a2543a', m: 'lad', and: 1, zo: K.go, g: 'a', u: 'V', av: A('MODISTERÍA', '#f0efea', '#a2543a') }],
    [S, 1846.4, 1848.9, { n: 2, h: 7.4, w: '#a2543a', m: 'lad', and: 1, zo: K.go, g: 'p', u: 'v' }],
    [S, 1842.9, 1845.9, { n: 1, h: 4.4, w: '#e8dcb8', and: 1, zo: K.gr, g: 'v', rj: '#26262a' }],
    [S, 1839.4, 1842.9, { n: 1, h: 4.6, w: '#a8d2c2', and: 1, zo: '#5a9a84', g: 'p' }],
    [S, 1835.3, 1839.3, { n: 2, h: 7, w: '#a8d2c2', and: 1, zo: '#5a9a84', g: 'a', u: 'V' }],
    [S, 1823.8, 1835.3, { esp: 'integ', n: 4, h: 13, w: '#f0efea', multi: [[0, 1, { esp: 'integ', n: 4, w: '#f0efea' }]] }],
    /* sur, de la calle 31 a la 32 */
    [S, 1795.9, 1805.8, { esp: 'mac', n: 4, h: 13, w: '#f2f1ec' }],
    [S, 1787.8, 1791.8, { n: 1, h: 4.6, w: '#8a9cb0', and: 1, zo: '#4a5c70', g: 'a', aw: '#c8242a', av: A('FERTICAMPO', '#8a9cb0', '#c8242a') }],
    [S, 1784.8, 1787.8, { n: 1, h: 4.6, w: '#8a9cb0', and: 1, zo: '#4a5c70', g: 'a', aw: '#c8242a' }],
    [S, 1780.3, 1783.8, { n: 1, h: 4.4, w: '#8a9cb0', and: 1, zo: '#4a5c70', g: 'c' }],
    [S, 1772.3, 1776.3, { n: 2, h: 6.8, w: '#a2543a', m: 'lad', and: 1, zo: K.go, g: 'r', rj: '#26262a', u: 'V', aw: '#24489a' }],
    [S, 1769.3, 1772.3, { n: 1, h: 4.4, w: '#c0342e', and: 1, zo: '#8a1c1c', g: 'a', aw: '#c8242a' }],
    [S, 1764.8, 1768.3, { n: 3, h: 10, w: '#e8e8e4', conc: 1, and: 1, zo: K.gr, g: 'a', u: 'V' }],
    [S, 1756.8, 1764.6, { n: 3, h: 10, w: '#e8e8e4', conc: 1, and: 1, zo: '#17171b', g: 'ga', u: 'V.', vf: '#17171b' }],
    [S, 1749.3, 1752.8, { esp: 'decor', n: 1, h: 4.8, w: '#1f4a36' }],
    [S, 1741.8, 1745.3, { n: 3, h: 10, w: '#f0efea', and: 1, zo: K.gr, g: 'a', u: 'J', vf: '#26262a' }],
    [S, 1738.3, 1741.8, { n: 3, h: 10, w: '#f0efea', and: 1, zo: K.gr, g: 'a', u: 'J', vf: '#26262a', av: A('OFICINAS', '#26262a', '#ffffff') }],
    [S, 1728.3, 1734.8, { n: 3, h: 9.6, w: '#e7c648', and: 1, zo: '#c0342e', g: 'aa', u: 'VV', av: A('PANADERÍA', '#e7c648', '#c8242a') }],
    /* sur, de la calle 32 a la 33 */
    [S, 1700.7, 1709.2, { esp: 'franja', n: 5, h: 16, w: '#eef0f2' }],
    [S, 1693.7, 1697.7, { n: 2, h: 7, w: '#dcd2b8', and: 1, zo: '#a2543a', zm: 'lad', g: 'a', u: 'V' }],
    [S, 1691.2, 1693.7, { n: 1, h: 4.4, w: '#e2d3a8', and: 1, zo: '#a2543a', zm: 'lad', g: 'p', teja: 1 }],
    [S, 1680.2, 1684.7, { esp: 'mundoCer', n: 2, h: 7.4, w: '#f0efea' }],
    [S, 1676.7, 1678.7, { n: 2, h: 7, w: '#f0efea', and: 1, zo: K.gr, g: 'p', u: 'v', teja: 1 }],
    [S, 1666.7, 1676.7, { n: 2, h: 7, w: '#f0efea', and: 1, zo: '#c0342e', g: 'vPav', u: 'VVV', rj: '#26262a', aw: '#c0342e' }],
    [S, 1657.1, 1666.7, { n: 2, h: 7, w: '#f0efea', and: 1, zo: K.gr, g: 'vPv', u: 'VV', rj: '#26262a', teja: 1 }],
    [S, 1647.1, 1657.1, { n: 2, h: 7, w: '#dcd6c6', and: 1, zo: K.go, g: 'aP', u: 'VV', av: A('ENCHAPES', '#24489a', '#ffffff') }],
    [S, 1634.2, 1647.1, { esp: 'marmoles', n: 2, h: 7, w: '#8ac0e0' }],
  ],
  libres: [
    [N, 1957.9, 1961, { n: 3, h: 9.8, w: '#e8e4da', g: 'p', u: 'v', zo: K.gr }, 9.8, 9],
    [N, 1918.2, 1926, { n: 3, h: 10, w: '#a2543a', m: 'lad', w2: '#f0efea', and: 1, zo: '#c0342e', g: 'aa', u: 'BB', bal: 'rej', rj: '#26262a', mat: 1, av: A('MATERIALES ART', '#c8242a', '#ffffff') }, 9.4, 8],
    [N, 1908.8, 1918, { n: 4, h: 13, w: '#e2d3a8', and: 1, zo: '#c8242a', g: 'aaa', u: 'VBV', bal: 'rej', rj: '#3f8a4a', av: A('COMPRAVENTA LA 30', '#f0c82c', '#c8242a'), lado: -1 }, 9.4, 8],
    [N, 1777.5, 1806, { esp: 'bovedas', h: 4, w: '#e8dcb8' }, 15, 5], [N, 1777.5, 1806, { esp: 'bovedas', h: 4, w: '#e8dcb8' }, 27, 5], [N, 1746, 1760, { esp: 'bovedas', h: 4, w: '#e8dcb8' }, 21, 5],
    [N, 1763, 1775, { esp: 'capilla', h: 7.4, w: '#e6d8b0' }, 18, 16],
    [N, 1743.4, 1750.6, { esp: 'virgen', h: 3.2, w: '#e6d8b0' }, 9.2, .4],
    [N, 1728, 1743, { esp: 'iglesia', h: 10.4, w: '#dccba0' }, 9.4, 24],
    [N, 1655.6, 1663.3, { n: 2, h: 7, w: '#c0342e', w2: '#f0efea', and: 1, zo: '#24489a', g: 'ac', sh: '#3f8a4a', u: 'VV', av: A('APOSTAR', '#c8242a', '#ffffff') }, 10.2, 9],
    [N, 1647.2, 1655.4, { n: 2, h: 7, w: '#e7c648', and: 1, zo: '#a8842a', g: 'aa', u: 'VV', aw: '#f0c82c', av: A('SERVICIO ELÉCTRICO', '#24489a', '#ffffff') }, 10.2, 9],
    [N, 1630.4, 1636.9, { n: 2, h: 7, w: '#e2d3a8', and: 1, zo: '#4a8a5a', g: 'aP', u: 'VV', vf: '#4a8a5a', lado: -1 }, 10.2, 9],
    [N, 1667.8, 1671.6, { esp: 'muroGraf', h: 4, w: '#a2543a' }, 9.9, 6],
    [S, 1817, 1823.6, { n: 1, h: 4.6, w: '#f0efea', and: 1, zo: K.go, g: 'ca', av: A('TAPICERÍA', '#7a5438', '#ffffff') }, 9.3, 8],
    [S, 1791.9, 1795.8, { n: 1, h: 4.6, w: '#8a9cb0', and: 1, zo: '#4a5c70', g: 'a', aw: '#c8242a' }, 10.6, 8],
    [S, 1776.4, 1780.2, { n: 2, h: 6.8, w: '#a2543a', m: 'lad', and: 1, zo: K.go, g: 'r', rj: '#26262a', u: 'V', aw: '#24489a' }, 10.6, 8],
    [S, 1752.9, 1756.7, { esp: 'decor', h: 4.8, w: '#1f4a36' }, 10.6, 8], [S, 1745.4, 1749.2, { n: 1, h: 4.8, w: '#1f4a36', and: 1, g: 'g' }, 10.6, 8],
    [S, 1734.9, 1738.2, { n: 2, h: 7, w: '#e7c648', and: 1, zo: K.gr, g: 'P', u: 'V' }, 10.6, 8],
    [S, 1719.6, 1728.2, { n: 3, h: 9.6, w: '#e7c648', and: 1, zo: '#c0342e', g: 'aaa', u: 'VVV', lado: -1 }, 10.6, 8],
    [S, 1697.8, 1700.6, { n: 2, h: 7, w: '#f0efea', and: 1, zo: K.gr, g: 'p', u: 'v' }, 10.2, 8], [S, 1684.8, 1691.1, { n: 2, h: 7.4, w: '#f0efea', and: 1, zo: '#24489a', g: 'aP', u: 'VV', av: A('CORTINAS', '#24489a', '#ffffff') }, 10.2, 8],
    [S, 1937.8, 1944.9, { n: 2, h: 7.4, w: '#e8782a', w2: '#c0342e', and: 1, zo: '#8a1c1c', g: 'aa', u: 'VV', av: A('ORA', '#c8242a', '#ffffff', 'ALMACÉN') }, 9.7, 8],
    [S, 1915.2, 1923.9, { n: 2, h: 7.4, w: '#e2d3a8', and: 1, zo: '#c0342e', g: 'aP', u: 'VV', av: A('VARIEDADES', '#c0342e', '#ffffff') }, 9.5, 5],
  ],
  separa: [[1631, 1993, -1.6, 'tache']], letras: [[1986, -3.25, 'SOLO'], [1981.5, -3.25, 'BUS'], [1892, -3.25, 'SOLO'], [1887.5, -3.25, 'BUS'], [1799, -3.25, 'SOLO'], [1794.5, -3.25, 'BUS'], [1703, -3.25, 'SOLO'], [1698.5, -3.25, 'BUS']],
  rayas: [['c', 1631, 1993, -1.3, .1], ['t', 1631, 1993, 1.05, .1], ['c', 1631, 1993, 3.45, .1, 'a']], flechas: [[1918, -.1], [1918, 2.2], [1825, -.1], [1825, 2.2], [1729, -.1], [1729, 2.2], [1640, -.1], [1640, 2.2]],
  trafico: [[-.1, .42, .35], [2.25, .42, .3]], buses: [[1862, -3.3, { d: 'CUBA', r: 'T2' }]],
  motor: { motos: [2, 6], dens: () => 0 },
  puestos: [[S, 1985, '#e8782a', 6.4], [S, 1931, '#c8322a', 6.4], [N, 1752, '#e0508e', 7.2], [N, 1779, '#e8c83a', 7.2]],
  exhibe: [[S, 1988, 1.8, 'frutas'], [S, 1828, 2.4, 'sillas'], [S, 1790, 1, 'tablero', '#3f8a4a']],
  arboles: [[1974, N, 9, 'ficus', 5.9], [1946, N, 9, 'ficus', 5.9], [1888, N, 13, 'ficus', 5.9], [1870, N, 11, 'ficus', 5.9], [1836, N, 11, 'ficus', 5.9], [1800, N, 9, 'ficus', 12], [1788, N, 10, 'mango', 22], [1755, N, 10, 'mango', 14], [1722, N, 9, 'ficus', 13], [1665, N, 9, 'ficus', 5.9], [1960, S, 10, 'ficus', 5.9], [1935, S, 10, 'ficus', 5.9], [1889, S, 13, 'ficus', 5.9], [1868, S, 11, 'ficus', 5.9], [1846, S, 10, 'ficus', 5.9], [1783, S, 10, 'ficus', 5.9], [1757, S, 9, 'ficus', 5.9], [1732, S, 9, 'ficus', 5.9], [1688, S, 9, 'ficus', 5.9]],
  piezas: X => { const { c, s } = X; for (let q = s(1631), k = 0; q < s(1993) - 3; q += 3.6, k++) { if (X.CR.some(z => q < z + c.BOCA + 4.2 && q + 3.6 > z - c.BOCA - 4.2)) continue; const t = .25 + ((k * 37) % 11) * .004; X.tira(q, q + 3.56, -X.HW + .02, -1.78, [t, t, t * .97], X.zC - .006); }
    taches(X, 1631, 1993, 3.6); baranda(X, 1672, 1694, -5.5, 1.05); baranda(X, 1672, 1694, -8.6, 1.05); cementerio(X); },
});

/* ───────── carrera 8.ª, de la calle 33 a la 29 ───────── */
export const T8F = tramo({
  id: 'c78-8f', cra: 8, x0: 1609.6, x1: 1981.6, HW: 3.3, corr: [[1614, .6], [1700, .5], [1716, -.3], [1801, -.3], [1812, .3], [1888, .4], [1900, .9], [1970, .5], [1986, -.8]], semilla: 8700, esp: ESP, vario: 1, vecino: true, tono: .95, postes: 0, comercio: 1, anden: 4.6, lienzo: [2048, 2048], farola: -1,
  paramento: [[S, 1812, 1888, 6]],
  cruces: [[1614, 'Cl. 33', { cebra: 'z' }], [1708, 'Cl. 32', { cebra: 'z' }], [1801, 'Cl. 31', { cebra: 'z' }], [1893, 'Cl. 30', { cebra: 'z' }], [1986, 'Cl. 29', { cebra: 'z' }]],
  casas: [
    /* norte, de la calle 29 a la 30 */
    [N, 1974, 1979.5, { n: 2, h: 7.4, w: '#f0efea', zo: '#c8242a', g: 'aa', u: 'BB', bal: 'par', balc: '#e0b030', av: A('MEMOS', '#c8242a', '#f4e03a') }],
    [N, 1969, 1974, { n: 3, h: 10, w: '#a2543a', m: 'lad', zo: K.go, g: 'ar', rj: '#26262a', u: 'VV', av: A('PAPELERÍA', '#c8242a', '#ffffff') }],
    [N, 1963, 1968, { n: 3, h: 10, w: '#a2543a', m: 'lad', zo: K.go, g: 'aP', u: 'VV' }],
    [N, 1952.4, 1959.9, { n: 2, h: 7.4, w: '#ece4cc', zo: '#3f8a4a', g: 'aa', u: 'VV', av: A('CONTINENTAL', '#3f8a4a', '#ffffff') }],
    [N, 1948.4, 1952.4, { n: 2, h: 7.4, w: '#ece4cc', zo: '#3f8a4a', g: 'a', u: 'V' }],
    [N, 1928, 1933.4, { n: 2, h: 7.2, w: '#df7838', w2: '#a4a6a8', zo: K.go, g: 'c', u: 'V' }],
    [N, 1918.5, 1923, { n: 2, h: 7, w: '#df7838', zo: '#8a3a14', g: 'P', pc: '#26262a', u: 'V' }],
    [N, 1915, 1918.5, { n: 3, h: 9.8, w: '#a2543a', m: 'lad', zo: '#3f8a4a', g: 'a', u: 'v' }],
    [N, 1908.4, 1915, { n: 3, h: 9.8, w: '#b8aa94', m: 'pie', zo: K.go, g: 'aP', u: 'BB', bal: 'bal', balc: '#f4f3ee' }],
    [N, 1898.5, 1908.4, { n: 2, h: 7.6, w: '#f2f1ec', zo: '#a89c88', zm: 'pie', g: 'aaa', u: 'VVV', av: A('PANADERÍA PRIMAVERA', '#c8242a', '#f0c82c') }],
    /* norte, de la calle 30 a la 31 */
    [N, 1874.9, 1889.3, { n: 2, h: 7.4, w: '#f0efea', multi: [[0, .55, { n: 2, w: '#f0efea', zo: K.gr, g: 'aP', u: 'VV' }], [.55, 1, { n: 2, w: '#c0342e', zo: '#8a1c1c', g: 'aa', u: 'V', av: A('LICORES', '#17171b', '#f0c82c') }]] }],
    [N, 1862.5, 1874.4, { n: 3, h: 10.2, w: '#a2543a', m: 'lad', mg: 'pie', zo: '#a89c88', zm: 'pie', g: 'ggg', u: 'VBV', bal: 'par', balc: '#d8c8b0', av: A('MUEBLES SUÁREZ', '#17171b', '#ffffff') }],
    [N, 1855, 1862.5, { n: 3, h: 10, w: '#f0efea', zo: K.gr, g: 'aP', u: 'VV' }],
    [N, 1849, 1855, { n: 3, h: 10, w: '#d8ccb0', m: 'pie', zo: K.gr, g: 'rP', rj: '#26262a', u: 'BB', bal: 'rej' }],
    [N, 1844, 1849, { n: 3, h: 10, w: '#f0efea', zo: K.gr, g: 'aa', u: 'V' }],
    [N, 1836.4, 1844, { n: 2, h: 7.2, w: '#a2543a', m: 'lad', zo: K.go, g: 'aP', u: 'VV', av: A('TIENDA', '#e7c648', '#5a2414') }],
    [N, 1830.5, 1836.1, { n: 3, h: 9.8, w: '#26262a', zo: '#17171b', g: 'aa', u: 'JJ', vf: '#3a3c42', av: A('KIOSKO', '#c8242a', '#ffffff') }],
    [N, 1808.1, 1830.4, { n: 5, h: 15.8, w: '#5a5e62', w2: '#f0efea', zo: '#26262a', g: 'aagpaa', u: 'BVBVB', bal: 'par', balc: '#5a5e62', av: A('HOTEL', '#26262a', '#ffffff') }],
    /* norte, de la calle 31 a la 32 */
    [N, 1784.8, 1787.3, { n: 3, h: 9.8, w: '#f0efea', zo: '#e8782a', g: 'p', u: 'v' }],
    [N, 1774.3, 1781.3, { n: 2, h: 7, w: '#f0efea', zo: K.gr, g: 'cc', sh: '#9a9c9e', u: 'VV' }],
    [N, 1761.3, 1767.8, { n: 1, h: 4.4, w: '#d8c8a4', zo: K.go, g: 'av', rj: '#26262a', teja: 2, av: A('TIENDA', '#24489a', '#ffffff') }],
    [N, 1754.7, 1757.2, { n: 2, h: 7, w: '#8a7c70', zo: K.go, g: 'a', u: 'v' }],
    [N, 1743.2, 1746.8, { n: 1, h: 4.4, w: '#a2543a', m: 'lad', zo: K.go, g: 'P' }],
    [N, 1740.2, 1743.2, { n: 1, h: 4.6, w: '#f0efea', zo: '#24489a', g: 'a', av: A('CLÓSETS', '#24489a', '#ffffff') }],
    [N, 1733.2, 1736.2, { n: 2, h: 7, w: '#f0efea', fr: 1, tr: '#c0342e', zo: '#c0342e', g: 'a', u: 'V' }],
    [N, 1722.4, 1726.7, { n: 2, h: 7, w: '#f0efea', zo: K.gr, g: 'aP', u: 'V' }],
    [N, 1714.4, 1722.4, { n: 2, h: 7.4, w: '#e7c648', zo: '#24489a', g: 'aaa', u: 'VV', vf: '#24489a', av: A('VARIEDADES LA 32', '#24489a', '#f4e03a') }],
    /* norte, de la calle 32 a la 33 */
    [N, 1666.3, 1686.8, { esp: 'cajas', n: 4, h: 13.4, w: '#f0f0ec' }],
    [N, 1657, 1666.5, { n: 2, h: 7, w: '#e8dcb8', zo: K.gr, g: 'vPv', rj: '#26262a', u: 'VB', bal: 'par', balc: '#f0e8d0' }],
    [N, 1647.5, 1651.5, { n: 2, h: 7, w: '#e8dcb8', zo: K.gr, g: 'v', rj: '#26262a', u: 'B', bal: 'par', balc: '#f0e8d0' }],
    [N, 1640.9, 1644.4, { n: 1, h: 4.2, w: '#c0342e', zo: '#8a1c1c', g: 'a' }],
    [N, 1629.4, 1636.9, { n: 1, h: 4.4, w: '#a2543a', m: 'lad', multi: [[0, .5, { n: 1, w: '#a2543a', m: 'lad', zo: K.go, g: 'P', pc: '#7c292b' }], [.5, 1, { n: 1, w: '#e7c648', zo: '#c0342e', g: 'aa' }]] }],
    [N, 1622.9, 1626.4, { n: 1, h: 4.4, w: '#a2543a', m: 'lad', zo: K.go, g: 'v', rj: '#26262a' }],
    /* sur, de la calle 29 a la 30 (f0 es el oriente) */
    [S, 1971.5, 1979, { n: 3, h: 10, w: '#f0efea', zo: '#c8242a', g: 'aa', u: 'BB', bal: 'rej', rj: '#c8242a', av: A('COMIDAS', '#c8242a', '#f4e03a') }],
    [S, 1966, 1971.4, { n: 2, h: 7, w: '#dcd8cc', mg: 'lad', desc: 1, zo: K.go, g: 'av', rj: '#f0efea', u: 'VV', aw: '#c8242a' }],
    [S, 1957, 1966, { n: 2, h: 7, w: '#f0efea', zo: K.gr, g: 'vPv', pc: '#3a3c40', rj: '#26262a', u: 'VVV', teja: 1 }],
    [S, 1952.9, 1956.9, { esp: 'manos', n: 1, h: 4.4, w: '#c8c84a' }],
    [S, 1926.7, 1930.1, { n: 3, h: 9.8, w: '#7c292b', zo: '#4a1416', g: 'a', u: 'V' }],
    [S, 1918.5, 1926.7, { esp: 'santiago', n: 3, h: 9.8, w: '#e8c43a' }],
    [S, 1910.8, 1918.5, { esp: 'santiago0', n: 3, h: 9.8, w: '#e8c43a' }],
    [S, 1906.7, 1910.8, { n: 3, h: 9.8, w: '#f0efea', zo: '#c8242a', g: 'a', u: 'V', av: A('RESTAURANTE', '#c8242a', '#ffffff') }],
    [S, 1899.6, 1906.6, { n: 1, h: 5, w: '#f0efea', zo: '#e0782a', g: 'aa', aw: '#f0c82c', av: A('LA REBAJA', '#f0c82c', '#d8246a') }],
    /* sur, de la calle 31 a la 32 */
    [S, 1784.9, 1793.8, { n: 4, h: 13, w: '#d0963a', w2: '#a2543a', zo: '#3f8a4a', g: 'aaa', u: 'VBV', bal: 'par', balc: '#d8a85a', aw: '#3f8a4a', av: A('VIVA VERDE', '#3f8a4a', '#ffffff') }],
    [S, 1778.8, 1784.6, { esp: 'verde', n: 5, h: 15.6, w: '#4f7a66' }],
    [S, 1768.9, 1774.9, { n: 1, h: 4.4, w: '#e8dcb8', zo: K.gr, g: 'rP', rj: '#26262a' }],
    [S, 1760.9, 1768.8, { n: 3, h: 10, w: '#e8dcb8', fr: 1, tr: '#d0963a', zo: '#a8842a', g: 'aa', u: 'BV', bal: 'par', balc: '#d8a85a', av: A('CONFECCIONES', '#7a5438', '#ffffff') }],
    [S, 1754.3, 1760.9, { n: 2, h: 7, w: '#ecebe6', zo: K.gr, g: 'vpv', rj: '#26262a', u: 'VV', desc: 1, teja: 1 }],
    [S, 1747.3, 1753.9, { n: 2, h: 6.8, w: '#a2543a', m: 'lad', zo: K.go, g: 'cc', sh: '#24489a', graf: 1, u: 'v.v', sucio: 1 }],
    [S, 1741.4, 1747.3, { n: 2, h: 6.8, w: '#a2543a', m: 'lad', w2: '#a8a49a', zo: K.go, g: 'cc', sh: '#24489a', graf: 1, u: 'v.v', sucio: 1 }],
    [S, 1729.4, 1741.4, { n: 2, h: 6.8, w: '#a8a49a', zo: K.go, g: 'ccvc', sh: '#24489a', graf: .8, u: 'v.v.', sucio: 1 }],
    [S, 1723.4, 1729.4, { esp: 'azulGris', n: 6, h: 18, w: '#aab8c8' }],
    [S, 1717.3, 1723.4, { esp: 'azulGris2', n: 6, h: 18, w: '#aab8c8' }],
    /* sur, de la calle 32 a la 33 */
    [S, 1690.4, 1697.4, { esp: 'motos', n: 2, h: 7.2, w: '#f0efea' }],
    [S, 1682.9, 1689.4, { n: 1, h: 4.4, w: '#f0efea', zo: K.gr, g: 'P.', graf: .6 }],
    [S, 1675.4, 1682.9, { n: 1, h: 4.4, w: '#e8dcb8', zo: '#c8923a', g: 'vpv', rj: '#26262a', teja: 1 }],
    [S, 1670.9, 1674.9, { n: 3, h: 9.6, w: '#f0efea', zo: K.gr, g: 'P', u: 'v', rj: '#26262a' }],
    [S, 1652.5, 1660.5, { n: 2, h: 7, w: '#f0efea', zo: K.gr, g: 'PP', pc: '#17171b', u: 'BB', bal: 'par', balc: '#f0efea' }],
    [S, 1660.5, 1667.9, { n: 2, h: 7, w: '#f0efea', zo: K.gr, g: 'Pv', pc: '#17171b', u: 'VV' }],
    [S, 1645.4, 1652.5, { n: 1, h: 4.4, w: '#dcd6c6', zo: K.go, g: 'vP', rj: '#26262a', teja: 1 }],
    [S, 1638.5, 1645.4, { n: 2, h: 7, w: '#a4a6a8', zo: K.go, g: 'aP', u: 'VV' }],
    [S, 1630.5, 1637.5, { n: 1, h: 4.6, w: '#f0efea', zo: '#3f8a4a', g: 'ra', rj: '#17171b', av: A('FELICAN', '#f0efea', '#3f8a4a', 'VETERINARIA') }],
    [S, 1621.8, 1630.2, { n: 2, h: 7, w: '#a4a6a8', zo: K.go, g: 'aa', u: 'VV' }],
  ],
  libres: [
    [N, 1941.2, 1948.2, { n: 2, h: 7.2, w: '#26262a', w2: '#f0efea', zo: '#17171b', g: 'aP', u: 'VV', av: A('BARBERÍA', '#17171b', '#ffffff') }, 8, 8],
    [N, 1933.7, 1941, { esp: 'liz', n: 3, h: 9.8, w: '#f2f1ec' }, 7.9, 8],
    [N, 1787.6, 1796, { n: 3, h: 9.8, w: '#f0efea', w2: '#f0efea', fr: 1, tr: '#e8782a', zo: '#e8782a', g: 'aaP', u: 'BVB', bal: 'par', balc: '#e8782a' }, 7.2, 8],
    [N, 1757.4, 1761, { n: 2, h: 7, w: '#8a7c70', zo: K.go, g: 'a', u: 'V', av: A('BELLEZA', '#e0508e', '#ffffff') }, 7.3, 4],
    [N, 1747, 1754.5, { n: 2, h: 7, w: '#f0efea', zo: '#24489a', g: 'aa', u: 'VV', av: A('TECNO', '#24489a', '#ffffff', 'CELULARES') }, 7.4, 5],
    [N, 1736.4, 1740, { n: 1, h: 4.6, w: '#f0efea', zo: '#24489a', g: 'a' }, 7.4, 4],
    [N, 1726.9, 1733, { n: 2, h: 7, w: '#f0efea', fr: 1, tr: '#c0342e', zo: '#c0342e', g: 'aa', u: 'VV', av: A('FERRETERÍA', '#c0342e', '#ffffff') }, 7.6, 5],
    [N, 1651.7, 1656.9, { n: 2, h: 7, w: '#e8dcb8', zo: K.gr, g: 'vp', rj: '#26262a', u: 'BV', bal: 'par', balc: '#f0e8d0' }, 8.2, 7],
    [N, 1644.6, 1647.3, { n: 1, h: 4.2, w: '#dcd6c6', zo: K.go, g: 'p' }, 8.6, 7], [N, 1637.1, 1640.7, { n: 1, h: 4.4, w: '#e7c648', zo: '#c0342e', g: 'a' }, 9, 7],
    [S, 1930.4, 1935.4, { n: 3, h: 9.8, w: '#e8dcb8', fr: 1, tr: '#17171b', zo: '#e0b030', g: 'aa', u: 'VV', av: A('TIENDA', '#e0b030', '#17171b') }, 6.5, 8],
    [S, 1870, 1886.6, { esp: 'sanAndres', h: 9, w: '#f0efeb', lado: 1 }, 6.4, 10],
    [S, 1857.5, 1870, { esp: 'sanEntrada', h: 9, w: '#f0efeb' }, 6.4, 10],
    [S, 1824.4, 1857.5, { esp: 'sanAndres', h: 9, w: '#f0efeb' }, 6.4, 10],
    [S, 1807, 1824.2, { esp: 'sol', n: 5, h: 15.4, w: '#f2f2ef', lado: -1 }, 6.3, 12],
  ],
  separa: [[1618, 1982, -.05, 'cordon']], letras: [[1962, 1.7, 'SOLO'], [1966.5, 1.7, 'BUS'], [1868, 1.7, 'SOLO'], [1872.5, 1.7, 'BUS'], [1776, 1.7, 'SOLO'], [1780.5, 1.7, 'BUS'], [1682, 1.7, 'SOLO'], [1686.5, 1.7, 'BUS']],
  rayas: [['c', 1618, 1982, -.4, .1]], flechas: [[1970, -1.8], [1876, -1.8], [1784, -1.8], [1690, -1.8]],
  trafico: [[-1.85, .5, .35]], parqueados: [[1836, -4.6, 0, 1], [1843, -4.6, 0, 1], [1850, -4.6, 0, 1]], buses: [[1762, 1.7, { d: 'EL VIAJERO', r: 'T3' }]],
  motor: { motos: [3], dens: () => 0 },
  puestos: [[N, 1965, '#c8242a', 4.6], [S, 1906, '#e8c83a', 4.6]], exhibe: [[S, 1694, 1.6, 'cascos'], [N, 1867, 2.4, 'sillas']],
  arboles: [[1921, N, 11, 'ficus', 4.5], [1911, N, 11, 'ficus', 4.5], [1973, S, 9, 'ficus', 4.4], [1945, S, 5, 'mango', 9], [1940, S, 5, 'mango', 9.5], [1912, S, 11, 'ficus', 4.4], [1793, S, 9, 'ficus', 4.4], [1757, S, 9, 'ficus', 4.4], [1788, N, 8, 'ficus', 4.6], [1770, N, 8, 'ficus', 4.6], [1748, N, 8, 'ficus', 4.6], [1732, N, 8, 'ficus', 4.6], [1695, N, 10, 'mango', 8], [1700, N, 9, 'ficus', 9.5], [1690, N, 9, 'ficus', 10], [1655, N, 8, 'ficus', 4.6], [1650, S, 9, 'ficus', 4.6]],
  piezas: X => { const { c, s } = X, { BL } = c;
    /* la franja verde del andén norte, de la calle 33 a la 31 */
    for (const [a, b] of [[1714, 1796], [1650, 1702]]) for (let q = s(a); q < s(b); q += 2) { X.BT.quad(c.p3(q, 4, c.ZA + .015), c.p3(q + 2, 4, c.ZA + .015), c.p3(q + 2, 5.2, c.ZA + .015), c.p3(q, 5.2, c.ZA + .015), null, [.045, .1 + ((q * 7) % 3) * .008, .022]); }
    /* piso de concreto entre el andén y las casas retiradas, donde el mapa no trae lote */
    for (const [sd, a, b, o1] of [[1, 1617.8, 1658, 10.4], [1, 1737, 1762, 7.9], [-1, 1617.8, 1704, 8.9]]) for (let q = s(a); q < s(b); q += 2) for (let o = 7.8; o < o1; o += 1.3) { const e = Math.min(o1, o + 1.3), V = [c.p3(q, sd * o, c.ZA), c.p3(q + 2, sd * o, c.ZA), c.p3(q + 2, sd * e, c.ZA), c.p3(q, sd * e, c.ZA)]; X.BT.quad(V[0], V[1], V[2], V[3], null, [.5, .49, .46]); }
    /* sansevierias al pie de los árboles y las jardineras de ladrillo */
    for (const x of [1757, 1748, 1732]) { const sd = x === 1757 ? -1 : 1; for (let k = 0; k < 14; k++) { const p = c.pt(s(x) + Math.cos(k * 1.9) * .6, sd * 4.6 + Math.sin(k * 1.9) * .45), z = gt(p[0], p[1]) + c.ZA; tubo(BL, p[0], p[1], z, z + .6 + (k % 3) * .12, .05, .01, [.24, .42, .16], 4); } }
    { const F = X.frente(N, 1688, 1702, 8.2), z = gt(F.a[0], F.a[1]) + c.ZA; caja(BL, F, 0, F.l, -.35, 0, z - .5, z + .7, rgb('#a2543a')); caja(BL, F, .1, F.l - .1, -.3, -.05, z + .7, z + 1.1, [.12, .3, .08]); } },
});
