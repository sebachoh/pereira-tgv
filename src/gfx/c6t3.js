/* Carrera 6.ª de Pereira, tramo 3: de la calle 24 a la 30. Street View de marzo de 2024. Aquí ya no va el Megabús: es una calle de barrio, de concreto,
   de un solo sentido hacia el occidente, con carros parqueados al costado sur y los postes de la luz al norte.
   · De la 24 a la 26: Alitas Infiel, el edificio Guayabal con su reja, CIAF, la Wiskería, De la Plaza, Glaucoma, Pal Café, Celeny, la floristería, Dulce Amor y el
     parqueadero La 26 con sus mangos y sus llantas pintadas.
   · De la 26 a la 28: el hotel La 6A, los talleres de radio y televisión, la casa verde de la ventana ovalada, Apostar, Black & White, la bodega de dos aguas,
     Troquelados, el parqueadero cubierto y la casa 27-65.
   · De la 28 a la 30: la cuadra del aluminio, Diseños, D&D, Efecty y Servientrega, la casa verde 28-76, Todo en Artículos para Pesca, Bee Hotel, Black Coffee,
     Casa Ortopédica, Demo Pinturas, Batidos Naturales y Tinto.
   La Exquisita se queda en la casa abierta que ya tenía el juego (src/libre/sitios2.js), al costado norte de la calle 28.
   Estimado: alturas en metros, el fondo de las casas que el mapa no trae, los letreros ilegibles (van por su oficio) y el largo exacto de cada frente. */
import { tramo, A, N, S, K, rgb, enF, caja, tubo, disco, gt, pie } from './carreras78.js';
import { arbol } from './arboles.js';
import { pCiego, fondo, g } from './c78t3b.js';
import { empate } from './c78t4.js';
import { alm, var_, andenes6 } from './c6comun.js';

const e = (esp, n, h, w, x) => Object.assign({ esp, n, h, w, lm: '', ln: n }, x || {}), V1 = '#f0efea';
/* el edificio Guayabal: torre blanca y ladrillo con balcones y columnas terracota */
function pGuayabal(d, w, h) { fondo(d, w, h, '#ecebe6'); const f = Math.round((h - 4) / 2.75), hf = (h - 4) / f; for (const [a, b] of [[0, .12], [.44, .56], [.88, 1]]) { d.f(w * a, -1.2, w * (b - a), h + 1.2, '#a85a3e'); for (let y = 0; y < h; y += .12) d.f(w * a, y, w * (b - a), .016, 'rgba(240,220,200,.3)'); } for (let j = 0; j < f; j++) { const y = 4 + j * hf; for (const a of [.14, .58]) { d.g(w * a, y + .3, w * .28, hf - .5, '#2a3036', '#565c62'); if (d.R() < .4) d.lit(w * a, y + .9, w * .28, hf - 1.1, 'rgba(255,226,180,.6)'); d.f(w * a - .1, y, w * .28 + .2, .95, '#f8f7f2'); d.f(w * a - .1, y + .93, w * .28 + .2, .07, '#a85a3e'); } } d.f(0, h - .7, w, .7, '#a85a3e'); d.f(0, -1.2, w, 5, '#d8d6d0'); d.gl(w * .3, 0, w * .4, 2.9, g(1.3, { lit: 'rgba(255,240,214,.85)' })); d.f(w * .22, 3, w * .56, .75, '#f0efea'); d.t('EDIFICIO GUAYABAL', w / 2, 3.37, .46, '#a8462e', { wt: '900', mw: w * .5, lit: '#ffc8a8' }); pie(d, w); }
/* el parqueadero La 26: malla, techo de zinc y las llantas amarillas y negras */
function pLa26(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#7a7c78'); d.g(0, 0, w, h - .9, '#3a3c3a', '#5a5c58'); for (let q = .4, k = 0; q < w - 1.6; q += 2, k++) { const c = ['#b8bcc0', '#8a2a2a', '#e8e8e4', '#2f4f8a'][k % 4]; d.f(q, .5, 1.6, .5, c); d.poly([[q + .2, 1], [q + 1.4, 1], [q + 1.2, 1.5], [q + .4, 1.5]], '#2a3440'); } for (let q = 0; q < w; q += .16) d.f(q, .5, .02, h - 1.4, 'rgba(190,194,190,.55)'); for (let y = .5; y < h - .9; y += .16) d.f(0, y, w, .02, 'rgba(190,194,190,.55)'); for (let q = 0; q < w; q += .3) d.f(q, h - .9, .16, .9, '#a8aaa6'); for (let q = .3, k = 0; q < w; q += .62, k++) { const c = k % 2 ? '#e8c23a' : '#1c1c20'; d.el(q, .24, .3, .3, c); d.el(q, .24, .13, .13, '#4a4a48'); } d.f(w * .1, h - .85, w * .8, .75, '#e8c23a'); d.t('PARQUEADERO LA 26', w / 2, h - .47, .46, '#17171b', { wt: '900', mw: w * .72, lit: '#fff0a0' }); }
/* la bodega azul de dos aguas */
function pBodega(d, w, h) { fondo(d, w, h, '#c4c6c4'); d.poly([[0, 0], [w, 0], [w, h * .62], [w / 2, h - .1], [0, h * .62]], '#3f7ab8'); for (let q = 0; q < w; q += .3) d.f(q, 0, .03, h * .62 + (1 - Math.abs(q / w * 2 - 1)) * h * .36, 'rgba(0,0,0,.16)'); d.poly([[0, h * .62], [w / 2, h - .1], [w, h * .62], [w, h * .62 + .25], [w / 2, h + .1], [0, h * .62 + .25]], '#8a8c8e'); d.f(w * .16, 0, w * .68, 3, '#2a2c2e'); for (let q = w * .16; q < w * .84; q += .18) d.f(q, 0, .03, 3, '#a8aaac'); for (let y = 0; y < 3; y += .18) d.f(w * .16, y, w * .68, .03, '#a8aaac'); d.t('BODEGA', w / 2, h * .66, .5, '#ffffff', { wt: '900' }); pie(d, w); }
/* la casa blanca y verde de la ventana ovalada */
function pOval(d, w, h) { fondo(d, w, h, '#f2f1ec'); d.f(0, h - .4, w, .4, '#2f7a4a'); d.f(0, h * .5, w, .2, '#2f7a4a'); for (let q = 0; q < w; q += .5) for (let y = -.3; y < 1; y += .32) d.f(q + (y > .1 && y < .5 ? .2 : 0), y, .46, .29, ['#a89c88', '#8e8472', '#bcb09a'][(d.R() * 3) | 0]); d.el(w * .27, 2.2, .85, .6, '#2f7a4a'); d.el(w * .27, 2.2, .7, .47, '#2a3640'); d.bars(w * .27 - .7, 1.75, 1.4, .9, '#f0f0ec', .2); d.f(w * .52, 0, 1, 2.2, '#2f7a4a'); d.f(w * .72, 0, w * .24, 2.4, '#3a8a56'); for (let q = w * .72; q < w * .96; q += .14) d.f(q, 0, .02, 2.4, 'rgba(0,0,0,.3)'); for (const q of [.1, .56]) { d.f(w * q - .08, h * .5 + .85, w * .32 + .16, h * .3 + .16, '#2f7a4a'); d.gl(w * q, h * .5 + .93, w * .32, h * .3, g(.8, { fr: '#f0f0ec' })); } pie(d, w); }
/* el mural de la 161 */
function pMural(d, w, h) { fondo(d, w, h, '#1c1c20'); d.graf(.2, .3, w - .4, h * .6, 3); d.t('161', w * .5, h * .72, 1.4, '#e8c23a', { wt: '900', mw: w * .5 }); d.t('CREO', w * .5, h * .5, .8, '#3aa8c8', { wt: '900', mw: w * .6 }); d.f(w * .08, 0, 1.1, 2.2, '#3a3c40'); pie(d, w); }

const T = (c, f, u, a, v, L, o) => alm(Object.assign({ c, f, u, a, v, L }, o || {}));
const ESP = {
  guayabal: pGuayabal, la26: pLa26, bodega: pBodega, oval: pOval, mural: pMural,
  /* 24 a 25 */
  rosa24: T('#e8b4ac', 3, 'banda', '#f4ddd4', ['droga', 'droga', 'ropa', 'comida', 'sh'], [[0, .42, 'DROGUERÍA', '#24489a', '#ffffff'], [.45, .8, 'VARIEDADES', '#f0efea', '#c8242a']], { p: '#8a6a50', pil: '#f4f3ee' }),
  alitas: T(V1, 3, 'curvo', '#f6f5f0', ['bar', 'comida', 'comida'], [[0, .7, 'ALITAS INFIEL', '#df7838', '#ffffff', 'WINGS & BEER']], { p: '#26262a' }),
  whisk: T('#8ad0c4', 1, 'marcos', V1, ['bar', 'pt'], [], { q: (d, w, h) => { d.el(w * .5, h * .72, 1.1, 1.1, '#24489a'); d.el(w * .5, h * .72, .95, .95, '#2f6fc0'); d.t('WISKERÍA', w * .5, h * .72, .36, '#ffffff', { wt: '900', mw: 1.7, lit: '#a8d8ff' }); } }),
  viejo24: T('#dcd8cc', 2, 'hierro', '#c4beae', ['ropa', 'sh', 'sh'], [[0, .36, 'DOÑA ROSA', '#17171b', '#ffffff', 'COMIDAS']], { su: 2, q: (d, w, h) => { d.f(0, h - .5, w, .5, '#8a8c8e'); for (let q = 0; q < w; q += .9) d.f(q, h - 1, .05, 1, '#5a5c5e'); } }),
  plaza24: T('#eadfbe', 2, 'curvo', '#f0e8d0', ['comida', 'gr'], [[0, .6, 'DE LA PLAZA', '#24489a', '#ffffff', 'RESTAURANTE']], {}),
  gris24: T('#a8aaac', 1, 'marcos', '#e8e8e4', ['sh', 'pt'], [], { cor: '#8a4a34' }),
  ciaf: T('#26282c', 3, 'espejo', '#3f6fa8', ['medico', 'medico'], [[0, 1, 'CIAF', '#24489a', '#ffffff', 'EDUCACIÓN SUPERIOR']], { q: (d, w, h, y, hf) => { for (let k = 0; k < w * 12; k++) d.el(d.R() * w, y + hf * (1 + ((d.R() * 2) | 0)) - d.R() * .7, .12, .16, ['#2f6a2c', '#4f8a40', '#3f7a34'][(d.R() * 3) | 0]); } }),
  ciafV: T(V1, 3, 'banda', '#f6f5f0', ['medico'], [[0, 1, 'ADMISIONES', '#f0efea', '#24489a']], { vert: [.8, 'CIAF', '#24489a', '#ffffff'] }),
  bar24: T('#6a4a30', 1, 'marcos', '#8a8c90', ['bar'], [[0, 1, 'BAR', '#26262a', '#f0c82c']], { cor: '#8a4a34' }),
  oster: T('#cf9a3c', 3, 'marcos', '#a8583e', ['herra', 'tele'], [[0, 1, 'OSTER', '#f0c82c', '#17171b', 'SERVICIO TÉCNICO']], { m: 'lad' }),
  /* 25 a 26 */
  glauco: T('#f0f0ee', 1, 'espejo', '#c8a04a', ['optica', 'medico', 'medico', 'pt'], [[0, .5, 'GLAUCOMA', '#f0efea', '#24489a', 'OFTALMOLOGÍA'], [.52, .8, 'ÓPTICA', '#24489a', '#ffffff']], { m: 'mos', y0: 4 }),
  bl25: T(V1, 1, 'banda', '#e8e8e4', ['sh', 'medico'], [[.5, 1, 'CITOLOGÍAS', '#2f8a4a', '#ffffff']], {}),
  crema25: T('#eadfbe', 3, 'curvo', '#f0e8d0', ['gr', 'sh', 'gr'], [], { p: '#b8302a' }),
  negBl: T('#26262a', 2, 'marcos', V1, ['pt', 'sh'], [], { p: V1 }),
  palcafe: T(V1, 5, 'curvo', '#3f7ac0', ['comida', 'pt'], [[0, .7, 'PAL CAFÉ', '#5a3a24', '#f0e4c8']], {}),
  crema252: T('#e2d3a8', 1, 'hierro', '#c8242a', ['comida', 'ropa'], [[0, 1, 'MISCELÁNEA', '#c8242a', '#ffffff']], { faja: '#c8242a' }),
  celeny: T(V1, 5, 'curvo', '#f6f5f0', ['ropa', 'pt', 'sh'], [[0, .5, 'CELENY', '#c83a6a', '#ffffff', 'PELUQUERÍA']], {}),
  flores: T('#e8c23a', 4, 'hierro', '#df7838', ['matas'], [[0, 1, 'FLORISTERÍA', '#2f8a4a', '#ffffff']], {}),
  dulce: T('#eadfbe', 3, 'marcos', '#c8b48a', ['comida'], [[0, 1, 'DULCE AMOR', '#e8c23a', '#c83a6a', 'REPOSTERÍA']], {}),
  esq26: T('#e4d8bc', 3, 'hierro', '#5a3a24', ['comida', 'pt'], [[0, .7, 'CAFETERÍA', '#c8322a', '#f4e03a']], { q: (d, w, h, y, hf) => { for (let j = 0; j < 3; j++) for (let q = 0; q < w; q += .2) d.f(q, y + j * hf, .1, .85, '#4a2e1c'); } }),
  /* 26 a 27 */
  esq26o: T(V1, 1, 'marcos', '#3f7ac0', ['sh', 'comida', 'sh'], [[.36, .66, 'TIENDA', '#c8322a', '#ffffff']], { p: '#df7838', sh: '#3f7ac0', cor: '#3f7ac0' }),
  cr26n: T('#eadfbe', 2, 'marcos', '#f4eed8', ['gr', 'sh'], [], {}),
  hotel6: T('#eadfbe', 2, 'hierro', '#5a3a24', ['pt', 'comida'], [[.5, 1, 'HOTEL', '#17171b', '#f0c82c']], { vert: [.05, 'LA 6A', '#17171b', '#ffffff'] }),
  sony: T('#e8d07a', 1, 'hierro', '#8a6a3a', ['tele', 'pt'], [[0, 1, 'SONY · LG', '#24489a', '#ffffff', 'REPARACIÓN DE TELEVISORES']], { p: '#6a4630' }),
  esq27: T('#7a1c28', 1, 'marcos', '#eadfbe', ['tele', 'sh'], [[0, .6, 'REPUESTOS', '#f0efea', '#7a1c28']], { p: '#eadfbe' }),
  pana: T('#d8d4c8', 3, 'banda', '#e4e0d4', ['tele', 'herra'], [[0, 1, 'PANASONIC', '#24489a', '#ffffff', 'LG · SAMSUNG']], { su: 1.6 }),
  electro: T('#8a8c90', 2, 'espejo', '#a8aaac', ['tele', 'tele'], [[0, .5, 'ELECTRO 6', '#c8242a', '#ffffff'], [.5, 1, 'CONTROLES', '#24489a', '#f0c82c']], { m: 'mos' }),
  balcL: T('#b0613f', 2, 'curvo', '#eadfbe', ['sh', 'pt'], [], { m: 'lad' }),
  terra: T('#b8583c', 2, 'ciego', '', ['sh', 'pt'], [], { q: (d, w, h, y) => { for (let q = 0; q < w; q += .3) d.f(q, y, .14, h - y, 'rgba(0,0,0,.16)'); d.gl(w * .2, y + 1.2, w * .6, 1.3, g(.7)); d.bars(0, 0, w, 2.5, '#17171b', .16); } }),
  /* 27 a 28 */
  apostar: T('#8e9094', 1, 'marcos', '#a8aaac', ['tele', 'pt'], [[0, .62, 'APOSTAR', '#c8242a', '#ffffff', 'CHANCE Y GIROS']], { m: 'pie', dc: '#2f8a4a', q: (d, w, h) => d.bars(0, h - .8, w, .8, '#5a5c60', .2) }),
  vt27: T('#7a1c28', 0, '', '', ['tele'], [[0, 1, '27-06', '#f0efea', '#7a1c28']], {}),
  esq27o: T('#ecd98a', 1, 'marcos', V1, ['sh', 'comida', 'sh'], [[.36, .66, 'GRANERO', '#2f8a4a', '#ffffff']], { faja: '#3f9a5a', q: (d, w) => d.f(0, -1.2, w, 1.8, '#26262a') }),
  bw: T('#6a8a84', 1, 'marcos', '#c4d4d0', ['bar', 'pt'], [[0, 1, 'BLACK & WHITE', '#17171b', '#ffffff', 'BARBER SHOP']], {}),
  troq: T('#eadfbe', 1, 'marcos', '#3f7ac0', ['herra', 'sh'], [[0, 1, 'TROQUELADOS', '#24489a', '#ffffff']], { cor: '#3f7ac0' }),
  parqC: T('#a8583e', 0, '', '', ['autos', 'autos'], [[0, 1, 'PARQUEADERO CUBIERTO', '#f0c82c', '#17171b', 'DÍA · NOCHE · MES']], { m: 'lad' }),
  dg: T('#b8664a', 1, 'marcos', V1, ['pt', 'herra', 'pt'], [[.3, .7, 'DG', '#17171b', '#ffffff']], { m: 'mos', cor: '#8a4a34', dc: V1 }),
  rosad: T('#26262a', 2, 'curvo', '#e2a4ac', ['pt', 'sh'], [], { p: V1 }),
  acry: T('#26262a', 0, '', '', ['herra', 'herra'], [[0, 1, 'ACRÍLICOS', '#17171b', '#f0efea', '27-60']], { q: (d, w) => d.bars(0, 0, w, 2.4, '#a8aaac', .2) }),
  blLad: T('#b0613f', 3, 'espejo', V1, ['sh', 'pt'], [], { m: 'lad', p: V1 }),
  /* 28 a 30 */
  exq28: T('#b0613f', 2, 'marcos', V1, ['comida', 'comida', 'sh'], [[0, .66, 'PANADERÍA', '#5a3a24', '#f0e4c8']], { m: 'lad' }),
  alumAz: T('#3f7ac0', 0, '', '', ['herra', 'herra'], [[0, 1, 'ALUMINIOS DEL RISARALDA', '#24489a', '#ffffff']], {}),
  alumBl: T(V1, 1, 'marcos', '#a8aaac', ['herra', 'sh'], [[0, 1, 'ALUMINIOS', '#24489a', '#ffffff', 'VENTANERÍA']], {}),
  rosBl: T('#ecc4be', 1, 'marcos', V1, ['pt', 'sh'], [], { q: (d, w) => d.bars(.2, 0, w - .4, 2.2, '#f4f4f0', .16) }),
  dis: T(V1, 1, 'marcos', '#7a1c28', ['herra'], [[0, 1, 'DISEÑOS', '#7a1c28', '#ffffff']], {}),
  blG5: T(V1, 4, 'banda', '#a8aaac', ['pt', 'sh'], [], {}),
  dyd: T('#eadfbe', 1, 'marcos', '#a8aaac', ['herra', 'herra'], [[0, 1, 'D&D ALUMINIOS', '#24489a', '#ffffff']], { cor: '#a8aaa6' }),
  lad4: T('#d2b48a', 3, 'banda', '#dcc29c', ['sh', 'pt'], [], { m: 'lad' }),
  almena: T('#a4a6a2', 0, '', '', ['bar', 'pt'], [[0, .6, 'BAR LA 28', '#2f6a4a', '#f0efea']], { dc: V1, q: (d, w, h) => { for (let q = 0; q < w; q += 1.2) d.f(q, h - .5, .6, .5, '#2f6a4a'); } }),
  ladAz: T('#a8583e', 2, 'marcos', '#2f6fc0', ['herra'], [[0, 1, 'VIDRIOS', '#2f6fc0', '#ffffff']], { m: 'lad' }),
  efecty: T(V1, 1, 'marcos', '#d8d8d4', ['tele', 'sh'], [[0, .5, 'EFECTY', '#f0c82c', '#17171b'], [.5, 1, 'SERVIENTREGA', '#2f8a4a', '#ffffff']], {}),
  imag: T(V1, 1, 'marcos', '#d8d8d4', ['medico', 'pt'], [[0, .7, 'IMÁGENES', '#24489a', '#ffffff', 'DIAGNÓSTICAS']], {}),
  pesca: T('#cf9a3c', 2, 'curvo', V1, ['herra', 'sh'], [[0, 1, 'TODO EN ARTÍCULOS PARA PESCA', '#24489a', '#f0c82c']], { sh: '#6a4630' }),
  piedBl: T('#e4e2da', 1, 'marcos', '#a8aaac', ['sh', 'pt'], [], { m: 'pie' }),
  cielo: T(V1, 2, 'curvo', '#e8e8e4', ['ropa'], [[0, 1, 'CIELO', '#7a1c28', '#ffffff', 'SPA']], {}),
  d3: T('#8a5a38', 1, 'marcos', '#c89a6a', ['herra'], [[0, 1, '3D DESIGN', '#17171b', '#f0c82c']], { q: (d, w) => d.bars(0, 0, w, 2.4, '#26262a', .16) }),
  parq29: T('#e8c23a', 0, '', '', ['autos', 'autos'], [[0, 1, 'PARQUEADERO', '#17171b', '#f0c82c']], { q: (d, w) => d.bars(0, 0, w, 2.5, '#e8e8e4', .18) }),
  bee: T('#7a8ca0', 2, 'marcos', V1, ['pt', 'medico'], [[0, 1, 'BEE HOTEL', '#f0c82c', '#17171b']], { q: (d, w, h) => { const x = w * .5, y = h - 1.3; for (let k = 0; k < 4; k++) d.f(x - .5 + k * .25, y - .3, .25, .6, k % 2 ? '#17171b' : '#f0c82c'); d.el(x - .1, y + .42, .28, .2, '#e8f0f4'); d.el(x + .25, y + .42, .28, .2, '#e8f0f4'); } }),
  blackC: T('#3a3c40', 2, 'marcos', '#a8aaac', ['comida'], [[0, 1, 'BLACK COFFEE', '#17171b', '#e8d8b8']], {}),
  mader: T('#e2a4ac', 2, 'marcos', V1, ['herra', 'sh'], [[0, 1, 'MADERAS', '#6a4630', '#f0e4c8']], { p: '#a8583e' }),
  demo: T(V1, 1, 'marcos', '#24489a', ['herra', 'herra'], [[0, 1, 'DEMO PINTURAS', '#24489a', '#f0c82c']], { faja: '#f0c82c' }),
  verde4: T('#c0dcb8', 3, 'hierro', '#2f7a4a', ['pt', 'sh'], [], {}),
  orto29: T('#8a8c90', 1, 'marcos', '#c4c6c8', ['zapatos', 'medico'], [[0, 1, 'CASA ORTOPÉDICA', '#2458b0', '#ffffff']], {}),
  gris5: T('#7a92a8', 4, 'banda', V1, ['sh', 'pt'], [], {}),
  batidos: T('#b8583c', 0, '', '', ['comida', 'sh'], [[0, 1, 'BATIDOS NATURALES', '#2f8a4a', '#f4e03a', '29-56']], { sh: '#26262a' }),
  tinto: T('#a4a6a8', 1, 'marcos', V1, ['comida'], [[0, 1, 'TINTO', '#f0c82c', '#5a3a24', 'CAFÉ']], {}),
  alu30: T('#7a8ca0', 1, 'marcos', V1, ['herra', 'herra'], [[0, 1, 'ALUMINIOS', '#f0efea', '#24489a']], {}),
  verd30: T('#2d5b48', 1, 'marcos', V1, ['sh', 'pt'], [], { sh: '#26262a', p: V1 })
};
/* carros parqueados al sur, dejando libres las esquinas y los portones */
const parq = (x0, x1, cr, o) => { const L = []; for (let x = x0, k = 0; x < x1; x += 6.2 + (k * 5 % 4) * 1.3, k++) if (!cr.some(c => Math.abs(c - x) < 12) && (k * 7) % 10 < 7) L.push([x, o, 0, k % 6 === 3 ? 1 : 0]); return L; };
const motos = n => ({ motos: n, dens: () => 0 });

/* ───────── de la calle 24 a la 27 ───────── */
const CF = [2194, 2286, 2378, 2475];
export const C6F = tramo({
  id: 'c6-f', cra: 6, x0: 2189.6, x1: 2470.6, HW: 2.55, corr: [[2194, -.3], [2286, -.1], [2378, 0], [2466, .1], [2475, .3]], semilla: 6600, esp: ESP, vario: 1, tono: .98, postes: N, comercio: 1, anden: 4, vecino: true, motor: motos([3, 2, 3]), lienzo: [4096, 2048],
  cruces: [[2194, 'Cl. 27', { cebra: 'b' }], [2286, 'Cl. 26', { cebra: 'b' }], [2378, 'Cl. 25', { cebra: 'b' }], [2475, 'Cl. 24']], flechas: [[2360, .8], [2268, .8], [2452, .4]],
  casas: [
    /* norte, de la 24 a la 25 */
    [N, 2456.1, 2469.1, e('alitas', 4, 13, V1)], [N, 2450.1, 2455.1, e('alitas', 4, 13, V1)], [N, 2425.6, 2447.2, e('guayabal', 12, 36, '#ecebe6')], [N, 2415.1, 2425.7, e('guayabal', 12, 36, '#ecebe6')], [N, 2396.1, 2404.6, e('ciaf', 4, 13, '#26282c')], [N, 2390.3, 2396.3, e('bar24', 2, 7, '#6a4a30')], [N, 2382.6, 2390.1, e('oster', 4, 13, '#cf9a3c')],
    /* sur, de la 24 a la 25 */
    [S, 2443.4, 2467.9, e('rosa24', 4, 13, '#e8b4ac')], [S, 2434.4, 2443.4, { n: 1, h: 4.6, w: '#a8583e', m: 'lad', g: 'vpv', rj: K.bl, dc: K.ca, teja: 1 }], [S, 2425.9, 2434.4, { n: 1, h: 4.6, w: '#a8583e', m: 'lad', g: 'vPv', rj: K.bl, pc: K.ca, teja: 1 }], [S, 2417.4, 2425.9, e('whisk', 2, 7.4, '#8ad0c4')],
    [S, 2402.4, 2417.4, e('viejo24', 3, 10.6, '#dcd8cc')], var_(S, 2382.9, 2402.4, [[2392.6, 2402.4, e('plaza24', 3, 10, '#eadfbe')], [2382.9, 2392.6, e('gris24', 2, 10, '#a8aaac')]]),
    /* norte, de la 25 a la 26 */
    [N, 2361, 2375.5, e('crema25', 4, 13, '#eadfbe')], [N, 2353, 2361, e('crema25', 4, 13, '#eadfbe')], [N, 2338.8, 2349.8, e('negBl', 3, 10, '#26262a')], [N, 2332.9, 2336.4, e('palcafe', 6, 18, V1, { and: 2 })], [N, 2328.9, 2332.9, e('palcafe', 6, 18, V1, { and: 2 })], [N, 2321.6, 2327.5, e('palcafe', 6, 18, V1)],
    [N, 2298.3, 2307.8, e('la26', 1, 4.4, '#7a7c78')], [N, 2291.3, 2298.3, e('la26', 1, 4.4, '#7a7c78')],
    /* sur, de la 25 a la 26 */
    [S, 2355.1, 2372, e('glauco', 2, 7.6, '#f0f0ee', { and: 1 })], [S, 2346.6, 2355.1, e('bl25', 2, 7.2, V1)], [S, 2338, 2346.5, { n: 1, h: 4, w: '#f0efea', g: 'vPv', pc: '#8a8c90', rj: K.go, conc: 1 }], [S, 2333, 2338, e('crema252', 2, 7.2, '#e2d3a8')], [S, 2323.5, 2333, e('crema252', 2, 7.2, '#e2d3a8')],
    var_(S, 2311.5, 2323.1, [[2318.5, 2323.1, e('celeny', 6, 18, V1)], [2311.5, 2318.5, e('celeny', 6, 18, V1)]]), [S, 2306, 2311.5, e('flores', 5, 15.6, '#e8c23a')], [S, 2303, 2306, e('flores', 5, 15.6, '#e8c23a')], [S, 2299, 2303, e('dulce', 4, 12.4, '#eadfbe')], [S, 2292.6, 2299, e('esq26', 4, 12.4, '#e4d8bc')],
    /* norte, de la 26 a la 27 */
    [N, 2274.1, 2281.1, e('cr26n', 3, 10, '#eadfbe')], [N, 2265.6, 2274.1, e('cr26n', 3, 10, '#eadfbe')], [N, 2249.8, 2265.8, { n: 2, h: 7.4, w: '#c0705a', zo: '#8a4a38', g: 'vpPv', u: 'BvB', bal: 'rej', rj: K.ne, pc: K.ca }], [N, 2246.1, 2250.1, e('terra', 3, 10, '#b8583c')], [N, 2237.6, 2246.1, e('terra', 3, 10, '#b8583c')],
    [N, 2232.6, 2237.6, { n: 1, h: 4.4, w: '#d2b48a', m: 'lad', g: 'pv', rj: K.ne }], [N, 2225.6, 2232.6, { n: 1, h: 4.4, w: '#d2b48a', m: 'lad', g: 'vPv', rj: K.ne, pc: '#8a8c90' }], [N, 2219.1, 2225.6, e('balcL', 3, 10, '#b0613f', { })], [N, 2214.1, 2219.1, { n: 2, h: 7.2, w: '#8a9a88', g: 'a', u: 'VV', av: A('MOTOS', '#26262a', '#f0c82c', 'TALLER') }],
    [N, 2207.1, 2214.1, e('oval', 2, 7, '#f2f1ec')], var_(N, 2197.6, 2207.1, [[2202.8, 2207.1, e('pana', 4, 12.4, '#d8d4c8')], [2197.6, 2202.8, e('electro', 3, 12.4, '#8a8c90')]]),
    /* sur, de la 26 a la 27 */
    [S, 2269.6, 2281.6, e('esq26o', 2, 7.2, V1)], [S, 2261.6, 2269.6, { n: 1, h: 4.6, w: '#f0efea', zo: '#3f7ac0', cen: '#3f7ac0', g: 'vpv', rj: K.bl, dc: '#3f7ac0' }], [S, 2254, 2261.6, { n: 1, h: 4.6, w: '#f0efea', zo: '#3f7ac0', cen: '#3f7ac0', g: 'vPv', rj: K.bl, pc: '#3f7ac0' }], [S, 2249.8, 2254.3, { n: 1, h: 4.4, w: '#f0efea', g: 'pv', av: A('MED', '#2f8a4a', '#ffffff') }],
    [S, 2239.5, 2250, { n: 1, h: 4.6, w: '#e8dcc0', g: 'vpv', dc: K.ca, teja: 1, rj: K.ca }], [S, 2231, 2239.5, { n: 1, h: 4.4, w: '#f0efea', zo: '#a8583e', zm: 'lad', g: 'cpc', graf: .6 }], [S, 2223.1, 2231.2, { n: 2, h: 7, w: '#b0613f', m: 'lad', g: 'pP', pc: '#3f7ac0', dc: '#3f7ac0', u: 'vv', rj: K.bl }],
    [S, 2219.1, 2223.1, e('hotel6', 3, 10, '#eadfbe')], [S, 2212.6, 2219.1, e('hotel6', 3, 10, '#eadfbe')], [S, 2204.6, 2212.6, e('sony', 2, 7.4, '#e8d07a')], [S, 2197.5, 2205, e('esq27', 2, 7.2, '#7a1c28', { and: 1 })]
  ],
  libres: [[N, 2405, 2411.6, e('ciafV', 4, 13, V1), 4.2, 10], [N, 2310, 2321, { n: 1, h: 4.2, w: '#f0efea', zo: '#b8302a', g: 'apv', teja: 2, av: A('FRITANGA', '#c8322a', '#f4e03a') }, 4.4, 8], [N, 2288.6, 2291, { n: 1, h: 4.4, w: '#e8c23a', g: '.' }, 5.6, 5]],
  parqueados: parq(2204, 2462, CF, -1.55), trafico: [[.95, .16, .3]], puestos: [[S, 2456, '#c8322a']], exhibe: [[N, 2461, 2, 'tablero', '#df7838'], [S, 2308, 1.4, 'frutas'], [S, 2207, 1.2, 'tablero', '#e8c83a']],
  /* los dos mangos del parqueadero La 26 */
  prep: X => { for (const [x, o, h] of [[2295, 11, 8], [2304, 12.5, 9]]) { const p = X.ctx.pt(X.s(x), o); arbol(p[0], p[1], h, 'mango', { z: gt(p[0], p[1]) + .1 }); } },
  piezas: X => { empate(X, 2469.4, [.24, .24, .235]); andenes6(X, [[N, 2456.3, 2469, 3.6, .8, '#df7838'], [S, 2443.6, 2467.7, 3.7, .8, '#8a6a50'], [S, 2299.2, 2302.8, 3.1, .9, '#e8c23a'], [S, 2355.3, 2371.8, 3.8, .7, '#c8a04a']]);
    /* la reja negra del antejardín del Guayabal */
    const { c, s } = X, ne = [.08, .08, .09]; for (let q = s(2412.4); q < s(2447); q += 1.5) { const F = c.marcoEje(q, 5), z = gt(F.a[0], F.a[1]) + c.ZA; caja(c.BL, F, 0, 1.51, -.1, .1, z - .1, z + .35, [.66, .36, .26]); for (let u = .06; u < 1.5; u += .2) caja(c.BL, F, u, u + .03, -.015, .015, z + .35, z + 2, ne); caja(c.BL, F, 0, 1.51, -.02, .02, z + 1.9, z + 1.95, ne); } }
});

/* ───────── de la calle 27 a la 30 ───────── */
const CG = [1915, 2009, 2098, 2194];
export const C6G = tramo({
  id: 'c6-g', cra: 6, x0: 1910.6, x1: 2189.6, lot1: 2188.8, HW: 2.55, corr: [[1915, 0], [2098, .1], [2110, .7], [2128, .7], [2140, 0], [2194, -.3]], semilla: 6700, esp: ESP, vario: 1, tono: .98, postes: N, comercio: 1, anden: 4, motor: motos([3, 3, 2]), lienzo: [4096, 2048], salta: [[N, 2103.5, 2114]],
  cruces: [[1915, 'Cl. 30', { cebra: 'b', solo: 1 }], [2009, 'Cl. 29', { cebra: 'b' }], [2098, 'Cl. 28', { cebra: 'b' }], [2194, 'Cl. 27', { cebra: 'b', solo: -1 }]], flechas: [[2176, .8], [2080, .8], [1990, .8]],
  casas: [
    /* norte, de la 27 a la 28 */
    [N, 2185, 2190.5, e('vt27', 1, 4.4, '#7a1c28')], [N, 2179, 2185, e('apostar', 2, 7.4, '#8e9094')], [N, 2173, 2179, { n: 2, h: 7.2, w: '#f0efea', zo: '#a89c88', zm: 'pie', g: 'pv', u: 'vv', rj: K.ne }], [N, 2164.5, 2173, { n: 2, h: 7.2, w: '#f0efea', zo: '#a89c88', zm: 'pie', g: 'vP', u: 'vV', rj: K.ne, pc: '#8a8c90' }],
    [N, 2155.5, 2164.5, e('troq', 2, 7, '#eadfbe')], [N, 2147.6, 2155.5, e('parqC', 1, 5, '#a8583e')], var_(N, 2139, 2147.6, [[2143.4, 2147.6, { n: 2, h: 7, w: '#e8c96a', g: 'pc', u: 'b', bal: 'rej', teja: 1 }], [2139, 2143.4, e('dg', 2, 7, '#b8664a')]], { teja: 1 }), [N, 2130.3, 2135.8, e('dg', 2, 7, '#b8664a')],
    [N, 2121.9, 2129.9, e('acry', 1, 4.6, '#26262a')], var_(N, 2113, 2122, [[2117.6, 2122, e('rosad', 3, 13, '#26262a')], [2113, 2117.6, e('blLad', 4, 13, '#b0613f')]]),
    /* sur, de la 27 a la 28 */
    [S, 2183, 2190, e('esq27o', 2, 7.2, '#ecd98a')], [S, 2171.5, 2183, e('esq27o', 2, 7.2, '#ecd98a')], [S, 2163.5, 2171.5, e('bw', 2, 7, '#6a8a84')], [S, 2156.3, 2163.8, e('bodega', 1, 6.4, '#3f7ab8')], [S, 2148, 2156.5, { n: 2, h: 7.2, w: '#c0705a', w2: '#ecd98a', g: 'pcp', u: 'BB', bal: 'rej', rj: K.bl, teja: 1 }],
    [S, 2143.1, 2148.1, { n: 2, h: 7, w: '#cf9a5a', m: 'bal', g: 'pv', u: 'B', bal: 'bal', rj: K.bl }], [S, 2137, 2143, { n: 2, h: 7, w: '#cf9a5a', m: 'bal', g: 'vP', u: 'B', bal: 'bal', rj: K.bl, pc: K.ca }], [S, 2132.1, 2137.1, e('mural', 2, 7, '#1c1c20')], [S, 2126, 2132.1, { n: 2, h: 7, w: '#3f7ac0', g: 'pv', u: 'vv', rj: K.bl }],
    [S, 2118.8, 2126.3, { n: 1, h: 4.6, w: '#f0efea', zo: '#2f8a4a', g: 'vpv', dc: '#2f8a4a', rj: '#2f8a4a', teja: 1, num: '27-65' }], [S, 2112.3, 2118.8, { n: 1, h: 4.6, w: '#f0efea', zo: '#2f8a4a', g: 'pv', dc: '#2f8a4a', rj: '#2f8a4a', teja: 1 }], [S, 2103.9, 2111.9, { n: 2, h: 7, w: '#7a8a5a', g: 'aa', u: 'VV', av: A('DON JUAN', '#17171b', '#f0c82c', 'ESTANCO') }],
    /* norte, de la 28 a la 29 */
    [N, 2068, 2075.5, e('alumAz', 1, 4.8, '#3f7ac0')], [N, 2062, 2068, { n: 2, h: 7, w: '#b8302a', g: 'pc', u: 'vv', rj: K.bl }], [N, 2054, 2058, e('almena', 1, 5, '#a4a6a2')], [N, 2046, 2054, e('almena', 1, 5, '#a4a6a2')], [N, 2041.5, 2046, e('ladAz', 3, 10, '#a8583e')], [N, 2037.5, 2041.5, e('efecty', 2, 6.8, V1)], [N, 2031.6, 2037.1, e('efecty', 2, 6.8, V1)],
    var_(N, 2022, 2032, [[2027, 2032, e('imag', 2, 6.8, V1)], [2022, 2027, { n: 1, h: 6.8, w: '#4ab04a', g: 'vp', rj: K.gr, num: '28-76' }]]), [N, 2013.5, 2022, { n: 1, h: 4.8, w: '#e8b4ac', g: 'vpv', dc: K.ca, rj: K.ca, teja: 1, desc: 1 }],
    /* sur, de la 28 a la 29 */
    [S, 2082.1, 2095.6, e('exq28', 3, 10, '#b0613f', { and: 1 })], [S, 2075, 2082, e('exq28', 3, 10, '#b0613f')], [S, 2070.5, 2075, { n: 2, h: 7, w: '#f0efea', g: 'pc', u: 'B', bal: 'rej', rj: K.bl, perg: 1 }], [S, 2065.5, 2070.5, { n: 2, h: 7, w: '#f0efea', zo: '#b8302a', g: 'pc', u: 'V', perg: 1 }], [S, 2061.5, 2065.5, e('rosBl', 2, 7, '#ecc4be')], [S, 2057.5, 2061.5, e('rosBl', 2, 7, '#ecc4be')],
    [S, 2051.5, 2057.5, e('dis', 2, 7.4, V1)], [S, 2045, 2051.5, e('blG5', 5, 15.6, V1)], [S, 2040.5, 2045, e('dyd', 2, 7.4, '#eadfbe')], [S, 2035.5, 2040.5, e('dyd', 2, 7.4, '#eadfbe')], [S, 2029.6, 2035.5, e('lad4', 4, 13, '#d2b48a')], var_(S, 2018, 2029.6, [[2024.6, 2029.6, { n: 1, h: 6.8, w: '#eadfbe', g: 'vp', cen: '#b8302a' }], [2018, 2024.6, { n: 2, h: 6.8, w: '#e4e4e0', g: 'cc', sh: '#26262a', u: 'VV' }]], { teja: 1 }),
    /* norte, de la 29 a la 30 */
    [N, 1993.6, 2000.6, e('pesca', 3, 10, '#cf9a3c')], [N, 1987.9, 1993.4, e('pesca', 3, 10, '#cf9a3c')], [N, 1984.6, 1987.6, e('cielo', 3, 10, V1)], [N, 1980.1, 1984.6, e('cielo', 3, 10, V1)], [N, 1962.1, 1976.2, e('parq29', 1, 4.4, '#e8c23a')], [N, 1957.6, 1962.1, e('parq29', 1, 4.4, '#e8c23a')], [N, 1951.6, 1957.6, e('demo', 2, 7.4, V1)], [N, 1946.1, 1951.6, e('demo', 2, 7.4, V1)], [N, 1941.1, 1946.1, e('demo', 2, 7.4, V1)], [N, 1938.3, 1941.3, e('verde4', 4, 13, '#c0dcb8')], [N, 1930.4, 1938, e('batidos', 1, 4.8, '#b8583c')],
    [N, 1926, 1930.4, e('tinto', 2, 7, '#a4a6a8')], [N, 1920.5, 1926, e('verd30', 2, 7, '#2d5b48')],
    /* sur, de la 29 a la 30 */
    [S, 1994.5, 2002, e('piedBl', 2, 7.4, '#e4e2da')], [S, 1990.5, 1994.5, { n: 2, h: 7.4, w: '#6a8ab0', g: 'p', u: 'v', desc: 1 }], [S, 1985.7, 1990.6, { n: 2, h: 7.4, w: '#6a8ab0', g: 'cp', u: 'vv', desc: 1 }], [S, 1977.5, 1986, { n: 3, h: 10, w: '#f0efea', g: 'pP', u: 'BB', bal: 'rej', rj: K.ne }],
    [S, 1969.5, 1977.5, { n: 2, h: 7.2, w: '#d87a4a', m: 'lad', g: 'pcv', u: 'VV', rj: K.bl }], [S, 1960.8, 1969.3, e('bee', 3, 10.4, '#7a8ca0', { and: 3 })], [S, 1952.6, 1960.6, e('blackC', 3, 10, '#3a3c40')], [S, 1944.5, 1952.6, e('mader', 3, 10, '#e2a4ac')], [S, 1935.8, 1944.3, e('orto29', 2, 7.4, '#8a8c90')], [S, 1927.6, 1935.6, e('gris5', 5, 15.6, '#7a92a8')], [S, 1919.5, 1927.5, e('alu30', 2, 7.4, '#7a8ca0')]
  ],
  libres: [[N, 2076, 2092.6, e('alumBl', 2, 7, V1, { lado: 1 }), 4.6, 9], [N, 2058.2, 2061.8, { n: 1, h: 4.4, w: '#a4a6a2', g: 'P', pc: '#2f6a4a' }, 4.4, 8], [N, 1976.4, 1979.9, e('d3', 2, 7, '#8a5a38'), 4.6, 9]],
  parqueados: parq(1926, 2182, CG, -1.55), trafico: [[.95, .14, .3]], puestos: [[S, 2087, '#e8c23a', 4]], exhibe: [[N, 1944, 1.4, 'tablero', '#f0c82c'], [N, 1933, 1.4, 'tablero', '#2f8a4a'], [S, 1940, 1.4, 'sillas'], [N, 1996, 1.4, 'tablero', '#e8c83a']],
  piezas: X => andenes6(X, [[S, 2075.4, 2095.2, 3.7, .7, '#8a4a34'], [N, 2068.2, 2075.3, 3.2, .8, '#24489a'], [S, 1936, 1944.1, 3.4, .9, '#2458b0'], [N, 1988.1, 2000.4, 3.7, .8, '#f0efea']])
});
