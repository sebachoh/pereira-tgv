/* Carrera 7.ª, tramo 3 (empezado): de la calle 20 a la 21, la cuadra de la Catedral. Street View de marzo de 2024.
   Costado norte, de oriente a occidente: la torre de ladrillo de la esquina con el almacén La Catedral (ya era de plazabolivar.js), el edificio
   blanco de balcones grises con Divas in y GMO, el de muro de vidrio sobre arcos, Big John y Kosmetic, la casa de dos pisos con Apostar,
   San Antonio y el asadero, y los locales bajos de la esquina de la calle 21. Al sur, el costado de la Catedral, que es de landmarks.js.
   La calzada es de adoquín gris, con raya blanca discontinua a la derecha, delineadores amarillos antes de la esquina y farolas pardas.
   Estimado: las alturas, el reparto fino de cada local y las traseras. Falta por mirar de la calle 21 hacia el occidente y toda la carrera 8.ª desde la 20. */
import { tramo, N, S, tubo, gt, pie, local, letrero } from './carreras78.js';

const VAR = ['#e0b030', '#c83a4a', '#3f8fd0', '#e87aa8', '#e8e4da'], G2 = { c0: '#5a6870', c1: '#1c2329', fr: '#3a3e42', lit: 'rgba(255,226,180,.5)' };
const fondo = (d, w, h, c) => d.f(0, -1.2, w, h + 1.2, c), g = (m, x) => Object.assign({}, G2, { m }, x || {});
const cortina = (d, x, w, h, c) => { d.f(x, 0, w, h, c); for (let y = .12; y < h; y += .13) d.f(x, y, w, .03, 'rgba(0,0,0,.24)'); };

/* blanco de tres pisos con balcones corridos de antepecho gris; abajo, panel negro calado, la vitrina de Divas in y la cortina de GMO */
function pDivas(d, w, h) {
  fondo(d, w, h, '#deddd8'); const hf = (h - 3.9) / 2; for (let j = 0; j < 2; j++) { const y = 3.9 + j * hf; d.f(0, y + .1, w, hf - .55, '#2b2f34'); d.gl(.2, y + 1.1, w - .4, hf - 1.75, g(1.7)); d.f(0, y - .12, w, .34, '#eceae5'); d.f(0, y + .22, w, .92, '#50565e'); for (let q = .5; q < w - .3; q += 1.15) d.f(q, y + .38, .1, .6, '#d9dad8'); }
  d.f(0, h - .5, w, .5, '#c9c7c0'); d.f(0, -1.2, w, 4.9, '#1f2023'); for (const x of [0, w * .5]) for (let q = 0; q < 5; q++) for (let y = .2; y < 3.5; y += .42) d.poly([[x + .1 + q * .2, y], [x + .24 + q * .2, y + .12], [x + .12 + q * .2, y + .3]], '#4a4c50');
  d.f(w * .12, 0, w * .37, 3.5, '#26231f'); local(d, w * .12, 0, w * .37, 2.2, VAR); d.t('Divas in', w * .3, 2.75, .72, '#e0508e', { wt: '900', mw: w * .34, lit: '#ff7ab4' }); d.t('BOLSOS & ACCESORIOS', w * .3, 2.45, .2, '#e8c0d2', { mw: w * .32 });
  cortina(d, w * .62, w * .36, 2.75, '#6d6f72'); d.graf(w * .64, .5, w * .3, 1.3, 2); d.t('GMO', w * .78, 3.05, .55, '#f0f0ee', { wt: '700', mw: w * .2 }); pie(d, w);
}
/* muro de vidrio oscuro en retícula sobre un pórtico crema de tres arcos, pintado de grafitis */
function pArcos(d, w, h) {
  fondo(d, w, h, '#cfc4a4'); d.f(0, 4.1, w, h - 4.1, '#1d2329'); const n = Math.round(w / 1.25), m = w / n; for (let y = 4.3; y < h - .4; y += 1.32) for (let k = 0; k < n; k++) { const q = d.R(); d.f(k * m + .05, y, m - .1, 1.22, q < .3 ? '#33434f' : q < .62 ? '#465a68' : q < .85 ? '#5f7685' : '#8ca2b0'); if (d.R() < .2) d.lit(k * m + .05, y, m - .1, 1.22, 'rgba(255,232,190,.6)'); }
  d.f(0, h - .35, w, .35, '#30363b'); d.f(0, 3.85, w, .3, '#a59a7c'); for (let k = 0; k < 3; k++) { const c = w * (k + .5) / 3, r = w * .115; d.f(c - r, 0, r * 2, 2.35, '#231f1b'); d.poly(Array.from({ length: 13 }, (_, i) => { const t = i / 12 * 3.1416; return [c + Math.cos(t) * r, 2.35 + Math.sin(t) * r]; }), '#231f1b'); d.lit(c - r, .1, r * 2, 2.3, 'rgba(255,214,160,.55)'); }
  for (const u of [.02, .3, .64, .92]) d.graf(w * u, .3, w * .07, 1.3, 2); pie(d, w);
}
/* Big John: concreto gris, alero negro en pendiente sobre el ventanal, y Kosmetic abajo */
function pBigJohn(d, w, h) {
  fondo(d, w, h, '#a3a19c'); d.poly([[0, h - 1.5], [w, h - .75], [w, h], [0, h]], '#34302f'); d.gl(w * .56, 4.1, w * .44, h - 5.7, g(1.5)); d.f(w * .56, 3.75, w * .44, .4, '#c6c5c1');
  d.f(w * .13, 5.5, .85, .85, '#e9e9e6'); d.f(w * .13 + .16, 5.68, .5, .5, '#8d8b86'); d.t('BIG JOHN', w * .28, 4.3, .92, '#cf2f2c', { wt: '900', mw: w * .5, lit: '#ff5a50' });
  d.f(0, 2.95, w * .56, .85, '#1b1b1d'); d.t('KOSMETIC', w * .15, 3.17, .42, '#f2f2f0', { wt: '900', mw: w * .24, lit: '#ffffff' }); d.t('KOSMETIC', w * .42, 3.17, .42, '#f2f2f0', { wt: '900', mw: w * .24, lit: '#ffffff' });
  d.f(0, 0, w * .15, 2.9, '#d8d3c0'); d.graf(w * .01, .5, w * .13, 1.4, 3); local(d, w * .17, 0, w * .37, 2.85, ['#e87aa8', '#d8a0c0', '#c83a4a', '#e8e4da']);
  d.f(w * .58, -.1, w * .4, 3.6, '#1c1d1f'); d.f(w * .78, 0, .05, 3.4, '#45474a'); for (const x of [.74, .83]) { d.el(w * x, 1.5, .2, .24, '#8b8478'); d.el(w * x, 1.5, .12, .15, '#1c1d1f'); } d.f(w * .98, 0, w * .02, 3.6, '#a4674a'); pie(d, w);
}
/* la casa blanca y gris de dos pisos, con balcones y alero; asadero, San Antonio y Apostar */
function pBalcones(d, w, h) {
  fondo(d, w, h, '#dad9d5'); d.f(0, h - .55, w, .55, '#6b6c6d'); for (const [x, a] of [[.02, .27], [.34, .3]]) { d.f(w * x, 3.95, w * a, h - 4.7, '#6f7274'); d.gl(w * (x + .03), 4.1, w * (a - .06), h - 5.2, g(1.3)); d.f(w * x, 3.7, w * a, .4, '#3d3f42'); for (let q = w * x; q < w * (x + a) - .05; q += .24) d.f(q, 4.1, .07, .95, '#efeeea'); d.f(w * x, 5, w * a, .09, '#efeeea'); }
  d.gl(w * .72, 4.5, w * .22, 1.6, g(.9)); d.f(w * .7, 4.36, w * .26, .12, '#f0efea'); d.f(w * .27, 3.95, w * .08, 1.6, '#e8d84a'); d.f(w * .27, 5.1, w * .08, .4, '#c8322a'); d.t('SE ARRIENDA', w * .31, 5.2, .2, '#ffffff', { mw: w * .075 }); d.t('OFICINAS Y LOCALES', w * .31, 4.55, .17, '#2a2a2a', { mw: w * .07 });
  d.f(0, -1.2, w * .34, 4.7, '#d5592c'); letrero(d, 0, 2.75, w * .34, .85, 'ASADERO', '#d96a2e', '#2f6a3a', ''); cortina(d, w * .02, w * .13, 2.6, '#5a4a42'); cortina(d, w * .18, w * .13, 2.6, '#5a4a42');
  letrero(d, w * .35, 2.75, w * .32, .95, 'San Antonio #1', '#2a5aa0', '#f2e2a0', ''); cortina(d, w * .36, w * .3, 2.6, '#55585b');
  letrero(d, w * .7, 2.65, w * .3, 1, 'Apostar', '#c8202c', '#ffffff', 'CENTRO ESPECIALIZADO'); d.f(w * .77, 0, w * .23, 2.65, '#b5222b'); local(d, w * .79, 0, w * .2, 2.4, ['#c8202c', '#e8e4da', '#e0b030']); pie(d, w);
}
/* los locales bajos de la esquina de la calle 21 */
function pClaro(d, w, h) {
  fondo(d, w, h, '#45474b'); d.f(0, h - .2, w, .2, '#2f3134'); letrero(d, w * .12, h - 1.35, w * .5, .95, 'Claro', '#c8202c', '#ffffff', 'SMART MÓVIL'); local(d, w * .04, 0, w * .4, 2.5, ['#e0b030', '#d87a3a', '#e8e4da', '#c83a3a']); d.t('VIDRIO 3D · ESTUCHE · CERÁMICO', w * .28, 2.6, .22, '#f0f0ee', { mw: w * .42 }); cortina(d, w * .5, w * .47, 2.6, '#8c2a30'); pie(d, w);
}
function pPacman(d, w, h) {
  fondo(d, w, h, '#4a4c50'); d.f(0, h - .2, w, .2, '#2f3134'); d.t('PAC-MAN', w * .5, h - 1, .75, '#f0cc2a', { wt: '900', mw: w * .85, lit: '#ffe04a' }); d.t('Pizza', w * .5, h - 1.6, .5, '#f0e8d8', { it: 1, mw: w * .4, lit: '#ffffff' }); local(d, w * .06, 0, w * .56, 2.5, ['#c83a3a', '#e0b030', '#e8e4da']); d.f(w * .68, 0, w * .24, 2.3, '#26262a'); pie(d, w);
}

const ESP = { divas: pDivas, arcos: pArcos, bigjohn: pBigJohn, balcones: pBalcones, claro: pClaro, pacman: pPacman };

/* ───────── carrera 7.ª, de la calle 21 a la 20 ───────── */
export const T7D = tramo({
  id: 'c78-7d', cra: 7, x0: 2736.5, x1: 2828.6, HW: 2.1, corr: [[2741, .6], [2830, .5]], semilla: 7400, esp: ESP, piso: 'adoquin', tono: .95, postes: 0, comercio: 1, anden: 4.6, lienzo: [2048, 2048], farola: -1, salta: [[N, 2808.8, 2832], [S, 2736, 2832]],
  paramento: [[S, 2736, 2754, 6], [S, 2754, 2829, 4.7], [N, 2808.6, 2829, 3.9]],
  cruces: [[2741, 'Cl. 21', { cebra: 'b', solo: 1 }], [2833, 'Cl. 20']],
  casas: [
    [N, 2746, 2752.3, { esp: 'pacman', lado: -1, n: 1, h: 4.7, w: '#4a4c50', aw: '#9a2a30' }],
    [N, 2752.3, 2761.4, { esp: 'claro', n: 1, h: 4.7, w: '#45474b', aw: '#9a2a30' }],
    [N, 2761.4, 2776.5, { esp: 'balcones', n: 2, h: 7.6, w: '#dad9d5' }],
    [N, 2776.5, 2787, { esp: 'bigjohn', n: 2, h: 8.8, w: '#a3a19c' }],
    [N, 2787, 2798, { esp: 'arcos', n: 5, h: 16.2, w: '#4a5a66' }],
    [N, 2798, 2809, { esp: 'divas', n: 3, h: 10.6, w: '#deddd8' }],
  ],
  rayas: [['t', 2747, 2826, 1.05, .11]], flechas: [[2752, -.55]],
  trafico: [[-.5, .4, .35, 2750, 2824]],
  motor: { motos: [0, 1, 0, 0, 1], dens: () => 0 },
  puestos: [],
  piezas: X => { const { c, s } = X, { BL, ZC, pt } = c, y = [.93, .7, .12]; for (const x of [2748, 2750.6, 2753.2, 2755.8]) { const p = pt(s(x), .8), z = gt(p[0], p[1]) + ZC; tubo(BL, p[0], p[1], z, z + .85, .06, .05, y, 6); tubo(BL, p[0], p[1], z, z + .05, .14, .14, y, 8); } },
});
