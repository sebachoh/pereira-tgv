/* ───────── El centro comercial Plaza del Sol, en volumen (lo llama plazasol.js, que trae los ejes, el suelo y la avenida) ─────────
   Las medidas en planta salen de la cartografía del IGAC (plazasoldata.js); los vanos, las alturas y los avisos, de Street View (abril de 2024).

   · Arcada: el muro crema con el remate rojo, los marcos en punta con su espesor, las pilastras rojas (anchas arriba, columna redonda abajo), la
     losa con sus faroles, la galería con baranda, jardineras, cielo raso y las oficinas del fondo, y abajo los locales con su aviso.
   · Frente: Mercamás abierto a la calle, con cajas, góndolas y fruta; la portada con sus dos pórticos en punta, la caja de vidrio y los dos cipreses;
     el ala occidental con la agencia, los bancos, la óptica y el café; el letrero largo y el sol de franjas.
   · Esquina del Único: el chaflán con la torre baja, el sol y el nombre; la marquesina inclinada, los carritos y la cubierta alta del costado.
   · Bloque occidental: Davivienda (paneles blancos sobre piedra negra), la pilastra de travertino y KFC (celosía de madera, vitral y tótem rojo), bajo
     el alero de concreto, con el altillo de ventanas rojas.
   · Por dentro: el pasaje de doble altura con lucernario, que va de la portada a la terraza de atrás, y la escalera a la galería.

   Los avisos llevan el nombre en letra corriente, no el logotipo. Aproximado: todo lo de adentro (no hay fotos a la vista: pasaje, escalera y
   supermercado son una suposición), los locales que no se leen (avisos genéricos), las fachadas de atrás y las alturas, sacadas a ojo de las fotos. */
import * as THREE from 'three';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { rnd, caja } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { motosAparcadas } from './motos.js';

const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const ruido = (R, c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * a, 1 + R() * a); } };
const CRE = '#e9dabb', TER = '#a34638';
/* cotas sobre el suelo: piso, losa, galería, arranque y punta de los marcos, cielo, cubierta y remate */
const Z = { p: .13, l0: 3.15, g: 4, l1: 4.15, v0: 5.92, v1: 6.32, k0: 7.33, k1: 7.76, c: 7.95, r: 8.5, t: 9.5 };
/* frente: pilastras del ala oriental (Mercamás) y de la occidental; el chaflán; el pasaje */
const NE0 = 74.6, NE1 = 119, OC0 = 63, OC1 = 36.5, OF = -20, SL = 121.7, OCH = -22.7, H0 = 61.6, H1 = 78, HF = -23.3, HB = -41.9;

function materiales() {
  const R = rnd(3391), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0, side: DS }, o || {})), mapa = (w, h, f, o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, side: DS, map: rep(tex(w, h, f)) }, o || {}));
  M.cre = mapa(256, 256, (c, w, h) => { c.fillStyle = CRE; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 900, ['rgba(110,95,70,.035)', 'rgba(255,255,255,.06)'], 9); for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(80,70,50,' + (.015 + R() * .03) + ')'; c.fillRect(R() * w, 0, 3 + R() * 14, h); } c.fillStyle = 'rgba(90,80,60,.13)'; c.fillRect(0, 0, 1.5, h); });
  M.ter = liso(TER, { roughness: .72 }); M.rem = liso(0x8a3f36, { roughness: .7 }); M.neg = liso(0x1c1e20, { roughness: .55, metalness: .2 }); M.bla = liso(0xeeeee9, { roughness: .55 }); M.alu = liso(0xaab0b3, { metalness: .5, roughness: .4 }); M.roj = liso(0xc3272b, { roughness: .55 }); M.ama = liso(0xe3bd1c, { roughness: .6 }); M.gri = liso(0x8d9092, { metalness: .3, roughness: .5 }); M.beige = liso(0xb9a98a);
  M.cielo = mapa(256, 256, (c, w, h) => { c.fillStyle = '#dcdad1'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(60,58,50,.4)'; for (let k = 0; k < 4; k++) { c.fillRect(k * 64, 0, 2, h); c.fillRect(0, k * 64, w, 2); } });
  /* baldosa de ladrillo del soportal y del andén del costado (una vuelta, 2 m); tableta clara de adentro (2 m) */
  M.lad = mapa(256, 256, (c, w, h) => { c.fillStyle = '#6d4a3d'; c.fillRect(0, 0, w, h); const C = ['#96604e', '#8a5646', '#a06a56', '#8f5b49']; for (let j = 0; j < 10; j++) for (let i = -1; i < 5; i++) { c.fillStyle = C[(R() * 4) | 0]; c.fillRect((i + (j & 1) * .5) * 51.2 + 1, j * 25.6 + 1, 49.2, 23.6); } ruido(R, c, w, h, 700, ['rgba(20,15,12,.1)', 'rgba(230,200,180,.07)'], 5); });
  M.tab = mapa(256, 256, (c, w, h) => { c.fillStyle = '#c9c2b2'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 2600, ['rgba(90,80,65,.1)', 'rgba(255,255,250,.12)'], 4); c.fillStyle = 'rgba(80,72,60,.35)'; for (let k = 0; k < 4; k++) { c.fillRect(k * 64, 0, 1.5, h); c.fillRect(0, k * 64, w, 1.5); } }, { roughness: .45 });
  M.cur = mapa(128, 32, (c, w, h) => { c.fillStyle = '#e3bd1c'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1c1e'; c.fillRect(0, 0, w / 2, h); });
  M.pas = mapa(128, 128, (c, w, h) => { c.fillStyle = '#5c9245'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 2500, ['rgba(30,70,25,.22)', 'rgba(170,200,95,.18)'], 3); });
  M.hoja = mapa(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); for (let k = 0; k < 900; k++) { const x = R() * w, y = h * (1 - Math.pow(R(), .8) * (.72 + .24 * Math.sin(x / 13) * Math.sin(x / 31))), v = R(); c.fillStyle = v < .06 ? '#c9b24a' : `rgb(${46 + v * 52},${84 + v * 62},${34 + v * 26})`; c.beginPath(); c.ellipse(x, y, 4 + R() * 6, 2 + R() * 2.5, R() * 3.1, 0, 6.3); c.fill(); } }, { alphaTest: .45 }); M.hoja.map.wrapT = THREE.ClampToEdgeWrapping;
  /* estantería del supermercado (una vuelta, 3 × 2,1 m) y fruta (1,2 m) */
  const COL = ['#c8322d', '#e2a11f', '#2e7a46', '#2f5fa8', '#e9e4d6', '#d8642a', '#7c3f86', '#f0d24a', '#3a9bb5'];
  const est = n => (c, w, h) => { c.fillStyle = n ? '#0a0908' : '#4a4744'; c.fillRect(0, 0, w, h); const S = rnd(77); for (let j = 0; j < 5; j++) { const y1 = h * (j + 1) / 5 - 6; let x = 2; while (x < w - 4) { const a = 8 + S() * 20, q = COL[(S() * 9) | 0], m = 1 + (S() * 4 | 0), b = h / 5 * (.52 + S() * .3); for (let i = 0; i < m && x < w - 4; i++) { c.fillStyle = q; c.globalAlpha = n ? .45 : 1; c.fillRect(x, y1 - b, a - 1.5, b); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + 2, y1 - b * .62, a - 6, b * .22); x += a; } } c.globalAlpha = 1; c.fillStyle = n ? '#5a5448' : '#e8e6df'; c.fillRect(0, y1, w, 5); } };
  M.est = mapa(512, 360, est(0), { emissive: 0xffffff, emissiveMap: rep(tex(512, 360, est(1))), emissiveIntensity: 0 }); M.est.userData.night = .9;
  M.fru = mapa(128, 128, (c, w, h) => { c.fillStyle = '#2c3a22'; c.fillRect(0, 0, w, h); for (let k = 0; k < 420; k++) { const x = R() * w; c.fillStyle = [['#d8452e', '#c23a28'], ['#e8a22c', '#d98d20'], ['#6fa53a', '#86b84a'], ['#efd24c', '#e2c03c']][(x / 32) | 0][(R() * 2) | 0]; c.beginPath(); c.arc(x, R() * h, 4 + R() * 3, 0, 6.3); c.fill(); } });
  /* piedra negra en placas (2 m), panel blanco (1,4 m), travertino, concreto del alero y celosía de madera */
  M.gra = mapa(256, 256, (c, w, h) => { c.fillStyle = '#2b2d30'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 3000, ['rgba(0,0,0,.2)', 'rgba(140,145,150,.08)'], 4); c.fillStyle = 'rgba(0,0,0,.6)'; for (let k = 0; k < 4; k++) c.fillRect(0, k * 64, w, 2); c.fillRect(0, 0, 2, h); c.fillRect(w / 2, 0, 2, h); }, { roughness: .4 });
  M.pan = mapa(128, 128, (c, w, h) => { c.fillStyle = '#dfe2e2'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(40,45,50,.45)'; c.fillRect(0, 0, 2, h); c.fillRect(0, 0, w, 2); }, { roughness: .45, metalness: .1 });
  M.tra = mapa(256, 256, (c, w, h) => { c.fillStyle = '#b79f7e'; c.fillRect(0, 0, w, h); for (let k = 0; k < 160; k++) { c.fillStyle = R() < .5 ? 'rgba(90,70,45,.1)' : 'rgba(240,225,195,.12)'; c.fillRect(0, R() * h, w, 1 + R() * 3); } c.fillStyle = 'rgba(70,55,35,.35)'; for (let k = 0; k < 3; k++) c.fillRect(0, k * h / 3, w, 1.5); });
  M.con = mapa(256, 256, (c, w, h) => { c.fillStyle = '#c3c0b5'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 3500, ['rgba(70,70,60,.07)', 'rgba(250,250,240,.08)'], 5); for (let k = 0; k < 22; k++) { c.fillStyle = 'rgba(60,62,52,' + (.02 + R() * .06) + ')'; c.fillRect(R() * w, 0, 2 + R() * 10, h * (.3 + R() * .7)); } c.fillStyle = 'rgba(60,58,50,.3)'; c.fillRect(0, 0, 2, h); });
  M.mad = liso(0x6b4630, { roughness: .7 }); M.fon = liso(0x2a1b14);
  M.cris = new THREE.MeshStandardMaterial({ color: 0x9fb6bd, roughness: .08, metalness: .3, transparent: true, opacity: .3, side: DS, depthWrite: false }); M.luc = new THREE.MeshStandardMaterial({ color: 0x8fa9b0, roughness: .12, metalness: .2, transparent: true, opacity: .34, side: DS, depthWrite: false });
  /* carrito de mercado: malla de alambre */
  M.car = mapa(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#c4c9cc'; c.lineWidth = 3; for (let k = 0; k <= 64; k += 10.6) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, h); c.moveTo(0, k); c.lineTo(w, k); c.stroke(); } }, { alphaTest: .4, metalness: .5, roughness: .4 });
  M.tubo = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e2, emissiveIntensity: 1.1 });
  TRK.nightMats = (TRK.nightMats || []).concat([M.est]); return M;
}

/* ───────── avisos, vitrinas y letras: un solo lienzo ───────── */
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(5127), LZ = '#ffe3b0';
  const vid = (d, x, y, a, b, luz) => { d.grad(x, y, a, b, '#1d272d', '#46555c'); if (luz) d.luz(x, y, a, b, luz); d.c.fillStyle = 'rgba(255,255,255,.07)'; d.c.beginPath(); d.c.moveTo(d.X(x + a * .2), d.Y(y)); d.c.lineTo(d.X(x + a * .5), d.Y(y)); d.c.lineTo(d.X(x + a * .8), d.Y(y + b)); d.c.lineTo(d.X(x + a * .5), d.Y(y + b)); d.c.fill(); };
  const marco = (d, x, y, a, b, col, g) => { g = g || .05; for (const q of [[x, y, a, g], [x, y + b - g, a, g], [x, y, g, b], [x + a - g, y, g, b]]) d.rr(...q, col); };
  /* galería: ventanal negro de las oficinas; media luz (2,7 m) por 3,95 de alto */
  for (let k = 0; k < 5; k++) A.add('g' + k, 2.7, 3.95, 72, d => { d.r(0, 0, 2.7, 3.95, '#d8c9a8'); const lz = k % 2 ? LZ : 0; if (k === 3) { d.r(.3, .02, 1, 2.2, '#3b2a20'); d.r(.4, 1.2, .8, .85, 'rgba(0,0,0,.2)'); vid(d, 1.5, .9, 1.1, 1.9, lz); marco(d, 1.5, .9, 1.1, 1.9, '#141516'); }
    else { vid(d, .08, .75, 2.54, 2.05, lz); marco(d, .08, .75, 2.54, 2.05, '#141516', .06); d.rr(1.32, .75, .06, 2.05, '#141516'); d.rr(.08, 1.9, 2.54, .05, '#141516'); if (k === 1) d.r(.14, .82, 1.15, 1.05, 'rgba(222,220,210,.75)'); if (k === 4) { d.rr(.5, 1.98, 1.7, .5, '#efeeea'); d.texto('ODONTOLOGÍA', 1.35, 2.13, .19, '#1f6d8f', '700', PALO); } } });
  /* vitrinas de media luz (2,7 × 2,42) */
  const V = (k, f) => A.add(k, 2.7, 2.42, 86, d => { d.r(0, 0, 2.7, 2.42, '#d3c4a3'); f(d); });
  const maniqui = (d, x, col) => { d.r(x - .13, .75, .26, .62, col); d.r(x - .1, .15, .08, .6, '#23282e'); d.r(x + .02, .15, .08, .6, '#23282e'); d.c.fillStyle = '#d9c3ae'; d.c.beginPath(); d.c.arc(d.X(x), d.Y(1.52), .09 * d.sx, 0, 6.3); d.c.fill(); };
  V('banco', d => { vid(d, .1, .1, 2.5, 2.3, LZ); marco(d, .1, .1, 2.5, 2.3, '#b9bec1'); d.rr(1.3, .1, .05, 2.3, '#b9bec1'); d.r(1.5, .5, .9, 1.3, 'rgba(20,70,150,.65)'); });
  V('cajero', d => { d.rr(.08, 0, 2.54, 2.42, '#1f5fae'); d.luz(.08, 0, 2.54, 2.42, '#16407a'); d.r(1.2, .75, .8, 1.15, '#c9ced2'); d.r(1.32, 1.3, .45, .42, '#17324f'); d.luz(1.32, 1.3, .45, .42, '#8fd0ff'); d.r(1.32, .95, .55, .2, '#5c646b'); d.r(.2, .05, .75, 2.1, '#17498c'); });
  V('moda', d => { vid(d, .1, .1, 2.5, 2.3, LZ); maniqui(d, .55, '#d9c6b0'); maniqui(d, 1.1, '#2f6f52'); maniqui(d, 2.1, '#b5383f'); d.r(1.4, .1, .45, 2.1, '#15191c'); });
  V('optica', d => { vid(d, .1, .1, 2.5, 2.3, LZ); d.r(.1, 1.7, 2.5, .55, '#cfe4f1'); d.texto('LENTES · MONTURAS', 1.35, 1.88, .19, '#1c4c8c', '700', PALO); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { d.r(.3 + i * .38, .45 + j * .38, .13, .08, '#dfe3e6'); d.r(.46 + i * .38, .45 + j * .38, .13, .08, '#dfe3e6'); } });
  V('cafe', d => { d.r(0, 0, 2.7, 2.42, '#6b4a33'); vid(d, .9, .05, 1.7, 2.3, LZ); marco(d, .9, .05, 1.7, 2.3, '#17181a'); d.r(.15, .7, .6, 1.1, '#e79a2b'); d.r(.24, 1.1, .42, .5, '#f4e3bd'); });
  V('viajes', d => { vid(d, .1, .1, 2.5, 2.3, LZ); d.r(.15, .5, 1.15, 1.8, '#4f96c9'); d.r(.15, .5, 1.15, .5, '#c9a35c'); d.c.fillStyle = '#8d6b3a'; d.c.beginPath(); d.c.moveTo(d.X(.3), d.Y(.8)); d.c.lineTo(d.X(.72), d.Y(1.6)); d.c.lineTo(d.X(1.15), d.Y(.8)); d.c.fill(); d.r(1.4, .5, 1.15, 1.8, '#e8955a'); d.r(1.4, .5, 1.15, .45, '#27506e'); d.c.fillStyle = '#ffe7a8'; d.c.beginPath(); d.c.arc(d.X(1.97), d.Y(1.25), .22 * d.sx, 0, 6.3); d.c.fill(); });
  V('verde', d => { vid(d, .1, .1, 2.5, 2.3, LZ); marco(d, .1, .1, 2.5, 2.3, '#2f8f4c', .07); d.r(.5, .3, 1.7, .9, 'rgba(60,170,90,.45)'); });
  V('papel', d => { d.r(.06, .06, 2.58, 2.3, '#cfd3d0'); d.luz(.06, .06, 2.58, 2.3, '#3a382f'); for (let k = 0; k < 7; k++) d.r(.06 + k * .37, .06, .03, 2.3, 'rgba(90,95,95,.16)'); marco(d, .06, .06, 2.58, 2.3, '#17181a', .06); d.rr(1.32, .06, .06, 2.3, '#17181a'); d.rr(.06, 1.75, 2.58, .05, '#17181a'); });
  V('comida', d => { vid(d, .1, .85, 2.5, 1.55, '#ffd48a'); d.r(.1, 0, 2.5, .95, '#8f3a2e'); d.r(.1, .92, 2.5, .08, '#d9d6cc'); for (let k = 0; k < 4; k++) { d.r(.25 + k * .6, 1.75, .5, .45, ['#e2a11f', '#c8322d', '#e9e4d6', '#2e7a46'][k]); d.luz(.25 + k * .6, 1.75, .5, .45, '#8a7a5a'); } });
  V('cort', d => { d.r(.08, 0, 2.54, 2.42, '#8d9296'); for (let y = 0; y < 2.4; y += .1) d.r(.08, y, 2.54, .025, 'rgba(0,0,0,.28)'); });
  /* avisos de media luz (2,62 × 0,58) */
  const L = (k, bg, tx, col, o) => A.add(k, 2.62, .58, 118, d => { o = o || {}; d.rr(0, 0, 2.62, .58, bg); d.luz(0, 0, 2.62, .58, '#b4b2a8'); if (o.f) o.f(d); d.c.save(); d.texto(tx, 1.31, o.y || .18, o.h || .3, col, '700', PALO); d.c.restore(); });
  const verdura = s => d => { const Q = rnd(s), C = s % 3 === 0 ? ['#6fa53a', '#8cc152', '#3f7d33'] : s % 3 === 1 ? ['#c8452e', '#e0a030', '#5a8f36'] : ['#8b2f2a', '#5a7d30', '#d9b070']; d.rr(0, 0, 2.62, .58, '#2c421f'); for (let k = 0; k < 190; k++) { d.c.fillStyle = C[(Q() * 3) | 0]; d.c.beginPath(); d.c.ellipse(Q() * d.X(2.62), Q() * d.Y(0), 5 + Q() * 9, 4 + Q() * 6, Q() * 3, 0, 6.3); d.c.fill(); } d.luz(0, 0, 2.62, .58, '#b4b2a8'); d.c.strokeStyle = '#8e1530'; d.c.lineWidth = 8; d.c.textAlign = 'center'; d.c.font = '900 ' + Math.round(.36 * d.sy) + 'px ' + PALO; d.c.strokeText('Mercamás', d.X(1.31), d.Y(.16)); d.c.fillStyle = '#fbeef0'; d.c.fillText('Mercamás', d.X(1.31), d.Y(.16)); };
  for (let k = 0; k < 3; k++) A.add('mm' + k, 2.62, .58, 118, verdura(3 + k));
  L('bbva', '#0f3f8c', 'BBVA', '#ffffff'); L('caja', '#1d62b5', 'BANCO CAJA SOCIAL', '#ffffff', { h: .2, y: .2 }); L('sverde', '#2f9a4c', 'PAGOS Y GIROS', '#ffffff', { h: .24 }); L('scel', '#1c3f7a', 'CELULARES', '#ffffff', { h: .26 }); L('smoda', '#cc2430', 'MODA', '#ffffff', { h: .34 }); L('sopt', '#f1f4f6', 'ÓPTICA', '#1d4f9c', { h: .34 }); L('stos', '#a3a8aa', "TOSTAO'", '#1d1d1f', { h: .32 }); L('sviaj', '#f3eeee', 'VIAJES Y TOURS', '#b52330', { h: .25 }); L('scom', '#7d2f24', 'COMIDAS', '#f7e2b0'); L('sjug', '#e08a1e', 'JUGOS Y FRUTAS', '#fff8e6', { h: .24 }); L('sdro', '#f2f4f2', 'DROGUERÍA', '#1f8a4c', { h: .3 }); L('spel', '#5d2f73', 'PELUQUERÍA', '#f6ecf8', { h: .27 }); L('szap', '#23272b', 'CALZADO', '#f2ead8'); L('spap', '#e7c22b', 'PAPELERÍA', '#1e2a4a', { h: .28 });
  /* el sol de franjas (naranja y vino en el frente; vino en la torre) y el nombre, sobre el muro */
  const sol = (d, r, cs) => { const c = d.c, X = d.X(r), Y = d.Y(r); c.save(); c.beginPath(); c.arc(X, Y, r * d.sx, 0, 6.3); c.clip(); const n = cs.length; let y = 0; const H = 2 * r, cor = [0, .14, .27, .4, .53, .7, .86, 1]; for (let k = 0; k < n; k++) { const y0 = H * cor[k] / cor[n], y1 = H * cor[k + 1] / cor[n]; c.fillStyle = cs[k]; c.fillRect(0, y0 * d.sy, d.X(2 * r), (y1 - y0 - .055) * d.sy); } c.restore(); };
  A.add('sol', 2.7, 2.7, 84, d => sol(d, 1.35, ['#d98a45', '#d98f50', '#cf7a3c', '#b8583a', '#a3402f', '#983527', '#8f2f24'])); A.add('solv', 1.9, 1.9, 96, d => sol(d, .95, ['#a83f33', '#a83f33', '#a63c31', '#a23a2f', '#a0382e', '#9d362c', '#9a342a']));
  A.add('nom', 9.2, 1.25, 92, d => { const c = d.c; c.fillStyle = '#26292c'; c.textAlign = 'left'; c.font = '400 ' + Math.round(1.32 * d.sy) + 'px "Century Gothic", Futura, "Avant Garde", ' + PALO; for (const [t, x, w] of [['PLAZA', .05, 3.5], ['del', 4.2, 1.7], ['SOL', 6.6, 2.5]]) c.fillText(t, d.X(x), d.Y(.14), d.X(w)); });
  A.add('nom2', 2.9, 1.5, 92, d => { const c = d.c; c.fillStyle = '#26292c'; c.textAlign = 'center'; const f = h => { c.font = '400 ' + Math.round(h * d.sy) + 'px "Century Gothic", Futura, "Avant Garde", ' + PALO; }; f(.8); c.fillText('PLAZA', d.X(1.45), d.Y(.84), d.X(2.4)); c.fillText('del SOL', d.X(1.45), d.Y(.1), d.X(2.8)); });
  A.add('dav', 7, 1, 84, d => { d.luz(0, 0, 7, 1, '#e0dcd4'); d.texto('DAVIVIENDA', 3.5, .16, .92, '#c22a2e', '700', PALO); }); A.add('kfc', 2.6, 1.1, 90, d => { d.luz(0, 0, 2.6, 1.1, '#b8b6b0'); d.texto('KFC', 1.3, .15, 1.08, '#f7f5f0', 'italic 900', PALO); });
  A.add('meide', 5.2, .9, 84, d => { d.rr(0, 0, 5.2, .9, '#e9ebea'); d.luz(0, 0, 5.2, .9, '#77787a'); d.texto('MEIDE S.A.S.', 2.6, .38, .44, '#33507c', '700', PALO); d.texto('Medicina Integral de Especialidades', 2.6, .1, .2, '#4a5562', '400', PALO); });
  A.add('menu', 1.3, 4.4, 72, d => { d.rr(0, 0, 1.3, 4.4, '#c3232a'); d.luz(0, 0, 1.3, 4.4, '#8a8078'); for (let k = 0; k < 3; k++) { const y = .3 + k * 1.4; d.r(.12, y, 1.06, 1.2, k === 1 ? '#efe7d8' : '#ab1c23'); d.c.fillStyle = '#c98235'; for (let q = 0; q < 14; q++) { d.c.beginPath(); d.c.arc(d.X(.35 + R() * .6), d.Y(y + .15 + R() * .45), 5 + R() * 5, 0, 6.3); d.c.fill(); } d.texto('COMBO', .65, y + .88, .22, k === 1 ? '#c3232a' : '#fff', '900', PALO); } });
  A.add('pend', 2.3, 3.6, 72, d => { d.rr(0, 0, 2.3, 3.6, '#5a2a7c'); d.c.fillStyle = '#d23c46'; d.c.beginPath(); d.c.arc(d.X(1.15), d.Y(1.95), .92 * d.sx, 0, 6.3); d.c.fill(); d.texto('GRAN', 1.15, 2.25, .38, '#fff2e0', '900', PALO); d.texto('PROMO', 1.15, 1.78, .4, '#fff2e0', '900', PALO); d.texto('MERCADOS', 1.15, 1.45, .24, '#ffe27a', '900', PALO); d.texto('Mercamás', 1.15, .3, .36, '#fbeef0', '900', PALO); });
  A.add('caj1', 3, 3.5, 72, d => { d.rr(0, 0, 3, 3.5, '#c9d3d8'); d.luz(0, 0, 3, 3.5, '#80868c'); d.rr(.25, .4, 1.1, 2, '#2c67ad'); d.c.fillStyle = '#e6c7a6'; d.c.beginPath(); d.c.arc(d.X(.8), d.Y(1.65), .3 * d.sx, 0, 6.3); d.c.fill(); d.r(.5, .4, .6, .9, '#f2f4f5'); d.texto('LOCALES', 2.15, 1.75, .3, '#274b74', '700', PALO); d.texto('Y OFICINAS', 2.15, 1.35, .24, '#274b74', '700', PALO); d.r(1.6, .7, 1.1, .3, '#e07a1c'); });
  A.add('caj2', 3, 3.5, 72, d => { d.rr(0, 0, 3, 3.5, '#d3dadd'); d.luz(0, 0, 3, 3.5, '#80868c'); d.texto('Bienvenidos', 1.5, 2.25, .4, '#3b4650', '700', PALO); for (let k = 0; k < 7; k++) d.r(.35, 1.8 - k * .2, 1.4 + R() * .9, .07, '#77838b'); });
  A.add('valla', 7.6, 3.1, 60, d => { d.rr(0, 0, 7.6, 3.1, '#f1e3c2'); d.luz(0, 0, 7.6, 3.1, '#8a8068'); d.rr(0, 0, 7.6, .7, '#a34638'); d.c.fillStyle = '#d9793a'; d.c.beginPath(); d.c.arc(d.X(1.5), d.Y(1.85), .85 * d.sx, 0, 6.3); d.c.fill(); d.texto('PLAZA DEL SOL', 4.9, 1.65, .62, '#2a2c2e', '700', PALO); d.texto('Dosquebradas', 4.9, 1.05, .4, '#8a3b2c', '700', PALO); d.texto('Mercado · Bancos · Comidas', 3.8, .22, .3, '#fff4dd', '700', PALO); });
  /* de noche se ve lo que hay detrás del vidrio: la luz se tiñe con el dibujo (un 30 % pasa entera) */
  { const c = document.createElement('canvas'); c.width = A.w; c.height = A.h; const x = c.getContext('2d'); x.drawImage(A.cv, 0, 0); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(0, 0, A.w, A.h); A.e.globalCompositeOperation = 'multiply'; A.e.drawImage(c, 0, 0); A.e.globalCompositeOperation = 'source-over'; c.width = c.height = 0; }
  return A;
}

/* ───────── siembra: cipreses de la portada, palmas del andén y jardín del café ───────── */
export function siembraCentro(planta, S) {
  for (const s of [62.4, 75.3]) planta(S(s, -17.9), 8.4, 'vela');
  [[83.9, 13.4], [93.9, 14.2], [98.8, 13.6], [105, 13], [110.5, 14]].forEach(([s, h]) => planta(S(s, -16.9), h, 'real'));
  for (const [s, o, h, e] of [[34.8, -15.2, .9, 'duranta'], [35.9, -16.4, 1, 'mata'], [37, -15.4, .8, 'flor'], [38.2, -16.5, .9, 'duranta'], [12.7, -14, 4.2, 'areca'], [12.7, -20, 4.6, 'areca'], [12.7, -27, 4, 'robelini'], [12.7, -34, 4.4, 'areca']]) planta(S(s, o), h, e);
}

/* ───────── la obra ─────────  C: { O, K, S, R4, PL, ZA, ED, EN, ES, EB, LUCES } de plazasol.js */
export function levantaCentro(C) {
  const { O, K, S, R4, PL, ZA, ED, EN, LUCES } = C, T = O.T, M = materiales(), A = calcas(), R = rnd(6607), cal = A.mat(.95), Bc = O.buf(cal, false), P3 = (s, o, z) => { const q = S(s, o); return [q[0], q[1], ZA + z]; }; TRK.nightMats.push(cal);
  const B = {}, bf = (k, cast) => B[k] || (B[k] = O.buf(M[k], cast)), dirW = (a, b) => [ED[0] * a + EN[0] * b, ED[1] * a + EN[1] * b];
  /* marco de trabajo sobre la línea a→b (s, o): u a lo largo, e hacia dentro; lo de fuera queda a la derecha y ve a a su izquierda */
  const linea = (a, b) => { const Lg = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / Lg, (b[1] - a[1]) / Lg], n = [-d[1], d[0]], q = (u, e) => [a[0] + d[0] * u + n[0] * e, a[1] + d[1] * u + n[1] * e], F = { L: Lg, d, n, q, p: (u, e, z) => { const w = q(u, e); return P3(w[0], w[1], z); }, dir: dirW(d[0], d[1]) };
    F.pan = (Bf, u0, u1, e, z0, z1, t) => { t = t || 3; Bf.quad(F.p(u0, e, z0), F.p(u1, e, z0), F.p(u1, e, z1), F.p(u0, e, z1), [u0 / t, z0 / t, u1 / t, z0 / t, u1 / t, z1 / t, u0 / t, z1 / t]); };
    F.cal = (k, u0, u1, e, z0, z1) => Bc.quad(F.p(u0, e, z0), F.p(u1, e, z0), F.p(u1, e, z1), F.p(u0, e, z1), A.uv(k));
    F.pla = (Bf, u0, u1, e0, e1, z, t) => { t = t || 2; Bf.quad(F.p(u0, e0, z), F.p(u1, e0, z), F.p(u1, e1, z), F.p(u0, e1, z), [u0 / t, e0 / t, u1 / t, e0 / t, u1 / t, e1 / t, u0 / t, e1 / t]); };
    F.box = (u, e, z, wu, we, h, m, cast) => box(O.parts, S(...q(u, e)), ZA + z, wu, we, h, F.dir, typeof m === 'string' ? M[m] : m, cast); F.cyl = (u, e, z, r0, r1, h, m, seg, cast) => cyl(O.parts, S(...q(u, e)), ZA + z, r0, r1, h, M[m], seg || 12, cast); F.vig = (p, r, a, b2, m) => beam(O.parts, F.p(...p), F.p(...r), a, b2, M[m], false); return F; };
  const mata = (F, u0, u1, e, z, h) => { const Bh = bf('hoja', false), n = (u1 - u0) / 1.6; for (const [e0, e1] of [[e - .28, e - .34], [e, e + .06], [e + .26, e + .3]]) Bh.quad(F.p(u0, e0, z), F.p(u1, e0, z), F.p(u1, e1, z + h), F.p(u0, e1, z + h), [e0, 0, e0 + n, 0, e0 + n, .98, e0, .98]); };
  const farol = (F, u, e) => { F.vig([u, e, 3.65], [u, e - .35, 3.75], .04, .04, 'neg'); F.box(u, e - .37, 3.42, .16, .16, .26, O.M.luz, false); F.box(u, e - .37, 3.68, .22, .22, .05, 'neg', false); };
  const pilastra = (F, u) => { F.box(u, .38, 4.62, .96, 1, 1.75, 'ter'); F.box(u, .38, 4.44, .8, .84, .2, 'ter'); F.cyl(u, .38, Z.p, .33, .33, 4.35, 'ter', 14); F.cyl(u, .38, 1.12, .345, .345, .05, 'cre', 14, false); F.box(u, .38, Z.p - .08, .78, .78, .26, 'beige', false); };

  /* n vanos de arcada. o.gal(i) dice si el vano i lleva pared de oficinas; o.loc(j), media luz j: { v: vitrina, a: aviso }, null (abierto) o 0 (muro); o.jar: vanos con jardinera; o.fu: hasta dónde va la pared del fondo */
  const arcada = (a, b, n, o) => { const F = linea(a, b), w = F.L / n, pf = o.pf || 3.2, sb = 2.3, Bcr = bf('cre'), Bt = bf('ter'), Bcl = bf('cielo', false), fu = o.fu || F.L, i0 = o.i0 || 0;
    for (let i = 0; i < n; i++) { const u0 = i * w, u1 = u0 + w, um = u0 + w / 2;
      for (const [ua, ub, za, zb] of [[u0, um, Z.v1, Z.k1], [um, u1, Z.k1, Z.v1]]) { const zq = q => q - (Z.v1 - Z.v0), t = 3;
        Bcr.quad(F.p(ua, 0, za), F.p(ub, 0, zb), F.p(ub, 0, Z.t), F.p(ua, 0, Z.t), [ua / t, za / t, ub / t, zb / t, ub / t, Z.t / t, ua / t, Z.t / t]);
        for (const e of [-.09, .86]) Bt.quad(F.p(ua, e, zq(za)), F.p(ub, e, zq(zb)), F.p(ub, e, za > zb ? zb : zb), F.p(ua, e, za));
        Bt.quad(F.p(ua, -.09, zq(za)), F.p(ub, -.09, zq(zb)), F.p(ub, .86, zq(zb)), F.p(ua, .86, zq(za))); Bt.quad(F.p(ua, -.09, za), F.p(ub, -.09, zb), F.p(ub, .02, zb), F.p(ua, .02, za));
        Bcr.quad(F.p(ua, .85, za), F.p(ub, .85, zb), F.p(ub, .85, Z.c + .05), F.p(ua, .85, Z.c + .05), [ua / t, za / t, ub / t, zb / t, ub / t, Z.c / t, ua / t, Z.c / t]); }
      /* baranda roja o jardinera */
      if (o.jar && o.jar.includes(i)) { F.box(um + .2, .02, 4, w - 1.5, .7, .55, 'cre'); mata(F, um + .2 - (w - 1.6) / 2, um + .2 + (w - 1.6) / 2, 0, 4.45, .62); mata(F, um + .5 - w * .3, um + .5 + w * .26, -.32, 4.02, .7); }
      else if (o.paso !== i) { for (const z of [4.45, 4.75, 5.05]) F.vig([u0 + .4, .3, z], [u1 - .4, .3, z], .055, .055, 'ter'); for (const u of [u0 + w / 3, u0 + 2 * w / 3]) F.box(u, .3, Z.l1, .05, .05, .92, 'ter', false); }
      if ((i + i0) % 2 === 0) farol(F, u0 + .75, .1);
      for (let h = 0; h < 2; h++) { const j = i * 2 + h, ua = u0 + h * w / 2, ub = ua + w / 2, l = o.loc ? o.loc(j) : 0;
        if (!o.gal || o.gal(i)) { const u2 = Math.min(ub, fu); if (u2 > ua + .3) F.cal('g' + ((j * 3 + i0 * 2 + (j >> 2)) % 5), ua, u2, pf, Z.g, Z.c); }
        F.box(ua, sb, Z.p, .34, .34, Z.l0 - Z.p, 'cre'); if (l === null) continue; if (!l) { F.pan(Bcr, ua, ub, sb, Z.p, Z.l0); continue; }
        if (l.v) F.cal(l.v, ua + .15, ub - .15, sb - .02, Z.p, 2.56); if (l.a) { F.cal(l.a, ua + .12, ub - .12, sb - .2, 2.56, 3.14); F.pan(bf('neg', false), ua + .12, ub - .12, sb - .15, 2.55, 3.15); } } }
    for (let i = o.p0 || 0; i <= n - (o.p1 || 0); i++) pilastra(F, i * w);
    /* losa, piso de la galería, cielo raso, soportal y remate */
    F.pan(Bcr, 0, F.L, .1, Z.l0, Z.l1); F.pla(bf('tab'), 0, F.L, .1, pf, Z.g); F.pla(Bcr, 0, F.L, .1, .28, Z.l1, 3); F.pan(Bcr, 0, F.L, .28, Z.g, Z.l1); F.pla(Bcl, 0, F.L, .1, pf, Z.l0); F.pla(Bcl, 0, F.L, .8, pf, Z.c); F.pla(bf('lad', false), 0, F.L, o.an === undefined ? -.5 : o.an, sb, Z.p, 2);
    F.pan(Bcr, 0, F.L, .26, Z.r, Z.t); F.box(F.L / 2, .08, Z.t, F.L + .1, .5, .14, 'rem', false);
    for (let u = w; u < F.L; u += w * 2) { F.box(u - w / 2, 1.9, Z.c - .07, 1.2, .22, .06, O.M.luz, false); F.box(u - w / 2, 1.2, Z.l0 - .07, 1.2, .2, .06, O.M.luz, false); }
    return F; };
  /* tapia ciega de servicio */
  const tapia = (a, b) => { const F = linea(a, b); F.pan(bf('cre'), 0, F.L, 0, 0, Z.t); F.pan(bf('cre'), 0, F.L, .26, Z.r, Z.t); F.box(F.L / 2, .08, Z.t, F.L + .1, .5, .14, 'rem', false); F.pan(bf('ter', false), 0, F.L, -.02, .1, .9); for (let u = 3; u < F.L - 1.5; u += 5) { F.box(u, -.05, 5.6, 1.6, .12, .8, 'gri', false); for (let q = 0; q < 4; q++) F.box(u, -.13, 5.7 + q * .18, 1.5, .05, .05, 'neg', false); } return F; };

  /* ── 1. frente oriental: agencia de viajes y Mercamás ── */
  const FE = arcada([NE1, OF], [NE0, OF], 8, { pf: 3.2, jar: [0, 2, 4, 6, 7], loc: j => (j >= 14 ? { v: 'viajes', a: j === 14 ? 'sviaj' : 'scel' } : { a: 'mm' + (j % 3) }), p0: 0 });
  FE.cal('nom', NE1 - 103.9, NE1 - 94.7, -.02, 8.02, 9.27); FE.cal('sol', NE1 - 81.5, NE1 - 78.8, -.03, 6.62, 9.32); FE.cal('pend', NE1 - 112.6, NE1 - 110.3, -.16, 5.4, 9);
  /* puertas enrollables a media altura y motos del andén */
  for (let j = 0; j < 14; j++) { const u = (j + .5) * FE.L / 16; FE.box(u, 2.38, 2.38, 2.4, .12, .2, 'gri', false); if (j % 5 === 2) FE.box(u, 2.45, Z.p, 2.2, .3, 1.05, 'roj'); }

  /* ── 2. Mercamás por dentro ── */
  { const s0 = 80.15, s1 = 119.4, o0 = -22.3, o1 = -34, F = linea([s1, o1], [s0, o1]), Bs = bf('est');
    linea([s1, o0], [s0, o0]).pla(bf('tab'), 0, s1 - s0, 0, 11.7, Z.p, 2); linea([s1, o0], [s0, o0]).pla(bf('cielo', false), 0, s1 - s0, 0, 11.7, Z.l0 - .02, 2.4);
    const mur = (G) => { G.pan(bf('cre'), 0, G.L, 0, Z.p, Z.l0); Bs.quad(G.p(0, -.45, Z.p), G.p(G.L, -.45, Z.p), G.p(G.L, -.45, 2.23), G.p(0, -.45, 2.23), [0, 0, G.L / 3, 0, G.L / 3, 1, 0, 1]); G.pla(bf('bla'), 0, G.L, -.45, 0, 2.23); G.pan(bf('roj', false), 0, G.L, -.06, 2.45, 2.85); };
    mur(F); mur(linea([s0, o1], [s0, o0])); linea([s1, o0], [s1, o1]).pan(bf('cre'), 0, 11.7, 0, Z.p, Z.l0);
    for (let s = 87; s < 116; s += 3.4) { const o2 = -31.4, o3 = -26.8; for (const sd of [-1, 1]) Bs.quad(P3(s + sd * .42, o2, Z.p), P3(s + sd * .42, o3, Z.p), P3(s + sd * .42, o3, 1.9), P3(s + sd * .42, o2, 1.9), [s, 0, s + 1.53, 0, s + 1.53, .9, s, .9]);
      for (const oq of [o2, o3]) Bs.quad(P3(s - .42, oq, Z.p), P3(s + .42, oq, Z.p), P3(s + .42, oq, 1.9), P3(s - .42, oq, 1.9), [0, 0, .28, 0, .28, .9, 0, .9]); box(O.parts, S(s, (o2 + o3) / 2), ZA + 1.9, .88, 4.6, .05, ED, M.bla, false); }
    /* cajas registradoras */
    for (let s = 90; s < 116; s += 5.1) { const c = S(s, -24.7); box(O.parts, c, ZA + Z.p, .75, 2.1, .88, ED, M.roj); box(O.parts, c, ZA + 1.01, .8, 2.15, .05, ED, M.neg, false); box(O.parts, S(s + .1, -25.3), ZA + 1.06, .36, .3, .36, ED, M.gri, false); cyl(O.parts, S(s - .3, -23.8), ZA + 1.05, .03, .03, 1.1, M.alu, 6, false); box(O.parts, S(s - .3, -23.8), ZA + 2.1, .34, .1, .3, ED, M.ama, false); }
    /* mesas de fruta, inclinadas hacia el que entra */
    for (const s of [82.4, 84.6]) for (const o of [-24.4, -27.6]) { box(O.parts, S(s, o), ZA + Z.p, 1.3, 2, .7, ED, M.mad); bf('fru').quad(P3(s - .65, o + 1, .86), P3(s + .65, o + 1, .86), P3(s + .65, o - 1, 1.25), P3(s - .65, o - 1, 1.25), [0, 0, 1, 0, 1, 1.6, 0, 1.6]); }
    for (let s = 83; s < 118; s += 5) for (const o of [-24.5, -29.5]) box(O.parts, S(s, o), ZA + 3.04, 2.4, .16, .06, ED, M.tubo, false); }

  /* ── 3. chaflán del Único: torre baja con el sol y el nombre ── */
  { const F = linea([SL, OCH], [NE1, OF]), L = F.L, zt = 11.3, Bcr = bf('cre'); F.pan(Bcr, -.05, L + .05, -.12, Z.v1, zt); F.pan(Bcr, -.05, L + .05, 1.3, Z.r, zt); for (const u of [-.05, L + .05]) Bcr.quad(F.p(u, -.12, Z.v1), F.p(u, 1.3, Z.v1), F.p(u, 1.3, zt), F.p(u, -.12, zt)); F.pla(Bcr, 0, L, -.12, 1.3, zt - .02, 3);
    F.box(L / 2, .6, zt, L + .35, 1.6, .16, 'rem'); F.box(L / 2, .38, Z.v0, L, .98, Z.v1 - Z.v0, 'ter'); F.cal('solv', L / 2 - .95, L / 2 + .95, -.15, 9.05, 10.95); F.cal('nom2', L / 2 - 1.45, L / 2 + 1.45, -.15, 7.3, 8.8);
    F.pan(Bcr, 0, L, .1, Z.l0, Z.l1); F.box(L / 2, .02, 4, L - 1.3, .7, .55, 'cre'); mata(F, .7, L - .7, 0, 4.45, .7); mata(F, .9, L - .8, -.3, 4.05, .7);
    const tri = (Bf, z, t) => Bf.tri(P3(NE1, OF, z), P3(SL, OCH, z), P3(NE1, OCH, z), [0, 0, 2.7 / t, 2.7 / t, 0, 2.7 / t]); tri(bf('tab'), Z.g, 2); tri(bf('cielo', false), Z.l0, 2.4); tri(bf('cielo', false), Z.c, 2.4); tri(bf('lad', false), Z.p, 2); }

  /* ── 4. costado del Único: arcada de once vanos, marquesina, cubierta alta, carritos y andén de ladrillo ── */
  { const F = arcada([SL, -83.3], [SL, OCH], 11, { pf: 3.2, an: -3.1, jar: [2, 4, 8, 10], paso: 1, i0: 1, loc: j => (j === 14 || j === 15 ? { v: 'comida', a: j === 14 ? 'scom' : 'sjug' } : j === 7 ? { v: 'verde', a: 'sdro' } : { v: 'papel' }), p1: 0 });
    for (const [oa, ob] of [[-37.4, -16.8], [-67, -40.6]]) { const G = linea([SL, oa], [SL, ob]), z0 = 4.05, z1 = 3.35, e1 = -4.9, Bb = bf('bla'); for (const dz of [0, -.14]) Bb.quad(G.p(0, -.15, z0 + dz), G.p(G.L, -.15, z0 + dz), G.p(G.L, e1, z1 + dz), G.p(0, e1, z1 + dz)); G.pan(Bb, 0, G.L, e1, z1 - .3, z1 + .03); for (const u of [0, G.L]) Bb.quad(G.p(u, -.15, z0 - .3), G.p(u, e1, z1 - .3), G.p(u, e1, z1), G.p(u, -.15, z0));
      G.vig([0, e1 + .25, z1 + .18], [G.L, e1 + .25, z1 + .18], .07, .07, 'alu'); for (let u = .6; u < G.L; u += 5.2) { G.cyl(u, -2.85, 0, .06, .06, 3.5, 'alu', 8); G.vig([u, -.2, z0 - .2], [u, e1, z1 - .2], .08, .12, 'alu'); } }
    box(O.parts, S(124.2, -44.5), ZA + 6.9, 5.2, 8.3, 1.3, ED, M.bla); for (const o of [-48.2, -40.9]) cyl(O.parts, S(124.5, o), ZA, .11, .11, 6.9, M.alu, 10); { const G = linea([126.81, -48.65], [126.81, -40.35]); G.pan(O.buf(T.met), 0, G.L, 0, 6.88, 8.22, 2.4); }
    /* escalera metálica de la galería, al final de la marquesina */
    { const n = 22; for (let k = 0; k < n; k++) box(O.parts, S(122.95, -69 - k * .33), ZA + .13 + (k + 1) * .176 - .06, 1.3, .34, .06, ED, M.neg, false); for (const ds of [-.68, .68]) { beam(O.parts, P3(122.95 + ds, -68.8, .15), P3(122.95 + ds, -76.3, 4), .06, .24, M.neg); beam(O.parts, P3(122.95 + ds, -68.8, 1.15), P3(122.95 + ds, -76.3, 5), .05, .05, M.neg, false); for (let k = 0; k <= 5; k++) cyl(O.parts, S(122.95 + ds, -68.9 - k * 1.45), ZA + .15 + k * .75, .025, .025, 1, M.neg, 6, false); } box(O.parts, S(122.6, -77), ZA + 3.94, 2, 1.5, .08, ED, M.neg); for (const z of [4.45, 4.75, 5.05]) { beam(O.parts, P3(121.4, -76.1, z), P3(121.4, -72.7, z), .055, .055, M.ter, false); beam(O.parts, P3(123.58, -76.4, z), P3(123.58, -77.72, z), .05, .05, M.neg, false); beam(O.parts, P3(123.58, -77.72, z), P3(121.75, -77.72, z), .05, .05, M.neg, false); } }
    /* carritos metidos unos en otros, tras su baranda */
    const Bk = bf('car', false); for (const s of [122.75, 123.7]) for (let o = -25.5; o > -34; o -= .34) { const a = .27, z0 = .5, z1 = 1.02; for (const sd of [-1, 1]) Bk.quad(P3(s + sd * a, o, z0), P3(s + sd * a, o - .8, z0 + .1), P3(s + sd * a, o - .85, z1), P3(s + sd * a, o + .1, z1), [0, 0, 1, 0, 1, .7, 0, .7]); Bk.quad(P3(s - a, o - .82, z0 + .1), P3(s + a, o - .82, z0 + .1), P3(s + a, o - .85, z1), P3(s - a, o - .85, z1), [0, 0, .7, 0, .7, .7, 0, .7]); beam(O.parts, P3(s - a, o + .14, z1 + .02), P3(s + a, o + .14, z1 + .02), .04, .04, M.roj, false); }
    for (const s of [122.25, 124.2]) for (const z of [.55, 1.1]) beam(O.parts, P3(s, -25, z), P3(s, -35.4, z), .05, .05, M.alu, false); for (const s of [122.75, 123.7]) for (const ds of [-.24, .24]) beam(O.parts, P3(s + ds, -25.4, .22), P3(s + ds, -34.6, .22), .04, .1, M.gri, false);
    for (const s of [82, 96, 110]) for (const o of [-28, -38]) LUCES.push([...S(s, o), ZA + .02, 6]); for (let o = -20; o > -80; o -= 12) LUCES.push([...S(123.6, o), ZA, 7]); }
  /* césped triangular con sardinel, la valla de la esquina */
  { const Q = [[117.2, -16.2], [121.3, -16.2], [121.3, -10.2]]; bf('pas', false).tri(P3(...Q[0], .3), P3(...Q[1], .3), P3(...Q[2], .3), [0, 0, 2, 0, 2, 3]); for (let k = 0; k < 3; k++) { const a = Q[k], b = Q[(k + 1) % 3], L = Math.hypot(b[0] - a[0], b[1] - a[1]); bf('cur').wall(S(...a), S(...b), ZA + .34, ZA + .34, ZA - .2, ZA - .2, .22, 1.4); }
    const c = S(123.2, -8.4); cyl(O.parts, c, ZA - .1, .62, .5, .9, M.ama, 14); cyl(O.parts, c, ZA - .1, .42, .42, 9.4, M.neg, 14); cyl(O.parts, c, ZA + 8.3, .62, .62, .35, M.neg, 14); const F = linea([126.9, -9.6], [119.5, -7.2]); F.box(F.L / 2, .35, 9.2, 7.8, .7, 3.3, 'neg'); F.cal('valla', F.L / 2 - 3.8, F.L / 2 + 3.8, -.05, 9.3, 12.4); const G = linea([119.5, -7.2], [126.9, -9.6]); G.cal('valla', G.L / 2 - 3.8, G.L / 2 + 3.8, -.75, 9.3, 12.4); }

  /* ── 5. frente occidental: bancos, giros, ropa, cajero, óptica y café ── */
  const FO = arcada([OC0, OF], [OC1, OF], 5, { pf: 3.2, jar: [1, 3], i0: 1, loc: j => [{ v: 'banco', a: 'bbva' }, { v: 'moda', a: 'scel' }, { v: 'verde', a: 'sverde' }, { v: 'banco', a: 'szap' }, { v: 'moda', a: 'smoda' }, { v: 'moda', a: 'smoda' }, { v: 'cajero', a: 'caja' }, { v: 'optica', a: 'sopt' }, { v: 'optica', a: 'sopt' }, { v: 'cafe', a: 'stos' }][j] });
  { const F = linea([OC1, OF], [33.6, OF]), Bcr = bf('cre'), L = F.L; F.pan(Bcr, 0, L, 0, Z.k1 - .6, Z.t); F.box(L / 2, .38, 6.75, L, .98, .42, 'ter'); F.pan(Bcr, 0, L, .1, Z.l0, Z.l1); F.cal('g2', 0, L, 3.2, Z.g, Z.c); F.pla(bf('tab'), 0, L, .1, 3.2, Z.g); F.pla(bf('cielo', false), 0, L, .1, 3.2, Z.l0); F.pla(bf('cielo', false), 0, L, .1, 3.2, Z.c); F.pla(bf('lad', false), 0, L, -.5, 2.3, Z.p); F.cal('cafe', .1, L, 2.28, Z.p, 2.56); F.cal('stos', .1, L, 2.1, 2.56, 3.14); F.box(L / 2, .08, Z.t, L, .5, .14, 'rem', false); F.pan(Bcr, 0, L, .26, Z.r, Z.t); for (const z of [4.45, 4.75, 5.05]) F.vig([.4, .3, z], [L, .3, z], .055, .055, 'ter'); }
  /* avisos pequeños sobre la losa y aire acondicionado */
  for (const [u, k] of [[6.4, 'spap'], [12.2, 'spel']]) FO.cal(k, u, u + 1.9, .06, 3.35, 3.8); FO.box(19.2, -.1, 3.4, .85, .4, .62, 'bla'); FO.cyl(19.2, -.31, 3.5, .001, .001, .01, 'neg', 6, false);

  /* ── 6. portada: dos pórticos en punta, caja de vidrio, franja de bronce, pilares y galería que cruza por detrás ── */
  { const sc = 69, F = linea([73.4, -17], [64.6, -17]), um = F.L / 2, Bcr = bf('cre'), Bt = bf('ter');
    for (const e of [1.6, 4.6]) { for (const sd of [-1, 1]) { F.box(um + sd * 3.95, e, Z.p, .62, .8, 7.6, 'ter'); for (const [u, z0, z1, g] of [[4.2, 7.5, 11.5, .5], [2.9, 7.6, 10.35, .34]]) beam(O.parts, F.p(um + sd * u, e, z0), F.p(um - sd * .12, e, z1), .75, g, M.ter); } F.box(um, e + .1, 7.45, 8.1, .5, .32, 'ter'); }
    for (const sd of [-1, 1]) { Bcr.quad(F.p(um + sd * 4.2, 1.4, 7.55), F.p(um, 1.4, 11.45), F.p(um, 6.3, 11.45), F.p(um + sd * 4.2, 6.3, 7.55)); F.box(um + sd * 4.62, 2.2, Z.p, .5, .5, 8.2, 'cre'); F.box(um + sd * 2.9, .25, Z.p, .85, .75, 3, 'lad'); }
    { const e = 6.25; Bcr.tri(F.p(um - 4.2, e, 7.55), F.p(um + 4.2, e, 7.55), F.p(um, e, 11.45)); }
    /* franja y caja */
    F.box(um, .75, 3.15, 6.4, 1.5, 1.75, M.beige); F.pan(bf('tra', false), um - 3.2, um + 3.2, -.02, 3.15, 4.9, 2); F.pla(bf('cielo', false), um - 3.2, um + 3.2, 0, 3.2, 3.14); F.box(um, .75, 4.9, 6.7, 1.7, .1, 'neg'); F.box(um, .75, 8.55, 6.7, 1.7, .1, 'alu');
    F.cal('caj1', um - 3.2, um - .02, -.02, 4.98, 7.75); F.cal('caj2', um + .02, um + 3.2, -.02, 4.98, 7.75); for (const [za, zb] of [[4.98, 8.55]]) { F.pan(bf('cris', false), um - 3.3, um + 3.3, -.1, za, zb); for (const u of [um - 3.3, um + 3.3]) bf('cris', false).quad(F.p(u, -.1, za), F.p(u, 1.6, za), F.p(u, 1.6, zb), F.p(u, -.1, zb)); } for (let k = 0; k <= 4; k++) F.box(um - 3.3 + k * 1.65, -.1, 4.98, .07, .09, 3.57, 'alu', false); F.box(um, -.1, 7.76, 6.6, .09, .07, 'alu', false);
    /* galería que une las dos alas sobre la entrada: piso, cielo, frente y barandas hacia el pasaje (con el paso de la escalera) */
    const G = linea([NE0, OF], [OC0, OF]); G.pla(bf('tab'), 0, G.L, -1.5, 3.3, Z.g); G.pla(bf('cielo', false), 0, G.L, -1.5, 3.3, Z.l0); G.pan(Bcr, 0, G.L, 3.3, Z.l0, Z.g); G.pla(bf('cielo', false), 0, G.L, 0, 3.3, Z.c); G.pan(Bcr, 0, G.L, 0, Z.c, Z.t); G.pan(Bcr, 0, G.L, .26, Z.r, Z.t); G.box(G.L / 2, .08, Z.t, G.L, .5, .14, 'rem', false); G.pan(Bcr, 0, 2, -.1, Z.p, Z.t); G.pan(Bcr, G.L - 2, G.L, -.1, Z.p, Z.t); for (const u of [1, G.L - 1]) G.pan(bf('neg', false), u - .5, u + .5, -.13, Z.p, 2.3);
    for (const z of [4.45, 4.75, 5.05]) for (const [u0, u1] of [[0, 8.55], [10.65, G.L]]) G.vig([u0, 3.22, z], [u1, 3.22, z], .055, .055, 'ter'); for (const u of [0, 2.8, 5.6, 8.55, 10.65, G.L]) G.box(u, 3.22, Z.g, .06, .06, 1.08, 'ter', false); G.box(G.L / 2, -.9, Z.g, 6.6, .08, 1.05, 'neg', false);
    /* suelo de entrada, rampa y materas */
    G.pla(bf('lad', false), 0, G.L, -3.7, 3.3, Z.p, 2); for (const u of [um - 4.4, um + 4.4]) { F.box(u, -.3, Z.p - .1, 1.6, 1.5, .55, 'ter'); mata(F, u - .75, u + .75, -.3, .5, .7); mata(F, u - .7, u + .7, -.7, .45, .6); }
    for (const u of [um - 1.5, um + 1.5]) F.box(u, 1.6, 3.06, 1.3, .3, .06, O.M.luz, false); LUCES.push([...S(sc, -14.5), ZA, 8]); }

  /* ── 7. el pasaje: doble altura, lucernario, locales a los lados, escalera a la galería y salida a la terraza ── */
  { const Bcr = bf('cre'), hal = (a, b, n, v, i0) => { const F = linea(a, b), w = F.L / n; for (let j = 0; j < n; j++) { const u = j * w, q = v[j % v.length]; F.box(u, 0, Z.p, .3, .3, Z.r - Z.p, 'cre'); if (q) { F.cal(q[0], u + .14, u + w - .14, 0, Z.p, 2.56); F.cal(q[1], u + .14, u + w - .14, -.12, 2.56, 3.14); } else F.pan(Bcr, u, u + w, 0, Z.p, Z.l0); F.cal('g' + ((j * 2 + i0) % 5), u + .14, u + w - .14, 0, Z.l1, 8.1); } F.pan(Bcr, 0, F.L, -.03, Z.l0, Z.l1); F.pan(Bcr, 0, F.L, -.03, 8.1, 8.75); F.box(F.L / 2, -.05, Z.l1, F.L, .1, .08, 'ter', false); return F; };
    hal([H0, HB], [H0, HF], 7, [['comida', 'scom'], ['moda', 'szap'], ['optica', 'sopt'], ['verde', 'sdro'], ['moda', 'smoda'], ['banco', 'spap'], ['cort', 'scel']], 0); hal([H1, HF], [H1, HB], 7, [['moda', 'szap'], ['cort', 'spap'], ['moda', 'spel'], ['banco', 'scel'], ['verde', 'sdro'], ['comida', 'sjug'], ['comida', 'scom']], 1); hal([H1, HB], [67.2, HB], 4, [['comida', 'scom'], ['comida', 'sjug'], ['cort', 'szap'], 0], 2);
    const N = linea([H1, HF], [H0, HF]); N.pan(Bcr, 0, H1 - NE0, 0, Z.p, Z.r); N.pan(Bcr, H1 - OC0, N.L, 0, Z.p, Z.r); N.pan(Bcr, 0, N.L, 0, Z.c, 8.75);
    N.pla(bf('tab'), 0, N.L, 0, 18.6, Z.p, 2); linea([67.2, HB + 2.4], [H0, HB + 2.4]).pla(bf('tab'), 0, 5.6, 0, 2.4, Z.p + .005, 2);
    /* lucernario */
    N.pla(bf('luc', false), 0, N.L, 0, 18.6, 8.95, 2); for (let k = 0; k <= 8; k++) N.box(k * N.L / 8, 9.3, 8.7, .1, 18.6, .22, 'neg', k % 2 === 0); for (let k = 0; k <= 7; k++) N.box(N.L / 2, k * 18.6 / 7, 8.86, N.L, .08, .1, 'neg', false); N.box(N.L / 2, 18.6, 8.5, N.L + .2, .3, .5, 'cre', false);
    /* escalera: baja desde el paso de la baranda (s 64 a 66) */
    { const s = 65, n = 22, o0 = HF + .05, dz = (Z.g - Z.p) / n, dl = .33; for (let k = 0; k < n; k++) box(O.parts, S(s, o0 - (k + .5) * dl), ZA + Z.g - (k + 1) * dz - .16, 1.9, dl + .02, .16, ED, M.tab, k % 3 === 0); for (const ds of [-1, 1]) { beam(O.parts, P3(s + ds, o0, Z.g - .15), P3(s + ds, o0 - n * dl, Z.p), .08, .34, M.ter); for (const h of [.5, 1]) beam(O.parts, P3(s + ds, o0, Z.g + h), P3(s + ds, o0 - n * dl, Z.p + h), .055, .055, M.ter, false); for (let k = 0; k <= 5; k++) cyl(O.parts, S(s + ds, o0 - k * n * dl / 5), ZA + Z.g - k * (Z.g - Z.p) / 5, .03, .03, 1, M.ter, 6, false); } }
    /* materas con banca, isla de ventas y lámparas colgadas */
    for (const [s, o] of [[72, -29], [72, -36.5]]) { const c = S(s, o); box(O.parts, c, ZA + Z.p, 2.2, 2.2, .5, ED, M.ter); box(O.parts, c, ZA + .62, 2.5, 2.5, .07, ED, M.mad, false); const F = linea([s + .9, o + .4], [s - .9, o + .4]); mata(F, 0, 1.8, 0, .66, 1); mata(F, 0, 1.8, .7, .66, 1.3); }
    { const c = S(68.6, -32.8); box(O.parts, c, ZA + Z.p, 2.4, 1.7, 1.02, ED, M.mad); box(O.parts, c, ZA + 1.15, 2.5, 1.8, .05, ED, M.bla, false); for (const [a, b] of [[-1.1, -.75], [1.1, -.75], [-1.1, .75], [1.1, .75]]) cyl(O.parts, S(68.6 + a, -32.8 + b), ZA + 1.15, .035, .035, 1.35, M.neg, 6, false); box(O.parts, c, ZA + 2.5, 2.7, 2, .35, ED, M.roj); }
    for (const s of [66.5, 70, 73.5]) for (const o of [-28, -34, -39]) { cyl(O.parts, S(s, o), ZA + 6.3, .012, .012, 2.6, M.neg, 4, false); cyl(O.parts, S(s, o), ZA + 6.05, .34, .1, .28, M.neg, 12, false); box(O.parts, S(s, o), ZA + 6, .4, .4, .05, ED, O.M.luz, false); LUCES.push([...S(s, o), ZA, 5]); } }

  /* ── 8. detrás: arcadas de la terraza y tapias de servicio ── */
  arcada([33.6, HB], [67.2, HB], 6, { pf: 3, jar: [0, 2, 4], gal: i => i < 5, loc: j => (j >= 10 ? null : { v: ['comida', 'comida', 'cort', 'moda', 'comida'][j % 5], a: ['scom', 'sjug', 'spap', 'spel', 'scom'][j % 5] }), an: -.3 });
  arcada([67.2, HB], [67.2, -83.3], 7, { pf: 3, jar: [1, 3, 5], i0: 2, loc: j => ({ v: ['comida', 'comida', 'cafe', 'comida', 'cort'][j % 5], a: ['sjug', 'scom', 'scom', 'sjug', 'szap'][j % 5] }), an: -.3, p0: 1 });
  tapia([67.2, -83.3], [99.2, -83.3]); tapia([99.2, -83.3], [99.2, -95.5]); { const F = tapia([99.2, -95.5], [121.3, -95.5]); for (const u of [5, 12, 18]) { F.pan(bf('gri', false), u - 1.7, u + 1.7, -.04, .1, 3.6); F.box(u, -.5, 3.75, 4, 1.1, .12, 'gri'); } } tapia([121.3, -95.5], [SL, -83.3]);

  /* ── 9. cubiertas ── */
  { const Q = PL([[33.6, HB], [67.2, HB], [67.2, -83.3], [99.2, -83.3], [99.2, -95.5], [121.3, -95.5], [SL, -83.3], [SL, OCH], [NE1, OF], [33.6, OF]]), H = PL([[H0, HB + .02], [H0, HF], [H1, HF], [H1, HB + .02]]), cj = caja(Q); O.tapa(Q, [H], ZA + Z.r, T.gris, 3, cj); O.tapa(Q, null, ZA + .11, O.S.con, 2.5, cj);
    const Pc = R4(74.5, -79, 98.5, -44.5); { /* la cubierta blanca a cuatro aguas con sus dos lucernarios */
      const Bm = O.buf(T.met), z0 = Z.r + .3, z1 = Z.r + 3, s0 = 74.5, s1 = 98.5, o0 = -79, o1 = -44.5, sm = 86.5, oa = -67, ob = -56.5, Y = 12.3 / 2.4, U = o => o / 2.4, V = s => s / 2.4;
      Bm.quad(P3(s0, o0, z0), P3(s0, o1, z0), P3(sm, ob, z1), P3(sm, oa, z1), [U(o0), 0, U(o1), 0, U(ob), Y, U(oa), Y]); Bm.quad(P3(s1, o1, z0), P3(s1, o0, z0), P3(sm, oa, z1), P3(sm, ob, z1), [U(o1), 0, U(o0), 0, U(oa), Y, U(ob), Y]);
      Bm.tri(P3(s1, o0, z0), P3(s0, o0, z0), P3(sm, oa, z1), [V(s1), 0, V(s0), 0, V(sm), Y]); Bm.tri(P3(s0, o1, z0), P3(s1, o1, z0), P3(sm, ob, z1), [V(s0), 0, V(s1), 0, V(sm), Y]);
      for (let k = 0; k < 4; k++) { const a = Pc[k], c = Pc[(k + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]) / 2.4; Bm.quad([...a, ZA + Z.r], [...c, ZA + Z.r], [...c, ZA + z0], [...a, ZA + z0], [0, 0, L, 0, L, .15, 0, .15]); }
      for (const o of [-68.5, -55]) { box(O.parts, S(sm, o), ZA + Z.r + 1, 13, 1.5, 2.25, ED, M.neg); box(O.parts, S(sm, o), ZA + Z.r + 3.25, 13.8, 2.6, .14, ED, M.bla); } } for (const [s, o] of [[44, -31], [54, -28], [92, -31], [108, -36], [108, -62], [110, -88]]) { box(O.parts, S(s, o), ZA + Z.r, 2.6, 1.8, 1.1, ED, M.gri); cyl(O.parts, S(s, o), ZA + Z.r + 1.1, .5, .5, .1, M.neg, 14, false); } for (const o of [-46, -70]) box(O.parts, S(109.5, o), ZA + Z.r, 22, .3, .35, ED, M.con); }

  /* ── 10. bloque occidental: Davivienda y KFC ── */
  { const FR = -13.2, W0 = 13.7, W1 = 33.6, F = linea([W1, FR], [W0, FR]), sD = 9, sP = 11.6, sK = 18.3, L = F.L, zA = 7.75, zT = 9.4, Bcn = bf('con'), Bg = bf('gra'), Bp = bf('pan');
    /* zócalo de piedra con gradas y rampa */
    F.box(sD / 2, -.55, 0, sD, 1.1, .62, 'gra'); F.box((sP + L) / 2, -.75, 0, L - sP, 1.5, .62, 'tra'); for (let k = 0; k < 3; k++) F.box((sD + sP) / 2, -.3 - k * .33, 0, sP - sD, .34, .62 - k * .18, 'tra', false); F.box((sD + sP) / 2, -.1, 0, sP - sD, .3, .62, 'tra', false);
    for (const [u0, u1, e] of [[.2, sD - .3, -1.02], [sP + .3, L - .2, -1.42]]) { for (const z of [1.1, 1.55]) F.vig([u0, e, z], [u1, e, z], .05, .05, 'alu'); for (let u = u0; u <= u1 + .01; u += (u1 - u0) / 5) F.box(u, e, .62, .05, .05, .95, 'alu', false); }
    /* Davivienda */
    F.pan(Bp, 0, sD, 0, 4.25, zA, 1.45); for (const [u0, u1] of [[0, .9], [2.9, 3.5], [4.4, 5.2], [6.7, sD]]) F.pan(Bg, u0, u1, 0, .62, 4.25, 2); F.pan(Bg, 0, sD, 0, 3.95, 4.25, 2); for (const [u0, u1, k] of [[.9, 2.9, 'banco'], [3.5, 4.4, 'banco'], [5.2, 6.7, 'banco']]) F.cal(k, u0, u1, .12, .62, 3.95); F.cal('dav', 1.35, 8.35, -.12, 6.55, 7.55); { const u = .75; F.box(u, -.08, 6.6, .62, .16, .45, 'ama', false); F.box(u, -.09, 7.02, .85, .2, .26, 'roj', false); }
    { const G = linea([W1, OF], [W1, FR]); G.pan(Bp, 0, G.L, 0, 4.25, zA, 1.45); G.pan(Bg, 0, G.L, 0, 0, 4.25, 2); }
    /* pilastra de travertino con su celosía */
    F.pan(bf('tra'), sD, sP, .1, .62, zA, 2); F.pan(bf('neg', false), sD + .7, sP - .7, .06, 4.6, 7.3); for (let z = 4.65; z < 7.3; z += .14) F.box((sD + sP) / 2, 0, z, sP - sD - 1.4, .08, .05, 'gri', false); for (const u of [sD + .85, sP - .85]) F.pan(bf('neg', false), u - .32, u + .32, .06, 3.2, 4.1); F.pan(bf('neg', false), sD + .5, sP - .5, .06, .62, 2.8);
    /* KFC: celosía con el nombre, visera, vitral a dos luces, salón y tótem */
    F.pan(bf('fon'), sP, sK, .12, 5.7, zA); for (let u = sP + .12; u < sK; u += .24) F.box(u, 0, 5.75, .09, .14, 1.95, 'mad', false); F.box((sP + sK) / 2, -.45, 5.35, sK - sP, 1.1, .36, 'bla'); for (let k = 0; k < 3; k++) F.box(sP + 1 + k * .62, -1.01, 5.35, .31, .03, .36, 'roj', false); F.box(sP + 1.35, -.1, 5.85, 1.35, .14, 1.75, 'bla', false); F.box(sP + 1.35, -.18, 5.9, .4, .06, 1.65, 'roj', false); for (const d of [-.5, .5]) F.box(sP + 1.35 + d, -.18, 5.9, .22, .06, 1.65, 'roj', false); F.cal('kfc', sP + 3, sP + 5.6, -.14, 6.15, 7.25);
    F.pan(bf('cris', false), sP, sK, .1, .62, 5.35); for (let k = 0; k <= 4; k++) F.box(sP + k * (sK - sP) / 4, .1, .62, .07, .1, 4.73, 'neg', false); for (const z of [2.95, 4.3]) F.box((sP + sK) / 2, .1, z, sK - sP, .1, .07, 'neg', false);
    { const G = linea([W1 - sP, FR - 6.5], [W0 + .1, FR - 6.5]), l = G.L; G.pan(bf('cre'), 0, l, 0, .62, 5.4); G.cal('comida', .6, 3.6, -.05, .62, 3.2); G.cal('comida', 3.6, 6.6, -.05, .62, 3.2); G.pan(bf('roj', false), 0, l, -.03, 3.4, 4.6); G.pla(bf('tab'), 0, l, -6.5, 0, .63, 2); G.pla(bf('cielo', false), 0, l, -6.5, 0, 5.3, 2.4); linea([W1 - sP, FR], [W1 - sP, FR - 6.5]).pan(bf('cre'), 0, 6.5, 0, .62, 5.4);
      for (const u of [1.4, 3.6, 5.8]) for (const e of [-1.6, -4]) { G.box(u, e, 1.34, 1.1, .7, .05, 'bla', false); G.box(u, e, .62, .08, .08, .72, 'neg', false); for (const d of [-.75, .75]) { G.box(u + d, e, .62, .4, .4, .46, 'roj', false); G.box(u + d * 1.25, e, 1.05, .06, .4, .45, 'roj', false); } cyl(O.parts, S(...G.q(u, e)), ZA + 3.2, .24, .1, .25, M.bla, 10, false); G.box(u, e, 3.17, .22, .22, .05, O.M.luz, false); cyl(O.parts, S(...G.q(u, e)), ZA + 3.4, .012, .012, 1.9, M.neg, 4, false); } }
    F.box(L - .75, -.1, .62, 1.55, 1, zA - .62, 'roj'); F.cal('menu', L - 1.4, L - .1, -.62, 1.1, 5.5);
    /* costado de la quebrada y trasera */
    { const G = linea([W0, FR], [W0, HB]), H = linea([W0, HB], [W1, HB]); for (const X of [G, H]) { X.pan(Bcn, 0, X.L, 0, 0, zA); for (let u = 2.4; u < X.L - 1.5; u += 4.2) { X.pan(bf('neg', false), u, u + 3, -.03, 5.2, 7); X.box(u + 1.5, -.06, 6.05, 3, .08, .07, 'gri', false); X.box(u + 1.5, -.2, 5.02, 3.3, .4, .14, 'bla', false); if (u < 7 && X === G) { X.cal('banco', u, u + 3, -.04, .7, 3.6); } else X.pan(bf('neg', false), u + .4, u + 2.6, -.03, 1.6, 3.2); } } }
    /* alero de concreto con el sofito inclinado, remate vino, altillo con ventanas rojas */
    { const E = [[W1 + .35, -12], [11.8, -12], [11.8, HB - .6], [W1 + .35, HB - .6]], I = [[W1, FR], [W0, FR], [W0, HB], [W1, HB]]; for (let k = 0; k < 4; k++) { const a = E[k], b = E[(k + 1) % 4], c = I[(k + 1) % 4], d = I[k], G = linea(a, b); G.pan(Bcn, 0, G.L, 0, 8.15, zT); Bcn.quad(P3(...d, zA), P3(...c, zA), P3(...b, 8.15), P3(...a, 8.15), [0, 0, G.L / 3, 0, G.L / 3, .6, 0, .6]); G.box(G.L / 2, .12, zT, G.L + .1, .36, .16, 'rem', false); G.pan(Bcn, 0, G.L, .3, zT - .5, zT); }
      const Q = PL(E); O.tapa(Q, null, ZA + zT - .4, T.losa, 8, caja(Q)); linea(E[0], E[1]).cal('meide', 14.6, 19.8, -.04, 8.3, 9.2);
      const X = [[32, -17.5], [20.5, -17.5], [20.5, -30], [32, -30]]; for (let k = 0; k < 4; k++) { const G = linea(X[k], X[(k + 1) % 4]); G.pan(bf('cre'), 0, G.L, 0, zT - .45, 11.4); G.box(G.L / 2, .1, 11.4, G.L + .2, .5, .16, 'rem', false); if (k === 0) for (const u of [1.6, 4, 6.4]) G.box(u, -.03, 10, 1.1, .1, 1, 'rem', false); } const Y = PL(X); O.tapa(Y, null, ZA + 11.38, T.gris, 3, caja(Y)); }
    LUCES.push([...S(28, -9.5), ZA, 8], [...S(17, -9.5), ZA, 8]); }

  /* ── 11. andén del frente: sardinel amarillo y negro, cebra de la entrada, motos y jardín del café ── */
  { const Bk = bf('cur'), sard = (a, b) => Bk.wall(S(...a), S(...b), ZA + .2, ZA + .2, ZA - .2, ZA - .2, .2, 1.4); sard([76.5, -16.4], [116.4, -16.4]); sard([39.5, -16.4], [62, -16.4]); sard([33.9, -14.2], [39.5, -14.2]); sard([39.5, -14.2], [39.5, -17.4]); { const F = linea([39.4, -14.3], [33.9, -14.3]); F.pla(bf('pas', false), 0, F.L, 0, 3, .26, 2); mata(F, .3, 5.2, .8, .26, .9); mata(F, .4, 5, 1.9, .26, 1.1); }
    const L = []; for (let s = 42; s < 61; s += .92) if (R() < .86) L.push({ p: S(s, -15), z: ZA + .06, dir: dirW(.25 + R() * .1, R() < .5 ? 1 : -1) }); for (let s = 111.5; s < 116; s += .95) L.push({ p: S(s, -15), z: ZA + .06, dir: dirW(.2, 1) }); const g = motosAparcadas(L); if (g) O.extra.push(g); }
}
