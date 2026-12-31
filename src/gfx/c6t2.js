/* Carrera 6.ª de Pereira, tramo 2: de la calle 17 a la 19 y de la calle 20 a la 24 (la cuadra de la 19 a la 20 es de estacioncentral.js). Street View de julio
   de 2019 y marzo de 2024.
   · De la 17 a la 19: peluquería Gucci, W Fashion, Maxell, Samy, el edificio de vidrio pardo, Milevis, La Plazuela y Lens al norte; Croydon, Duque, la torre
     cilíndrica de aluminio, Huawei, Glamour, la esquina granate de las rebajas, El Rubí y el pórtico de piedra de la calle 19 al sur.
   · De la 20 a la 22: Flamingo con su volumen rojo, Lov, el Bulevar de la Sexta, Punto Vital, Delicias de la Sexta, el consultorio del mosaico amarillo, la
     capilla de piedra, la casa colonial de puertas verdes y el edificio Gloria.
   · De la 22 a la 24: Colombo Americano, Darsalud, el edificio de concreto acanalado, Ortocentro, Delfos, los centros médicos, Moments, Romina, Rojo Óptica,
     el parqueadero amarillo de almenas y Leteco.
   Estimado: alturas en metros, el fondo de las casas que el mapa no trae, los letreros ilegibles (van por su oficio) y el largo exacto de cada frente. */
import { tramo, A, N, S, K, rgb, enF, caja, tubo, gt, pie } from './carreras78.js';
import { pCiego, fondo, g, ojiva } from './c78t3b.js';
import { empate } from './c78t4.js';
import { alm, bandejas, var_, palmas, andenes6, soloBus, cuadricula } from './c6comun.js';

const e = (esp, n, h, w, x) => Object.assign({ esp, n, h, w, and: 3, lm: '', ln: n }, x || {});
/* la torre cilíndrica de aluminio, retirada, con su escalinata */
function pCilindro(d, w, h) { const n = 22; for (let k = 0; k < n; k++) { const s = .62 + .38 * Math.sin((k + .5) / n * 3.1416); d.f(w * k / n, -1.2, w / n + .02, h + 1.2, `rgb(${196 * s | 0},${202 * s | 0},${208 * s | 0})`); } for (let y = 4.2; y < h - 1; y += 2.8) { d.gl(w * .06, y, w * .88, 1.4, g(.8, { c0: '#8aa4b4', c1: '#2a3a46' })); d.f(0, y + 1.42, w, .05, 'rgba(0,0,0,.3)'); } for (let y = 0; y < h; y += .7) d.f(0, y, w, .018, 'rgba(0,0,0,.2)'); d.gl(w * .15, .9, w * .7, 2.7, g(1, { lit: 'rgba(240,248,255,.85)' })); for (let k = 0; k < 6; k++) d.f(w * .1, -.1 + k * .16, w * .8, .1, k % 2 ? '#b8b4aa' : '#d0ccc2'); pie(d, w); }
/* Flamingo: láminas blancas con el volumen rojo de punta redonda */
function pFlamingo(d, w, h) { fondo(d, w, h, '#eef0f0'); for (let x = 0; x < w; x += .8) d.f(x, 4.4, .03, h - 4.4, 'rgba(0,0,0,.14)'); for (let y = 5; y < h; y += 1.2) d.f(0, y, w, .025, 'rgba(0,0,0,.12)'); const a = w * .24; d.f(0, 3.7, w, .5, '#c8242a'); for (let k = 0; k < 12; k++) { const s = .7 + .3 * Math.sin((k + .5) / 12 * 3.14); d.f(a * k / 12, 3.4, a / 12 + .02, h - 3.4, `rgb(${206 * s | 0},${32 * s | 0},${40 * s | 0})`); } d.t('F', a / 2, h * .62, 2.6, '#ffffff', { wt: '900', lit: '#ffffff' }); letrero2(d, w * .34, h - 3.2, w * .5, 1.9, 'FLAMINGO', '#c8242a'); d.f(0, -1.2, w, 4.7, '#17171b'); for (let k = 0; k < 6; k++) { const x = w * k / 6 + .2; d.gl(x, 0, w / 6 - .4, 2.9, g(1.4, { c0: '#d8d4c8', c1: '#6a665c', lit: 'rgba(255,244,220,.95)' })); for (let q = x + .5; q < x + w / 6 - .8; q += .9) { const c = ['#c8242a', '#2f5fb0', '#e8c23a', '#e8e4da', '#3f9a5a'][(d.R() * 5) | 0]; d.f(q, .2, .5, .9, '#8a8c90'); d.f(q, 1.1, .5, .55, c); } } pie(d, w); }
const letrero2 = (d, x, y, w, h, t, c) => { d.t(t, x + w / 2, y + h / 2, h, c, { wt: '900', mw: w, lit: '#ff6a6a' }); };
/* la capilla de piedra con sus ojivas y las banderas */
function pCapPiedra(d, w, h) { fondo(d, w, h, '#a8a294'); for (let y = -1; y < h; y += .34) { let x = -d.R() * .5; while (x < w) { const b = .45 + d.R() * .4; d.f(x, y, b - .03, .31, ['#b4ae9e', '#9c9688', '#aea796', '#928c7e'][(d.R() * 4) | 0]); x += b; } } const m = w / 2; d.poly(ojiva(m, 0, 1.3, 2.3), '#d0c8b2'); d.poly(ojiva(m, 0, 1, 2.2), '#5a3520'); d.f(m - .03, 0, .06, 3.8, '#2a160c'); for (const q of [.17, .83]) { d.poly(ojiva(w * q, 1.4, .62, h * .32), '#d0c8b2'); d.poly(ojiva(w * q, 1.5, .46, h * .32), '#35506a'); d.lit(w * q - .4, 1.6, .8, h * .36, 'rgba(255,206,130,.5)'); } d.el(m, h * .74, .85, .85, '#d0c8b2'); d.el(m, h * .74, .66, .66, '#35506a'); for (let q = 0; q < w; q += .9) d.f(q, h - .5, .5, .5, '#c4bca8'); for (const [q, L] of [[.08, ['#c8322a', '#24489a', '#f0c82c']], [.92, ['#f0efea', '#c8322a']]]) { d.f(w * q, 2.6, .05, 2.6, '#8a8c90'); L.forEach((c, k) => d.f(w * q + .05, 4 + k * .32, .8, .32, c)); } pie(d, w); }
/* el concreto acanalado de los consultorios */
const pAcanal = t => (d, w, h) => { fondo(d, w, h, '#a09e98'); for (let x = 0; x < w; x += .24) { d.f(x, 3.8, .1, h - 3.8, 'rgba(0,0,0,.2)'); d.f(x + .12, 3.8, .05, h - 3.8, 'rgba(255,255,255,.16)'); } for (let y = 4.4; y < h - 1.5; y += 2.85) { d.gl(w * .1, y + .7, w * .8, 1.2, g(.8)); d.f(w * .06, y + .5, w * .88, .16, '#c4c2bc'); } d.f(0, -1.2, w, 5, '#5a5c5e'); alm({ c: '#5a5c5e', f: 0, v: ['medico', 'medico'], L: [[0, 1, t, '#f0efea', '#2f6fb0']] })(d, w, 4); };
/* el pórtico de piedra gris de la esquina de la 19 */
function pPortico(d, w, h) { fondo(d, w, h, '#8a8c8e'); const n = Math.max(2, Math.round(w / 4.4)), m = w / n; for (let j = 0; j < 3; j++) { const y = 4.6 + j * (h - 5) / 3; d.gl(.2, y + .3, w - .4, (h - 5) / 3 - .5, g(1.1, { c0: '#7a98aa', c1: '#2a3c48' })); d.f(0, y - .05, w, .35, '#a8a8a4'); } d.g(0, 0, w, 4, '#1c1e20', '#4a4c50'); d.lit(0, 0, w, 3.8, 'rgba(255,236,204,.6)'); for (let k = 0; k < n; k++) { d.gl(m * k + .8, .1, m - .9, 2.8, g(1.1, { lit: 'rgba(255,240,214,.9)' })); } for (let k = 0; k <= n; k++) { const x = Math.min(w - .85, m * k); for (let y = -1.2; y < 4.4; y += .4) d.f(x, y, .85, .38, ['#a09e98', '#8e8c86', '#b0aea6'][(d.R() * 3) | 0]); } d.graf(w * .3, .2, w * .3, 1.5, 2); d.f(0, 4.1, w, .5, '#b4b2ac'); pie(d, w); }

const ESP = {
  cilindro: pCilindro, flamingo: pFlamingo, capPiedra: pCapPiedra, odonto: pAcanal('ODONTOLOGÍA'), portico: pPortico, comodin: bandejas('#e8dcb0', '#e8c23a', 'COMODÍN', '#e8c23a', '#17171b'),
  /* 17 a 18 */
  gucci: alm({ c: '#f4f3ee', f: 1, u: 'hierro', a: '#4a2e1c', y0: 4, v: ['ropa', 'pt', 'ropa', 'ropa'], cor: '#8a4a34', L: [[0, .45, 'PELUQUERÍA GUCCI', '#17171b', '#e8d8a8'], [.5, 1, 'ACCESORIOS', '#c83a6a', '#ffffff']], q: (d, w, h, y) => { for (let q = 0; q < w; q += .2) d.f(q, y + .05, .1, .85, '#4a2e1c'); d.f(0, y + .86, w, .1, '#3a2214'); } }),
  wfash: alm({ c: '#f0efea', f: 1, u: 'marcos', a: '#d8d8d4', v: ['ropa', 'ropa'], faja: '#17171b', L: [[0, 1, 'W FASHION', '#17171b', '#ffffff']] }),
  maxell: alm({ c: '#eadfbe', f: 3, u: 'curvo', a: '#c0704e', v: ['tele', 'pt'], faja: '#b8302a', L: [[0, .62, 'MAXELL', '#c8242a', '#ffffff']] }),
  naran4: alm({ c: '#d8703a', m: 'lad', f: 3, u: 'banda', a: '#e08a52', p: '#17171b', v: ['ropa', 'ropa'], L: [[0, 1, 'SAMY', '#17171b', '#ffffff', 'FASHION']] }),
  pardo: alm({ c: '#5a4e42', f: 4, u: 'vidrio', a: '#c4b8a4', y0: 4.4, pil: '#f0efea', p: '#26221e', v: ['ropa', 'zapatos'], L: [[0, 1, 'CENTRO DE LA MODA', '#f0efea', '#5a4e42']] }),
  duque: alm({ c: '#c4c6c8', f: 3, u: 'espejo', a: '#e8e8e4', v: ['zapatos', 'zapatos', 'zapatos'], faja: '#24489a', p: '#e8e8e4', L: [[0, 1, 'DUQUE', '#24489a', '#ffffff', 'CALZADO']] }),
  croydon: alm({ c: '#d8dadc', f: 2, u: 'banda', a: '#2f6fc0', v: ['zapatos'], L: [[0, 1, 'CROYDON', '#2458b0', '#ffffff']] }),
  beige17: alm({ c: '#c8c0ae', f: 2, u: 'marcos', a: '#e4dcc8', p: '#24489a', v: ['ropa'], L: [[0, 1, 'JEANS', '#f0efea', '#24489a']] }),
  huawei: alm({ c: '#d8dadc', f: 2, u: 'espejo', a: '#f0f0ee', p: '#c8242a', v: ['tele', 'ropa'], L: [[0, .55, 'HUAWEI', '#c8242a', '#ffffff'], [.58, 1, 'FUNDAS', '#f0efea', '#c8242a']] }),
  glamour: alm({ c: '#eadfc4', f: 4, u: 'banda', a: '#f0e8d0', v: ['ropa', 'ropa', 'ropa'], L: [[0, .62, 'GLAMOUR', '#f0efea', '#c83a6a'], [.66, 1, 'MASCALLI', '#17171b', '#e8d8a8']], q: (d, w, h, y, hf) => { for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) if (d.R() < .6) { const x = w * (k + .2 + d.R() * .5) / 3; d.f(x, y + j * hf + .25, .7, .45, '#d8dade'); d.el(x + .28, y + j * hf + .47, .17, .17, '#6a6c70'); } } }),
  /* 18 a 19 */
  milevis: alm({ c: '#7a8ca0', f: 3, u: 'curvo', a: '#8a9cb0', v: ['ropa', 'ropa', 'ropa'], L: [[0, .6, 'MILEVIS', '#f0efea', '#24489a']] }),
  durazno: alm({ c: '#e8b494', f: 3, u: 'marcos', a: '#f4e4d4', v: ['ropa', 'ropa'], L: [[0, 1, 'MODA Y C', '#17171b', '#f0c8a8']] }),
  bl18: alm({ c: '#f2f2ef', f: 3, u: 'banda', a: '#e8e8e4', v: ['ropa', 'zapatos'], L: [[0, 1, 'TENIS', '#24489a', '#ffffff', 'DEPORTIVOS']] }),
  claro: alm({ c: '#f2f2ef', f: 2, u: 'banda', a: '#e4e4e0', v: ['tele', 'ropa'], L: [[0, .52, 'CLARO', '#c8242a', '#ffffff'], [.54, 1, 'ESTILO', '#6a3a8a', '#ffffff']] }),
  plazuela: alm({ c: '#f0efea', f: 2, u: 'espejo', a: '#d8dce0', y0: 4.6, p: '#f4f3ee', v: ['ropa', 'ropa'], q: (d, w) => { d.el(w / 2, 3.1, w * .3, 1.1, '#26282c'); d.f(w * .2, 0, w * .6, 3.1, '#26282c'); d.lit(w * .2, 0, w * .6, 3.6, 'rgba(255,236,200,.8)'); for (const q of [.18, .78]) d.f(w * q, 0, .4, 3.4, '#ffffff'); d.t('PLAZUELA', w / 2, 4.25, .5, '#24489a', { wt: '900', mw: w * .8, lit: '#8ab8ff' }); } }),
  butty: alm({ c: '#b8703a', m: 'lad', f: 3, u: 'banda', a: '#c48250', p: '#f0efea', v: ['ropa', 'ropa'], L: [[0, 1, 'BUTTY', '#f0efea', '#17171b']] }),
  lens: alm({ c: '#d8d0c0', f: 4, u: 'curvo', a: '#8a7058', v: ['optica', 'optica', 'ropa', 'ropa'], L: [[0, .5, 'LENS', '#17171b', '#ffffff', 'ÓPTICA'], [.52, 1, 'ALMACÉN', '#c8242a', '#ffffff']] }),
  granate: alm({ c: '#5a1c28', f: 3, u: 'espejo', a: '#a4a6a8', p: '#17171b', v: ['ropa', 'ropa', 'ropa', 'ropa'], faja: '#a4a6a8', L: [[0, .5, 'REBAJAS', '#c8242a', '#ffffff'], [.52, 1, 'TODO CON DESCUENTO', '#17171b', '#f0c82c']] }),
  rubi: alm({ c: '#8a8c90', f: 3, u: 'marcos', a: '#26262a', p: '#17171b', v: ['optica'], L: [[0, 1, 'EL RUBÍ', '#17171b', '#f0c82c', 'ORO Y PLATA']] }),
  zapAz: alm({ c: '#f2f2ef', f: 3, u: 'ciego', p: '#24489a', v: ['zapatos', 'zapatos'], L: [[0, 1, 'CALZADO', '#24489a', '#ffffff']] }),
  concr: alm({ c: '#9a9890', f: 5, u: 'banda', a: '#a8a69e', su: 2, v: ['gr', 'sh'] }),
  /* 20 a 21 */
  lov: alm({ c: '#e8c23a', m: 'mos', f: 2, u: 'banda', a: '#e8c83a', y0: 4.4, p: '#f0efea', v: ['ropa', 'ropa', 'ropa', 'ropa'], L: [[.1, .5, 'LOV', '#17171b', '#ffffff'], [.55, .95, 'JEANS', '#f0efea', '#c8242a']] }),
  bulevar: alm({ c: '#3f7ac0', f: 1, u: 'marcos', a: '#f0efea', y0: 4.2, p: '#f0efea', v: ['ropa', 'ropa', 'comida'], L: [[0, 1, 'BULEVAR DE LA SEXTA', '#24489a', '#ffffff']] }),
  punto: alm({ c: '#f0efea', f: 1, u: 'marcos', a: '#d8d8d4', v: ['droga', 'droga'], L: [[0, 1, 'PUNTO VITAL', '#2f8a4a', '#ffffff', 'DROGUERÍA']] }),
  materna: alm({ c: '#f0efea', f: 1, u: 'hierro', a: '#d8d4c8', v: ['ropa', 'ropa'], L: [[0, 1, 'ROPA MATERNA', '#2f8a4a', '#ffffff']], q: (d, w, h, y) => { d.el(w * .5, y + 1.7, .8, .8, '#24489a'); d.el(w * .5, y + 1.7, .55, .55, '#c8242a'); } }),
  almuer: alm({ c: '#f2f0e8', f: 1, u: 'marcos', a: '#df7838', y0: 4, v: ['comida', 'comida', 'sh', 'ropa', 'comida'], L: [[0, .4, 'ALMUERZOS', '#df7838', '#ffffff', 'DESAYUNOS'], [.6, 1, 'COMIDAS RÁPIDAS', '#c8322a', '#f4e03a']], q: (d, w, h, y) => { d.f(0, -1.2, w, 1.9, '#df7838'); for (let q = 0; q < w; q += .24) d.f(q, y, .14, .8, '#5a3a24'); } }),
  light: alm({ c: '#a8aaac', f: 1, u: 'marcos', a: '#d8dadc', v: ['tele', 'sh'], L: [[0, 1, 'LIGHT VISION', '#24489a', '#ffffff', 'ARTES MARCIALES']] }),
  banco: alm({ c: '#f0f0ee', f: 5, u: 'espejo', a: '#d8e8e4', y0: 4.2, p: '#a8583e', v: ['mu', 'gr', 'mu', 'gr', 'mu', 'sh'], q: (d, w, h, y, hf) => { for (let j = 0; j < 5; j++) d.f(0, y + j * hf - .1, w, 1.05, '#f4f4f0'); } }),
  /* 21 a 22 */
  delicias: alm({ c: '#c8a05a', m: 'pie', f: 2, u: 'banda', a: '#d8b46a', v: ['comida', 'comida'], L: [[0, 1, 'DELICIAS DE LA SEXTA', '#8a1c1c', '#f4e8c8', 'PANADERÍA']] }),
  crema21: alm({ c: '#eadfbe', f: 3, u: 'banda', a: '#f0e8d0', v: ['ropa', 'pt', 'sh'], L: [[0, .4, 'VARIEDADES', '#24489a', '#ffffff']] }),
  padilla: alm({ c: '#e8c23a', m: 'mos', f: 3, u: 'marcos', a: '#f4e8b8', v: ['medico', 'pt'], L: [[0, 1, 'CONSULTORIO', '#24489a', '#ffffff', 'MÉDICO']] }),
  gloria: alm({ c: '#ece4cc', f: 4, u: 'curvo', a: '#f0e8d0', v: ['optica', 'sh', 'pt'], p: '#a8583e', L: [[0, 1, 'EDIFICIO GLORIA', '#ece4cc', '#5a3a24']] }),
  local2: alm({ c: '#f0f0ee', f: 2, u: 'banda', a: '#e4e4e0', v: ['mu', 'mu'], q: (d, w) => { d.f(.3, .3, w - .6, 2.4, '#c8b490'); d.t('LOCAL 2', w / 2, 1.6, .5, '#3a2a1c', { wt: '900' }); } }),
  naran3: alm({ c: '#f0efea', f: 2, u: 'hierro', a: '#df7838', v: ['ropa'], vert: [.8, 'MODA', '#df7838', '#ffffff'], L: [[0, 1, 'TODO MODA', '#c83a8a', '#ffffff']] }),
  franjas: alm({ c: '#f0efea', f: 1, u: 'marcos', a: '#c8242a', v: ['gr', 'pt'], sh: '#c8242a', faja: '#c8242a' }),
  granito: alm({ c: '#8a8c90', m: 'pie', f: 3, u: 'hierro', a: '#d8d8d4', v: ['ropa', 'pt'], L: [[0, .55, 'BOLSOS', '#17171b', '#e8d8a8']] }),
  lov2: alm({ c: '#a4a6a8', f: 2, u: 'ciego', p: '#8a8c90', v: ['sh', 'ropa', 'ropa'], L: [[.35, 1, 'OUTLET', '#c8242a', '#ffffff']], q: (d, w, h, y) => { for (let q = y; q < h; q += .22) d.f(0, q, w, .06, 'rgba(0,0,0,.18)'); } }),
  mentaD: alm({ c: '#f2f2ef', f: 1, u: 'marcos', a: '#d8d8d4', v: ['droga', 'droga'], L: [[0, 1, 'DROGUERÍA', '#2f8a4a', '#ffffff']] }),
  negro22: alm({ c: '#26262a', f: 1, u: 'espejo', a: '#3a3c40', v: ['optica', 'optica'], L: [[0, 1, 'ÓPTICA', '#17171b', '#ffffff']] }),
  /* 22 a 23 */
  exito22: alm({ c: '#a4a6a8', f: 3, u: 'banda', a: '#b0613f', v: ['ropa', 'droga', 'ropa'], L: [[0, .5, 'EXITO', '#f0c82c', '#17171b']] }),
  colombo: alm({ c: '#f2f2f0', f: 4, u: 'espejo', a: '#f4f4f0', v: ['medico', 'medico', 'medico'], L: [[0, 1, 'COLOMBO AMERICANO', '#5a2a8a', '#ffffff']], q: (d, w, h, y, hf) => { for (let j = 1; j < 4; j++) d.f(0, y + j * hf - .12, w, .34, '#6a3a9a'); d.f(w * .84, y, w * .1, h - y, '#6a3a9a'); } }),
  frRoja: alm({ c: '#f0efea', f: 1, u: 'marcos', a: '#d8d4c8', v: ['sh', 'pt'], faja: '#c8242a' }),
  cr2236: alm({ c: '#e0d4b4', f: 3, u: 'curvo', a: '#8a6a4e', v: ['medico', 'pt'], L: [[0, .6, 'LABORATORIO', '#f0efea', '#24489a']] }),
  orto: alm({ c: '#a4a29c', f: 2, u: 'banda', a: '#b4b2ac', p: '#2f6fc0', v: ['medico', 'medico'], L: [[0, 1, 'ORTOCENTRO', '#24489a', '#ffffff']] }),
  delfos: alm({ c: '#e4e6e8', f: 1, u: 'banda', a: '#c4c6c8', y0: 4, v: ['medico', 'optica', 'optica'], L: [[0, .5, 'ÓPTICA', '#17171b', '#ffffff'], [.52, 1, 'DELFOS', '#24489a', '#ffffff', 'LABORATORIO']] }),
  ocreAng: alm({ c: '#c8924a', m: 'lad', f: 3, u: 'marcos', a: '#f0e4c8', v: ['pt', 'optica'] }),
  darsalud: alm({ c: '#eadfbe', f: 3, u: 'banda', a: '#f0e8d0', p: '#8a8c8e', v: ['droga', 'droga', 'medico', 'medico'], L: [[0, .6, 'DARSALUD', '#2f8a4a', '#ffffff', 'DROGUERÍA Y CONSULTORIOS']] }),
  azBl: alm({ c: '#f0efea', f: 3, u: 'espejo', a: '#2f6fc0', v: ['medico', 'pt'], L: [[0, .6, 'RAYOS X', '#24489a', '#ffffff']] }),
  cafe5: alm({ c: '#8a6248', f: 4, u: 'banda', a: '#9a7054', v: ['medico', 'medico'], L: [[0, 1, 'CENTRO DE ESPECIALISTAS', '#f0efea', '#5a3a24']] }),
  medic: alm({ c: '#f2f2ef', f: 2, u: 'marcos', a: '#6a4a34', v: ['medico', 'droga', 'medico'], L: [[0, 1, 'CENTRO MÉDICO', '#f0efea', '#2f8a4a']] }),
  tkt: alm({ c: '#26282c', f: 3, u: 'espejo', a: '#3a3e44', p: '#17171b', v: ['medico', 'medico', 'medico'], L: [[0, 1, 'TKT', '#f0efea', '#24489a', 'EPS']] }),
  /* 23 a 24 */
  moments: alm({ c: '#f2f2ef', f: 3, u: 'curvo', a: '#a4a6a8', v: ['ropa', 'ropa'], L: [[0, 1, 'MOMENTS', '#c8242a', '#ffffff']] }),
  bl23: alm({ c: '#f0efea', f: 3, u: 'curvo', a: '#b4b6b8', v: ['ropa', 'comida', 'zapatos'], L: [[0, .45, 'TIENDA', '#c8242a', '#ffffff'], [.5, 1, 'CAFÉ', '#5a3a24', '#f0e4c8']] }),
  romina: alm({ c: '#f2f2ef', f: 1, u: 'marcos', a: '#a4a6a8', v: ['ropa', 'sh'], cor: '#c8242a', L: [[0, 1, 'ROMINA', '#c8242a', '#ffffff']], q: (d, w, h) => { for (let q = .1; q < w; q += .45) d.f(q, h - .8, .12, .8, '#c8242a'); } }),
  colombo2: alm({ c: '#f0f0ee', f: 4, u: 'espejo', a: '#a4a6a8', v: ['medico', 'medico', 'medico'], L: [[0, 1, 'COLOMBO AMERICANO', '#f0efea', '#5a2a8a']] }),
  magenta: alm({ c: '#f0efea', f: 1, u: 'marcos', a: '#c83a8a', p: '#c83a8a', v: ['ropa'], L: [[0, 1, 'BELLEZA', '#c83a8a', '#ffffff']] }),
  leteco: alm({ c: '#f2f2ef', f: 1, u: 'hierro', a: '#e8e8e4', v: ['tele', 'pt', 'medico'], L: [[0, .45, 'UDM', '#24489a', '#ffffff'], [.5, 1, 'LETECO', '#2f6fc0', '#ffffff']], q: (d, w, h) => { d.bars(0, h - .9, w, .9, '#f4f4f0', .16); for (let q = w * .4; q < w * .55; q += .3) for (let r = 0; r < 5; r++) d.f(q, 4.4 + r * .3, .2, .2, '#8a8c8e'); } }),
  bancas: alm({ c: '#f2f2ef', f: 0, v: ['mu'], cor: '#d8d8d4', q: (d, w, h) => { for (let q = 0; q < w; q += .6) for (let y = 0; y < 1.1; y += .32) d.f(q + (y > .3 && y < .7 ? .25 : 0), y, .56, .29, ['#a89c88', '#948a78', '#b8ac96'][(d.R() * 3) | 0]); d.f(0, 1.1, w, .08, '#5a3a24'); } }),
  rebaj: alm({ c: '#b0613f', m: 'lad', f: 2, u: 'hierro', a: '#f0efea', v: ['zapatos', 'ropa'], p: '#8a1c20', L: [[0, 1, 'REBAJAS', '#c8242a', '#f4e03a', 'MALETERÍA']] }),
  persi: alm({ c: '#d8d8d4', f: 2, u: 'banda', a: '#c4c4c0', v: ['sh'] }),
  rojoOp: alm({ c: '#f2f2ef', f: 1, u: 'marcos', a: '#d8d8d4', v: ['optica', 'optica'], L: [[0, 1, 'ROJO ÓPTICA', '#c8242a', '#ffffff']], q: (d, w, h, y) => d.poly([[0, y], [w, y + 1.5], [w, h], [0, h]], '#c8242a') }),
  clande: alm({ c: '#f0efea', f: 1, u: 'espejo', a: '#d8dadc', y0: 4, p: '#5a2a6a', v: ['ropa', 'ropa', 'sh', 'ropa'], L: [[0, .6, 'CLANDESTINA', '#c83a8a', '#ffffff'], [.64, 1, 'WS', '#17171b', '#ffffff']] }),
  sw23: alm({ c: '#eadfbe', f: 1, u: 'curvo', a: '#f0e8d0', v: ['ropa'], L: [[0, 1, 'PIJAMAS', '#c83a6a', '#ffffff']] })
};

/* ───────── de la calle 17 a la 19 ───────── */
const CC = [2939, 3033, 3125];
export const C6C = tramo(Object.assign({
  id: 'c6-c', cra: 6, x0: 2943.4, x1: 3120.6, lot1: 3119, HW: 1.95, corr: [[2943, 0], [2956, .3], [3125, .3]], semilla: 6300, esp: ESP, vario: 1, tono: 1.05, postes: 0, comercio: 1, anden: 4.4, farola: 1, vecino: true, remate: i => i > 0, motor: { motos: [0, 2], dens: () => 0 }, lienzo: [4096, 2048],
  cruces: [[2939, 'Cl. 19'], [3033, 'Cl. 18', { cebra: 'z' }], [3125, 'Cl. 17', { cebra: 'z', solo: -1 }]], arboles: palmas(2957, 3112, 13, CC),
  casas: [
    /* norte, de la 17 a la 18 */
    [N, 3100, 3122.5, e('gucci', 2, 7.4, '#f4f3ee')], var_(N, 3080.8, 3097.8, [[3087.6, 3097.8, e('wfash', 2, 11.8, '#f0efea')], [3080.8, 3087.6, e('maxell', 4, 13, '#eadfbe')]]), [N, 3070.9, 3080.9, e('maxell', 4, 13, '#eadfbe')], [N, 3062.9, 3070.9, e('maxell', 4, 13, '#eadfbe')],
    [N, 3054.1, 3063.1, e('naran4', 4, 13, '#d8703a')], [N, 3045.5, 3054, e('pardo', 5, 16, '#5a4e42')], [N, 3037, 3045.5, e('pardo', 5, 16, '#5a4e42')],
    /* sur, de la 17 a la 18 */
    [S, 3114.9, 3118.8, e('croydon', 3, 10, '#d8dadc')], [S, 3112, 3115, e('croydon', 3, 10, '#d8dadc')], [S, 3101.4, 3108.9, e('duque', 4, 13, '#c4c6c8')], [S, 3096, 3099.5, e('duque', 4, 13, '#c4c6c8')], [S, 3090.7, 3095.7, e('duque', 4, 13, '#c4c6c8')],
    [S, 3084.1, 3089.6, e('cilindro', 7, 21, '#c4cad0')], [S, 3079.5, 3084, e('cilindro', 7, 21, '#c4cad0')], [S, 3074.7, 3079.2, e('beige17', 3, 10, '#c8c0ae')], [S, 3068.9, 3079.4, e('beige17', 3, 10, '#c8c0ae')], [S, 3058.4, 3068.4, e('huawei', 3, 10, '#d8dadc')], [S, 3041.7, 3058.7, e('glamour', 5, 16, '#eadfc4')],
    /* norte, de la 18 a la 19 */
    [N, 3012.5, 3029.1, e('milevis', 4, 13, '#7a8ca0')], var_(N, 2995.5, 3012.5, [[3007, 3012.5, e('milevis', 4, 13, '#7a8ca0')], [2995.5, 3007, e('durazno', 4, 13, '#e8b494')]]), [N, 2985.9, 2995.4, e('bl18', 4, 13, '#f2f2ef')], [N, 2973, 2985.9, e('claro', 3, 10, '#f2f2ef')],
    [N, 2963.5, 2972, e('plazuela', 3, 11, '#f0efea')], var_(N, 2943.5, 2962.5, [[2957, 2962.5, e('butty', 4, 15.6, '#b8703a')], [2943.5, 2957, e('lens', 5, 15.6, '#d8d0c0', { sinLado: 1 })]]),
    /* sur, de la 18 a la 19 */
    [S, 3007.6, 3028, e('granate', 4, 13.4, '#5a1c28')], [S, 3001.6, 3007.6, { n: 3, h: 10, w: '#8a8c90', w2: '#26262a', and: 3, g: 'pc', u: 'V', rj: K.ne, graf: 1 }], [S, 2991.1, 3001.6, { n: 3, h: 10, w: '#8a8c90', w2: '#26262a', and: 3, g: 'cpc', u: 'VV', rj: K.ne, graf: 1 }],
    var_(S, 2972.8, 2990.9, [[2983.6, 2990.9, e('rubi', 4, 13, '#8a8c90')], [2972.8, 2983.6, e('zapAz', 4, 13, '#f2f2ef')]]), [S, 2962, 2973, e('concr', 6, 18, '#9a9890')], [S, 2943, 2962, e('portico', 4, 14.6, '#8a8c8e')]
  ],
  puestos: [[S, 3065, '#c8322a'], [S, 3004, '#2f6fb8'], [N, 2990, '#e8c23a']], exhibe: [[S, 3048, 2.2, 'ropa'], [N, 3016, 2.2, 'ropa'], [N, 2999, 2, 'ropa'], [S, 3020, 2.4, 'ropa'], [N, 3092, 2, 'ropa'], [S, 3072, 2, 'ropa']],
  piezas: X => { andenes6(X, [[N, 3080.8, 3097.6, 3.5, .9, '#17171b'], [S, 3090.9, 3108.7, 3.6, 1.1, '#24489a'], [S, 3058.6, 3068.2, 3.6, 1, '#f0f0ee'], [S, 3042, 3058.4, 3.7, 1.2, '#eadfc4'], [N, 3012.6, 3029, 3.6, .8, '#8a9cb0'], [S, 3007.8, 3027.8, 3.7, 1.2, '#a4a6a8'], [S, 2973, 2990.7, 3.6, 1, '#d8dadc'], [S, 2962.2, 2972.8, 3.7, 1.2, '#a8a69e'], [N, 2944, 2962.3, 3.6, .8, '#8a7058'], [S, 2943.4, 2961.8, 4.1, 1, '#b4b2ac']]); cuadricula(X, 3033);
    /* el concreto entre la calzada de la calle 19 y la nuestra */
    { const { c, s, BT } = X; for (let o = -5; o < 5; o += 1) for (const q of [2940.8, 2942.4]) BT.quad(c.p3(s(q), o, .09), c.p3(s(q + 1.6), o, .09), c.p3(s(q + 1.6), o + 1, .09), c.p3(s(q), o + 1, .09), null, Math.abs(o + .5) < 2 ? [.24, .24, .235] : [.4, .4, .39]); } }
}, soloBus([3033, 3125])));

/* ───────── de la calle 20 a la 22 ───────── */
const CD = [2658, 2752, 2845];
export const C6D = tramo(Object.assign({
  id: 'c6-d', cra: 6, x0: 2653.6, x1: 2838.4, HW: 1.95, corr: [[2658, .3], [2796, .3], [2830, .15], [2845, -.8]], semilla: 6400, esp: ESP, vario: 1, tono: 1.05, postes: 0, comercio: 1, anden: 4.4, farola: 1, vecino: true, remate: i => i < 2, motor: { motos: [2, 0], dens: () => 0 }, lienzo: [4096, 2048],
  cruces: [[2658, 'Cl. 22', { cebra: 'z' }], [2752, 'Cl. 21', { cebra: 'z' }], [2845, 'Cl. 20']], arboles: palmas(2669, 2790, 13, CD),
  casas: [
    [N, 2798.1, 2841.5, e('banco', 6, 18.6, '#f0f0ee')], [N, 2787.1, 2798.1, e('light', 2, 7.4, '#a8aaac')], [N, 2757.5, 2787, e('flamingo', 3, 12.6, '#eef0f0')],
    [S, 2809.9, 2838.9, e('almuer', 2, 7.6, '#f2f0e8')], [S, 2799.4, 2809.9, e('materna', 2, 7.4, '#f0efea')], var_(S, 2777.5, 2799, [[2789, 2799, e('punto', 2, 7.8, '#f0efea')], [2777.5, 2789, e('bulevar', 2, 7.8, '#3f7ac0')]]), [S, 2754.9, 2777.5, e('lov', 3, 11.4, '#e8c23a')],
    /* de la 21 a la 22 */
    [N, 2736, 2747.5, e('delicias', 3, 10.4, '#c8a05a')], [N, 2724.9, 2736, e('crema21', 4, 13, '#eadfbe')], [N, 2715.5, 2724.9, e('padilla', 4, 13, '#e8c23a')],
    [N, 2680.1, 2694.6, { n: 1, h: 5, w: '#f2f1ec', and: 3, zo: '#a8a294', g: 'vpvpv', dc: '#2f7a4a', rj: '#2f7a4a', ds: 'mad', teja: 2 }], var_(N, 2663.5, 2680, [[2671.6, 2680, e('mentaD', 2, 7.4, '#f2f2ef')], [2663.5, 2671.6, e('negro22', 2, 7.4, '#26262a')]]),
    [S, 2734.5, 2746.4, e('lov2', 3, 10.4, '#a4a6a8')], [S, 2729.9, 2734.5, e('gloria', 5, 16, '#ece4cc')], [S, 2718.2, 2730.2, e('gloria', 5, 16, '#ece4cc')], var_(S, 2705.5, 2719, [[2711, 2719, e('gloria', 5, 16, '#ece4cc')], [2705.5, 2711, e('local2', 3, 16, '#f0f0ee')]]),
    [S, 2699.3, 2705.2, e('naran3', 3, 10, '#f0efea')], [S, 2684.5, 2695, e('franjas', 2, 7.2, '#f0efea')], [S, 2673.4, 2684.5, { n: 2, h: 7.2, w: '#e8c96a', w2: '#efe6cc', and: 3, zo: '#8a6a3a', g: 'pcp', dc: K.ca, u: 'BBB', bal: 'mad', teja: 1 }], [S, 2662.4, 2673.4, e('granito', 4, 13, '#8a8c90')]
  ],
  libres: [[N, 2699, 2711.6, e('capPiedra', 2, 8.6, '#a8a294'), 8, 5.4], [S, 2695.4, 2699, { n: 2, h: 7, w: '#3f7ac0', and: 3, g: 'a', u: 'V' }, 4.4, 9]],
  puestos: [[N, 2799, '#c8322a'], [S, 2780, '#2f6fb8'], [N, 2742, '#e8c23a']], exhibe: [[S, 2764, 2.4, 'ropa'], [S, 2804, 2, 'ropa'], [N, 2776, 2.4, 'ropa'], [S, 2738, 2, 'ropa']],
  piezas: X => { empate(X, 2836.6, [.24, .24, .235]); andenes6(X, [[N, 2757.7, 2786.8, 3.6, 1.1, '#c8242a'], [S, 2755.2, 2777.3, 4, 1.2, '#d8b83a'], [S, 2777.7, 2798.8, 3.7, .8, '#24489a'], [S, 2718.4, 2734.3, 3.7, 1, '#ece4cc'], [N, 2736.2, 2747.3, 3.6, .8, '#b8903a'], [S, 2662.6, 2673.2, 3.7, .9, '#8a8c90']]); cuadricula(X, 2752); cuadricula(X, 2658);
    /* la reja con muro de piedra del antejardín de la capilla */
    const { c, s } = X; for (let q = s(2698.6); q < s(2712); q += 1.5) { const F = c.marcoEje(q, 5.2), z = gt(F.a[0], F.a[1]) + c.ZA; caja(c.BL, F, 0, 1.51, -.14, .14, z - .1, z + .6, [.6, .57, .5]); for (let u = .1; u < 1.5; u += .24) caja(c.BL, F, u, u + .03, -.015, .015, z + .6, z + 1.9, [.1, .1, .11]); caja(c.BL, F, 0, 1.51, -.02, .02, z + 1.8, z + 1.85, [.1, .1, .11]); } }
}, soloBus([2752])));

/* ───────── de la calle 22 a la 24 ───────── */
const CE = [2475, 2565, 2658];
export const C6E = tramo(Object.assign({
  id: 'c6-e', cra: 6, sinVia: true, x0: 2470.6, x1: 2653.6, HW: 1.95, corr: [[2475, .3], [2658, .3]], semilla: 6500, esp: ESP, vario: 1, tono: 1.05, postes: 0, comercio: 1, anden: 4.4, farola: 1, vecino: true, motor: { motos: [0, 2], dens: () => 0 }, lienzo: [4096, 2048],
  cruces: [[2475, 'Cl. 24', { cebra: 'z', solo: 1 }], [2565, 'Cl. 23', { cebra: 'z' }], [2658, 'Cl. 22', { cebra: 'z', solo: -1 }]], arboles: palmas(2488, 2650, 13, CE),
  casas: [
    /* norte, de la 22 a la 23 */
    [N, 2643.5, 2654, e('exito22', 4, 13, '#a4a6a8')], [N, 2632.5, 2643.5, e('exito22', 4, 13, '#a4a6a8')], [N, 2622.5, 2632.5, e('colombo', 5, 16, '#f2f2f0')], [N, 2612, 2622.5, e('colombo', 5, 16, '#f2f2f0')], [N, 2604, 2612, e('frRoja', 2, 7.2, '#f0efea')], [N, 2596, 2604, e('cr2236', 4, 13, '#e0d4b4')],
    [N, 2588.2, 2596.2, e('orto', 3, 10, '#a4a29c')], var_(N, 2574.9, 2588.4, [[2583, 2588.4, e('ocreAng', 4, 10.6, '#c8924a')], [2574.9, 2583, e('delfos', 2, 10.6, '#e4e6e8')]]),
    /* sur, de la 22 a la 23 */
    [S, 2635, 2654.5, e('darsalud', 4, 13, '#eadfbe')], [S, 2624.5, 2634, e('azBl', 4, 13, '#f0efea')], [S, 2612.9, 2620.9, e('cafe5', 5, 16, '#8a6248')], [S, 2606.6, 2612.1, e('odonto', 5, 16, '#a09e98')], [S, 2603.6, 2606.1, e('odonto', 5, 16, '#a09e98')], [S, 2588.3, 2600.2, e('medic', 3, 10, '#f2f2ef')], [S, 2571, 2585.5, e('tkt', 4, 13, '#26282c')],
    /* norte, de la 23 a la 24 */
    [N, 2550.8, 2560.8, e('moments', 4, 13, '#f2f2ef')], [N, 2534.4, 2550.9, e('bl23', 4, 13, '#f0efea')], [N, 2528.9, 2534.4, e('romina', 2, 7.2, '#f2f2ef')], [N, 2512.1, 2529.1, e('comodin', 5, 15.4, '#e8dcb0')], [N, 2497.4, 2511.8, e('colombo2', 5, 16, '#f0f0ee')],
    var_(N, 2476.6, 2497.5, [[2491.6, 2497.5, e('magenta', 2, 7.4, '#f0efea')], [2476.6, 2491.6, e('leteco', 2, 7.4, '#f2f2ef')]]),
    /* sur, de la 23 a la 24 */
    [S, 2549.6, 2555, e('sw23', 2, 7.2, '#eadfbe')], [S, 2527.8, 2548.8, e('clande', 2, 7.4, '#f0efea')], [S, 2519, 2527, e('rojoOp', 2, 7.4, '#f2f2ef')], [S, 2509.2, 2518.7, e('persi', 3, 10, '#d8d8d4')], [S, 2509.1, 2513.1, e('persi', 3, 10, '#d8d8d4')], [S, 2496.6, 2509.1, e('rebaj', 3, 10, '#b0613f')], [S, 2483.2, 2496.6, e('bancas', 1, 4.4, '#f2f2ef')]
  ],
  puestos: [[S, 2616, '#2f6fb8'], [N, 2556, '#c8322a']], exhibe: [[N, 2540, 2.2, 'ropa'], [S, 2502, 1.6, 'ropa'], [S, 2532, 2, 'ropa'], [N, 2494, 1.4, 'tablero', '#e8c83a']],
  piezas: X => { andenes6(X, [[N, 2632.7, 2653.8, 3.7, .8, '#b0613f'], [N, 2612.2, 2632.3, 3.7, 1, '#6a3a9a'], [S, 2635.2, 2654.3, 3.7, 1, '#eadfbe'], [S, 2613.1, 2620.7, 3.7, 1.1, '#9a7054'], [S, 2571.2, 2585.3, 3.7, 1.1, '#26282c'], [N, 2534.6, 2550.7, 3.7, .8, '#d8d8d4'], [S, 2483.4, 2496.4, 3.6, 1.6, '#f2f2ef'], [N, 2575.1, 2588.2, 3.7, .9, '#24489a']]); cuadricula(X, 2565);
    /* las bancas de piedra bajo el volado de la calle 24 */
    const { c, s, HW } = X; for (const x of [2486, 2490, 2494]) { const F = c.marcoEje(s(x), -(HW + 3)), z = gt(F.a[0], F.a[1]) + c.ZA; caja(c.BL, F, -.9, .9, -.25, .25, z, z + .45, [.66, .62, .54]); } }
}, soloBus([2565, 2658])));
