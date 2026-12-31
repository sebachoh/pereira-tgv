/* ───────── Centro comercial Novacentro ─────────
   Calle 19 n.º 5-48, entre carreras 5 y 6, con salida a la calle 20 n.º 5-39. En el juego era una fachada pintada sobre los bloques del mapa.

   · Planta: contorno del mapa y foto aérea. Fachadas: Street View de marzo de 2024 (calles 19 y 20). Interior: fotos de visitantes en Google Maps.
   · Calle 19: dos alas de travertino que se escalonan hacia el centro, con cornisas de mármol verde y rendijas de vidrio; en medio, el pórtico de
     columnas blancas con dados de mármol, el baldaquino abierto, el frontón y los balcones con materas; al norte, la entrada del parqueadero.
   · Adentro: patio de tres niveles bajo la claraboya a dos aguas, galerías con locales, balcones redondos, dos escaleras, quioscos y materas. Se recorre a pie.
   · Calle 20: marco verde, faja del letrero, mural, persiana, pantalla de tubos; detrás, la torre de profesionales. Un pasaje en rampa une las dos calles.

   Todo se mide en el marco F: s de sur a norte por la calle 19; e, del frente hacia adentro (la calle 20 queda en e = 83). Los avisos llevan el nombre en
   letra corriente, no el logotipo; los afiches son dibujos propios. Aproximado: las alturas (a ojo, contando pisos), el reparto de los locales, la
   posición de escaleras y pasaje, y la torre. El relieve de 30 m quebraba la cuadra: se le da la bajada pareja que se ve en las fotos. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, rnd, dentro, suelo } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { kit, rep, sm, ruido } from './plazasol.js';

export const NOVA = { ready: false, group: null, tri: 0, ocultos: 0 };
const tramo = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { L, u, n: [u[1], -u[0]], pt: (s, e) => [a[0] + u[0] * s - u[1] * e, a[1] + u[1] * s + u[0] * e] }; };   /* e: hacia dentro; n: normal hacia fuera */
const LF = 31.5, F = tramo([2936, 3681.25], [2939.47, 3712.56]), P = F.pt, se = (x, y) => { const dx = x - 2936, dy = y - 3681.25; return [dx * F.u[0] + dy * F.u[1], -dx * F.u[1] + dy * F.u[0]]; };
const ZF = 1414.95, H2 = 3.9, H3 = 7.5, ZB = 1411.75;     /* piso del patio, sus dos niveles altos y piso de la entrada de la calle 20 */
const R4 = (s0, s1, e0, e1) => [P(s0, e0), P(s1, e0), P(s1, e1), P(s0, e1)];

/* ───────── el suelo: bajada pareja de la cuadra y cajeado bajo los pisos ───────── */
const alto = (x, y, z) => {
  const k = sm((x - 2902) / 24) * (1 - sm((x - 2962) / 16)) * sm((y - 3664) / 10) * (1 - sm((y - 3738) / 16)); if (k > 0) z = lerp(z, 1416.9 - (y - 3670) * .105, k);
  const [s, e] = se(x, y); if (s > -6 && s < 32 && e > 4 && e < 45) return Math.min(z, ZF - .6); if (s > 14 && s < 32 && e >= 45 && e < 81) return Math.min(z, ZB - .7); return z; };
export function padNovacentro() { (W.pads = W.pads || []).push({ x0: 2850, y0: 3664, x1: 2978, y1: 3754, calles: true, top: alto, cut: alto }); NOVA.pad = true; }

/* ───────── antes de levantar la ciudad ───────── */
export function prepNovacentro() {
  if (!NOVA.pad || !W.bHide) return;
  const cuerpo = R4(-.5, LF + .5, -3, 41), ala = R4(14.4, 32.2, 41, 56), sur20 = R4(21.4, 32.2, 55, 84);
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x < 2850 || x > 2946 || y < 3660 || y > 3735) continue;
    if (!W.bHide[b] && (dentro(x, y, cuerpo) || dentro(x, y, ala) || dentro(x, y, sur20))) { W.bHide[b] = 1; NOVA.ocultos++; continue; }
    /* a espaldas del centro el mapa ponía dos torres de 45 y 60 m donde la foto aérea muestra naves de teja ondulada */
    const [s, e] = se(x, y), h = W.bH[b] > 40 ? (e > 60 ? 18 : 11) : 0; if (h && s < 22 && e > 38) { W.bH[b] = h; W.bZ1[b] = W.bZ0[b] + h; } }
  if (META.labels) META.labels.push(['Novacentro', 2926, 3699, 2]);
  NOVA.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(5481), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0, side: DS }, o || {})), mapa = (w, h, f, o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, side: DS, map: rep(tex(w, h, f)) }, o || {}));
  /* travertino: hiladas verticales de tabletas de largo irregular (una vuelta, 3,2 m) */
  M.trav = mapa(512, 512, (c, w, h) => { c.fillStyle = '#a39d90'; c.fillRect(0, 0, w, h); const n = 22, a = w / n; for (let i = 0; i < n; i++) { let y = -R() * 60; while (y < h) { const l = 38 + R() * 62, q = (R() - .5) * 26, v = R() < .16 ? -12 : 0; c.fillStyle = `rgb(${190 + q + v},${179 + q + v},${158 + q * .9 + v})`; c.fillRect(i * a + .8, y + .8, a - 1.2, l - 1.2); if (R() < .5) { c.fillStyle = 'rgba(120,105,80,.14)'; c.fillRect(i * a + R() * a * .7, y, 2 + R() * 5, l); } y += l; } }
    ruido(R, c, w, h, 1500, ['rgba(90,82,66,.07)', 'rgba(255,250,235,.08)'], 5); for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(60,58,50,' + (.02 + R() * .05) + ')'; c.fillRect(R() * w, 0, 5 + R() * 18, h); } });
  /* mármol verde casi negro, con vetas claras (una vuelta, 2,4 m) */
  M.mar = mapa(512, 512, (c, w, h) => { c.fillStyle = '#26332f'; c.fillRect(0, 0, w, h); for (let k = 0; k < 260; k++) { c.fillStyle = ['rgba(16,24,22,.35)', 'rgba(62,86,76,.22)', 'rgba(44,64,58,.3)'][(R() * 3) | 0]; c.beginPath(); c.ellipse(R() * w, R() * h, 8 + R() * 46, 4 + R() * 18, R() * 3, 0, 6.3); c.fill(); }
    for (let k = 0; k < 90; k++) { let x = R() * w, y = R() * h, d = R() * 6.3; c.strokeStyle = R() < .3 ? 'rgba(190,210,198,.3)' : 'rgba(130,160,146,.2)'; c.lineWidth = .6 + R() * 1.6; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 7; q++) { d += (R() - .5) * 1.3; x += Math.cos(d) * 14; y += Math.sin(d) * 14; c.lineTo(x, y); } c.stroke(); } c.strokeStyle = 'rgba(8,12,11,.5)'; c.lineWidth = 1.5; for (const q of [0, w / 2]) { c.strokeRect(q, -2, w / 2, h + 4); } }, { roughness: .35 });
  M.crema = mapa(256, 256, (c, w, h) => { c.fillStyle = '#e4dcc8'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 700, ['rgba(110,95,70,.03)', 'rgba(255,255,255,.07)'], 12); }); M.beige = liso(0xcdb58e); M.bla = liso(0xefede6, { roughness: .6 });
  M.pan = mapa(256, 256, (c, w, h) => { c.fillStyle = '#cfcdc6'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 400, ['rgba(60,60,56,.035)', 'rgba(255,255,255,.08)'], 16); c.fillStyle = 'rgba(70,70,68,.4)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); c.fillRect(w / 2, 0, 1.5, h); });
  /* cielo raso con lámparas empotradas (una vuelta, 3 m) */
  M.sof = mapa(256, 256, (c, w, h) => { c.fillStyle = '#d6cab0'; c.fillRect(0, 0, w, h); c.fillStyle = '#fffaf0'; for (const x of [64, 192]) for (const y of [64, 192]) { c.beginPath(); c.arc(x, y, 9, 0, 6.3); c.fill(); } });
  M.sof.emissiveMap = rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#4a4336'; c.fillRect(0, 0, w, h); for (const x of [32, 96]) for (const y of [32, 96]) { const g = c.createRadialGradient(x, y, 1, x, y, 26); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#fff'); g.addColorStop(.3, '#8a7a5c'); g.addColorStop(1, '#4a4336'); c.fillStyle = g; c.fillRect(x - 30, y - 30, 60, 60); } })); M.sof.emissive = new THREE.Color(0xffeccb); M.sof.emissiveIntensity = 0; M.sof.userData.night = .85;
  /* claraboya: retícula oscura y paneles blancos translúcidos (una vuelta, 1,4 × 1 m) */
  M.clar = mapa(128, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f2f3ef'); g.addColorStop(1, '#d6dad8'); c.fillStyle = g; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 60, ['rgba(120,125,115,.08)', 'rgba(255,255,255,.2)'], 26); c.fillStyle = '#25292b'; c.fillRect(0, 0, w, 9); c.fillRect(0, 0, 9, h); }, { transparent: true, opacity: .86, roughness: .4, emissive: 0xffffff, emissiveIntensity: .12 }); M.clar.emissiveMap = M.clar.map;
  M.onda = mapa(128, 128, (c, w, h) => { c.fillStyle = '#8d8d88'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(x, 0, 4, h); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + 7, 0, 5, h); } ruido(R, c, w, h, 220, ['rgba(60,48,36,.12)', 'rgba(200,196,184,.1)'], 18); });
  /* suelos */
  const piso = (w, h, f, k) => mapa(w, h, f, { roughness: .9, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 - (k || 0), polygonOffsetUnits: -4 - (k || 0) * 2 });
  const gran = (a, j) => (c, w, h) => { c.fillStyle = `rgb(${a},${a - 1},${a - 6})`; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 9000, ['rgba(40,42,44,.2)', 'rgba(250,248,240,.2)', 'rgba(130,100,84,.12)'], 2); c.fillStyle = j; c.fillRect(0, 0, w, 1.6); c.fillRect(0, 0, 1.6, h); };
  M.gra = piso(256, 256, gran(172, 'rgba(60,60,58,.5)')); M.grO = piso(256, 256, gran(120, 'rgba(40,40,40,.5)'), 1);
  M.bald = mapa(256, 256, (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = (R() - .5) * 10; c.fillStyle = `rgb(${204 + q},${188 + q},${160 + q})`; c.fillRect(i * 64, j * 64, 63, 63); } ruido(R, c, w, h, 900, ['rgba(130,110,80,.07)', 'rgba(255,255,255,.12)'], 5); c.fillStyle = 'rgba(120,108,88,.45)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 64 - 1, 0, 1.4, h); c.fillRect(0, i * 64 - 1, w, 1.4); } }, { roughness: .45 });
  M.asf = piso(128, 128, (c, w, h) => { c.fillStyle = '#434446'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 2600, ['rgba(20,20,20,.16)', 'rgba(190,190,185,.08)'], 3); }, 2);
  M.raya = piso(64, 64, (c, w, h) => { c.fillStyle = '#e8e9e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f6fb4'; c.fillRect(0, 0, w, h / 2); }, 3);
  /* baranda de tubos, reja plegada y tubos cafés, recortados */
  const reja = f => new THREE.MeshStandardMaterial({ map: rep(tex(128, 64, f)), alphaTest: .4, side: DS, roughness: .45, metalness: .35 });
  M.bar = reja((c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#c4c8ca'; for (const y of [1, 18, 32, 46]) c.fillRect(0, y, w, y === 1 ? 6 : 3); c.fillRect(0, 0, 6, h); });
  M.rej = reja((c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#9da2a5'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 5, h); c.fillRect(0, 0, w, 4); c.fillRect(0, h - 4, w, 4); });
  M.pers = mapa(16, 64, (c, w, h) => { c.fillStyle = '#1c1f21'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { c.fillStyle = '#b9bab6'; c.fillRect(0, y, w, 6); } });
  M.negam = mapa(64, 64, (c, w, h) => { c.fillStyle = '#e8b321'; c.fillRect(0, 0, w, h); c.fillStyle = '#17181a'; for (const o of [-64, 0, 64]) { c.beginPath(); c.moveTo(o, 0); c.lineTo(o + 32, 0); c.lineTo(o + 96, h); c.lineTo(o + 64, h); c.fill(); } });
  M.hojas = mapa(128, 128, (c, w, h) => { c.fillStyle = '#4b7429'; c.fillRect(0, 0, w, h); for (let k = 0; k < 1300; k++) { c.fillStyle = ['#7fae3a', '#5f9230', '#9cc452', '#39611f', '#2c4d18'][(R() * 5) | 0]; c.beginPath(); c.ellipse(R() * w, R() * h, 2 + R() * 3, 1 + R() * 2, R() * 3, 0, 6.3); c.fill(); } }, { roughness: .95 });
  M.hoja = liso(0x2f5a2a); M.verde = liso(0x4fae2b, { roughness: .55 }); M.cafe = liso(0x573628, { roughness: .5 }); M.osc = liso(0x25282a, { roughness: .5, metalness: .2 }); M.neg = liso(0x101113); M.met = liso(0x9ba1a4, { roughness: .4, metalness: .45 }); M.alu = liso(0xc9cdcf, { roughness: .35, metalness: .5 }); M.ama = liso(0xe6b51f, { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); M.amaG = liso(0xe6b51f); M.granL = liso(0x7d7a76); M.mad = liso(0x8a5a34, { roughness: .6 }); M.azul = liso(0x1f57a8); M.torre = liso(0xd9cba9); M.vidO = liso(0x2a353b, { roughness: .15, metalness: .4, transparent: true, opacity: .78 });
  return M;
}

/* ───────── calcas ───────── */
function calcas() {
  const A = new Lienzo(2048, 4096), R = rnd(1948), VIV = ['#b8452f', '#d6a52a', '#3f7f54', '#3d64a0', '#e3ddcd', '#7a4a86', '#cf6f2a', '#2f3a44', '#d77f9a'];
  const med = (h, k) => { const q = parseInt(h.slice(1), 16); return `rgb(${[q >> 16, q >> 8 & 255, q & 255].map(v => (v * k) | 0)})`; };
  const txt = (d, t, x, y, al, col, o) => { o = o || {}; for (const [c, k] of [[d.c, col], [d.e, o.luz === undefined ? col : o.luz]]) { if (!k) continue; c.save(); c.fillStyle = k; c.textAlign = o.al || 'center'; c.textBaseline = 'alphabetic'; c.font = (o.peso || '700') + ' ' + Math.round(al * d.sy * 1.38) + 'px ' + (o.fam || PALO); c.fillText(t, d.X(x), d.Y(y), (o.max || 99) * d.sx); c.restore(); } };
  const it = (d, x, y, a, b, col, k) => { d.r(x, y, a, b, col); d.luz(x, y, a, b, med(col, k === undefined ? .8 : k)); };
  const marco = (d, x, y, a, b, n, col, g) => { const t = g || .05; for (let k = 0; k <= n; k++) d.rr(x + (a - t) * k / n, y, t, b, col); d.rr(x, y, a, t, col); d.rr(x, y + b - t, a, t, col); };
  const elip = (d, x, y, a, b, col, k) => { for (const [c, q] of [[d.c, col], [d.e, med(col, k === undefined ? .7 : k)]]) { c.fillStyle = q; c.beginPath(); c.ellipse(d.X(x), d.Y(y), a * d.sx, b * d.sy, 0, 0, 6.3); c.fill(); } };
  /* un local por dentro: fondo, estanterías con lo suyo, mostrador y luces */
  const dentroL = (d, x, y, a, b, tipo, fondo) => { it(d, x, y, a, b, fondo || '#8c7a62', .75); it(d, x, y, a, b * .16, '#8f8470', .7); it(d, x, y + b * .84, a, b * .16, '#6a6458', .8); for (let q = x + .25; q < x + a - .3; q += .7) it(d, q, y + b * .9, .3, .05, '#fffaf0', 1);
    if (tipo === 'ropa') for (let q = x + .15; q < x + a - .4; q += .42) { const c = VIV[(R() * 9) | 0]; it(d, q, y + b * .3, .34, .75, c); it(d, q + .1, y + b * .3 + .75, .14, .1, '#d9b896'); }
    else if (tipo === 'joya') { for (let s = 0; s < 3; s++) for (let q = x + .1; q < x + a - .2; q += .2) it(d, q, y + .55 + s * .42, .1, .13, R() < .5 ? '#ecd27a' : '#e9eef2', 1); it(d, x, y, a, .5, '#4a3a5a'); }
    else if (tipo === 'mesa') { for (let q = x + .1; q < x + a - .6; q += .85) { it(d, q, y + .62, .6, .05, '#c99a5c'); it(d, q + .27, y, .05, .62, '#2b2724'); it(d, q - .02, y + .1, .05, .75, '#5b3a24'); it(d, q + .58, y + .1, .05, .75, '#5b3a24'); } it(d, x + a * .2, y + b * .55, a * .6, .5, '#8a4a2a'); for (let k = 0; k < 5; k++) it(d, x + a * (.24 + k * .11), y + b * .58, .2, .32, VIV[k]); }
    else { const p = tipo === 'libro' ? .07 : tipo === 'zapa' ? .24 : .13, al = tipo === 'libro' ? .22 : tipo === 'zapa' ? .12 : .2; for (let s = 0; s < 5; s++) { it(d, x + .06, y + .28 + s * .36, a - .12, .03, '#7a6248'); for (let q = x + .08; q < x + a - p - .06; q += p + R() * .04) it(d, q, y + .31 + s * .36, p * .82, al * (.7 + R() * .4), VIV[(R() * 9) | 0]); } } };
  /* locales de las galerías: vitrina y aviso, 3,3 × 3,1 m */
  const local = (k, tipo, t, f, col, fondo) => A.add('l' + k, 3.3, 3.1, 74, d => { it(d, 0, 0, 3.3, 3.1, '#ded5c0', .3); dentroL(d, .14, .1, 3.02, 2.35, tipo, fondo); marco(d, .12, .08, 3.06, 2.38, 3, '#aeb3b5'); d.rr(1.13, .08, .04, 2.38, '#aeb3b5'); d.c.fillStyle = 'rgba(225,235,240,.13)'; d.c.beginPath(); d.c.moveTo(d.X(.4), d.Y(.1)); d.c.lineTo(d.X(1), d.Y(.1)); d.c.lineTo(d.X(1.7), d.Y(2.4)); d.c.lineTo(d.X(1.1), d.Y(2.4)); d.c.fill(); it(d, .12, 2.5, 3.06, .5, f, .75); txt(d, t, 1.65, 2.65, .24, col, { max: 2.8 }); });
  local(0, 'ropa', 'Moda y estilo', '#1d1d20', '#f0e8d8'); local(1, 'joya', 'JOYERÍA', '#5a2a4a', '#f0d890', '#4a4458'); local(2, 'libro', 'Librería', '#7a2a24', '#f6efe2'); local(3, 'cosa', 'Belleza y maquillaje', '#c8407a', '#ffffff', '#8a4a62'); local(4, 'zapa', 'Calzado', '#e4dfd2', '#2a2c30'); local(5, 'cosa', 'Celulares y accesorios', '#1f57a8', '#ffffff', '#3a4a62'); local(6, 'mesa', 'Café y comidas', '#6a3a22', '#f2dcae', '#a88a62'); local(7, 'cosa', 'Vitaminas', '#2f7a45', '#f4f7ee', '#56705a'); local(8, 'ropa', 'Uniformes', '#e8e6e0', '#24407a'); local(9, 'cosa', 'Óptica', '#d9dcdc', '#1f6f86', '#7c9aa2');
  /* vidrios de la fachada: rendija y mirador con sus montantes */
  const oscuro = (d, x, y, a, b) => { d.grad(x, y, a, b, '#3d4a50', '#161c1f'); d.luz(x, y, a, b, R() < .45 ? '#c9a868' : '#231d14'); d.c.fillStyle = 'rgba(190,210,220,.12)'; d.c.fillRect(d.X(x + a * .12), d.Y(y + b), a * .22 * d.sx, b * d.sy); };
  A.add('rend', .9, 9, 60, d => { d.rr(0, 0, .9, 9, '#aeb4b7'); for (let k = 0; k < 5; k++) oscuro(d, .04, .04 + k * 1.8, .82, 1.74); });
  A.add('mira', 1.3, 9.6, 60, d => { d.rr(0, 0, 1.3, 9.6, '#b9bfc2'); for (let k = 0; k < 6; k++) { oscuro(d, .04, .04 + k * 1.6, .32, 1.54); oscuro(d, .4, .04 + k * 1.6, .86, 1.54); } });
  A.add('cafe', .8, 1.9, 130, d => { it(d, 0, 0, .8, 1.9, '#141210', .5); elip(d, .4, 1.5, .33, .17, '#f2eee4'); txt(d, 'Café', .4, 1.44, .13, '#2a1c14', { luz: '#1a120c', peso: 'italic 700' }); elip(d, .4, .22, .34, .07, '#d9d4c8'); for (const [c, q] of [[d.c, '#f4f1ea'], [d.e, '#a09a8c']]) { c.fillStyle = q; c.beginPath(); c.moveTo(d.X(.14), d.Y(.8)); c.lineTo(d.X(.66), d.Y(.8)); c.lineTo(d.X(.56), d.Y(.25)); c.lineTo(d.X(.24), d.Y(.25)); c.fill(); } elip(d, .4, .82, .27, .08, '#7a4a2a'); elip(d, .4, .86, .2, .1, '#f0e4cc'); for (let k = 0; k < 7; k++) elip(d, .1 + R() * .6, .06 + R() * .08, .03, .02, '#4a2c1a'); });
  A.add('vent', 1.25, 1.25, 90, d => { d.rr(0, 0, 1.25, 1.25, '#7d7a70'); oscuro(d, .05, .05, .56, 1.15); oscuro(d, .65, .05, .55, 1.15); });
  A.add('mod1', 1.25, 1.7, 90, d => { it(d, 0, 0, 1.25, 1.7, '#1e1820', .4); for (let k = 0; k < 24; k++) elip(d, R() * 1.25, R() * 1.7, .03 + R() * .06, .03 + R() * .06, ['#a83a4a', '#5a4a8a', '#c9925a'][k % 3], .4); elip(d, .62, 1.02, .26, .32, '#3a241a'); elip(d, .62, 1.05, .15, .2, '#e0b090'); it(d, .3, 0, .66, .72, '#22242a'); it(d, .52, .66, .2, .16, '#d6a584'); });
  A.add('mod2', 1.25, 1.7, 90, d => { it(d, 0, 0, 1.25, 1.7, '#dcd8d2', .5); for (let k = 0; k < 4; k++) { it(d, .28 + k * .2, .25, .1, .5 + (k % 2) * .15, '#23252a'); it(d, .29 + k * .2, .75 + (k % 2) * .15, .08, .16, ['#b8303a', '#d77f9a', '#8a2a4a', '#c9605a'][k]); } txt(d, 'BELLEZA', .62, 1.4, .13, '#3a3438'); });
  A.add('tien', 3.6, 2.7, 80, d => { dentroL(d, 0, 0, 3.6, 2.7, 'cosa', '#6b6256'); for (let k = 0; k < 30; k++) it(d, R() * 3.3, .6 + R() * 1.8, .16, .24, VIV[(R() * 9) | 0]); marco(d, 0, 0, 3.6, 2.7, 3, '#2a2c2e'); });
  /* avisos */
  const nova = (d, w, h) => { const t = h * .42; for (const [c, q] of [[d.c, '#e08a2a'], [d.e, '#a8641c']]) { c.strokeStyle = q; c.lineWidth = h * .05 * d.sx; c.beginPath(); c.arc(d.X(w * .1), d.Y(h * .62), h * .24 * d.sx, 1.2, 4.2); c.stroke(); } txt(d, 'NOVACENTRO', w * .54, h * .46, t * .78, '#1f4796', { max: w * .82, peso: '900' }); d.rr(w * .42, h * .36, w * .52, h * .03, '#e08a2a'); txt(d, 'PARA TODOS', w * .72, h * .13, t * .36, '#3a4148', { max: w * .5, peso: '600' }); };
  A.add('nova', 3.3, .85, 130, d => { it(d, 0, 0, 3.3, .85, '#f0f1ef', .62); nova(d, 3.3, .85); }); A.add('novG', 5, 1.4, 110, d => { it(d, 0, 0, 5, 1.4, '#eceeed', .7); nova(d, 5, 1.4); });
  for (const n of ['5-48', '5-34', '5-39']) A.add(n, .7, .22, 110, d => { d.c.clearRect(0, 0, d.X(.7), d.Y(0)); txt(d, n, .35, .04, .15, '#1b1d1e', { luz: 0 }); });
  A.add('p24', .8, 1.9, 120, d => { it(d, 0, 0, .8, 1.9, '#1f56b4', .7); marco(d, 0, 0, .8, 1.9, 1, '#e8c21f', .05); elip(d, .4, 1.55, .2, .2, '#f4f6f8'); elip(d, .4, 1.55, .17, .17, '#1f56b4'); txt(d, 'P', .4, 1.45, .2, '#fff', { peso: '900' }); txt(d, '24', .4, .88, .32, '#fff', { peso: '900' }); txt(d, 'HORAS', .4, .7, .12, '#fff'); it(d, .2, .4, .4, .1, '#fff'); it(d, .28, .5, .22, .07, '#fff'); for (const x of [.28, .52]) elip(d, x, .39, .045, .045, '#17181a'); });
  A.add('parq', .5, 3.3, 110, d => { it(d, 0, 0, .5, 3.3, '#2a72c4', .7); d.rr(0, 0, .04, 3.3, '#e8c21f'); d.rr(.46, 0, .04, 3.3, '#e8c21f'); 'PARQUEADERO'.split('').forEach((c, k) => txt(d, c, .25, 3.02 - k * .29, .19, '#fff', { peso: '900' })); });
  A.add('bien', 2.2, .3, 110, d => { d.r(0, 0, 2.2, .3, '#0c0e0c'); txt(d, '▼ BIENVENIDO ▼', 1.1, .07, .16, '#3dff6a', { max: 2.1 }); });
  A.add('tari', .9, .9, 110, d => { it(d, 0, 0, .9, .9, '#1f4a94', .6); for (let k = 0; k < 4; k++) { it(d, .08, .1 + k * .2, .74, .14, '#2f66b8', .6); txt(d, ['Motos', 'Carros', 'Noche', 'TARIFAS'][k], .45, .13 + k * .2, .08, '#fff'); } });
  A.add('alt', .5, .5, 110, d => { elip(d, .25, .25, .24, .24, '#c8262a'); elip(d, .25, .25, .19, .19, '#f4f4f0'); txt(d, '2,25', .25, .19, .1, '#15161a'); });
  A.add('pp20', 2, 3.3, 100, d => { for (const [c, k] of [[d.c, 1], [d.e, .6]]) { const g = c.createLinearGradient(0, 0, 0, d.Y(0)); g.addColorStop(0, med('#1c4fae', k)); g.addColorStop(1, med('#2a70cf', k)); c.fillStyle = g; c.fillRect(0, 0, d.X(2), d.Y(0)); } it(d, 0, 0, 2, .85, '#e8b321', .6); elip(d, 1.55, 2.95, .26, .26, '#17181a'); txt(d, 'P', 1.55, 2.82, .26, '#fff', { peso: '900' }); txt(d, 'NOVACENTRO', .7, 2.92, .12, '#fff'); txt(d, 'PARQUEADERO', .95, 2.48, .17, '#fff', { max: 1.7 }); txt(d, '24 HORAS', .95, 2.2, .24, '#f6c927', { peso: '900', max: 1.7 }); txt(d, 'CARROS Y MOTOS', .95, 2.03, .1, '#fff'); it(d, .15, 1.2, .95, .5, '#f4f4ee', .6); txt(d, 'Noche', .62, 1.36, .2, '#1c4fae', { peso: '900' }); elip(d, 1.5, 1.55, .16, .2, '#d9a482'); elip(d, 1.5, 1.68, .18, .12, '#2a1c16'); it(d, 1.2, .85, .62, .55, '#a9adb2', .6); txt(d, 'Entrada por la', 1.25, .5, .12, '#17181a', { luz: '#0a0a0a' }); txt(d, 'calle 19', 1.25, .28, .15, '#17181a', { luz: '#0a0a0a', peso: '900' }); });
  A.add('mura', 9.8, 2.2, 72, d => { d.r(0, 0, 9.8, 2.2, '#b5c4bd'); d.luz(0, 0, 9.8, 2.2, '#3c423e'); const G1 = ['#8dbb3c', '#6fa22f', '#a9cf5c']; elip(d, 7.9, 0, 2.2, .7, G1[0], .35); elip(d, .6, .1, 1.4, .6, G1[1], .35); elip(d, 4.2, 2.3, 1, .4, G1[2], .35); for (const [x, y] of [[2.7, .5], [6.4, .6], [6.9, .5], [9, .9]]) { d.linea(x, y - .4, x, y + .25, '#3f7a2c', .04); for (const s of [-1, 1]) { const c = d.c; c.save(); c.translate(d.X(x + s * .17), d.Y(y + .3)); c.rotate(-s * .6); c.fillStyle = '#4f9434'; c.beginPath(); c.ellipse(0, 0, .22 * d.sx, .1 * d.sy, 0, 0, 6.3); c.fill(); c.restore(); } }
    for (const [x, r, t, col] of [[1.25, .92, 'PARQUEADERO 24 H', '#4a5860'], [3.95, .68, 'TERRAZA DE COMIDAS', '#6e5038'], [5.9, .6, 'TORRE DE PROFESIONALES', '#8fc0d8']]) { elip(d, x, 1.2, r + .05, r + .05, '#7fb03a', .4); elip(d, x, 1.2, r, r, col, .4); for (let k = 0; k < 9; k++) { const a = (R() - .5) * r * 1.2, b = (R() - .5) * r * 1.1; it(d, x + a - .12, 1.2 + b - .06, .26, .13, ['#e9e6dc', '#2a2f33', '#c9a04a', '#a8c4d0'][k % 4], .4); } it(d, x - .82, .26, 1.64, .24, '#2f7a34', .5); txt(d, t, x, .33, .1, '#f4f7ee', { max: 1.55 }); } });
  A.add('pres', 3, 2.9, 80, d => { dentroL(d, 0, 0, 3, 2.35, 'ropa', '#5a5048'); marco(d, 0, 0, 3, 2.35, 2, '#1e1f21'); it(d, 0, 2.35, 3, .55, '#121314', .6); txt(d, 'Prestigio y Clase', 1.5, 2.52, .2, '#d9c08a', { max: 2.7 }); });
  A.add('torr', 3, 2.95, 66, d => { d.r(0, 0, 3, 2.95, '#d8caa8'); for (let k = 0; k < 60; k++) d.r(R() * 3, R() * 2.95, .05 + R() * .2, .03, 'rgba(110,95,70,.06)'); d.rr(.25, .85, 2.5, 1.5, '#6a665c'); for (let k = 0; k < 2; k++) { d.grad(.31 + k * 1.22, .91, 1.16, 1.38, '#6e848e', '#2b363c'); d.luz(.31 + k * 1.22, .91, 1.16, 1.38, k ? '#d8b878' : '#1c1710'); } d.r(0, 0, 3, .05, 'rgba(0,0,0,.16)'); d.r(.2, .78, 2.6, .07, '#eee3c8'); });
  A.add('torl', 3, 2.95, 66, d => { d.r(0, 0, 3, 2.95, '#d3c5a3'); for (let k = 0; k < 60; k++) d.r(R() * 3, R() * 2.95, .05 + R() * .2, .03, 'rgba(110,95,70,.06)'); d.r(0, 0, 3, .05, 'rgba(0,0,0,.12)'); });
  A.add('quio', 2.4, 1.1, 90, d => { it(d, 0, 0, 2.4, 1.1, '#26282b', .5); it(d, .08, .42, 2.24, .6, '#cfe0e4', .8); for (let k = 0; k < 22; k++) it(d, .12 + R() * 2.1, .46 + (k % 2) * .28, .09, .14 + R() * .08, VIV[(R() * 9) | 0]); txt(d, 'Accesorios', 1.2, .12, .17, '#f0d890'); });
  return A;
}

/* ───────── la obra ───────── */
export function buildNovacentro() {
  if (!NOVA.ready) return; const O = new Obra('novacentro'), M = materiales(), A = calcas(), cal = A.mat(.9), D = O.buf(cal, false, 1), K = kit(O), { p3 } = K; TRK.nightMats = (TRK.nightMats || []).concat([cal, M.sof]);
  const B = m => O.buf(m, m !== M.clar), R = rnd(67), CR = 1.5, z2 = ZF + H2, z3 = ZF + H3, zT = ZF + 10.4, ZP = .335, ejes = { uv: se }, S = (l, s) => l ? LF - s : s;
  const pav = (s, e) => { const p = P(s, e); return suelo(p[0], p[1]) + ZP; };
  const muro = (m, a, b, z0, z1, t, z1b) => K.pano(B(m), a, b, z0, z1, z1b === undefined ? z1 : z1b, t || 3.2);
  const caj = (m, s0, s1, e0, e1, z0, z1, t) => { if (s0 > s1) [s0, s1] = [s1, s0]; const q = R4(s0, s1, e0, e1), k = t || 3.2; for (let i = 0; i < 4; i++) muro(m, q[i], q[(i + 1) % 4], z0, z1, k); for (const z of [z0, z1]) B(m).quad(p3(q[0], z), p3(q[1], z), p3(q[2], z), p3(q[3], z), [s0 / k, e0 / k, s1 / k, e0 / k, s1 / k, e1 / k, s0 / k, e1 / k]); };
  const plano = (m, s0, s1, e0, e1, z, t) => { const q = R4(s0, s1, e0, e1), k = t || 3; B(m).quad(p3(q[0], z), p3(q[1], z), p3(q[2], z), p3(q[3], z), [s0 / k, e0 / k, s1 / k, e0 / k, s1 / k, e1 / k, s0 / k, e1 / k]); };
  const losa = (s0, s1, e0, e1, z, g, canto) => { plano(M.bald, s0, s1, e0, e1, z, 2.4); plano(M.sof, s0, s1, e0, e1, z - g, 3); const q = R4(s0, s1, e0, e1); for (let i = 0; i < 4; i++) muro(canto || M.beige, q[i], q[(i + 1) % 4], z - g, z); };
  /* calca k entre dos puntos, con pie y coronación propios en cada uno */
  const pega = (k, a, b, za, zb, h, h2) => D.quad(p3(a, za), p3(b, zb), p3(b, zb + (h2 || h)), p3(a, za + h), A.uv(k));
  const pon = (k, T, s, z, w, e, h) => { const m = A.m[k], a = w || m[0], f = e === undefined ? -.05 : e; pega(k, T.pt(s - a / 2, f), T.pt(s + a / 2, f), z, z, h || m[1] * a / m[0]); };
  const baranda = (L, z, zb) => { for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[k + 1], n = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, y0 = z, y1 = zb === undefined ? z : zb; B(M.bar).quad(p3(a, y0), p3(b, y1), p3(b, y1 + 1.02), p3(a, y0 + 1.02), [0, 0, n, 0, n, 1, 0, 1]); beam(O.parts, p3(a, y0 + 1.03), p3(b, y1 + 1.03), .06, .06, M.alu, false); } };
  const matera = (s0, s1, e0, e1, z, h, m) => { caj(m || M.trav, s0, s1, e0, e1, z, z + h); caj(M.hojas, s0 + .1, s1 - .1, e0 + .1, e1 - .1, z + h - .05, z + h + .22, 1.6); for (let k = 0; k < 12 * Math.abs(s1 - s0); k++) { const s = lerp(s0, s1, R()), e = lerp(e0 + .1, e1 - .1, R()), a = R() * 6.28, r = .25 + R() * .2; beam(O.parts, p3(P(s, e), z + h + .1), p3(P(s + Math.cos(a) * r, e + Math.sin(a) * r), z + h + .38 + R() * .25), .07, .02, M.hoja, false); } };
  /* planta grande de hojas arqueadas */
  const mata = (p, z, h, n) => { for (let k = 0; k < n; k++) { const a = k * 2.4 + R(), r = h * (.35 + R() * .35), zz = z + h * (.55 + R() * .45), m = [p[0] + Math.cos(a) * r * .55, p[1] + Math.sin(a) * r * .55]; beam(O.parts, p3(p, z), p3(m, zz), .05, .03, M.hoja, false); beam(O.parts, p3(m, zz), p3([p[0] + Math.cos(a) * r * 1.3, p[1] + Math.sin(a) * r * 1.3], zz - h * .12), .15, .02, M.hoja, false); } };
  const silla = (p, z, c) => { box(O.parts, p, z + .42, .4, .4, .05, F.u, M.mad); const v = [p[0] - c[0], p[1] - c[1]], l = Math.hypot(v[0], v[1]), d = [v[0] / l, v[1] / l]; box(O.parts, [p[0] + d[0] * .2, p[1] + d[1] * .2], z + .42, .04, .4, .45, d, M.mad); for (const [a, b] of [[.17, .17], [-.17, .17], [.17, -.17], [-.17, -.17]]) cyl(O.parts, [p[0] + d[0] * a - d[1] * b, p[1] + d[1] * a + d[0] * b], z, .018, .018, .43, M.osc, 5, false); }, mesa = (s, e, z) => { const p = P(s, e); cyl(O.parts, p, z, .04, .04, .72, M.osc, 6, false); cyl(O.parts, p, z + .72, .4, .4, .04, M.bla, 14); for (const [a, b] of [[.65, 0], [-.65, 0], [0, .65]]) silla(P(s + a, e + b), z, p); };

  /* 1. el andén de la calle 19: granito claro con franjas oscuras, y la bajada de carros */
  O.losa(R4(0, LF, -2.9, 1.9), null, ZP, M.gra, 1.2); O.losa(R4(9.2, LF - 9.2, 1.9, 3), null, ZP, M.gra, 1.2);
  for (const s of [2.4, 8.4, 14, 17.5, 23.1]) O.losa(R4(s - .45, s + .45, -2.9, .6), null, ZP + .012, M.grO, 1.2); O.losa(R4(0, 26.6, -1.75, -1.2), null, ZP + .016, M.grO, 1.2);
  { const s0 = LF - 4.3, s1 = LF - .4; O.losa([P(s0 - .7, -2.95), P(s1 + .4, -2.95), P(s1, 0), P(s0, 0)], null, ZP + .03, M.asf, 3); O.losa(R4(s0 + .1, s1 - .1, -.2, 2.4), null, ZP + .04, M.raya, .8); for (const [a, b] of [[s0 - .7, s0], [s1 + .4, s1]]) O.losa([P(a - .09, -2.95), P(a + .09, -2.95), P(b + .09, 0), P(b - .09, 0)], null, ZP + .05, M.ama, 2); }

  /* 2. las alas: cuatro cuerpos de travertino, cada uno más alto y más metido que el anterior */
  const TI = [[0, 4.6, 0, 8.6], [4.6, 6.2, .9, 9.6], [6.2, 7.8, 1.8, 10.6], [7.8, 10.4, 2.7, 11.6]], bajo = ZF - 4.2, EF = 7;
  const cornisa = (l, b, e, z, e1) => { for (const [a0, a1, v] of [[-1, -.72, .1], [-.72, -.6, .2], [-.6, -.34, .32], [-.34, -.22, .4], [-.22, .06, .52]]) { caj(M.mar, S(l, 0), S(l, b + v), e - v, e + .3, z + a0, z + a1, 2.4); caj(M.mar, S(l, b - .25), S(l, b + v), e, e1, z + a0, z + a1, 2.4); } };
  for (const l of [0, 1]) for (let k = 0; k < 4; k++) { const [a, b, e, h] = TI[k], z = ZF + h, en = k < 3 ? TI[k + 1][2] : EF, q = s => P(S(l, s), e), hp = k ? ZF + TI[k - 1][3] - .4 : 0;
    if (k) { muro(M.trav, q(0), q(a), hp, z); if (k < 3) muro(M.trav, q(a + .4), q(b), bajo, z); else { muro(M.trav, q(a + .4), q(9.1), bajo, z); muro(M.trav, q(9.1), q(b), ZF + 9.4, z); }
      /* rendija de vidrio: de frente y en la vuelta que mira al pórtico */
      { const zb = Math.min(pav(S(l, a), e), pav(S(l, a + .4), e)) + .28, zt = ZF + TI[k - 1][3] - 1.05, eb = TI[k - 1][2], x = P(S(l, a), e), y = P(S(l, a + .4), e); caj(M.trav, S(l, a), S(l, a + .4), e - .04, e + .3, bajo, zb); muro(M.trav, x, y, zt, z); pega('rend', P(S(l, a + .02), e + .02), P(S(l, a + .42), e + .02), zb, zb, zt - zb); pega('rend', P(S(l, a + .02), eb + .02), P(S(l, a + .02), e), zb, zb, zt - zb); muro(M.trav, P(S(l, a), eb), x, bajo, zb); muro(M.trav, P(S(l, a), eb), x, zt, ZF + TI[k - 1][3]); if (l) pega('cafe', P(S(l, a + .4), e - .02), P(S(l, a + .02), eb + .04), zb, zb, 1.9); } }
    muro(M.trav, P(S(l, 0), e), P(S(l, 0), en), bajo - 1, z); plano(M.pan, Math.min(S(l, 0), S(l, b)), Math.max(S(l, 0), S(l, b)), e, en, z - .1); cornisa(l, b, e, z, en); }
  for (const l of [0, 1]) { const z = ZF + 11.6; muro(M.trav, P(S(l, 0), EF), P(S(l, 10.4), EF), zT - .4, z); muro(M.trav, P(S(l, 10.4), 2.7), P(S(l, 10.4), EF), ZF + 9.4, z);
    /* el mirador de vidrio junto al pórtico */
    const zb = pav(S(l, 9.8), 2.4) + .3, h = ZF + 9.4 - zb; pega('mira', P(S(l, 9.1), 2.45), P(S(l, 10.4), 2.45), zb, zb, h); pega('mira', P(S(l, 10.42), 2.45), P(S(l, 10.42), 4.2), zb, zb, h); pega('rend', P(S(l, 9.1), 2.45), P(S(l, 9.1), 2.72), zb, zb, h); caj(M.trav, S(l, 9.05), S(l, 10.45), 2.42, 2.9, bajo, zb); caj(M.trav, S(l, 9.1), S(l, 10.4), 2.45, 2.75, ZF + 9.35, ZF + 9.5); for (let k = 0; k <= 6; k++) { const zz = zb + h * k / 6; caj(M.alu, S(l, 9.08), S(l, 10.45), 2.41, 2.45, zz - .03, zz + .03); } for (const s of [9.1, 9.46, 10.43]) caj(M.alu, S(l, s - .025), S(l, s + .025), 2.4, 2.45, zb, zb + h);
    if (l) pega('cafe', P(S(l, 10.35), 2.4), P(S(l, 9.5), 2.4), zb, zb, 1.95);
    /* reflector sobre brazo */
    beam(O.parts, p3(P(S(l, 5), 0), ZF + 7.2), p3(P(S(l, 6.1), -.7), ZF + 7.2), .04, .04, M.neg, false); box(O.parts, P(S(l, 6.1), -.7), ZF + 6.9, .3, .3, .25, F.u, M.neg); }
  /* cuerpo sur: tienda con toldo negro y dos ventanas */
  { const z0 = pav(2.4, 0), a = .5, b = 4.1, zt = z0 + 2.7, zc = ZF + 8.6; muro(M.trav, P(0, 0), P(a, 0), bajo, zc); muro(M.trav, P(b, 0), P(4.6, 0), bajo, zc); muro(M.trav, P(a, 0), P(b, 0), zt, zc); caj(M.trav, a, b, 0, .5, bajo, z0); pega('tien', P(a, .45), P(b, .45), z0, z0, 2.7); for (const s of [a, b]) muro(M.trav, P(s, 0), P(s, .5), z0, zt); plano(M.trav, a, b, 0, .5, zt);
    const q = (s, e, z) => p3(P(s, e), z); B(M.neg).quad(q(a - .2, -1.1, zt - .1), q(b + .2, -1.1, zt - .1), q(b + .2, 0, zt + .55), q(a - .2, 0, zt + .55)); B(M.neg).quad(q(a - .2, -1.1, zt - .35), q(b + .2, -1.1, zt - .35), q(b + .2, -1.1, zt - .1), q(a - .2, -1.1, zt - .1));
    for (const s of [1.45, 3.35]) { pon('vent', F, s, ZF + 4.6, 1.25, -.02); for (const [x0, x1, y0, y1] of [[-.72, .72, 1.25, 1.34], [-.72, .72, -.1, 0], [-.72, -.62, 0, 1.25], [.62, .72, 0, 1.25]]) caj(M.trav, s + x0, s + x1, -.1, .02, ZF + 4.6 + y0, ZF + 4.6 + y1); } }
  /* cuerpo norte: entrada del parqueadero */
  { const a = LF - 4.3, b = LF - .4, z0 = Math.max(pav(a, 0), pav(b, 0)), zt = z0 + 2.75, zc = ZF + 8.6, zi = pav((a + b) / 2, .5) - .05; muro(M.trav, P(LF - 4.6, 0), P(a, 0), bajo, zc); muro(M.trav, P(b, 0), P(LF, 0), bajo, zc); muro(M.trav, P(a, 0), P(b, 0), zt, zc);
    /* el hueco: piso que baja, muros claros con franja y fondo en sombra */
    { const q = (s, e, z) => p3(P(s, e), z), z1 = zi - .5, f = EF; O.losa(R4(a, b, 2.2, f), null, ZP + .02, M.asf, 3); for (const s of [a, b]) { muro(M.pan, P(s, 0), P(s, f), z1, zt); B(M.negam).quad(q(s + (s < 29 ? .02 : -.02), .1, zi + .2), q(s + (s < 29 ? .02 : -.02), f, zi + .2), q(s + (s < 29 ? .02 : -.02), f, zi + .6), q(s + (s < 29 ? .02 : -.02), .1, zi + .6), [0, 0, 7, 0, 7, .5, 0, .5]); } muro(M.neg, P(a, f), P(b, f), z1, zt); plano(M.sof, a, b, 0, f, zt); caj(M.bla, b - 1.1, b - .5, 3, 3.6, z1, zi + 1); caj(M.negam, a + .1, b - 1.2, 3.25, 3.33, zi + .5, zi + .62, 1); }
    for (const [s0, s1, y0, y1] of [[a - .02, a + .16, bajo, zt], [b - .16, b + .02, bajo, zt], [a, b, zt - .32, zt]]) caj(M.negam, s0, s1, -.06, .1, y0, y1, .8); caj(M.neg, a + .9, a + 3.1, -.16, -.06, zt - .33, zt - .01); pon('bien', F, a + 2, zt - .32, 2.2, -.18); pon('alt', F, a + .5, zt - .5, .5, -.1); pon('tari', F, b - .75, zt - 1.35, .9, .4); pon('5-34', F, a + 2, zt + .15, .7);
    for (const [s, k] of [[LF - 3.25, 'mod1'], [LF - 1.35, 'mod2']]) { const z = ZF + 3.9; pon(k, F, s, z, 1.25, -.02); for (const [x0, x1, y0, y1] of [[-.72, .72, 1.7, 1.79], [-.72, .72, -.1, 0], [-.72, -.62, 0, 1.7], [.62, .72, 0, 1.7]]) caj(M.trav, s + x0, s + x1, -.1, .02, z + y0, z + y1); }
    /* avisos verticales en la esquina, hacia los dos lados de la calle */
    { const s = LF - 4.72, T = tramo(P(s, -.05), P(s, -.85)), T2 = tramo(P(s + .1, -.85), P(s + .1, -.05)); caj(M.azul, s, s + .1, -.85, -.05, ZF + 5.1, ZF + 7); caj(M.azul, s, s + .1, -.6, -.1, ZF + 1.7, ZF + 5); pon('p24', T, .4, ZF + 5.1, .8, -.03); pon('p24', T2, .4, ZF + 5.1, .8, -.03); pon('parq', T, .3, ZF + 1.7, .5, -.03); pon('parq', T2, .5, ZF + 1.7, .5, -.03); } }

  /* 3. el pórtico: columnas, dados de mármol, baldaquino, frontón y balcones con materas */
  const EC = 3.2, CO = [12, 14, 17.5, 19.5];
  const dado = (s, e, a, z0, z1) => caj(M.mar, s - a / 2, s + a / 2, e - a / 2, e + a / 2, z0, z1, 2.4);
  const colu = (s, e, r, alto, dd) => { const p = P(s, e), zp = pav(s, e), z = Math.max(zp, e > 1.8 ? ZF : 0); dado(s, e, r * 2.9, bajo, z + .75); cyl(O.parts, p, z + .75, r, r, alto - z - .75, M.bla, 22); for (const h of [6.1, 8]) cyl(O.parts, p, ZF + h, r + .035, r + .035, .2, M.crema, 22, false); if (dd) dado(s, e, r * 2.8, ZF + 3.1, ZF + 4.3); };
  for (const s of CO) colu(s, EC, .3, ZF + 9.3, 1); for (const s of [14, 17.5]) colu(s, -.2, .36, ZF + 9.3, 1);
  for (const s of [12, 19.5]) { cyl(O.parts, P(s, EC), ZF + 5.1, .4, .4, .5, M.beige, 22, false); cyl(O.parts, P(s, EC), ZF + 2.2, .4, .4, .4, M.beige, 22, false); }
  { const apex = 15.75, zc = ZF + 9.3, zr = s => ZF + 13.3 - Math.abs(s - apex) * .52, q = (s, z, e) => p3(P(s, e), z), uv = (s, z) => [s / 3.2, z / 3.2];
    for (const s of CO) dado(s, EC, .72, zc, s === 12 || s === 19.5 ? zr(s) - .1 : ZF + 10.6);
    /* frontón: paño de travertino y, encima, las dos fajas de mármol inclinadas */
    for (const [a, b] of [[11.6, apex], [apex, 19.9]]) { for (const e of [EC - .12, EC + .3]) B(M.trav).quad(q(a, zc + .15, e), q(b, zc + .15, e), q(b, zr(b) - .4, e), q(a, zr(a) - .4, e), [...uv(a, zc), ...uv(b, zc), ...uv(b, zr(b)), ...uv(a, zr(a))]); for (const e of [EC - .38, EC + .42]) B(M.mar).quad(q(a, zr(a) - .85, e), q(b, zr(b) - .85, e), q(b, zr(b), e), q(a, zr(a), e), [0, 0, 1.8, 0, 1.8, .35, 0, .35]); for (const d of [0, -.85]) B(M.mar).quad(q(a, zr(a) + d, EC - .38), q(b, zr(b) + d, EC - .38), q(b, zr(b) + d, EC + .42), q(a, zr(a) + d, EC + .42), [0, 0, 1.8, 0, 1.8, .35, 0, .35]); } plano(M.trav, 11.6, 19.9, EC - .12, EC + .3, zc + .15);
    for (const l of [0, 1]) { const s0 = S(l, 10.4), s1 = S(l, 11.7), a = Math.min(s0, s1), b = Math.max(s0, s1), y0 = ZF + 11.5, y1 = ZF + 11.1, za = l ? y1 : y0, zb = l ? y0 : y1; B(M.trav).quad(q(a, zc, EC - .1), q(b, zc, EC - .1), q(b, zb, EC - .1), q(a, za, EC - .1), [...uv(a, zc), ...uv(b, zc), ...uv(b, zb), ...uv(a, za)]); plano(M.trav, a, b, EC - .1, EC + .4, zc); caj(M.bla, a, b, EC - .16, EC, zc - .06, zc + .06); }
    /* baldaquino: vigas de travertino a la altura del capitel, machones de mármol y piñón pequeño al frente */
    for (const s of [14, 17.5]) { dado(s, -.2, .86, zc, ZF + 11.4); caj(M.trav, s - .2, s + .2, .2, EC - .35, ZF + 9.5, ZF + 10.5); } caj(M.trav, 14.4, 17.1, -.42, .02, ZF + 9.5, ZF + 10.5); caj(M.trav, 14.4, 17.1, 1.35, 1.7, ZF + 9.6, ZF + 10.4);
    for (const e of [-.42, .02]) B(M.trav).tri(q(14.4, ZF + 10.5, e), q(17.1, ZF + 10.5, e), q(apex, ZF + 11.7, e), [0, 0, .85, 0, .42, .4]); for (const [a, b] of [[14.4, apex], [apex, 17.1]]) { const f = s => ZF + (s === apex ? 11.7 : 10.5); B(M.trav).quad(q(a, f(a), -.42), q(b, f(b), -.42), q(b, f(b), .02), q(a, f(a), .02)); }
    /* letreros entre los dados */
    caj(M.bla, 14.5, 17, -.32, -.2, ZF + 3.3, ZF + 4.05); pon('nova', F, 15.75, ZF + 3.32, 2.75, -.36, .72); for (const l of [0, 1]) { const s = l ? 17.9 : 13.6; caj(M.bla, s - .05, s + .05, .2, 2.8, ZF + 3.35, ZF + 4.05); const T = l ? tramo(P(s + .08, .2), P(s + .08, 2.8)) : tramo(P(s - .08, 2.8), P(s - .08, .2)); pon('nova', T, 1.3, ZF + 3.36, 2.5, -.03, .66); }
    /* viga de mármol del primer piso, con su baranda */
    caj(M.mar, 12.3, 19.2, EC - .22, EC + .22, ZF + 3.2, z2, 2.4);
    /* balcones de los costados: antepecho, matera y faja con el número */
    for (const l of [0, 1]) { const a = Math.min(S(l, 10.4), S(l, 11.75)), b = Math.max(S(l, 10.4), S(l, 11.75)); for (const z of [z2, z3]) { caj(M.trav, a, b, EC - .3, EC, z - .75, z); matera(a, b, EC - .45, EC + .15, z + .12, .62); } pon('5-48', F, (a + b) / 2, z2 - .5, .7, EC - .35); } }
  /* rejas plegadas, con su dintel de roleos */
  for (const [a, b] of [[10.5, 11.6], [12.45, 13.55], [14.45, 17.05], [17.95, 19.05], [19.95, 21]]) { const zt = ZF + 2.75; caj(M.met, a, b, EC - .05, EC + .05, zt, zt + .08); for (const s of [a, b]) { caj(M.met, s - .04, s + .04, EC - .04, EC + .04, ZF, zt); if (b - a < 1.5 && s === b) continue; for (let k = 0; k < 4; k++) { const x = s + (s === a ? 1 : -1) * (.05 + k * .07), y = P(x, EC - .1), z = P(x + (k & 1 ? .05 : -.05), EC - .75); B(M.rej).quad(p3(y, ZF + .05), p3(z, ZF + .05), p3(z, zt - .05), p3(y, zt - .05), [0, 0, .7, 0, .7, 1, 0, 1]); } } for (let k = 0; k < 3; k++) { const s = lerp(a, b, (k + 1) / 4); beam(O.parts, p3(P(s - .18, EC), zt + .08), p3(P(s, EC), zt + .26), .03, .03, M.met, false); beam(O.parts, p3(P(s, EC), zt + .26), p3(P(s + .18, EC), zt + .08), .03, .03, M.met, false); } }
  /* gradas: el andén baja hacia el norte y va descubriéndolas; canto amarillo en cada una */
  for (let k = 0; k < 7; k++) { const z = ZF - (k + 1) * .165, e = CR - (k + 1) * .3; caj(M.granL, 10.5, 21, e, e + .32, bajo, z, 2); if (k < 6) caj(M.amaG, 10.5, 21, e - .004, e + .05, z - .02, z + .004); } caj(M.amaG, 10.5, 21, CR - .004, CR + .05, ZF - .02, ZF + .006);
  for (const s of [12.7, 18.8]) { const n = pav(s, -.6), a = P(s, CR), b = P(s, -.55); beam(O.parts, p3(a, ZF + .9), p3(b, n + .9), .05, .05, M.alu, false); for (const [p, z] of [[a, ZF], [b, n]]) beam(O.parts, p3(p, z), p3(p, z + .9), .05, .05, M.alu, false); }

  /* 4. el patio */
  const EB = 34, SA = 8.8, SB = LF - 8.8;   /* fondo del patio y las dos líneas de locales */
  losa(10.42, 21.08, CR, 2.8, ZF, .3, M.granL); losa(SA, SB, 2.8, 39, ZF, .3, M.granL); losa(SB, 29.2, EB, 46, ZF, .3, M.granL);
  /* galerías de los dos niveles, puente del frente y puente del fondo */
  for (const z of [z2, z3]) { losa(SA, 12, EC - .1, EB, z, .55); losa(19.5, SB, EC - .1, EB, z, .55); losa(12, 19.5, 31, EB, z, .55); } losa(12, 19.5, EC, 5.4, z2, .55);
  plano(M.sof, SA, 12, EC, EB + 5, zT - .1, 3); plano(M.sof, 19.5, SB, EC, EB + 5, zT - .1, 3); plano(M.sof, 12, 29.2, EB, 39, ZF + 3.35, 3); plano(M.sof, SA, 12, EB, 39, ZF + 3.35, 3);
  for (const s of [12, 19.5]) { for (const e of [9.7, 16.2, 22.7, 29.2, 33.7]) { const p = P(s, e); cyl(O.parts, p, ZF, .27, .27, 9.9, M.bla, 18); for (const h of [H2, H3]) cyl(O.parts, p, ZF + h - .55, .38, .38, .55, M.beige, 18, false); cyl(O.parts, p, ZF, .34, .34, .3, M.mar, 18, false); } caj(M.beige, s - .4, s + .4, EC, 39, ZF + 9.7, zT + .05); }
  /* locales: tres niveles por costado y el fondo */
  { const TS = tramo(P(SA, 4.2), P(SA, EB)), TN = tramo(P(SB, EB), P(SB, 4.2)), n = 9, w = TS.L / n; let c = 0; for (const [T, q] of [[TS, 0], [TN, 4]]) { muro(M.crema, T.pt(0, 0), T.pt(T.L, 0), ZF, zT); for (let j = 0; j < 3; j++) for (let k = 0; k < n; k++) { pon('l' + ((c++ * 3 + q + j) % 10), T, (k + .5) * w, ZF + [0, H2, H3][j] + .02, w - .06, -.04, j < 2 ? 3.1 : 2.75); } }
    for (const [z, h] of [[z2, 3.05], [z3, 2.8]]) { muro(M.crema, P(12, EB), P(19.5, EB), z - .55, z === z2 ? z3 : zT + 3); for (let k = 0; k < 2; k++) pega('l' + (k * 3 + (z === z2 ? 1 : 5)), P(12.2 + k * 3.6, EB - .05), P(15.7 + k * 3.6, EB - .05), z + .02, z + .02, h); }
    /* corredor del fondo y paso al pasaje de la calle 20 */
    for (let k = 0; k < 5; k++) pega('l' + ((k * 7 + 2) % 10), P(SA + .1 + k * 3.25, 38.9), P(SA + 3.3 + k * 3.25, 38.9), ZF + .02, ZF + .02, 3.1); muro(M.crema, P(SA, 39), P(25.2, 39), ZF - 1, ZF + 3.4); muro(M.crema, P(27.8, 39), P(29.2, 39), ZF - 1, ZF + 3.4); muro(M.crema, P(29.2, EB), P(29.2, 39), ZF - 1, ZF + 3.4); muro(M.crema, P(SB, EB), P(29.2, EB), ZF - 1, ZF + 3.4); muro(M.crema, P(SA, EB), P(SA, 39), ZF - 1, ZF + 3.4); pega('l6', P(29.15, 34.4), P(29.15, 38), ZF + .02, ZF + .02, 3.1); }
  /* barandas de las galerías, con los pasos de las escaleras abiertos */
  baranda([P(12, 5.4), P(12, 7.6)], z2); baranda([P(12, 11.4), P(12, 28)], z2); baranda([P(19.5, 24), P(19.5, 5.4), P(12, 5.4)], z2); baranda([P(19.5, 26), P(19.5, 31), P(13.7, 31)], z2); baranda([P(12.2, EC + .3), P(19.3, EC + .3)], z2);
  baranda([P(12, EC + .4), P(12, 13.4)], z3); baranda([P(12, 16.2), P(12, 31), P(19.5, 31), P(19.5, 11.4)], z3); baranda([P(19.5, 6.6), P(19.5, EC + .4)], z3);
  /* dos escaleras: del patio al segundo nivel por el norte y de ahí al tercero por el sur */
  const esc = (s0, s1, e0, e1, za, zb) => { const n = Math.round((zb - za) / .163), l = (e1 - e0) / n, q = (s, e, z) => p3(P(s, e), z), L = Math.abs(e1 - e0) / 2; for (let k = 0; k < n; k++) { const a = e0 + l * k, z = za + (zb - za) * (k + 1) / n; caj(M.bald, s0, s1, Math.min(a, a + l), Math.max(a, a + l), z - .2, z, 2.4); }
    for (const s of [s0, s1]) { B(M.beige).quad(q(s, e0, za - .3), q(s, e1, zb - .45), q(s, e1, zb + .12), q(s, e0, za + .12)); baranda([P(s, e0), P(s, e1)], za + .1, zb + .1); } B(M.sof).quad(q(s0, e0, za - .1), q(s1, e0, za - .1), q(s1, e1, zb - .4), q(s0, e1, zb - .4), [0, 0, .6, 0, .6, L, 0, L]); };
  esc(17.7, 19.35, 12, 24, ZF, z2); losa(17.6, 19.5, 24, 26, z2, .5); baranda([P(17.6, 24), P(17.6, 26), P(19.5, 26)], z2);
  esc(12.15, 13.8, 28, 17, z2, z3); losa(12, 13.9, 28, 31, z2, .5); baranda([P(13.9, 28), P(13.9, 31)], z2); losa(12, 13.9, 13.4, 17, z3, .5); baranda([P(13.9, 17), P(13.9, 13.4), P(12, 13.4)], z3);
  /* balcones redondos: fajas blancas y beis que vuelan sobre el patio, con vidrio curvo */
  const balcon = (s, e, r, z, dir, vid) => { const N = 14, a = (k, q) => { const t = Math.PI * k / N; return P(s + dir * Math.sin(t) * q, e - Math.cos(t) * q); }; for (let k = 0; k < N; k++) { const f = (m, q, z0, z1) => B(m).quad(p3(a(k, q), z0), p3(a(k + 1, q), z0), p3(a(k + 1, q), z1), p3(a(k, q), z1), [k / 4, 0, (k + 1) / 4, 0, (k + 1) / 4, .3, k / 4, .3]); f(M.bla, r, z - .55, z + .55); f(M.beige, r * .84, z - 1.05, z - .55); f(M.bla, r * .66, z - 1.4, z - 1.05); f(M.vidO, r, z + .55, z + (vid ? 2.3 : 1.05)); for (const [q0, q1, zz] of [[0, r, z + .01], [r * .84, r, z - .55], [r * .66, r * .84, z - 1.05], [0, r * .66, z - 1.4]]) B(zz > z ? M.bald : M.beige).quad(p3(a(k, q0), zz), p3(a(k + 1, q0), zz), p3(a(k + 1, q1), zz), p3(a(k, q1), zz)); const h = vid ? 2.3 : 1.05; beam(O.parts, p3(a(k, r), z + h), p3(a(k + 1, r), z + h), .07, .07, M.osc, false); if (k % 2 === 0 || vid) beam(O.parts, p3(a(k, r), z + .55), p3(a(k, r), z + h), .04, .04, M.osc, false); if (vid) beam(O.parts, p3(a(k, r), z + 1.4), p3(a(k + 1, r), z + 1.4), .04, .04, M.osc, false); } };
  balcon(19.5, 9, 2.4, z3, -1, 1); balcon(12, 9.5, 1.9, z2, 1, 0);
  /* claraboya a dos aguas sobre cerchas beis */
  { const s0 = 11.6, s1 = 19.9, sc = 15.75, za = zT, zr = ZF + 12.85, q = (s, e, z) => p3(P(s, e), z), e0 = EC + .4, e1 = EB, n = (e1 - e0) / 1.4, w = Math.hypot(sc - s0, zr - za); for (const [a, b] of [[s0, sc], [s1, sc]]) B(M.clar).quad(q(a, e0, za), q(a, e1, za), q(b, e1, zr), q(b, e0, zr), [0, 0, n, 0, n, w, 0, w]);
    for (const e of [9.7, 16.2, 22.7, 29.2]) for (const s of [s0, s1]) beam(O.parts, q(s, e, za - .25), q(sc, e, zr - .25), .4, .4, M.beige); for (const [s, z] of [[s0, za], [sc, zr], [s1, za]]) beam(O.parts, q(s, e0, z), q(s, e1, z), .12, .16, M.osc); B(M.crema).tri(q(s0, e1, za), q(s1, e1, za), q(sc, e1, zr)); for (const e of [EC + .45, 6.4, 13, 19.5, 26]) for (const s of [s0, s1]) beam(O.parts, q(s, e, za - .05), q(sc, e, zr - .05), .08, .12, M.osc, false); }
  /* materas redondas con banca de madera, quioscos y mesas */
  for (const [s, e, h] of [[15.75, 16.5, 2.6], [15.75, 28, 2.2]]) { const p = P(s, e); cyl(O.parts, p, ZF, 1.7, 1.7, .4, M.granL, 28); cyl(O.parts, p, ZF + .4, 1.62, 1.62, .06, M.mad, 28); cyl(O.parts, p, ZF + .4, 1.12, 1.12, .3, M.granL, 24); cyl(O.parts, p, ZF + .7, 1, .9, .1, M.hojas, 18); mata(p, ZF + .75, h, 22); for (let k = 0; k < 5; k++) mata([p[0] + Math.cos(k * 1.26) * .65, p[1] + Math.sin(k * 1.26) * .65], ZF + .75, 1.1, 7); }
  for (const [s, e] of [[15.75, 12.4], [15.75, 22.2]]) { const c = [[s - .95, s + .95, e - 1.2, e - .7], [s - .95, s + .95, e + .7, e + 1.2]]; for (const [a, b, y0, y1] of c) { caj(M.osc, a, b, y0, y1, ZF, ZF + 1.08); pega('quio', P(a, y0 - .02), P(b, y0 - .02), ZF, ZF, 1.08); pega('quio', P(b, y1 + .02), P(a, y1 + .02), ZF, ZF, 1.08); } }
  for (const [s, e] of [[13.2, 7], [13.2, 9.8], [13.2, 12.6], [18.4, 7]]) mesa(s, e, ZF); for (const [s, e] of [[10.4, 6], [10.4, 12], [21, 8], [21, 20]]) mesa(s, e, z3); mata(P(13, 4.6), ZF, 1.7, 14); mata(P(18.7, 4.6), ZF, 1.7, 14); for (const s of [13, 18.7]) cyl(O.parts, P(s, 4.6), ZF, .3, .36, .5, M.granL, 14);

  /* 5. cubiertas y muros exteriores del cuerpo y del ala que va a la calle 20 */
  { const zc = zT + .15, q = (s, e, z) => p3(P(s, e), z), agua = (s0, s1, e0, e1, a, b) => B(M.onda).quad(q(s0, e0, a), q(s1, e0, b), q(s1, e1, b), q(s0, e1, a), [e0 / 2, 0, e0 / 2, (s1 - s0) / 2, e1 / 2, (s1 - s0) / 2, e1 / 2, 0]); agua(.2, 11.6, EF, 40, zc + .9, zc); agua(LF - .2, 19.9, EF, 40, zc + .9, zc);
    for (const s of [0, LF]) { muro(M.crema, P(s, EF), P(s, 40), bajo - 1, zc + 1.2, 4); caj(M.bla, s - .15, s + .15, EF, 40, zc + 1.2, zc + 1.3); } for (const [a, b, z] of [[0, 25.2, bajo - 1], [25.2, 27.8, ZF + 2.95], [27.8, LF, bajo - 1]]) muro(M.crema, P(a, 40), P(b, 40), z, zc + 1.1, 4); plano(M.pan, 11.6, 19.9, EB, 40, zT);
    /* ala intermedia */
    const zi = ZF + 8; agua(14.8, 31.9, 40, 55, zi + .8, zi); for (const [a, b] of [[P(14.8, 40), P(14.8, 55)], [P(31.9, 55), P(31.9, 40)]]) muro(M.crema, a, b, ZB - 2, zi + 1, 4); for (const [a, b, z] of [[14.8, 25.2, ZB - 2], [25.2, 27.8, ZF + 2.9], [27.8, 31.9, ZB - 2]]) muro(M.crema, P(a, 55), P(b, 55), z, zi + 1, 4);
    for (const [s, e] of [[4, 14], [4, 26], [26, 18]]) { box(O.parts, P(s, e), zc + .6, 2, 1.4, 1.2, F.u, M.met); cyl(O.parts, P(s, e), zc + 1.8, .5, .5, .12, M.osc, 12, false); } }

  /* 6. la calle 20: G corre de norte a sur, e hacia adentro */
  { const T = tramo(P(31.8, 83), P(21.8, 83)), q = (s, e, z) => p3(T.pt(s, e), z), tz = suelo(...T.pt(5, -1)) + .3, zg = ZB + 3.35, zm = ZB + 4.75, zl = ZB + 6.95, zp = ZB + 7.65, zt = ZB + 9.9, base = ZB - 3; NOVA.z20 = tz;
    const c = (m, s0, s1, e0, e1, z0, z1, t) => { const Q = [T.pt(s0, e0), T.pt(s1, e0), T.pt(s1, e1), T.pt(s0, e1)]; for (let i = 0; i < 4; i++) muro(m, Q[i], Q[(i + 1) % 4], z0, z1, t || 3.2); for (const z of [z0, z1]) B(m).quad(...Q.map(p => p3(p, z)), [0, 0, (s1 - s0) / 3, 0, (s1 - s0) / 3, (e1 - e0) / 3, 0, (e1 - e0) / 3]); };
    /* andén y planta baja verde */
    O.losa([T.pt(-.1, -1.5), T.pt(10.1, -1.5), T.pt(10.1, .4), T.pt(-.1, .4)], null, ZP, M.gra, 1.2);
    for (const [a, b] of [[0, .55], [3.55, 4], [6.6, 7.05], [9.05, 10]]) c(M.verde, a, b, -.12, .5, base, zg); c(M.verde, 0, 10, -.12, .5, zg - .45, zg); c(M.verde, 6.8, 9.2, 0, .4, base, zg); pega('pp20', T.pt(7.05, -.03), T.pt(9.05, -.03), ZB + .02, ZB + .02, 2.9); c(M.granL, .5, 3.6, .1, .6, base, ZB); pega('pres', T.pt(.55, .3), T.pt(3.55, .3), ZB, ZB, 2.9); pon('5-39', T, 5.3, zg - .36, .8, -.15); c(M.met, 4, 4.08, .3, .5, ZB, zg - .45); c(M.met, 6.52, 6.6, .3, .5, ZB, zg - .45); 
    c(M.granL, 4, 6.6, -.4, .4, base, ZB, 2);
    /* faja blanca volada con el letrero, mural, persiana y panel gris */
    c(M.bla, 0, 10, -.95, .2, zg, zm); B(M.sof).quad(q(0, -.95, zg - .01), q(10, -.95, zg - .01), q(10, 0, zg - .01), q(0, 0, zg - .01), [0, 0, 3.3, 0, 3.3, .33, 0, .33]); pon('novG', T, 3.6, zg + .02, 4.7, -1); pega('mura', T.pt(.05, -.9), T.pt(9.95, -.9), zm, zm, zl - zm); c(M.pan, 0, 10, -.88, .2, zm, zl); { const a = T.pt(0, -.7), b = T.pt(10, -.7); B(M.pers).quad(p3(a, zl), p3(b, zl), p3(b, zp), p3(a, zp), [0, 0, 1, 0, 1, 1, 0, 1]); } c(M.pan, 0, 10, -.9, .3, zp, zt, 2.4); c(M.bla, -.05, 10.05, -.95, .35, zt, zt + .08);
    /* pantalla de tubos cafés con la estrella */
    for (let k = 0; k < 11; k++) { const s = 7 + k * .27; c(M.cafe, s, s + .09, -1.75, -1.55, zg - .15, zt + .7); beam(O.parts, q(s + .045, -1.65, zg - .1), q(s + .045, -.9, zg - .1), .08, .08, M.cafe, false); beam(O.parts, q(s + .045, -1.65, zt + .5), q(s + .045, -.4, zt + .5), .08, .08, M.cafe, false); } for (const z of [zm + .4, zp + .5]) c(M.cafe, 7, 9.8, -1.56, -1.5, z, z + .08);
    { const cx = 8.4, cz = zp + .9, st = (r, e, m) => { const V = Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5 + .25, d = k & 1 ? r * .45 : r; return q(cx + Math.sin(a) * d, e, cz + Math.cos(a) * d); }); for (let k = 0; k < 10; k++) B(m).tri(q(cx, e, cz), V[k], V[(k + 1) % 10]); }; st(1, -1.82, M.bla); st(.8, -1.86, M.azul); st(.42, -1.9, M.amaG); }
    /* cuerpo del frente: costados y terraza */
    muro(M.crema, P(31.8, 55), P(31.8, 83), base, zt, 4); muro(M.crema, P(21.8, 83), P(21.8, 55), base, zt, 4); plano(M.pan, 21.8, 31.8, 55, 83, zt - .3);

    /* pasaje en rampa hasta el patio, con locales a los lados */
    const zf = e => lerp(ZF, ZB, clamp((e - 45) / 36, 0, 1)), s0 = 25.2, s1 = 27.8, E = [39, 45]; for (let k = 1; k <= 9; k++) E.push(45 + k * 4); E.push(83); for (let k = 0; k < E.length - 1; k++) { const a = E[k], b = E[k + 1], za = zf(a), zb = zf(b), Q = (s, e, d) => p3(P(s, e), zf(e) + d); B(M.bald).quad(Q(s0, a, 0), Q(s1, a, 0), Q(s1, b, 0), Q(s0, b, 0), [0, a / 2.4, 1.1, a / 2.4, 1.1, b / 2.4, 0, b / 2.4]); B(M.sof).quad(Q(s0, a, 2.9), Q(s1, a, 2.9), Q(s1, b, 2.9), Q(s0, b, 2.9), [0, a / 3, .9, a / 3, .9, b / 3, 0, b / 3]); for (const s of [s0, s1]) B(M.crema).quad(Q(s, a, -.4), Q(s, b, -.4), Q(s, b, 2.95), Q(s, a, 2.95), [a / 4, 0, b / 4, 0, b / 4, .8, a / 4, .8]); if (b - a > 3) { pega('l' + ((k * 3 + 1) % 10), P(s0 + .04, a + .15), P(s0 + .04, b - .15), lerp(za, zb, .15 / (b - a)), lerp(zb, za, .15 / (b - a)), 2.8); pega('l' + ((k * 7 + 4) % 10), P(s1 - .04, b - .15), P(s1 - .04, a + .15), lerp(zb, za, .15 / (b - a)), lerp(za, zb, .15 / (b - a)), 2.8); } }

    /* torre de profesionales: tres vanos entre costillas hacia la calle 20, costados casi ciegos */
    const n = 11, hp = 2.95, z0 = zt - .4, zu = z0 + n * hp, e0 = 58, e1 = 77.5, sa = 22.4, sb = 31.4, cara = (a, b, m, k, pares) => { for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const p = K.mix(a, b, i / m), r = K.mix(a, b, (i + 1) / m); pega(pares && !pares.includes(i) ? 'torl' : k, p, r, z0 + j * hp, z0 + j * hp, hp); } muro(M.torre, a, b, zu, zu + 1.1); };
    cara(P(sb, e1), P(sa, e1), 3, 'torr'); cara(P(sa, e0), P(sb, e0), 3, 'torr'); cara(P(sa, e1), P(sa, e0), 6, 'torr', [2]); cara(P(sb, e0), P(sb, e1), 6, 'torr', [3]);
    for (let k = 0; k <= 3; k++) { const s = lerp(sa, sb, k / 3); caj(M.torre, s - .22, s + .22, e1, e1 + .55, z0, zu + (k === 1 || k === 2 ? 1.9 : 1.2)); caj(M.torre, s - .22, s + .22, e0 - .4, e0, z0, zu + 1.2); } plano(M.pan, sa, sb, e0, e1, zu); caj(M.torre, 24.5, 29.5, 63, 71, zu, zu + 3); for (const [s, e, h] of [[25.4, 65, 5], [28.4, 69, 6.5], [27, 64, 4]]) { const p = P(s, e); cyl(O.parts, p, zu + 3, .05, .04, h, M.met, 6, false); for (const f of [.5, .7, .9]) beam(O.parts, p3([p[0] - .7, p[1]], zu + 3 + h * f), p3([p[0] + .7, p[1]], zu + 3 + h * f), .04, .04, M.met, false); cyl(O.parts, [p[0] + .5, p[1] + .4], zu + 3 + h * .4, .4, .4, .12, M.bla, 12, false); } }

  /* 7. de noche */
  { const L = []; for (const s of [3, 12.5, 19, 29]) { const p = P(s, -1); L.push([p[0], p[1], pav(s, -1) - .2, 4.5]); } for (const e of [8, 16, 25]) { const p = P(15.75, e); L.push([p[0], p[1], ZF - .28, 5]); } { const p = P(26.5, 84.2); L.push([p[0], p[1], ZB - .1, 4.5]); } K.charcos(L); }

  const g = O.fin(); G.scene.add(g); NOVA.group = g; NOVA.tri = O.tri;
}
