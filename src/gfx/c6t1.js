/* Carrera 6.ª de Pereira, tramo 1: del Viaducto a la calle 17. Street View de julio de 2019 (calles 12 a 17), marzo y abril de 2024.
   · Del Viaducto a la 12: el quiosco de los loros, los muros pintados, el hotel de las ofertas y el Portofino; al norte, el muro de baranda roja de la rampa.
   · De la 12 a la 14: PAVCO, el parqueadero de malla, Sus Cortinas, Textiles Paola, la reparadora de calzado, la sastrería y la estación Viaducto del Megabús.
   · De la 14 a la 17: la cuadra de las telas (Comertex, Insutex, Cecortex, Aby, Retaltex, Cojar), los billares Copacabana, las casas de novias, Super Buñuelo,
     San Marcos, Kio Telas, el Atelier de balcones, la arcada de la Botica de la Piel y la plazoleta de la torre de la calle 17.
   La calzada es el carril de concreto del Megabús, de un solo sentido hacia el occidente, con andenes de adoquín y palmas en el costado sur.
   Estimado: alturas en metros, el fondo de las casas que el mapa no trae, los letreros ilegibles (van por su oficio) y el largo exacto de cada frente. */
import { tramo, A, N, S, K, rgb, enF, caja, gt } from './carreras78.js';
import { W } from '../world.js';
import { findBld } from './landmarks.js';
import { pCiego, fondo } from './c78t3b.js';
import { alm, var_, palmas, andenes6, soloBus, cuadricula } from './c6comun.js';

/* el quiosco amarillo de los loros */
function pLoros(d, w, h) { fondo(d, w, h, '#e8c23a'); d.f(0, 0, w, .5, '#2f8a4a'); for (let k = 0; k < 4; k++) { const x = w * (k + .5) / 4, y = h * .5, c = ['#c8322a', '#2f6fb8', '#3f9a4a', '#d8542a'][k]; d.poly([[x - .16, y - .7], [x + .1, y - .75], [x + .24, y + .35], [x - .2, y + .4]], c); d.el(x, y + .5, .24, .24, c); d.poly([[x + .18, y + .58], [x + .42, y + .42], [x + .18, y + .38]], '#1c1c20'); d.el(x + .06, y + .56, .05, .05, '#ffffff'); d.poly([[x - .1, y + .2], [x + .16, y - .5], [x - .05, y - .6]], '#e8a83a'); } d.f(0, h - .25, w, .25, '#8a4a34'); }
/* el muro azul con la mujer morada */
function pMujer(d, w, h) { fondo(d, w, h, '#2f6fb0'); d.graf(.2, .2, w * .45, h - .8, 3); const x = w * .74, y = h * .55; d.el(x - .1, y + .1, .95, 1.25, '#2a1a4a'); for (let k = 0; k < 7; k++) d.el(x - .9 + k * .28, y + 1 - Math.abs(k - 3) * .12, .3, .3, ['#5a2a8a', '#8a4ab0', '#3a1a5a'][k % 3]); d.el(x, y, .6, .8, '#9a5ac0'); d.el(x - .22, y + .12, .13, .07, '#f4f0fa'); d.el(x + .24, y + .12, .13, .07, '#f4f0fa'); d.el(x - .22, y + .12, .05, .06, '#17171b'); d.el(x + .24, y + .12, .05, .06, '#17171b'); d.el(x + .02, y - .38, .2, .08, '#c83a6a'); d.poly([[x - .3, y - .7], [x + .3, y - .7], [x + .75, 0], [x - .75, 0]], '#7a3aa0'); for (let k = 0; k < 6; k++) d.el(x + 1 + d.R() * .5, .5 + d.R() * (h - 1), .16, .16, ['#e8c23a', '#e08aa8'][k % 2]); }
/* San Marcos: volado de madera sobre vitrinas negras */
const pMarcos = alm({ c: '#f0efea', f: 1, u: 'marcos', a: '#6a4630', p: '#17171b', y0: 4.1, v: ['novias', 'ropa', 'novias', 'pt'], dc: '#26262a', L: [[0, .45, 'BOUTIQUE DEL AMOR', '#c8242a', '#ffffff'], [.5, .95, 'SAN MARCOS', '#e8e4da', '#3a2a1c', '15-61']], q: (d, w, h, y) => { for (let q = 0; q < w; q += .28) d.f(q, y, .24, .85, ['#8a5a38', '#7a4e30', '#946240'][(q * 7 | 0) % 3]); } });
/* la arcada gris de lunetos de la Botica de la Piel */
function pArcada(d, w, h) { fondo(d, w, h, '#a4a5a3'); const n = Math.max(1, Math.round(w / 3.4)), m = w / n; for (let k = 0; k < n; k++) { const x = m * (k + .5), r = m * .38; d.f(x - r, 0, r * 2, 3.1, '#2a2c2e'); d.el(x, 3.1, r, r * .8, '#2a2c2e'); d.f(x - r * .9, 0, r * 1.8, 2.5, k % 2 ? '#d8dcd8' : '#3f7a5a'); d.lit(x - r, 0, r * 2, 2.9, 'rgba(240,248,240,.7)'); d.gl(x - r * .7, 5.6, r * 1.4, 1.3, { c0: '#73858f', c1: '#26323a', m: r * .7, fr: '#e8e8e4' }); d.el(x, 6.9, r * .7, r * .5, '#3a464e'); d.f(m * k, -1.2, .45, h, '#b8b9b6'); } d.f(0, 4.5, w, .3, '#8a8b89'); d.f(0, h - .4, w, .4, '#8a8b89'); d.f(w * .1, 4, w * .8, .5, '#f0efea'); d.t('BOTICA DE LA PIEL', w / 2, 4.25, .36, '#2f6a4a', { wt: '900', mw: w * .74, lit: '#c8f0d8' }); }
/* la torre crema de la calle 17 vista desde abajo: columna de balcones curvos y franjas de ladrillo */
function pTorre(d, w, h) { fondo(d, w, h, '#e4d8b8'); const n = Math.round((h - 4) / 2.75), hf = (h - 4) / n; for (let j = 0; j < n; j++) { const y = 4 + j * hf; d.f(0, y, w, .34, '#a85a3e'); d.gl(w * .08, y + .85, w * .3, 1.35, { c0: '#73858f', c1: '#26323a', m: w * .15, fr: '#e8e4d8', lit: d.R() < .4 ? 'rgba(255,220,160,.6)' : null }); d.g(w * .5, y + .5, w * .42, hf - .7, '#2c3238', '#5a6066'); for (let k = 0; k < 10; k++) { const s = .7 + .3 * Math.sin((k + .5) / 10 * 3.14); d.f(w * .47 + w * .048 * k, y + .3, w * .05, .85, `rgb(${236 * s | 0},${226 * s | 0},${200 * s | 0})`); } if (d.R() < .4) d.lit(w * .5, y + 1.2, w * .4, hf - 1.5, 'rgba(255,226,180,.6)'); } d.f(0, h - .8, w, .8, '#a85a3e'); d.f(0, -1.2, w, 5.1, '#8a4a34'); for (let y = 0; y < 3.9; y += .1) d.f(0, y, w, .016, 'rgba(240,220,200,.3)'); d.gl(.3, 0, w - .6, 2.8, { c0: '#8a8478', c1: '#3a3630', m: 1.2, fr: '#26262a', lit: 'rgba(255,236,200,.8)' }); }

const T = (c, L, o) => alm(Object.assign({ c, f: 2, v: ['telas', 'telas'], L }, o || {})), e = (esp, n, h, w, x) => Object.assign({ esp, n, h, w, and: 3, lm: '', ln: n }, x || {});
const ESP = {
  loros: pLoros, mujer: pMujer, marcos: pMarcos, arcada: pArcada, torre: pTorre, graf: pCiego('#c4bca8', 1), azulCiego: pCiego('#8a9ab0'),
  oferta: alm({ c: '#c8322a', f: 0, v: ['pt'], dc: '#26262a', L: [[0, 1, 'HOTEL', '#c8242a', '#f4e03a', 'OFERTA']] }),
  hotel: alm({ c: '#9a9b99', f: 2, u: 'curvo', a: '#a8a9a6', p: '#7a7b79', v: ['sh', 'pt', 'sh'], vert: [.78, 'HOTEL', '#17171b', '#c8242a'], q: (d, w, h, y, hf) => { for (let j = 0; j < 2; j++) for (let q = w * .05; q < w * .35; q += .3) for (let r = 0; r < 4; r++) d.f(q, y + j * hf + 1 + r * .3, .2, .2, '#3a3c3e'); } }),
  portofino: alm({ c: '#f2f2ef', f: 4, u: 'curvo', a: '#2f6fc0', p: '#e8e8e4', v: ['comida'], L: [[0, 1, 'PORTOFINO', '#24489a', '#ffffff']] }),
  pavco: alm({ c: '#e8e8e4', f: 1, u: 'banda', a: '#24489a', v: ['herra', 'herra', 'sh'], L: [[0, .62, 'PAVCO', '#24489a', '#ffffff', 'TUBERÍAS'], [.64, 1, 'FERRETERÍA', '#e8c23a', '#24489a']] }),
  mosaico: alm({ c: '#b8664a', f: 3, u: 'marcos', a: '#e8d8b0', p: '#7a9a80', v: ['pt', 'mu', 'pt'], dc: '#f0efea', q: (d, w) => { for (let q = 0; q < w * 26; q++) d.f(d.R() * w, d.R() * 3.5 - .2, .24, .16, ['#6a8a70', '#8ab094', '#5a7a62', '#a4b8a4'][(d.R() * 4) | 0]); } }),
  techado: alm({ c: '#2a2c2e', f: 0, v: ['autos', 'autos'], cor: '#e8c23a', L: [[.1, .9, 'PARQUEADERO', '#e8c23a', '#17171b']] }),
  cortinas: alm({ c: '#e8e4da', f: 2, u: 'marcos', a: '#4ab0a4', v: ['telas', 'telas'], faja: '#4ab0a4', L: [[0, 1, 'SUS CORTINAS', '#3aa898', '#ffffff', 'PERSIANAS · TAPETES']] }),
  bandas13: T('#e8dcb8', [], { f: 3, u: 'banda', a: '#f0e8cc', p: '#f0efea', v: ['sh', 'herra'], L: [[.45, 1, 'MOTOS', '#26262a', '#f0efea']] }),
  retiro: alm({ c: '#f2f2ef', f: 2, u: 'espejo', a: '#d8dce0', p: '#ecebe6', v: ['mu', 'pt', 'mu'], dc: '#6a4630', q: (d, w) => d.bars(0, 0, w, 2.2, '#17171b', .16) }),
  paola: alm({ c: '#b0613f', m: 'lad', f: 2, u: 'marcos', a: '#f0efea', p: '#f0efea', v: ['telas', 'telas', 'pt', 'telas'], dc: '#7a1c20', L: [[0, .7, 'TEXTILES PAOLA', '#24489a', '#ffffff', 'TELAS PARA EL HOGAR']], q: (d, w) => d.f(0, -1.2, w, 1.45, '#7a1c28') }),
  carpa: alm({ c: '#f0efea', f: 0, v: ['comida', 'comida'], cor: '#2a2c30', L: [[.1, .9, 'RESTAURANTE', '#26262a', '#f0e4c8']] }),
  cremaCl13: alm({ c: '#e2d3a8', f: 2, u: 'vidrio', a: '#e8e0c4', v: ['sh', 'pt'], }),
  tejad: alm({ c: '#b8302a', f: 0, v: ['sh', 'pt'], cor: '#24489a' }),
  estPark: alm({ c: '#b0613f', m: 'lad', f: 0, p: '#e8c23a', v: ['autos'], L: [[0, 1, 'PARQUEADERO', '#e8c23a', '#17171b', 'ESTACIÓN']] }),
  sastre: alm({ c: '#f0efea', f: 1, u: 'marcos', a: '#d8d4c8', v: ['ropa', 'pt'], cor: '#b8302a', L: [[0, .7, 'SASTRERÍA', '#b8302a', '#ffffff', 'ARREGLOS']] }),
  ladNar: alm({ c: '#d87a4a', m: 'lad', f: 1, u: 'marcos', a: '#f0efea', v: ['sh', 'pt'] }),
  crema3: alm({ c: '#e8dcb8', f: 2, u: 'banda', a: '#f0e8cc', v: ['sh', 'sh'] }),
  calzado: alm({ c: '#eadfbe', f: 1, u: 'hierro', a: '#2f7a4a', p: '#eadfbe', v: ['pt', 'zapatos', 'pt'], dc: '#2f7a4a', L: [[0, 1, 'REPARACIÓN TÉCNICA DE CALZADO', '#f4f0e0', '#2f6a3a']] }),
  vino: alm({ c: '#7a1c28', f: 1, u: 'marcos', a: '#f0efea', p: '#f0efea', v: ['ropa', 'ropa'], L: [[0, .6, 'FIESTAS Y GLOBOS', '#e08aa8', '#ffffff']], q: (d, w, h) => { for (let k = 0; k < 14; k++) d.el(w * .68 + d.R() * w * .28, 2.6 + d.R() * 1, .17, .2, ['#c83a4a', '#e8c23a', '#3f8fd0', '#e08aa8', '#3f9a5a'][k % 5]); } }),
  perg: alm({ c: '#a4a6a8', f: 1, u: 'banda', a: '#f0f0ee', v: ['sh', 'sh', 'sh'], sh: '#2a2a2e', q: (d, w, h) => { for (let q = .2; q < w; q += .5) d.f(q, h - .7, .14, .7, '#26262a'); } }),
  viejaAm: alm({ c: '#e8c23a', f: 0, p: '#e8c23a', v: ['pt', 'mu', 'pt'], dc: '#b8302a', cor: '#8a4a34', q: (d, w) => d.f(0, -1.2, w, 2.1, '#b8302a') }),
  aguam: alm({ c: '#b8dcb8', f: 2, u: 'arcos', a: '#3aa898', y0: 3.8, v: ['telas', 'ropa'], cor: '#3aa898', faja: '#3aa898', L: [[.1, .9, 'TELAS', '#f0efea', '#2f7a6a']] }),
  paisa: alm({ c: '#f0efea', f: 1, u: 'banda', a: '#e8c23a', v: ['comida', 'comida', 'comida'], faja: '#e8c23a', L: [[0, 1, 'EL PAISA', '#c8322a', '#f4e03a', 'RESTAURANTE']] }),
  comertex: alm({ c: '#f2f2ef', f: 2, u: 'marcos', a: '#d8d8d4', p: '#17171b', v: ['telas', 'telas'], L: [[0, 1, 'COMERTEX', '#17171b', '#ffffff', 'TELAS']] }),
  insutex: alm({ c: '#cf9a3c', f: 1, u: 'hierro', a: '#5a3a24', v: ['telas', 'telas'], cor: '#8a4a34', L: [[0, 1, 'INSUTEX', '#c8242a', '#ffffff', 'INSUMOS TEXTILES']] }),
  copa: alm({ c: '#a4a6a8', f: 3, u: 'curvo', a: '#c4c6c8', p: '#5a5e62', v: ['sh', 'pt', 'sh'], sh: '#f0efea', L: [[0, .75, 'BILLARES COPACABANA', '#24489a', '#ffffff']] }),
  cecor: alm({ c: '#ece4c4', f: 2, u: 'hierro', a: '#2f7a4a', v: ['telas'], L: [[0, 1, 'CECORTEX', '#2f7a4a', '#ffffff']] }),
  amar3: alm({ c: '#e8c23a', f: 2, u: 'hierro', a: '#f4f0dc', v: ['telas'], L: [[0, 1, 'RETAZOS', '#24489a', '#f4e03a']] }),
  rosaBl: alm({ c: '#e2a4ac', f: 3, u: 'banda', a: '#f4f3ee', p: '#df7838', v: ['telas', 'telas'], L: [[0, 1, 'TELAS Y ENCAJES', '#f0efea', '#c83a6a']] }),
  aby: alm({ c: '#a8d048', f: 2, u: 'banda', a: '#b8dc5a', v: ['telas', 'telas'], L: [[0, 1, 'TEXTILES ABY', '#f0efea', '#3f8a2a']] }),
  cort2: alm({ c: '#5a5e62', f: 2, u: 'marcos', a: '#c4c6c8', faja: '#2f6fc0', v: ['telas'], L: [[0, 1, 'CORTINAS', '#2f6fc0', '#ffffff']] }),
  lad5: alm({ c: '#a8583e', m: 'lad', f: 4, u: 'banda', a: '#b8684a', v: ['telas', 'telas'], L: [[0, 1, 'TEXTILES', '#f0c82c', '#17171b', 'POR METRO Y POR ROLLO']] }),
  retal: alm({ c: '#e8dcb8', f: 1, u: 'marcos', a: '#6a4630', y0: 4.1, v: ['telas', 'telas', 'telas', 'telas'], L: [[0, .5, 'RETALTEX', '#c8242a', '#ffffff'], [.55, 1, 'TELAS', '#f0efea', '#24489a']], q: (d, w, h, y) => { for (let q = .4; q < w - .8; q += 2.4) { d.f(q, y + .1, 1.6, .3, '#8a4a34'); for (let k = 0; k < 9; k++) d.el(q + .1 + k * .17, y + .5 + d.R() * .15, .13, .13, ['#2f6a2c', '#4f8a40', '#c83a5a'][k % 3]); } } }),
  cremaTel: alm({ c: '#eadfbe', f: 1, u: 'hierro', a: '#f4f0e0', v: ['telas', 'telas'], L: [[0, .5, 'LA BODEGA', '#24489a', '#ffffff'], [.5, 1, 'DE LAS TELAS', '#c8242a', '#ffffff']] }),
  bunuelo: alm({ c: '#d8dadc', f: 2, u: 'curvo', a: '#f0f0ee', v: ['comida', 'comida'], L: [[0, 1, 'SUPER BUÑUELO', '#c8242a', '#f4e03a']] }),
  hogar: alm({ c: '#26262a', f: 1, u: 'banda', a: '#3a3c40', v: ['telas', 'herra'], L: [[0, 1, 'PUNTO HOGAR', '#17171b', '#f0c82c']] }),
  cojar: alm({ c: '#f0efea', f: 1, u: 'marcos', a: '#17171b', p: '#17171b', v: ['telas', 'telas'], L: [[0, 1, 'COJAR', '#2f8a4a', '#ffffff', 'ESPUMAS Y TELAS']] }),
  telasRda: alm({ c: '#c4c6c8', f: 0, v: ['telas', 'telas'], cor: '#8a8c90', L: [[0, 1, 'TELAS Y TELAS DE RISARALDA', '#f0efea', '#c8242a']] }),
  rosado: alm({ c: '#e8b0ac', f: 0, v: ['telas', 'telas'], cor: '#c8242a', L: [[0, 1, 'TODO A MIL', '#c8242a', '#ffffff']] }),
  retac: alm({ c: '#a8583e', m: 'lad', f: 1, u: 'marcos', a: '#5a3a24', v: ['telas', 'telas'], L: [[0, 1, 'RETACERÍA', '#24489a', '#ffffff']] }),
  novias: alm({ c: '#f2f0ec', f: 1, u: 'banda', a: '#26262a', p: '#f4f2ee', cor: '#17171b', v: ['novias', 'novias'], L: [[0, 1, 'JESSICA NOVIAS', '#17171b', '#f0d8dc', 'ALQUILER Y VENTA']] }),
  ocre3: alm({ c: '#d8a83a', f: 2, u: 'curvo', a: '#e0b44a', v: ['telas', 'pt', 'telas'], dc: '#a8d048', L: [[0, .4, 'BOTONES', '#24489a', '#ffffff'], [.62, 1, 'HILOS', '#c8242a', '#ffffff']] }),
  azul16: alm({ c: '#f0efea', f: 1, u: 'marcos', a: '#d8d4c8', p: '#3f7ac0', v: ['pt', 'telas', 'sh'], L: [[.3, 1, 'LENCERÍA', '#f0efea', '#24489a']] }),
  roja15: alm({ c: '#f0efea', f: 1, u: 'banda', a: '#c8242a', v: ['novias', 'ropa', 'ropa'], cor: '#8a4a34', L: [[0, .5, 'TRAJES', '#c8242a', '#ffffff'], [.5, 1, 'ETIQUETA', '#f0efea', '#17171b']] }),
  kio: alm({ c: '#2f6fb0', m: 'mos', f: 4, u: 'banda', a: '#3f82c4', v: ['telas', 'telas'], L: [[0, 1, 'KIO TELAS', '#f0c82c', '#24489a']] }),
  kio2: alm({ c: '#d8dadc', f: 1, u: 'banda', a: '#2f6fb0', v: ['telas'], L: [[0, 1, 'KIO', '#24489a', '#f0c82c']] }),
  gris16: alm({ c: '#a8aaac', f: 3, u: 'banda', a: '#c4c6c8', v: ['ropa', 'telas'], L: [[0, .55, 'CONFECCIONES', '#26262a', '#ffffff']] }),
  atelier: alm({ c: '#a8583e', m: 'lad', f: 3, u: 'hierro', a: '#f0efea', u2: 'arcos', p: '#f0efea', v: ['novias'], L: [[0, 1, 'ATELIER', '#f0efea', '#5a3a24']] }),
  dark: alm({ c: '#f0f0ee', f: 2, u: 'banda', a: '#e4e4e0', p: '#c4c6c8', v: ['ropa', 'ropa'], L: [[0, 1, 'DARKNESS', '#17171b', '#ffffff']] }),
  volBl: alm({ c: '#f0f0ee', f: 2, u: 'marcos', a: '#a8aaac', v: ['ropa', 'zapatos'], L: [[0, .6, 'BLUSAS', '#c83a6a', '#ffffff']] }),
  bouti: alm({ c: '#f0efea', f: 1, u: 'ciego', p: '#17171b', v: ['ropa', 'ropa'], L: [[0, 1, 'BOUTIQUE', '#17171b', '#e8d8a8']] }),
  pilar: alm({ c: '#a4a6a8', f: 1, u: 'banda', a: '#b4b6b8', p: '#f0efea', v: ['novias', 'ropa', 'ropa'], L: [[.05, .95, 'PILAR', '#8a8c90', '#f0d060', 'MODA']] }),
  manus: alm({ c: '#f4f4f0', f: 0, v: ['ropa', 'ropa', 'ropa'], cor: '#d8d8d4', q: (d, w, h) => d.t('Dulce Encanto', w / 2, h - .85, .62, '#c83a6a', { it: 1, ff: 'Georgia, serif', mw: w * .7, lit: '#ff9ac0' }) }),
  asadero: alm({ c: '#8a4a34', m: 'lad', f: 2, u: 'banda', a: '#8a4a34', p: '#c8242a', v: ['comida', 'comida', 'comida'], L: [[0, .55, 'ASADERO', '#c8242a', '#f4e03a', 'POLLOS'], [.6, 1, 'PARRILLA', '#f0c82c', '#8a1c1c']] }),
  crema16: alm({ c: '#eadfbe', f: 1, u: 'hierro', a: '#5a3a24', v: ['ropa', 'pt'], L: [[0, .62, 'MODISTERÍA', '#f0efea', '#5a3a24']] })
};
const ocultar = (...P) => () => { for (const [x, y, r] of P) { const b = findBld(x, y, r || 4); if (b >= 0) W.bHide[b] = 1; } };

/* ───────── del Viaducto a la calle 14 ───────── */
const CA = [3400, 3500, 3591, 3661];
export const C6A = tramo(Object.assign({
  id: 'c6-a', cra: 6, x0: 3395.6, x1: 3656.6, HW: 1.95, corr: [[3400, .35], [3408, 1.25], [3452, 1.25], [3470, .3], [3591, .3], [3662, 0]], semilla: 6100, esp: ESP, vario: 1, tono: 1.05, postes: 0, comercio: 1, anden: 4.4, farola: 1, estaciones: ['Estacion Viaducto'], paramento: [[N, 3597, 3659, 3.25]],
  cruces: [[3400, 'Cl. 14', { cebra: 'z' }], [3500, 'Cl. 13', { cebra: 'z' }], [3591, 'Cl. 12', { cebra: 'b', solo: -1 }], [3661, 'Viaducto']], remate: i => i < 3,
  arboles: [...palmas(3464, 3584, 13, CA), [3630, N, 8, 'guayacan', 6.2], [3646, N, 7.5, 'mango', 6]],
  salta: [[S, 3443, 3451], [S, 3507, 3525], [S, 3418, 3423]], prep: ocultar([3447.2, 3592, 5], [3516, 3579.5, 8]),
  casas: [
    /* norte, de la 12 a la 13 */
    [N, 3568.4, 3573.8, { n: 1, h: 4.6, w: '#f0efea', zo: '#2f6fc0', cen: '#2f6fc0', and: 3, g: 'vpv', dc: '#2f8a4a', rj: K.bl }],
    [N, 3557.9, 3567.9, e('mosaico', 4, 13, '#b8664a')], [N, 3544.5, 3551, e('techado', 1, 4.6, '#2a2c2e')], [N, 3539.4, 3544.4, e('techado', 1, 4.6, '#2a2c2e')], [N, 3531.9, 3539.4, e('cortinas', 3, 10, '#e8e4da')],
    [N, 3528.5, 3531.9, { n: 3, h: 9.8, w: '#c9c0a8', and: 3, g: 'p', u: 'b', bal: 'rej', sucio: 1, desc: 1 }], [N, 3523, 3528.5, { n: 3, h: 9.8, w: '#c9c0a8', and: 3, g: 'cp', u: 'bv', bal: 'rej', sucio: 1, desc: 1 }],
    [N, 3516, 3523, { n: 2, h: 7.2, w: '#b8664a', and: 3, zo: '#7a3a28', g: 'rpr', u: 'BB', bal: 'rej', aw: '#e8903a', perg: 1 }], [N, 3507.2, 3515.7, e('bandas13', 4, 12.8, '#e8dcb8')],
    /* norte, de la 13 a la 14 */
    [N, 3473.8, 3492.5, e('paola', 3, 10.2, '#b0613f')], [N, 3465.4, 3473.8, { n: 2, h: 7.2, w: '#a8583e', m: 'lad', and: 3, g: 'cp', u: 'vV', rj: K.bl }], [N, 3459.8, 3465.3, { n: 1, h: 4, w: '#a8583e', m: 'lad', and: 3, g: 'P', pc: '#8a8c90' }],
    [N, 3451.1, 3460.1, e('calzado', 2, 7, '#eadfbe')], var_(N, 3440.4, 3450.9, [[3440.4, 3445.4, { n: 2, h: 7.2, w: '#a4a6a8', and: 3, g: 'cp', u: 'VV' }], [3445.4, 3450.9, e('vino', 2, 7.2, '#7a1c28')]]),
    [N, 3427.5, 3441.5, e('perg', 2, 7, '#a4a6a8')], [N, 3418, 3427.6, e('perg', 2, 7, '#a4a6a8')],
    [N, 3411.9, 3417.9, e('viejaAm', 1, 4.8, '#e8c23a')], [N, 3409.5, 3411.9, { n: 1, h: 4.8, w: '#e8c23a', and: 3, zo: '#b8302a', g: 'p', dc: '#b8302a' }],
    /* sur, del Viaducto a la 12 */
    var_(S, 3628.9, 3643, [[3638.6, 3643, { n: 2, h: 7, w: '#f0efea', g: '.', u: '.', sucio: 1 }], [3634.2, 3638.6, e('oferta', 2, 7, '#c8322a')], [3628.9, 3634.2, { n: 2, h: 7, w: '#eadfbe', zo: '#8a8c90', g: 'vpv', u: 'vv', rj: K.bl }]]),
    [S, 3646.5, 3655.5, e('mujer', 1, 4.4, '#2f6fb0')],
    [S, 3609.5, 3618, e('hotel', 3, 10, '#9a9b99')],
    /* sur, de la 12 a la 13 */
    [S, 3564.7, 3582.2, e('pavco', 2, 7.2, '#e8e8e4')], var_(S, 3540.4, 3564.9, [[3553, 3564.9, e('graf', 1, 3.6, '#c4bca8')], [3540.4, 3553, { n: 1, h: 3.6, w: '#d8d2c4', g: '.P.', pc: '#5a7a9a', graf: 1, av: A('PASO PERMITIDO', '#f0efea', '#c8242a') }]]),
    [S, 3534, 3540.6, { n: 1, h: 4, w: '#a8583e', m: 'lad', and: 3, g: 'C', sh: '#2a2a2e' }], [S, 3524.1, 3534.1, e('retiro', 3, 10, '#f2f2ef')],
    /* sur, de la 13 a la 14 */
    [S, 3473.7, 3479.2, e('carpa', 1, 4.4, '#f0efea')], [S, 3478.7, 3483.2, e('carpa', 1, 4.4, '#f0efea')], [S, 3466.2, 3471.2, e('cremaCl13', 3, 10, '#e2d3a8')], [S, 3460.9, 3465.9, e('tejad', 1, 4.2, '#b8302a')], [S, 3455.9, 3460.9, e('estPark', 1, 4.8, '#b0613f')],
    [S, 3447.6, 3452.5, e('sastre', 2, 7, '#f0efea')], [S, 3434.5, 3443, e('ladNar', 2, 7, '#d87a4a')], [S, 3428.8, 3434.3, e('crema3', 3, 10, '#e8dcb8')]
  ],
  libres: [
    [N, 3551.2, 3557.7, e('mosaico', 4, 13, '#b8664a'), 5, 9], [N, 3574, 3586.4, { n: 1, h: 4.6, w: '#f0efea', zo: '#2f6fc0', cen: '#2f6fc0', and: 3, g: 'vpvPv', dc: '#2f8a4a', pc: '#2f8a4a', rj: K.bl, lado: 1 }, 5.2, 9], [S, 3507.8, 3516.4, { n: 1, h: 4.8, w: '#e8c23a', and: 3, zo: '#b89a5a', zm: 'pie', zh: 1.1, g: 'vpv', rj: K.ca, dc: K.ca, teja: 1, lado: -1 }, 5.2, 10], [S, 3516.6, 3524, e('retiro', 3, 10, '#f2f2ef'), 5.6, 9],
    [S, 3582.6, 3587.4, e('portofino', 5, 16, '#f2f2ef', { lado: 1 }), 5.4, 10], [S, 3601.4, 3610.2, e('azulCiego', 3, 9.8, '#8a9ab0', { lado: -1 }), 5, 9], [S, 3617, 3628.6, e('hotel', 3, 10, '#9a9b99'), 4.8, 10],
    [S, 3656.4, 3659.6, e('loros', 1, 3.2, '#e8c23a', { lado: 1 }), 5.4, 3]
  ],
  motor: { motos: [1, 4, 0], dens: () => 0 }, lienzo: [4096, 2048],
  piezas: X => { const { c, s, HW } = X, { BL } = c; andenes6(X, [[N, 3532.2, 3539, 3.1, .9, '#3aa898'], [N, 3474, 3492, 3.55, .8, '#d8d6d0'], [S, 3565, 3582, 3.5, 1, '#d8d6d0'], [N, 3421.4, 3439, 3.2, .8, '#3a3c40'], [S, 3582.8, 3587.2, 3.6, 1, '#2f6fc0']]); for (const x of [3400, 3500]) cuadricula(X, x);
    /* el muro de la rampa del Viaducto, con su baranda roja */
    for (let q = s(3619); q < s(3655); q += 2) { const F = c.marcoEje(q, HW + 1.35), z = gt(F.a[0], F.a[1]) + c.ZA; caja(BL, F, 0, 2.01, 0, .22, z - .4, z + .75, [.8, .78, .72]); caja(BL, F, 0, 2.01, .08, .14, z + 1.3, z + 1.36, rgb('#c8322a')); caja(BL, F, 0, 2.01, .08, .14, z + 1, z + 1.05, rgb('#c8322a')); caja(BL, F, .95, 1.02, .07, .15, z + .75, z + 1.34, rgb('#c8322a')); } }
}, soloBus([3500, 3591])));

/* ───────── de la calle 14 a la 17 ───────── */
const CB = [3125, 3219, 3311, 3400];
export const C6B = tramo(Object.assign({
  id: 'c6-b', cra: 6, x0: 3120.6, x1: 3395.6, HW: 1.95, corr: [[3125, .3], [3392, .3], [3400, .35]], semilla: 6200, esp: ESP, vario: 1, tono: 1.05, postes: 0, comercio: 1, anden: 4.4, farola: 1, vecino: true,
  cruces: [[3125, 'Cl. 17', { cebra: 'z' }], [3219, 'Cl. 16', { cebra: 'z' }], [3311, 'Cl. 15', { cebra: 'z' }], [3400, 'Cl. 14', { cebra: 'z', solo: -1 }]],
  arboles: palmas(3136, 3392, 13, CB), motor: { motos: [2, 0, 2], dens: () => 0 }, lienzo: [4096, 2048],
  casas: [
    /* norte, de la 14 a la 15 */
    [N, 3389.6, 3393.6, { n: 3, h: 10, w: '#b8dcb8', g: 'c', u: 'v', tr: '#3aa898', fr: 1, and: 3 }], [N, 3380.1, 3389.6, e('aguam', 3, 10, '#b8dcb8')], [N, 3373.4, 3379.9, e('insutex', 2, 7.2, '#cf9a3c')], [N, 3369.9, 3373.4, { n: 2, h: 7.2, w: '#cf9a3c', and: 3, g: 'a', u: 'b', bal: 'mad', teja: 1, aw: '#c8242a' }],
    [N, 3365.5, 3369.5, { n: 2, h: 7.2, w: '#8a9ab0', and: 3, g: 'a', u: 'B', bal: 'rej', rj: '#2f6fc0' }], [N, 3358.5, 3365.5, { n: 2, h: 7.2, w: '#a8aaac', and: 3, g: 'aa', u: 'VV', av: A('MERCERÍA', '#e08aa8', '#ffffff') }], [N, 3351.5, 3358.5, e('cecor', 3, 10, '#ece4c4')], [N, 3345, 3351.5, e('amar3', 3, 10, '#e8c23a')],
    var_(N, 3337.5, 3345, [[3337.5, 3341, { n: 2, h: 7, w: '#3f7ac0', and: 3, zo: '#2f8a4a', g: 'a', u: 'b', bal: 'mad', teja: 1 }], [3341, 3345, { n: 2, h: 7, w: '#cf9a3c', and: 3, zo: '#2f8a4a', g: 'a', u: 'b', bal: 'mad', teja: 1 }]], { teja: 1 }),
    [N, 3328.5, 3337.5, { n: 2, h: 7, w: '#5a3a26', w2: '#6a4630', and: 3, g: 'aa', u: 'VV', vf: '#3a2418', av: A('MUÑEQUERÍA', '#f0c82c', '#c83a6a', 'ESPUMAS · FELPAS') }], [N, 3319.5, 3328.5, e('lad5', 5, 16, '#a8583e')],
    /* sur, de la 14 a la 15 */
    [S, 3387.1, 3392.1, e('paisa', 2, 7.4, '#f0efea')], [S, 3379, 3387.4, e('paisa', 2, 7.4, '#f0efea')], [S, 3367, 3379, e('comertex', 3, 10.4, '#f2f2ef')], [S, 3358.5, 3367, e('copa', 4, 13, '#a4a6a8')],
    var_(S, 3342.5, 3358.5, [[3350.4, 3358.5, e('copa', 4, 13, '#a4a6a8')], [3342.5, 3350.4, e('rosaBl', 4, 13, '#e2a4ac')]]), var_(S, 3323.8, 3342.8, [[3334, 3342.8, e('rosaBl', 4, 11.6, '#e2a4ac')], [3323.8, 3334, e('aby', 3, 11.6, '#a8d048')]]),
    /* norte, de la 15 a la 16 */
    [N, 3302.5, 3308.5, { n: 3, h: 10, w: '#a8aaac', and: 3, zo: K.go, g: 'a', u: 'B', bal: 'par', balc: '#c4c6c8', av: A('RESTAURANTE', '#c8322a', '#f4e03a') }], [N, 3298.1, 3302.5, { n: 3, h: 10, w: '#a8aaac', and: 3, zo: K.go, g: 'a', u: 'B', bal: 'par', balc: '#c4c6c8' }],
    [N, 3287, 3297.9, e('bunuelo', 3, 10, '#d8dadc')], [N, 3279, 3287, e('hogar', 2, 7.2, '#26262a')], var_(N, 3263.3, 3278.7, [[3273, 3278.7, e('cojar', 2, 7, '#f0efea')], [3263.3, 3273, e('telasRda', 1, 7, '#c4c6c8')]]),
    [N, 3254.5, 3263, e('rosado', 1, 4.8, '#e8b0ac')], [N, 3244.5, 3254.5, e('retac', 2, 7, '#a8583e')], [N, 3236, 3244.5, e('novias', 2, 7.2, '#f2f0ec')], [N, 3223.5, 3236, e('roja15', 2, 7, '#f0efea')],
    /* sur, de la 15 a la 16 */
    var_(S, 3281.5, 3306, [[3291, 3306, e('retal', 2, 7.8, '#e8dcb8')], [3281.5, 3291, e('cremaTel', 2, 7.8, '#eadfbe')]]), [S, 3266, 3281.4, e('ocre3', 3, 10, '#d8a83a')], [S, 3251.3, 3264.7, e('azul16', 2, 7.4, '#f0efea')],
    [S, 3247, 3251.5, { n: 2, h: 7.4, w: '#f0efea', and: 3, g: 'c', u: 'V' }], [S, 3238.9, 3246.9, e('marcos', 2, 7.8, '#f0efea')],
    /* norte, de la 16 a la 17 */
    [N, 3204.5, 3214.5, e('gris16', 4, 13, '#a8aaac')], [N, 3193.9, 3204.5, e('gris16', 4, 13, '#a8aaac')], [N, 3190.1, 3194.1, e('atelier', 4, 13, '#a8583e')], [N, 3184.2, 3187.7, e('atelier', 4, 13, '#a8583e')], [N, 3173.2, 3184.2, e('arcada', 2, 8, '#a4a5a3')], [N, 3169.7, 3173.2, e('arcada', 2, 8, '#a4a5a3')],
    [N, 3160.8, 3169.7, e('torre', 14, 42, '#e4d8b8')], [N, 3134.7, 3139.7, e('asadero', 3, 10, '#8a4a34')],
    /* sur, de la 16 a la 17 */
    [S, 3205.9, 3215.5, e('kio', 5, 16, '#2f6fb0')], [S, 3199.6, 3205.6, e('kio2', 2, 7.4, '#d8dadc')], [S, 3192.5, 3199.5, e('kio2', 2, 7.4, '#d8dadc')], [S, 3183.6, 3192.1, e('dark', 3, 10.4, '#f0f0ee')], [S, 3172.8, 3182.8, e('volBl', 3, 10.4, '#f0f0ee')], [S, 3165.1, 3172.1, e('volBl', 3, 10, '#f0f0ee')],
    [S, 3161, 3164, e('bouti', 2, 7, '#f0efea')], [S, 3157.6, 3160.6, e('bouti', 2, 7, '#f0efea')], [S, 3154, 3157.1, { n: 2, h: 7.2, w: '#a4a6a8', and: 3, g: 'a', u: 'V' }], [S, 3142.6, 3153.1, e('pilar', 2, 7.4, '#a4a6a8')], [S, 3130.6, 3142.1, e('manus', 1, 5, '#f4f4f0')]
  ],
  libres: [[S, 3316.2, 3323.5, e('cort2', 3, 10.2, '#5a5e62'), 5, 9], [S, 3224.4, 3238.6, e('marcos', 2, 7.8, '#f0efea', { lado: -1 }), 5.6, 9], [N, 3149.4, 3158.2, e('crema16', 2, 7, '#eadfbe'), 7, 9]],
  puestos: [[S, 3289, '#c8322a'], [N, 3160, '#2f6fb8', 5.4], [S, 3176, '#e8c23a']], exhibe: [[S, 3372, 2.2, 'ropa'], [N, 3269, 2.4, 'ropa'], [S, 3296, 2, 'ropa'], [N, 3347, 1.8, 'ropa'], [S, 3196, 2, 'ropa']],
  piezas: X => { andenes6(X, [[S, 3367.2, 3378.8, 3.6, 1.1, '#e8e8e4'], [S, 3379.4, 3392, 3.6, 1, '#e8c23a'], [N, 3373.6, 3379.7, 3.1, 1, '#c8242a'], [N, 3287.2, 3297.7, 3.7, .9, '#f0f0ee'], [S, 3251.6, 3264.4, 3.6, .9, '#e8e8e4'], [S, 3225, 3246.6, 3.8, 1.1, '#7a4e30'], [N, 3236.2, 3244.2, 3.7, .8, '#17171b'], [S, 3165.4, 3182.6, 3.6, 1.2, '#f0f0ee'], [S, 3183.8, 3192, 3.6, 1.2, '#f0f0ee'], [S, 3142.8, 3153, 3.6, 1.1, '#b4b6b8'], [S, 3130.8, 3142, 3.2, 1.1, '#f4f4f0'], [N, 3254.8, 3262.8, 3, 1, '#c8242a']]); for (const x of [3125, 3219, 3311]) cuadricula(X, x);
    /* la escultura de colores de la plazoleta de la calle 17 */
    { const { c, s, HW } = X, F = c.marcoEje(s(3143), HW + 7.6), z = gt(F.a[0], F.a[1]) + c.ZA; caja(c.BL, F, -1, 1, -1, 1, z - .1, z + .4, [.6, .59, .56]); [['#c8322a', -.5, 2.6], ['#e8c23a', 0, 3.4], ['#2f6fc0', .5, 2]].forEach(([q, u, h]) => caja(c.BL, F, u - .16, u + .16, -.12 + u * .4, .12 + u * .4, z + .4, z + h, rgb(q))); } }
}, soloBus([3219, 3311, 3400])));
