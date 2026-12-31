/* Las fachadas del barrio El Jardín (eljardin.js): 46 dibujos de 6,5 m de frente en un solo lienzo, más los costados y los fondos. Salen de lo que se ve en Street
   View (abril de 2024): pañete blanco, crema, ocre o salmón; ventanas corredizas de marco oscuro con reja; portones de listones de madera o de lámina; zócalos de
   piedra o ladrillo; vanos en arco; casas bajas de un piso y las reformadas de tres. Cada ficha dice dónde quedan el garaje, la puerta y el balcón, para que las
   piezas de bulto (tejadillo, baranda, reja) caigan en su sitio. Los avisos de las tiendas son genéricos. */
import { atlas, rnd } from './pintadas.js';
export const FW = 6.5, FP = 2.75;
const LZ = ['#ffd58a', '#ffe3ae', '#e9eef6', '#ffc978'];

function muro(d, w, h, col) { d.f(0, 0, w, h, col); d.n(0, 0, w, h, 14, ['rgba(90,84,70,.022)', 'rgba(255,255,255,.03)', 'rgba(60,60,50,.018)'], .04, .3); for (let k = 0; k < 7; k++) { const x = d.R() * w, a = h * (.15 + d.R() * .4); d.g(x, h - a, .04 + d.R() * .12, a, 'rgba(60,58,48,.16)', 'rgba(60,58,48,0)'); } d.g(0, 0, w, .7, 'rgba(70,60,45,0)', 'rgba(70,60,45,.2)'); }
function piedra(d, x, y, w, h, t) {
  if (t === 'ladrillo') { d.f(x, y, w, h, '#a5573d'); for (let q = 0, j = 0; q < h; q += .085, j++) { d.f(x, y + q, w, .014, 'rgba(230,205,185,.5)'); for (let p = (j & 1) * .125; p < w; p += .25) { d.f(x + p, y + q, .014, Math.min(.085, h - q), 'rgba(230,205,185,.4)'); if (d.R() < .3) d.f(x + p, y + q, Math.min(.24, w - p), Math.min(.075, h - q), 'rgba(60,20,10,.14)'); } } }
  else if (t === 'piedra') { d.f(x, y, w, h, '#8d8478'); for (let q = 0; q < h; q += .16) for (let p = 0; p < w;) { const a = Math.min(.18 + d.R() * .38, w - p); d.f(x + p + .012, y + q + .012, Math.max(.01, a - .024), Math.min(.136, h - q), ['#b5a68e', '#9a8d7c', '#c0b49e', '#857a6c', '#a89474'][(d.R() * 5) | 0]); p += a; } }
  else if (t) d.f(x, y, w, h, t); if (t) d.f(x, y + h, w, .03, 'rgba(0,0,0,.18)');
}
/* ventana corrediza con cortina, reja y alféizar; a: en arco */
function vent(d, x, y, w, h, o) {
  o = o || {}; const fr = o.fr || '#2b2724', lz = o.lz ? LZ[(d.R() * 4) | 0] : null;
  d.f(x - .07, y - .07, w + .14, h + .14, o.ma || 'rgba(0,0,0,.18)'); d.gl(x, y, w, h, { fr, m: w / Math.max(2, Math.round(w / .72)), mw: .05, c0: '#5f7480', c1: '#262d33', lit: lz });
  const c = ['rgba(236,230,214,.78)', 'rgba(205,190,165,.75)', 'rgba(244,243,238,.7)', 'rgba(150,120,95,.6)'][(d.R() * 4) | 0], a = d.R(); if (a < .5) { d.f(x + .05, y + .05, w * .3, h - .1, c); d.f(x + w * .7, y + .05, w * .3 - .05, h - .1, c); } else if (a < .85) d.f(x + .05, y + .05, w - .1, h - .1, c); for (let q = x + .12; q < x + w - .08; q += .14) if (a >= .5 && a < .85 || q < x + w * .3 || q > x + w * .7) d.f(q, y + .06, .025, h - .12, 'rgba(0,0,0,.07)');
  if (o.re) { const k = o.rc || '#1c1b1b'; for (let q = x + .06; q < x + w; q += .125) d.f(q, y, .024, h, k); for (const f of [.02, .34, .66, .97]) d.f(x, y + h * f - .012, w, .026, k); if (o.re > 1) for (let q = x + .31; q < x + w - .2; q += .5) { d.el(q, y + h * .5, .1, .1, k); d.el(q, y + h * .5, .07, .07, '#4a5258'); } }
  d.f(x - .12, y - .15, w + .24, .08, o.al || 'rgba(255,255,255,.55)'); d.f(x - .12, y - .19, w + .24, .04, 'rgba(0,0,0,.2)');
  if (o.arco) { const N = 9, P = []; for (let i = 0; i <= N; i++) { const t = Math.PI * i / N; P.push([x + w / 2 - Math.cos(t) * w / 2, y + h - .45 + Math.sin(t) * .45]); } d.poly([[x - .02, y + h - .45], ...P.slice(0, 5), [x + w / 2, y + h + .02], [x - .02, y + h + .02]], o.col); d.poly([[x + w / 2, y + h + .02], ...P.slice(5), [x + w + .02, y + h - .45], [x + w + .02, y + h + .02]], o.col); }
}
function puerta(d, x, w, t) {
  d.f(x - .07, 0, w + .14, 2.22, 'rgba(0,0,0,.2)'); const c = { mad: '#6a4128', met: '#4a4d50', bla: '#d9d9d5', neg: '#26272a', caf: '#4b3022' }[t]; d.f(x, 0, w, 2.14, c);
  if (t === 'neg' || t === 'met') { d.f(x + .1, .1, w - .2, .85, 'rgba(255,255,255,.08)'); d.gl(x + .12, 1.1, w - .24, .92, { fr: c, c0: '#6b7a82', c1: '#39434a' }); d.bars(x + .12, 1.1, w - .24, .92, '#17181a', .12); } else for (const [y, h] of [[.18, .7], [1.02, .95]]) { d.f(x + .12, y, w - .24, h, 'rgba(0,0,0,.24)'); d.f(x + .16, y + .04, w - .32, h - .08, 'rgba(255,210,160,.14)'); } d.f(x + w - .14, 1, .06, .14, '#cfae58'); d.f(x - .1, 0, w + .2, .07, '#8c877b');
}
function porton(d, x, w, t) {
  const h = 2.35; d.f(x - .09, 0, w + .18, h + .1, '#1b1b1c');
  if (t === 'enr') { d.sh(x, 0, w, h, '#a9adae'); return; }
  const n = Math.max(3, Math.round(w / .72)), g = w / n, c = t === 'mad' ? ['#7a4a2b', '#6e4226', '#84532f'] : t === 'bla' ? ['#dcdcd8', '#d3d3ce', '#e3e3df'] : t === 'neg' ? ['#2e3032', '#292b2d', '#333638'] : ['#7c6a4a', '#76654a', '#81704f'];
  for (let k = 0; k < n; k++) { d.f(x + k * g + .025, .05, g - .05, h - .1, c[k % 3]); if (t === 'mad') for (let q = .05; q < g - .05; q += .09) d.f(x + k * g + q, .05, .012, h - .1, 'rgba(0,0,0,.3)'); else { d.f(x + k * g + .09, .16, g - .18, .8, 'rgba(0,0,0,.16)'); for (let q = 1.15; q < 2.1; q += .12) d.f(x + k * g + .1, q, g - .2, .05, 'rgba(0,0,0,.4)'); } }
}
const TIENDAS = [['TIENDA', '#c8202c', '#fff', ['#e8402c', '#f2c230', '#2f7fd0', '#3da35a']], ['PANADERÍA', '#8a4a1f', '#ffe9b0', ['#d9a55a', '#c98a3a', '#e8c98a']], ['MINIMERCADO', '#2f8f4a', '#fff', ['#3da35a', '#f08a24', '#e8402c', '#f2c230']], ['DROGUERÍA', '#1f56b0', '#fff', ['#e6eef6', '#9fc3e6', '#f4f4f4']], ['PAPELERÍA', '#e0a02a', '#22252a', ['#2f7fd0', '#e85a9a', '#f2c230', '#fff']], ['PELUQUERÍA', '#7a2f78', '#fff', ['#e85a9a', '#d8c4e0', '#fff']]];
function tienda(d, x, w, k) {
  const [t, f, l, P] = TIENDAS[k]; d.f(x - .06, 0, w + .12, 2.28, '#26241f'); d.f(x, 0, w, 2.22, '#4a4136'); d.lit(x, 0, w, 2.22, '#ffe6b4');
  for (let j = 0; j < 4; j++) { const y = .75 + j * .38; d.f(x + .05, y - .04, w - .1, .04, '#d8d2c4'); for (let q = x + .08; q < x + w - .15;) { const a = .08 + d.R() * .14; d.f(q, y, a, .14 + d.R() * .2, P[(d.R() * P.length) | 0]); q += a + .02; } } d.f(x + w * .08, 0, w * .5, .92, '#cfd6d8'); d.f(x + w * .08, .92, w * .5, .05, '#8b8f93'); d.g(x, 1.78, w, .44, 'rgba(0,0,0,.45)', 'rgba(0,0,0,0)');
  d.f(x - .1, 2.26, w + .2, .42, f); d.f(x - .1, 2.26, w + .2, .03, 'rgba(0,0,0,.3)'); d.t(t, x + w / 2, 2.47, .24, l, { mw: w - .2, lit: '#ffffff' });
}

/* ───────── las fichas: colores y piezas ───────── */
const COL = ['#eeece5', '#f1efe9', '#e9e4d6', '#efe6cf', '#e8d5a8', '#dfa35a', '#d98a4a', '#e6b9a2', '#d9d3c6', '#e9dba4', '#cfd8c4', '#c9d3d8', '#e3c7a8', '#c98468', '#f3f2ee', '#dcd2bd'], ZOC = ['piedra', 'ladrillo', '#8a4a38', '#7b7d7e', '#b9b2a2', '#6e5a4a', 'piedra', null];
function fichas() {
  const R = rnd(1974), L = [], el = a => a[(R() * a.length) | 0];
  /* c: con garaje (dan a la calle); s: sin él (dan al sendero); t: tienda */
  const G = [[1, 'c'], [1, 's'], [1, 's'], [1, 't'], [1, 'c'], [1, 's'], [1, 's'], [1, 't']]; for (let k = 0; k < 15; k++) G.push([2, 'c']); for (let k = 0; k < 13; k++) G.push([2, 's']); for (let k = 0; k < 4; k++) G.push([2, 't']); G.push([3, 'c'], [3, 'c'], [3, 'c'], [3, 's'], [3, 's'], [3, 't']);
  G.forEach(([n, t], i) => { const pb = t === 'c' ? el(['g', 'g', 'gg']) : t === 't' ? 't' : el(['v', 'v', 'w', 'a']), alto = [];
    for (let p = 1; p < n; p++) alto.push(el(pb === 'a' ? ['aa', 'aa', 'vb'] : ['vv', 'vb', 'vb', 'bb', 'ww', 'vv']));
    const bal = alto.map(a => (a === 'vb' ? [3.35, 6.25] : a === 'bb' ? [.25, 6.25] : null));
    L.push({ i, n, t, pb, alto, bal, col: COL[(i * 7 + ((R() * 3) | 0)) % COL.length], zoc: el(ZOC), gt: el(['mad', 'mad', 'caf', 'bla', 'neg', 'enr']), pt: el(['mad', 'neg', 'met', 'caf', 'bla']), fr: el(['#2b2724', '#3a2a20', '#e8e8e4', '#1f2225']), re: R() < .7 ? 1 + (R() < .4) : 0, banda: R() < .45 ? el(['#8a4a38', '#f4f3ee', '#b9b2a2', '#5a6a74', '#c98a3a']) : null, tk: i % TIENDAS.length, gar: pb === 'g' ? [.3, 3.05] : pb === 'gg' ? [.3, 3.9] : null, pu: pb === 'g' ? [3.45, 4.35] : pb === 'gg' ? [4.35, 5.25] : pb === 't' ? [4.7, 5.6] : pb === 'w' ? [4.3, 5.2] : [2.85, 3.75], h: n * FP + (R() < .55 ? .55 : .12) }); });
  return L;
}
function pinta(d, w, h, s) {
  muro(d, w, h, s.col); const V = { fr: s.fr, re: s.re, col: s.col }, lz = p => d.R() < p; piedra(d, 0, 0, w, s.zoc === null ? 0 : .75, s.zoc);
  if (s.pb === 'g') { porton(d, .3, 2.75, s.gt); puerta(d, 3.45, .9, s.pt); vent(d, 4.75, .95, 1.4, 1.2, { ...V, re: 1, lz: lz(.5) }); }
  else if (s.pb === 'gg') { porton(d, .3, 3.6, s.gt); puerta(d, 4.35, .9, s.pt); d.gl(5.6, 1.3, .55, .75, { fr: s.fr, lit: lz(.4) ? LZ[0] : null }); }
  else if (s.pb === 't') { tienda(d, .35, 3.9, s.tk); puerta(d, 4.7, .9, s.pt); }
  else if (s.pb === 'w') { vent(d, .45, .85, 3.3, 1.35, { ...V, re: 1, lz: lz(.6) }); puerta(d, 4.3, .9, s.pt); d.gl(5.6, .95, .5, 1.1, { fr: s.fr }); }
  else { const a = s.pb === 'a'; vent(d, .5, .9, 1.75, 1.35, { ...V, re: 1 + a, arco: a, lz: lz(.6) }); puerta(d, 2.85, .9, s.pt); vent(d, 4.3, .9, 1.7, 1.35, { ...V, re: 1 + a, arco: a, lz: lz(.4) }); }
  s.alto.forEach((t, k) => { const y = FP * (k + 1); d.f(0, y - .06, w, .1, (s.pb !== 't' && s.banda) || 'rgba(0,0,0,.1)'); if (s.banda && s.pb !== 't') { d.f(0, y - .16, w, .26, s.banda); d.f(0, y - .19, w, .03, 'rgba(0,0,0,.22)'); }
    if (t === 'aa' || t === 'vv') { vent(d, .6, y + .85, 1.8, 1.3, { ...V, arco: t === 'aa', lz: lz(.45) }); vent(d, 4, y + .85, 1.8, 1.3, { ...V, arco: t === 'aa', lz: lz(.35) }); }
    else if (t === 'ww') vent(d, .7, y + .8, 5.1, 1.4, { ...V, lz: lz(.55) });
    else { const x0 = t === 'bb' ? .25 : 3.35, x1 = 6.25; d.f(x0, y + .04, x1 - x0, 2.42, 'rgba(40,34,28,.55)'); d.g(x0, y + 1.6, x1 - x0, .86, 'rgba(0,0,0,.5)', 'rgba(0,0,0,0)'); d.f(x0 + .35, y + .05, .85, 2.1, s.pt === 'bla' ? '#cfcfca' : '#4a3020'); vent(d, x0 + 1.4, y + .75, Math.min(1.35, x1 - x0 - 1.55), 1.35, { ...V, re: 0, lz: lz(.5) }); if (t === 'bb') { d.f(3.2, y + .04, .12, 2.42, s.col); vent(d, 3.75, y + .6, 2.1, 1.5, { ...V, re: 0, lz: lz(.4) }); } else vent(d, .6, y + .85, 1.9, 1.3, { ...V, lz: lz(.4) }); } });
  d.f(0, h - .1, w, .1, 'rgba(255,255,255,.35)'); d.f(0, h - .14, w, .04, 'rgba(0,0,0,.22)'); d.f(w - .02, 0, .02, h, 'rgba(0,0,0,.2)');
  if (s.pb !== 't') { const x = s.pu[0] - .28, q = s.pb === 'a' || s.pb === 'v' ? x + .02 : x; d.f(q, 1.75, .17, .12, '#f4f4ee'); }
}
/* costado (11 m) y fondo (6,5 m), en blanco para que los tiña el color de cada casa */
const COSTADO = [d => { muro(d, 11, 8.6, '#f2f1ec'); for (const [x, y] of [[2.2, 1], [6.5, 3.6], [2.6, 3.7]]) vent(d, x, y, 1.1, 1.1, { re: 1, lz: d.R() < .5 }); }, d => { muro(d, 11, 8.6, '#eceae3'); d.n(0, 0, 11, 5, 9, ['rgba(80,74,60,.03)'], .06, .5); vent(d, 7.6, 3.7, .8, .8, { lz: 1 }); },
  d => { muro(d, 11, 8.6, '#d8d2c8'); piedra(d, 0, 0, 11, 8.6, 'ladrillo'); for (const y of [2.6, 5.35]) d.f(0, y, 11, .22, '#b9b5aa'); for (const x of [0, 5.4, 10.75]) d.f(x, 0, .25, 8.6, '#b9b5aa'); }];
const FONDO = [d => { muro(d, 6.5, 6, '#f0eee8'); puerta(d, .7, .85, 'met'); vent(d, 2.6, 1, 1.3, 1, { re: 1, lz: 1 }); vent(d, .9, 3.6, 1.3, 1.1, {}); vent(d, 4, 3.6, 1.4, 1.1, { lz: d.R() < .6 }); d.f(5.4, 0, .06, 6, '#c9c5ba'); }];
export function atlasJardin() {
  const F = fichas(), base = { p0: [0, 0], p1: [1, 0], z0: 0, z1: 1, below: 0 }, Q = [...F.map(s => ({ ...base, w: FW, h: s.h, paint: (d, w, h) => pinta(d, w, h, s) })), ...COSTADO.map(f => ({ ...base, w: 11, h: 8.6, k: .6, paint: f })), ...FONDO.map(f => ({ ...base, w: 6.5, h: 6, k: .6, paint: f }))];
  const A = atlas(Q, 4096, 2048); A.mesh.geometry.dispose(); const S = q => [q.ax / 4096, 1 - (q.ay + q.hp) / 2048, (q.ax + q.wp) / 4096, 1 - q.ay / 2048]; F.forEach((s, i) => { s.uv = S(Q[i]); }); A.mat.vertexColors = true; A.mat.polygonOffset = false; A.mat.userData.night = 1.25;
  return { mat: A.mat, F, cos: Q.slice(F.length, F.length + 3).map(S), fon: S(Q[F.length + 3]), escala: A.scale };
}
