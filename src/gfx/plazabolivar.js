/* Edificios del marco de la Plaza de Bolívar de Pereira (carreras 7.ª y 8.ª, calles 19 y 20), uno por uno.
   La plaza, sus árboles, el Bolívar Desnudo y la Catedral siguen en landmarks.js; aquí van los que la rodean: al norte (carrera 7.ª)
   el Banco de Caldas, la torre parda del Banco Popular, la Torre Bolívar y el Hotel Soratama; en la esquina nororiental el Centro
   Financiero; al oriente (calle 19) la Alcaldía sobre sus columnas, el Santiago Londoño, el San Simón, la Lotería del Risaralda y el
   Braulio Londoño; al sur (carrera 8.ª) el centro comercial del frontón, la casa del Bancolombia, la torre de ladrillo y la blanca de la
   esquina; al occidente (calle 20) la casa republicana y los bajos junto a la Catedral; y en la esquina noroccidental la torre de ladrillo.
   Contornos, linderos y cotas: plazabolivardata.js (tools/plazabolivar.py). Las fachadas, los colores y los letreros se leyeron a ojo en
   Street View (vistas de marzo de 2024 y fotos esféricas de junio de 2017). Todo se funde en unas pocas mallas: un estuco con el color en los vértices, un lienzo de calcas
   (ventanas, locales, letreros) con su mapa de luces, y las cubiertas. Lo medido y lo estimado de cada fachada está en el README. */
import * as THREE from 'three';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { cyl } from './victoria.js';
import { Obra, Mascara, dentro, centro, bbox, dlinea, rnd, suelo } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { PBOLD as D } from './plazabolivardata.js';

export const PBOL = { ready: false, group: null, tri: 0, ocultos: 0, edificios: 0 };
const L = D.lotes, DS = THREE.DoubleSide, C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

/* ───────── antes de levantar la ciudad: fuera los volúmenes genéricos de estos lotes ───────── */
export function prepPlazaBolivar() {
  if (!W.bHide || !W.cellPT) return; const LT = Object.values(L).map(e => ({ P: e.P, b: bbox(e.P, 0) })), mc = [0, 0];
  for (let b = 0; b < W.nb; b++) {
    if (W.bHide[b] || W.bKind[b] === 3) continue; const x = W.bCx[b], y = W.bCy[b]; if (x < 2770 || x > 3000 || y < 3390 || y > 3635) continue;
    /* cae si su centro está en un lote o si algún lote le pisa el centro de uno de sus lados (metido más de medio metro) */
    let fuera = false; const n = W.bN[b], o = W.bOff[b] * 2;
    for (const e of LT) { if (x < e.b[0] - 20 || x > e.b[2] + 20 || y < e.b[1] - 20 || y > e.b[3] + 20) continue; if (dentro(x, y, e.P)) { fuera = true; break; }
      let m = 0; for (let k = 0; k < n; k++) { const i = o + k * 2, j = o + ((k + 1) % n) * 2; for (const t of [0, .5]) { mc[0] = W.V[i] + (W.V[j] - W.V[i]) * t; mc[1] = W.V[i + 1] + (W.V[j + 1] - W.V[i + 1]) * t; if (dentro(mc[0], mc[1], e.P) && dlinea(mc[0], mc[1], e.P, true) > 1.2) m++; } } if (m >= Math.max(2, n * .5)) { fuera = true; break; } }
    if (fuera) { W.bHide[b] = 1; PBOL.ocultos++; }
  }
  for (const [x, y, z] of D.cotas) { let best = -1, d = 9; for (let b = 0; b < W.nb; b++) { const q = Math.hypot(W.bCx[b] - x, W.bCy[b] - y); if (q < d) { d = q; best = b; } } if (best >= 0) { W.bH[best] += z - W.bZ1[best]; W.bZ1[best] = z; } }
  const m = new Mascara(2785, 3400, 2995, 3630, 2); for (const e of LT) m.poli(e.P, .5); m.aplica();
  PBOL.ready = true;
}

/* ───────── calcas: ventanas, vidrio, locales y letreros ───────── */
const LUZ = ['#ffe6b4', '#fff2d2', '#e6eeff', '#ffd9a0'], GEN = ['#9a5a50', '#b09a62', '#5c7690', '#c9c6bc', '#6f8a70', '#7f7a86'];
const ROT = {   /* letreros que se leen en las fotos, en letra corriente: [texto, fondo, letra] */
  bbva: ['BBVA', '#1b2f8f', '#ffffff'], popular: ['banco popular', '#12b04c', '#ffffff'], torre: ['EDIFICIO TORRE BOLÍVAR', '#eef0ee', '#4a5053'], soratama: ['SORATAMA HOTEL', '#a89878', '#f3e6b0'], porvenir: ['porvenir', '#2f8a4c', '#ffffff'],
  alcaldia: ['ALCALDÍA DE PEREIRA', '#e8e2d0', '#3a3d40'], sansimon: ['San Simón', '#d3141c', '#ffffff'], vo5: ['VO5', '#1f3f7a', '#ffffff'], loteria: ['Lotería del Risaralda', '#5f7a76', '#f2f5f1'], frisby: ['Frisby', '#f5b417', '#d2202c'], braulio: ['EDIFICIO BRAULIO LONDOÑO', '#2d4a42', '#d9d6c6'],
  villas: ['Banco AV Villas', '#d8161f', '#ffffff'], bancol: ['Bancolombia', '#f0efea', '#3b3a36'], claro: ['Claro', '#e01b22', '#ffffff'], cruz: ['CRUZ VERDE', '#1f8a50', '#ffffff'], cdm: ['CDM', '#26282b', '#f08a2c'], mobile: ['Mobile', '#1d1e21', '#ffffff'], bplaza: ['BOLIVAR PLAZA', '#dcc08a', '#6a552c'], social: ['Banco Caja Social', '#2468b8', '#ffffff'], charria: ['CHARRIA SEGUROS', '#f1f0ec', '#2a3a6a'], spring: ['CALZADO SPRING STEP', '#1f9fd0', '#ffffff'],
  calza: ['CALZATODO', '#d3222a', '#ffffff'], copy: ['COPY', '#17181c', '#6fd0ea'], venecia: ['Venecia', '#4d2430', '#ffffff'], apostar: ['Apostar', '#e8452a', '#ffe14a'], pollo: ['Sir Pollo', '#d6301f', '#ffe9b0'],
  azul: ['', '#2468b8', '#fff'], marino: ['', '#1e2c78', '#fff'], rojo: ['', '#cf2029', '#fff'], naranja: ['', '#ee7a34', '#fff'], negro: ['', '#3a3b3f', '#fff'], verde: ['', '#2f8a4c', '#fff'], amar: ['', '#e2b524', '#fff']
};
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(1863);
  const vid = (d, x, y, a, b, t) => d.grad(x, y, a, b, t ? '#8fa9b8' : '#6f8a9a', t ? '#3f5663' : '#2c3f4a');
  /* ventana corrida: 3 m con tres hojas; de la 2 en adelante, encendidas */
  for (let q = 0; q < 5; q++) A.add('r' + q, 3, 1.7, 44, d => { d.rr(0, 0, 3, 1.7, '#30363a'); for (let i = 0; i < 3; i++) { const x = .04 + i; vid(d, x, .05, .93, 1.6, (i + q) & 1); const u = R(); if (u < .3) d.r(x, .05 + .6 * R(), .93, 1.1, 'rgba(232,228,212,.55)'); if (q >= 2 && R() < .7) d.luz(x, .05, .93, 1.6, LUZ[(R() * 4) | 0]); } d.r(0, 1.18, 3, .04, '#9aa3a6'); });
  /* ventana suelta */
  for (let q = 0; q < 5; q++) A.add('v' + q, 1.4, 1.6, 52, d => { d.rr(0, 0, 1.4, 1.6, '#d8d5cc'); vid(d, .06, .06, .61, 1.48, q & 1); vid(d, .73, .06, .61, 1.48, (q + 1) & 1); if (q === 1 || q === 3) d.r(.06, .06, 1.28, .9, 'rgba(236,230,214,.6)'); if (q >= 2) d.luz(.06, .06, 1.28, 1.48, LUZ[q % 4]); });
  /* ventana alta de los años cuarenta, con travesaño */
  for (let q = 0; q < 4; q++) A.add('b' + q, 1.7, 2.1, 52, d => { d.rr(0, 0, 1.7, 2.1, '#5d5a52'); for (let i = 0; i < 2; i++) { vid(d, .06 + i * .82, .06, .76, 1.36, (i + q) & 1); vid(d, .06 + i * .82, 1.5, .76, .54, 1); } if (q >= 2) d.luz(.06, .06, 1.58, 1.98, LUZ[q % 4]); if (q === 1) d.r(.06, .5, 1.58, .92, 'rgba(236,230,214,.5)'); });
  /* paño de muro cortina oscuro: un piso */
  for (let q = 0; q < 6; q++) A.add('g' + q, 3, 3.2, 40, d => { d.rr(0, 0, 3, 3.2, '#223036'); d.grad(.03, .04, 2.94, .85, '#31474f', '#24363d'); for (let i = 0; i < 2; i++) d.grad(.04 + i * 1.5, .95, 1.42, 2.2, q & 1 ? '#5f8390' : '#527682', q & 2 ? '#2b444d' : '#344f59'); d.r(0, .9, 3, .04, '#80939a'); d.r(1.48, 0, .04, 3.2, '#4c5f66'); if (q >= 4) d.luz(.04, .95, 2.92, 2.2, LUZ[q - 3]); });
  /* balcón: puerta de vidrio de dos hojas */
  for (let q = 0; q < 3; q++) A.add('p' + q, 2.4, 2.3, 44, d => { d.rr(0, 0, 2.4, 2.3, '#cfcac0'); vid(d, .06, .04, 1.1, 2.18, 0); vid(d, 1.24, .04, 1.1, 2.18, 1); if (q === 1) d.r(.06, .04, 1.1, 2.18, 'rgba(236,230,214,.7)'); if (q === 2) d.luz(.06, .04, 2.28, 2.18, LUZ[0]); });
  /* vitrinas de local, sin letrero: el letrero va aparte */
  for (let q = 0; q < 6; q++) A.add('l' + q, 4.4, 2.7, 34, d => { d.rr(0, 0, 4.4, 2.7, '#3a3f42'); d.grad(.08, 0, 4.24, 2.6, '#3e484c', '#1b2124'); const n = 3, w = 4.2 / n;
    for (let i = 0; i < n; i++) { const x = .1 + i * w; if (i === q % 3) { d.grad(x, 0, w - .08, 2.4, '#6b7f86', '#39474c'); d.luz(x, 0, w - .08, 2.4, '#ffe9bd'); } else { d.grad(x, .3, w - .08, 2.1, 'rgba(136,176,186,.6)', 'rgba(50,68,74,.6)'); for (const y of [.35, .85, 1.35]) { d.r(x, y - .04, w - .08, .04, '#59656a'); for (let k = 0; k < 7; k++) if (R() < .7) d.r(x + .06 + k * .17, y, .13, .12 + R() * .24, GEN[(R() * 6) | 0]); } d.luz(x, .3, w - .08, 2.1, '#ffdfa6'); } } });
  /* muro cortina que refleja el cielo: un piso */
  for (let q = 0; q < 4; q++) A.add('h' + q, 3, 3.2, 40, d => { d.rr(0, 0, 3, 3.2, '#5f7078'); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const v = R(); d.grad(.03 + i, .03 + j * 1.6, .95, 1.54, v < .3 ? '#c3d3db' : '#aebfca', v < .6 ? '#8297a5' : '#74899a'); if (v > .9) d.r(.2 + i, .3 + j * 1.6, .55, .5, '#3c4a54'); } if (q === 3) d.luz(.03, .03, 2.94, 1.54, LUZ[1]); });
  for (let q = 0; q < 4; q++) A.add('k' + q, 3, 3.2, 40, d => { d.rr(0, 0, 3, 3.2, '#8a9096'); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const v = R(); d.grad(.03 + i, .03 + j * 1.6, .95, 1.54, v < .3 ? '#6d7a88' : '#57636f', v < .6 ? '#3c4753' : '#4a5561'); } if (q === 3) d.luz(.03, .03, 2.94, 1.54, LUZ[1]); });
  A.add('pen', 1.5, 3.6, 44, d => { d.rr(0, 0, 1.5, 3.6, '#2f8a45'); d.r(0, 0, 1.5, .9, '#f0f2ea'); d.r(.15, 1.3, 1.2, .5, '#e3c04a'); d.r(.15, 2.2, 1.2, .6, '#f0f2ea'); });
  /* barandas: blanca, de hierro y de tubo (lo no pintado queda calado) */
  for (const [k, c, n] of [['bw', '#f1f1ec', 9], ['bk', '#23272a', 12], ['bg', '#aeb4b6', 6]]) A.add(k, 3, .8, 60, d => { d.rr(0, .7, 3, .1, c); d.rr(0, 0, 3, .08, c); if (k !== 'bk') d.rr(0, .36, 3, .06, c); for (let i = 0; i <= n; i++) d.rr(i * (3 - .06) / n, 0, .06, .8, c); });
  /* medios puntos: ventana, portal y abanico */
  const arco = (d, w, h, col, luz) => { for (const [k, c] of [[d.c, col], [d.e, luz || '#000']]) { k.fillStyle = c; k.beginPath(); k.moveTo(d.X(0), d.Y(0)); k.lineTo(d.X(w), d.Y(0)); k.lineTo(d.X(w), d.Y(h - w / 2)); k.ellipse(d.X(w / 2), d.Y(h - w / 2), w / 2 * d.sx, w / 2 * d.sy, 0, 0, Math.PI, true); k.closePath(); k.fill(); } };
  A.add('av', 1.3, 2, 52, d => { arco(d, 1.3, 2, '#39474e', '#c9a869'); for (let i = 1; i < 4; i++) d.rr(i * .325 - .02, 0, .04, 1.9, '#eceae2'); for (let j = 1; j < 4; j++) d.rr(0, j * .45, 1.3, .04, '#eceae2'); });
  A.add('ap', 3.4, 4.6, 40, d => { arco(d, 3.4, 4.6, '#31424a', '#d9c08a'); for (let i = 1; i < 3; i++) d.rr(i * 1.13, 0, .06, 4.4, '#cfd4d3'); d.rr(0, 2.6, 3.4, .08, '#cfd4d3'); });
  A.add('ab', 5.4, 2.7, 44, d => { arco(d, 5.4, 2.7, '#36434a', '#c9a869'); for (const x of [1.45, 3.65]) d.rr(x, 0, .3, 2.7, '#f1f0ea'); for (let i = 1; i < 14; i++) d.rr(i * .386, 0, .04, 2.7, '#eceae2'); for (let j = 1; j < 5; j++) d.rr(0, j * .5, 5.4, .04, '#eceae2'); });
  /* puerta de balcón republicana, de madera, con su montante; la de arco y el portón de dos hojas */
  A.add('dm', 1.2, 2.9, 48, d => { d.rr(0, 0, 1.2, 2.9, '#e6e2d6'); d.r(.1, 0, 1, 2.25, '#5d3a2c'); d.r(.59, 0, .03, 2.25, '#38211a'); for (const x of [.17, .67]) for (const y of [.2, 1.2]) d.r(x, y, .36, .8, '#6f4736'); d.r(.1, 2.35, 1, .42, '#3b464a'); });
  A.add('da', 1.3, 3, 48, d => { arco(d, 1.3, 3, '#5d3a2c'); d.r(.63, 0, .03, 2.3, '#38211a'); d.r(0, 2.3, 1.3, .06, '#e6e2d6'); for (let i = 1; i < 5; i++) d.r(i * .26, 2.36, .03, .6, '#e6e2d6'); });
  A.add('por', 3.4, 3.8, 36, d => { d.rr(0, 0, 3.4, 3.8, '#4c5a52'); d.r(.4, 0, 2.6, 3.3, '#7d2018'); d.r(1.68, 0, .05, 3.3, '#46100c'); for (const x of [.55, 1.85]) for (const y of [.25, 1.3, 2.35]) d.r(x, y, 1, .8, '#93291e'); });
  /* zaguán hondo con su gradería */
  A.add('gra', 6, 3.6, 34, d => { d.rr(0, 0, 6, 3.6, '#15181a'); d.grad(0, 1.5, 6, 2.1, '#0f1214', '#23292c'); for (let j = 0; j < 7; j++) { d.r(0, j * .2, 6, .2, j & 1 ? '#8d9192' : '#7c8081'); d.r(0, j * .2, 6, .04, '#4d5152'); } d.luz(1, 1.6, 4, 1.5, '#8a7a58'); });
  /* zócalo de vidrio a doble altura */
  for (let q = 0; q < 2; q++) A.add('z' + q, 4, 5, 34, d => { d.rr(0, 0, 4, 5, '#4a4650'); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) d.grad(.06 + i * 1.31, .3 + j * 1.55, 1.24, 1.48, '#7f949c', '#435862'); d.luz(.06, .3, 3.9, 3, '#e9dcb8'); });
  /* cortina metálica cerrada */
  A.add('cm', 3, 2.7, 34, d => { d.rr(0, 0, 3, 2.7, '#8b9092'); for (let y = 0; y < 2.7; y += .12) d.r(0, y, 3, .03, 'rgba(0,0,0,.28)'); });
  for (const k in ROT) { const [t, f, l] = ROT[k], w = t ? Math.max(3, Math.min(9, t.length * .52)) : 1.5; A.add('t_' + k, w, .8, 52, d => { d.rr(0, 0, w, .8, f); const h = Math.min(.5, (w - .4) / (t.length * .66)); for (const [c, col] of [[d.c, l], [d.e, l]]) { c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + Math.round(h * d.sy * 1.25) + 'px ' + PALO; c.fillText(t, d.X(w / 2), d.Y(.4), d.X(w - .3)); } }); }
  /* bandera: amarillo, azul y rojo */
  A.add('ban', 1.8, 1.2, 40, d => { d.rr(0, .6, 1.8, .6, '#f2c81d'); d.rr(0, .3, 1.8, .3, '#1f3f94'); d.rr(0, 0, 1.8, .3, '#c3202c'); });
  return A;
}

/* ───────── colores ───────── */
const K = { blanco: C('#ecebe4'), crema: C('#e2d8bd'), crem2: C('#d3c7a8'), piedra: C('#d0c3a3'), pied2: C('#b9ab8b'), pardo: C('#a98672'), pard2: C('#6d4a3e'), ladr: C('#a35a40'), lad2: C('#7f4733'), gris: C('#a7a8a3'), gri2: C('#86898a'), oscuro: C('#4a5053'), rosa: C('#cfa391'), verde: C('#b9c4b2'), azul: C('#a9bcc6'), arena: C('#c9b48c'), ocre: C('#b39a52'), traver: C('#dcc08a'), trav2: C('#c9a868'), marmol: C('#2d4a42'), marron: C('#8c5f50'), ladn: C('#b7603f'), magenta: C('#c4204e'), rojoB: C('#d8161f'), turq: C('#2fb7b4'), dorico: C('#e3cf94'), negro: C('#2c3032'), teja: C('#a4583c'), cub: C('#8f8f88'), cub2: C('#6f706b'), lam: C('#e4e5e1'), hueso: C('#ddd9cc') };

export function buildPlazaBolivar() {
  if (!PBOL.ready) return; const O = new Obra('plazabolivar'), A = calcas(), cal = A.mat(.95), R = rnd(1963);
  TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const grano = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = (R() < .5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + a + ')'; c.fillRect(R() * w, R() * h, 2 + R() * 9, 2 + R() * 9); } };
  const est = new THREE.MeshStandardMaterial({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#f3f2ee'; c.fillRect(0, 0, w, h); grano(c, w, h, 420, .02); for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(50,44,36,.05)'; c.fillRect(R() * w, 0, 1 + R() * 3, h); } })), vertexColors: true, roughness: .88, side: DS });
  const sil = new THREE.MeshStandardMaterial({ map: rep(tex(192, 192, (c, w, h) => { c.fillStyle = '#f1efe8'; c.fillRect(0, 0, w, h); for (let j = 0; j < 6; j++) for (let i = -1; i < 3; i++) { c.fillStyle = (R() < .5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (.02 + R() * .06) + ')'; c.fillRect((i + (j & 1) * .5) * 64 + 1, j * 32 + 1, 62, 30); } c.fillStyle = 'rgba(70,58,40,.3)'; for (let j = 0; j < 6; j++) { c.fillRect(0, j * 32, w, 1.4); for (let i = 0; i < 3; i++) c.fillRect(((i + (j & 1) * .5) * 64) % w, j * 32, 1.4, 32); } })), vertexColors: true, roughness: .8, side: DS });
  const cub = new THREE.MeshStandardMaterial({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#e2e1dc'; c.fillRect(0, 0, w, h); grano(c, w, h, 380, .07); })), vertexColors: true, roughness: .95 });
  const Be = O.buf(est), Bs = O.buf(sil), Bt = O.buf(cub), Bd = O.buf(cal, false, 1), T3 = 3;

  /* ── piezas ── */
  const cara = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [t[1], -t[0]]; return { a, b, L: l, p: (s, e, z) => [a[0] + t[0] * s + n[0] * (e || 0), a[1] + t[1] * s + n[1] * (e || 0), z] }; };
  const pared = (B, F, s0, s1, z0, z1, col, e) => B.quad(F.p(s0, e, z0), F.p(s1, e, z0), F.p(s1, e, z1), F.p(s0, e, z1), [s0 / T3, z0 / T3, s1 / T3, z0 / T3, s1 / T3, z1 / T3, s0 / T3, z1 / T3], col);
  /* caja pegada a una cara: sin la cara de atrás */
  const caja = (B, F, s0, s1, e0, e1, z0, z1, col) => { const u = [s0 / T3, 0, s1 / T3, 0, s1 / T3, (e1 - e0) / T3, s0 / T3, (e1 - e0) / T3], l = [0, z0 / T3, (e1 - e0) / T3, z0 / T3, (e1 - e0) / T3, z1 / T3, 0, z1 / T3];
    pared(B, F, s0, s1, z0, z1, col, e1); B.quad(F.p(s0, e1, z1), F.p(s1, e1, z1), F.p(s1, e0, z1), F.p(s0, e0, z1), u, col); B.quad(F.p(s0, e0, z0), F.p(s1, e0, z0), F.p(s1, e1, z0), F.p(s0, e1, z0), u, col);
    B.quad(F.p(s1, e1, z0), F.p(s1, e0, z0), F.p(s1, e0, z1), F.p(s1, e1, z1), l, col); B.quad(F.p(s0, e0, z0), F.p(s0, e1, z0), F.p(s0, e1, z1), F.p(s0, e0, z1), l, col); };
  const calca = (F, k, s0, s1, z0, z1, e) => Bd.quad(F.p(s0, e, z0), F.p(s1, e, z0), F.p(s1, e, z1), F.p(s0, e, z1), A.uv(k));
  const azar = (k, n, lit, p) => k + (R() < p ? lit + ((R() * (n - lit)) | 0) : (R() * lit) | 0);
  const tapa = (P, z, col) => { const T = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []); for (const f of T) { const q = f.map(i => P[i]); if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0) q.reverse(); Bt.tri([...q[0], z], [...q[1], z], [...q[2], z], q.flatMap(p => [p[0] / 4, p[1] / 4]), col); } };
  const hondo = (F) => { let lo = 1e9, hi = -1e9; for (let k = 0; k <= 8; k++) { const p = F.p(F.L * k / 8, .3, 0), z = suelo(p[0], p[1]); lo = Math.min(lo, z); hi = Math.max(hi, z); } return [lo, hi]; };
  /* bloque sobre la cubierta, por coordenadas de mapa */
  const bloque = (P, z0, z1, col, colT) => { for (let k = 0; k < P.length; k++) { const F = cara(P[k], P[(k + 1) % P.length]); pared(Be, F, 0, F.L, z0, z1, col, 0); } tapa(P, z1, colT || K.cub); };
  const encoge = (P, f0, f1, g0, g1) => { const m = (u, v) => { const a = [P[0][0] + (P[1][0] - P[0][0]) * u, P[0][1] + (P[1][1] - P[0][1]) * u], q = P.length === 4 ? P[3] : P[P.length - 1], r = P.length === 4 ? P[2] : P[P.length - 2], b = [q[0] + (r[0] - q[0]) * u, q[1] + (r[1] - q[1]) * u]; return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; }; return [m(f0, g0), m(f1, g0), m(f1, g1), m(f0, g1)]; };

  /* ── fachadas: E = { zl: primer piso alto, h: alto de piso, n: pisos, zc: cubierta } ── */
  /* franjas: antepecho corrido que sale un poco y ventana de lado a lado */
  const franjas = (F, E, s0, s1, o) => { const an = o.an || 1.35, sal = o.sal === undefined ? .22 : o.sal, m = Math.max(1, Math.round((s1 - s0) / 3)), w = (s1 - s0) / m;
    for (let k = 0; k < E.n; k++) { const z = E.zl + k * E.h; caja(o.B || Be, F, s0, s1, 0, sal, z - .25, z - .25 + an, o.col2 && k >= E.n - 4 ? o.col2 : o.col); for (let j = 0; j < m; j++) calca(F, azar('r', 5, 2, .4), s0 + j * w, s0 + (j + 1) * w, z - .25 + an, z + E.h - .25, .05); }
    caja(o.B || Be, F, s0, s1, 0, sal, E.zl + E.n * E.h - .25, E.zt, o.col); };
  const cortina = (F, E, s0, s1, o) => { const m = Math.max(1, Math.round((s1 - s0) / 3)), w = (s1 - s0) / m; for (let k = 0; k < E.n; k++) for (let j = 0; j < m; j++) calca(F, o && o.k ? azar(o.k, o.n, o.li, .15) : azar('g', 6, 4, .3), s0 + j * w, s0 + (j + 1) * w, E.zl + k * E.h, E.zl + (k + 1) * E.h, (o && o.e) || .06); };
  const sueltas = (F, E, s0, s1, o) => { const k0 = (o && o.k) || 'v', nv = { b: 4, p: 3 }[k0] || 5, ww = o.w || 1.4, hh = o.hh || 1.6, m = Math.max(1, Math.floor((s1 - s0) / (o.paso || 3))), w = (s1 - s0) / m;
    for (let k = o.k0 || 0; k < E.n; k++) for (let j = 0; j < m; j++) { const c = s0 + (j + .5 + (o.tres && k & 1 ? .25 : o.tres ? -.25 : 0)) * w, z = E.zl + k * E.h + (o.alf || .95); calca(F, azar(k0, nv, 2, .35), c - ww / 2, c + ww / 2, z, z + hh, o.e || .05); if (o.reb) caja(o.B || Be, F, c - ww / 2 - .12, c + ww / 2 + .12, 0, .16, z - .14, z, o.reb); } };
  const aletas = (F, E, s0, s1, paso, col, sal) => { const m = Math.round((s1 - s0) / paso); for (let j = 0; j <= m; j++) { const s = s0 + (s1 - s0) * j / m; caja(Be, F, s - .11, s + .11, 0, sal, E.zl - .3, E.zt, col); } };
  /* balcones corridos: losa volada, antepecho macizo o baranda calada y, al fondo, ventana de lado a lado */
  const balcones = (F, E, s0, s1, o) => { const v = o.sal || 1.1, an = o.an === undefined ? .3 : o.an, m = Math.max(1, Math.round((s1 - s0) / 3)), w = (s1 - s0) / m;
    for (let k = o.k0 || 0; k < E.n; k++) { const z = E.zl + k * E.h, e = k === 0 && o.sal0 ? o.sal0 : v; caja(Be, F, s0, s1, 0, e, z - .22, z + an, o.col); for (let j = 0; j < m; j++) { calca(F, azar(o.v || 'r', o.v === 'p' ? 3 : 5, 2, .4), s0 + j * w + (o.v ? .2 : 0), s0 + (j + 1) * w - (o.v ? .2 : 0), z + Math.max(.05, an - .1), z + E.h - .3, .05); if (o.bar) calca(F, o.bar, s0 + j * w, s0 + (j + 1) * w, z + an, z + an + (o.hb || .75), e - .04); } }
    if (o.techo !== 0) caja(Be, F, s0, s1, 0, v, E.zl + E.n * E.h - .2, E.zl + E.n * E.h + .05, o.col); };
  const pilar = (F, s, e, z0, z1, r, col, r1) => { const n = 10; r1 = r1 || r; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, q = (t, rr, z) => F.p(s + Math.cos(t) * rr, e - Math.sin(t) * rr, z); Be.quad(q(a, r, z0), q(b, r, z0), q(b, r1, z1), q(a, r1, z1), [k / n, z0 / T3, (k + 1) / n, z0 / T3, (k + 1) / n, z1 / T3, k / n, z1 / T3], col); } };
  /* letrero suelto; con s0 y s1 estira el fondo liso */
  const rotulo = (F, k, c, w, z, e, h) => calca(F, 't_' + k, c - w / 2, c + w / 2, z, z + (h || .8 * w / A.m['t_' + k][0]), e);
  const faja = (F, k, s0, s1, z, h, e) => { caja(Be, F, s0, s1, 0, e, z, z + h, K.gris); calca(F, 't_' + k, s0, s1, z, z + h, e + .02); };
  /* planta baja: locales con vitrina y letrero; ts: letreros que se reparten a lo largo */
  const locales = (F, E, s0, s1, ts, o) => { const m = Math.max(ts.length, Math.round((s1 - s0) / 5)), w = (s1 - s0) / m, hv = Math.min(2.9, E.zl - E.zp - 1.15);
    for (let j = 0; j < m; j++) { const a = s0 + j * w + .25, b = s0 + (j + 1) * w - .25, q = F.p((a + b) / 2, .4, 0), z = suelo(q[0], q[1]); calca(F, R() < .1 ? 'cm' : 'l' + ((R() * 6) | 0), a, b, z - .05, Math.min(z + hv, E.zl - .95), .06); caja(Be, F, a - .4, a - .1, 0, .12, z - .4, E.zl - .3, (o && o.col) || K.hueso); }
    ts.forEach((t, j) => { if (!t) return; const wt = Math.min((s1 - s0) / ts.length - .4, A.m['t_' + t][0]), c = s0 + (s1 - s0) * (j + .5) / ts.length; calca(F, 't_' + t, c - wt / 2, c + wt / 2, E.zl - .98, E.zl - .98 + .8 * wt / A.m['t_' + t][0], .16); });
    if (!o || o.alero !== 0) caja(Be, F, s0, s1, 0, (o && o.alero) || .7, E.zl - .15, E.zl + .02, (o && o.colA) || K.hueso); };

  /* un volumen: muros lisos, cubierta con antepecho y las fachadas que se le pidan. o: { col, B, hb alto de la planta baja, h alto de piso buscado, pp antepecho, z0 arranque (sobre otro cuerpo) } */
  function cuerpo(id, o, fach) {
    const e = L[id], P = o.P || e.P, z = o.z || e.z, FF = P.map((p, k) => cara(p, P[(k + 1) % P.length])), Z = FF.map(hondo); let lo = 1e9, hi = -1e9; const fr = o.fr === undefined ? 0 : o.fr; for (const q of Z) lo = Math.min(lo, q[0]); hi = Z[fr][1];
    const pp = o.pp === undefined ? .9 : o.pp, zp = o.z0 || hi, zl = o.z0 ? o.z0 + .3 : hi + (o.hb || 4.2), zr = z - pp, n = Math.max(0, Math.round((zr - zl) / (o.h || 3.1))), E = { zp, zl, n, h: n ? (zr - zl) / n : 0, zc: zr, zt: z }, B = o.B || Be;
    const zb = o.z0 ? o.z0 - .1 : lo - .8;
    FF.forEach((F, k) => { const hu = o.hueco && o.hueco[k], cl = (o.cols && o.cols[k]) || o.col; pared(B, F, 0, F.L, hu ? zl - .3 : zb, z, cl, 0);
      /* bajos retirados: la pared se mete y el piso de arriba vuela sobre ellos */
      if (hu) { const [d, a, b2] = hu, u = [0, 0, 4, 0, 4, 1, 0, 1]; pared(B, F, a, F.L - b2, zb, zl - .3, K.gri2, -d); B.quad(F.p(0, -d, zl - .3), F.p(F.L, -d, zl - .3), F.p(F.L, 0, zl - .3), F.p(0, 0, zl - .3), u, o.colR || o.col); } }); if (o.plana !== false) tapa(P, zr, o.colT || K.cub);
    if (pp > .3) for (const F of FF) { caja(B, F, 0, F.L, -.18, .05, z - .12, z, o.colR || o.col); }
    /* andén de concreto al pie de cada fachada, tendido sobre el relieve */
    if (!o.z0) FF.forEach((F, k) => { const hu = o.hueco && o.hueco[k], e0 = hu ? -hu[0] : -.1, m = Math.max(1, Math.ceil(F.L / 4)), q = (s, e) => { const p = F.p(s, e, 0); p[2] = suelo(p[0], p[1]) + .06; return p; }; for (let j = 0; j < m; j++) for (const [a, b] of hu ? [[e0, 0], [0, 2.3]] : [[e0, 2.3]]) { const u = j * F.L / m, v = (j + 1) * F.L / m; Bt.quad(q(u, b), q(v, b), q(v, a), q(u, a), [u / 3, b / 3, v / 3, b / 3, v / 3, a / 3, u / 3, a / 3], K.gris); } });
    if (fach) fach(FF, E, P); PBOL.edificios++; return { F: FF, E, P };
  }
  /* cuarto de máquinas, tanques y aparatos de cubierta */
  const azotea = (P, z, o) => { const Q = encoge(P, .35, .68, .4, .68); bloque(Q, z, z + (o && o.h || 2.8), (o && o.col) || K.hueso, K.cub2); for (let k = 0; k < ((o && o.n) || 3); k++) { const q = encoge(P, .12 + R() * .7, 1, .12 + R() * .7, 1)[0]; if (dentro(q[0], q[1], Q)) continue; if (R() < .5) cyl(O.parts, q, z, .75, .75, 1.5, O.M.oscuro, 10, true); else { const w = .9; bloque([[q[0] - w, q[1] - w], [q[0] + w, q[1] - w], [q[0] + w, q[1] + w], [q[0] - w, q[1] + w]], z, z + 1.1, K.gris, K.gri2); } } };

  /* ═════════ costado norte: carrera 7.ª (el frente es el lado 0, hacia el sur) ═════════ */
  /* Banco de Caldas: dos cuerpos de antepechos claros y, entre ellos, un paño de vidrio que refleja el cielo; a la izquierda del paño, una rendija con su riostra roja en zigzag; faja azul y gradas en los bajos */
  { const c = cuerpo('caldas', { col: K.gris, hb: 7, h: 3.16, colR: K.blanco }, (F, E) => { const S = F[0], l = S.L, a = l * .3, b = l * .68, W3 = F[3];
      franjas(S, E, 0, a - 1.5, { col: K.blanco, sal: .9, an: 1.55 }); franjas(S, E, b, l, { col: K.blanco, sal: .7, an: 1.55 }); cortina(S, E, a, b, { k: 'k', n: 4, li: 3, e: .45 }); caja(Be, S, a - .1, a, 0, .5, E.zl - .3, E.zt, K.gris); caja(Be, S, b - .02, b + .1, 0, .5, E.zl - .3, E.zt, K.gris);
      for (let k = 0; k < E.n; k++) { const z = E.zl + k * E.h, s = a - 1.4, t = a - .2, i = k & 1; Be.quad(S.p(i ? s : t, .3, z), S.p(i ? s + .22 : t + .22, .3, z), S.p(i ? t + .22 : s + .22, .3, z + E.h), S.p(i ? t : s, .3, z + E.h), [0, 0, .1, 0, .1, 1, 0, 1], C('#9c3a2c')); }
      faja(S, 'marino', a, l, E.zl - 2.3, 1.1, 1.3); rotulo(S, 'bbva', a + 2.6, 2.6, E.zl - 2.15, 1.36); rotulo(S, 'bbva', l - 4.4, 2.6, E.zl - 2.15, 1.36); caja(Be, S, a, l, 0, .8, E.zl - 1.1, E.zl - .2, K.blanco);
      calca(S, 'gra', a + 2, b + .6, E.zp, E.zl - 2.5, .07); calca(S, 'r1', b + 1.6, l - 1, E.zp + 2, E.zl - 2.8, .07); caja(Be, S, b + .9, l, 0, .35, E.zp - .6, E.zp + 1.1, C('#b58a4c')); caja(Be, S, 0, a - 1.5, 0, .35, E.zp - .6, E.zp + .9, C('#b58a4c')); for (let j = 0; j < 2; j++) calca(S, 'g' + j, .3 + j * 2.2, 2.4 + j * 2.2, E.zp + 1, E.zl - .6, .06);
      franjas(W3, E, .3, W3.L - .3, { col: K.blanco, sal: .5, an: 1.55 }); for (let j = 0; j < 6; j++) calca(W3, 'g' + (j & 3), .5 + j * (W3.L - 1) / 6, .5 + (j + .94) * (W3.L - 1) / 6, E.zp + .9, E.zl - 1, .06); }); azotea(c.P, c.E.zc, { h: 4, col: K.arena, n: 5 }); }
  /* Banco Popular: torre parda de antepechos gruesos entre dos machones; un cuerpo bajo ocre la separa del vecino y una costilla ocre calada la remata al oriente */
  { const P = L.pardo.P, cA = encoge(P, 0, .2, .03, 1), cT = encoge(P, .2, 1, 0, 1);
    cuerpo('pardo', { P: cA, z: 1427.6, col: K.ocre, hb: 8, h: 9, fr: 0, pp: .4 }, (F, E) => { const S = F[0]; calca(S, 'gra', .7, S.L - .5, E.zp - .2, E.zp + 2.7, .06); caja(Be, S, 0, .9, 0, .5, E.zp - .5, E.zt + 1.4, K.ocre); calca(S, 'v0', 1.2, S.L - .5, E.zp + 5, E.zp + 7.4, .06); });
    const c = cuerpo('pardo', { P: cT, col: K.marron, hb: 7.4, h: 3.22, colT: K.lam }, (F, E) => { const S = F[0], l = S.L, r = l - 1.7;
      franjas(S, E, .8, r - .7, { col: K.marron, sal: .75, an: 1.7 }); for (const [p, q] of [[0, .8], [r - .7, r]]) caja(Be, S, p, q, 0, 1.15, E.zp - .6, E.zt, K.marron); caja(Be, S, r, l, 0, .3, E.zp - .6, E.zt, K.ocre); const n = Math.round((E.zt - E.zl) / 1.07); for (let k = 0; k < n; k++) { const z = E.zl - 1 + k * 1.07; calca(S, 'gra', r + .25, l - .4, z, z + .62, .33); caja(Be, S, r + .1, l - .2, .3, .7, z - .28, z - .04, K.ocre); }
      calca(S, 'r3', .8, r / 2, E.zl - 2, E.zl - .3, .1); calca(S, 'r2', r / 2, r - .7, E.zl - 2, E.zl - .3, .1); faja(S, 'popular', 1, r - .8, E.zl - 3.5, 1.15, .8); calca(S, 'gra', .9, r - .8, E.zp - .1, E.zl - 3.6, .08);
      franjas(F[3], E, .5, F[3].L - .5, { col: K.marron, sal: .3, an: 1.6 }); sueltas(F[1], E, 1.5, F[1].L - 1.5, { paso: 4, w: 1.3 }); }); azotea(c.P, c.E.zc, { h: 3, col: K.pard2 }); }
  /* Torre Bolívar: lámina de vidrio claro con un canto blanco; en los bajos, muro blanco con dos arcos y una visera curva */
  { const c = cuerpo('torre', { col: K.lam, hb: 7.6, h: 3.2, colR: K.blanco, cols: { 1: K.gris } }, (F, E) => { const S = F[0], l = S.L; cortina(S, E, .9, l - .9, { k: 'h', n: 4, li: 3, e: .3 }); for (const [p, q] of [[0, .9], [l - .9, l]]) caja(Be, S, p, q, 0, .6, E.zp - .6, E.zt + .4, K.blanco);
      for (let j = 0; j < 3; j++) for (let k = 0; k < E.n; k++) calca(S, 'g' + ((j + k) % 4), l * .16 + j * 1.1, l * .16 + (j + 1) * 1.1, E.zl + k * E.h, E.zl + (k + 1) * E.h, .33);
      for (let j = 0; j < 2; j++) calca(S, 'g' + j, 1 + j * 2.5, 3.4 + j * 2.5, E.zp + 2.6, E.zl - .8, .08); for (const s of [6.6, 11]) calca(S, 'ap', s, s + 3.4, E.zp + 1.6, E.zp + 6.1, .08); rotulo(S, 'torre', l - 3.6, 4.4, E.zp + 4.2, .1); calca(S, 'gra', l - 6, l - 1.2, E.zp - .1, E.zp + 3, .07);
      faja(S, 'azul', 5.2, 14, E.zp + 2, .85, .35); rotulo(S, 'social', 11, 5, E.zp + 2.02, .4, .8); faja(S, 'charria', 1, 5, E.zp + 2, .85, .35); for (let j = 0; j < 4; j++) calca(S, 'l' + j, 1.2 + j * 2.4, 3.4 + j * 2.4, E.zp - .05, E.zp + 1.9, .07);
      const N = 12, vz = s => 1.1 + 1.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, (s - 2.5) / (l - 7)))); for (let j = 0; j < N; j++) { const p = 2.5 + (l - 7) * j / N, q = 2.5 + (l - 7) * (j + 1) / N, z0 = E.zl - .75, z1 = E.zl + .35, u = [0, 0, .5, 0, .5, .4, 0, .4]; Be.quad(S.p(p, vz(p), z0), S.p(q, vz(q), z0), S.p(q, vz(q), z1), S.p(p, vz(p), z1), u, K.blanco); for (const z of [z0, z1]) Be.quad(S.p(p, 0, z), S.p(q, 0, z), S.p(q, vz(q), z), S.p(p, vz(p), z), u, K.blanco); }
      cortina(F[3], E, 1, F[3].L - 1, { k: 'h', n: 4, li: 3 }); }); azotea(c.P, c.E.zc, { n: 6 }); }
  /* Hotel Soratama: piedra crema con ventanas alternadas y, sobre los bajos oscuros, el comedor acristalado entre dos fajas magenta; el último cuerpo, retirado, es la terraza cubierta */
  { const c = cuerpo('soratama', { col: C('#cfcdc6'), hb: 7.8, h: 3, pp: 1 }, (F, E) => { const S = F[0], l = S.L; /* tablero de paneles de piedra amarilla salientes y ventanas, al tresbolillo */
      { const m = 8, w = (l - .4) / m; for (let k = 0; k < E.n; k++) for (let j = 0; j < m; j++) { const z = E.zl + k * E.h, a = .2 + j * w; if ((j + k) & 1) { calca(S, azar('v', 5, 2, .35), a + .25, a + w - .25, z + .9, z + 2.5, .05); caja(Be, S, a + .15, a + w - .15, 0, .2, z + .75, z + .9, K.gris); } else caja(Be, S, a + .1, a + w - .1, 0, .38, z + .35, z + E.h - .3, (j + k) % 4 ? K.traver : C('#d9c79c')); } } caja(Be, S, 0, l, 0, .08, E.zp - .6, E.zl - .1, K.negro);
      const z1 = E.zp + 4.2, z2 = E.zl - .55; caja(Be, S, .1, l, 0, 1.3, z1 - .5, z1, C('#7d6c60')); caja(Be, S, .1, l, 0, 1.3, z2, z2 + .5, C('#7d6c60')); caja(Be, S, .1, .5, 0, 1.3, z1, z2, C('#7d6c60')); for (let j = 0; j < 7; j++) calca(S, 'g' + (4 + (j & 1)), .5 + j * (l - .5) / 7, .5 + (j + 1) * (l - .5) / 7, z1, z2, 1.05);
      for (let j = 0; j <= 5; j++) caja(Be, S, Math.max(0, j * l / 5 - .4), Math.min(l, j * l / 5 + .4), 0, .7, E.zp - .6, z1 - .5, C('#8d8073')); for (let j = 1; j < 5; j++) calca(S, 'l' + (j % 6), j * l / 5 + .5, (j + 1) * l / 5 - .5, E.zp - .05, E.zp + 2.7, .12); caja(Be, S, l * .22, l * .38, 0, 2.2, E.zp + 2.75, E.zp + 3.7, C('#a89878')); rotulo(S, 'soratama', l * .3, l * .15, E.zp + 2.9, 2.23, .65); calca(S, 'l0', .6, l / 5 - .5, E.zp - .05, E.zp + 2.6, .12); for (const [p, q] of [[l * .42, l * .58], [l * .62, l * .78]]) for (let h = E.zp + .2; h < E.zp + 3.5; h += .28) caja(Be, S, p, q, .1, .3, h, h + .15, C('#8a5f38'));
      sueltas(F[1], E, 1, F[1].L - 1, { paso: 3.2, w: 1.4 }); locales(F[1], E, .5, F[1].L - .5, [null, null, null, null], { alero: 0 }); });
    const Q = encoge(c.P, .04, .96, .2, .62); bloque(Q, c.E.zc, c.E.zc + 4.2, K.blanco, K.lam); const F = cara(Q[0], Q[1]); for (let j = 0; j < 7; j++) calca(F, 'g' + ((R() * 6) | 0), .4 + j * (F.L - .8) / 7, .4 + (j + .96) * (F.L - .8) / 7, c.E.zc + .9, c.E.zc + 3.7, .05); }

  /* ═════════ esquina nororiental: Centro Financiero, vidrio oscuro en retícula clara y una faja verde sobre los bajos ═════════ */
  { const c = cuerpo('finan', { col: K.gris, hb: 6.6, h: 3.25 }, (F, E) => { for (const k of [0, 3]) { const f = F[k]; cortina(f, E, .3, f.L - .3, {}); aletas(f, E, .3, f.L - .3, 3, K.gris, .22); for (let q = 0; q <= E.n; q += 2) caja(Be, f, 0, f.L, 0, .3, E.zl + q * E.h - .2, E.zl + q * E.h + .25, K.hueso); }
      faja(F[3], 'verde', .2, F[3].L - .2, E.zl - 2, 1.2, .5); rotulo(F[3], 'porvenir', F[3].L - 5, 4, E.zl - 1.85, .56); calca(F[3], 'gra', 1, F[3].L * .4, E.zp - .1, E.zl - 2.1, .07); for (let j = 0; j < 3; j++) calca(F[3], 'l' + j, F[3].L * .42 + j * 4.5, F[3].L * .42 + 4.2 + j * 4.5, E.zp, E.zp + 2.8, .07); rotulo(F[3], 'bbva', F[3].L - 4, 3, E.zp + 2.9, .12);
      faja(F[0], 'verde', .2, F[0].L * .34, E.zl - 2, 1.2, .5); locales(F[0], E, .3, F[0].L * .34, [null, null], { alero: 0 }); }); azotea(c.P, c.E.zc);
    cuerpo('finanb', { col: K.hueso, hb: 4.6, h: 3.3 }, (F, E) => { franjas(F[0], E, .2, F[0].L - .2, { col: K.crema, sal: .3 }); locales(F[0], E, .3, F[0].L - .3, [null, null, null]); }); }

  /* ═════════ costado oriental: calle 19 (el frente es el último lado, hacia el occidente) ═════════ */
  /* Alcaldía: siete niveles de balcones corridos con baranda blanca sobre una planta baja a doble altura, retirada tras columnas redondas; detrás, el cuerpo alto y los de la carrera 7.ª */
  { const ant = (F, E, a, b) => franjas(F, E, a, b, { col: K.crema, sal: .35, an: 1.45 }), bal = (F, E, a, b) => balcones(F, E, a, b, { col: K.crema, sal: 1.15, sal0: 2, an: .38, bar: 'bw' });
    const bajos = (F, E, a, b) => { const m = Math.max(1, Math.round((b - a) / 4)), w = (b - a) / m; for (let j = 0; j < m; j++) { calca(F, 'z' + (j & 1), a + j * w + .15, a + (j + 1) * w - .15, E.zp - .05, E.zl - .7, -2.94); } for (let j = 0; j <= m; j++) { const s = Math.min(b - .5, Math.max(a + .5, a + j * w)); pilar(F, s, -.35, E.zp - .6, E.zl - .2, .42, K.gris); } };
    cuerpo('alc1', { col: K.crem2, colR: K.crema, hb: 6.4, h: 3.1, fr: 3, hueco: { 3: [3, 0, 0] } }, (F, E) => { ant(F[0], E, 0, F[0].L); bal(F[3], E, 0, F[3].L); bajos(F[3], E, 0, F[3].L); calca(F[3], 't_azul', 6.3, 9.4, E.zp + 1, E.zp + 3.6, -2.9); rotulo(F[3], 'alcaldia', F[3].L - 4.6, 6.4, E.zl - .18, 2.04, .5); });
    const c = cuerpo('alc2', { col: K.crem2, hb: 5, h: 3.3, fr: 0 }, (F, E) => { ant(F[0], E, 0, F[0].L); ant(F[2], E, 0, F[2].L); for (const k of [0, 2]) locales(F[k], E, .4, F[k].L - .4, [null, null]); aletas(F[2], E, 0, F[2].L, 3, K.crema, .5);
      const U = Object.assign({}, E, { zl: E.zl + 6 * E.h, n: E.n - 6 }); ant(F[4], U, 0, F[4].L); sueltas(F[5], U, .6, F[5].L - .6, { paso: 3 }); const N = Object.assign({}, E, { zl: E.zl + 3 * E.h, n: E.n - 3 }); ant(F[4], N, 0, F[4].L); }); azotea(c.P, c.E.zc, { h: 4.5, col: K.lam, n: 6 });
    cuerpo('alc3', { col: K.crem2, hb: 5, h: 3.3 }, (F, E) => { ant(F[0], E, 0, F[0].L); ant(F[1], E, 0, F[1].L); const N = Object.assign({}, E, { zl: E.zl + 2 * E.h, n: E.n - 2 }); ant(F[2], N, 0, F[2].L); });
    const z = cuerpo('alc4', { col: K.crem2, colR: K.crema, hb: 6.6, h: 3.1, fr: 5, colT: K.verde, hueco: { 5: [3, 3, 0], 4: [3, 0, 3] } }, (F, E) => { ant(F[3], E, .1, F[3].L - .1); bal(F[4], E, 0, F[4].L); bal(F[5], E, 0, F[5].L); bajos(F[5], E, 3, F[5].L); bajos(F[4], E, 0, F[4].L - 3); pilar(F[5], .6, -.35, E.zp - .6, E.zl - .2, .42, K.gris); });
    /* tres astas en la esquina de la plaza */
    for (let j = 0; j < 3; j++) { const F = z.F[5], p = F.p(1.6 + j * 2.2, -.9, 0), zz = z.E.zc; cyl(O.parts, p, zz, .06, .04, 7, O.M.poste, 6, true); const F2 = cara([p[0], p[1]], [p[0] + 1, p[1] + .25]); calca(F2, 'ban', .05, 1.95, zz + 5.5, zz + 6.8, 0); } }
  /* Santiago Londoño: balcones claros volados con baranda oscura y ático de vidrio */
  { const c = cuerpo('londono', { col: K.crema, h: 3, hb: 5.2, fr: 3 }, (F, E) => { const S = F[3], l = S.L; balcones(S, E, 0, l, { col: K.crema, sal: 1.3, an: .35, bar: 'bk' }); for (const f of [.02, .5, .97]) caja(Be, S, l * f, l * f + .4, 0, .5, E.zp - .6, E.zl - .2, K.negro);
      calca(S, 'z0', .5, l * .3, E.zp, E.zl - .5, .07); calca(S, 'l1', l * .3, l * .74, E.zp, E.zp + 2.6, .07); faja(S, 'marino', l * .28, l * .76, E.zp + 2.6, .85, .5); rotulo(S, 'vo5', l * .64, 2.9, E.zp + 2.65, .54, .75); calca(S, 'r0', l * .3, l * .52, E.zp + 3.5, E.zl - .3, .07); calca(S, 'r1', l * .52, l * .74, E.zp + 3.5, E.zl - .3, .07); caja(Be, S, l * .78, l, 0, .12, E.zp - .6, E.zl - .3, K.marmol); sueltas(F[2], E, 1, F[2].L - 1, { paso: 3.4 }); sueltas(F[0], E, 1, F[0].L - 1, { paso: 5 }); });
    const Q = encoge(c.P, .12, .8, .12, .88); bloque(Q, c.E.zc, c.E.zc + 2.9, K.crema, K.cub); const f = cara(Q[3], Q[0]); for (let j = 0; j < 3; j++) calca(f, 'g' + j, .2 + j * (f.L - .4) / 3, .2 + (j + .96) * (f.L - .4) / 3, c.E.zc + .4, c.E.zc + 2.6, .05); }
  /* San Simón: fachada blanca en tres calles con pilastras grises, terraza corrida con baranda de tubo y el cubo rojo del letrero */
  { const c = cuerpo('sansimon', { col: K.blanco, h: 3.05, hb: 4.6, fr: 3 }, (F, E) => { const S = F[3], l = S.L, x = [.2, l * .27, l * .72, l - .2]; for (let q = 0; q < 3; q++) for (let k = 0; k < E.n; k++) { const z = E.zl + k * E.h; calca(S, k === 0 && q !== 1 ? 'p' + (k & 1) : azar('r', 5, 2, .4), x[q] + .45, x[q + 1] - .45, z + (k ? 1 : .15), z + 2.55, .05); caja(Be, S, x[q] + .3, x[q + 1] - .3, 0, .18, z + (k ? .85 : 0), z + (k ? 1 : .1), K.gris); }
      for (const s of [x[1], x[2]]) caja(Be, S, s - .28, s + .28, 0, .4, E.zl, E.zt - .6, C('#c9cdcf')); caja(Be, S, 0, l, 0, 1.5, E.zl - .55, E.zl - .1, K.blanco); for (let j = 0; j < 3; j++) calca(S, 'bg', j * l / 3, (j + 1) * l / 3, E.zl - .1, E.zl + .9, 1.45);
      for (const [p, q, k] of [[.7, 2, 'l3'], [2.7, 4.1, 'l0'], [4.9, 7, 'l4'], [7.5, 9, 'l2']]) calca(S, k, p, q, E.zp - .05, E.zp + 3.1, .06); caja(Be, S, 2.6, 4.2, 1.4, 2.5, E.zl - 1.05, E.zl + .55, K.rojoB); rotulo(S, 'sansimon', 3.4, 1.55, E.zl - .7, 2.53); }); azotea(c.P, c.E.zc); }
  /* Lotería del Risaralda: bandejas blancas muy voladas; el letrero ocupa el antepecho de la primera */
  { const c = cuerpo('loteria', { col: K.gri2, h: 3.05, hb: 7.6, fr: 3, colR: K.blanco }, (F, E) => { const S = F[3], l = S.L; balcones(S, E, 0, l, { col: C('#cdced0'), sal: 1.9, an: .95 }); caja(Be, S, 0, .35, 0, 1.5, E.zp - .6, E.zt, C('#cdced0')); caja(Be, S, l - .35, l, 0, 1.5, E.zp - .6, E.zt, C('#cdced0')); for (const c of [1.5, l - 1.5]) calca(S, 'pen', c - .75, c + .75, E.zp + 3.4, E.zp + 6.8, 1.1); rotulo(S, 'loteria', l / 2, l - .8, E.zl - .2, 1.93, 1.1);
      calca(S, 'r3', .4, l / 2, E.zl - 2, E.zl - .3, .06); calca(S, 'r1', l / 2, l - .4, E.zl - 2, E.zl - .3, .06); caja(Be, S, .35, l - .35, 0, 1, E.zl - 2.5, E.zl - 2, K.gris); calca(S, 'r1', .5, l - .5, E.zp + 3.2, E.zl - 2.6, .06); caja(Be, S, .35, l - .35, 0, .6, E.zp + 2.5, E.zp + 3.2, K.blanco); rotulo(S, 'azul', l * .4, 1, E.zp + 2.5, .63, .7); calca(S, 'l0', .5, l * .5, E.zp, E.zp + 2.5, .06); calca(S, 'l1', l * .53, l - .5, E.zp, E.zp + 2.5, .06); sueltas(F[2], E, 1, F[2].L - 1, { paso: 4 }); }); azotea(c.P, c.E.zc); }
  /* Braulio Londoño (Jorge Arango Uribe, 1940; construido en 1948-1953): seis pisos de piedra dorada en retícula saliente, bajos de mármol verde y esquina en ochava */
  { const c = cuerpo('braulio', { col: K.traver, B: Bs, h: 3.05, hb: 4.6, fr: 3, pp: .7 }, (F, E) => { const zr = E.zl + E.n * E.h;
      for (const k of [3, 4, 0]) { const f = F[k], m = Math.max(1, Math.round((f.L - .6) / 4.1)), w = (f.L - .6) / m; caja(Be, f, 0, f.L, 0, .06, E.zp - 1.2, E.zl - .45, K.marmol); caja(Bs, f, 0, f.L, 0, .95, E.zl - .45, E.zl - .1, K.trav2); caja(Bs, f, 0, f.L, 0, .5, zr - .1, zr + .25, K.trav2);
        for (let j = 0; j <= m; j++) { const s = .3 + j * w; caja(Bs, f, s - .2, s + .2, 0, .5, E.zl - .1, zr, K.trav2); } for (let q = 0; q < E.n; q++) { const z = E.zl + q * E.h; for (const h of [z + .95, z + 2.75]) caja(Bs, f, .3, f.L - .3, 0, .38, h, h + .16, K.trav2);
          for (let j = 0; j < m; j++) { const s = .5 + j * w, a = w - .4, x = [0, a * .24, a * .76, a]; for (let i = 0; i < 3; i++) calca(f, azar('b', 4, 2, .35), s + x[i] + .06, s + x[i + 1] - .06, z + 1.1, z + 2.76, .05); for (const i of [1, 2]) caja(Bs, f, s + x[i] - .07, s + x[i] + .07, 0, .25, z - .1, z + 2.76, K.traver); } } }
      const S = F[3], l = S.L, za = E.zp - .05; calca(S, 'l3', .6, 3.6, za, E.zl - 1.1, .1); calca(S, 'cm', 4.2, 7.8, za, za + 2.6, .1); calca(S, 'l4', 8.6, 12.6, za, E.zl - 1.1, .1); calca(S, 'p1', 13.6, 16, za, za + 2.5, .1); calca(S, 'l1', 17, l - .6, za, E.zl - 1.1, .1); rotulo(S, 'frisby', 6, 3.9, za + 2.65, .3, 1.2); rotulo(S, 'braulio', 14.8, 3.6, za + 2.7, .13, .32); calca(F[4], 'l5', .6, F[4].L - .6, za, za + 2.9, .1); locales(F[0], E, .5, F[0].L - .5, [null, null, null], { alero: 0, col: K.marmol }); }); azotea(c.P, c.E.zc, { n: 5 }); }
  { const c = cuerpo('valencia', { col: K.azul, h: 3 }, (F, E) => { sueltas(F[0], E, .5, F[0].L - .5, { paso: 2.8, w: 1.7, reb: K.blanco }); locales(F[0], E, .3, F[0].L - .3, ['negro', null]); }); azotea(c.P, c.E.zc, { h: 2.4, n: 2 }); }


  /* ═════════ costado sur: carrera 8.ª (el frente mira al norte) ═════════ */
  /* torre blanca de la esquina: antepechos corridos por las dos calles y la faja roja del banco */
  { const c = cuerpo('esqso', { col: K.blanco, h: 2.95, hb: 5, fr: 2 }, (F, E) => { for (const k of [1, 2]) { const f = F[k]; franjas(f, E, 0, f.L, { col: K.blanco, sal: .7, an: 1.6 }); caja(Be, f, 0, f.L, 0, .9, E.zl - 1.05, E.zl - .3, K.hueso); caja(Be, f, k === 1 ? f.L * .45 : 0, k === 1 ? f.L : f.L * .7, 0, 1, E.zp + 2.75, E.zp + 3.45, K.rojoB); }
      rotulo(F[2], 'villas', 4, 5.6, E.zp + 2.75, 1.03, .7); rotulo(F[1], 'villas', F[1].L - 6, 5.6, E.zp + 2.75, 1.03, .7); for (let j = 0; j < 4; j++) calca(F[2], 'l' + (j + 1), .5 + j * 5.3, 5.3 + j * 5.3, E.zp - .05, E.zp + 2.7, .07); for (let j = 0; j < 5; j++) calca(F[1], 'l' + j, .6 + j * 5.2, 5.3 + j * 5.2, E.zp - .05, E.zp + 2.7, .07); franjas(F[0], E, 1, F[0].L - 1, { col: K.blanco, sal: .5 }); }); azotea(c.P, c.E.zc, { col: K.ladr, n: 7 }); }
  /* torre de ladrillo: un balcón crema de antepecho macizo por piso */
  { const c = cuerpo('ladrillo', { col: K.ladn, h: 2.85, hb: 4.6, fr: 2, colR: K.lad2 }, (F, E) => { for (const S of [F[2], F[0]]) { const l = S.L; for (let k = 0; k < E.n; k++) { const z = E.zl + k * E.h; caja(Be, S, .7, l - .9, 0, 1.25, z - .15, z + .95, K.crema); for (const [a, b] of [[.9, l * .46], [l * .54, l - 1]]) calca(S, azar('p', 3, 2, .4), a, b, z + .1, z + 2.35, .05); } }
      const N = F[2]; caja(Be, N, 0, N.L, 0, .3, E.zl - 1.9, E.zl - .55, C('#55585c')); caja(Be, N, 0, N.L, 0, .9, E.zl - .55, E.zl - .3, K.lad2); calca(N, 'l2', .5, N.L * .48, E.zp - .05, E.zl - 1.95, .07); calca(N, 'cm', N.L * .5, N.L - .3, E.zp - .05, E.zl - 1.95, .07);
      sueltas(F[3], E, 1.5, F[3].L - 1.5, { paso: 4.2, w: 1.2 }); sueltas(F[1], E, 1.5, F[1].L - 1.5, { paso: 4.2, w: 1.2 }); }); azotea(c.P, c.E.zc, { col: K.blanco }); }
  /* casa republicana del Bancolombia: portal de tres arcos, abanico de vidrio encima y cornisa */
  { const c = cuerpo('bajo1', { col: K.blanco, h: 12, hb: 4.6, fr: 2, pp: .8 }, (F, E) => { const S = F[2], l = S.L, m = l * .6, z = E.zp; caja(Be, S, 0, l, 0, .16, z - .8, z + 1.5, K.hueso); caja(Be, S, 0, l, 0, .3, z + 4.75, z + 5, K.blanco); caja(Be, S, 0, l, 0, .5, z + 9, z + 9.3, K.blanco); caja(Be, S, 0, l, 0, .3, z + 8.3, z + 8.5, K.blanco);
      calca(S, 'ap', m - 2.4, m + 2.4, z - .05, z + 4.4, .19); caja(Be, S, m - 2, m + 2, 0, .3, z - .3, z + 2.5, K.hueso); calca(S, 'l0', m - 1.7, m + 1.7, z - .05, z + 2.2, .33); rotulo(S, 'bancol', m, 3.9, z + 2.35, .34, .85); for (const s of [m - 3.6, m + 3.6]) { calca(S, 'ap', s - .85, s + .85, z - .05, z + 3.8, .19); caja(Be, S, s - 1.1, s - .85, 0, .35, z - .8, z + 3.2, K.hueso); caja(Be, S, s + .85, s + 1.1, 0, .35, z - .8, z + 3.2, K.hueso); }
      calca(S, 'ab', m - 2.5, m + 2.5, z + 5.6, z + 8, .06); for (const s of [m - 3.7, m + 3.7]) calca(S, 'av', s - .65, s + .65, z + 5.6, z + 7.3, .06); /* torreón de tres niveles con alero */
      { const T = [S.p(.02, .35, 0), S.p(3.5, .35, 0), S.p(3.5, -3.6, 0), S.p(.02, -3.6, 0)].map(p => [p[0], p[1]]).reverse(), zt = z + 12.4; if ((T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[1][1] - T[0][1]) * (T[2][0] - T[0][0]) < 0) T.reverse(); bloque(T, z - .8, zt, K.blanco, K.cub); caja(Be, S, -.35, 3.85, -3.9, .95, zt, zt + .22, K.teja); caja(Be, S, -.1, 3.6, .3, .6, zt - .35, zt, K.hueso);
        calca(S, 'av', .95, 2.55, z + 9.2, z + 11.6, .42); calca(S, 'b0', 1.2, 2.3, z + 5.9, z + 8, .42); caja(Be, S, .95, 2.55, .35, .95, z + 5.4, z + 5.8, K.blanco); caja(Be, S, .9, 2.6, .35, .55, z + 8.05, z + 8.25, K.hueso); calca(S, 'dm', 1.05, 2.45, z - .05, z + 3.1, .42); }
      for (let q = 3.7; q < l - .2; q += .42) caja(Be, S, q, q + .18, -.15, .1, z + 9.6, E.zt + .35, K.blanco); caja(Be, S, 3.5, l, -.2, .15, E.zt + .35, E.zt + .55, K.blanco); }); azotea(c.P, c.E.zc, { h: 2.2, n: 3 }); }
  /* centro comercial del frontón: cinco calles entre columnas crema, terrazas abiertas en el segundo piso, ático y frontón al centro; detrás, la nave de cubierta oscura */
  { cuerpo('cine', { col: K.traver, h: 3.4, fr: 2, colT: K.lam, pp: .5, colR: K.dorico }, (F, E, P) => { const zp = E.zp, z2 = zp + 4, z3 = zp + 7.4, ze = E.zt, CO = [];
      for (const k of [2, 3]) { const f = F[k], l = f.L; caja(Be, f, 0, l, 0, .5, z2 - .55, z2 + .35, K.traver); caja(Be, f, 0, l, 0, .7, z3, z3 + .35, K.traver); caja(Be, f, 0, l, 0, .85, z3 + .35, z3 + .5, K.trav2); caja(Be, f, 0, l, 0, .6, ze - .3, ze + .1, K.trav2); for (let s = .2; s < l - .2; s += .5) caja(Be, f, s, s + .22, 0, .78, z3 + .18, z3 + .35, K.trav2);
        const m = 3, w = l / m; for (let j = 0; j < m; j++) { const a = j * w + .4, b = (j + 1) * w - .4; calca(f, 'g' + ((j + k) % 6), a, b, z2 + .35, z3, .05); calca(f, 'bg', a, b, z2 + .35, z2 + 1.15, .45); for (let i = 0; i < 4; i++) calca(f, 'v' + (i & 3), a + .2 + i * (b - a) / 4, a + .9 + i * (b - a) / 4, z3 + .8, z3 + 1.35, .05); }
        for (let j = 0; j <= m; j++) { const s = Math.min(l - .45, Math.max(.45, j * w)); if ((k === 3 && !j) || (k === 2 && j === m)) continue; const z0 = suelo(...f.p(s, .6, 0).slice(0, 2)); pilar(f, s, .55, z0 - .4, z3 - .3, .46, K.trav2, .38); caja(Be, f, s - .55, s + .55, 0, 1.05, z3 - .3, z3, K.trav2); caja(Be, f, s - .6, s + .6, 0, 1.15, z0 - .5, z0 + .35, K.trav2); } }
      const loc = (f, a, b, v, t, ph) => { const p = f.p((a + b) / 2, .5, 0), z = suelo(p[0], p[1]) - .05; calca(f, v, a, b, z, z + 2.6, .06); if (t) { faja(f, ph || t, a, b, z + 2.6, .85, .25); if (ph) rotulo(f, t, (a + b) / 2, Math.min(b - a - .4, A.m['t_' + t][0]), z + 2.65, .3, .7); } }, w2 = F[2].L / 3, w3 = F[3].L / 3;
      loc(F[2], .6, w2 - .6, 'l1', 'cruz'); loc(F[2], w2 + .6, 2 * w2 - .6, 'l3', 'cdm', 'negro'); loc(F[2], 2 * w2 + .6, 3 * w2 + .05, 'g4'); loc(F[3], -.05, w3 - .6, 'g5'); loc(F[3], w3 + .6, 2 * w3 - .6, 'l0', 'claro', 'rojo'); loc(F[3], 2 * w3 + .6, 3 * w3 - .6, 'l2', 'mobile', 'negro');
      const G = cara(F[2].p(F[2].L - w2 - .3, 0, 0), F[3].p(w3 + .3, 0, 0)), za = z3 + .5, l = G.L, zt = za + 2.6; Be.tri(G.p(0, .8, za), G.p(l, .8, za), G.p(l / 2, .8, zt), [0, 0, 3, 0, 1.5, 1], K.traver); for (const [a, b] of [[0, l / 2], [l / 2, l]]) { const A0 = a < b && a === 0 ? za : zt, B0 = a === 0 ? zt : za, q = [0, 0, 2, 0, 2, .3, 0, .3]; Be.quad(G.p(a, 1.05, A0 - .1), G.p(b, 1.05, B0 - .1), G.p(b, 1.05, B0 + .3), G.p(a, 1.05, A0 + .3), q, K.trav2); Be.quad(G.p(a, 1.05, A0 + .3), G.p(b, 1.05, B0 + .3), G.p(b, -1.4, B0 + .3), G.p(a, -1.4, A0 + .3), q, K.trav2); } caja(Be, G, -.2, l + .2, .2, 1.1, za - .15, za + .15, K.trav2); caja(Be, G, -.1, l + .1, 0, .95, z3 - .75, za, K.traver); rotulo(G, 'bplaza', l / 2, 5.6, z3 - .55, .98, .8); for (let k = 0; k < 12; k++) { const a = k * .5236, b = a + .5236, q = t => G.p(l / 2 + Math.cos(t) * .5, .83, za + .95 + Math.sin(t) * .5); Be.tri(G.p(l / 2, .83, za + .95), q(a), q(b), [0, 0, .2, 0, .2, .2], K.trav2); }
      const Q = [[2857.5, 3438], [2875.5, 3436], [2878.4, 3459.5], [2860.3, 3461.6]], z = E.zc, m = [[(Q[0][0] + Q[1][0]) / 2, (Q[0][1] + Q[1][1]) / 2], [(Q[2][0] + Q[3][0]) / 2, (Q[2][1] + Q[3][1]) / 2]], zc = z + 1.2, zr = z + 3.4;
      for (let k = 0; k < 4; k++) { const f = cara(Q[k], Q[(k + 1) % 4]); pared(Be, f, 0, f.L, z, zc, K.blanco, 0); } const at = (p, h) => [p[0], p[1], h], u = [0, 0, 6, 0, 6, 2.4, 0, 2.4]; Bt.quad(at(Q[1], zc), at(Q[2], zc), at(m[1], zr), at(m[0], zr), u, K.oscuro); Bt.quad(at(Q[3], zc), at(Q[0], zc), at(m[0], zr), at(m[1], zr), u, K.oscuro); Be.tri(at(Q[0], zc), at(Q[1], zc), at(m[0], zr), [0, 0, 6, 0, 3, 1], K.blanco); Be.tri(at(Q[2], zc), at(Q[3], zc), at(m[1], zr), [0, 0, 6, 0, 3, 1], K.blanco); }); }

  { const c = cuerpo('bajo2', { col: C('#b9bab8'), h: 3.2, hb: 4.4, fr: 3, pp: .5 }, (F, E) => { const S = F[3], l = S.L; for (let j = 0; j < 3; j++) calca(S, 'h' + j, .6 + j * (l - 1.2) / 3, .6 + (j + 1) * (l - 1.2) / 3, E.zl - .1, E.zt - .5, .05); faja(S, 'azul', .3, l * .5, E.zl - 1.35, 1.15, .2); faja(S, 'rojo', l * .5, l * .8, E.zl - 1.35, 1.15, .2);
      for (const [a, b, k] of [[1.6, 4.2, 'l2'], [5.6, 8.4, 'l4']]) { calca(S, k, a, b, E.zp - .05, E.zp + 2.4, .06); caja(Be, S, a - .1, b + .1, 0, .9, E.zp + 2.3, E.zp + 2.75, C('#2f5a86')); } calca(F[2], 'l1', .3, F[2].L - .3, E.zp - .05, E.zp + 2.4, .06); }); }
  /* torre de la esquina con la calle 19: aletas verticales sobre la esquina y, a su lado, el canto blanco de balcones pequeños */
  { const c = cuerpo('blanca', { col: K.blanco, h: 2.95, hb: 5.2, fr: 3, colT: K.lam, colR: K.blanco }, (F, E) => { const l = F[1].L, N = F[3], n = N.L, M = Object.assign({}, E, { n: Math.min(E.n, 7) }); M.zt = M.zl + M.n * M.h; const V = Object.assign({}, E, { zl: M.zt, n: E.n - M.n });
      cortina(N, M, .1, n * .52, {}); aletas(N, M, .1, n * .52, 1, K.gris, .5); cortina(F[2], M, .1, F[2].L - .1, {}); aletas(F[2], M, .1, F[2].L - .1, 1, K.gris, .5); cortina(F[1], M, l * .72, l - .1, {}); aletas(F[1], M, l * .72, l - .1, 1.2, K.gris, .5);
      franjas(F[1], E, l * .06, l * .7, { col: K.hueso, sal: .3 }); franjas(F[1], V, l * .72, l, { col: K.blanco, sal: .35 }); for (const k of [2, 3]) franjas(F[k], V, .15, (k === 3 ? n * .52 : F[k].L - .15), { col: K.blanco, sal: .35 }); franjas(F[4], E, l * .35, l * .62, { col: K.hueso, sal: .15 });
      for (let k = 1; k < E.n; k++) { const z = E.zl + k * E.h; caja(Be, N, n * .58, n * .88, 0, .9, z - .12, z + .75, K.blanco); calca(N, azar('p', 3, 2, .4), n * .6, n * .86, z + .05, z + 2.2, .05); } caja(Be, N, 0, n * .56, 0, 1.6, E.zl - .4, E.zl - .1, K.gris); calca(N, 'r1', .3, n * .5, E.zp + 3.3, E.zl - .5, .06); faja(N, 'spring', .2, n * .52, E.zp + 2.5, .8, .3); calca(N, 'l1', .3, n * .5, E.zp - .05, E.zp + 2.5, .06); calca(N, 'gra', n * .62, n * .94, E.zp - .05, E.zp + 2.7, .06); caja(Be, N, n * .6, n * .96, 0, .9, E.zp + 3.2, E.zp + 3.9, K.blanco);
      locales(F[1], E, .5, l - .5, [null, null, null, null, null, null]); }); azotea(c.P, c.E.zc, { h: 3.4, col: K.blanco }); }
  { cuerpo('calza', { col: K.blanco, h: 3, fr: 2 }, (F, E) => { for (const k of [2, 3]) { cortina(F[k], E, .4, F[k].L - .4, {}); locales(F[k], E, .2, F[k].L - .2, ['calza']); } }); }


  /* ═════════ costado occidental: calle 20 (el frente mira al oriente) ═════════ */
  /* junto a la Catedral: tres pisos; balcón corrido de hierro con puertaventanas entre machones y, arriba, una galería en sombra */
  { cuerpo('occ1', { col: C('#d2cfc4'), h: 3.1, hb: 4, fr: 1, colT: K.lam, pp: .5 }, (F, E) => { const S = F[1], l = S.L, m = 7, w = (l - .8) / m, z = E.zl, y = z + E.h; caja(Be, S, .1, l - .1, 0, 1, z - .3, z - .04, C('#4a5a50')); caja(Be, S, .1, l - .1, 0, 1.02, z - .1, z + .05, C('#d2cfc4')); caja(Be, S, 0, l, 0, .35, y - .25, y + .9, C('#d2cfc4')); caja(Be, S, 0, l, 0, .5, E.zt - .7, E.zt, C('#d2cfc4'));
      for (let j = 0; j < m; j++) { const a = .4 + j * w; calca(S, azar('p', 3, 2, .4), a + .3, a + w - .1, z + .05, z + 2.6, .05); calca(S, 'bk', a, a + w, z + .05, z + .95, .97); calca(S, azar('r', 5, 2, .3), a + .3, a + w - .1, y + .9, E.zt - .75, .05); caja(Be, S, a - .12, a + .22, 0, .35, z, E.zt - .6, C('#d2cfc4')); }
      const p = E.zp - .05; faja(S, 'copy', .5, 8, p + 2.7, .85, .2); calca(S, 'l1', .7, 2.6, p, p + 2.6, .06); calca(S, 'r1', 3.4, 7.8, p + .9, p + 2.6, .06); calca(S, 'por', 9, 12.4, p, p + 3.7, .06); faja(S, 'marino', 13.4, l - .4, p + 2.8, .8, .2); calca(S, 't_azul', 13.6, 17.6, p + .5, p + 2.7, .06); calca(S, 'r0', 17.8, 19, p + .5, p + 2.7, .06); calca(S, 'l0', 19.4, l - .6, p, p + 2.2, .06); faja(S, 'rojo', 19.2, l - .5, p + 2.2, .5, .12); }); }
  /* casa republicana: dos pisos, cinco puertas con su balconcito (la del medio en arco), pretil con remates y, detrás, el patio y el tejado de barro */
  { cuerpo('casa', { z: 1427.2, col: K.blanco, h: 3.4, hb: 3.7, fr: 1, pp: 0, plana: false }, (F, E, P) => { const S = F[1], l = S.L, z = E.zl, p = E.zp - .05, zt = E.zt; caja(Be, S, 0, l, -.3, .12, zt - .3, zt + .6, K.blanco); caja(Be, S, 0, l, 0, .4, zt - .35, zt - .1, K.hueso); for (const f of [.02, .33, .67, .96]) caja(Be, S, l * f, l * f + .4, -.2, .2, zt + .6, zt + 1.1, K.hueso);
      for (const [f, k] of [[.12, 'dm'], [.29, 'dm'], [.5, 'da'], [.7, 'dm'], [.88, 'dm']]) { const s = l * f; calca(S, k, s - .6, s + .6, z + .1, z + 2.9, .05); caja(Be, S, s - .85, s + .85, 0, .55, z - .06, z + .1, K.hueso); calca(S, 'bk', s - .85, s + .85, z + .1, z + .95, .52); } for (const s of [.25, l / 3, l * 2 / 3, l - .45]) caja(Be, S, s, s + .25, 0, .12, E.zp - .6, zt - .3, K.hueso);
      calca(S, 'l1', .8, 5.6, p, p + 2.5, .06); faja(S, 'apostar', .6, 3.6, p + 2.5, .9, .3); faja(S, 'azul', 3.6, 5.8, p + 2.5, .9, .3); calca(S, 'dm', 7, 8.6, p, p + 2.9, .06); calca(S, 'l4', 10.4, 15, p, p + 2.5, .06); faja(S, 'venecia', 10.2, 15.2, p + 2.6, 1, .25);
      const I = encoge(P, .36, .56, .32, .62), ze = zt, zi = ze + 1.3, OJ = P.map(p => { const c0 = centro(P), d = Math.hypot(p[0] - c0[0], p[1] - c0[1]); return [p[0] - (p[0] - c0[0]) / d * .4, p[1] - (p[1] - c0[1]) / d * .4]; }), M = P.map((p, k) => [(p[0] + I[k][0]) / 2, (p[1] + I[k][1]) / 2]);
      const tj = O.buf(O.T.teja || O.T.roja), q = (a, b, c2, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4, w = Math.hypot(d[0] - a[0], d[1] - a[1]) / 2.4; tj.quad(a, b, c2, d, [0, 0, l, 0, l, w, 0, w]); };
      for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; q([...OJ[k], ze - .15], [...OJ[j], ze - .15], [...M[j], zi], [...M[k], zi]); q([...I[j], ze + .1], [...I[k], ze + .1], [...M[k], zi], [...M[j], zi]); const f = cara(I[j], I[k]); pared(Be, f, 0, f.L, E.zp - .5, ze + .15, K.blanco, 0); } tapa(I, E.zp + .05, K.verde); }); }
  /* cuatro niveles blancos con terrazas en sombra */
  { const c = cuerpo('occ3', { col: K.blanco, h: 2.8, hb: 3.6, fr: 1, colT: K.rosa, pp: .5 }, (F, E) => { const S = F[1]; balcones(S, E, 0, S.L, { col: K.blanco, sal: .8, an: .9 }); for (const s of [0, S.L - .3]) caja(Be, S, s, s + .3, 0, .8, E.zp - .5, E.zt, K.blanco); calca(S, 'l5', .4, S.L / 2 - .2, E.zp - .05, E.zp + 2.4, .06); calca(S, 'l1', S.L / 2, S.L - .4, E.zp - .05, E.zp + 2.4, .06); faja(S, 'naranja', S.L * .4, S.L - .3, E.zp + 2.45, .7, .2); faja(S, 'azul', .3, S.L * .4, E.zp + 2.45, .7, .2); }); azotea(c.P, c.E.zc, { h: 2.2, n: 1 }); }
  { cuerpo('esqocc', { col: K.blanco, h: 3.6, fr: 2, colT: C('#cfd6bf') }, (F, E) => { for (const k of [0, 1, 2]) { franjas(F[k], E, .1, F[k].L - .1, { col: K.blanco, sal: .3 }); locales(F[k], E, .15, F[k].L - .15, k === 0 ? [null, null, null] : [null]); } rotulo(F[2], 'rojo', F[2].L / 2, 3, E.zl - .95, .2, .8); }); }

  /* ═════════ esquina noroccidental: torre de ladrillo de planta quebrada sobre un zócalo con visera de concreto y filete turquesa ═════════ */
  { const z = cuerpo('nob', { col: K.lad2, h: 9, hb: 7, fr: 0, colT: K.lam, pp: .4 }, (F, E) => { const zv = E.zt - 1.75; F.forEach((f, k) => { if (k === 3 || k === 4) return; const v = 1.5; caja(Be, f, -.4, f.L + .4, 0, v, zv, E.zt - .2, C('#a9a695')); caja(Be, f, -.4, f.L + .4, 0, v + .06, E.zt - .32, E.zt - .12, K.turq); });
      for (const k of [0, 2]) { const f = F[k], m = Math.round(f.L / 4.4), w = f.L / m; for (let j = 0; j < m; j++) { const p = f.p((j + .5) * w, .5, 0), zz = suelo(p[0], p[1]) - .05; calca(f, ['l3', 'cm', 'l0', 'l4', 'l5'][(j * 2 + k) % 5], j * w + .5, (j + 1) * w - .5, zz, Math.min(zz + 2.6, zv - .3), .06); } } const S = F[0]; caja(Be, S, 9.2, S.L - .4, 0, .3, zv - 1.1, zv - .1, C('#5a2018')); rotulo(S, 'pollo', S.L - 5.4, 5, zv - 1.1, .33, 1); rotulo(S, 'naranja', 4, 4, zv - 1, .2, .8); rotulo(F[2], 'pollo', 4, 5, zv - 1.1, .2, 1); });
    const c = cuerpo('noc', { col: K.ladn, h: 2.55, z0: z.E.zc, pp: .8, colR: K.lad2 }, (F, E) => { F.forEach((f, i) => { if (f.L < 1.7) return; const an = Math.min(f.L - .5, 3.4);
      for (let k = 0; k < E.n; k++) { const zz = E.zl + k * E.h, m = f.L / 2; caja(Be, f, .1, f.L - .1, 0, .38, zz - .2, zz + .85, K.ladn); calca(f, azar('v', 5, 2, .4), m - an / 2, m + an / 2, zz + .85, zz + 2.15, .06); } }); });
    const q = centro(c.P); bloque([[q[0] - 3, q[1] - 5], [q[0] + 3, q[1] - 5.6], [q[0] + 3.6, q[1] + 1], [q[0] - 2.4, q[1] + 1.6]], c.E.zc, c.E.zc + 3.8, K.ladn, K.cub2); }

  /* traseras de las torres de la carrera 7.ª (supuestas) y lo que quedaba construido detrás de los bajos, liso */
  const tras = (id, z, zl, w) => { const P = L[id].P, f = cara(P[2], P[3]), n = Math.round((z - 1 - zl) / 3.15); sueltas(f, { zl, n, h: (z - 1 - zl) / n }, 1, f.L - 1, { paso: 3.4, w: w || 1.7 }); };
  tras('caldas', 1470, 1423); tras('pardo', 1465, 1423); tras('torre', 1467, 1423, 2.2); tras('soratama', 1450, 1423);
  cuerpo('cine', { P: [[2856.5, 3420.5], [2887.2, 3416.6], [2888.9, 3432.6], [2858.2, 3436.1]], z: 1424.5, col: K.hueso, h: 9, pp: .4 }); cuerpo('occ1', { P: [[2781.6, 3524], [2799.3, 3521.4], [2801.9, 3543.4], [2783.5, 3546]], z: 1426.5, col: K.hueso, h: 9, pp: .4, colT: K.rosa });

  const g = O.fin(); g.traverse(m => { if (m.isMesh && m.material === cal) m.userData.lejos = 1600; }); G.scene.add(g); PBOL.group = g; PBOL.tri = O.tri;
}
