/* Carreras 7.ª y 8.ª, tramo 1: del viaducto (calle 11) a la calle 14. Street View de abril de 2024 (carrera 7.ª) y marzo y abril de 2024 (carrera 8.ª).
   · Carrera 7.ª, calles 11 a 13: asfalto con dos carriles y raya a trazos, hacia el occidente; almacenes de motos, cascos, forros y bicicletas.
   · Carrera 7.ª, calles 13 a 14: el Parque La Libertad al sur (libertad.js); al norte, la iglesia de la Valvanera con su torre.
   · Carrera 8.ª, calles 14 a 11: un carril de asfalto entre carros, camiones de trasteos con carpa negra y motos; mueblerías, hoteles y ventas de andén.
   Entre las calles 12 y 11 el mapa no trae el costado norte de la 7.ª ni el de la 8.ª completos: esas casas son «libres», con su ancho sacado de las fotos.
   Estimado: el fondo de esas casas, los letreros que no se alcanzan a leer y lo que tapan los camiones. */
import { lerp } from '../util.js';
import { tramo, A, N, S, K, rgb, enF, caja, barra, tubo, gt, pie, sucia, local, letrero, ventanas } from './carreras78.js';

const MOTO = ['#1c1c20', '#c8322a', '#2f5fb0', '#e8e8e4', '#e0b030', '#3a3c40'], ROPA = ['#c83a4a', '#2f5fb0', '#e8e4da', '#1c1c20', '#e0b030', '#d87aa8'], BICI = ['#1c1c20', '#3a3c40', '#c8322a', '#6a6e74', '#e8e8e4'];

/* la casona republicana de «Stylos Gloria»: crema con cornisas y columnas terracota, zócalo de granito y frontón curvo (se lee de occidente a oriente) */
function pRepublicana(d, w, h) {
  const c = '#e6c98a', t = '#c86a3a', g = '#8f9296'; d.f(0, -1.2, w, h + 1.2, c); d.f(0, 3.35, w, .22, t); d.f(0, h - 1.55, w, .3, t); d.f(0, h - 1.15, w, .1, t); d.f(0, h - .2, w, .2, t);
  for (const q of [.22, .72]) { for (const [r, k] of [[1.7, t], [1.45, c], [1.1, t], [.85, c]]) d.poly(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 3.1416; return [w * q + Math.cos(a) * r, h - 1.15 + Math.sin(a) * r * .55]; }), k); }
  for (let q = .3; q < w - .3; q += .5) d.f(q, 3.62, .2, .12, t);
  const n = 5, m = w / n; for (let k = 0; k <= n; k++) { const x = Math.min(w - .5, Math.max(0, m * k - .25)); d.f(x, 0, .5, 3.35, c); d.f(x + .05, 1.15, .4, 1.9, t); for (const q of [.13, .23, .33]) d.f(x + q, 1.2, .035, 1.8, '#e8b080'); d.f(x - .05, 3, .6, .16, t); d.f(x - .05, -1.2, .6, 2.3, g); d.n(x - .05, -1.2, .6, 2.3, 60, ['rgba(40,40,44,.35)', 'rgba(255,255,255,.3)'], .03, .06); }
  for (let k = 0; k < n; k++) { const x = m * k + .32, a = m - .64; if (k === 0) { local(d, x, 0, a, 2.75, ['#e08aa8', '#c83a4a', '#3f8fd0', '#e8e4da']); d.f(x + .1, 1, .55, 1.7, '#2450b8'); d.t('Addi', x + .37, 1.85, .4, '#ffffff', { rot: -1.5708, mw: 1.4 }); } else if (k === 1) { d.f(x, -1.2, a, 2.1, g); d.gl(x, .95, a, 1.8, { c0: '#5a666c', c1: '#1c2226', m: a / 2, fr: '#e6dcc0', lit: 'rgba(255,226,180,.7)' }); d.bars(x, .95, a, 1.8, '#26282c', .14); } else { d.f(x, 0, a, 2.8, '#b9a888'); for (let q = x + .12; q < x + a; q += .16) d.f(q, 0, .05, 2.8, 'rgba(80,60,40,.5)'); d.f(x, 1.4, a, .06, 'rgba(60,44,30,.6)'); } }
  letrero(d, m * .95, 2.65, m * 1.7, .85, 'STYLOS GLORIA', '#5a5c60', '#ffffff', 'PELUQUERÍA'); letrero(d, m * 2.72, 2.65, m * 1.5, .85, 'Cámara de Comercio', '#f4f4f2', '#3a5a3a', 'PEREIRA'); pie(d, w);
}
/* Bicicletas Coppi: dos paños negros con la bicicleta blanca */
function pCoppi(d, w, h) {
  d.f(0, -1.2, w, h + 1.2, '#a8583c'); for (let y = 0; y < h; y += .1) d.f(0, y, w, .018, 'rgba(235,205,185,.3)'); d.f(0, -1.2, w, 4, '#c9c5b8'); local(d, .3, 0, w * .4, 2.7, BICI); local(d, w * .5, 0, w * .46, 2.7, BICI);
  const bici = (x, y, r) => { for (const u of [-r * 1.25, r * 1.25]) { d.el(x + u, y, r, r, '#f0f0ee'); d.el(x + u, y, r * .86, r * .86, '#17171a'); for (let a = 0; a < 6; a++) { const c = Math.cos(a * .52), s = Math.sin(a * .52); d.poly([[x + u - c * r * .86, y - s * r * .86], [x + u + c * r * .86, y + s * r * .86], [x + u + c * r * .86, y + s * r * .86 + .03], [x + u - c * r * .86, y - s * r * .86 + .03]], 'rgba(240,240,240,.6)'); } }
    const L = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * .05, ny = (b[0] - a[0]) / l * .05; d.poly([[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], '#f0f0ee'); }, P = (u, v) => [x + u * r, y + v * r]; L(P(-1.25, 0), P(-.35, 1.2)); L(P(-1.25, 0), P(0, -.1)); L(P(0, -.1), P(-.4, 1.4)); L(P(0, -.1), P(.9, 1.15)); L(P(-.35, 1.2), P(.9, 1.2)); L(P(1.25, 0), P(.85, 1.5)); L(P(.6, 1.55), P(1.05, 1.55)); L(P(-.65, 1.42), P(-.15, 1.42)); };
  d.f(0, 3, w * .54, 2.1, '#17171a'); d.f(w * .56, 3, w * .44, 2.1, '#17171a'); for (const [x, a] of [[0, w * .54], [w * .56, w * .44]]) { d.f(x, 3, a, .3, '#1f3f9a'); d.t('ESPÍRITU AVENTURERO · DESDE 1995', x + a / 2, 3.15, .14, '#ffffff', { mw: a * .9 }); d.t('BICICLETAS', x + a * .35, 4.85, .2, '#d83028', { wt: '900', mw: a * .5 }); d.t('COPPI', x + a * .3, 3.75, .55, '#d83028', { wt: '900', mw: a * .5, lit: '#ff5048' }); bici(x + a * .74, 4.05, .42); } pie(d, w);
}
/* Zona Pits: blanco con marcos naranja, aviso de motos y cortinas negras con cascos pintados */
function pPits(d, w, h) {
  d.f(0, -1.2, w, h + 1.2, '#d9dade'); const hb = 3.9; ventanas(d, .3, hb + .75, w - .6, 1.6, 2, { marco: '#d0603a', c0: '#5a6a72', m: .55, k: .34, fr: '#2a2c30' }); d.f(0, h - .25, w, .25, '#d0603a'); d.f(0, 2.75, w, 1.1, '#1b2030'); for (let k = 0; k < 20; k++) d.el(d.R() * w, 2.9 + d.R() * .8, .2 + d.R() * .4, .1 + d.R() * .15, ['#2f5fb0', '#7a4fb0', '#c83a4a', '#8a94a8'][k % 4]); d.t('ZONA PITS', w * .4, 3.4, .62, '#ffffff', { wt: '900', it: 1, mw: w * .7, lit: '#ffffff' }); d.t('ACCESORIOS Y MÁS', w * .4, 2.92, .2, '#e8d040', { mw: w * .6 }); d.f(w * .8, 2.85, w * .18, .9, '#8a94a0'); d.t('LUJOS', w * .89, 3.3, .2, '#ffffff', { mw: w * .15 });
  d.f(0, 0, w, 2.65, '#17171b'); local(d, w * .34, .05, w * .34, 2.4, MOTO); for (const [x, c, e] of [[w * .17, '#c83a30', '#3f9ac0'], [w * .84, '#d8a030', '#2f5fb0']]) { d.el(x, 1.35, .7, .95, c); d.el(x, 1.45, .5, .32, '#17171b'); d.el(x, 1.5, .42, .2, e); d.f(x - .4, .6, .8, .18, '#e8e4da'); d.poly([[x - .7, .4], [x - .2, .15], [x - .5, .9]], e); d.poly([[x + .7, .4], [x + .2, .15], [x + .5, .9]], e); } pie(d, w);
}
/* el almacén moderno de la calle 13 a la 14: gris claro, dos pisos de vidrio con avisos y un paño gris perforado */
function pModerno7(d, w, h) {
  const a = w * .5; d.f(0, -1.2, w, h + 1.2, '#dfe0e0'); d.gl(.3, 3.9, a - .4, 2.6, { c0: '#8aa8a8', c1: '#4a6060', m: 1.4, fr: '#e8eaea', lit: 'rgba(230,244,240,.5)' }); d.f(.3, 6.9, a - .4, 3, '#cfdcd6'); d.f(.5, 7.1, (a - .8) * .45, 2.6, '#c83a4a'); d.t('CON ESTILO', a * .62, 9, .4, '#c83a4a', { wt: '900', mw: a * .5 }); d.t('TODO EN UN MISMO LUGAR', a * .62, 8, .26, '#3a4a4a', { mw: a * .5 });
  d.f(a, 3.4, w * .2, h - 3.4, '#7f8286'); d.f(a + w * .2, 3.4, w * .16, h - 3.4, '#f0f0ee'); for (let k = 0; k < 190; k++) d.el(a + w * .2 + d.R() * w * .15 + .08, 3.7 + d.R() * (h - 4.2), .04 + d.R() * .1, .04 + d.R() * .1, '#2a2c30'); d.f(a + w * .36, 3.4, w - a - w * .36, h - 3.4, '#8a8d90'); d.f(0, 3.2, a, .6, '#c8242c'); d.t('m', .5, 3.5, .4, '#ffffff', { wt: '900' }); d.t('BICICLETAS', a * .5, 3.5, .36, '#ffffff', { wt: '900', mw: a * .6, lit: '#ffffff' });
  d.f(0, 0, w, 3.2, '#2c2e32'); d.f(.1, 0, 1, 3.1, '#c8242c'); d.gl(1.2, .1, a - 1.4, 2.8, { c0: '#8a9698', c1: '#3a4446', m: 1.5, fr: '#e8e8e8', lit: 'rgba(255,244,220,.9)' }); d.gl(a + .3, .1, w - a - .6, 3, { c0: '#6a7678', c1: '#2a3234', m: 1.7, fr: '#dcdcdc', lit: 'rgba(255,236,200,.9)' }); d.t('✳', a + 1.4, 2, .9, '#e8c860', { lit: '#ffe49a' }); pie(d, w);
}
/* la nave de la Valvanera hacia la carrera 7.ª: muro blanco de aletas verticales con filetes ocres y puertas altas de reja negra */
function pValvanera(d, w, h) {
  d.f(0, -1.2, w, h + 1.2, '#e9e9e6'); const n = 5, m = w / n; for (let k = 0; k < n; k++) { const x = m * k; d.f(x + m * .26, 5.4, m * .48, h - 6.6, '#c4cace'); d.f(x + m * .3, 5.6, m * .4, h - 7.1, '#8f9ca4'); for (let y = 6.6; y < h - 1.8; y += 1.1) d.f(x + m * .3, y, m * .4, .07, '#e9e9e6'); d.f(x + m * .22, 0, m * .56, 4.4, '#1c1d20'); d.bars(x + m * .22, 0, m * .56, 4.4, '#4a4c50', .17); d.f(x + .05, 0, .09, h, '#d9b45a'); d.f(x + m - .14, 0, .09, h, '#d9b45a'); } d.f(0, h - .45, w, .45, '#dcdcd6'); d.f(0, -1.2, w, 1.9, '#8a8780'); d.n(0, -1.2, w, 1.9, 20, ['rgba(40,40,40,.2)', 'rgba(255,255,255,.2)'], .04, .1); sucia(d, w, h, 1.4); pie(d, w);
}
/* arco ochre de la tapicería y el estanquillo, y el muro blanco hasta la calle 13 (se lee de oriente a occidente) */
function pTapiceria(d, w, h) {
  d.f(0, -1.2, w, h + 1.2, '#eceae4'); d.f(0, h - .35, w, .35, '#c98a2c'); d.f(0, 3.05, w * .82, .12, '#c98a2c');
  const x = w * .16; d.poly(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 3.1416; return [x + Math.cos(a) * 1.9, 2.5 + Math.sin(a) * 1.35]; }), '#c98a2c'); d.poly(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 3.1416; return [x + Math.cos(a) * 1.4, 2.5 + Math.sin(a) * .95]; }), '#5a5c5e');
  letrero(d, .1, 2.35, w * .3, .5, 'ESTANQUILLO 7-13', '#26402e', '#e8e4c0'); local(d, .2, 0, w * .11, 2.2, ['#c8322a', '#e0b030', '#e8e4da', '#3f9a5a']); local(d, w * .19, 0, w * .13, 2.2, ['#c83a4a', '#e8e4da', '#3a3c40']); d.f(w * .175, 0, .18, 2.4, '#d8683a');
  letrero(d, w * .3, 3.25, w * .15, 1.3, 'PEREIRA', '#3a3c40', '#ffffff', 'TAPICERÍA'); d.f(w * .46, 3.25, w * .17, 1.1, '#dfe2e4'); d.t('nuvant', w * .545, 3.8, .3, '#5a5e64', { mw: w * .14 }); letrero(d, w * .4, 2.45, w * .22, .42, 'TAPICERÍA NANNYFORROS', '#c8322a', '#ffffff'); local(d, w * .37, 0, w * .1, 2.3, ['#8a2a2a', '#c83a4a', '#3a3c44']); d.f(w * .49, 0, w * .08, 2.2, '#f4f4f0');
  d.gl(w * .64, .9, w * .13, 1.7, { c0: '#4a5258', c1: '#1c2024', m: .6, fr: '#3a2c22' }); d.bars(w * .64, .9, w * .13, 1.7, '#3a2c22', .13); d.f(w * .84, 0, w * .16, h - .35, '#2f5fb0'); d.f(w * .84, 2.5, w * .16, .85, '#e8b830'); d.t('EL DIAMANTE N.º 4', w * .92, 2.92, .3, '#1c2c5a', { wt: '900', mw: w * .14, lit: '#fff0b0' }); local(d, w * .86, 0, w * .12, 2.3, ['#e0b030', '#e8e4da', '#c8322a']); sucia(d, w, h, 1.2); pie(d, w);
}
/* la esquina de la carrera 7.ª con calle 13: crema de bandas anchas con los avisos de bicicletas */
function pBicitodo(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#e6dcc0'); for (const y of [3.1, h - 1.3]) { d.f(0, y, w, 1, '#d6c79c'); d.f(0, y + 1, w, .1, '#b8a878'); } d.gl(.4, 4.3, w - .8, 1.3, { c0: '#8a989c', c1: '#36424a', m: .8, fr: '#e8e0cc', lit: 'rgba(255,226,180,.4)' }); letrero(d, .4, 3.15, w * .42, .85, 'BICITODO', '#c8322a', '#ffffff', 'BICICLETAS Y REPUESTOS'); letrero(d, w * .52, 3.15, w * .42, .85, 'GW', '#17171a', '#e8c83a', 'MADE FOR WINNERS'); for (const q of [.05, .37, .69]) local(d, w * q, 0, w * .26, 2.8, BICI); pie(d, w); }
/* grises de marco rojo de la carrera 8.ª */
function pMarco(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#8b8e94'); const hb = 3.7, hf = (h - hb) / 3; for (let j = 0; j < 3; j++) { d.gl(w * .12, hb + j * hf + .7, w * .28, hf - 1.2, { c0: '#8aa0ac', c1: '#33434c', m: .8, fr: '#e4e6e8', lit: d.R() < .5 ? 'rgba(255,226,180,.5)' : null }); d.gl(w * .56, hb + j * hf + .7, w * .3, hf - 1.2, { c0: '#8aa0ac', c1: '#33434c', m: .8, fr: '#e4e6e8', lit: d.R() < .5 ? 'rgba(255,226,180,.5)' : null }); } const r = '#a83440', y = hb + hf * .5, q = hf * 2.1; d.f(w * .04, y, w * .9, .32, r); d.f(w * .04, y + q, w * .9, .32, r); d.f(w * .04, y, .32, q, r); d.f(w * .94 - .32, y, .32, q, r); d.f(0, -1.2, w, hb + 1.1, '#3a3c40'); local(d, .3, 0, w * .46, 2.8, ROPA); d.sh(w * .54, 0, w * .4, 2.7, '#8d8f92'); letrero(d, .3, 2.9, w * .5, .6, 'LA SIRENA DE LA 8.ª', '#e8d23a', '#a82a22'); pie(d, w); }
/* el parqueadero y las compraventas al pie del edificio de los balcones oscuros */
function pBalcones(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#c9c5ba'); const hb = 3.4, f = 4, hf = (h - hb) / f; for (let j = 0; j < f; j++) { const y = hb + j * hf; ventanas(d, .2, y + .9, w * .42, 1.35, 1, { c0: '#5a666c', m: .9, k: .44, fr: '#3a3c40' }); d.g(w * .5, y + .1, w * .46, hf - .5, '#2a2c2e', '#4a4a46'); d.f(0, y - .08, w, .1, 'rgba(0,0,0,.25)'); } d.f(0, -1.2, w, hb + 1, '#2a2826'); d.t('PARQUEADERO', w * .5, 2.95, .38, '#e8d23a', { wt: '900', mw: w * .8, lit: '#ffe860' }); local(d, .2, 0, w * .36, 2.5, ROPA); d.g(w * .44, 0, w * .5, 2.6, '#17171a', '#3a3834'); d.bars(w * .44, 0, w * .22, 2.6, '#17171a', .16); for (let y = 0; y < 2.5; y += .4) d.poly([[w * .4, y], [w * .43, y], [w * .43, y + .2], [w * .4, y + .4]], y % .8 < .3 ? '#e8c22c' : '#17171a'); sucia(d, w, h, 1.6); pie(d, w); }
/* Motel del Café: crema con dos corridos de ventanas de cortina roja y aleta negra */
function pMotel(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#e2cf9c'); const hb = 3.6; d.gl(.4, hb + .7, w - .8, 1.7, { c0: '#8a3038', c1: '#5a1c24', m: .75, fr: '#2a2422', lit: 'rgba(255,150,130,.6)' }); d.gl(.4, hb + 3.7, w - .8, 1.5, { c0: '#8a8478', c1: '#3a3630', m: .75, fr: '#4a4038', lit: 'rgba(255,220,170,.4)' }); d.f(0, hb + 3, w, .2, '#c8a860'); d.f(0, h - .4, w, .4, '#2a2826'); d.f(0, -1.2, w, hb + 1, '#c8b890'); d.sh(.4, 0, w * .3, 2.7, '#8d8f92'); d.sh(w * .38, 0, w * .26, 2.7, '#a8a49a'); d.g(w * .7, 0, w * .26, 2.9, '#17171a', '#3a3834'); for (const x of [w * .68, w * .95]) for (let y = 0; y < 3; y += .5) { d.f(x, y, .35, .5, '#e8c22c'); d.poly([[x, y], [x + .35, y + .25], [x + .35, y + .5], [x, y + .25]], '#17171a'); } sucia(d, w, h, 1.4); pie(d, w); }
/* los enchapes negros y ocres de la carrera 8.ª con sus asaderos */
function pAsadero(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#dcdcd6'); for (let x = 0; x < w; x += .22) d.f(x, 3.4, .02, h - 3.4, 'rgba(60,60,60,.25)'); for (let y = 3.4; y < h; y += .22) d.f(0, y, w, .02, 'rgba(60,60,60,.25)'); const f = 4, hf = (h - 3.4) / f; for (let j = 0; j < f; j++) { const y = 3.4 + j * hf; d.f(0, y, w, .75, '#b8a24a'); d.gl(.3, y + .95, w * .42, hf - 1.3, { c0: '#8a989c', c1: '#2c363c', m: .95, fr: '#2a2c30', lit: d.R() < .5 ? 'rgba(255,226,180,.5)' : null }); d.gl(w * .54, y + .95, w * .42, hf - 1.3, { c0: '#8a989c', c1: '#2c363c', m: .95, fr: '#2a2c30', lit: d.R() < .5 ? 'rgba(255,226,180,.5)' : null }); } d.f(0, -1.2, w, 4.2, '#241c18'); d.g(.3, 0, w * .6, 2.6, '#3a2418', '#7a4a28'); d.lit(.3, 0, w * .6, 2.6, 'rgba(255,190,110,.9)'); for (let k = 0; k < 14; k++) d.el(.6 + (k % 7) * w * .075, 1.1 + ((k / 7) | 0) * .4, .16, .12, '#c8803a'); d.f(.3, 0, w * .5, .9, '#c8ccd0'); d.t('ASADERO', w * .32, 2.92, .34, '#e8c83a', { wt: '900', mw: w * .5, lit: '#ffe060' }); d.f(w * .72, .4, .75, 2.2, '#b82a22'); d.t('RESTAURANTE', w * .72 + .38, 1.5, .34, '#f0d840', { rot: -1.5708, wt: '900', mw: 2 }); d.g(w * .84, 0, w * .13, 2.4, '#8a8c90', '#a8aab0'); sucia(d, w, h, 1.2); pie(d, w); }
function pPanPollo(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#e8e0cc'); d.f(0, 2.7, w, h - 2.7, '#e08a26'); d.f(0, h - .15, w, .15, '#8a2a1c'); d.t('PAN POLLO', w * .44, (h + 2.7) / 2, 1.05, '#7a2a12', { wt: '900', it: 1, mw: w * .74, lit: null }); d.t('PAN POLLO', w * .44 - .05, (h + 2.7) / 2 + .05, 1.05, '#fbe6b0', { wt: '900', it: 1, mw: w * .74, lit: '#fff0c0' }); d.el(w * .9, (h + 2.7) / 2, .45, .5, '#fbe6b0'); d.el(w * .9, (h + 2.7) / 2 + .5, .25, .22, '#d8402a'); local(d, .3, 0, w * .4, 2.5, ['#d8a24a', '#e8d8a0', '#c87a3a']); local(d, w * .5, 0, w * .44, 2.5, ['#d8a24a', '#e8e4da', '#c83a2a']); pie(d, w); }
function pSocial(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#c03038'); d.f(0, 0, w, 2.7, '#1d1c1f'); d.f(w * .06, 0, 1.3, 2.4, '#0f0f11'); d.f(w * .6, 0, 1.2, 2.3, '#6a6c70'); for (const x of [w * .34, w * .86]) d.f(x, -1.2, .9, 2.7, '#c03038'); d.el(w * .3, 3.7, 1.5, .85, '#e8e4dc'); d.el(w * .3, 3.7, 1.36, .74, '#a8262e'); d.t('La Social', w * .3, 3.75, .56, '#ffffff', { it: 1, ff: 'Georgia, serif', mw: 2.4, lit: '#ffffff' }); d.t('MUSIC BAR', w * .3, 3.25, .16, '#ffffff', { mw: 1.4 }); d.f(w * .55, 1.95, .9, .5, '#f0f0ee'); d.f(w * .8, 2.45, 1.4, .36, '#e8f0f8'); d.t('HOTEL', w * .8 + .7, 2.63, .2, '#2a5fb0', { mw: 1.2, lit: '#8ac0ff' }); pie(d, w); }
function pChina(d, w, h) { d.f(0, -1.2, w, h + 1.2, '#e2d8bc'); d.f(0, 3.1, w * .32, h - 3.1, '#b2482e'); d.bars(w * .03, 3.5, w * .26, 2.2, '#26282c', .13); d.g(w * .36, 3.4, w * .6, 2.3, '#3a342c', '#5a5044'); for (const q of [.4, .56, .72, .86]) d.f(w * q, 3.4, .95, 2.05, '#6a4a30'); d.bars(w * .35, 3.35, w * .63, .95, '#1c1c1e', .13); d.f(0, h - .3, w, .3, '#6a3a26'); letrero(d, .1, 2.45, w * .36, .85, 'CASA CHINA', '#f0ece0', '#c8302a', 'RESTAURANTE'); letrero(d, w * .42, 2.5, w * .54, .62, 'LOS BARATILLOS DE LA 11', '#e8ddb8', '#b83a2a'); d.f(.15, .2, .8, 2.1, '#e8d84a'); d.g(1.1, 0, w * .24, 2.4, '#4a3420', '#8a6238'); d.lit(1.1, 0, w * .24, 2.4, 'rgba(255,220,160,.7)'); local(d, w * .4, 0, w * .56, 2.4, ['#c83a4a', '#2f8fd0', '#e0b030', '#e87ab0', '#3f9a5a', '#f0f0ee', '#7a4ab0']); pie(d, w); }
function pLibre11(d, w, h) { /* el edificio blanco del parqueadero de motos, 11-42 (se lee de occidente a oriente) */
  d.f(0, -1.2, w, h + 1.2, '#eeeeea'); d.f(0, 0, w * .2, 2.9, '#e8e4da'); d.f(0, 2.75, w * .24, .75, '#e8d84a'); d.t('PERFUMERÍA BIG BEN', w * .12, 3.12, .32, '#26262a', { wt: '900', mw: w * .22, lit: '#fff29a' }); local(d, .25, 0, w * .09, 2.5, ['#e8d84a', '#e08aa8', '#8ab4d8']); d.f(w * .13, .1, w * .08, 2.4, '#f0e060'); d.f(w * .23, .3, 1.1, 2.3, '#2f5f9a'); d.f(w * .32, 0, w * .4, 3.6, '#17171a'); d.bars(w * .32, 2.6, w * .4, 1, '#3a3a3e', .3); for (let k = 0; k < 40; k++) { const x = w * .33 + d.R() * w * .36; d.el(x, .5 + d.R() * 1.8, .22, .22, ['#2a2a2e', '#4a4a50', '#6a2a2a'][k % 3]); } d.t('11-42', w * .52, 3.72, .24, '#26262a', { mw: 1.4 });
  d.f(w * .7, 2.55, w * .3, .95, '#5a4a4a'); for (let k = 0; k < 5; k++) { const x = w * (.73 + k * .055); d.el(x, 3.05, .3, .33, ['#e8e4da', '#c83a4a', '#e8b0b0', '#d8d8d8', '#c8a0a0'][k]); d.f(x - .2, 2.98, .4, .14, '#17171a'); } local(d, w * .71, 0, w * .28, 2.5, ROPA); d.gl(w * .27, h - 1.3, .8, .8, { fr: '#c9c9c4' }); d.f(w * .245, 3.6, .6, .6, '#1c1c20'); d.lit(0, 0, 1, .1, '#000'); sucia(d, w, h, .5); pie(d, w); }
const ESP = { republicana: pRepublicana, coppi: pCoppi, pits: pPits, moderno: pModerno7, valvanera: pValvanera, tapiceria: pTapiceria, bicitodo: pBicitodo, marco: pMarco, balcones: pBalcones, motel: pMotel, asadero: pAsadero, panpollo: pPanPollo, social: pSocial, china: pChina, blanco11: pLibre11 };

/* ───────── carrera 7.ª, del viaducto a la calle 13 ───────── */
export const T7A = tramo({
  id: 'c78-7a', cra: 7, x0: 3482.6, x1: 3641.5, HW: 3.25, corr: -.05, semilla: 7100, esp: ESP, vecino: true, tono: .56, postes: S, comercio: 1, posteCol: [.62, .61, .58],
  cruces: [[3487, 'Cl. 13', { cebra: 'b', solo: 1 }], [3580, 'Cl. 12', { cebra: 'b', solo: 1 }], [3645.1, 'Cl. 11']],
  sinPoste: (q, s) => q < s(3512), farola: -1, salta: [[N, 3617, 3643], [N, 3590.5, 3619.5]],
  casas: [
    /* norte, de la calle 13 a la 12 */
    [N, 3493, 3503.9, { n: 3, h: 10.6, w: '#a8553a', m: 'lad', g: 'aCp', sh: '#c9c9c4', dc: K.ne, u: 'bv', u2: 'bv', bal: 'rej', vf: '#2a2422', av: A('DROGUERÍA ALEMANA', '#c8202a', '#ffffff', 'DOMICILIOS'), and: 1 }],
    [N, 3503.9, 3511.5, { n: 3, h: 11.2, w: '#d8d2c2', sucio: 1, desc: 1, fr: 1, tr: '#b8b09c', zo: '#9a9488', g: 'apr', u: 'VV', vf: '#3a3630', aw: '#4a4640', av: A('BARBERÍA CABALLEROS', '#2a3a6a', '#ffffff'), and: 3 }],
    [N, 3511.5, 3519.8, { n: 1, h: 5, w: '#ead9a8', zo: '#b8683a', zh: .8, tr: '#c87a3a', fr: 1, g: 'aCa', sh: '#e4e0d4', av: A('SCARAFAGGIO BIKES', '#26262a', '#e8c83a'), aw: '#d8d2c0', and: 1 }],
    [N, 3519.8, 3527.5, { n: 1, h: 4.8, w: '#3f8fd0', zo: '#26262a', g: 'aCa', sh: '#c9d4dc', av: A('BICIMANÍAS', '#2a6fb8', '#ffffff', 'TODO PARA SU BICICLETA'), and: 1 }],
    [N, 3527.5, 3535, { n: 1, h: 5.4, w: '#c02c2c', zo: '#7a1c1c', g: 'pAa'.replace('A', 'a'), dc: '#a83a2c', av: A('Sobre Ruedas', '#2a2628', '#ffffff', 'ACCESORIOS · REPUESTOS · BICICLETAS · SERVICIO TÉCNICO'), aw: '#8a8478', and: 1 }],
    [N, 3535, 3542.6, { n: 4, h: 13, w: '#8f8d86', w2: '#a5a39b', sucio: 1, desc: 1, g: 'aa', mg: 'gra', zo: '#1d1d21', zh: 3, u: 'bb', bal: 'rej', av: A('DALE PEDAL', '#1b1b1f', '#ffffff'), aw: '#2a2a2e', and: 1 }],
    [N, 3549, 3554.6, { n: 2, h: 7.6, w: '#6a5a54', zo: K.gr, g: 'aa', u: 'V', av: A('ACCESORIOS MOTOS ML', '#7a1c20', '#ffffff', 'LUJOS · REPUESTOS'), aw: '#3a3432', and: 1 }],
    [N, 3554.6, 3569, { esp: 'republicana', n: 1, h: 6.9, w: '#e6c98a' }],
    [N, 3569, 3575.6, { n: 3, h: 10.4, w: '#dfe0de', zo: '#8a8c90', zh: .6, g: 'aca', sh: '#8d8f92', u: 'bV', bal: 'rej', vf: '#2a2422', tr: '#a83a34', fr: 1, av: A('motocascos', '#17171b', '#ffffff'), and: 1 }],
    /* sur, de la calle 13 a la 12 */
    [S, 3497, 3516.9, { esp: 'tapiceria', n: 1, h: 5.2, w: '#eceae4' }],
    [S, 3516.7, 3529.2, { n: 1, h: 5.6, w: '#d98a5a', multi: [[0, .62, { n: 1, w: '#dc8a56', zo: '#8a4a2a', g: 'aCa', sh: '#c9c4b8', av: A('SURTIPLA', '#2f5fb0', '#ffffff'), aw: '#2f4f8a', and: 1 }], [.62, 1, { n: 1, w: '#e6dccb', g: 'Ca', sh: '#5a6a8a', av: A('BICICLETAS TORRES', '#c8322a', '#ffffff') }]] }],
    [S, 3529.2, 3538.4, { n: 2, h: 7.8, w: '#c4c2b8', w2: '#8fae6a', zo: '#6a6c66', g: 'aap', dc: '#3a3c40', ante: '#7fa85a', antem: 'r', u: 'J', vf: '#5a5a50', rj: '#4a4a44', av: A('ACUARIOS & MASCOTAS', '#e8e4da', '#2f6f3a'), aw: '#6a6c70', and: 1 }],
    [S, 3538.4, 3544.6, { esp: 'coppi', n: 1, h: 5.7, w: '#a8583c' }],
    [S, 3544.6, 3557.1, { n: 1, h: 5, w: '#e6d6a4', zo: '#8a3a30', zh: 1, multi: [[0, .5, { n: 1, w: '#e6d6a4', zo: '#8a3a30', zh: 1, g: 'pP', dc: '#4f7a4a', pc: '#4f7a4a' }], [.5, 1, { n: 1, w: '#ded6c0', zo: '#8a3a30', zh: .6, g: 'aca', sh: '#c9c9c4', av: A('VIDRIOS CAPRI', '#c8262c', '#ffffff', 'EXHIBICIONES') }]] }],
    [S, 3557.1, 3567.5, { n: 2, h: 7.6, w: '#e6e6e2', g: 'aa', zo: '#c9c9c4', u: 'B', bal: 'par', vf: '#3a3c40', av: A('HELMETS BOUTIQUE', '#e8e8e4', '#26262a') }],
    [S, 3567.5, 3575.9, { n: 3, h: 9.8, w: '#ded3b8', tr: '#a83a34', fr: 1, zo: '#a83a34', zh: .5, zm: 'bal', g: 'cpv', sh: '#b82a28', dc: '#4a3a30', u: 'vv', vf: '#3f6fc0', gl: 'az', av: A('EQUIPOS Y MASCOTAS JVC', '#8a6a3a', '#f4ecd8'), cerca: undefined }],
    /* sur, de la calle 12 al viaducto (en estas filas f0 es el oriente: la fachada se mira desde el norte) */
    [S, 3585, 3596.8, { n: 2, h: 6.9, w: '#d9dade', multi: [[0, .4, { n: 2, w: '#c2352f', zo: '#7a1c1c', g: 'aa', u: 'vv', vf: '#f0f0ee', av: A('CENTRO DE CASCOS', '#e8e8e4', '#b82a28') }], [.4, 1, { esp: 'pits', n: 2, w: '#d9dade' }]] }],
    [S, 3596.8, 3606.6, { n: 1, h: 5.2, w: '#3a3836', multi: [[0, .17, { n: 1, w: '#7fc89a', graf: .9, g: '.' }], [.17, 1, { n: 1, w: '#3a3836', g: 'aaa', av: A('LUJOS 7', '#1b1b20', '#d8d8e0', 'ACCESORIOS PARA MOTOS'), aw: '#4a4844' }]] }],
    [S, 3609, 3616.3, { n: 5, h: 15.2, w: '#94564a', w2: '#d8ceb8', fr: 1, tr: '#b8a88c', zo: '#7a3f36', zh: .8, g: 'cpc', sh: '#4a4c50', u: 'JJ', vf: '#3a3630', av: A('CONSULTA GRATIS', '#3fa0d8', '#ffffff') }],
    [S, 3619, 3626.7, { n: 4, h: 14.6, w: '#d99a94', w2: '#ddcfa4', fr: 1, tr: '#c4b488', g: 'aCp', sh: '#c9c9c4', dc: '#6a3a34', u: 'VV', vf: '#3a3a36', gl: 'az', av: A('SÉPTIMA AVENIDA', '#f0ece0', '#8a3a34') }],
    [S, 3626.7, 3632, { n: 3, h: 10.4, w: '#e4e2dc', zo: '#17171a', zh: .5, g: 'aa', u: 'B', bal: 'par', balc: '#b8503e', vf: '#3a3630', av: A('REFLECTIN', '#17171b', '#e8e040', 'TODO EN REFLECTIVOS'), aw: '#1d1d21' }],
    [S, 3632, 3637.7, { n: 1, h: 5.4, w: '#f0efea', g: 'ap', dc: '#c9c9c4', av: A('Apostar', '#2f4fb0', '#ffffff', 'la red de tu lado') }],
    [S, 3637.7, 3643, { n: 1, h: 6, w: '#eceae4', zo: '#b8b4aa', g: 'cp', sh: '#c9c9c4', dc: K.gr }],
  ],
  libres: [
    [N, 3542.6, 3549, { n: 4, h: 12.6, w: '#a5a39b', sucio: 1, desc: 1, zo: '#1d1d21', zh: 3, g: 'aa', u: 'B', bal: 'rej', av: A('ZONA MOTOS DEL CAFÉ', '#1f3f9a', '#ffffff'), aw: '#26262a' }, 4.85, 9],
    /* norte, de la calle 12 al viaducto: el mapa no trae estas casas */
    [N, 3584, 3589.4, { n: 4, h: 12.8, w: '#e0ab2c', lat: '#9a9b9c', zo: '#8a8c90', zh: 3, fr: 1, tr: '#b8862a', g: 'aa', u: 'V', vf: '#2a2c30', aw: '#2f7a62', av: A('MOTORALIA', '#1d2a24', '#e8e8e4') }, 5.2, 13],
    [N, 3589.4, 3595.6, { n: 1, h: 4.4, w: '#5a5852', lat: '#8d8b84', g: 'aa', av: A('TURBO MOTOS', '#26262a', '#e8e8e4', 'ACCESORIOS Y LUJOS'), aw: '#2c2c30' }, 5, 11],
    [N, 3595.6, 3601.2, { n: 1, h: 4.3, w: '#4a4844', lat: '#8d8b84', g: 'aa', av: A('MEGA MOTOS', '#b8262a', '#ffffff'), aw: '#26262a' }, 5, 11],
    [N, 3601.2, 3607, { n: 1, h: 4.7, w: '#d8d6cc', lat: '#a8a69c', zo: '#5fae3a', zh: .9, g: 'aa', av: A('SPEED FORROS', '#1d241c', '#8ad04a', 'FORROS PARA MOTOS Y ACCESORIOS') }, 5, 11],
    [N, 3607, 3613.8, { n: 1, h: 5.6, w: '#c9c4b4', lat: '#a8a69c', g: 'aP', pc: '#b8a888', av: A('TODOFORROS', '#1a1a1d', '#d82c28', 'Tapicería y accesorios · 311 723 7682', { alto: 0 }) }, 5, 11],
    [N, 3613.8, 3619.3, { n: 2, h: 7.6, w: '#2c2d31', lat: '#8a8a86', g: 'aa', u: 'V', vf: '#5a5c60', av: A('IMPERCASCOS', '#17171a', '#d8d84a') }, 5, 11],
    [N, 3619.3, 3641, { esp: 'blanco11', n: 2, h: 7.4, w: '#eeeeea' }, 5.6, 6],
  ],
  rayas: [['t', 3494, 3641, 0, .12], ['c', 3492, 3641, 3.02, .11], ['c', 3492, 3641, -3.02, .11], ['c', 3492.2, 3506, 0, .14]],
  flechas: [[3503, -1.6], [3503, 1.5], [3593, 0]], andenRayas: [[N, 3622, 3640]],
  trafico: [[1.6, .62, .5, 3492, 3638], [-1.6, .72, .3, 3492, 3638]],
  motor: { motos: [7, 7], dens: () => 0 },
  puestos: [[S, 3498, '#d8a030', 4.5], [S, 3500.5, '#3f9a5a', 4.5]],
  exhibe: [[N, 3602, 4.4, 'ropa'], [N, 3608, 2.4, 'ropa'], [N, 3590, 4, 'cascos'], [N, 3614.5, 3.6, 'cascos'], [N, 3632, 6, 'ropa'], [N, 3626, 4, 'cascos'], [N, 3625, .8, 'tablero', '#e8c22c'], [N, 3621, .8, 'tablero', '#e8e0c0'], [S, 3627.5, 3.5, 'ropa'], [S, 3617, .8, 'tablero', '#3fa0d8'], [N, 3506, 2, 'colchones'], [N, 3509, .8, 'tablero', '#e8e4da'], [N, 3499, .8, 'tablero', '#8a8ac0'], [S, 3558, 3, 'cascos'], [N, 3551, 3, 'ropa'], [S, 3531, 5, 'cascos'], [N, 3523, 3, 'ropa']],
  piezas: X => {
    const { c, frente, cuelga } = X, { BL, ZA } = c;
    /* vallas inclinadas sobre los techos: Todoforros y Lujos 7 */
    for (const [sd, a, b, z0, z1, of, t, sub, bg, fg] of [[N, 3606.6, 3613.8, 4, 6.3, 4.2, 'TODOFORROS', 'Tapicería y accesorios · 311 723 7682 · 317 404 5364', '#1a1a1d', '#d82c28'], [N, 3601.4, 3606.4, 3.3, 4.7, 4.5, 'SPEED FORROS', 'ACCESORIOS · FORROS PARA MOTO, CARROS', '#1d241c', '#8ad04a'], [S, 3597.2, 3604.8, 3.5, 5.3, 4.5, 'LUJOS 7', 'ACCESORIOS PARA MOTOS', '#1b1b20', '#e8e8f0']]) {
      const F = frente(sd, a, b, of), z = gt(F.a[0], F.a[1]) + ZA; caja(BL, F, 0, F.l, -.14, -.02, z + z0, z + z1, [.1, .1, .11]); cuelga(sd, { p0: enF(F, 0, 0, 0), p1: enF(F, F.l, 0, 0), z0: z + z0, z1: z + z1, below: 0, w: F.l, h: z1 - z0, paint: (d, w, h) => { d.f(0, 0, w, h, bg); d.t(t, w * .5, h * .62, h * .5, fg, { wt: '900', mw: w * .92, lit: fg }); d.f(0, 0, w, h * .26, '#e8e8e4'); d.t(sub, w * .5, h * .13, h * .16, '#1c1c20', { mw: w * .94 }); } }); }
    /* el aviso vertical de la Droguería Alemana y el voladizo de la esquina amarilla de la calle 12 */
    { const F = frente(N, 3503.2, 3504.6, 4.55), z = gt(F.a[0], F.a[1]) + ZA; caja(BL, F, 0, F.l, .02, .16, z + 3, z + 5.6, [.5, .12, .12]); cuelga(N, { p0: enF(F, 0, .18, 0), p1: enF(F, F.l, .18, 0), z0: z + 3, z1: z + 5.6, below: 0, w: F.l, h: 2.6, paint: (d, w, h) => { d.f(0, 0, w, h, '#c8202a'); d.f(0, 0, w, h * .4, '#e8c820'); d.t('Droguería', w / 2, h * .62, .22, '#ffffff', { mw: w * .9, lit: '#ffffff' }); d.t('Alemana', w / 2, h * .5, .22, '#ffffff', { mw: w * .9, lit: '#ffffff' }); d.t('DOMICILIOS', w / 2, h * .28, .2, '#1c1c20', { wt: '900', mw: w * .9 }); d.t('606 341 82 28', w / 2, h * .13, .18, '#1c1c20', { mw: w * .9 }); } }); }
    { const F = frente(N, 3583.4, 3589.4, 4.3), z = gt(F.a[0], F.a[1]) + ZA; for (const [a, b] of [[3.3, 6.2], [6.5, 9.4], [9.7, 12.6]]) { caja(BL, F, 0, F.l * .62, -.95, 0, z + a, z + a + 1.25, rgb('#e0ab2c')); caja(BL, F, F.l * .62, F.l, -.95, 0, z + a, z + b, rgb('#a5a6a8')); caja(BL, F, .1, F.l * .62, -.8, -.1, z + a + 1.25, z + b, [.16, .18, .2]); } }
  },
});

/* ───────── carrera 7.ª, de la calle 13 a la 14: frente al Parque La Libertad ───────── */
export const T7B = tramo({
  id: 'c78-7b', cra: 7, x0: 3384.8, x1: 3482.6, HW: 4.15, corr: .4, semilla: 7200, esp: ESP, vecino: false, tono: .56, postes: 0, comercio: 1, anden: 4, lienzo: [2048, 1024],
  cruces: [[3389, 'Cl. 14', { cebra: 'b', solo: 1 }], [3487, 'Cl. 13', { cebra: 'z', solo: -1 }]], paramento: [[S, 3393, 3478, 5.75]], farola: -1, salta: [[N, 3405, 3417.5], [N, 3398, 3407], [N, 3414, 3420]],
  casas: [
    [N, 3419.6, 3426.9, { n: 3, h: 10.4, w: '#d3c8b2', sucio: 1, fr: 1, tr: '#b8a88c', zo: '#7a7468', g: 'apa', dc: '#2f9a94', u: 'vb', bal: 'rej', rj: '#5a4a40', vf: '#5a4a40', teja: 1, av: A('LIBERTAD', '#1b1b1f', '#e8e4da'), aw: '#5a5650', and: 3 }],
    [N, 3428, 3434.4, { n: 1, h: 5.6, w: '#2c2d31', g: 'Pa', pc: '#3a3c40', av: A('SPORTS FITNESS', '#1a1a1d', '#5fb0e0', 'GIMNASIO') }],
    [N, 3434.2, 3441, { n: 1, h: 5, w: '#3a3630', g: 'Pa', pc: '#17171a', av: A('PARQUEADERO PRIVADO', '#e8c22c', '#17171a') }],
    [N, 3451.8, 3457, { n: 1, h: 5.2, w: '#e2dcc8', zo: K.gr, g: 'aa', av: A('EL QUÍMICO MARKET', '#2f7a4a', '#ffffff') }],
    [N, 3456.8, 3468, { n: 3, h: 10.2, w: '#d8d4c8', zo: K.go, g: 'aCaa', sh: '#8d8f92', u: 'VvV', vf: '#5a5c60', av: A('MUNDO DESECHABLES A&M', '#e8d23a', '#a82a22') }],
    [N, 3467.8, 3476, { esp: 'bicitodo', n: 2, h: 7.2, w: '#e6dcc0' }],
  ],
  libres: [
    [N, 3441, 3451.8, { esp: 'moderno', n: 3, h: 11, w: '#c9cac9', lat: '#d8d9d8' }, 6.2, 14],
    [N, 3406.2, 3419.6, { esp: 'valvanera', n: 3, h: 17.5, w: '#e2e2de' }, 6.4, 30],
  ],
  rayas: [['t', 3393, 3482, 1.4, .11], ['t', 3393, 3482, -1.5, .11], ['c', 3392, 3482, 3.95, .1]],
  trafico: [[2.8, .4, .45], [0, .7, .6], [-2.8, .55, .4]], motor: { motos: [6], dens: () => 0 },
  exhibe: [[N, 3420, 2.4, 'ropa'], [N, 3423.5, .8, 'tablero', '#26282c'], [N, 3427.3, .8, 'tablero', '#26282c'], [N, 3462, 3, 'sillas']],
  piezas: X => {
    /* la torre de la Valvanera: base cuadrada de aristas en ochava, fuste blanco de cuatro cuerpos, remate octogonal con friso ocre y su cruz */
    const { c, frente } = X, { BL, ZA } = c, F = frente(N, 3398.6, 3406.2, 6.3), z = gt(F.a[0], F.a[1]) + ZA, w = F.l, o = -w / 2 - .1, m = enF(F, w / 2, o, 0), bl = [.91, .91, .89], oc = [.82, .65, .3], gr = [.6, .63, .66];
    caja(BL, F, 0, w, -w - .1, -.1, z - 1.5, z + 6, bl); caja(BL, F, -.1, w + .1, -w - .2, 0, z + 6, z + 6.35, oc); caja(BL, F, w * .3, w * .7, -.12, .02, z, z + 4.2, [.13, .14, .15]);
    const R = w / 2 / Math.cos(Math.PI / 8); const oct = (z0, z1, r0, r1, col) => { for (let k = 0; k < 8; k++) { const a0 = (k + .5) / 8 * 6.2832, a1 = (k + 1.5) / 8 * 6.2832, P = (a, r, h) => enF(F, w / 2 + Math.cos(a) * r, o + Math.sin(a) * r, h), sh = .86 + .14 * Math.cos(a0 - 1), cc = col.map(v => v * sh); BL.quad(P(a1, r0, z + z0), P(a0, r0, z + z0), P(a0, r1, z + z1), P(a1, r1, z + z1), null, cc); BL.tri(enF(F, w / 2, o, z + z1), P(a0, r1, z + z1), P(a1, r1, z + z1), null, cc); } };
    oct(6.35, 21.5, R * .9, R * .88, bl); oct(21.5, 22, R * .96, R * .96, oc); oct(22, 25.2, R * .86, R * .84, bl); oct(25.2, 25.8, R * .92, R * .92, oc); oct(25.8, 27, R * .8, R * .5, [.78, .78, .74]); oct(27, 28, R * .42, R * .2, bl);
    for (let k = 0; k < 8; k++) { const a = (k + 1) / 8 * 6.2832, r = R * .84, G = { a: enF(F, w / 2 + Math.cos(a) * r, o + Math.sin(a) * r, 0).slice(0, 2) }, nx = Math.cos(a), ny = Math.sin(a); G.nx = F.tx * nx + F.nx * ny; G.ny = F.ty * nx + F.ny * ny; G.tx = -G.ny; G.ty = G.nx; for (const [h0, h1] of [[8, 12], [13, 17], [18, 20.8]]) caja(BL, G, -.45, .45, -.1, .06, z + h0, z + h1, gr); caja(BL, G, -.5, .5, -.1, .02, z + 22.6, z + 24.6, [.2, .22, .24]); for (const u of [-1.25, 1.2]) caja(BL, G, u, u + .08, -.1, .06, z + 6.5, z + 21.4, oc); }
    tubo(BL, m[0], m[1], z + 28, z + 28.6, .35, .3, [.55, .56, .55], 8); tubo(BL, m[0], m[1], z + 28.6, z + 30, .28, .12, [.5, .52, .5], 8); tubo(BL, m[0], m[1], z + 30, z + 30.35, .16, .1, [.5, .52, .5], 8);
  },
});

/* ───────── carrera 8.ª, de la calle 14 al viaducto ───────── */
export const T8A = tramo({
  id: 'c78-8a', cra: 8, x0: 3380.8, x1: 3628.4, HW: 4.2, corr: [[3385, -.4], [3470, -.4], [3484, 1.1], [3560, 1.1], [3574, 2.4], [3640, 2.4]], semilla: 8100, esp: ESP, tono: .7, postes: S, comercio: 1, lienzo: [4096, 2048],
  cruces: [[3385, 'Cl. 14'], [3476, 'Cl. 13', { cebra: 'b' }], [3569, 'Cl. 12'], [3632, 'Cl. 11']], paramento: [[N, 3391, 3470, 5.8]], sinPoste: (q, s) => q < s(3482), farola: -1,
  casas: [
    /* sur, de la calle 14 a la 13 (f0 es el oriente) */
    [S, 3394, 3409, { n: 2, h: 7.6, w: '#c9c9c4', multi: [[0, .4, { n: 2, w: '#e8d8a0', zo: K.gr, g: 'aac', sh: '#8d8f92', u: 'VV', av: A('COMPRAVENTA ORTIZ', '#e8c82a', '#1c1c20'), aw: '#3a3c40' }], [.4, 1, { n: 2, w: '#d8dcdc', zo: '#3a3c40', g: 'aaa', u: 'J', vf: '#dcdfe0', gl: 'az', av: A('MEGA FERIA', '#c8242a', '#ffffff', 'NACIONAL', { alto: 1 }), aw: '#2f8a5a' }]] }],
    [S, 3409, 3421.2, { n: 2, h: 7.4, w: '#e08a3a', multi: [[0, .5, { n: 2, w: '#5a9a3a', zo: '#c83a2a', g: 'aa', u: 'V', av: A('LA GRAN COSECHA', '#e8d23a', '#2f7a3a', 'FRUVER'), aw: '#c83a2a' }], [.5, 1, { n: 2, w: '#e08a3a', zo: '#c83a2a', g: 'aa', u: 'V', av: A("MUEBLES ANDREW'S", '#f0ece0', '#8a3a2a'), aw: '#3f8a4a' }]] }],
    [S, 3421.4, 3431.9, { esp: 'balcones', n: 5, h: 15.6, w: '#c9c5ba' }],
    [S, 3431.8, 3442.8, { esp: 'marco', n: 4, h: 13.4, w: '#8b8e94' }],
    [S, 3442.8, 3451.4, { n: 3, h: 9.6, w: '#dcdad4', zo: K.go, g: 'aac', sh: '#4a4c50', u: 'VV', vf: '#3a3c40', av: A('LIDO', '#c83a2a', '#ffffff', 'RESTAURANTE'), aw: '#c8803a' }],
    [S, 3451.4, 3464, { n: 1, h: 6.6, w: '#e08434', w2: '#e8b83a', zo: '#8a3a26', zh: .6, g: 'aaaa', cen: '#8d8f92', tr: '#8d8f92', fr: 1, av: A('MERCADO LA LIBERTAD', '#f0c83a', '#a83a22'), aw: '#c8602a' }],
    /* norte, de la calle 13 a la 12 */
    [N, 3483, 3490.6, { n: 2, h: 7.4, w: '#a8583c', m: 'lad', mg: 'x', zo: '#c8302c', zh: .9, g: 'aa', u: 'vv', vf: '#e6e3da', av: A('Pastelerías Madrileña', '#1f7a4a', '#ffffff'), and: 1 }],
    [N, 3490.6, 3494.7, { n: 1, h: 5, w: '#dcdcd6', zo: '#c8302c', g: 'a', av: A('CÁRNICOS', '#1b1b1f', '#ffffff'), aw: '#c8302c' }],
    [N, 3494.7, 3500.6, { n: 3, h: 9.8, w: '#c9bfa6', zo: K.gr, g: 'aa', u: 'V', av: A('MUEBLES LIHAN', '#2a3f7a', '#ffffff') }],
    [N, 3500.6, 3506.1, { n: 2, h: 6.8, w: '#e4e2dc', zo: '#8d8b84', g: 'rp', dc: '#26262a', rj: '#d8d8d4', u: 'B', bal: 'rej', vf: '#3a3230', av: A('LIBERTAD', '#1f6fc0', '#f08a2a', 'RANCHO Y DULCERÍA') }],
    [N, 3506.1, 3511.7, { n: 2, h: 6.8, w: '#e4e2dc', zo: '#6a6c70', g: 'pa', dc: '#26262a', u: 'B', bal: 'rej', vf: '#3a3230', av: A('CACHARRERÍA GUIOTH', '#e8e4da', '#8a3a2a') }],
    [N, 3524.6, 3532, { n: 3, h: 9.8, w: '#a34f3a', zo: K.go, g: 'aa', u: 'b', bal: 'rej', u2: 'V', vf: '#2a2422', av: A('EL MUNDO DE LOS MUEBLES', '#e8c83a', '#7a2a22') }],
    [N, 3532, 3544.9, { esp: 'asadero', n: 5, h: 15.6, w: '#cfcfca' }],
    [N, 3544.6, 3553.8, { n: 3, h: 9.8, w: '#dfe4e6', zo: '#8a9aa0', g: 'aCa', sh: '#c9ced2', u: 'BB', bal: 'par', balc: '#e8e6de', av: A('JOTA MUEBLES DAVID', '#2f7fc0', '#ffffff') }],
    [N, 3553.8, 3565.2, { n: 1, h: 5, w: '#e08a26', esp: 'panpollo' }],
    /* sur, de la calle 13 a la 12 */
    [S, 3482.5, 3497.7, { n: 4, h: 12.8, w: '#e2d6b4', tr: '#8a3038', fr: 1, zo: '#8a3038', zh: .6, g: 'aaca', sh: '#c9c9c4', u: 'VvV', vf: '#5a4a40', av: A('EDIFICIO VILLA 1', '#c8202a', '#ffffff', 'DROGUERÍA ALEMANA'), and: 1 }],
    [S, 3497.7, 3512.8, { n: 4, h: 12.8, w: '#c4a85a', mg: 'cua', m: 'bal', fr: 1, tr: '#6a6c70', zo: '#7a7a74', g: 'aaCa', sh: '#5a5c60', u: 'vB', bal: 'mad', vf: '#3a2c24', av: A('EL CONCORDE', '#2458a8', '#e8d23a', 'MUEBLES Y EXHIBICIONES') }],
    [S, 3512.8, 3524.2, { n: 5, h: 16, w: '#cfc8b6', zo: K.go, zh: 1, g: 'aCpa', sh: '#7a7c80', dc: '#3a3c40', u: 'VbV', bal: 'rej', av: A('MELANIE MUEBLERÍA LA 8A', '#7a2a5a', '#ffffff') }],
    [S, 3524.2, 3541.2, { esp: 'motel', n: 3, h: 10, w: '#e2cf9c' }],
    /* norte, de la calle 12 a la 11 */
    [N, 3572.5, 3583.5, { n: 3, h: 10.4, w: '#dccfa4', lm: 'lad', zo: '#8a3a30', fr: 1, tr: '#b8a878', g: 'aCaa', sh: '#c9c4b4', u: 'vVv', vf: '#3a3230', rj: '#3a3230', teja: 1, av: A('ASADERO & RESTAURANTE', '#c8302c', '#ffffff'), aw: '#c8302c' }],
    [N, 3583.5, 3592, { n: 3, h: 10, w: '#a3a29b', sucio: 1, desc: 1, zo: '#8a2c28', mg: 'x', g: 'aap', dc: '#c89a2a', u: 'Vv', vf: '#e6e3da', av: A('TIENDA', '#8a2c28', '#e8dcc0', '', { alto: 0 }), aw: '#e0a82a' }],
    [N, 3591.8, 3598, { n: 3, h: 9.6, w: '#d6ceb4', zo: K.gr, g: 'ap', dc: '#5a4a40', u: 'B', bal: 'par', balc: '#8d908f', av: A('RESIDENCIA FAMILIAR', '#e8e4da', '#2a4a8a') }],
    [N, 3609, 3624.2, { esp: 'china', n: 2, h: 7, w: '#e2d8bc' }],
    /* sur, de la calle 12 a la 11 */
    [S, 3572.5, 3599.6, { n: 4, h: 11.6, w: '#dccfae', multi: [[0, .28, { n: 4, w: '#b8aa8a', zo: K.go, g: 'cPa', sh: '#5a5c60', u: 'BV', bal: 'rej' }], [.28, .56, { n: 4, w: '#a9a294', zo: K.gr, g: 'PcP', pc: '#4a4c50', u: 'VV', vf: '#3a3c40', av: A('PARQUEADERO', '#e8c82a', '#17171a') }], [.56, 1, { n: 3, w: '#ddd0ae', fr: 1, tr: '#b03440', zo: '#8a8478', g: 'aCaC', sh: '#c9c4b4', u: 'JJ', vf: '#3a3630', av: A('COLCHONES Y MUEBLES', '#c8302c', '#ffffff') }]] }],
    [S, 3599.6, 3609, { n: 4, h: 12.6, w: '#a89c70', zo: '#6a6c70', g: 'aP', pc: '#b86a3a', u: 'BV', bal: 'rej', rj: '#e8e8e4', vf: '#e8e8e4', av: A('COMPRAVENTA', '#1f3f7a', '#ffffff', '335 57 21') }],
    [S, 3609, 3614, { n: 3, h: 10.2, w: '#dedfdc', sucio: 1, zo: '#e0b02c', zh: .5, g: 'aa', u: 'V', vf: '#3a3c40', av: A('PICOTEO', '#e0b02c', '#17171a') }],
    [S, 3614, 3619.4, { n: 3, h: 10, w: '#c46a42', m: 'cua', mg: 'x', zo: '#7a3a2a', g: 'aa', u: 'V', vf: '#e6e3da', av: A('LAVADORAS DEL RISARALDA', '#f0ead8', '#a8322a') }],
    [S, 3619.4, 3627.2, { n: 4, h: 12.4, w: '#d0665a', fr: 1, tr: '#6fae5a', zo: '#c89a4a', zh: 1.2, g: 'Paa', pc: '#4a4c50', u: 'VV', vf: '#5a5c5a', av: A('LA GRAN MANSIÓN', '#e8d23a', '#a8302a', 'RESTAURANTE') }],
  ],
  libres: [
    [N, 3511.7, 3524.6, { n: 3, h: 9.8, w: '#e9e9e6', lat: '#8f7a68', zo: '#d8d8d4', g: 'aCaa', sh: '#c9c9c4', u: 'vBv', u2: 'BB', bal: 'rej', vf: '#2a3a7a', gl: 'az', av: A('Paula Andrea', '#17171b', '#e8b83a', 'MUEBLES & COLCHONES'), aw: '#3a7a5a' }, 6.2, 12],
    [S, 3547, 3556, { n: 3, h: 10, w: '#b3a184', m: 'pie', mg: 'x', zo: '#8a8478', g: 'cCp', sh: '#e8e8e4', dc: '#c9ccd0', u: 'VV', vf: '#2a2422', av: A('HOTEL', '#d8c86a', '#26262a', 'CORTIJO') }, 5.7, 10],
    [S, 3556, 3565, { n: 4, h: 12.4, w: '#3f6a5c', m: 'bal', mg: 'x', zo: '#2a4a40', g: 'aca', sh: '#4a4c50', u: 'B', bal: 'rej', rj: '#c9ccd0', gl: 'az', vf: '#dfe3e5', av: A('NOCHES DE LUNA', '#2a2a5a', '#e8d86a') }, 5.7, 10],
    [N, 3598.6, 3609, { esp: 'social', n: 1, h: 4.9, w: '#c03038', lat: '#3a3436' }, 6.6, 12],
  ],
  rayas: [['a', 3473, 3479, 0, .12, 'a'], ['c', 3482, 3500, 0, .1], ['c', 3563, 3564.4, 0, 0]],
  trafico: [[.2, .3, .3, 3391, 3470], [.1, .3, .3, 3482, 3564], [.1, .3, .3, 3574, 3626]], parqueados: [],
  motor: { dens: (bi, sd) => (sd > 0 ? [0, .4, .3][bi] : [.45, .6, .5][bi]), camion: bi => [.2, .55, .4][bi], taxi: () => .12, motos: [7, 6, 8] },
  arboles: [[3514.5, S, 9.5, 'ficus', 5.1], [3519.5, S, 10, 'ficus', 5.1]],
  puestos: [[N, 3396, '#2f6fb8'], [N, 3401, '#d8482a'], [N, 3406, '#3f9a5a'], [N, 3411, '#e8c83a'], [N, 3416.5, '#2f4fa8'], [N, 3422, '#8a5ab0'], [N, 3429, '#c83a4a'], [N, 3441, '#d87a2a'], [N, 3455, '#2f6fb8'], [N, 3462, '#d8a030'], [S, 3456, '#e88aa8'], [S, 3459.5, '#8a5ab0'], [S, 3463, '#e8c83a'], [S, 3412, '#e8c83a'], [N, 3483, '#3f9a5a'], [S, 3486, '#d8482a'], [S, 3553, '#e8c83a'], [N, 3576, '#3a3c40']],
  exhibe: [[S, 3410, 9, 'frutas'], [S, 3398, 3, 'ropa'], [S, 3424, 4, 'ropa'], [S, 3434, 4, 'ropa'], [S, 3431, .8, 'tablero', '#e8d23a'], [N, 3513, 5, 'sillas'], [N, 3525, 4, 'sillas'], [S, 3500, 6, 'sillas'], [N, 3546, 5, 'sillas'], [S, 3514, 6, 'sillas'], [N, 3520, 2, 'colchones'], [S, 3575, 2, 'colchones'], [N, 3612, .8, 'tablero', '#e8d84a'], [N, 3615, 6, 'ropa'], [S, 3614.6, 3, 'sillas']],
  piezas: X => {
    const { c, frente, cuelga, s } = X, { BL, ZA, marcoEje } = c;
    /* avisos de bandera: Motel del Café, Hotel California, Parqueadero */
    for (const [sd, x, of, a, h0, h1, t, bg, fg, ca] of [[S, 3541.4, 5.9, 1.1, 3.4, 7.2, ['PARKING', 'MOTEL', 'DEL CAFÉ'], '#c82a3a', '#e8e04a', [.6, .12, .18]], [N, 3609, 6.3, .8, 3.2, 6.8, ['H', 'O', 'T', 'E', 'L'], '#c9d4e4', '#2a5fc0', [.7, .74, .8]], [S, 3425, 6.1, 1.1, 3.2, 6.4, ['PAR', 'QUEA', 'DERO'], '#e8c22c', '#17171a', [.8, .66, .14]], [S, 3613.6, 6, .7, 3, 5.8, ['A', 'S', 'E', 'O'], '#17171a', '#e8c22c', [.1, .1, .1]], [S, 3551, 5.6, .9, 3.4, 7, ['H', 'O', 'T', 'E', 'L'], '#d8c86a', '#26262a', [.7, .64, .3]]]) {
      const M = marcoEje(s(x), sd * of), z = gt(M.a[0], M.a[1]) + ZA; caja(BL, M, -.09, .09, sd > 0 ? -a : 0, sd > 0 ? 0 : a, z + h0, z + h1, ca);
      for (const g of [1, -1]) { const P = o => [M.a[0] + M.tx * .11 * g + M.nx * o, M.a[1] + M.ty * .11 * g + M.ny * o, 0], p = P(sd > 0 ? -a : 0), q = P(sd > 0 ? 0 : a); cuelga(sd, { p0: g > 0 ? p : q, p1: g > 0 ? q : p, z0: z + h0, z1: z + h1, below: 0, w: a, h: h1 - h0, paint: (d, w, h) => { d.f(0, 0, w, h, bg); t.forEach((l, k) => d.t(l, w / 2, h * (1 - (k + .5) / t.length), Math.min(.6, h / t.length * .62), fg, { wt: '900', mw: w * .86, lit: fg })); } }); } }
    /* el edificio de los balcones oscuros: losas y antepechos de bulto */
    { const l = X.lote(S, 3426); if (l) { const F = l.F, w = F.l, hb = 3.4, hf = (l.h - hb) / 4; for (let j = 0; j < 4; j++) { const z = l.zb + hb + j * hf; caja(BL, F, w * .5, w * .97, .05, 1.05, z - .14, z, [.6, .58, .54]); caja(BL, F, w * .5, w * .97, .95, 1.05, z, z + .95, [.16, .16, .17]); for (const u of [w * .5, w * .97 - .1]) caja(BL, F, u, u + .1, .05, .95, z, z + .95, [.16, .16, .17]); } } }
    /* el portal de reja naranja del parque de la calle 11 */
    { const F = frente(N, 3624.6, 3628, 6.6), z = gt(F.a[0], F.a[1]) + ZA; for (let u = 0; u <= F.l; u += 1.6) caja(BL, F, u, u + .07, -.04, .04, z - .4, z + 2.2, [.72, .28, .16]); for (const h of [.1, 2.1]) caja(BL, F, 0, F.l, -.03, .03, z + h, z + h + .06, [.72, .28, .16]); }
  },
});
