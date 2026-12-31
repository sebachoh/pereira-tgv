/* Fachadas de la calle 17 de Pereira, del Terminal al Centro (calle17.js), dibujadas sobre lo que se ve en Street View (marzo de 2026).
   Cada pintor recibe el pincel (metros, desde la izquierda del muro visto desde la calle), el ancho y el alto. Costado occidental: de sur a norte;
   costado oriental: de norte a sur. Los rótulos que en las fotos no se dejaban leer llevan un nombre corriente del oficio. */
import { K, abierto, casa } from './calle.js';

const LUZ = 'rgba(255,226,176,.6)', FRIA = 'rgba(236,242,255,.8)';
/* fondo del muro con su mugre: motas, chorreones bajo la cornisa y pie oscuro */
function fondo(d, w, h, c, s) { d.f(0, -1.2, w, h + 1.2, c); d.n(0, 0, w, h, 2.5, ['rgba(60,54,46,.08)', 'rgba(255,255,255,.1)'], .08, .45); for (let k = 0, m = Math.round(w * (s === undefined ? .6 : s)); k < m; k++) { const x = d.R() * w, l = .5 + d.R() * 2; d.g(x, h - l, .08 + d.R() * .25, l, 'rgba(40,36,30,.24)', 'rgba(40,36,30,0)'); } }
const pie = (d, w) => d.g(0, -1.2, w, 1.7, 'rgba(46,38,30,0)', 'rgba(46,38,30,.4)');
const vid = (d, x, y, w, h, m, o) => d.gl(x, y, w, h, Object.assign({ c0: '#7d909a', c1: '#232c32', m, fr: '#d9d9d4', lit: d.R() < .45 ? LUZ : null }, o));
const local = (d, x, w, hg) => abierto(d, { va: 1 }, x, w, hg || 3);
/* fila de locales abiertos a la calle, con su pilastra entre uno y otro */
function locales(d, x, w, n, hg, col) { const m = w / n; for (let k = 0; k < n; k++) { local(d, x + m * k + .12, m - .24, hg); if (col) d.f(x + m * k - .1, 0, .2, hg, col); } }
const aviso = (d, x, y, w, h, bg, fg, t, sub, o) => { d.f(x - .04, y - .05, w + .08, h + .1, 'rgba(0,0,0,.35)'); d.f(x, y, w, h, bg); d.lit(x, y, w, h, 'rgba(255,255,255,.22)'); if (sub) { d.t(t, x + w / 2, y + h * .64, h * .38, fg, Object.assign({ mw: w * .92, wt: '900', lit: fg }, o)); d.t(sub, x + w / 2, y + h * .24, h * .18, fg, { mw: w * .9 }); } else d.t(t, x + w / 2, y + h * .5, h * .52, fg, Object.assign({ mw: w * .92, wt: '900', lit: fg }, o)); };
const maniqui = (d, x, c) => { d.f(x - .09, .15, .08, .7, '#2c2c30'); d.f(x + .02, .15, .08, .7, '#2c2c30'); d.poly([[x - .2, .8], [x + .2, .8], [x + .16, 1.45], [x - .16, 1.45]], c); d.el(x, 1.6, .09, .12, '#d8c4ae'); };
/* balcón corrido de reja: losa, pasamanos y barrotes pintados (el volumen lo pone calle17.js) */
const reja = (d, x, y, w, c) => { d.f(x, y - .16, w, .18, 'rgba(0,0,0,.3)'); d.bars(x, y, w, .95, c || '#22242a', .13); };

/* ───────── del Terminal a la glorieta ───────── */
/* concesionario Renault: pilares y paneles blancos, faja gris carbón, persiana de lamas y vidriera de piso a techo */
function pRenault(d, w, h) {
  fondo(d, w, h, '#e9eaea', .15); const yb = h - 1.75; d.g(0, yb, w, 1.75, '#33363a', '#24262a'); d.f(0, yb - .1, w, .1, '#f4f4f2'); d.f(0, h - .12, w, .12, '#55585c');
  const n = Math.max(1, Math.round(w / 4.6)), m = w / n;
  for (let k = 0; k < n; k++) { const x = m * k + .28, a = m - .56; for (let y = yb - 1.35; y < yb - .15; y += .15) { d.f(x, y, a, .1, '#a9adb1'); d.f(x, y, a, .02, 'rgba(0,0,0,.35)'); }
    d.gl(x, .15, a, yb - 1.65, { c0: '#93a8b2', c1: '#2c3940', m: a / 2, tr: [2.5], fr: '#3a3d41', lit: FRIA }); const c = ['#c8c9cb', '#b0282a', '#2a4a86', '#e8e8e6', '#3a3c40'][(k * 3 + (w | 0)) % 5];
    if (a > 2.8) { const q = x + a / 2 - 1.5; d.f(q, .42, 3, .5, c); d.poly([[q + .5, .9], [q + .95, 1.4], [q + 2.1, 1.4], [q + 2.65, .9]], c); d.poly([[q + .72, .93], [q + 1.02, 1.32], [q + 2.02, 1.32], [q + 2.38, .93]], '#1a2228'); for (const u of [.6, 2.4]) { d.el(q + u, .42, .3, .3, '#141416'); d.el(q + u, .42, .16, .16, '#8d9094'); } } }
  for (let k = 0; k <= n; k++) d.f(m * k - .2, 0, .4, yb, '#f3f3f1');
  if (w > 9) { const x = w * .5, y = h - .88; d.poly([[x - 3.2, y], [x - 2.75, y + .62], [x - 2.3, y], [x - 2.75, y - .62]], '#f2f2f0'); d.poly([[x - 2.97, y], [x - 2.75, y + .32], [x - 2.53, y], [x - 2.75, y - .32]], '#2a2c30'); d.t('RENAULT', x + .5, y, .62, '#f4f4f2', { mw: 4.6, wt: '900', lit: '#ffffff' }); }
  if (w > 14) { const x = w * .78; d.f(x, 0, 3.4, h - .2, '#f0c400'); d.f(x + .45, 0, 2.5, 3.5, '#1c2226'); d.gl(x + .5, 0, 2.4, 3.4, { c0: '#8aa0aa', c1: '#28343a', m: 1.2, fr: '#e8e8e4', lit: FRIA }); d.lit(x, 3.5, 3.4, h - 4, 'rgba(255,210,40,.35)'); }
  pie(d, w);
}
/* Armetales: marco y faja rojos, muro pizarra y el panel gris de la «A» */
function pArmetales(d, w, h) {
  fondo(d, w, h, '#454c55', .3); d.f(0, h - 1.7, w, 1.7, '#c2262b'); d.f(0, h - 1.72, w, .06, 'rgba(0,0,0,.4)'); d.f(0, 0, .75, h, '#c2262b'); d.f(w - .55, 0, .55, h, '#c2262b');
  d.t('armetales', w * .36, h - .82, .92, '#ffffff', { wt: '900', mw: w * .42, lit: '#fff' }); d.t('hierros · aceros · láminas', w * .74, h - .85, .3, '#ffe6e2', { mw: w * .34 });
  const g = w * .66; d.f(g, 1.2, w * .26, h - 3.3, '#a9adb0'); d.poly([[g, 1.2], [g + w * .26, h - 2.1], [g + w * .26, h - 2.35], [g + .3, 1.2]], '#7a7f83'); d.t('A', g + w * .09, (h - 1) * .52, 2.1, '#c2262b', { wt: '900' });
  for (let k = 0; k < 3; k++) { const x = 1.4 + k * w * .19; vid(d, x, 3.7, w * .15, h - 6.4, w * .05, { fr: '#22262a' }); }
  d.f(1.2, 0, w * .2, 3, '#22262a'); d.sh(1.3, 0, w * .2 - .2, 2.9, '#8a8e92'); d.gl(w * .27, .5, w * .32, 2.4, { c0: '#8ba0aa', c1: '#28333a', m: 1.4, fr: '#22262a', lit: FRIA }); d.f(w * .6, 0, 1, 2.3, '#1c2024'); pie(d, w);
}
/* Kia / Armotor: faja negra, pilares blancos y vidriera */
function pKia(d, w, h) {
  fondo(d, w, h, '#eeeeec', .15); d.g(0, h - 2.1, w, 2.1, '#1b1c1f', '#0f1012'); d.f(0, h - 2.2, w, .1, '#b9bcc0'); d.t('KIA', w * .2, h - 1.05, 1.05, '#ffffff', { wt: '900', mw: 3.6, lit: '#fff' }); d.t('Armotor', w * .58, h - 1.05, .72, '#f0f0ee', { mw: w * .34, lit: '#e8f0ff' });
  const n = Math.max(3, Math.round(w / 4.4)), m = w / n, t = h - 2.2; for (let k = 0; k < n; k++) { const x = m * k + .3, a = m - .6; d.gl(x, .1, a, t - .25, { c0: '#9fb4be', c1: '#2a353b', m: a / 2, tr: [2.7], fr: '#c9ccce', lit: FRIA });
    const c = ['#b8272c', '#e6e6e4', '#26282c', '#2d5aa0'][k % 4], q = x + a / 2 - 1.5; d.f(q, .42, 3, .55, c); d.poly([[q + .4, .95], [q + .85, 1.5], [q + 2.3, 1.5], [q + 2.75, .95]], c); d.poly([[q + .66, .97], [q + .95, 1.4], [q + 2.2, 1.4], [q + 2.5, .97]], '#182026'); for (const u of [.6, 2.4]) { d.el(q + u, .42, .31, .31, '#121214'); d.el(q + u, .42, .17, .17, '#a0a4a8'); } }
  d.f(w * .4, 3, w * .2, .75, '#141518'); d.t('KIA', w * .5, 3.38, .45, '#fff', { wt: '900', lit: '#fff' }); for (let k = 0; k <= n; k++) d.f(m * k - .27, 0, .54, t, '#f6f6f4'); pie(d, w);
}
/* almacén de motos: cajón ciego de lámina arriba, volado, y dos pisos de vidrio con columnas de concreto */
function pMotos(d, w, h) {
  const y0 = 5.2; d.f(0, -1.2, w, h + 1.2, '#dfe2e3'); for (let x = 0; x < w; x += .22) d.f(x, y0, .05, h - y0, 'rgba(60,70,76,.2)'); d.n(0, y0, w, h - y0, 1.6, ['rgba(90,84,74,.12)'], .2, .9); for (let k = 0; k < 9; k++) d.g(d.R() * w, y0, .25, h - y0, 'rgba(70,64,56,.18)', 'rgba(70,64,56,0)'); d.f(0, y0 - .25, w, .3, '#5a5f63'); d.f(0, h - .25, w, .25, '#b9bec0');
  d.g(0, 0, w, y0 - .25, '#3a4146', '#20262a'); const n = 5, m = w / n; for (let k = 0; k < n; k++) { const x = m * k + .3, a = m - .55; d.gl(x, 2.75, a, 2.05, { c0: '#8ba1ab', c1: '#38464d', m: a / 2, fr: '#22262a', lit: FRIA }); if (k === 2) { d.g(x, 0, a, 2.6, '#0d0e10', '#2a2c2e'); d.lit(x, 0, a, 2.6, 'rgba(255,240,214,.4)'); } else { d.gl(x, .1, a, 2.5, { c0: '#90a5ae', c1: '#2a353a', m: a / 2, fr: '#22262a', lit: FRIA }); const c = ['#f2c500', '#17181a', '', '#1f56b0', '#f2c500'][k]; d.f(x + .3, 1.1, a * .55, 1.35, c); d.t(['PROMO', 'MOTOS', '', 'CRÉDITO', '0 %'][k], x + .3 + a * .275, 1.8, .34, k === 1 || k === 3 ? '#fff' : '#17181a', { mw: a * .5, wt: '900' }); } }
  for (let k = 0; k <= n; k++) d.f(m * k - .22, 0, .44, y0 - .25, '#a5a49e'); d.f(0, 2.55, w, .22, '#8d8c87'); pie(d, w);
}
/* casa verde menta de la carrera 17 Bis: piso alto volado, faja de lámina, planta baja abierta con columnas */
function pMenta(d, w, h) {
  fondo(d, w, h, '#a9d8c0'); const q = w * .56; d.f(0, 3.1, w, .5, '#8d9496'); for (let x = 0; x < w; x += .2) d.f(x, 3.1, .05, .5, 'rgba(0,0,0,.25)'); d.f(.6, 3.72, q * .55, .85, '#23262a'); d.t('GRANERO Y FRUTAS', .6 + q * .275, 4.14, .36, '#f4e9c0', { mw: q * .5, lit: '#ffe9a8' });
  for (const [x, a] of [[.8, 1.6], [3.2, 1.6], [w * .6, 1.5], [w * .8, 1.5]]) { d.f(x - .08, 4.72 - .08, a + .16, h - 5.15, '#e8ece4'); vid(d, x, 4.75, a, h - 5.35, a / 2, { fr: '#eef0ea' }); } d.f(3.1, 4.65, 1.8, h - 5.2, '#c0262c'); d.t('SE ARRIENDA', 4, h * .82, .22, '#fff', { mw: 1.6 });
  d.g(0, 0, q, 3.1, '#1e2220', '#3a3f3a'); for (let k = 0; k < 4; k++) { const x = .4 + k * (q - .8) / 4; d.f(x, .1, (q - 1.4) / 4, .55, '#7a5a38'); for (let i = 0; i < 9; i++) d.el(x + .15 + (i % 5) * .26, .72 + ((i / 5) | 0) * .15, .13, .12, ['#e88a24', '#f0a52c', '#c8322a', '#7fae3a', '#e8c43a'][(k + (i > 5 ? 1 : 0)) % 5]); d.f(x, 1.6, (q - 1.4) / 4, .5, ['#e2d6b8', '#c9a86a'][k % 2]); } d.lit(0, 0, q, 3, LUZ); for (const x of [0, q * .48, q - .3]) d.f(x, 0, .32, 3.1, '#8fc4a8');
  d.f(q, 0, w - q, .7, '#9a4a34'); for (let y = .08; y < .7; y += .08) d.f(q, y, w - q, .015, 'rgba(240,220,200,.4)'); d.graf(q + .2, .75, w - q - .5, 2, 4); d.scr(q, .7, w - q, 2.1, 5); pie(d, w);
}
/* local ocre de un piso con fajón y aviso negro, y el altillo de madera retirado */
function pOcre(d, w, h) {
  fondo(d, w, h, '#c89a54'); d.f(0, 3, w, h - 3, '#b98a48'); d.f(0, 3, w, .08, 'rgba(0,0,0,.35)'); aviso(d, w * .16, 3.2, w * .6, .78, '#17181a', '#f0c23a', 'EL RODAMIENTO', 'Repuestos y lubricantes'); if (h > 4.9) { d.f(0, h - .7, w, .7, '#6a4526'); for (let x = 0; x < w; x += .22) d.f(x, h - .7, .02, .7, 'rgba(0,0,0,.4)'); }
  d.f(0, -1.2, w, 1.9, '#9a4a34'); for (let y = -1; y < .7; y += .08) d.f(0, y, w, .015, 'rgba(240,220,200,.35)'); const m = w / 4; for (let k = 0; k < 3; k++) { d.f(m * k + .3, .72, m - .5, 2.1, '#22262a'); d.gl(m * k + .36, .78, m - .62, 1.95, { c0: '#8f9c9c', c1: '#2c3234', m: 9, fr: '#e8e4da', lit: LUZ }); for (let i = 0; i < 6; i++) d.f(m * k + .5 + (i % 3) * .6, .9 + ((i / 3) | 0) * .75, .42, .45, ['#c8322a', '#e8c63a', '#2f5fa8', '#26282c'][(k + i) % 4]); } local(d, m * 3 + .15, m - .35, 3); pie(d, w);
}
/* el muro pintado de los números 947 y 949: letras y manchas, en blanco, negro y lila; dibujo propio */
function pMuro17(d, w, h) {
  fondo(d, w, h, '#d9d6de', .3); const C = ['#17171b', '#b79ad8', '#f2f0f4', '#7a5fb0', '#17171b', '#d8c8ec']; for (let k = 0; k < 7; k++) { const x = w * (k + .1) / 7, a = w / 7 * .95; d.poly([[x, .1], [x + a * .8, 0], [x + a, h * .82], [x + a * .15, h * .9]], C[k % 6]); d.poly([[x + a * .28, .5], [x + a * .62, .45], [x + a * .72, h * .6], [x + a * .36, h * .66]], C[(k + 2) % 6]); d.el(x + a * .5, h * .5, a * .13, h * .1, C[(k + 3) % 6]); }
  d.scr(.3, .1, w - .6, h * .6, 6, 'rgba(23,23,27,.8)'); d.f(w * .68, h - 1.5, w * .28, 1.3, '#f0c228'); d.t('PARQUEADERO', w * .82, h - .68, .34, '#17171a', { mw: w * .25, wt: '900' }); d.t('24 HORAS', w * .82, h - 1.18, .24, '#c0262c', { mw: w * .2 }); pie(d, w);
}
/* entrada del lavadero de carros: boca honda y oscura bajo la cubierta */
function pLavadero(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#5a5d5c'); d.g(.3, 0, w - .6, h - 1.1, '#101213', '#3b403f'); d.f(0, h - 1.1, w, .75, '#1f5fb0'); d.t('LAVADERO · PARQUEADERO', w / 2, h - .74, .4, '#fff', { mw: w * .9, wt: '900', lit: '#dce8ff' }); for (let k = 0; k < 2; k++) { const x = 1 + k * w * .45, c = k ? '#a8322a' : '#c9ccd0'; if (x + 2 > w) break; d.f(x, .4, 1.8, .7, c); d.poly([[x + .15, 1.1], [x + .4, 1.6], [x + 1.4, 1.6], [x + 1.65, 1.1]], '#26303a'); d.f(x + .1, .7, .3, .16, '#f4f0d8'); d.f(x + 1.4, .7, .3, .16, '#f4f0d8'); d.f(x + .12, .1, .3, .35, '#111'); d.f(x + 1.38, .1, .3, .35, '#111'); } d.lit(.3, 1, w - .6, h - 2.4, 'rgba(220,235,255,.35)'); pie(d, w); }
/* contenedor blanco de comidas, con sus tableros de menú */
function pContenedor(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#f0f0ec'); for (let x = 0; x < w; x += .24) d.f(x, .1, .06, h - .2, 'rgba(0,0,0,.09)'); d.f(.4, 1, w - .8, 1.25, '#22242a'); d.lit(.4, 1, w - .8, 1.25, LUZ); for (let k = 0; k < 4; k++) d.f(.6 + k * (w - 1.2) / 4, 1.12, (w - 1.6) / 4, .9, ['#c8322a', '#e8b83a', '#3a2a20', '#d8642a'][k]); d.f(.3, .92, w - .6, .08, '#a8a8a2'); d.t('COMIDAS RÁPIDAS', w / 2, h - .32, .3, '#c0262c', { mw: w * .8, wt: '900', lit: '#ffb0a0' }); pie(d, w); }

/* tienda roja del costado occidental: muro rojo con su franja blanca, vitrina y base de ladrillo */
function pRoja(d, w, h) {
  fondo(d, w, h, '#c4232a', .3); d.f(0, h - 1.05, w, .16, '#fff'); d.f(0, 3.35, w, .12, '#fff'); aviso(d, w * .12, h - 2.55, Math.min(8, w * .6), 1.2, '#c4232a', '#ffffff', 'AUTOCENTRO', 'LLANTAS · ACEITES · BATERÍAS'); const b = w * .8; d.f(b, h - 2.6, w * .14, 1.3, '#f0f0ee'); d.t('24', b + w * .07, h - 1.95, .7, '#c4232a', { mw: w * .12, wt: '900' });
  d.f(0, -1.2, w, 1.85, '#9a4a34'); for (let y = -1.1; y < .62; y += .08) d.f(0, y, w, .015, 'rgba(240,220,200,.35)'); const n = Math.max(2, Math.round(w / 3.6)), m = w / n; for (let k = 0; k < n; k++) { if (k % 3 === 1) { local(d, m * k + .2, m - .4, 3.3); continue; } d.gl(m * k + .2, .66, m - .4, 2.55, { c0: '#a4b6bc', c1: '#36444a', m: (m - .4) / 2, fr: '#f4f4f2', lit: FRIA }); d.f(m * k + .4, 1, m * .32, 1.7, k % 2 ? '#2f8f4a' : '#1f56b0'); d.t(k % 2 ? 'ACEITE' : 'LLANTAS', m * k + .4 + m * .16, 1.9, .24, '#fff', { mw: m * .28 }); } pie(d, w);
}
/* taller gris y naranja que le sigue */
function pNaranja(d, w, h) { fondo(d, w, h, '#a8abab'); d.f(0, h - 1.7, w, 1.7, '#e0712a'); d.t('FRENOS Y SUSPENSIÓN', w / 2, h - .85, .6, '#fff', { mw: w * .86, wt: '900', lit: '#fff' }); for (const [a, b] of [[.05, .42], [.56, .4]]) { d.g(w * a, 0, w * b, 3.4, '#17191a', '#3a3e3e'); d.f(w * a, 3.4, w * b, .35, '#7d8184'); d.lit(w * a, 0, w * b, 3.4, 'rgba(230,240,255,.5)'); const x = w * a + .4; for (let k = 0; k < 4; k++) d.el(x + .3, .35 + k * .28, .32, .16, '#0c0c0e'); d.f(x + 1, 1.5, 2, .16, '#c8322a'); d.f(x + 1.1, 1.66, 1.8, .55, '#d8dadc'); } vid(d, w * .1, 4.4, w * .3, 1.2, 1); vid(d, w * .6, 4.4, w * .3, 1.2, 1); pie(d, w); }
/* fonda de teja: cerca de guadua en diagonal sobre base roja, postes verdes y penumbra adentro */
function pFonda(d, w, h) {
  d.g(0, -1.2, w, h + 1.2, '#241d16', '#4c3d2c'); for (let k = 0; k < w / 1.7; k++) { const x = .8 + k * 1.7; d.f(x, .8, .9, .06, '#a87a48'); d.f(x + .38, .2, .1, .6, '#7a5230'); d.el(x + .45, 2.55, .22, .16, '#ffd98a'); d.f(x + .43, 2.7, .03, h - 2.7, '#111'); } d.lit(0, 1.1, w, h - 1.2, 'rgba(255,200,120,.55)');
  d.f(0, -1.2, w, 1.65, '#a8412e'); for (let x = 0; x < w; x += .33) d.f(x, -1.2, .02, 1.65, 'rgba(0,0,0,.25)'); d.f(0, .1, w, .02, 'rgba(0,0,0,.25)');
  for (let x = -1; x < w; x += .3) { d.poly([[x, .45], [x + .09, .45], [x + .79, 1.35], [x + .7, 1.35]], '#c9a05c'); d.poly([[x + .7, .45], [x + .79, .45], [x + .09, 1.35], [x, 1.35]], '#b18848'); } d.f(0, 1.32, w, .12, '#d8b06c'); d.f(0, .42, w, .1, '#8a6434');
  const n = Math.max(2, Math.round(w / 3.4)); for (let k = 0; k <= n; k++) d.f(Math.min(w - .2, w * k / n - (k ? .1 : 0)), -.2, .22, h + .2, '#1f7a3a'); d.f(0, h - .35, w, .35, '#2f9a44'); if (w > 7) aviso(d, w * .22, h - 1.15, w * .5, .75, '#17181a', '#f0d28a', 'FONDA LA 17', '', { ff: 'Georgia, serif' }); pie(d, w);
}
/* muro largo y blanco con zócalo de piedra y su puerta oscura; detrás asoma la casa gris */
function pMuroBlanco(d, w, h) { fondo(d, w, h, '#ecebe6'); d.f(0, -1.2, w, 2.1, '#a39a8c'); for (let y = -1.1; y < .9; y += .24) { let x = -d.R() * .3; while (x < w) { const a = .3 + d.R() * .5; d.f(x, y, a - .03, .21, ['#b2a898', '#948a7c', '#a89e90', '#c0b6a6'][(d.R() * 4) | 0]); x += a; } } d.f(w * .72, 0, 1.15, 2.35, '#22242a'); d.f(w * .72 + .9, 1.1, .08, .14, '#c9b46a'); d.f(0, h - .15, w, .15, '#d2d0c8'); d.scr(w * .1, .9, w * .35, 1, 3, 'rgba(60,60,66,.5)'); pie(d, w); }
/* edificio gris oscuro de ventanas corridas */
function pCintas(d, w, h) { fondo(d, w, h, '#565b60', .2); const n = Math.max(2, Math.round(h / 3)), u = h / n; for (let f = 0; f < n; f++) d.gl(.4, f * u + 1, w - .8, u - 1.7, { c0: '#93a7b0', c1: '#2e3a40', m: 1.3, fr: '#22262a', lit: d.R() < .6 ? LUZ : null }); d.f(0, h - .25, w, .25, '#3c4044'); }

/* ───────── del Centro: carreras 10 a 7 ───────── */
/* El Gran Tesoro: frontón blanco de curva y contracurva con su medallón dorado, sobre el bazar abierto */
function pTesoro(d, w, h) {
  d.f(0, -1.2, w, h + 1.2, '#f2f0ea'); d.n(0, 3, w, h - 3, 2, ['rgba(120,110,90,.1)'], .1, .5); const y = 3.7, c = w / 2; d.f(0, y - .1, w, .22, '#d8b04a'); d.f(0, h - .3, w, .3, '#d8d4c8');
  for (const s of [-1, 1]) { d.poly([[c, h - .5], [c + s * w * .1, h - .6], [c + s * w * .2, h - 1.1], [c + s * w * .3, h - 1.25], [c + s * w * .42, h - 1.7], [c + s * w * .42, h - 1.82], [c + s * w * .29, h - 1.38], [c + s * w * .2, h - 1.24], [c + s * w * .1, h - .75], [c, h - .64]], '#d8b04a'); d.el(c + s * w * .42, h - 1.9, .2, .2, '#d8b04a'); }
  d.t('EL GRAN TESORO', c, y + 1.15, .72, '#8a5a14', { ff: 'Georgia, serif', wt: '900', mw: w * .78, lit: '#ffdf90' }); d.el(c, h - 1.45, .52, .5, '#d8a930'); d.el(c, h - 1.45, .36, .34, '#f4dc88'); d.f(c - .2, h - 1.62, .4, .22, '#8a5a14'); d.f(c - .2, h - 1.42, .4, .07, '#8a5a14');
  locales(d, .1, w - .2, Math.max(2, Math.round(w / 3.6)), 3.55, '#e8e4d8'); for (let k = 0; k < 14; k++) { const x = .4 + d.R() * (w - .8); d.f(x, 2.6, .02, .7, '#333'); d.el(x, 2.55, .2, .24, ['#e8402c', '#f0c23a', '#3aa0d8', '#e85a9a', '#4ab85a'][k % 5]); } pie(d, w);
}
/* casa republicana amarilla: dos pisos, ventanas pareadas de arco con marco blanco, balcones y cornisa */
function pRepublicana(d, w, h) {
  fondo(d, w, h, '#e7a93e', .5); const y = 4.2, bl = '#f6f1e2'; d.f(0, h - .85, w, .5, bl); d.f(0, h - .35, w, .35, '#e8dfc6'); for (let x = .2; x < w; x += .5) d.f(x, h - 1.05, .22, .2, bl); d.f(0, y - .2, w, .32, bl); d.f(0, y - .26, w, .06, 'rgba(0,0,0,.3)');
  const n = Math.max(3, Math.round(w / 3.7)), m = w / n, hv = Math.min(3.1, h - y - 1.7); for (let k = 0; k < n; k++) { const c = m * (k + .5); for (const s of [-.62, .62]) { const x = c + s; d.f(x - .56, y + .45, 1.12, hv - .3, bl); d.el(x, y + .15 + hv, .56, .56, bl); d.f(x - .4, y + .5, .8, hv - .4, '#33291f'); d.el(x, y + .1 + hv, .4, .4, '#33291f'); vid(d, x - .36, y + .55, .72, hv - .6, .36, { fr: bl, c0: '#8a9a9a' }); d.f(x - .4, y + hv - .05, .8, .06, bl); }
    d.f(c - 1.45, y + .12, 2.9, .14, bl); for (let q = c - 1.35; q < c + 1.36; q += .2) { d.f(q - .05, y + .24, .1, .65, bl); d.el(q, y + .5, .08, .12, bl); } d.f(c - 1.45, y + .88, 2.9, .12, bl); d.f(m * k - .16, y, .32, h - y - 1, 'rgba(255,255,255,.55)'); }
  locales(d, .2, w - .4, n, 3.3, '#c98a2c'); aviso(d, w * .03, 3.05, w * .3, .82, '#5d6066', '#f2f2f0', 'EXtreme', ''); d.t('X', w * .062, 3.46, .6, '#d8262c', { wt: '900' }); aviso(d, w * .37, 3.05, w * .28, .8, '#17181a', '#f0f0ee', 'CALZADO 17', ''); aviso(d, w * .69, 3.05, w * .27, .8, '#e8e4da', '#8a2a2c', 'VARIEDADES', ''); pie(d, w);
}
/* La Roca: aviso negro de letra aguamarina */
function pRoca(d, w, h) {
  fondo(d, w, h, '#d3d5d6', .5); d.f(0, 3.2, w, 1.25, '#17191b'); d.poly([[w * .14, 3.45], [w * .2, 4.25], [w * .235, 3.8], [w * .27, 4.1], [w * .31, 3.45]], '#4fd0c0'); d.t('LA ROCA', w * .6, 3.84, .74, '#5fe0d0', { wt: '900', mw: w * .5, lit: '#7ff0e0' }); const n = Math.max(1, Math.round((h - 4.6) / 3)), u = (h - 4.6) / n; for (let f = 0; f < n; f++) for (let k = 0; k < 3; k++) { const x = w * (.05 + k * .32), y = 4.75 + f * u; vid(d, x, y + .5, w * .26, u - 1.1, w * .13, { fr: '#f0f0ee' }); d.f(x - .1, y + .4, w * .26 + .2, .1, '#f0f0ee'); }
  locales(d, .15, w - .3, 3, 3.1, '#b9bcbe'); pie(d, w);
}
/* paño gris con el cajón rojo naranja y la fila de vitrinas angostas */
function pCajonRojo(d, w, h) { fondo(d, w, h, '#a9acad', .4); for (let y = 4; y < h; y += .9) d.f(0, y, w, .025, 'rgba(0,0,0,.2)'); d.f(w * .12, 3.6, w * .76, 1.7, '#e2461f'); d.poly([[w * .2, 4], [w * .27, 5], [w * .34, 4]], '#fff'); d.t('SPORT', w * .6, 4.45, .8, '#fff', { wt: '900', it: 1, mw: w * .42, lit: '#fff' }); const n = Math.max(3, Math.round(w / 1.9)), m = w / n; for (let k = 0; k < n; k++) { d.gl(m * k + .15, .15, m - .3, 2.9, { c0: '#8fa2aa', c1: '#2a3338', m: 9, fr: '#26282c', lit: FRIA }); maniqui(d, m * (k + .5), ['#c83a4a', '#2f5fb0', '#1c1c20', '#e8e4da', '#e0b030'][k % 5]); } pie(d, w); }
/* óptica y joyería de frente negro con la «Z» en óvalo dorado */
function pZeta(d, w, h) { fondo(d, w, h, '#1a1b1e', .2); d.f(0, 0, w, 3.3, '#101113'); d.el(w * .5, h - 1.35, 1.35, .85, '#d8a930'); d.el(w * .5, h - 1.35, 1.15, .68, '#17181a'); d.t('Z', w * .5, h - 1.33, .95, '#f0c650', { ff: 'Georgia, serif', wt: '900', lit: '#ffdf80' }); d.f(0, 3.3, w, .08, '#d8a930'); const m = (w - .4) / 3; for (let k = 0; k < 3; k++) { const x = .2 + m * k; d.gl(x + .1, .5, m - .2, 2.3, { c0: '#c8b98a', c1: '#5a4a2c', m: 9, fr: '#d8a930', lit: 'rgba(255,224,150,.9)' }); for (let r = 0; r < 3; r++) for (let q = x + .3; q < x + m - .3; q += .28) d.el(q, .9 + r * .6, .07, .05, '#f4e4a8'); } pie(d, w); }
/* casa gris lila de arco hondo */
function pLila(d, w, h) {
  fondo(d, w, h, '#b4b0c4', .6); d.f(0, h - .5, w, .5, '#d4d0de'); d.f(0, 3.9, w, .2, '#d4d0de'); const n = Math.max(3, Math.round(w / 3.4)); for (let k = 0; k < n; k++) { const c = w * (k + .5) / n; if (h > 6.2) { d.f(c - .85, 4.6, 1.7, h - 5.7, '#e4e0ea'); vid(d, c - .7, 4.75, 1.4, h - 6, .7, { fr: '#f0eef4' }); } }
  const c = w * .5; d.f(c - 1.7, 0, 3.4, 2, '#17161c'); d.el(c, 2, 1.7, 1.6, '#17161c'); d.f(c - 1.5, 0, 3, .4, '#3a3640'); d.lit(c - 1.5, 0, 3, 2.6, 'rgba(255,214,150,.35)'); local(d, .3, c - 2.4, 3.4); local(d, c + 2, w - c - 2.3, 3.4); aviso(d, .4, 3.05, c - 2.6, .65, '#f4f0ea', '#7a2a5a', 'BISUTERÍA', ''); aviso(d, c + 2.1, 3.05, w - c - 2.5, .65, '#d83a7a', '#fff', 'ACCESORIOS', ''); pie(d, w);
}
/* Bulevar de la Moda: frente amarillo de cuatro arcos con reja negra y aviso negro de letra dorada */
function pBulevar(d, w, h) {
  fondo(d, w, h, '#e4b24a', .4); const bl = '#f6efdc', y = 4.4; d.f(0, h - .6, w, .35, bl); d.f(0, h - .25, w, .25, '#d8a53c'); d.f(0, y - .35, w, .2, bl); const n = 4, m = w / n, r = Math.min(.85, m * .36), ya = Math.min(h - 1.4 - r, y + 1.9);
  for (let k = 0; k < n; k++) { const c = m * (k + .5); d.f(c - r - .18, y, 2 * r + .36, ya - y, bl); d.el(c, ya, r + .18, r + .18, bl); d.f(c - r, y + .05, 2 * r, ya - y, '#1c1e22'); d.el(c, ya, r, r, '#1c1e22'); d.lit(c - r, y, 2 * r, ya - y + r * .6, 'rgba(255,214,150,.45)'); for (let q = -r + .1; q < r; q += .16) d.f(c + q, y, .03, ya - y + Math.sqrt(Math.max(0, r * r - q * q)), '#4a4d54'); d.f(c - r, y + .9, 2 * r, .05, '#4a4d54'); d.f(m * k - .12, y, .24, h - y - .6, 'rgba(255,255,255,.4)'); }
  d.f(.2, 2.95, w - .4, 1.05, '#141416'); d.f(.2, 2.95, w - .4, .05, '#c99a3a'); d.f(.2, 3.95, w - .4, .05, '#c99a3a'); d.t('Bulevar de la Moda', w * .5, 3.6, .56, '#e8c060', { ff: 'Georgia, serif', it: 1, mw: w * .82, lit: '#ffdc8a' }); d.t('CENTRO COMERCIAL', w * .5, 3.14, .17, '#f0e8d0', { mw: w * .5 }); locales(d, .2, w - .4, 3, 2.95, '#c08a2c'); pie(d, w);
}
/* edificio gris de ventanas corridas con su franja de avisos (o.t, o.bg, o.fg) */
const pGris = o => (d, w, h) => { fondo(d, w, h, o.w || '#b9b9b4', .5); const y = 3.9, n = Math.max(1, Math.round((h - y) / 3)), u = (h - y) / n; for (let f = 0; f < n; f++) { d.gl(.3, y + f * u + .95, w - .6, u - 1.55, { c0: '#8a9ca4', c1: '#28343a', m: 1.25, fr: '#5a5d60', lit: d.R() < .6 ? LUZ : null }); d.f(0, y + f * u + .75, w, .16, 'rgba(0,0,0,.16)'); d.f(0, y + f * u, w, .1, 'rgba(255,255,255,.3)'); }
  if (o.tri) { d.f(0, 3, w, .9, '#f4f4f0'); d.f(0, 3, w, .16, '#c8262c'); d.f(0, 3.74, w, .16, '#2f8f4a'); d.t(o.t, w / 2, 3.46, .42, '#c8262c', { mw: w * .8, wt: '900', lit: '#ffd0c8' }); } else { d.f(0, 3, w, .9, o.bg); d.t(o.t, w / 2, 3.45, .5, o.fg, { mw: w * .84, wt: '900', lit: o.fg }); } locales(d, .15, w - .3, Math.max(1, Math.round(w / 3.8)), 3, '#8d8d88'); pie(d, w); };
/* La Gran Vía: concreto rosado, balcones hondos y corridos en cada piso */
function pGranVia(d, w, h) {
  fondo(d, w, h, '#dcc9c0', .6); const y = 4.1, n = Math.max(2, Math.round((h - y) / 2.9)), u = (h - y) / n, m = w / Math.max(4, Math.round(w / 3.8)); for (let f = 0; f < n; f++) { const z = y + f * u; d.g(0, z + .95, w, u - 1.1, '#3a3230', '#6a5c56'); for (let x = .4; x < w - 1; x += m) { vid(d, x, z + .95, m * .6, u - 1.2, m * .3, { fr: '#cfc6c0' }); } d.f(0, z, w, .98, '#eadcd4'); d.f(0, z + .9, w, .08, '#c4b0a6'); d.f(0, z, w, .06, 'rgba(0,0,0,.3)'); }
  for (let x = 0; x < w + .1; x += m * 2) d.f(Math.min(w - .4, x), y, .4, h - y, '#cbb6ac'); d.f(0, 3.1, w, .95, '#f2f4f6'); d.f(0, 3.1, w, .12, '#2456a8'); d.t('CENTRO COMERCIAL LA GRAN VÍA', w * .42, 3.62, .48, '#2456a8', { mw: w * .62, wt: '900', lit: '#cfe0ff' }); locales(d, .2, w - .4, Math.round(w / 3.7), 3.1, '#b9a49a'); pie(d, w);
}
/* torre de cuadrícula: vidrio oscuro con parteluces pardos, sobre un piso rayado de grafitis */
function pEspejoPardo(d, w, h) {
  d.f(0, -1.2, w, h + 1.2, '#6a4a34'); const y = 4.3, n = Math.round((h - y) / 2.7), u = (h - y - .5) / n, k = Math.round(w / 1.5), m = w / k; for (let f = 0; f < n; f++) for (let q = 0; q < k; q++) { const b = d.R(); d.g(m * q + .09, y + f * u + .1, m - .18, u - .2, b < .5 ? '#3c4a50' : '#2c363c', b < .2 ? '#5a6a70' : '#141a1e'); if (d.R() < .2) d.lit(m * q + .09, y + f * u + .1, m - .18, u - .2, LUZ); if (b > .9) d.f(m * q + .1, y + f * u + .1, m - .2, u * .5, 'rgba(230,224,208,.5)'); }
  for (let f = 0; f <= n; f++) d.f(0, y + f * u - .08, w, .2, '#7a573e'); d.f(0, h - .5, w, .5, '#8a6448'); d.f(0, 3.2, w, 1.1, '#f0f0ec'); d.t('ALMACENES 17', w * .25, 3.75, .5, '#2a2c30', { mw: w * .28, wt: '900', lit: '#fff' }); d.t('TELAS · ROPA · HOGAR', w * .72, 3.75, .36, '#a8322a', { mw: w * .36 });
  d.f(0, -1.2, w, 4.4, '#8d8a84'); const a = w * .52; d.graf(a + .3, .2, w - a - .6, 2.6, 7); d.scr(a, .1, w - a, 2.8, 8); locales(d, .2, a - .3, Math.round(a / 3.8), 3.1, '#77746e'); d.sh(a + 1, 0, 3, 2.7, '#7a7d80'); d.scr(a + 1, .2, 3, 2.2, 3); pie(d, w);
}
/* esquina blanca y beige de dos pisos, de paños ciegos con franja verde */
function pAnuik(d, w, h) { fondo(d, w, h, '#ece8dc', .5); d.f(0, 3.7, w, .5, '#3f8a5a'); for (let k = 0; k < 3; k++) { d.f(w * (.04 + k * .32), 4.7, w * .27, h - 5.6, '#d8d0be'); d.f(w * (.04 + k * .32), 4.7, w * .27, .06, 'rgba(0,0,0,.2)'); } d.t('Anuik', w * .5, h - 1.9, .9, '#8a7a5a', { ff: 'Georgia, serif', it: 1, mw: w * .4 }); d.f(0, h - .35, w, .35, '#cfc6b0'); const a = w * .5; local(d, .15, a - .3, 3.1); aviso(d, .15, 2.95, a - .3, .72, '#f6f6f2', '#2f8f5a', 'DAMIANO', ''); local(d, a + .1, w - a - .25, 2.7); aviso(d, a + .1, 2.95, w - a - .25, .72, '#f6f6f2', '#6a2f9a', 'DROGUERÍA LA ECONOMÍA', ''); pie(d, w); }
/* edificio de piedra parda con balcones curvos grises: la planta baja con sus dos locales */
const pPiedra = (t, bg, fg, bor) => (d, w, h) => { fondo(d, w, h, '#a8977c', .5); for (let y = 3.9; y < h; y += .42) { let x = -d.R() * .6; while (x < w) { const a = .6 + d.R() * .8; d.f(x, y, a - .03, .39, ['rgba(255,240,214,.14)', 'rgba(70,52,34,.16)', 'rgba(140,120,96,.2)'][(d.R() * 3) | 0]); x += a; } }
  const n = Math.max(1, Math.round((h - 4) / 2.9)), u = (h - 4) / n; for (let f = 0; f < n; f++) { const y = 4 + f * u; for (const q of [.06, .55]) { d.f(w * q - .1, y + .1, w * .39 + .2, u - .5, '#4a4238'); vid(d, w * q, y + .15, w * .39, u - .7, w * .13, { fr: '#2c2e32' }); } }
  d.f(.1, 2.95, w - .2, .92, bor); aviso(d, .25, 3.05, w - .5, .72, bg, fg, t, ''); locales(d, .15, w - .3, 2, 2.95, '#8a7a62'); pie(d, w); };
/* el mismo edificio, los pisos de la torre retirada */
function pTorre(d, w, h) { d.f(0, 0, w, h, '#b4a58c'); const n = Math.round(h / 2.9), u = h / n, k = Math.max(2, Math.round(w / 3.2)), m = w / k; for (let f = 0; f < n; f++) { d.f(0, f * u, w, .22, '#8f8370'); for (let q = 0; q < k; q++) { d.g(m * q + .5, f * u + .8, m - 1, u - 1.3, '#6f838c', '#232d33'); if (d.R() < .35) d.lit(m * q + .5, f * u + .8, m - 1, u - 1.3, LUZ); } } d.f(0, h - .6, w, .6, '#8f8370'); }
/* edificio alto de balcones con toldos azules y verdes */
function pToldos(d, w, h) { fondo(d, w, h, '#d8d6cc', .7); const n = Math.round((h - 3.9) / 2.8), u = (h - 3.9) / n; for (let f = 0; f < n; f++) { const y = 3.9 + f * u; for (let k = 0; k < 3; k++) { const x = w * (.03 + k * .325), a = w * .29; d.f(x, y + .05, a, u - .35, '#2c3034'); vid(d, x + .1, y + .9, a - .2, u - 1.4, a / 3, { fr: '#c9c9c4' }); d.f(x, y + .05, a, .85, ['#c4c0b4', '#b8b4a8'][f % 2]); const c = (f + k) % 3 ? '#2f6fa8' : '#3f8f6a'; d.poly([[x, y + u - .3], [x + a, y + u - .3], [x + a, y + u - .85], [x, y + u - .85]], c); for (let q = x; q < x + a; q += .4) d.f(q, y + u - .85, .2, .55, 'rgba(255,255,255,.35)'); } } locales(d, .15, w - .3, 3, 3.1, '#a8a498'); aviso(d, .2, 3.05, w * .46, .75, '#1f4f9a', '#fff', 'PAÑALES Y ASEO', ''); aviso(d, w * .52, 3.05, w * .45, .75, '#f0c23a', '#22242a', 'TODO A 5.000', ''); pie(d, w); }
/* edificio moderno blanco y gris de cintas de vidrio, con su local rojo */
const pCintaBlanca = (t, c) => (d, w, h) => { fondo(d, w, h, '#eef0f0', .3); const n = Math.max(1, Math.round((h - 3.9) / 3)), u = (h - 3.9) / n; for (let f = 0; f < n; f++) { const y = 3.9 + f * u; d.gl(0, y + .9, w, u - 1.3, { c0: '#9fb6c2', c1: '#34444e', m: 1.4, fr: '#8a9096', lit: d.R() < .6 ? FRIA : null }); d.f(0, y + .8, w, .1, '#8d9296'); } d.f(0, 3.05, w, .85, c); d.t(t, w / 2, 3.48, .44, '#fff', { mw: w * .84, wt: '900', lit: '#fff' }); locales(d, .1, w - .2, Math.max(1, Math.round(w / 3.6)), 3.05, '#c9cccc'); pie(d, w); };
/* esquina art déco crema: pilastra gris, balcones de hierro forjado, planta baja de almacenes blancos */
function pDeco(d, w, h) {
  fondo(d, w, h, '#ead9a4', .5); const y = 4, n = Math.max(2, Math.round((h - y) / 3.1)), u = (h - y - .5) / n, k = Math.max(2, Math.round(w / 4)), m = w / k; for (let q = 0; q <= k; q++) d.f(Math.min(w - .5, Math.max(0, m * q - .25)), y, .5, h - y, '#9a9a94'); for (let f = 0; f < n; f++) for (let q = 0; q < k; q++) { const x = m * q + .75, a = m - 1.5, z = y + f * u; d.f(x - .15, z + .1, a + .3, u - .6, '#f6eed2'); d.gl(x, z + .12, a, u - .8, { c0: '#7f8f8f', c1: '#262e30', m: a / 2, fr: '#5a3a26', lit: d.R() < .5 ? LUZ : null }); reja(d, x - .25, z + .12, a + .5, '#1f2024'); for (let e = x; e < x + a; e += .42) d.el(e, z + .6, .13, .16, 'rgba(31,32,36,.55)'); }
  for (const e of [.5, .3, .1]) d.f(0, h - e, w, .1, '#9a9a94'); d.f(0, 3.1, w, .85, '#f4f2ea'); d.t('EL PALACIO DEL BLUE JEAN', w / 2, 3.53, .4, '#1f3f7a', { mw: w * .84, wt: '900', lit: '#dce8ff' }); locales(d, .15, w - .3, k, 3.1, '#d8c890'); pie(d, w);
}
/* neoclásico de concreto gris verdoso: tres vanos por piso, los del último en arco, y balcones sueltos */
function pNeoclasico(d, w, h) {
  fondo(d, w, h, '#a3aca0', .8); const y = 4, n = 3, u = (h - y - .9) / n, k = 3, m = w / k, cl = '#c4cbbd'; for (let q = 0; q <= k; q++) { const x = Math.min(w - .55, Math.max(0, m * q - .27)); d.f(x, y, .55, h - y - .9, cl); d.f(x - .08, h - 1.3, .71, .35, cl); } for (let f = 0; f < n; f++) for (let q = 0; q < k; q++) { const c = m * (q + .5), z = y + f * u, r = Math.min(.85, m * .27), al = u - 1; d.f(c - r - .16, z + .05, 2 * r + .32, al, cl); if (f === n - 1) { d.el(c, z + al, r + .16, r * .7 + .16, cl); d.el(c, z + al, r, r * .7, '#23292a'); } d.gl(c - r, z + .1, 2 * r, al - .05, { c0: '#7f8f8c', c1: '#23292a', m: r, fr: '#e4e6de', lit: d.R() < .45 ? LUZ : null }); reja(d, c - r - .3, z + .1, 2 * r + .6, '#22262a'); }
  d.f(0, h - .9, w, .35, cl); for (let x = .1; x < w; x += .4) d.f(x, h - 1.08, .2, .18, cl); d.f(0, h - .55, w, .55, '#b4bcae'); d.f(.2, 3.1, w * .62, .82, '#17181b'); d.t('DEPÓSITO DE TELAS', w * .32, 3.52, .38, '#f0e6c8', { mw: w * .54, lit: '#ffe9b8' }); d.f(w * .66, 3.1, w * .32, .82, '#c8262c'); d.t('KOKO', w * .82, 3.52, .46, '#fff', { wt: '900', lit: '#fff' }); locales(d, .2, w - .4, k, 3.05, '#8d968a'); pie(d, w);
}
/* fachada de vidrio oscuro enmarcada en terracota */
function pTerracota(d, w, h) { fondo(d, w, h, '#b5583a', .3); for (let y = 3.9; y < h; y += .3) d.f(0, y, w, .015, 'rgba(255,220,200,.28)'); d.gl(.9, 4.2, w - 1.8, h - 5.1, { c0: '#46545c', c1: '#12181c', m: 1.3, tr: [1.6, 3.2, 4.8, 6.4].filter(v => v < h - 5.2), fr: '#2a2c30', lit: 'rgba(255,226,176,.3)' }); d.f(0, 3.05, w, .9, '#22242a'); d.t('CALZADO MODA 17', w / 2, 3.5, .46, '#f2c65a', { mw: w * .8, wt: '900', lit: '#ffdf90' }); locales(d, .3, w - .6, 3, 3.05, '#8f452c'); pie(d, w); }

/* ───────── la esquina de la carrera 12 ───────── */
/* casa de un piso rayada de grafitis de punta a punta */
function pGrafEsq(d, w, h) { fondo(d, w, h, '#b8a888'); d.f(0, h - .5, w, .5, '#8d8d88'); for (let x = 1; x < w - 2; x += 4.4) { d.sh(x, 0, 2.7, Math.min(2.7, h - 1), '#8d9092'); } d.graf(.2, .1, w - .4, h - .9, Math.round(w / 1.6)); d.scr(0, .1, w, h - .8, Math.round(w / 1.3)); pie(d, w); }
/* el edificio blanco de tres pisos de atrás, con su reja de ventanas */
function pBlancoTres(d, w, h) { fondo(d, w, h, '#e9e8e2', .7); const n = Math.max(1, Math.round(h / 3)), u = h / n, k = Math.max(1, Math.round(w / 2.6)), m = w / k; for (let f = 0; f < n; f++) { d.f(0, f * u, w, .12, 'rgba(0,0,0,.14)'); for (let q = 0; q < k; q++) { vid(d, m * q + .45, f * u + .95, m - .9, u - 1.6, (m - .9) / 2, { fr: '#4a4d50' }); d.bars(m * q + .45, f * u + .95, m - .9, u - 1.6, 'rgba(30,32,36,.8)', .16); } } pie(d, w); }
/* el local de cubierta azul de la estación */
function pEstacion(d, w, h) { fondo(d, w, h, '#c4c8ca', .3); d.f(0, h - .9, w, .9, '#1f5aa8'); d.t('TIENDA · LUBRICANTES', w / 2, h - .45, .42, '#fff', { mw: w * .8, wt: '900', lit: '#fff' }); d.gl(.4, .1, w - .8, Math.min(2.7, h - 1.2), { c0: '#a0b4bc', c1: '#34424a', m: 1.4, fr: '#f0f0ee', lit: FRIA }); for (let x = .8; x < w - 1.4; x += 1.4) for (let r = 0; r < 3; r++) for (let q = 0; q < 5; q++) d.f(x + q * .2, .4 + r * .55, .15, .35, ['#c8322a', '#e8c63a', '#2f8f4a', '#2456a8', '#22242a'][(q + r + (x | 0)) % 5]); if (h > 5) vid(d, .6, 3.2, w - 1.2, h - 4.5, 1.6); pie(d, w); }
/* muro bajo con letras de colores, dibujo propio */
function pLetrero(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#e8e6de'); const C = ['#17a398', '#d8322c', '#f4f2ea', '#f0b428', '#2a4a9a', '#e8648a']; for (let x = 0, k = 0; x < w; k++) { const a = 1.3 + d.R() * 1.1; d.poly([[x, .05], [x + a, .1], [x + a * .92, h * .93], [x + .06, h * .88]], C[k % 6]); d.poly([[x + a * .3, h * .3], [x + a * .62, h * .28], [x + a * .58, h * .5], [x + a * .34, h * .5]], C[(k + 2) % 6]); d.poly([[x + a * .3, h * .62], [x + a * .64, h * .6], [x + a * .6, h * .78], [x + a * .34, h * .78]], C[(k + 3) % 6]); x += a; } d.f(0, -1.2, w, 1.45, '#3a8a4a'); d.scr(0, .2, w, h * .7, Math.round(w / 3)); pie(d, w); }
/* costado ciego de ladrillo o pañete, con sus manchas */
const pCiego = c => (d, w, h) => { fondo(d, w, h, c, .8); for (let y = 2.9; y < h; y += 2.9) d.f(0, y, w, .12, 'rgba(0,0,0,.12)'); if (w > 5) d.scr(.5, .2, w * .5, 1.6, 2); pie(d, w); };

/* ───────── anuncios y letreros exentos: inventados ───────── */
const pValla = k => (d, w, h) => { const [a, b, t, s, c] = [['#1f8f5a', '#e8f0d0', 'RISARALDA', 'tierra de café y montaña', '#fff'], ['#f0b428', '#f8dc80', 'CAFÉ DE LA 17', 'recién tostado', '#5a2a14'], ['#2456a8', '#8ab8e8', 'APARTAMENTOS', 'sala de ventas · carrera 12', '#fff']][k]; d.g(0, 0, w, h, b, a); d.poly([[0, 0], [w * .3, h * .55], [w * .5, h * .25], [w * .72, h * .7], [w, h * .2], [w, 0]], 'rgba(0,0,0,.18)'); d.t(t, w / 2, h * .62, h * .2, c, { mw: w * .86, wt: '900', lit: c }); d.t(s, w / 2, h * .3, h * .1, c, { mw: w * .7 }); d.lit(0, 0, w, h, 'rgba(255,255,255,.35)'); };
const pTotem = (col, t, filas) => (d, w, h) => { d.f(0, 0, w, h, '#f2f2ee'); d.f(0, h * .62, w, h * .38, col); d.el(w / 2, h * .8, w * .3, w * .3, '#fff'); d.el(w / 2, h * .8, w * .2, w * .2, col); d.t(t, w / 2, h * .655, h * .028, '#fff', { mw: w * .84, wt: '900' }); filas.forEach(([n, p], i) => { const y = h * (.53 - i * .13); d.f(w * .06, y - h * .05, w * .88, h * .1, i % 2 ? '#e8782a' : '#2a2c30'); d.t(n, w * .3, y, h * .03, '#fff', { mw: w * .4 }); d.t(p, w * .72, y, h * .042, '#ffd84a', { mw: w * .4, lit: '#ffd84a' }); }); d.lit(0, h * .62, w, h * .38, 'rgba(255,160,140,.5)'); };
const pFaja = (col, t, fg) => (d, w, h) => { d.f(0, 0, w, h, col); d.f(0, 0, w, h * .16, '#f4f4f0'); if (w > 5 && t) d.t(t, w * .5, h * .56, h * .5, fg || '#fff', { mw: w * .5, wt: '900', lit: fg || '#fff' }); d.lit(0, 0, w, h, 'rgba(255,255,255,.4)'); };
const pVerde = (a, b) => (d, w, h) => { d.f(0, 0, w, h, '#f0f2ee'); d.f(.05, .05, w - .1, h - .1, '#1f6a44'); d.t(a, w / 2, h * .68, h * .24, '#fff', { mw: w * .86, lit: '#fff' }); d.t(b, w / 2, h * .3, h * .24, '#fff', { mw: w * .86, lit: '#fff' }); d.lit(0, 0, w, h, 'rgba(180,255,210,.25)'); };

export const P17 = { renault: pRenault, armetales: pArmetales, kia: pKia, motos: pMotos, menta: pMenta, ocre: pOcre, muro17: pMuro17, lavadero: pLavadero, contenedor: pContenedor, roja: pRoja, naranja: pNaranja, fonda: pFonda, muroBlanco: pMuroBlanco, cintas: pCintas,
  tesoro: pTesoro, republicana: pRepublicana, roca: pRoca, cajonRojo: pCajonRojo, zeta: pZeta, lila: pLila, bulevar: pBulevar, gris: pGris({ t: 'MEGA B.B.', bg: '#c8262c', fg: '#ffffff' }), ocho: pGris({ t: 'EL 8 MIL BARATO', tri: 1, w: '#a9a9a4' }), blancoGris: pGris({ t: 'ROJO MODA', bg: '#c4232a', fg: '#ffffff', w: '#e0e2e2' }),
  granVia: pGranVia, espejoPardo: pEspejoPardo, anuik: pAnuik, cauca: pPiedra('CAUCA', '#f6f6f2', '#1c1c20', '#3f9a5a'), mystik: pPiedra('Mystik', '#f6f8f8', '#2a4a50', '#a8e0dc'), torre: pTorre, toldos: pToldos, cintaBlanca: pCintaBlanca('ELECTRODOMÉSTICOS', '#c8262c'), cintaAzul: pCintaBlanca('CELULARES', '#1f4f9a'), cintaNegra: pCintaBlanca('SASTRERÍA', '#22242a'), deco: pDeco, neoclasico: pNeoclasico, terracota: pTerracota,
  grafEsq: pGrafEsq, blancoTres: pBlancoTres, estacion: pEstacion, letrero: pLetrero, ciegoGris: pCiego('#a8a8a3'), ciegoCrema: pCiego('#ddd2b4'), ciegoLad: pCiego('#a2543a'),
  valla0: pValla(0), valla1: pValla(1), valla2: pValla(2), totemRojo: pTotem('#d0252b', 'COMBUSTIBLES', [['Corriente', '16.200'], ['Extra', '21.900'], ['ACPM', '11.300']]), totemGas: pTotem('#1f7a4a', 'GAS VEHICULAR', [['Gas m³', '2.990'], ['Corriente', '16.200'], ['ACPM', '11.300']]), fajaRoja: pFaja('#d0252b', 'COMBUSTIBLES'), fajaGazel: pFaja('#f4f4f0', 'gazel', '#1f8a4a'), verdeCentro: pVerde('↑  Centro', 'Av. 30 de Agosto  →'), verdeTerminal: pVerde('↑  Terminal', 'Av. de las Américas  →') };

/* ───────── tablas ───────── [costado, s0, s1, casa]: s a lo largo del eje de cada tramo (N, occidente; S, oriente) */
const N = 1, S = -1, E = (esp, h, w, n) => ({ esp, h, w, n: n || 2, sinCable: 1 }), A = (t, bg, fg, sub) => ({ t, bg, fg, sub });
export const AVENIDA = [
  [S, 14, 21, E('contenedor', 3.1, '#f0f0ec', 1)], [S, 21, 26.6, E('lavadero', 4.8, '#5a5d5c', 1)], [S, 26.6, 35, E('muro17', 3.7, '#d9d6de', 1)], [S, 35, 44.5, E('ocre', 5.2, '#c89a54', 1)],
  [S, 44.5, 52.6, { n: 3, h: 9.6, w: '#e9e2cc', tr: '#c8a878', fr: 1, zo: '#c8a878', g: 'ppc', dc: '#7a4a2a', ds: 'mad', sh: '#8d8f92', u: 'vv', u2: 'BB', rj: K.ne, bal: 'par', balc: '#e9e2cc', perg: 1, sinCable: 1 }],
  [S, 52.6, 57.6, { n: 1, h: 3.7, w: '#b8a890', zo: K.la, zm: 'lad', g: 'rp', dc: '#26282c', teja: 1, aw: '#2f8f4a' }], [S, 57.6, 73, E('menta', 6.9, '#a9d8c0')],
  [S, 83, 89.5, { n: 2, h: 6.8, w: '#ecd9a0', tr: '#c87a5a', fr: 1, zo: 'rgba(0,0,0,.2)', g: 'ccc', graf: 1, sh: '#8d9092', u: 'vbv', bal: 'rej', rj: K.ne, teja: 1 }],
  [S, 89.5, 96.5, { n: 4, h: 12.2, w: '#d6d8d6', tr: '#3a3c42', fr: 1, zo: K.la, zm: 'lad', g: 'aca', gl: 'az', u: 'VV', vf: '#2a2c30', av: A('DOTACIONES 17', '#22242a', '#f0c23a', 'Seguridad industrial'), sinCable: 1 }],
  [S, 96.5, 101.5, { n: 4, h: 12.6, w: '#efeee8', tr: '#8a2226', fr: 1, zo: '#2a5a9a', g: 'aa', u: 'vv', vf: '#8a2226', av: A('AUTOPARTES DE PEREIRA', '#2456a8', '#ffffff'), sinCable: 1 }],
  [S, 101.5, 119.5, E('motos', 10.4, '#dfe2e3')],
  [S, 133, 170, { n: 2, h: 8.3, w: '#c9cccc', multi: [[0, .47, E('armetales', 8.3, '#454c55')], [.47, 1, E('kia', 8.3, '#eeeeec')]], sinCable: 1 }],
  [N, 63, 71, { n: 4, h: 12, w: '#f0efea', tr: '#a8322a', fr: 1, zo: '#8d8d88', g: 'cpc', sh: '#b3302a', dc: '#3a3c40', u: 'VV', vf: '#a8322a', av: A('RECTIFICADORA', '#b3302a', '#ffffff'), sinCable: 1 }],
  [N, 83, 94.5, E('muroBlanco', 3.4, '#ecebe6', 1)], [N, 81, 101.4, E('cintas', 7.4, '#565b60')], [N, 101, 111.7, E('fonda', 3.6, '#4c3d2c', 1)], [N, 100, 121, E('fonda', 3.6, '#4c3d2c', 1)],
  [N, 181, 197, E('roja', 7, '#c4232a')], [N, 180, 198, E('naranja', 6.6, '#a8abab')]];
/* del eje de las carreras 10 a 7: 0 en la carrera 10 */
export const CENTRO = [
  [N, 10, 16.6, { n: 2, h: 6.6, w: '#e8e4da', zo: 'rgba(0,0,0,.2)', g: 'aa', u: 'VV', vf: '#4a4d50', av: A('BAZAR LA 17', '#c8262c', '#ffffff'), sinCable: 1 }], [N, 16.6, 27, E('tesoro', 6.8, '#f2f0ea')], [N, 27, 47, E('republicana', 9.4, '#e7a93e')], [N, 59, 70.4, E('roca', 7.8, '#d3d5d6')], [N, 70.4, 78.3, E('cajonRojo', 7.6, '#a9acad')],
  [N, 114, 125, E('zeta', 6.4, '#1a1b1e')], [N, 125, 134.2, E('lila', 7.4, '#b4b0c4')], [N, 134.2, 142.7, { n: 2, h: 7.4, w: '#b4b0c4', zo: 'rgba(0,0,0,.2)', g: 'aa', u: 'VV', vf: '#f0eef4', av: A('BORDADOS Y BOTONES', '#f4f0ea', '#7a2a5a'), sinCable: 1 }], [N, 142.7, 153.4, E('bulevar', 8.2, '#e4b24a')], [N, 153.4, 165, E('gris', 10, '#b9b9b4')], [N, 165, 181, E('ocho', 7.6, '#a9a9a4')],
  [S, 119, 142.1, E('granVia', 13.2, '#dcc9c0')], [S, 142.1, 182, E('espejoPardo', 18.2, '#6a4a34')],
  [N, 200, 217.6, E('anuik', 8, '#ece8dc')], [N, 217.6, 229.7, E('cauca', 15.6, '#a8977c')], [N, 229.7, 242.4, E('mystik', 15.6, '#a8977c')], [N, 254, 260, E('cintaNegra', 13, '#eef0f0')], [N, 260, 264.6, E('cintaAzul', 13, '#eef0f0')], [N, 264.6, 274, E('cintaBlanca', 13, '#eef0f0')]];
